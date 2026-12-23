import http from 'node:http';
import {randomUUID} from 'node:crypto';
const slots=new Map(), claims=new Map();
const page=`<!doctype html><html lang="en"><title>CareBridge</title><meta name="viewport" content="width=device-width">
<style>body{font:16px system-ui;max-width:28rem;margin:2rem auto;padding:0 1rem}label,input,button{display:block;margin:.4rem 0}</style>
<main><h1>Book a consultation</h1><label>Patient<input id="u"></label><label>Slot<input id="s"></label><button>Book slot</button><p role="status"></p></main>
<script>const $=i=>document.getElementById(i);document.querySelector('button').onclick=async()=>{
const r=await fetch('/slots/'+encodeURIComponent($('s').value),{method:'POST',headers:{'x-user':$('u').value,'x-role':'patient'}});
const d=await r.json();document.querySelector('[role=status]').textContent=d.error||'Booked'}</script>`;
const send=(res,code,body)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(body))};
const next={SUBMITTED:['APPROVED','DENIED'],DENIED:['APPEALED'],APPEALED:['APPROVED','DENIED']};
http.createServer((req,res)=>{
  if(req.url==='/'){res.writeHead(200,{'content-type':'text/html'});return res.end(page)}
  const user=req.headers['x-user'],role=req.headers['x-role'];
  if(!user)return send(res,401,{error:'Sign in required'});
  const [,kind,id,action]=req.url.split('/');
  if(kind==='slots'){
    if(role!=='patient')return send(res,403,{error:'Patients only'});
    if(slots.has(id))return send(res,409,{error:'Slot taken'});
    slots.set(id,user);return send(res,201,{id});
  }
  if(kind!=='claims')return send(res,404,{error:'Not found'});
  if(!id){
    if(role!=='doctor')return send(res,403,{error:'Doctors only'});
    const c={id:randomUUID(),patient:req.headers['x-patient'],doctor:user,status:'SUBMITTED',audit:['SUBMITTED']};
    claims.set(c.id,c);return send(res,201,c);
  }
  const c=claims.get(id);
  if(!c||(role!=='adjudicator'&&![c.patient,c.doctor].includes(user)))return send(res,404,{error:'Not found'});
  if(action){
    const to=action.toUpperCase();
    if(to==='APPEALED'?user!==c.patient:role!=='adjudicator')return send(res,403,{error:'Not allowed'});
    if(!next[c.status]?.includes(to))return send(res,409,{error:'Invalid transition'});
    c.status=to;c.audit.push(to);
  }
  send(res,200,c);
}).listen(3000);
