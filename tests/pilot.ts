// A scripted player that only uses the inputs a person has: held keys, E, F, choices.
import { World } from '../src/shared/world.js';
import { P, LEN, lane, elev } from '../src/shared/data.js';
import type { Held } from '../src/shared/types.js';
export class Pilot {
  dt=1/30; log:string[]=[];
  constructor(public w:World, public i=0, public both=false){}
  get s(){ return this.w.s; } get r(){ return this.w.s.riders[this.i]; }
  tick(h:Held={},h2?:Held){ this.w.held[this.i]=h; if(h2) this.w.held[1-this.i]=h2; this.w.step(this.dt); const t=this.s.toast.at(-1); if(t&&!this.log.includes(t.text)) this.log.push(t.text); this.check(); }
  check(){ const s=this.s; for(const r of s.riders) if(![r.x,r.y,r.vx].every(Number.isFinite)) throw new Error('NaN rider'); if(!Number.isFinite(s.wagon.x+s.wagon.y+s.wagon.v)) throw new Error('NaN wagon'); }
  wait(t:number,h:Held={}){ for(let k=0;k<t/this.dt;k++) this.tick(h); }
  until(f:()=>boolean,max=60,h:()=>Held=()=>({})){ let t=0; while(!f()){ this.tick(h()); t+=this.dt; if(t>max) throw new Error('timed out in '+this.s.phase+' at '+Math.round(this.r.x)+','+Math.round(this.r.y)+' st'+this.r.st+' wagon '+Math.round(this.s.wagon.x)+' last: '+this.log.at(-1)); } }
  goto(x:number,y:number,tol=14,max=140){ this.until(()=>Math.abs(this.r.x-x)<tol&&Math.abs(this.r.y-y)<8&&Math.abs(this.r.vx)<40,max,()=>{ const r=this.r,d=x-r.x,h:Held={}; const stop=r.mode==='ride'?r.vx*r.vx/480+6:4; if(Math.abs(d)>tol*.6){ if(Math.abs(d)<stop&&r.vx*d>0) h.brake=true; else d>0?h.r=true:h.l=true; } else h.brake=true; if(Math.abs(y-r.y)>5) y>r.y?h.d=true:h.u=true; return h; }); this.wait(.15,{brake:true}); }
  use(id:string){ const h=this.w.hits(this.i).find(h=>h.id===id); const b=this.w.best(this.i); if(b?.id!==id) throw new Error(`wanted ${id}, E does ${b?.id} (${h?`target ${Math.round(h.x)},${Math.round(h.y)}`:'not offered'}) me ${Math.round(this.r.x)},${Math.round(this.r.y)} phase ${this.s.phase}`); this.w.act(this.i,{a:'use'}); this.tick(); }
  find(id:string){ const h=this.w.hits(this.i).filter(h=>h.id===id).sort((a,b)=>Math.abs(a.x-this.r.x)-Math.abs(b.x-this.r.x))[0]; if(!h) throw new Error('not offered: '+id+' in '+this.s.phase); return h; }
  gouse(id:string,dy=0){ const h=this.find(id); this.goto(h.x,Math.max(4,Math.min(96,h.y+dy)),10); this.use(id); }
  say(c:number){ if(!this.r.dlg) throw new Error('no dialog open'); this.w.act(this.i,{a:'choice',v:c}); this.tick(); }
  haul(done:()=>boolean,opt:{fold?:(b:number)=>boolean;y?:()=>number}={},max=200){ this.until(done,max,()=>{ const w=this.s.wagon,h:Held={r:true}; const [c]=lane(w.st,w.x+70); const ty=opt.y?opt.y():c; if(ty<w.y-3) h.u=true; if(ty>w.y+3) h.d=true; const me=this.r.side; const f=opt.fold||(()=>true); h.fold=f(me); h.pfold=f(1-me); if(this.both) this.w.held[1-this.i]={r:true,u:h.u,d:h.d,fold:h.pfold}; return h; }); }
}
export { P, LEN };

