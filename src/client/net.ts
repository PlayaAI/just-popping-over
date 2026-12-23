import { World, moveRider } from '../shared/world.js';
import { EDITION, GUEST, makeWorld } from './edition.js';
import type { State, Held, Look, GiftSeed, Rider } from '../shared/types.js';
export interface Session { me:number; code:string; online:boolean; status:string; held:Held; act(a:string,v?:any):void; frame(dt:number,paused:boolean):State|null; close():void }
export class LocalSession implements Session {
  me=0; code=''; online=false; status='solo'; held:Held={}; w:World; private acc=0;
  constructor(name:string,look:Look,gift:GiftSeed|null){ this.w=makeWorld('solo',[name,GUEST?'Cricket (NPC)':'Cricket'],[look,{fit:look.fit===1?0:1,decor:look.decor===0?1:0}],gift); }
  act(a:string,v?:any){ this.w.act(0,{a,v}); }
  frame(dt:number,paused:boolean){ if(paused) return this.w.s; this.w.held[0]=this.held; this.acc+=Math.min(dt,.1); while(this.acc>=1/60){ this.w.step(1/60); this.acc-=1/60; } return this.w.s; }
  close(){}
}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
interface Snap { t:number; s:State }
/** Folder the page was served from, so the game also works under a path such as example.com/octopus/. */
export const BASE=typeof location==='undefined'?'':location.pathname.replace(/[^/]*$/,'');
export class RemoteSession implements Session {
  me=-1; code=''; online=true; status='connecting'; held:Held={}; why=''; go=''; rtt=0;
  private ws!:WebSocket; private raw:any={}; private snaps:Snap[]=[]; private seq=0; private sendT=0; private hist:{q:number;x:number;y:number}[]=[]; private mine:Rider|null=null; private closed=false; private tries=0; private lastKey=''; private err=[0,0]; private heard=0; private base=NaN; private jit=0; private delay=110; private play=0; private timer:any; invite='';
  constructor(private hello:any,private onChange:()=>void,private url=(location.protocol==='https:'?'wss://':'ws://')+location.host+BASE+'ws'){ this.open(); this.timer=setInterval(()=>{ const quiet=performance.now()-this.heard; if((this.status==='on'&&quiet>5000)||(this.status!=='refused'&&this.status!=='lost'&&this.ws.readyState<2&&quiet>9000)) this.fell(); },500); }
  private open(){ this.heard=performance.now(); const ws=this.ws=new WebSocket(this.url); ws.onopen=()=>ws.send(JSON.stringify({t:'hello',edition:EDITION,...this.hello})); ws.onmessage=e=>{ if(ws!==this.ws) return; this.heard=performance.now(); this.recv(JSON.parse(e.data)); }; ws.onclose=()=>{ if(ws===this.ws) this.fell(); }; ws.onerror=()=>{}; }
  /** The line closed, or went quiet without saying so. Drop that socket and try a new one. */
  private fell(){ if(this.closed||this.status==='refused'||this.status==='lost') return; const old=this.ws; old.onopen=old.onmessage=old.onclose=null; try{ old.close(); }catch{} this.heard=performance.now(); this.status='reconnecting'; this.tries++; if(this.tries>60) this.status='lost'; this.onChange(); if(this.status!=='lost') setTimeout(()=>{ if(!this.closed) this.open(); },Math.min(4000,300*this.tries)); }
  private recv(m:any){ if(m.t==='hi'){ this.me=m.me; this.code=m.code; this.invite=m.invite||''; this.base=NaN; this.play=0; this.hello={...this.hello,create:false,seedGift:false,code:m.code}; this.status='on'; this.tries=0; this.snaps=[]; this.mine=null; this.onChange(); }
    else if(m.t==='no'){ this.status='refused'; this.why=m.why; this.go=m.go||''; this.onChange(); this.ws.close(); }
    else if(m.t==='pong') this.rtt=performance.now()-m.a;
    else if(m.t==='s'){ for(const k in m.d) this.raw[k]=m.d[k]; const s={...this.raw} as State; this.clock(s.t*1000); this.snaps.push({t:s.t*1000,s}); if(this.snaps.length>24) this.snaps.shift(); const r=s.riders?.[this.me]; if(!r) return;
      if(!this.mine||this.mine.mode!==r.mode||this.mine.st!==r.st||(r.mode!=='walk'&&r.mode!=='ride')||r.work){ this.mine={...r}; this.hist=[]; this.err=[0,0]; return; } const h=this.hist.find(h=>h.q===m.k); if(h){ const ex=r.x-h.x,ey=r.y-h.y; if(Math.hypot(ex,ey)>70){ this.mine={...r}; this.hist=[]; } else { this.err=[ex,ey]; } this.hist=this.hist.filter(q=>q.q>=m.k); }
      const {x,y,vx,vy,face,lx,ly}=this.mine; this.mine={...r,x,y,vx,vy,face,lx,ly}; } }
  /** Learns the offset to server time from the quickest arrivals, and how late the slow ones run. Playback waits just long enough to hide that. */
  private clock(t:number){ const off=performance.now()-t; if(!(off>=this.base&&off-this.base<1500)) this.base=off; else this.base+=(off-this.base)*.002; this.jit=Math.max(off-this.base,this.jit*.99); }
  act(a:string,v?:any){ if(this.ws.readyState===1) this.ws.send(JSON.stringify({t:'act',a,v})); }
  frame(dt:number):State|null{ const now=performance.now(); this.sendT-=dt; const key=JSON.stringify(this.held); if(this.ws.readyState===1&&this.me>=0&&(this.sendT<=0||key!==this.lastKey)){ this.lastKey=key; this.sendT=.05; this.seq++; this.ws.send(JSON.stringify({t:'in',q:this.seq,h:this.held})); if(this.mine) this.hist.push({q:this.seq,x:this.mine.x,y:this.mine.y}); if(this.hist.length>80) this.hist.shift(); if(this.seq%40===0) this.ws.send(JSON.stringify({t:'ping',a:now})); }
    if(!this.snaps.length||!this.raw.riders) return null; const want=Math.max(100,Math.min(450,60+this.jit)); this.delay+=(want-this.delay)*Math.min(1,dt*(want>this.delay?4:.4)); const at=this.play=Math.max(this.play,now-this.base-this.delay); let a=this.snaps[0],b=a; for(const s of this.snaps){ if(s.t<=at) a=s; b=s; if(s.t>at) break; } const k=b.t>a.t?Math.min(1,Math.max(0,(at-a.t)/(b.t-a.t))):1; const S=this.snaps[this.snaps.length-1].s;
    const mixP=(p:any,q:any,keys:string[])=>{ if(!p||!q||p.st!==q.st||Math.abs(p.x-q.x)>160) return q; const o={...q}; for(const n of keys) o[n]=lerp(p[n],q[n],k); return o; };
    const W=mixP(a.s.wagon,b.s.wagon,['x','y','v','h','aim','wake']); W.curl=[lerp(a.s.wagon.curl[0],b.s.wagon.curl[0],k),lerp(a.s.wagon.curl[1],b.s.wagon.curl[1],k)];
    const riders=S.riders.map((r,i)=>mixP(a.s.riders[i],b.s.riders[i],['x','y','vx','vy','lead','eff','lx','ly'])); const npcs:any={}; for(const id in S.npcs) npcs[id]=mixP(a.s.npcs[id],b.s.npcs[id],['x','y']);
    if(this.mine&&(this.mine.mode==='walk'||this.mine.mode==='ride')&&!this.mine.work&&this.status==='on'){ const m=this.mine; moveRider(m,this.held,Math.min(dt,.05),m.st===2&&S.wx.white>.6?.6:1); const c=Math.min(1,dt*7); const cx=this.err[0]*c,cy=this.err[1]*c; m.x+=cx; m.y+=cy; this.err[0]-=cx; this.err[1]-=cy; for(const h of this.hist){ h.x+=cx; h.y+=cy; } riders[this.me]={...S.riders[this.me],x:m.x,y:m.y,vx:m.vx,vy:m.vy,face:m.face,lx:m.lx,ly:m.ly}; }
    else riders[this.me]={...riders[this.me],mode:S.riders[this.me].mode,dlg:S.riders[this.me].dlg};
    const bikes=S.bikes.map((b2,i)=>{ const o=mixP(a.s.bikes[i],b.s.bikes[i],['x','y','vx']); return {...o,rider:S.bikes[i].rider,locked:b2.locked}; });
    return {...S,t:lerp(a.s.t,b.s.t,k),wagon:W,riders,npcs,bikes}; }
  close(){ this.closed=true; clearInterval(this.timer); try{ this.ws.close(); }catch{} }
}
