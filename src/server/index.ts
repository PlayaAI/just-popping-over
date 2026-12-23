import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { Room, cleanLook } from '../shared/room.js';
import { Store } from './store.js';
const here=dirname(fileURLToPath(import.meta.url)); const PORT=+(process.env.PORT||9000),HOST=process.env.HOST||'0.0.0.0'; const store=new Store(process.env.DATA_DIR||join(here,'..','data')); const TRUST=process.env.TRUST_PROXY==='1';
/** Set BASE_PATH=/octopus when a proxy serves the game under a path and passes that path through. */
const UNDER=('/'+(process.env.BASE_PATH||'')).replace(/\/+/g,'/').replace(/\/$/,''); const inner=(p:string)=>UNDER&&p.startsWith(UNDER+'/')?p.slice(UNDER.length):p;
const rooms=new Map<string,Room>(); const ABC='BCDFGHJKLMNPQRSTVWXZ';
const newCode=()=>{ let c=''; do{ c=Array.from({length:5},()=>ABC[randomInt(ABC.length)]).join(''); }while(rooms.has(c)); return c; };
const ipOf=(q:IncomingMessage)=>(TRUST&&String(q.headers['x-forwarded-for']||'').split(',').pop()!.trim())||q.socket.remoteAddress||'?';
const buckets=new Map<string,{n:number;t:number}>(); /** n actions per window, per address */ const allow=(k:string,n:number,ms:number)=>{ const now=Date.now(),b=buckets.get(k); if(!b||now-b.t>ms){ buckets.set(k,{n:1,t:now}); return true; } return ++b.n<=n; };
const json=(r:ServerResponse,c:number,v:unknown)=>{ r.writeHead(c,{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}); r.end(JSON.stringify(v)); };
const body=(q:IncomingMessage)=>new Promise<any>((ok,no)=>{ let s='',n=0; q.on('data',c=>{ n+=c.length; if(n>12000){ no(new Error('big')); q.destroy(); } else s+=c; }); q.on('end',()=>{ try{ ok(JSON.parse(s)); }catch{ no(new Error('bad')); } }); q.on('error',no); });
const http=createServer(async(q,r)=>{ const u=new URL('http://x'+(q.url||'/')); try{ if(UNDER&&u.pathname===UNDER){ r.writeHead(302,{location:UNDER+'/'+u.search}); r.end(); return; } u.pathname=inner(u.pathname); if(u.pathname==='/guest'){ r.writeHead(302,{location:UNDER+'/guest/'+u.search}); r.end(); return; } const guest=u.pathname.startsWith('/guest/'); if(guest) u.pathname=u.pathname.slice(6);
  if(q.method==='GET'&&(u.pathname==='/'||u.pathname==='/index.html')){ r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}); r.end(readFileSync(join(here,guest?'guest.html':'index.html'),'utf8').replace('<meta charset="utf-8">','$&\n<meta name="ride-server" content="yes">')); /* tells the page it can offer two-player rides, without a second request that a slow line could lose */ return; }
  if(q.method==='GET'&&(u.pathname==='/versions'||u.pathname==='/versions/')){ if(guest||u.pathname.endsWith('/')){ r.writeHead(302,{location:UNDER+'/versions'}); r.end(); return; } r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache','x-content-type-options':'nosniff'}); r.end(readFileSync(join(here,'versions.html'),'utf8')); return; }
  if(q.method==='GET'&&u.pathname==='/api/health') return json(r,200,{ok:true,game:'popping-over',rooms:rooms.size,riding:[...rooms.values()].reduce((n,R)=>n+R.live,0),commit:process.env.COMMIT||'dev'});
  if(q.method==='GET'&&u.pathname==='/api/board') return json(r,200,{cards:store.board()});
  if(q.method==='POST'&&String(q.headers['content-type']||'').startsWith('application/json')){
    if(u.pathname==='/api/suggest'){ if(!allow('s'+ipOf(q),6,600000)) return json(r,429,{ok:false,error:'That’s a lot of cards at once. Try again in ten minutes.'}); const out=store.addCard(await body(q)); return json(r,out.ok?200:400,out); }
    if(u.pathname==='/api/stamp'){ if(!allow('t'+ipOf(q),40,600000)) return json(r,429,{ok:false}); const b=await body(q); const n=store.stamp(String(b.id||''),String(b.device||'').slice(0,64)); return json(r,n<0?404:200,{ok:n>=0,stamps:n}); } }
  json(r,404,{ok:false,error:'Not here. Try 9:15.'}); }catch(e){ const m=(e as Error).message; if(m!=='bad'&&m!=='big') console.error(m); if(!r.headersSent) json(r,m==='bad'?400:m==='big'?413:500,{ok:false,error:'That didn’t save.'}); } });
