import { S, LEN, P, REPAIR, RACKS, BUNTING, CHAIRS, SCULPT, elev, lane, GIFTS, PROPS, MOOP, NAMES } from './data.js';
import type { State, Rider, Held, Bike, Npc, Ev, Phase, Moop, GiftSeed, Look } from './types.js';

const clamp=(v:number,a:number,b:number)=>v<a?a:v>b?b:v;
const ease=(v:number,t:number,k:number,dt:number)=>v+(t-v)*(1-Math.exp(-k*dt));
export const HITCH=158, REACH=36, LEADMAX=26;
export interface Act { a:string; v?:any }
export interface Hit { id:string; label:string; x:number; y:number; rad:number }

/** Movement for one rider. Pure, so the client can predict with the same code the authority runs. */
export function moveRider(r:Rider, h:Held, dt:number, slow=1){
  const dx=(h.r?1:0)-(h.l?1:0), dy=(h.d?1:0)-(h.u?1:0);
  if(r.mode==='walk'){
    const sp=(r.carry?48:64)*slow, n=dx&&dy?.78:1;
    r.vx=ease(r.vx,dx*sp*n,11,dt); r.vy=ease(r.vy,dy*42*n,11,dt);
    if(dx) r.face=dx;
    if(dx||dy){ const L=Math.hypot(dx,dy); r.lx=ease(r.lx,dx/L,9,dt); r.ly=ease(r.ly,dy/L,9,dt); }
  } else if(r.mode==='ride'){
    const max=(r.bike===2?88:112)*slow, v=Math.abs(r.vx), acc=r.bike===2?170:72;
    const sl=(elev(r.st,r.x+6)-elev(r.st,r.x-6))/12;
    if(h.brake) r.vx-=Math.sign(r.vx)*Math.min(v,240*dt);
    else if(dx && (dx===r.face || v<10)){ r.face=dx; r.vx+=dx*acc*(1-Math.min(1,v/max)*.92)*dt; if(Math.abs(r.vx)>max) r.vx=ease(r.vx,dx*max,2,dt); }
    else if(dx) r.vx-=Math.sign(r.vx)*Math.min(v,170*dt);
    else r.vx-=Math.sign(r.vx)*Math.min(v,11*dt);
    r.vx-=sl*120*dt;
    r.vy=ease(r.vy,dy*(16+Math.abs(r.vx)*.46),dy?4.5:3,dt);
    r.lx=ease(r.lx,r.face,6,dt); r.ly=ease(r.ly,0,6,dt);
  } else { r.vx=0; r.vy=0; if(r.mode==='sit'||r.mode==='tow') return; }
  r.x+=r.vx*dt; r.y=clamp(r.y+r.vy*dt,3,98);
}

export class World {
  s:State; held:Held[]=[{},{}];
  protected q:{t:number;f:()=>void}[]=[]; protected tid=1; protected gift:GiftSeed|null;
  protected entry:[number,number,number][]=[[0,P.start,40],[0,P.start,60]];
  protected lastV=0; protected calm=0; protected stuck=0; protected bonk=0; protected bots=[0,0]; protected away=[0,0]; protected pinned=0; protected lockAway=0;
  protected touched=new Set<string>(); protected swapAsk={who:-1,t:-99}; protected secondT=0; protected swing=0; protected tended=0;

  constructor(mode:'solo'|'coop', names:[string,string], looks:[Look,Look], gift:GiftSeed|null=null){
    this.gift=gift;
    const rider=(i:number):Rider=>({i,name:names[i],present:i===0||mode==='solo',online:true,bot:mode==='solo'&&i===1,look:looks[i],
      st:0,x:P.start+i*46,y:46+i*24,vx:0,vy:0,face:1,mode:'walk',bike:-1,side:-1,lead:0,eff:0,fold:false,brake:false,lx:1,ly:0,dlg:null,carry:'',crank:0,lamp:null,bell:-9,work:null,gest:'',gestT:-9,pin:''});
    const bike=(id:number,name:string,owner:number,x:number,y:number):Bike=>({id,name,owner,st:0,x,y,vx:0,face:1,locked:false,rider:-1,hitched:false});
    this.s={t:0,phase:'errand',pt:0,tod:0,mode,riders:[rider(0),rider(1)],
      bikes:[bike(0,'Melissa',0,P.start+34,42),bike(1,'Kevin',1,P.start+80,66),bike(2,'the loaner trike',-1,P.rack0-50,18),bike(3,'Gerald, Dave’s spare',-1,P.dave-90,14)],
      wagon:{st:0,x:P.octo,y:44,v:0,h:0,brake:true,curl:[1,1],aim:.1,wake:0,look:0,chair:-1,sash:-1,pin:-1,snag:null,parts:4,bow:-9,jam:false},
      npcs:{},say:{},f:{lamp:'held',kit:['headlight','bungee','bell'],spare:true},items:[],ev:[],trail:['home'],
      wx:{warn:0,gust:0,white:0},second:0,show:null,cover:new Array(17*4).fill(0),toast:[],echo:null,cine:null,
      seq:{x:1690+Math.floor(Math.random()*380),y:30+Math.floor(Math.random()*40),got:-1,hint:0},card:null};
    const n=(id:string,st:number,x:number,y:number,pose:string,face=1,vis=true)=>{this.s.npcs[id]={id,st,x,y,tx:x,ty:y,sp:40,face,pose,vis};};
    n('robe',0,P.start+30,20,'run'); n('bo',0,P.mechs-16,14,'work'); n('tuck',0,P.mechs+26,16,'idle',-1);
    n('prof',0,P.hold,18,'lecture'); n('wren',0,P.hold+128,22,'shy',-1); n('sol',0,P.wind-60,18,'work');
    n('dave',0,P.dave,30,'idle',-1); n('cone',0,P.cone,50,'cone',-1); n('ines',3,P.bench,10,'work',-1);
    n('gil',3,P.shrimp-150,30,'idle',-1); n('kit',3,P.kit3,20,'idle',-1); n('miso',2,P.shelter+36,14,'idle',-1);
    n('cook',3,2480,12,'idle',-1,false); n('june',3,2500,14,'idle',-1,false); n('teo',3,2520,14,'idle',-1,false);
    n('noodle',1,590,92,'sit',-1); n('witness',0,-500,14,'idle',1,false); n('helper',0,-500,14,'idle',1,false);
    for(const [id,name,kind,st,x,y,,,echo] of MOOP) this.s.items.push({id,name,kind,st,x,y,got:-1,early:false,seen:false,ping:false,echo,live:x>=0});
    this.s.npcs.robe.tx=1500; this.s.npcs.robe.sp=88;
    this.at(.9,()=>this.say('robe','You’re my landmark!',3.2)); this.at(5,()=>this.say('robe','Come back! I live next to you!',3));
    this.at(14,()=>{this.s.npcs.robe.vis=false;});
  }
  // ---------- plumbing
  at(t:number,f:()=>void){ this.q.push({t:this.s.t+t,f}); }
  say(id:string,text:string,dur?:number){ const n=this.s.npcs[id]; this.s.say[id]={text,until:this.s.t+(dur??1.6+text.length*.055),st:n?n.st:id==='octavia'?this.s.wagon.st:-1}; }
  /** Lines in order, each waiting for the last. Returns when the final line ends. */
  lines(l:[string,string][],d=0){ for(const [id,t] of l){ const len=1.7+t.length*.052; this.at(d,()=>this.say(id,t,len)); d+=len+.15; } return d; }
  toast(text:string,to=-1){ this.s.toast.push({id:this.tid++,text,to}); if(this.s.toast.length>6) this.s.toast.shift(); }
  ev(k:string,who=-1,side=-1){ const w=this.s.wagon; if(this.s.ev.filter(e=>e.k===k).length>=3) return; const r=who>=0?this.s.riders[who]:null; this.s.ev.push({k,who,side,st:r?r.st:w.st,x:Math.round(r?r.x:w.x),t:Math.round(this.s.t)}); }
  has(k:string){ return this.s.ev.some(e=>e.k===k); }
  go(p:Phase){ this.s.phase=p; this.s.pt=0; }
  visit(k:string){ const t=this.s.trail; if(t[t.length-1]!==k&&t.length<24) t.push(k); }
  walkTo(id:string,x:number,y:number,sp=46){ const n=this.s.npcs[id]; n.tx=x; n.ty=y; n.sp=sp; }
  put(id:string,st:number,x:number,y:number,pose='idle',face=1){ const n=this.s.npcs[id]; Object.assign(n,{st,x,y,tx:x,ty:y,pose,face,vis:true}); }
  other(i:number){ return this.s.riders[1-i]; }
  bySide(b:number){ return this.s.riders.find(r=>r.side===b&&r.present)||null; }
  get hitched(){ return this.s.riders.filter(r=>r.mode==='tow').length; }

