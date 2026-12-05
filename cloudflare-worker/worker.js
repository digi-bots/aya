const corsHeaders = origin => ({
  'Access-Control-Allow-Origin': origin || '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type,Idempotency-Key',
  'Access-Control-Max-Age': '86400',
  'Vary': 'Origin'
})
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {status, headers:{'Content-Type':'application/json; charset=utf-8', ...headers}})
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')
const enc = value => new TextEncoder().encode(value)
const decodePem = pem => Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g,'').replace(/\s/g,'')), c=>c.charCodeAt(0))

async function googleAccessToken(env) {
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON || '{}')
  if (!sa.client_email || !sa.private_key) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not configured')
  const now = Math.floor(Date.now()/1000)
  const header = b64url(enc(JSON.stringify({alg:'RS256',typ:'JWT'})))
  const claim = b64url(enc(JSON.stringify({iss:sa.client_email,scope:'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})))
  const unsigned = `${header}.${claim}`
  const key = await crypto.subtle.importKey('pkcs8',decodePem(sa.private_key),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign'])
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc(unsigned))
  const assertion = `${unsigned}.${b64url(signature)}`
  const response = await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})})
  const data = await response.json()
  if (!response.ok || !data.access_token) throw new Error('Could not obtain Firebase Admin access token')
  return data.access_token
}

async function verifyUser(request, env) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i,'')
  if (!token) throw new Error('Authentication required')
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})})
  const data = await response.json()
  const user = data.users?.[0]
  if (!response.ok || !user?.localId) throw new Error('Invalid or expired Firebase ID token')
  return {uid:user.localId,email:user.email || ''}
}

async function db(env, path, method='GET', value, token) {
  const access = token || await googleAccessToken(env)
  const base = env.FIREBASE_DATABASE_URL.replace(/\/$/,'')
  const response = await fetch(`${base}/${path.replace(/^\//,'')}.json`,{method,headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json'},...(value===undefined?{}:{body:JSON.stringify(value)})})
  const data = response.status===204 ? null : await response.json().catch(()=>null)
  if (!response.ok) throw new Error(`Firebase database request failed (${response.status})`)
  return data
}
const isAdmin = async (env, uid, token) => (await db(env,`admins/${uid}`,'GET',undefined,token)) === true
const sendTelegram = async (env, text) => {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_ADMIN_CHAT_ID) return {skipped:true,reason:'Telegram secrets not configured'}
  const r=await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:env.TELEGRAM_ADMIN_CHAT_ID,text,disable_web_page_preview:true})})
  const d=await r.json(); if(!r.ok||!d.ok) throw new Error('Telegram delivery failed'); return {sent:true}
}
const sendEmail = async (env, to, subject, html) => {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM || !to) return {skipped:true,reason:'Email provider or recipient not configured'}
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:env.EMAIL_FROM,to:[to],subject,html})})
  const d=await r.json(); if(!r.ok) throw new Error('Email delivery failed'); return {sent:true,id:d.id}
}
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))




