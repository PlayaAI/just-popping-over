// A bad connection on purpose: delay, jitter, loss-like stalls, cuts and silent dead air between one rider and the server.
import { createServer, connect, type Socket } from 'node:net'; import { createServer as tlsServer } from 'node:tls'; import type { AddressInfo } from 'node:net';
export interface Road { delay:number; jitter:number; stall:number; stallMs:number }
export const ROADS:Record<string,Road>={ home:{delay:20,jitter:12,stall:.002,stallMs:120}, far:{delay:75,jitter:40,stall:.006,stallMs:250}, awful:{delay:140,jitter:90,stall:.015,stallMs:450} };
export interface Lag { port:number; bytes:number; cut():void; dead(on:boolean):void; block(on:boolean):void; close():void }
/** delay is one way, so the round trip is twice that. Order is kept, as TCP would. */
export async function lag(to:number,road:Road,tls?:{key:Buffer;cert:Buffer}):Promise<Lag>{
  const live=new Set<Socket>(); let dead=false,blocked=false; const L={bytes:0} as Lag;
  const pipe=(a:Socket,b:Socket,count:boolean)=>{ let at=0; const line:Buffer[]=[]; a.on('data',d=>{ if(count) L.bytes+=d.length; if(dead) return void ((a as any).lost=(b as any).lost=true); if((a as any).lost) return; const now=Date.now(); at=Math.max(at,now+road.delay+Math.random()*road.jitter+(Math.random()<road.stall?road.stallMs:0)); line.push(d); /* each timer sends whatever is next in line: two timers due together can fire in either order */ setTimeout(()=>{ const n=line.shift()!; if(!b.destroyed&&!(b as any).lost) b.write(n); },at-now); }); };
  const on=(c:Socket)=>{ if(blocked) return void c.destroy(); const s=connect(to,'127.0.0.1'); c.setNoDelay?.(true); s.setNoDelay(true); live.add(c); pipe(c,s,false); pipe(s,c,true); const end=()=>{ live.delete(c); if(!(c as any).lost){ c.destroy(); } s.destroy(); }; c.on('close',end); s.on('close',()=>setTimeout(end,road.delay+road.jitter+road.stallMs+50)); /* let bytes already on the road arrive */ c.on('error',()=>{}); s.on('error',()=>{}); };
  const srv=tls?tlsServer(tls,on):createServer(on); srv.on('tlsClientError',()=>{}); await new Promise<void>(r=>srv.listen(0,'127.0.0.1',r)); L.port=(srv.address() as AddressInfo).port;
  L.cut=()=>{ for(const c of live) c.destroy(); }; L.dead=on=>{ dead=on; if(on) for(const c of live) (c as any).lost=true; }; L.block=on=>{ blocked=on; if(on) L.cut(); }; L.close=()=>{ blocked=true; L.cut(); srv.close(); }; return L; }