const lan=()=>Object.values(networkInterfaces()).flatMap(l=>l||[]).filter(a=>a.family==='IPv4'&&!a.internal).map(a=>`http://${a.address}:${PORT}`);
/** A host playing on localhost would otherwise hand their friend a link to the friend's own computer. */
const lanLink=(q:IncomingMessage)=>/^(localhost|127\.|\[::1\])/.test(q.headers.host||'')&&HOST!=='127.0.0.1'?lan()[0]||'':'';
const wss=new WebSocketServer({noServer:true,maxPayload:4096});
http.on('upgrade',(q,s,h)=>{ if(inner((q.url||'').split('?')[0]).replace(/^\/guest\//,'/')!=='/ws'){ s.end('HTTP/1.1 404 Not Found\r\n\r\n'); return; } wss.handleUpgrade(q,s,h,ws=>wss.emit('connection',ws,q)); });
http.on('error',(e:NodeJS.ErrnoException)=>{ console.error(e.code==='EADDRINUSE'?`Port ${PORT} is already taken. Pick another with PORT=9100.`:e.message); process.exit(1); });
wss.on('connection',(ws:WebSocket,q)=>{ let room:Room|null=null,me=-1; const send=(m:string,skippable=false)=>{ if(ws.readyState!==1||(skippable&&ws.bufferedAmount>48000)) return false; ws.send(m); return true; }; const ip=ipOf(q); let budget=0; const refill=setInterval(()=>budget=0,1000); (ws as any).alive=true; ws.on('pong',()=>(ws as any).alive=true); ws.on('error',()=>{});
  ws.on('message',d=>{ if(++budget>150) return; let m:any; try{ m=JSON.parse(String(d)); }catch{ return; }
    if(!room){ if(m?.t!=='hello'||typeof m.token!=='string'||m.token.length<8||m.token.length>64) return; if(!allow('j'+ip,40,60000)) return send(JSON.stringify({t:'no',why:'Too many tries. Give it a minute.'})); let code=String(m.code||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,5); let R:Room|undefined;
      if(m.create){ if(rooms.size>200) return send(JSON.stringify({t:'no',why:'This server is full of octopuses.'})); code=newCode(); const item=m.seedGift?store.claimGift():null; R=new Room(code,cleanLook(m.look),m.name,item?{item,origin:'player'}:{item:['headlight','bungee','bell'][randomInt(3)],origin:'camp'},m.edition==='guest'?'guest':'first'); if(process.env.POP_TEST==='1') R.w.s.riders.forEach((r,k)=>{ r.x=6900-k*30; const b=R!.w.s.bikes[k]; b.x=6930-k*60; }); rooms.set(code,R); } else R=rooms.get(code);
      if(!R) return send(JSON.stringify({t:'no',why:'No ride with that code. It may have been packed out.',gone:true})); if((m.edition==='guest'?'guest':'first')!==R.edition) return send(JSON.stringify({t:'no',why:'That ride is in the other version of the game.',go:R.edition})); const i=R.join(m.token,m.name,cleanLook(m.look),send,m.gift===true); if(i<0) return send(JSON.stringify({t:'no',why:'That ride already has two riders. She only has two hitches.'})); room=R; me=i; send(JSON.stringify({t:'hi',code,me,invite:lanLink(q)})); return; }
    if(m?.t==='ping') return send(JSON.stringify({t:'pong',a:m.a})); if(room.seats[me]?.send===send) room.msg(me,m); });
  ws.on('close',()=>{ clearInterval(refill); room?.drop(me,send); }); });
let last=performance.now(); setInterval(()=>{ const n=performance.now(),dt=(n-last)/1000; last=n; for(const [c,R] of rooms){ try{ R.tick(dt); const g=R.outgoingGift(); if(g) store.addGift(g); }catch(e){ console.error('room error',e); } if(!R.live&&R.idle>900) rooms.delete(c); } },1000/60);
setInterval(()=>{ for(const ws of wss.clients){ if(!(ws as any).alive){ ws.terminate(); continue; } (ws as any).alive=false; ws.ping(); } const now=Date.now(); for(const [k,b] of buckets) if(now-b.t>700000) buckets.delete(k); },5000);
for(const sig of ['SIGTERM','SIGINT'] as const) process.on(sig,()=>{ for(const ws of wss.clients) ws.close(1012); http.close(); setTimeout(()=>process.exit(0),300); });
http.listen(PORT,HOST,()=>{ console.log(`\n  Just Popping Over to 9:00\n  This computer:  http://localhost:${PORT}`); if(HOST!=='127.0.0.1') for(const u of lan()) console.log(`  Same Wi-Fi:     ${u}`); console.log(''); });