async function reserveRequestKey(env,path,access){
  const base=env.FIREBASE_DATABASE_URL.replace(/\/$/,'')
  const url=`${base}/${path.split('/').map(encodeURIComponent).join('/')}.json`
  for(let attempt=0;attempt<8;attempt++){
    const r=await fetch(url,{headers:{Authorization:`Bearer ${access}`,'X-Firebase-ETag':'true'}})
    if(!r.ok) throw new Error('Could not reserve checkout request')
    const etag=r.headers.get('ETag');const current=await r.json()
    if(current){if(current.orderId)return {orderId:current.orderId};if(current.status==='processing'&&Date.now()-Number(current.startedAt||0)<5*60*1000)return {busy:true}}
    const w=await fetch(url,{method:'PUT',headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json','If-Match':etag},body:JSON.stringify({status:'processing',startedAt:Date.now()})})
    if(w.status===412) continue
    if(!w.ok) throw new Error('Could not reserve checkout request')
    return {reserved:true}
  }
  throw new Error('Checkout is busy. Please retry.')
}

async function atomicNumber(env,path,delta,access){
  const base=env.FIREBASE_DATABASE_URL.replace(/\/$/,'')
  const url=`${base}/${path.split('/').map(encodeURIComponent).join('/')}.json`
  for(let attempt=0;attempt<8;attempt++){
    const r=await fetch(url,{headers:{Authorization:`Bearer ${access}`,'X-Firebase-ETag':'true'}})
    if(!r.ok) throw new Error('Could not verify campaign usage')
    const etag=r.headers.get('ETag');const current=Number(await r.json())||0
    const next=Math.max(0,current+delta)
    const w=await fetch(url,{method:'PUT',headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json','If-Match':etag},body:JSON.stringify(next)})
    if(w.status===412) continue
    if(!w.ok) throw new Error('Could not reserve coupon usage')
    return next
  }
  throw new Error('Campaign is busy. Please retry.')
}

async function conditionalStock(env, productId, delta, access) {
  const base=env.FIREBASE_DATABASE_URL.replace(/\/$/,'')
  const url=`${base}/products/${encodeURIComponent(productId)}.json`
  for(let attempt=0;attempt<5;attempt++){
    const read=await fetch(url,{headers:{Authorization:`Bearer ${access}`,'X-Firebase-ETag':'true'}})
    if(!read.ok) throw new Error('Could not verify inventory')
    const etag=read.headers.get('ETag')
    const product=await read.json()
    if(!product || !etag) throw new Error(`Product ${productId} is unavailable`)
    const stock=Number(product.stock)
    if(!Number.isInteger(stock) || stock<0) throw new Error(`Inventory count is not configured for ${product.name||productId}`)
    const next=stock+delta
    if(next<0) throw new Error(`${product.name||productId} has insufficient stock`)
    const write=await fetch(url,{method:'PUT',headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json','If-Match':etag},body:JSON.stringify({...product,stock:next})})
    if(write.status===412) continue
    if(!write.ok) throw new Error('Could not reserve inventory')
    return {product,stock}
  }
  throw new Error('Inventory changed during checkout. Please retry.')
}

async function createOrder(user, body, env, access) {
  const requestKey=String(body.idempotencyKey||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,100)
  if(!requestKey) return json({error:'Idempotency-Key header is required'},400)
  const requestPath=`orderRequests/${user.uid}/${requestKey}`
  const deterministicOrderId=`${user.uid}_${requestKey}`
  const existingOrder=await db(env,`orders/${deterministicOrderId}`,'GET',undefined,access)
  if(existingOrder){await db(env,`userOrders/${user.uid}/${deterministicOrderId}`,'PUT',{...existingOrder,id:deterministicOrderId},access);await db(env,requestPath,'PUT',{orderId:deterministicOrderId,createdAt:existingOrder.createdAt||Date.now()},access);return json({ok:true,orderId:deterministicOrderId,order:{...existingOrder,id:deterministicOrderId},replayed:true})}
  const prior=await db(env,requestPath,'GET',undefined,access)
  if(prior?.orderId){const priorOrder=await db(env,`orders/${prior.orderId}`,'GET',undefined,access);if(priorOrder)return json({ok:true,orderId:prior.orderId,order:{...priorOrder,id:prior.orderId},replayed:true})}
  const customer=body.customer||{}
  const required=['name','email','phone','address','city']
  for(const key of required) if(!String(customer[key]||'').trim()) return json({error:`${key} is required`},422)
  if(!Array.isArray(body.items)||!body.items.length||body.items.length>20) return json({error:'Invalid cart items'},422)
  const paymentMethod=String(body.paymentMethod||'')
  if(!['cod','bkash','nagad','rocket'].includes(paymentMethod)) return json({error:'This payment method is not enabled for secure checkout'},422)
  if(paymentMethod!=='cod'&&!String(body.transactionId||'').trim()) return json({error:'Payment transaction ID is required'},422)
  const settings=await db(env,'settings/commerce','GET',undefined,access)||{}
  const payment=await db(env,'settings/payment','GET',undefined,access)||{}
  if(payment.methods?.[paymentMethod]===false) return json({error:'Selected payment method is disabled'},409)
  const normalized=[];let subtotal=0
  for(const raw of body.items){
    const id=String(raw.id||'');const qty=Number(raw.qty)
    if(!id||!Number.isInteger(qty)||qty<1||qty>10) return json({error:'Invalid product or quantity'},422)
    const product=await db(env,`products/${id}`,'GET',undefined,access)
    if(!product || product.active===false) return json({error:`Product ${id} is unavailable`},409)
    const price=Number(product.price)
    if(!Number.isFinite(price)||price<=0) return json({error:`Price is not configured for ${product.name||id}`},409)
    if(Array.isArray(product.sizes)&&raw.size&&!product.sizes.includes(raw.size)) return json({error:`Invalid size for ${product.name||id}`},422)
    if(Array.isArray(product.colors)&&raw.color&&!product.colors.includes(raw.color)) return json({error:`Invalid colour for ${product.name||id}`},422)
    subtotal+=price*qty
    normalized.push({id,name:String(product.name||id),price,qty,size:String(raw.size||''),color:String(raw.color||''),customNote:String(raw.customNote||'').slice(0,500)})
  }
  let discount=0
  let couponReserved=false
  const now=Date.now();const flash=settings.flashSale||{}
  const starts=flash.startsAt?new Date(flash.startsAt).getTime():0;const ends=flash.endsAt?new Date(flash.endsAt).getTime():0
  if(settings.features?.flashSale!==false&&flash.enabled&&(!starts||now>=starts)&&(!ends||now<=ends)){
    const eligible=normalized.filter(i=>!Array.isArray(flash.productIds)||!flash.productIds.length||flash.productIds.includes(i.id))
    const pct=Math.min(90,Math.max(0,Number(flash.discountPercent)||0))/100
    discount+=eligible.reduce((n,i)=>n+i.price*i.qty*pct,0)
  }
  const couponCode=String(body.couponCode||'').trim().toUpperCase()
  let couponMaxUses=0
  if(couponCode){
    const coupon=(settings.coupons||[]).find(c=>String(c.code||'').toUpperCase()===couponCode)
    if(!coupon||coupon.enabled===false) return json({error:'Coupon is invalid or disabled'},422)
    couponMaxUses=Number(coupon.maxUses)||0
    const eligible=normalized.filter(i=>!Array.isArray(coupon.productIds)||!coupon.productIds.length||coupon.productIds.includes(i.id))
    const eligibleTotal=eligible.reduce((n,i)=>n+i.price*i.qty,0)
    const value=Math.max(0,Number(coupon.value)||0)
    const couponDiscount=coupon.type==='fixed'?Math.min(eligibleTotal,value):eligibleTotal*Math.min(90,value)/100
    discount+=couponDiscount
  }
  discount=Math.min(subtotal,Math.round(discount*100)/100)
  const delivery=subtotal-discount>=8000?0:120
  const total=Math.max(0,subtotal-discount+delivery)
  const reserved=[]
  let createdOrderId=''
  let requestLocked=false
  try{
    const lock=await reserveRequestKey(env,requestPath,access)
    if(lock.orderId){const priorOrder=await db(env,`orders/${lock.orderId}`,'GET',undefined,access);if(priorOrder)return json({ok:true,orderId:lock.orderId,order:{...priorOrder,id:lock.orderId},replayed:true})}
    if(lock.busy)return json({error:'This checkout request is already being processed. Please wait and retry.'},409)
    requestLocked=true
    if(couponCode){const usage=await atomicNumber(env,`couponUsage/${couponCode}/count`,1,access);couponReserved=true;if(couponMaxUses&&usage>couponMaxUses)throw new Error('Coupon usage limit reached')}
    for(const item of normalized){
      const result=await conditionalStock(env,item.id,-item.qty,access)
      reserved.push({id:item.id,qty:item.qty,product:result.product})
    }
    const order={...customer,transactionId:String(body.transactionId||'').trim().slice(0,120),items:normalized,subtotal,discount,total,delivery,couponCode:couponCode||'',referralCode:String(body.referralCode||'').slice(0,80),status:'Pending',paymentMethod:({cod:'Cash on Delivery',bkash:'bKash',nagad:'Nagad',rocket:'Rocket'})[paymentMethod],paymentStatus:paymentMethod==='cod'?'Unpaid':'Under review',deliveryStatus:'Order placed',trackingNumber:'',createdAt:now,userId:user.uid,inventoryStatus:'reserved'}
    const orderId=deterministicOrderId
    createdOrderId=orderId
    await db(env,`orders/${orderId}`,'PUT',order,access)
    await db(env,`orderRequests/${user.uid}/${requestKey}`,'PUT',{orderId,createdAt:now},access)
    await db(env,`userOrders/${user.uid}/${orderId}`,'PUT',{...order,id:orderId},access)
    return json({ok:true,orderId,order:{...order,id:orderId}})
  }catch(error){
    if(couponReserved){try{await atomicNumber(env,`couponUsage/${couponCode}/count`,-1,access)}catch(rollbackError){console.error('Coupon rollback failed',rollbackError)}}
    if(requestLocked){try{await db(env,requestPath,'DELETE',undefined,access)}catch(lockError){console.error('Idempotency lock cleanup failed',lockError)}}
    if(createdOrderId){try{await db(env,`orders/${createdOrderId}`,'DELETE',undefined,access);await db(env,`userOrders/${user.uid}/${createdOrderId}`,'DELETE',undefined,access)}catch(cleanupError){console.error('Order rollback failed',createdOrderId,cleanupError)}}
    for(const item of reserved.reverse()){
      try{await conditionalStock(env,item.id,item.qty,access)}catch(rollbackError){console.error('Inventory rollback failed',item.id,rollbackError)}
    }
    throw error
  }
}

async function spin(user, body, env, access) {
  const existing = await db(env,`spinClaims/${user.uid}/once`,'GET',undefined,access)
  if (existing) return json({error:'Spin already used',claim:existing},409)
  const commerce=await db(env,'settings/commerce','GET',undefined,access)||{}
  if(commerce.features?.spinWin===false) return json({error:'Spin & Win is disabled by the store'},403)
  const cfg = commerce.spin || {}
  const labels = Array.isArray(cfg.rewards) ? cfg.rewards : []
  if (!cfg.enabled || !labels.length) return json({error:'Spin campaign is not active'},409)
  const weighted = labels.map(x=>typeof x==='string'?{label:x,weight:1}:({label:x.label||x.name||'Surprise reward',weight:Math.max(0,Number(x.weight)||0),type:x.type||'coupon',value:Number(x.value)||0}))
  const total = weighted.reduce((n,x)=>n+x.weight,0)
  if (!total) return json({error:'No eligible rewards configured'},422)
  const randomBytes=new Uint32Array(1);crypto.getRandomValues(randomBytes);let pick=(randomBytes[0]/4294967296)*total, reward=weighted[weighted.length-1]
  for(const item of weighted){pick-=item.weight;if(pick<=0){reward=item;break}}
  const claim={reward:reward.label,type:reward.type||'coupon',value:reward.value||0,createdAt:Date.now(),idempotencyKey:String(body.idempotencyKey||'').slice(0,120)}
  await db(env,`spinClaims/${user.uid}/once`,'PUT',claim,access)
  return json({reward:claim.reward,claimId:'once'})
}

async function notify(user, body, env, access) {
  const orderId=String(body.orderId||'')
  if(!orderId) return json({error:'orderId is required'},400)
  const order=await db(env,`orders/${orderId}`,'GET',undefined,access)
  if(!order) return json({error:'Order not found'},404)
  const admin=await isAdmin(env,user.uid,access)
  if(!admin && order.userId!==user.uid) return json({error:'Forbidden'},403)
  const commerce=await db(env,'settings/commerce','GET',undefined,access)||{}
  const event=String(body.event||'order.updated')
  const eventKey=`${orderId}_${event.replace(/[^a-z0-9_.-]/gi,'_')}_${String(order.status||'').replace(/\W/g,'')}_${String(order.paymentStatus||'').replace(/\W/g,'')}_${String(order.deliveryStatus||'').replace(/\W/g,'')}`
  const prior=await db(env,`notificationDeliveries/${eventKey}`,'GET',undefined,access)
  if(prior?.completed) return json({ok:true,duplicate:true,delivery:prior})
  const title=event==='order.created'?'Your AYAᴎ order has been received':'Your AYAᴎ order has been updated'
  const html=`<div style="font-family:Arial,sans-serif;color:#24211c"><h2>${esc(title)}</h2><p>Order <b>AYA-${esc(orderId.slice(-6).toUpperCase())}</b></p><p>Status: ${esc(order.status||'Pending')} · Payment: ${esc(order.paymentStatus||'Unpaid')}</p><p>Total: ${esc(order.total)} BDT</p><p>Thank you for choosing AYAᴎ.</p></div>`
  const results={email:null,telegram:null}
  if(body.channels?.email && commerce.features?.emailNotifications!==false && commerce.notifications?.emailEnabled && order.email) results.email=await sendEmail(env,order.email,title,html)
  if(body.channels?.telegram && commerce.features?.telegramNotifications!==false && commerce.notifications?.telegramEnabled) results.telegram=await sendTelegram(env,`AYAᴎ ${event}\nOrder: ${orderId}\nCustomer: ${order.name||'Customer'}\nTotal: ${order.total||0} BDT\nStatus: ${order.status||'Pending'} / ${order.paymentStatus||'Unpaid'}`)
  await db(env,`notificationDeliveries/${eventKey}`,'PUT',{completed:true,event,orderId,results,createdAt:Date.now()},access)
  return json({ok:true,results})
}

async function rewards(user, body, env, access) {
  const orderId=String(body.orderId||'')
  if(!orderId) return json({error:'orderId is required'},400)
  const admin=await isAdmin(env,user.uid,access)
  const order=admin?await db(env,`orders/${orderId}`,'GET',undefined,access):await db(env,`userOrders/${user.uid}/${orderId}`,'GET',undefined,access)
  if(!order) return json({error:'Customer order not found'},404)
  if(!admin&&order.userId!==user.uid) return json({error:'Forbidden'},403)
  if(!['Paid','Verified'].includes(order.paymentStatus)) return json({error:'Rewards are issued after payment verification'},409)
  const targetUid=String(order.userId||'')
  if(!targetUid) return json({error:'Order owner is missing'},422)
  const cfg=await db(env,'settings/commerce','GET',undefined,access)||{}
  if(cfg.features?.loyalty===false && cfg.features?.vipMembership===false && cfg.features?.referral===false) return json({ok:true,skipped:true,reason:'Rewards are disabled by the store'})
  const existing=await db(env,`loyaltyLedger/${targetUid}/${orderId}`,'GET',undefined,access)
  if(existing) return json({ok:true,duplicate:true,entry:existing})
  const points=cfg.features?.loyalty===false?0:Math.max(0,Math.floor(Number(order.total||0)/100))
  const current=await db(env,`loyalty/${targetUid}`,'GET',undefined,access)||{points:0}
  const nextPoints=Number(current.points||0)+points
  const totalSpend=Number(current.totalSpend||0)+Number(order.total||0)
  const tiers=Array.isArray(cfg.vipTiers)?cfg.vipTiers:[]
  const tier=cfg.features?.vipMembership===false?'Member':tiers.filter(t=>Number(t.threshold||0)<=totalSpend).sort((a,b)=>Number(b.threshold)-Number(a.threshold))[0]?.name||'Member'
  const entry={orderId,points,createdAt:Date.now(),reason:'paid_order'}
  await db(env,`loyaltyLedger/${targetUid}/${orderId}`,'PUT',entry,access)
  await db(env,`loyalty/${targetUid}`,'PUT',{points:nextPoints,totalSpend,tier,updatedAt:Date.now()},access)
  let referralAward=null
  const referralCode=String(body.referralCode||order.referralCode||'').toUpperCase()
  if(referralCode && cfg.features?.referral!==false){
    const referrerUid=await db(env,`referralCodes/${referralCode}`,'GET',undefined,access)
    if(referrerUid && referrerUid!==targetUid){
      const referralKey=`${orderId}_${targetUid}`
      const priorReferral=await db(env,`referralRewards/${referralKey}`,'GET',undefined,access)
      if(!priorReferral){
        const rewardPoints=Math.max(0,Number(cfg.referral?.points)||250)
        const referrer=await db(env,`loyalty/${referrerUid}`,'GET',undefined,access)||{points:0}
        const referrerPoints=Number(referrer.points||0)+rewardPoints
        await db(env,`loyalty/${referrerUid}`,'PUT',{...referrer,points:referrerPoints,updatedAt:Date.now()},access)
        await db(env,`referralRewards/${referralKey}`,'PUT',{referrerUid,referredUid:targetUid,orderId,points:rewardPoints,createdAt:Date.now()},access)
        referralAward={referrerUid,points:rewardPoints}
      }
    }
  }
  return json({ok:true,pointsAwarded:points,balance:nextPoints,tier,referralAward})
}

async function restock(user, body, env, access) {
  if(!(await isAdmin(env,user.uid,access))) return json({error:'Admin access required'},403)
  const commerce=await db(env,'settings/commerce','GET',undefined,access)||{}
  if(commerce.features?.backInStock===false) return json({error:'Back-in-stock notifications are disabled'},403)
  const productId=String(body.productId||'')
  const product=await db(env,`products/${productId}`,'GET',undefined,access)
  if(!product || Number(product.stock||0)<=0) return json({error:'Product is not currently in stock'},409)
  const subscribers=await db(env,`stockAlerts/${productId}`,'GET',undefined,access)||{}
  const results=[]
  for(const [uid,sub] of Object.entries(subscribers)){
    if(sub.status==='notified') continue
    const delivery=await sendEmail(env,sub.email,`${product.name||'Your AYAᴎ piece'} is back in stock`,`<div style="font-family:Arial,sans-serif"><h2>Back in stock</h2><p>${esc(product.name)} is available again.</p><p><a href="${esc(env.STORE_URL||'https://aya-green.vercel.app')}">Shop AYAᴎ</a></p></div>`)
    await db(env,`stockAlerts/${productId}/${uid}`,'PATCH',{status:'notified',notifiedAt:Date.now()},access)
    results.push({uid,delivery})
  }
  return json({ok:true,notified:results.length,results})
}

async function recoverAbandonedCarts(env) {
  const access=await googleAccessToken(env)
  const carts=await db(env,'carts','GET',undefined,access)||{}
  const now=Date.now();let sent=0
  for(const [uid,cart] of Object.entries(carts)){
    const items=Array.isArray(cart.items)?cart.items:[]
    if(!items.length||!cart.email||now-Number(cart.updatedAt||0)<60*60*1000) continue
    const prior=await db(env,`cartRecoverySent/${uid}`,'GET',undefined,access)||{}
    if(now-Number(prior.lastSentAt||0)<24*60*60*1000) continue
    const itemLines=items.slice(0,8).map(i=>`${esc(i.name||'AYAᴎ item')} × ${Number(i.qty)||1}`).join('<br/>')
    await sendEmail(env,cart.email,'Your AYAᴎ selection is still waiting',`<div style="font-family:Arial,sans-serif;color:#24211c"><h2>Your edit is still in your bag.</h2><p>${itemLines}</p><p><a href="${esc(env.STORE_URL||'https://aya-green.vercel.app')}">Return to your AYAᴎ bag</a></p><small>If you have already placed your order, you can ignore this message.</small></div>`)
    await db(env,`cartRecoverySent/${uid}`,'PUT',{lastSentAt:now,itemCount:items.length},access);sent++
  }
  return sent
}

export default {
 async scheduled(controller,env,ctx) { ctx.waitUntil(recoverAbandonedCarts(env).catch(err=>console.error('Cart recovery cron failed',err))) },
 async fetch(request,env) {
  const origin=request.headers.get('Origin')||''
  const allowed=(env.ALLOWED_ORIGIN||'').split(',').map(x=>x.trim()).filter(Boolean)
  if(origin && allowed.length && !allowed.includes(origin)) return json({error:'Origin not allowed'},403)
  const headers=corsHeaders(allowed.length?origin: '*')
  if(request.method==='OPTIONS') return new Response(null,{status:204,headers})
  const url=new URL(request.url)
  if(request.method==='GET'&&url.pathname==='/health') return json({ok:true,service:'aya-commerce-worker',time:new Date().toISOString()},200,headers)
  if(request.method!=='POST') return json({error:'Method not allowed'},405,headers)
  try {
   const user=await verifyUser(request,env)
   const access=await googleAccessToken(env)
   const body=await request.json()
   body.idempotencyKey=request.headers.get('Idempotency-Key')||body.idempotencyKey||''
   let response
   if(url.pathname==='/aya/orders/create') response=await createOrder(user,body,env,access)
   else if(url.pathname==='/aya/spin') response=await spin(user,body,env,access)
   else if(url.pathname==='/aya/notify') response=await notify(user,body,env,access)
   else if(url.pathname==='/aya/rewards') response=await rewards(user,body,env,access)
   else if(url.pathname==='/aya/restock-notify') response=await restock(user,body,env,access)
   else response=json({error:'Route not found'},404)
   const outHeaders=new Headers(response.headers);for(const [k,v] of Object.entries(headers))outHeaders.set(k,v)
   return new Response(response.body,{status:response.status,headers:outHeaders})
  } catch(error) { return json({error:error.message||'Internal error'},500,headers) }
 }
}
