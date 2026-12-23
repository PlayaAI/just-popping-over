// One private ride. Transport-neutral: the Node server wraps it in WebSockets, tests call it directly.
import { World } from './world.js';
import { GuestWorld } from './guest.js';
import type { GiftSeed, Held, Look, State } from './types.js';
/** Which version of the night this is. Two riders have to be in the same one. */
export type Edition='first'|'guest';
export const HELD=['l','r','u','d','brake','fold','pfold'] as const;
const ACTS=new Set(['choice','close','use','bell','lock','gest','pin','park','swap','cricket','reset','eye','ask','power']);
export const cleanName=(s:unknown)=>String(s??'').replace(/[^\p{L}\p{N} .'’-]/gu,'').trim().slice(0,16)||'Rider';
export const cleanLook=(l:any):Look=>({fit:Math.max(0,Math.min(3,l?.fit|0)),decor:Math.max(0,Math.min(3,l?.decor|0))});
/** Returns false when the rider's connection is too backed up to take a snapshot. */
export type Send=(m:string,skippable?:boolean)=>boolean;
export interface Seat { token:string; send:Send|null; sent:Record<string,string>; heard:number; ack:number; name:string; gift:boolean }
const round=(_k:string,v:any)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*100)/100:v;
export class Room {
  w:World; seats:(Seat|null)[]=[null,null]; acc=0; net=0; idle=0; touched=Date.now(); giftSaved=false;
  constructor(public code:string,look:Look,name:string,gift:GiftSeed|null,public edition:Edition='first'){ this.w=new (edition==='guest'?GuestWorld:World)('coop',[cleanName(name),'Friend'],[look,{fit:1,decor:0}],gift); }
  /** Your old seat if the token matches, then a free one, then one whose rider is gone: a friend who comes back in a new tab has a new token, and the code is the key. Returns -1 when two riders are connected. */
  join(token:string,name:string,look:Look,send:Send,gift:boolean){
    let i=this.seats.findIndex(s=>s?.token===token); const back=i>=0; if(i<0) i=this.seats.findIndex(s=>!s); if(i<0) i=this.seats.findIndex(s=>!s!.send); if(i<0) return -1; const fresh=!this.seats[i];
    if(back) this.seats[i]!.send?.(JSON.stringify({t:'no',why:'This ride is now open in another tab.'})); const said=cleanName(name),nm=this.seats[1-i]?.name===said?said.slice(0,12)+' Too':said; this.seats[i]={token,send,sent:{},heard:Date.now(),ack:0,name:nm,gift}; const r=this.w.s.riders[i]; if(!back) r.look=cleanLook(look);
    if(i===0&&fresh){ r.present=true; r.online=true; } else this.w.rejoin(i,nm); this.touched=Date.now(); return i; }
  drop(i:number,send:Send){ const s=this.seats[i]; if(!s||s.send!==send) return; s.send=null; this.w.leave(i); this.touched=Date.now(); }
  msg(i:number,m:any){ if(!m||typeof m!=='object') return; this.touched=Date.now(); const r=this.w.s.riders[i]; if(m.t==='in'){ const h:Held={}; for(const k of HELD) if(m.h?.[k]) (h as any)[k]=true; this.w.held[i]=h; this.seats[i]!.ack=m.q|0; this.seats[i]!.heard=this.touched; } else if(m.t==='act'&&ACTS.has(m.a)&&!r.bot){ this.w.act(i,{a:m.a,v:typeof m.v==='string'?m.v.slice(0,12):typeof m.v==='number'?m.v:undefined}); } }
  get live(){ return this.seats.filter(s=>s?.send).length; }
  tick(dt:number){ if(!this.live){ this.idle+=dt; return; } this.idle=0; const now=Date.now(); this.seats.forEach((s,i)=>{ if(s?.send&&now-s.heard>1200&&!this.w.s.riders[i].bot) this.w.held[i]={}; }); /* a frozen tab must not keep pulling */ this.acc+=Math.min(dt,.25); while(this.acc>=1/60){ this.w.step(1/60); this.acc-=1/60; } this.net+=dt; if(this.net<.045) return; this.net=0;
    const s=this.w.s as any,all:Record<string,string>={}; for(const k in s){ const j=JSON.stringify(s[k],round); if(j!==undefined) all[k]=j; }
    for(const q of this.seats) if(q?.send){ const d=Object.keys(all).filter(k=>q.sent[k]!==all[k]); if(d.length&&q.send(`{"t":"s","k":${q.ack},"d":{${d.map(k=>JSON.stringify(k)+':'+all[k]).join()}}}`,true)) for(const k of d) q.sent[k]=all[k]; } }
  /** A finished pair may leave one approved item for a stranger. Both riders have to have opted in. */
  outgoingGift(){ const s:State=this.w.s; if(this.giftSaved||s.phase!=='postcard'||!['headlight','bungee','bell'].includes(s.f.box)) return null; if(!this.seats.filter(Boolean).every(q=>q!.gift)) return null; this.giftSaved=true; return s.f.box as string; }
}
