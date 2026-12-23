import http from 'node:http';
import {createHmac,randomUUID} from 'node:crypto';
const payments=new Map(), keys=new Map(), ledger=[];
const page=`<!doctype html><html lang="en"><title>LedgerGuard</title><meta name="viewport" content="width=device-width">
<style>body{font:16px system-ui;max-width:28rem;margin:2rem auto;padding:0 1rem}label,input,button{display:block;margin:.4rem 0}</style>
<main><h1>Payments</h1><label>Company<input id="t"></label><label>User<input id="u"></label><label>Role<input id="r"></label>
<label>Amount in paise<input id="a" inputmode="numeric"></label><button id="c">Create payment</button>
<label>Payment ID<input id="p"></label><button id="ok">Approve payment</button><p role="status"></p></main>
<script>const $=i=>document.getElementById(i);
async function send(url,body){const res=await fetch(url,{method:'POST',headers:{'x-tenant':$('t').value,'x-user':$('u').value,'x-role':$('r').value,'idempotency-key':crypto.randomUUID()},body:JSON.stringify(body)});
const d=await res.json();if(d.id)$('p').value=d.id;document.querySelector('[role=status]').textContent=d.error||d.status}
$('c').onclick=()=>send('/payments',{amount:Number($('a').value)});$('ok').onclick=()=>send('/payments/'+$('p').value+'/approve')</script>`;
const send=(res,code,body)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(body))};
http.createServer(async(req,res)=>{
  let raw='';for await(const c of req)raw+=c;
  const url=req.url, h=req.headers;
  if(url==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end(page)}
  let body={};try{body=raw?JSON.parse(raw)??{}:{}}catch{return send(res,400,{error:'Invalid JSON'})}
  if(url==='/webhooks/gateway'){
    const sig=createHmac('sha256','demo-secret').update(raw).digest('hex');
    if(h['x-signature']!==sig)return send(res,401,{error:'Bad signature'});
    const p=payments.get(body.id);if(!p)return send(res,404,{error:'Not found'});
    if(p.status!=='SETTLED'&&body.status==='FAILED'&&p.status==='PROCESSING')p.status='FAILED';
    return send(res,200,p);
  }
  const tenant=h['x-tenant'],user=h['x-user'],role=h['x-role'];
  if(!tenant||!user)return send(res,401,{error:'Sign in required'});
  if(req.method==='POST'&&url==='/payments'){
    if(role!=='maker')return send(res,403,{error:'Only a maker can create'});
    if(!Number.isSafeInteger(body.amount)||body.amount<=0)return send(res,400,{error:'Invalid amount'});
    const k=tenant+':'+h['idempotency-key'];
    if(!h['idempotency-key'])return send(res,400,{error:'Idempotency key required'});
    if(keys.has(k)){const old=payments.get(keys.get(k));return old.amount===body.amount?send(res,200,old):send(res,409,{error:'Key reused'})}
    const p={id:randomUUID(),tenant,maker:user,amount:body.amount,status:'PENDING'};
    payments.set(p.id,p);keys.set(k,p.id);return send(res,201,p);
  }
  const [,,id,action]=url.split('/'), p=payments.get(id);
  if(!p||p.tenant!==tenant)return send(res,404,{error:'Not found'});
  if(action==='approve'){
    if(role!=='checker'||user===p.maker)return send(res,403,{error:'A different checker must approve'});
    if(p.status!=='PENDING')return send(res,409,{error:'Already processed'});
    p.status='PROCESSING';
    setTimeout(()=>{if(p.status!=='PROCESSING')return;p.status='SETTLED';
      ledger.push({id,type:'debit',amount:p.amount},{id,type:'credit',amount:p.amount})},500);
    return send(res,200,p);
  }
  if(action==='ledger')return send(res,200,ledger.filter(e=>e.id===id));
  send(res,200,p);
}).listen(3000);