  // ---------- what E would do right now
  hits(i:number):Hit[] {
    const s=this.s,r=s.riders[i],w=s.wagon,o:Hit[]=[],ph=s.phase,f=s.f;
    const add=(st:number,id:string,label:string,x:number,y:number,rad=46)=>{ if(st===r.st) o.push({id,label,x,y,rad}); };
    const pre=ph==='errand'||ph==='hitch'||ph==='haul';
    if(r.mode==='tow'){ if(Math.abs(w.v)<6) return [{id:'unhitch',label:'Unhitch and hop off',x:r.x,y:r.y,rad:999}]; return []; }
    if(r.mode==='eye') return [{id:'leave',label:'Leave the lens where it is',x:r.x,y:r.y,rad:999}];
    if(r.mode==='hold') return [{id:'holdopts',label:'Free your hands',x:r.x,y:r.y,rad:999}];
    if(r.mode==='crank') return [{id:'leave',label:'Latch it and step back',x:r.x,y:r.y,rad:999}];
    if(r.mode==='sit') return [{id:'leave',label:'Get up',x:r.x,y:r.y,rad:999}];
    // errand
    if(ph==='errand'&&f.lamp==='held') add(0,'lamp','Return Dave’s headlamp',P.dave,30,54);
    if(pre){
      add(0,'kit','Check the kit: water, lights, lock',P.kit,14,34);
      if(s.npcs.robe) add(0,'mechs','Say hello to the bike mechanics',P.mechs,14,50);
      add(0,'cut','Take the open-playa shortcut',P.cut0,14,44); add(4,'cutB','Back to 9:00 Street',60,50,44); add(4,'cutE','Rejoin 9:00 Street',LEN[4]-60,50,54); add(0,'cut1','Take the open playa back',P.cut1,14,40);
      if(!f.held) add(0,'rope','“Could you just… hold this?”',P.hold-34,30,40);
      else if(f.held==='done'&&!f.exit) add(0,'exit','Practice the perfect exit',P.hold,28,46);
      if(!f.wren) add(0,'wren','Talk to the quiet one by the water',P.hold+128,24,38);
      if(!f.moth) { add(0,'crankA','Take the wing crank',P.wind-34,34,30); add(0,'crankB','Take the shadow crank',P.wind+44,34,30); }
      else if(!f.gift&&f.spare) add(0,'moth','Offer the moth your spare lamp, or don’t',P.wind,34,40);
      add(3,'peek','Listen in at the workbench',P.bench,18,46);
    }
    if(f.chairPark&&(ph==='haul'||ph==='setup')) add(w.st,'chairdown','Set the noodle person down gently',w.x-84,w.y+34,34);
    // the wagon
    if(ph==='hitch'||ph==='haul'){
      const hx=w.x+HITCH-14;
      if(!this.bySide(0)) add(w.st,'hitch0','Clip in: near hitch  ▲',hx,w.y+20,44);
      if(!this.bySide(1)) add(w.st,'hitch1','Clip in: far hitch  ■',hx,w.y-20,44);
      if(w.jam) add(w.st,'jam','Help Dave free the gear',w.x-40,w.y+30,44);
      if(w.snag) add(w.st,'free','Untangle her by hand',w.x+20,w.y+(w.snag.bank?-30:30),56);
      if(ph==='haul'&&w.st===3&&!f.shrimp&&w.x>380) add(3,'shadow','Swing her eye toward the shrimp',w.x+62,w.y+22,34);
      add(0,'cone','Negotiate with the municipal cone',s.npcs.cone.x,s.npcs.cone.y,f.cone?0:50);
      add(0,'fork','Propose a route',P.fork+60,12,60);
      if(!f.archUp) add(1,'arch','Ask people to raise the arch',P.arch-60,14,60);
      if(!f.miso) add(2,'miso','Accept a measuring cup of soup',P.shelter+36,16,50);
      if(!f.shrimp) add(3,'gil','Talk to the shrimp’s driver',P.shrimp-150,30,48);
      if(w.st===3&&w.x>P.park0&&w.x<P.corner1&&Math.abs(w.v)<8) { const L=w.x<=P.park1+20?'Raise the show here':w.x>=P.corner0-10?'Raise the show here, around the corner':''; if(L) add(3,'stage',L,w.x+30,w.y+26,70); }
    }
    if((ph==='haul'||ph==='setup')&&!f.second&&!f.corner){
      if(f.kitTalk&&!f.prop) add(3,'card','Read the card clipped to the wagon',w.st===3&&w.x>1000?w.x-70:P.kit3+34,w.st===3&&w.x>1000?w.y+30:26,42);
      if(f.prop&&f.propAt&&!r.carry&&!s.riders.some(q=>q.carry===f.prop)) add(3,'take','Take the '+PROPS[f.prop].name,f.propAt[0],f.propAt[1],40);
    }
    if(ph==='setup'){
      if(!s.riders.some(q=>q.mode==='eye')) add(3,'eye','Swivel Octavia’s eye',w.x+62,w.y+20,36);
      if(!f.cloth) add(3,'cloth','Unfold her arms into a screen',w.x-52,w.y+26,40);
      if(f.cloth&&f.focus) add(3,'begin','Start the show',w.x+8,w.y+32,30);
    }
    if(ph==='show'||ph==='party'){
      add(3,'sit','Sit and watch',1650,90,40); add(3,'sit2','Sit and watch',1810,92,40);
      if(ph==='party'){ add(3,'eye','Play with the projector',w.x+62,w.y+20,36); if(s.pt>25) add(3,'dawn','Tell Dave you’re ready for dawn',s.npcs.dave.x,s.npcs.dave.y,46); add(3,'inesparty','Say hi to Ines',s.npcs.ines.x,s.npcs.ines.y,34); }
    }
    if(ph==='strike'){
      if(!f.sFold) add(3,'sFold','Fold both banks of arms',w.x-52,w.y+26,42);
      if(!f.sCloth) add(3,'sCloth','Stow the projection cloth',f.cx||1960,30,60);
      if(!f.sUnder) add(3,'sUnder','Check underneath the wagon',w.x+44,w.y+28,34);
      if(f.prop&&!f.sProp) add(3,'sProp','Return the '+PROPS[f.prop].name,s.npcs[PROPS[f.prop].owner].x,s.npcs[PROPS[f.prop].owner].y,46);
      if(w.chair>=0&&!f.sChair) add(3,'sChair','Return the chair to its rightful owner',w.x-86,w.y+36,44);
    }
    if(ph==='sweep'||ph==='boss') add(3,'plant',r.lamp?'Pick your lamp back up':'Plant your lamp here',r.lamp?r.lamp.x:r.x,r.lamp?r.lamp.y:r.y,r.lamp?26:ph==='boss'?999:0);
    if(ph==='boss'&&s.seq.got<0){ const g=this.glint(i); if(g) add(3,'sequin','Pick up the sequin',s.seq.x,s.seq.y,26); }
    if(ph==='leave'){
      if(!f.box) add(3,'box','The box for someone we haven’t met',s.npcs.kit.x,s.npcs.kit.y,50);
      if(!f.bags) add(3,'bags','Load the bags, hardware and lost property',P.truck-60,40,50);
      if(f.bags&&!f.home) add(3,'home','Send the wagon and bikes home',P.truck-60,40,50);
    }
    if(pre||ph==='party') add(3,'booth','Somebody Should Build That',P.booth,14,50);
    for(const m of s.items) if(m.live&&m.got<0&&m.st===r.st) add(m.st,'item:'+m.id,'Pick up '+m.name,m.x,m.y,ph==='sweep'&&m.seen?30:r.mode==='ride'?0:22);
    if(pre) for(const p of REPAIR) { const b=s.bikes[i]; if(b.rider<0&&(b.st!==r.st||Math.abs(b.x-r.x)>160)&&!b.locked&&!b.hitched) add(p.st,'recall','Ring for '+b.name+' at the repair stand',p.x,14,40); }
    // bikes
    if(r.mode==='walk'&&!r.carry&&(pre||ph==='party'||ph==='setup')) for(const b of s.bikes) if(b.rider<0&&!b.hitched&&(b.owner===i||b.owner<0)&&!b.locked) add(b.st,'bike'+b.id,'Hop on '+b.name,b.x,b.y,30);
    if(r.carry) o.push({id:'drop',label:'Set the '+PROPS[r.carry].name+' down',x:r.x+30,y:r.y,rad:40});
    return o;
  }
  best(i:number):Hit|null {
    const r=this.s.riders[i]; let b:Hit|null=null,bd=9;
    for(const h of this.hits(i)){ if(h.rad<=0) continue; /* you can always plant a lamp, so it must never win over the thing in front of you */ const d=h.id==='plant'&&!r.lamp?.99:Math.hypot(h.x-r.x,(h.y-r.y)*.8)/h.rad; if(d<1&&d<bd){bd=d;b=h;} }
    if(r.mode==='ride'&&(!b||b.id.startsWith('bike'))) return Math.abs(r.vx)<46?{id:'off',label:'Hop off',x:r.x,y:r.y,rad:1}:null;
    return b;
  }
  /** Can this rider see the sequin flash? Needs a lamp on it, and an eye at a different angle from that lamp. */
  glint(i:number){
    const s=this.s,q=s.seq,v=s.riders[i]; if(v.st!==3) return false;
    const src=s.riders.filter(r=>r.st===3&&r.present).map(r=>r.lamp?{...r.lamp,own:-1}:{x:r.x,y:r.y,lx:r.lx,ly:r.ly,own:r.i});
    return src.some(L=>{ if(L.own===i) return false; if(!this.lit(L,q.x,q.y,190)) return false; if(Math.hypot(v.x-q.x,v.y-q.y)>120) return false;
      const a=Math.atan2(L.y-q.y,L.x-q.x), b=Math.atan2(v.y-q.y,v.x-q.x); return Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))>.6; });
  }
  lit(L:{x:number;y:number;lx:number;ly:number},x:number,y:number,len=150){ const dx=x-L.x,dy=(y-L.y)*1.3,d=Math.hypot(dx,dy); if(d>len) return false; if(d<16) return true; const n=Math.hypot(L.lx,L.ly)||1; return (dx*L.lx+dy*L.ly)/(d*n)>.8; }

  // ---------- player actions
  act(i:number,m:Act){
    const s=this.s,r=s.riders[i]; if(!r) return;
    if(m.a==='choice'){ const d=r.dlg; if(!d||!(m.v>=0&&m.v<d.opts.length)) return; r.dlg=null; this.choose(i,d.id,m.v|0); return; }
    if(m.a==='close'){ r.dlg=null; return; }
    if(m.a==='use'){ if(r.dlg) return; const h=this.best(i); if(h) this.use(i,h.id); return; }
    if(m.a==='bell'){ r.bell=s.t; this.bell(i); return; }
    if(m.a==='lock'){ this.lock(i); return; }
    if(m.a==='gest'){ if(r.mode==='walk'||r.mode==='sit'||r.mode==='tow'){ r.gest=['wave','dance','bow'][m.v|0]||'wave'; r.gestT=s.t; } return; }
    if(m.a==='pin'){ const v=String(m.v); if(['short','scenic',''].includes(v)){ r.pin=v; if(v) this.toast(r.name+' votes for the '+(v==='short'?'short way':'scenic way')+'.'); } return; }
    if(m.a==='park'){ if(r.mode==='tow'&&Math.abs(s.wagon.v)<14){ s.wagon.brake=!s.wagon.brake; if(!s.wagon.brake) s.f.rolled=s.t; } return; }
    if(m.a==='swap'){ this.swap(i); return; }
    if(m.a==='cricket'){ const o=this.other(i); if(!o.present||!o.online){ this.cricket(o.i); } return; }
    if(m.a==='reset'){ this.offerReset(true); return; }
  }
  cricket(i:number){ const r=this.s.riders[i],o=this.other(i); if(r.bot) return; if(!r.present){ r.present=true; r.st=o.st; r.x=clamp(o.x-90,10,LEN[o.st]-10); r.y=70; } r.bot=true; r.online=true; this.s.f.botName=r.name; r.name='Cricket'; r.dlg=null; this.toast(this.s.phase==='sweep'||this.s.phase==='boss'?'Dave packs your friend’s gear. Cricket takes the next strip over.':'Cricket is riding with you now. Cricket is not a person on the internet.'); }
  leave(i:number){ const r=this.s.riders[i],o=this.other(i); r.online=false; this.held[i]={}; r.dlg=null; r.vx=0; if(r.mode==='tow'||o.mode==='tow'){ this.s.wagon.brake=true; } if(r.mode==='eye'||r.mode==='hold'||r.mode==='crank') r.mode='walk'; if(r.carry) this.drop(r);
    if(o.present&&!o.bot) this.toast(r.name+' dropped out. The parking brake is on and their place is saved.',o.i);
    this.at(5,()=>{ if(!r.online&&!r.bot&&o.online&&!o.bot) o.dlg={id:'cricket',who:'Cricket',text:'Your friend’s connection wandered off. I can take that side until they’re back.',opts:['Ride with Cricket for now','Wait for them']}; }); }
  rejoin(i:number,name:string){ const r=this.s.riders[i],o=this.other(i); const was=r.bot; r.bot=false; r.online=true; r.name=name; if(!r.present){ r.present=true; if(o.st===0&&o.x>P.start+700){ this.toast(name+' just arrived back at camp. Go get them, or let them catch up.'); } } if(o.dlg?.id==='cricket') o.dlg=null; if(was) this.toast(name+' is back. Cricket waves and melts into the dust.'); }
  bell(i:number){
    const s=this.s,r=s.riders[i];
    if(s.phase==='sweep'||s.phase==='boss'){ let b:Moop|null=null,bd=170; for(const m of s.items){ if(!m.live||m.got>=0||!m.seen||m.st!==r.st) continue; const d=Math.hypot(m.x-r.x,m.y-r.y); if(d<bd){bd=d;b=m;} } if(b){ b.ping=true; this.toast(r.name+' pings something small.',1-i);} }
    const b=s.bikes[i]; if(s.f.wander&&s.f.wander.bike===i&&s.f.wander.stage===2&&b.st===r.st&&Math.abs(b.x-r.x)<420) this.say('witness','Hear that? She answered.',2.5);
  }
  lock(i:number){
    const s=this.s,r=s.riders[i]; const b=s.bikes[i];
    if(r.mode==='ride'&&r.bike===i&&Math.abs(r.vx)<50) this.off(r);
    if(r.mode!=='walk'&&r.mode!=='sit') return;
    if(b.st!==r.st||Math.hypot(b.x-r.x,b.y-r.y)>48||b.hitched){ this.toast(b.hitched?b.name+' is hitched and going nowhere.':'Stand next to '+b.name+' to lock up.',i); return; }
    b.locked=!b.locked; s.f['lk'+i]=s.t; this.toast(b.locked?'Click. '+b.name+' stays exactly here.':b.name+' is unlocked.',i);
  }
  off(r:Rider){ const b=this.s.bikes[r.bike]; if(b){ b.rider=-1; b.x=r.x; b.y=r.y; b.st=r.st; b.vx=0; b.face=r.face; } r.mode='walk'; r.bike=-1; r.vx*=.4; r.y=clamp(r.y+11,3,98); }
  mount(r:Rider,id:number){ const b=this.s.bikes[id]; if(b.rider>=0||b.locked) return; b.st=r.st; r.mode='ride'; r.bike=id; b.rider=r.i; r.x=b.x; r.y=b.y; r.face=b.face; r.vx=0; const w=this.s.f.wander; if(w&&w.bike===id&&w.stage<3){ w.stage=3; if(!this.has('rehearsal')) this.ev('rehearsal',r.i); this.toast(b.name+' has no comment about the rehearsal.',r.i); if(this.s.f.gift1==='bell'&&!this.s.f.giftUsed) this.useGift(); } }
  swap(i:number){ const w=this.s.wagon,s=this.s,a=s.riders[0],b=s.riders[1]; if(a.mode!=='tow'||b.mode!=='tow') return; if(Math.abs(w.v)>8){ this.toast('Stop first, then swap sides.',i); return; }
    if(!this.other(i).bot&&!(this.swapAsk.who===1-i&&s.t-this.swapAsk.t<8)){ this.swapAsk={who:i,t:s.t}; this.toast(s.riders[i].name+' wants to swap sides. Press Q to agree.',1-i); this.toast('Asked to swap. Waiting for a yes.',i); return; }
    [a.side,b.side]=[b.side,a.side]; a.lead=b.lead=0; this.swapAsk.who=-1; this.toast('Sides swapped. Your arms are the other four now.'); }
  hitch(r:Rider,side:number){
    const s=this.s,w=s.wagon; if(this.bySide(side)) return;
    if(r.mode==='walk'){ const b=s.bikes.find(b=>b.st===w.st&&b.rider<0&&!b.locked&&(b.owner===r.i||b.owner<0)&&Math.abs(b.x-r.x)<620); if(!b){ this.toast('You’ll need a bike to pull with. Yours, or Gerald: he’s Dave’s spare.',r.i); return; } if(Math.abs(b.x-r.x)>150) this.toast('Dave wheels '+b.name+' over for you.',r.i); b.hitched=false; b.x=r.x; b.y=r.y; this.mount(r,b.id); }
    if(r.mode!=='ride') return;
    r.mode='tow'; r.side=side; r.lead=0; r.vx=r.vy=0; r.face=1; const b=s.bikes[r.bike]; b.hitched=true;
    if(s.phase==='hitch'&&!s.f.h1){ s.f.h1=1; this.say('dave','That lever’s four of her arms. The other bike gets the other four.',4.5); }
    if(this.hitched===2&&s.phase==='hitch'){ this.go('haul'); this.toast('Release the parking brake (P) and pull together.'); this.lines([['dave','Fold for clearance. Extend for balance. Apologize as needed.'],['dave','Last Spoke, three streets over. The crew’s fixed bikes all night. They’ve missed every show.'],['dave','They have no idea you’re coming.']],3); this.at(9,()=>{this.s.f.daveGo=1;}); }
  }
  unhitch(r:Rider){ const s=this.s,w=s.wagon; w.brake=true; const b=s.bikes[r.bike]; b.rider=-1; b.x=r.x; b.y=r.y; b.st=r.st; b.face=1; r.mode='walk'; r.bike=-1; r.y=clamp(r.y+(r.side?-12:12),3,98); r.side=-1; }
  drop(r:Rider){ const s=this.s; s.f.propAt=[Math.round(r.x+20*r.face),r.y]; r.carry=''; }

  use(i:number,id:string){
    const s=this.s,r=s.riders[i],w=s.wagon,f=s.f;
    const dlg=(d:string,who:string,text:string,opts:string[])=>{ r.dlg={id:d,who:NAMES[who]||who,text,opts}; r.vx*=.3; };
    const work=(d:string,need:number)=>{ r.work={id:d,t:0,need}; r.vx=r.vy=0; };
    if(id.startsWith('bike')) return this.mount(r,+id.slice(4));
    if(id.startsWith('item:')) return this.pick(i,id.slice(5));
    if(id.startsWith('hitch')) return this.hitch(r,+id.slice(5));
    switch(id){
      case 'off': return this.off(r);
      case 'unhitch': return this.unhitch(r);
      case 'leave': r.mode='walk'; r.crank=0; return;
      case 'drop': return this.drop(r);
      case 'kit': this.toast('Water: yes. Lights: yes. Lock: yes. Spare lamp, headlight, bungee, bell: somehow also yes.',i); f.kitOk=1; return;
      case 'mechs': this.lines([['bo','Eleven flats since noon. Missed the whole shrimp parade.'],['tuck','We miss every show. That’s how you know it’s our camp.'],['bo','Ines has the late bench again tonight.']]); f.why=1; return;
      case 'peek': this.lines(s.phase==='haul'&&f.shrimp?[['ines','Is that… for us?']]:[['ines','Forty-one bikes. I can hear the music from here, if I hold my breath.']]); f.why=1; return;
      case 'cut': return this.travel(r,4,70,1); case 'cut1': return this.travel(r,4,LEN[4]-70,-1);
      case 'cutB': return this.travel(r,0,P.cut0,-1); case 'cutE': return this.travel(r,0,P.cut1,1);
      case 'lamp': { if(f.lamp!=='held') return; f.lamp='dave'; f.lampBy=i; this.go('wake'); this.visit('dave'); if(r.mode==='ride') this.off(r); s.cine={st:0,x:P.dave+150,until:s.t+17};
        this.toast(r.name+' returned the headlamp. Mission accomplished, technically.',1-i);
        const n=s.npcs.dave; this.say('dave','My lamp! Ten minutes, you said.',2.6);
        this.at(2.8,()=>{ n.pose='lamp'; this.walkTo('dave',P.octo-34,40,70); });
        this.at(4.4,()=>{ n.pose='under'; this.say('dave','While you’re here, could you help me move an octopus?',3.8); });
        this.at(8.2,()=>{ f.wake=1; }); this.at(12.2,()=>{ n.pose='lamp'; this.say('dave','She travels pretty small.',2.8); });
        this.at(14.8,()=>{ f.flop=s.t; }); this.at(17,()=>{ this.go('hitch'); this.walkTo('dave',P.octo+40,14); this.say('dave','One bike each side. Clip in when you like. No rush. She’s been late since 2009.',5); this.toast('Clip one bike to each side of the wagon: ▲ near, ■ far.'); });
        return; }
      case 'rope': r.mode='hold'; r.vx=r.vy=0; if(r.bike>=0){} f.held='holding'; this.visit('hold'); this.lines([['prof','Bless you. Hold this. Now! How to Leave a Conversation. Part one of—'],['prof','I have been trying to finish for forty-six minutes.']]); return;
      case 'holdopts': dlg('hold','prof','You are holding a rope. The rope is holding a canopy. The canopy is holding a lecture.',['Wedge it with the sign that says HOLD THIS','Ask the quiet one to take over','Keep holding']); return;
      case 'exit': dlg('exit','prof','Your turn. How does one leave?',['“I have to go return a headlamp.”','“This was lovely. Goodbye.”','Back away slowly, waving']); return;
      case 'wren': dlg('wren','wren','I don’t really have a camp. I’m just sort of standing near one.',['“We need someone good at holding things up.”','“Standing near things is a job here.”','Give them a nod and some space']); return;
      case 'crankA': case 'crankB': r.mode='crank'; r.crank=id==='crankA'?1:2; r.vx=r.vy=0; r.x=id==='crankA'?P.wind-34:P.wind+44; r.y=36; this.visit('wind'); if(!f.crankSaid){ f.crankSaid=1; this.say('sol','One for the wings, one for the shadow. She likes them slightly disagreeing.',4); } return;
      case 'moth': dlg('moth','sol','She’s dark after sunset. That’s all right. Most things are.',['Give the moth your spare lamp','Keep it. You’re on a bike at night']); return;
      case 'cone': dlg('cone','cone','ROAD CLOSED for pedestrian crossing. I am an official cone.',['“Who made you official?”','“How long have you been a cone?”','Wait with him while people cross']); return;
      case 'fork': dlg('fork','Hand-painted sign','SHORT WAY: low clearance, many chairs.  SCENIC WAY: suspicious weather.',['Vote for the short way','Vote for the scenic way','Leave it to fate']); return;
      case 'arch': f.archUp=1; f.archBy='crowd'; this.say('helper','On three. Is it on three, or after three?',3.5); this.put('helper',1,P.arch-34,8,'raise'); this.ev('help',i); return;
      case 'miso': f.miso=1; this.lines([['miso','Miso? It’s in a measuring cup. The cup is for emotional support.']]); this.ev('miso',i); return;
      case 'gil': dlg('gil','gil','I’m not lost. My landmark is. He was right behind me, in a bathrobe.',['“Join our parade. He’ll find you.”','“Could you park the shrimp a little shrimper?”','“We’ll be back.”']); return;
      case 'shadow': if(!w.brake||this.hitched){ if(Math.abs(w.v)>6) return; } f.shrimp='shadow'; f.shr=s.t; this.ev('shrimpshadow',i); this.at(3,()=>this.say('gil','…Mother?',2.4)); this.at(6,()=>{ this.say('gil','She wants me to dance. I’m coming to dance.',3.4); this.moveShrimp(); }); return;
      case 'jam': work('jam',f.giftJam?1.6:3); this.say('dave',f.giftJam?'Here, use this light somebody packed. Hold it on the teeth.':'Hold the wrench. No, the other wrench. That’s a spoon.',3.4); return;
      case 'free': work('free',1.4); return;
      case 'chairdown': f.chairPark=0; this.at(.2,()=>this.say('noodle','I’m good, actually. This is the best seat I’ve had all week.',4)); return;
      case 'card': dlg('card','A card clipped to the wagon','“The bench can’t see the stage. Somebody nearby has the wrong thing at exactly the right time. Ask for…”',['…a mirror','…a second screen','…a hand','Nothing. We’ll work it out']); return;
      case 'take': if(!f.prop||s.riders.some(q=>q.carry)) return; if(r.mode==='ride') this.off(r); r.carry=f.prop; f.propAt=null; f.taken=1; this.toast(f.prop==='banner'?'June and Teo hold it up. You just have to steer them.':'Walk it into the beam, just past the cloth.',i); return;
      case 'stage': { for(const q of s.riders) if(q.mode==='tow') this.unhitch(q); w.brake=true; w.v=0; f.corner=w.x>=P.corner0-10?1:0; f.cx=f.corner?2205:w.x+270; f.focus=0; this.go('setup'); this.visit('spoke'); s.npcs.dave.vis=true; this.put('dave',3,w.x-150,26,'lamp'); for(const b of s.bikes) b.hitched=false;
        this.lines([['dave','Arms make the screen. The eye does the rest. Shh.']]); if(f.corner) this.at(4,()=>this.say('ines','Why is there an octopus behind my bench. Why is it perfect.',4.5)); return; }
      case 'eye': if(r.mode==='ride') this.off(r); r.mode='eye'; r.vx=r.vy=0; r.x=w.x+62; r.y=clamp(w.y+22,3,98); r.face=1; return;
      case 'cloth': work('cloth',1.6); return;
      case 'begin': this.begin(); return;
      case 'sit': case 'sit2': if(r.mode==='ride') this.off(r); r.mode='sit'; r.x=id==='sit'?1650:1810; r.y=92; r.vx=r.vy=0; if(s.riders.every(q=>q.mode==='sit')) f.satTogether=1; return;
      case 'inesparty': this.say('ines','I was going to miss this one too.',4); return;
      case 'dawn': dlg('dawn','dave','First light soon. We can stay a bit.',['Take the show down','A little longer']); return;
      case 'sFold': work('sFold',1.6); return; case 'sCloth': work('sCloth',1.8); return; case 'sUnder': work('sUnder',1.4); return;
      case 'sProp': { f.sProp=1; const o=PROPS[f.prop].owner; this.say(o,o==='cook'?'It’s never been this clean. I’m nervous to use it.':o==='june'?'Best thing it’s said all week, and it was the blank side.':this.leaveLine(),4.4); return; }
      case 'sChair': f.sChair=1; f.chairPark=0; w.chair=-1; this.put('noodle',3,r.x+30,r.y,'idle',-1); this.at(.3,()=>this.say('noodle','Thanks for the lift. I still have half my noodles.',3.6)); this.ev('chairback',i); return;
      case 'plant': if(r.lamp) r.lamp=null; else { r.lamp={x:r.x,y:r.y,lx:r.lx,ly:r.ly}; this.toast('Lamp planted. Now walk around and look from another side.',i); } return;
      case 'sequin': if(s.seq.got>=0) return; s.seq.got=i; f.seqT=s.t; f.pop=(f.pop||0)+1; this.toast('One silver sequin. It was looking at you the whole time.'); this.at(5,()=>{ this.go('leave'); s.riders.forEach(q=>q.lamp=null); this.put('kit',3,P.truck-190,30,'box',-1); f.truck=1; this.say('dave','That’s the last of us. Let’s load out.',3.5); }); return;
      case 'box': { const k:string[]=f.kit; dlg('box','kit','“For someone we haven’t met.” Anything spare, clean and useful can go in. Or just hold the flaps down for me.',[...k.map((x:string)=>'Pack the '+GIFTS[x].name),'Hold the flaps']); return; }
      case 'bags': work('bags',1.6); return;
      case 'home': { if(!f.box){ f.box='skip'; } f.home=1; this.finish(); return; }
      case 'recall': { const b=s.bikes[i]; f.wander&&f.wander.bike===i&&(f.wander.stage=3); b.st=r.st; b.x=clamp(r.x-330,10,LEN[r.st]-10); b.y=30; f.recall={bike:i,x:r.x-26,y:26}; this.toast('Ding. '+b.name+' rolls up, acting natural.',i); return; }
      case 'booth': f['booth'+i]=(f['booth'+i]||0)+1; return;
    }
  }
  leaveLine(){ return ['“I have to go return a headlamp.” …See? I listened.','This was lovely. Goodbye. Ha! It works!','(slowly backs away, waving)'][this.s.f.exit?this.s.f.exit-1:1]; }
  useGift(){ const f=this.s.f; if(f.giftUsed||!this.gift) return; f.giftUsed=1; const g=this.gift; this.at(4,()=>this.toast(g.origin==='player'?'That '+GIFTS[g.item].name+'? A pair of riders packed it last time. They thought somebody might need it.':'That '+GIFTS[g.item].name+' came out of the camp donation box. '+GIFTS[g.item].use)); }
  choose(i:number,id:string,c:number){
    const s=this.s,r=s.riders[i],f=s.f;
    switch(id){
      case 'cricket': if(c===0) this.cricket(1-i); return;
      case 'hold': if(c===2) return; r.mode='walk'; f.held='done'; if(c===0){ f.brace=1; this.lines([['prof','The sign! The sign was holding *this* all along.'],['prof','And now I have no excuse. How does one leave?']]); } else { f.brace=2; f.wren=1; const n=s.npcs.wren; this.walkTo('wren',P.hold-34,30); this.at(3,()=>{n.pose='raise';}); this.lines([['wren','Me? I can do that. I can hold a thing.'],['prof','Finally, an ending. How does one leave?']]); this.ev('wren',i); } return;
      case 'exit': f.exit=c+1; this.say('prof',['A headlamp! Specific. Unanswerable. Superb.','Oh. You can just… say that?','Physical. Bold. I’m writing that down.'][c],3.6); this.at(4,()=>this.say('prof','Class dismissed!',2.4)); return;
      case 'wren': if(c===2){ this.say('wren','(nods back)',2); return; } f.wren=1; this.ev('wren',i); this.say('wren',c===0?'I’m tall-ish. I’ll find you if something needs holding up.':'Then I’ve been working all week. I’ll keep an eye out for you.',4); return;
      case 'moth': if(c===0){ f.gift=1; f.spare=false; f.giftBy=i; this.ev('mothlamp',i); this.say('sol','Oh. She’s never had a heart before. Off you go, then.',4.5); } else { f.gift=2; this.say('sol','Good. See the road. She’ll be here.',3); } return;
      case 'cone': this.lines([['cone',['Self-appointed. As are all cones.','Since Tuesday. I can feel my edges.','That’s very civic of you.'][c]]]); f.crossing=s.t; this.at(c===2?4:5.5,()=>{ f.cone=1; this.walkTo('cone',P.cone+20,6,26); this.say('cone','The crossing is clear. Proceed, large animal.',3.6); this.ev('cone',i); }); return;
      case 'fork': r.pin=c===0?'short':c===1?'scenic':''; if(c<2) this.act(i,{a:'pin',v:r.pin}); return;
      case 'gil': if(c===2) return; f.shrimp='parade'; this.ev('parade',i); this.say('gil',c===0?'A parade. I’ve always been more of a one-shrimp operation. All right!':'This is as shrimp as she gets. But I’ll follow you.',4); this.at(3.4,()=>this.moveShrimp()); return;
      case 'card': { if(c===3){ f.card=1; this.toast('There’s always wheeling the whole stage around the corner.',i); return; } if(f.prop) return; const p=['griddle','banner','glove'][c]; f.prop=p; f.propBy=i; const x=2030,y=84;
        if(p==='griddle'){ this.put('cook',3,2560,40); this.walkTo('cook',x+22,y-14,72); this.lines([['cook','You said mirror. I heard griddle. Nobody’s ever been sorry.']],3); }
        if(p==='banner'){ this.put('june',3,2560,40); this.put('teo',3,2590,44); this.walkTo('june',x-22,y,72); this.walkTo('teo',x+26,y,72); this.lines([['june','It says JUST MARRIED. We’ll hold it blank side out.'],['teo','We’re very good at standing next to each other.']],3); }
        if(p==='glove'){ this.put('prof',3,2560,40); this.walkTo('prof',x+22,y-14,72); this.lines([['prof','You asked for a hand. Left or right?']],3); }
        this.at(6.5,()=>{ f.propAt=[x,y]; if(p!=='banner') s.npcs[PROPS[p].owner].pose='idle'; }); return; }
      case 'dawn': if(c===0) this.strike(); return;
      case 'box': { const k:string[]=f.kit; if(c<k.length){ f.box=k[c]; f.kit=k.filter((_:string,j:number)=>j!==c); this.say('kit','Somebody’s going to be so confused and so happy.',3.6); } else { f.box='flaps'; this.say('kit','Perfect flaps. It rides home with me.',3); } return; }
      case 'reset': if(c===0) this.doReset(); return;
    }
  }
  moveShrimp(){ this.s.f.shrimpGo=this.s.t; this.s.npcs.gil.vis=false; }
  travel(r:Rider,st:number,x:number,face:number){ r.st=st; r.x=x; r.y=54; r.face=face; if(r.mode==='ride') r.vx=face*Math.max(30,Math.abs(r.vx)); this.entry[r.i]=[st,x-face*30,54]; if(st===4) this.visit('playa'); }
  pick(i:number,id:string){ const s=this.s,m=s.items.find(m=>m.id===id); if(!m||m.got>=0||!m.live) return; m.got=i; m.early=s.phase!=='sweep'; s.f.pop=(s.f.pop||0)+1;
    this.toast(m.kind==='moop'?'Bagged: '+m.name+'.':m.kind==='hardware'?'Recovered: '+m.name+'.':'Set aside to return: '+m.name+'.',i);
    if(m.echo&&!m.early) s.echo={k:m.echo,x:m.x,y:m.y,t0:s.t}; }
  protected forfeit(){ return Math.min(1,this.s.pt); }

  // ---------- the tick
  step(dt:number){
    const s=this.s; s.t+=dt; s.pt+=dt;
    for(let k=0;k<this.q.length;k++) if(this.q[k].t<=s.t){ const e=this.q.splice(k,1)[0]; k--; e.f(); }
    for(const id in s.say) if(s.say[id].until<s.t) delete s.say[id];
    for(const r of s.riders) if(r.present&&r.bot) this.bot(r,dt);
    for(const r of s.riders) if(r.present) this.rider(r,dt);
    this.tow(dt); this.bikes(dt); this.npcs(dt); this.weather(dt); this.story(dt);
    if(s.f.wake) s.wagon.wake=Math.min(1,s.wagon.wake+dt/3.4);
    if(s.echo&&s.t-s.echo.t0>7) s.echo=null; if(s.cine&&s.cine.until<s.t) s.cine=null;
    // golden hour runs on story, not a stopwatch
    const w=s.wagon; let td=0; const lead=s.riders[0];
    if(s.phase==='errand') td=Math.min(.3,s.t/700+(lead.st===0?lead.x/42000:.06)); else if(s.phase==='wake'||s.phase==='hitch') td=.36;
    else if(s.phase==='haul') td=w.st===0?.44:w.st===3?.7:.6; else if(s.phase==='setup'||s.phase==='show') td=.74; else if(s.phase==='party') td=.78; else if(s.phase==='strike') td=.86; else if(s.phase==='sweep'||s.phase==='boss') td=.93; else td=1;
    s.tod=Math.max(s.tod,Math.min(td,s.tod+dt*(s.phase==='postcard'?.05:.011)));
  }
  protected rider(r:Rider,dt:number){
    const s=this.s,h=this.held[r.i],f=s.f; r.fold=!!h.fold; r.brake=!!h.brake;
    if(r.dlg&&!r.bot&&(h.l||h.r||h.u||h.d)&&r.mode==='walk'){ (r as any)._w=((r as any)._w||0)+dt; if((r as any)._w>.7){ r.dlg=null; (r as any)._w=0; } } else (r as any)._w=0;
    if(r.work){ if((h.l||h.r||h.u||h.d)&&r.work.t>.25) r.work=null; else { r.work.t+=dt; if(r.work.t>=r.work.need){ const d=r.work.id; r.work=null; this.done(r.i,d); } } return; }
    if(r.mode==='eye'){ const v=((h.r?1:0)-(h.l?1:0))+((h.u?1:0)-(h.d?1:0)); this.swing=v?Math.min(1,this.swing+dt/.6):0; /* taps nudge, holds sweep: fine aim survives a laggy line */ s.wagon.aim=clamp(s.wagon.aim+clamp(v,-1,1)*(.08+.28*this.swing)*dt,0,1); return; }
    if(r.mode==='tow'||r.mode==='hold'||r.mode==='crank'||r.mode==='sit') return;
    moveRider(r,h,dt,r.st===2&&s.wx.white>.6?.6:1);
    // street ends
    if(r.x<0||r.x>LEN[r.st]){ const right=r.x>0;
      if(r.st===S.NINE) right?this.cross(r,r.y<50?S.SHORT:S.SCENIC,1):this.cross(r,S.SPOKE,-1);
      else if(r.st===S.SHORT||r.st===S.SCENIC) right?this.cross(r,S.SPOKE,1):this.cross(r,S.NINE,-1);
      else if(r.st===S.SPOKE) right?this.cross(r,S.NINE,1):this.cross(r,r.y<50?S.SHORT:S.SCENIC,-1);
      else right?this.travel(r,0,P.cut1,1):this.travel(r,0,P.cut0,-1); }
    if(r.bike>=0){ const b=s.bikes[r.bike]; b.st=r.st; b.x=r.x; b.y=r.y; b.vx=r.vx; b.face=r.face; }
    // soft furniture: you slow down, nobody gets knocked over
    if(!f.cone&&s.phase!=='errand'&&r.mode==='ride'&&r.st===0&&Math.abs(r.x-P.cone)<14&&Math.abs(r.y-50)<12) r.vx*=.9;
    // lamp light finds things
    if(s.phase==='sweep'||s.phase==='boss'){ const L=r.lamp||r; for(const m of s.items) if(m.live&&m.got<0&&m.st===3&&!m.seen&&this.lit(L,m.x,m.y,132)) m.seen=true;
      if(r.st===3) for(let k=0;k<s.cover.length;k++) if(!s.cover[k]){ const cx=P.foot0+25+(k%17)*50,cy=12+Math.floor(k/17)*25; if(this.lit(L,cx,cy,72)) s.cover[k]=r.i+1; } }
  }
  protected cross(r:Rider,st:number,dir:number){ r.st=st; r.x=dir>0?2:LEN[st]-2; this.entry[r.i]=[st,r.x,r.y]; }
  protected done(i:number,id:string){ const s=this.s,f=s.f,w=s.wagon;
    if(id==='jam'){ w.jam=false; f.jamDone=1; this.ev('jam',i); this.say('dave','There she goes. Listen to that. Like a clock falling down stairs, but on time.',4.5); if(f.giftJam) this.useGift(); }
    if(id==='free'&&w.snag){ this.freed(i,'by hand'); }
    if(id==='cloth'){ f.cloth=s.t; this.say('octavia','(eight small, pleased clanks)',2.5); }
    if(id==='sFold'){ f.sFold=1; } if(id==='sCloth'){ f.sCloth=1; f.cloth=0; }
    if(id==='sUnder'){ f.sUnder=1; this.toast('Under the wagon: one tire track, zero cargo straps. Clear.',i); }
    if(id==='bags'){ f.bags=1; this.toast('Bags loaded. Hardware recovered. Lost property tagged for its people.'); } }

  // ---------- two people, one wagon
  protected tow(dt:number){
    const s=this.s,w=s.wagon,R=s.riders,f=s.f; const T=[this.bySide(0),this.bySide(1)];
    w.look=ease(w.look,0,1,dt);
    for(const b of [0,1]){ const r=T[b]; let c=w.curl[b];
      if(r&&r.mode==='tow'){ const h=this.held[r.i]; c=h.fold?1:0; } else if(s.phase==='haul') c=w.snag&&w.snag.bank===b?c:c; else if(s.phase==='setup'||s.phase==='show'||s.phase==='party') c=f.cloth?0:.55; else if(s.phase==='strike') c=f.sFold?1:.2; else if(s.phase==='hitch') c=.45; else c=1;
      if(!r&&s.phase==='haul') c=.6;
      const before=w.curl[b]; w.curl[b]=ease(w.curl[b],c,3.4,dt);
      if(w.snag&&w.snag.bank===b&&before<.8&&w.curl[b]>=.8) this.freed(r?r.i:-1,'curl');
    }
    const n=this.hitched, mode=n===2; let pull=0,brk=0;
    T.forEach((r,b)=>{ if(!r||r.mode!=='tow') return; const h=this.held[r.i]; let e=(h.r?1:0)-(h.l?.55:0); const sy=(h.u?1:0)-(h.d?1:0); const near=b===0?1:-1;
      if(h.brake){ e=0; brk++; } r.eff=ease(r.eff,e,5,dt); pull+=r.eff*.5; (r as any)._s=sy*near*.5; });
    const loose=pull>.35&&w.brake&&mode&&!T.some(r=>r&&this.held[r.i].brake);
    this.calm=loose?this.calm+dt:0; if(this.calm>.7){ w.brake=false; this.calm=0; }
    if(mode){ const avg=((T[0]!.eff)+(T[1]!.eff))/2;
      T.forEach(r=>{ const d=(r!.eff-avg)*46+((r as any)._s||0)*34*(s.mode==='solo'?1:.8); r!.lead=clamp(r!.lead+(w.brake?0:d*dt)-r!.lead*.55*dt,-LEADMAX,LEADMAX); });
      const hd=clamp((T[0]!.lead-T[1]!.lead)/34,-1,1); w.h=ease(w.h,hd,2.6,dt);
      const lead=T[0]!.lead-T[1]!.lead; const who=lead>20?T[0]!:lead<-20?T[1]!:null; if(who&&f.leadWho!==who.i){ if(f.leadWho!==undefined) f.trades=(f.trades||0)+1; f.leadWho=who.i; if(f.trades===2) this.ev('trade',who.i,who.side); }
    } else w.h=ease(w.h,0,2,dt);
    const slope=(elev(w.st,w.x+50)-elev(w.st,w.x-60))/110;
    let vmax=74; if(w.jam) vmax=40; if(w.st===2&&s.wx.white>.5) vmax=30;
    let target=mode&&!w.brake?pull*vmax-slope*70:0; if(w.brake) target=0;
    if(w.snag&&target>0) target=0;
    const prev=w.v;
    if(w.brake) w.v-=Math.sign(w.v)*Math.min(Math.abs(w.v),160*dt);
    else if(brk) w.v-=Math.sign(w.v)*Math.min(Math.abs(w.v),(brk===2?150:62)*dt);
    else w.v=ease(w.v,target,target>w.v?.85:.6,dt);
    // an extravagant bow
    this.pinned=ease(this.pinned,Math.max(0,prev-w.v)/dt,9,dt);
    if(this.pinned>58&&w.v>4&&s.t-w.bow>9&&s.phase==='haul'){ w.bow=s.t; const b=T.find(r=>r&&this.held[r.i].brake); this.ev('bow',b?b.i:-1,b?b.side:-1); if(!f.bowSaid){ f.bowSaid=1; this.toast('She takes a bow. Nobody asked.'); } }
    // blockers
    const stop=(x:number)=>{ if(w.x>x&&w.v>0){ w.x=x; if(w.v>14) w.bow=s.t; w.v=0; } };
    const oy=w.y; const drift=-w.h*clamp(Math.abs(w.v),0,60)*.72*(w.v<0?-1:1);
    w.x+=w.v*dt; w.y+=drift*dt;
    if(s.phase==='haul'||s.phase==='hitch'){
      if(w.st===0){ if(!f.cone) stop(P.cone-HITCH-44); if(w.x<P.octo-60){ w.x=P.octo-60; w.v=Math.max(0,w.v);} if(!f.hill&&w.x>P.hill){ f.hill=1; this.say('dave','She calls that a mountain.',2.4);} }
      if(w.st===3){ if(!f.shrimp||(f.shrimpGo?s.t-f.shrimpGo<2:true)) stop(P.shrimp-HITCH-190); stop(P.corner1-4); }
      const [c,hw]=lane(w.st,w.x+20); let lo=22,hi=78; if(hw<30){ lo=c-hw; hi=c+hw; }
      if(w.st===2&&s.wx.gust){ const g=s.wx.gust,wb=g>0?1:0; const brace=1-w.curl[wb]; w.y+=g*26*(1-brace*.82)*dt; if(brace>.6&&Math.abs(g)>.7&&!f.braced){ f.braced=1; const r=T[wb]; this.ev('wind',r?r.i:-1,wb); } }
      if(w.y<lo||w.y>hi){ w.y=clamp(w.y,lo,hi); if(hw<30&&w.v>12){ w.v*=1-2.2*dt; if(s.t-this.bonk>5){ this.bonk=s.t; this.ev('pillow'); this.say('octavia',['(fwump)','(fwump, apologetically)','(accepts a pillow)'][Math.floor(s.t)%3],1.6);} } }
      this.obstacles(T,oy);
      // turn back or press on
      if(w.x>LEN[w.st]-HITCH&&w.st!==3){ const to=w.st===0?(w.y<50?1:2):3; this.moveRig(to,60); }
      if(w.x<20&&w.st!==0){ if(w.st===3) this.moveRig(f.route==='short'?1:2,LEN[f.route==='short'?1:2]-HITCH-20); else this.moveRig(0,LEN[0]-HITCH-20); }
    }
    for(const r of T) if(r&&r.mode==='tow'){ r.st=w.st; r.x=w.x+HITCH+r.lead; r.y=clamp(w.y+(r.side===0?17:-17),2,98); r.vx=w.v; r.vy=0; const b=s.bikes[r.bike]; b.st=r.st; b.x=r.x; b.y=r.y; b.vx=w.v; b.face=1; }
    // trouble brings a neighbour, eventually
    if(mode&&!w.brake&&pull>.4&&Math.abs(w.v)<3) this.stuck+=dt; else if(w.v>20) this.stuck=0;
    if(this.stuck>14){ this.stuck=0; this.offerReset(false); }
  }
  protected moveRig(st:number,x:number){ const s=this.s,w=s.wagon,f=s.f; w.st=st; w.x=x; w.snag=null; if(st===1||st===2){ if(w.v>=0){ f.route=st===1?'short':'scenic'; this.visit(f.route); if(!this.touched.has(f.route)){ this.touched.add(f.route); this.toast(st===1?'The Short Way. Low clearance, many chairs.':'The Scenic Way. Watch the pennants for wind.'); } } else f.turned=1; w.y=50; }
    if(st===3&&!f.arr){ f.arr=1; w.jam=true; const gj=this.gift?.item==='headlight'; f.gift1=this.gift?.item; if(gj) f.giftJam=1; this.put('dave',3,190,20,'lamp'); this.lines([['dave','I took the direct way. Hear that clunk? Something’s jammed. We can limp, or somebody can hold a wrench.'],['dave','Other one could scout ahead. I think there’s a shrimp.']],1.5); }
    if(st===1&&this.gift?.item==='bungee'&&!f.giftUsed) f.bungee=1; }
  protected obstacles(T:(Rider|null)[],_oy:number){
    const s=this.s,w=s.wagon,f=s.f; const lo=w.x-74,hi=w.x+54;
    const reach=(b:number)=>b===0?w.y+16+REACH*(1-w.curl[0]):w.y-16-REACH*(1-w.curl[1]);
    const over=(b:number)=>b===0?reach(0)>84:reach(1)<14; const who=(b:number)=>T[b]?T[b]!.i:-1;
    if(w.v<4) return;
    const chair=(b:number)=>{ if(w.chair<0&&!f.sChair){ w.chair=b; w.look=b?-1:1; f.chairBy=who(b); s.npcs.noodle.vis=false; this.ev('chair',who(b),b); this.at(1.2,()=>this.say('octavia','(slurp)',1.6)); this.at(3.4,()=>this.say('noodle_ride','Is this the 9:00 bus?',3)); this.at(7,()=>this.toast('Octavia has acquired a folding chair. It is occupied.')); f.chairPark=1; } };
    if(w.st===1){
      for(const c of CHAIRS) if(hi>c.x0&&lo<c.x1&&over(c.bank)){ if(w.chair<0) chair(c.bank); else if(s.t-this.bonk>6){ this.bonk=s.t; this.say('octavia',['(excuse me)','(pardon)','(lovely hat)'][Math.floor(s.t)%3],1.6); } }
      const bh=w.x+10; if(bh>BUNTING[0]&&bh<BUNTING[1]){ if(w.curl[1]>.5&&w.curl[0]>.5&&w.sash<0){ w.sash=1; this.ev('sash',who(1),1); this.toast('The bunting sags, snags, and becomes a sash.'); this.say('octavia','(poses)',2); } else if(!f.buntSaid&&w.curl[1]<.4){ f.buntSaid=1; this.ev('bunting',who(1),1); this.toast('The far arms hold the bunting high. Somebody on a couch applauds.'); } }
      if(w.x>P.arch-420&&!f.archUp&&f.wren){ f.archUp=1; f.archBy='wren'; this.put('wren',1,P.arch-30,10,'raise'); this.say('wren','I found a thing that needs holding up!',3.5); this.ev('archwren',-1); }
      if(w.x>P.arch-420&&!f.archUp&&f.bungee){ f.archUp=1; f.archBy='bungee'; this.put('helper',1,P.arch-30,10,'raise'); this.say('helper','Hang on. I’ve got a bungee for exactly this. Apparently.',4); this.useGift(); }
      if(hi>P.arch-8&&lo<P.arch&&!f.archUp&&!w.snag&&!f.archPast){ const b=w.curl[0]<.62?0:w.curl[1]<.62?1:-1; if(b>=0){ w.snag={bank:b,thing:'arch',t:s.t}; w.v=0; f.snags=(f.snags||0)+1; this.ev('snag',who(b),b); this.toast('She’s holding hands with the arch. Curl those four arms, or untangle her on foot.'); } }
      if(lo>P.arch) f.archPast=1;
    }
    if(w.st===2) for(const c of SCULPT) if(hi>c.x0&&lo<c.x1&&over(c.bank)&&w.pin<0){ w.pin=c.bank; this.ev('pinwheel',who(c.bank),c.bank); this.toast('She has a pinwheel now. She found it. It’s hers.'); }
    // the last chance for a chair, and nobody saw it happen
    if(w.st===3&&w.x>1090&&w.x<1240&&w.chair<0&&!f.sChair){ if(!f.nMoved){ f.nMoved=1; } const b=w.curl[0]<w.curl[1]?0:1; if(w.curl[b]<.75) chair(b); }
  }
  protected freed(i:number,how:string){ const w=this.s.wagon; if(!w.snag) return; w.snag=null; this.s.f.freedBy=how; this.ev('freed',i); w.x-=6; this.s.f.archPast=how!=='curl'?1:0; if(how!=='curl') this.s.f.archUp=1; this.say('octavia',how==='curl'?'(lets go, reluctantly)':'(accepts help with dignity)',2.2); }
  protected offerReset(asked:boolean){ const s=this.s,w=s.wagon; if(s.phase!=='haul') { return; } if(asked||w.snag||w.st===1||w.st===2) for(const r of s.riders) if(r.mode==='tow'&&!r.bot&&!r.dlg) r.dlg={id:'reset',who:'A local',text:'Want a hand? We do this a lot. Mostly to couches.',opts:['Yes please, straighten us out','We’ve got this']}; }
  protected doReset(){ const s=this.s,w=s.wagon; w.snag=null; w.h=0; w.v=0; const [c]=lane(w.st,w.x+20); w.y=c; if(w.st===1&&w.x>P.arch-200&&w.x<P.arch+80){ s.f.archUp=1; this.put('helper',1,P.arch-30,10,'raise'); } for(const r of s.riders){ r.lead=0; if(r.dlg?.id==='reset') r.dlg=null; } this.toast('Several strangers lift, shuffle, and vanish. You’re straight again.'); }

  protected bikes(dt:number){
    const s=this.s,f=s.f; const ph=s.phase; if(f.recall){ const b=s.bikes[f.recall.bike]; if(b.rider>=0) f.recall=null; else { const d=f.recall.x-b.x; b.vx=clamp(d*2,-90,90); b.face=Math.sign(d)||1; b.x+=b.vx*dt; if(Math.abs(d)<3){ b.vx=0; f.recall=null; } } }
    if(ph!=='errand') { if(f.wander&&f.wander.stage<3&&s.bikes[f.wander.bike].rider>=0) f.wander.stage=3; }
    // your bike has other plans
    for(const b of s.bikes) if(b.owner>=0){ const r=s.riders[b.owner]; const far=b.rider<0&&!b.hitched&&(r.st!==b.st||Math.abs(r.x-b.x)>250); this.away[b.owner]=far&&!b.locked&&!r.bot&&r.present?this.away[b.owner]+dt:0;
      if(!f.wander&&this.away[b.owner]>7&&ph==='errand'){ const dir=b.x>LEN[b.st]/2?-1:1; f.wander={bike:b.id,stage:1,st:b.st,x0:b.x,x1:clamp(b.x+dir*760,60,LEN[b.st]-60)}; b.locked=false; this.put('witness',b.st,b.x+dir*44,12,'idle',-dir); this.at(1,()=>this.toast('A guilty little ring, somewhere behind you.',b.owner)); } }
    const w=f.wander; if(w&&w.stage===1){ const b=s.bikes[w.bike]; if(b.rider>=0) w.stage=3; else { const d=w.x1-b.x; b.face=Math.sign(d); b.vx=ease(b.vx,b.face*78,1.2,dt); b.x+=b.vx*dt; b.y=ease(b.y,24,.6,dt); if(Math.abs(d)<8){ b.vx=0; w.stage=2; } } }
    if(w&&w.stage>=1&&w.stage<3){ const r=s.riders[w.bike],n=s.npcs.witness; if(r.st===n.st&&Math.abs(r.x-n.x)<120&&!f.wit){ f.wit=1; this.lines([['witness','Your bike? She went '+(w.x1>w.x0?'that way →':'← that way')+'. She seemed quite sure.']]); if(this.gift?.item==='bell'){ f.gift1='bell'; this.at(4.5,()=>this.say('witness','Take this bell. Ring B and she’ll answer. Somebody packed it.',4)); } } }
    // locked? then the rehearsal comes to you
    const p=s.riders.filter(r=>r.present); if(!f.wander&&!f.parade&&ph==='errand'&&p.length===2){ const all=[0,1].every(i=>s.bikes[i].locked); const d=p.every(r=>Math.hypot(s.bikes[r.i].x-r.x)>70&&Math.abs(s.bikes[r.i].x-r.x)<700&&s.bikes[r.i].st===r.st); this.lockAway=all&&d?this.lockAway+dt:0; if(this.lockAway>6){ f.parade={st:s.bikes[0].st,x:s.bikes[0].x,t0:s.t}; this.ev('rehearsal',0); this.toast('Several bicycles you don’t recognize have come to rehearse around yours.'); } }
  }
  protected npcs(dt:number){ for(const id in this.s.npcs){ const n=this.s.npcs[id],dx=n.tx-n.x,dy=n.ty-n.y,d=Math.hypot(dx,dy); if(d>1.5){ const k=Math.min(d,n.sp*dt)/d; n.x+=dx*k; n.y+=dy*k; if(Math.abs(dx)>2) n.face=Math.sign(dx); } } }
  protected weather(dt:number){ const s=this.s,w=s.wagon,x=s.wx,f=s.f; if(s.phase!=='haul'||w.st!==2){ x.gust=ease(x.gust,0,2,dt); x.white=ease(x.white,0,.8,dt); x.warn=0; return; }
    if(w.x>300&&w.x<3850){ const c=(s.t%9.5); const dir=w.x<2350?1:-1; x.warn=c<2.4?dir*Math.min(1,c/.6):0; const on=c>=2.4&&c<6.6; x.gust=ease(x.gust,on?dir:0,3,dt); } else { x.gust=ease(x.gust,0,2,dt); x.warn=0; }
    if(w.x>2260&&!f.whiteDone){ if(!f.whiteAt){ f.whiteAt=s.t; this.toast('Whiteout. There’s a lit shelter just ahead: roll in and set the parking brake.'); } const inS=Math.abs(w.x-P.shelter)<150&&w.brake; if(inS){ f.wait=(f.wait||0)+dt; if(!f.miso&&f.wait>1.5){ f.miso=1; this.ev('miso',0); this.lines([['miso','Sit. Miso? It’s in a measuring cup.'],['miso','The cup says “emotional support.” It’s a third of a cup.']]); } } if(f.wait>11||w.x>3250){ f.whiteDone=1; this.toast('The dust lets go. The stars are exactly where you left them.'); this.ev('white'); } }
    x.white=ease(x.white,f.whiteAt&&!f.whiteDone?(f.wait>2?.7:1):0,.7,dt); }

  protected story(dt:number){
    const s=this.s,f=s.f,w=s.wagon,ph=s.phase;
    for(const r of s.riders){ if(!r.present||r.bot) continue; const near=(st:number,x:number,d=130)=>r.st===st&&Math.abs(r.x-x)<d; const once=(k:string,fn:()=>void)=>{ if(!this.touched.has(k)){ this.touched.add(k); fn(); } };
      if(ph==='errand'){
        if(near(0,P.mechs,170)) once('why',()=>{ this.use(r.i,'mechs'); });
        if(near(0,P.hold,150)) once('holdhi',()=>this.say('prof','—which brings me to minute forty-six. Could somebody hold this rope?',4.2));
        if(near(0,P.wind,140)) once('windhi',()=>this.say('sol','Wind Department. We don’t make it. We just file it.',3.4));
        if(near(0,P.dave,240)) once('davehi',()=>this.say('dave','Is that my headlamp? Is that you? I can’t tell. That’s sort of the issue.',4.4));
      }
      if(near(0,1900)) once('v1',()=>this.visit('hold')); if(near(0,3900)) once('v2',()=>this.visit('wind')); if(near(4,1300,400)) once('v3',()=>this.visit('playa'));
      if(near(3,P.kit3,140)&&(ph==='haul')) once('kit',()=>{ f.kitTalk=1; this.lines([['kit','You brought them a show? They’ll cry. They’ll deny it.'],['kit','Only thing: Ines has the late bench, behind that old shade wall. She can’t see the stage.'],['kit','There’s a card on your wagon. Or just look around.']]); });
    }
    if(ph==='haul'&&w.st===3&&w.x>1090&&!f.kitTalk) f.kitTalk=1;
    if(!f.moth){ const c=[1,2].map(k=>s.riders.some(r=>r.mode==='crank'&&r.crank===k)); if(c[0]) f.cA=1; if(c[1]) f.cB=1; if(f.cA&&f.cB){ this.tended+=dt; if(this.tended>1.4){ f.moth=s.t; for(const r of s.riders) if(r.mode==='crank'){ r.mode='walk'; r.crank=0; } this.say('sol','There. She remembers how.',3); this.ev('moth',s.riders.find(r=>!r.bot)?.i??0); } } }
    if(ph==='haul'||ph==='setup'){ const c=s.riders.find(r=>r.carry&&r.carry===f.prop); if(c&&f.prop==='banner'){ this.walkTo('june',c.x-24,c.y,80); this.walkTo('teo',c.x+24,c.y,80); }
      const at=c?[c.x,c.y]:f.propAt; const beam=w.x+60+w.aim*620; let k=0; if(ph==='setup'&&!f.corner&&f.taken&&at&&at[0]>1990&&at[0]<2160) k=clamp(1.5-Math.abs(beam-at[0])/40,0,1);
      f.beam=beam; if(!f.second){ s.second=ease(s.second,k,3,dt); this.secondT=k>.7?this.secondT+dt:0; if(this.secondT>1.6){ f.second=f.prop; s.second=1; const own=PROPS[f.prop].owner; if(c){ f.propAt=[c.x,c.y]; c.carry=''; } const n=s.npcs[own]; n.pose=f.prop==='glove'?'glove':f.prop==='griddle'?'griddle':'banner'; if(f.prop!=='banner') this.walkTo(own,f.propAt[0],f.propAt[1]); this.ev('prop',f.propBy??0); this.toast('A second, slightly wobbly picture lands on the repair tent. They’ll hold it there.'); this.say('ines','…Who’s doing that?',3); } }
      const cb=(f.cx-150-w.x-60)/620, ce=(f.cx+150-w.x-60)/620; if(ph==='setup'&&w.aim>cb&&w.aim<ce) f.focus=1; }
    if(ph==='show'&&s.show&&s.t-s.show.t0>30){ this.go('party'); f.partyT=s.t; this.at(1.5,()=>this.say('tuck','Tools down. Tools DOWN.',3)); this.at(6,()=>{ this.put('ines',3,w.x+170,84,'dance',-1); this.say('ines','I was going to miss this one too.',5); }); }
    if(ph==='party'&&s.pt>28&&!f.dawnSaid){ f.dawnSaid=1; this.put('dave',3,w.x-120,70,'lamp'); this.toast('Stay as long as you like. Talk to Dave when you’re ready for dawn.'); }
    if(ph==='party'&&s.pt>200) this.strike();
    if(ph==='strike'&&!f.packed&&this.packReady()&&f.sFold&&f.sCloth&&f.sUnder&&(!f.prop||f.sProp)&&(w.chair<0||f.sChair)){ f.packed=s.t; this.say('dave','She travels pretty small. In four trips.',3.4); for(let k=1;k<=4;k++) this.at(k*1.7,()=>{ w.parts=4-k; }); this.at(9.5,()=>this.sweep()); }
    if(ph==='sweep'){ const left=s.items.filter(m=>m.live&&m.got<0); if(!left.length&&!f.bossing){ f.bossing=1; const e=s.items.filter(m=>m.echo&&m.early)[0]; const wait=e?7:s.echo?6:2; if(e) this.at(.6,()=>{ s.echo={k:e.echo!,x:s.riders[0].x+60,y:40,t0:s.t}; this.toast('You bagged '+e.name+' hours ago. You still remember where.'); });
        this.at(wait,()=>{ this.go('boss'); this.lines([['dave','That’s everything. Except.'],['dave','One silver sequin. It only shows if the light’s on one side and you’re on the other.']]); }); }
      if(s.pt>150) for(const m of left) m.seen=true; f.help=s.pt>95?Math.min(1,(s.pt-95)/50):0; }
    if(ph==='boss') s.seq.hint=clamp((s.pt-18)/45,0,1);
    if(ph==='leave'&&f.home&&s.t-f.home0>4) for(const id of ['dave','kit']) s.npcs[id].vis=false;
    if(ph==='leave'&&f.home&&s.t-f.home0>12) this.go('postcard');
  }
  /** An edition can ask for more before Octavia is packed away. */
  protected packReady(){ return true; }
  protected begin(){ const s=this.s,f=s.f; if(s.phase!=='setup'||!f.cloth||!f.focus) return; this.go('show'); s.wagon.aim=clamp((f.cx-s.wagon.x-60)/620,0,1); for(const r of s.riders){ if(r.mode==='eye') r.mode='walk'; if(r.carry) this.drop(r); }
    this.put('bo',3,f.cx-60,70,'watch',-1); this.put('tuck',3,f.cx+30,76,'watch',-1); if(!f.prop||f.prop!=='glove') this.put('prof',3,w0(s)-40,86,'watch'); this.put('sol',3,w0(s)-90,80,'watch'); if(f.wren) this.put('wren',3,f.cx+90,82,'watch',-1); if(f.shrimp) this.put('robe',3,1480,84,'watch');
    s.npcs.ines.pose='watch'; s.show={t0:s.t,acts:this.acts()}; this.at(2,()=>this.say('bo','Is that… hang on. Is that for us?',3)); this.at(26,()=>{ this.say('ines',f.second?'(first to applaud)':f.corner?'(applauds from backstage)':'(applauds from behind a wall)',3); }); }
  /** Two or three things that really happened, or a procession if nothing went wrong. */
  acts():Ev[] { const pri=['chair','sash','pinwheel','snag','bow','rehearsal','cone','shrimpshadow','parade','pillow','miso','wind','bunting','archwren','mothlamp','trade','prop']; const o:Ev[]=[]; for(const k of pri){ const e=this.s.ev.find(e=>e.k===k); if(e) o.push(e); if(o.length===3) break; } const clean=!['chair','sash','pinwheel','snag','bow','pillow'].some(k=>this.has(k)); if(clean) o.unshift({k:'procession',who:-1,side:-1,st:0,x:0,t:0}); return o.slice(0,3).sort((a,b)=>a.t-b.t); }
  protected strike(){ const s=this.s,f=s.f; if(s.phase!=='party') return; this.go('strike'); for(const r of s.riders){ if(r.mode==='sit'||r.mode==='eye') r.mode='walk'; if(r.mode==='ride') this.off(r); r.dlg=null; if(r.st!==3){ r.st=3; r.x=1500; r.y=60+r.i*20; } } this.put('dave',3,s.wagon.x-130,66,'lamp'); for(const id of ['bo','tuck','ines']) s.npcs[id].pose='work'; this.put('ines',3,P.bench,14,'work',-1); if(f.prop) for(const id of [PROPS[f.prop].owner]) this.put(id,3,2070,70,'idle',-1); if(f.prop==='banner') this.put('teo',3,2094,72,'idle',-1); this.say('dave','Right. Now we make it disappear.',3.4); }
  protected sweep(){ const s=this.s,f=s.f; this.go('sweep'); for(const m of MOOP){ const it=s.items.find(q=>q.id===m[0])!; if(it.got<0){ it.st=3; it.x=m[6]; it.y=m[7]; it.live=true; } it.seen=false; }
    for(const id in s.npcs) if(!['dave','kit'].includes(id)) s.npcs[id].vis=false; this.put('dave',3,1580,58,'crouch'); s.bikes.forEach((b,i)=>{ b.st=3; b.x=P.truck-20+i*26; b.y=12; b.rider=-1; b.hitched=false; }); s.riders.forEach((r,i)=>{ r.x=1530; r.y=40+i*28; r.st=3; r.mode='walk'; r.lamp=null; r.face=1; r.lx=1; r.ly=0; }); s.cine={st:3,x:1660,until:s.t+7};
    this.lines([['dave','See that? Tiny thing, enormous shadow. Told you I’d need it.'],['dave','MOOP: Matter Out Of Place. If it wasn’t here before us, it leaves with us.']],.8); f.sweepT=s.t; }
  protected finish(){ const s=this.s,f=s.f; f.home0=s.t; f.gone=s.t; const has=(k:string)=>this.has(k),ev=(k:string)=>s.ev.find(e=>e.k===k); const nm=(i:number)=>s.riders[i]?.name||'somebody';
    const L:string[]=[]; if(has('chair')) L.push(has('chairback')?'Two bicycles. Eight arms. One chair returned to its rightful owner.':'Two bicycles. Eight arms. One extra passenger.'); if(has('sash')) L.push('She wore the bunting better than the arch did.'); if(has('shrimpshadow')) L.push('We told a shrimp its mother was proud.'); if(has('snag')) L.push('Held hands with an arch. It was mutual.'); if(has('rehearsal')) L.push('The bikes knew the choreography before we did.'); if(has('pinwheel')) L.push('She found a pinwheel. It was not lost.'); if(has('miso')) L.push('Weathered a whiteout on one third of a cup of soup.'); if(has('cone')) L.push('Negotiated with a cone. The cone won, politely.'); L.push('Nothing went wrong and nobody will believe us.');
    const facts:string[]=[]; const ch=ev('chair'); if(ch) facts.push('Who picked up the chair: '+nm(0)+' says '+nm(1)+'. '+nm(1)+' says '+nm(0)+'.'); if(f.exit) facts.push('Lecture concluded after 46 minutes.'); if(f.gift===1) facts.push('A moth on 9:00 Street has a heart now.'); if(f.second) facts.push('Ines saw the show off a '+PROPS[f.second].name+'.'); else if(f.corner) facts.push('Ines saw the show from backstage.'); facts.push(s.items.filter(m=>m.got>=0).length+' finds and one sequin. Ground: empty.');
    s.card={line:L[0],route:f.route||'short',facts}; for(const b of s.bikes) b.locked=false; }

  // ---------- Cricket, who is clearly labelled and good company
  protected bot(r:Rider,dt:number){
    const s=this.s,i=r.i,p=this.other(i),h:Held={},w=s.wagon,ph=s.phase; this.held[i]=h; r.dlg=null; if(p.present===false) return;
    const ph2=this.held[p.i]; const mv=(tx:number,ty:number,tol=8)=>{ const dx=tx-r.x,dy=ty-r.y; if(Math.abs(dx)>tol){ dx>0?h.r=true:h.l=true; } if(Math.abs(dy)>5){ dy>0?h.d=true:h.u=true; } return Math.abs(dx)<=tol&&Math.abs(dy)<=6; };
    if(r.mode==='tow'){ h.fold=!!ph2.pfold;
      if(p.mode==='tow'){ if(ph2.brake) h.brake=true; else { if(ph2.r) h.r=true; if(ph2.l) h.l=true; } if(ph2.u) h.u=true; if(ph2.d) h.d=true; }
      else if(ph==='setup'||ph==='party') this.unhitch(r); return; }
    if(['eye','hold','crank'].includes(r.mode)) { r.mode='walk'; }
    const towing=p.mode==='tow'; const want=towing?{st:w.st,x:w.x+HITCH-14,y:w.y+(p.side===0?-20:20)}:{st:p.st,x:p.x-p.face*(p.mode==='ride'?52:34),y:clamp(p.y+(p.y>60?-24:24),6,94)};
    if(r.st!==want.st||Math.abs(r.x-want.x)>1100){ this.bots[i]+=dt; if(this.bots[i]>2.2){ this.bots[i]=0; const e=this.entry[p.i]; if(r.mode==='walk'&&p.mode!=='walk'){ const b=s.bikes[i]; if(!b.locked&&b.rider<0&&!b.hitched){ b.st=r.st; b.x=r.x; b.y=r.y; this.mount(r,i); } } r.st=want.st; r.x=clamp(Math.abs(p.x-e[1])<700&&e[0]===p.st?e[1]:p.x-p.face*560,4,LEN[want.st]-4); r.y=clamp(p.y+22,6,94); if(r.bike>=0){ const b=s.bikes[r.bike]; b.st=r.st; b.x=r.x; } } return; }
    if(towing){ const side=1-p.side; if(Math.hypot(r.x-want.x,r.y-want.y)<40){ const b=s.bikes[i]; if(r.mode==='walk'&&!b.hitched&&(b.st!==r.st||Math.abs(b.x-r.x)>140)){ b.locked=false; b.st=r.st; b.x=r.x-20; b.y=r.y; } if(r.mode==='walk') b.locked=false; this.hitch(r,side); return; } mv(want.x,want.y,10); return; }
    const mine=s.bikes[i];
    if(p.mode==='ride'){ if(r.mode==='walk'){ if(mine.locked) mine.locked=false; if(mine.st!==r.st||Math.abs(mine.x-r.x)>900){ mine.st=r.st; mine.x=clamp(p.x-p.face*600,4,LEN[r.st]-4); mine.hitched=false; } if(Math.hypot(mine.x-r.x,mine.y-r.y)<26&&!mine.hitched) this.mount(r,i); else mv(mine.x,mine.y,6); }
      else { const d=want.x-r.x; if(d*p.face>6) d>0?h.r=true:h.l=true; else if(d*p.face<-60&&Math.abs(r.vx)>20) h.brake=true; if(Math.abs(want.y-r.y)>6) want.y>r.y?h.d=true:h.u=true; } return; }
    if(r.mode==='ride'){ if(Math.abs(r.vx)>30) h.brake=true; else if(Math.abs(want.x-r.x)<90) this.off(r); else mv(want.x,want.y,20); return; }
    if(r.mode==='walk'&&s.bikes[p.i].locked&&!mine.locked&&mine.st===r.st&&Math.abs(mine.x-r.x)<46&&mine.rider<0&&!mine.hitched){ mine.locked=true; }
    if(p.mode==='sit'){ if(mv(p.x+30,92,6)){ r.mode='sit'; if(s.phase==='party'||s.phase==='show') s.f.satTogether=1; } return; } if(r.mode==='sit') r.mode='walk';
    if(ph==='sweep'||ph==='boss'){ // the next strip over; Cricket pings, you pick
      const tx=p.x+(ph==='boss'?-70:Math.sin(s.t*.35)*60+30), ty=p.y>50?p.y-34:p.y+34; mv(tx,ty,14); if(Math.floor(s.t*2)%14===0) this.bell(i); return; }
    if(ph==='party'&&s.t-r.gestT>3&&Math.abs(p.x-r.x)<90){ r.gest='dance'; r.gestT=s.t; }
    if(Math.hypot(want.x-r.x,want.y-r.y)>46) mv(want.x,want.y,12); else if(Math.abs(p.x-r.x)>8) r.face=Math.sign(p.x-r.x);
  }
}
const w0=(s:State)=>s.wagon.x;
export const newLook=():Look=>({fit:0,decor:0});
