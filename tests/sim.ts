import { World, newLook } from '../src/shared/world.js';
import { Pilot, P } from './pilot.js';
import type { GiftSeed } from '../src/shared/types.js';
const res:[string,boolean,string][]=[]; const ok=(c:any,m:string)=>{ if(!c) throw new Error(m); };
const test=(n:string,f:()=>string|void)=>{ try{ const d=f()||''; res.push([n,true,d]); }catch(e:any){ res.push([n,false,e.message]); } };
const mk=(gift:GiftSeed|null=null,mode:'solo'|'coop'='solo')=>{ const w=new World(mode,['Ash','Cricket'],[newLook(),newLook()],gift); if(mode==='coop'){ w.s.riders[1].present=true; w.s.riders[1].name='Bee'; } return new Pilot(w,0,mode==='coop'); };

function errand(p:Pilot){ p.gouse('bike0'); p.goto(P.dave-30,34); p.use('lamp'); p.until(()=>p.s.phase==='hitch',30); }
function hitch(p:Pilot){ p.gouse('hitch0'); if(p.both){ const q=p.w.s.riders[1]; Object.assign(q,{st:0,x:p.s.wagon.x+144,y:24,mode:'ride',bike:1}); p.w.s.bikes[1].rider=1; p.w.act(1,{a:'use'}); } p.until(()=>p.s.phase==='haul',30); }
function cone(p:Pilot){ p.haul(()=>p.s.wagon.x>P.cone-206,{},60); p.wait(.5,{brake:true}); p.use('unhitch'); p.gouse('cone'); p.say(1); p.until(()=>p.s.f.cone===1,12); p.gouse('hitch0'); }
function short(p:Pilot,o:{chair?:boolean;sash?:boolean;crowd?:boolean}={}){
  p.haul(()=>p.s.wagon.st===1,{y:()=>30,fold:()=>true});
  const f=(b:number)=>{ const x=p.s.wagon.x; if(o.chair&&x>420&&x<760) return b!==0; if(x>1080&&x<1760) return o.sash?true:b===0; return true; };
  p.haul(()=>p.s.wagon.st===3,{fold:f}); }
function scenic(p:Pilot,shelter=true){ p.haul(()=>p.s.wagon.st===2,{y:()=>72,fold:()=>true}); const f=(b:number)=>{ const w=p.s.wagon; const g=p.s.wx.gust||p.s.wx.warn; return !(g>0?b===1:g<0?b===0:false); };
  if(shelter){ p.haul(()=>p.s.wagon.x>P.shelter-60,{fold:f,y:()=>50}); p.until(()=>Math.abs(p.s.wagon.v)<3,8,()=>({brake:true})); p.w.act(0,{a:'park'}); p.wait(12); ok(p.s.f.whiteDone,'whiteout should pass at the shelter'); }
  p.haul(()=>p.s.wagon.st===3,{fold:f,y:()=>50},260); }
function shrimp(p:Pilot,how:'shadow'|'talk'){ p.haul(()=>p.s.wagon.x>P.jam-60,{fold:()=>true}); p.until(()=>Math.abs(p.s.wagon.v)<3,8,()=>({brake:true})); p.use('unhitch'); p.gouse('jam'); p.wait(4); ok(!p.s.wagon.jam,'jam cleared'); p.gouse('hitch0'); p.haul(()=>p.s.wagon.x>P.shrimp-362,{fold:()=>true}); p.wait(1,{brake:true}); p.use('unhitch');
  if(how==='shadow') p.gouse('shadow'); else { p.gouse('gil'); p.say(0); } p.wait(9); p.gouse('hitch0'); }
function setup(p:Pilot,prop:number,corner=false){
  p.haul(()=>p.s.wagon.x>1100,{}); p.haul(()=>p.s.wagon.x>(corner?P.corner0+20:1600),{fold:()=>true}); p.wait(1.5,{brake:true}); p.use('unhitch');
  if(prop<3){ p.gouse('card'); p.say(prop); p.wait(8); }
  p.gouse('stage'); ok(p.s.phase==='setup','setup');
  p.gouse('cloth'); p.wait(2);
  if(prop<3&&!corner){ p.gouse('eye'); p.until(()=>Math.abs(p.s.f.beam-2060)<12,8,()=>p.s.f.beam<2060?{r:true}:{l:true}); p.use('leave'); p.gouse('take'); p.goto(2060,84); p.until(()=>!!p.s.f.second,10); }
  p.gouse('eye'); p.until(()=>p.s.f.focus===1,8,()=>p.s.f.beam<p.s.f.cx?{r:true}:{l:true}); p.use('leave');
  p.gouse('begin'); ok(p.s.phase==='show','show'); }
function finish(p:Pilot,box=0){
  p.until(()=>p.s.phase==='party',40); p.wait(30); p.gouse('dawn'); p.say(0); ok(p.s.phase==='strike','strike');
  for(const id of ['sFold','sCloth','sUnder','sProp','sChair']) if(p.w.hits(0).some(h=>h.id===id)){ p.gouse(id); p.wait(2.2); }
  p.until(()=>p.s.phase==='sweep',30); const t0=p.s.t;
  for(const m of p.s.items.filter(m=>m.got<0).sort((a,b)=>a.x-b.x)){ p.goto(m.x-6,m.y,8); p.use('item:'+m.id); }
  p.until(()=>p.s.phase==='boss',20); const q=p.s.seq; p.wait(.3); p.goto(q.x-60,q.y,6); p.wait(.4,{r:true}); p.goto(q.x-50,q.y,14); p.use('plant'); p.goto(q.x+20,q.y+14,6); p.goto(q.x+14,q.y,8); p.use('sequin'); p.until(()=>p.s.phase==='leave',10);
  p.gouse('box'); p.say(box); p.gouse('bags'); p.wait(2.4); p.gouse('home'); p.until(()=>p.s.phase==='postcard',20);
  ok(p.s.items.every(m=>m.got>=0),'every item collected'); ok(p.s.seq.got>=0,'sequin'); ok(p.s.wagon.parts===0,'octopus gone'); ok(p.s.card,'postcard'); return Math.round(p.s.t-t0); }

test('solo, short way, chair + sash, griddle',()=>{ const p=mk(); errand(p); hitch(p); cone(p); short(p,{chair:true,sash:true}); shrimp(p,'shadow'); setup(p,0); const a=p.s.show!.acts.map(e=>e.k); ok(a.includes('chair')&&a.includes('sash'),'callbacks: '+a); finish(p); ok(p.s.card!.line.includes('returned to its rightful owner'),p.s.card!.line); return `acts ${a.join('/')}; ${Math.round(p.s.t/60*10)/10} min with zero dawdling; "${p.s.card!.line}"`; });
test('solo, scenic way, shelter, banner',()=>{ const p=mk(); errand(p); hitch(p); cone(p); scenic(p); shrimp(p,'talk'); setup(p,1); const a=p.s.show!.acts.map(e=>e.k); ok(!a.includes('sash'),'no sash happened'); for(const e of p.s.show!.acts) if(e.k!=='procession') ok(p.s.ev.some(x=>x.k===e.k),'invented callback'); finish(p,9>8?3:0); return a.join('/'); });
test('solo, scenic without sheltering, glove',()=>{ const p=mk(); errand(p); hitch(p); cone(p); scenic(p,false); shrimp(p,'talk'); setup(p,2); finish(p); });
test('ungifted route: plain show',()=>{ const p=mk(); errand(p); hitch(p); cone(p); short(p); shrimp(p,'talk'); setup(p,3); ok(!p.s.f.second,'no second screen'); finish(p); return p.s.show!.acts.map(e=>e.k).join('/'); });
test('ungifted route: stage around the corner',()=>{ const p=mk(); errand(p); hitch(p); cone(p); short(p); shrimp(p,'talk'); setup(p,3,true); ok(p.s.f.corner===1,'corner'); finish(p); });
test('two human riders, short way',()=>{ const p=mk(null,'coop'); errand(p); hitch(p); ok(p.w.hitched===2,'both hitched');
  p.haul(()=>p.s.wagon.x>P.cone-206,{},60); p.wait(.5,{brake:true}); p.use('unhitch'); p.gouse('cone'); p.say(0); p.until(()=>p.s.f.cone===1,12); p.gouse('hitch0'); short(p,{chair:false}); ok(p.s.wagon.st===3,'arrived'); return p.s.ev.map(e=>e.k).join('/'); });
test('lead steers: near ahead goes far, far ahead goes near',()=>{ for(const [a,b,sgn] of [[{r:true},{},-1],[{},{r:true},1]] as any){ const p=mk(null,'coop'); errand(p); hitch(p); p.s.f.cone=1; for(let k=0;k<60;k++) p.tick({r:true},{r:true}); const y=p.s.wagon.y; for(let k=0;k<75;k++) p.tick(a,b); const d=p.s.wagon.y-y; ok(d*sgn>3,'moved '+d); ok(p.s.riders.every(r=>Math.abs(r.lead)<=26),'bounded'); } });
test('one rider cannot move her, both braking settles her',()=>{ const p=mk(null,'coop'); errand(p); hitch(p); p.s.f.cone=1; p.w.act(1,{a:'park'}); for(let k=0;k<120;k++) p.tick({r:true},{r:true}); ok(p.s.wagon.v>20,'rolling'); for(let k=0;k<60;k++) p.tick({brake:true},{brake:true}); ok(Math.abs(p.s.wagon.v)<1,'stopped'); p.use('unhitch'); const x=p.s.wagon.x; for(let k=0;k<150;k++) p.tick({},{r:true}); ok(Math.abs(p.s.wagon.x-x)<1,'stays put'); });
test('arch snag, curl to get free',()=>{ const p=mk(); errand(p); hitch(p); cone(p); p.haul(()=>p.s.wagon.st===1,{y:()=>30}); p.haul(()=>!!p.s.wagon.snag,{fold:b=>p.s.wagon.x<P.arch-200||b===1}); ok(p.s.wagon.snag!.bank===0,'near bank'); p.until(()=>!p.s.wagon.snag,8,()=>({fold:true,pfold:true})); ok(p.s.f.freedBy==='curl','curl'); p.haul(()=>p.s.wagon.st===3); });
test('local reset clears trouble and keeps the story',()=>{ const p=mk(); errand(p); hitch(p); cone(p); p.haul(()=>p.s.wagon.st===1,{y:()=>30}); p.haul(()=>!!p.s.wagon.snag,{fold:b=>p.s.wagon.x<P.arch-200}); const n=p.s.ev.length; p.wait(16,{r:true}); ok(p.r.dlg?.id==='reset','offered'); p.say(0); ok(!p.s.wagon.snag&&p.s.ev.length===n,'story kept'); p.haul(()=>p.s.wagon.st===3); });
test('locked bike never moves; only its owner unlocks',()=>{ const p=mk(null,'coop'); const b=p.s.bikes[0]; p.goto(b.x-6,b.y); p.w.act(0,{a:'lock'}); ok(b.locked,'locked'); const x=b.x; p.w.s.riders[1].x=b.x; p.w.s.riders[1].y=b.y; p.w.act(1,{a:'lock'}); ok(b.locked,'friend cannot unlock'); p.goto(1400,60); p.wait(30); ok(b.x===x&&b.locked,'stayed'); });
test('unlocked bike wanders once, found within a minute on foot',()=>{ const p=mk(); p.goto(700,60); p.wait(20); const w=p.s.f.wander; ok(w&&w.stage===2,'wandered'); const t=p.s.t; p.goto(p.s.bikes[0].x,p.s.bikes[0].y,12); p.use('bike0'); ok(p.s.t-t<60,'took '+(p.s.t-t)); ok(p.w.has('rehearsal'),'event'); p.gouse; p.w.act(0,{a:'use'}); });
test('repair stand recalls a bike',()=>{ const p=mk(); p.goto(700,60); p.wait(20); p.gouse('recall'); p.wait(8); ok(Math.abs(p.s.bikes[0].x-120)<60,'at '+p.s.bikes[0].x); });
test('both locked: rehearsal comes to them',()=>{ const p=mk(null,'coop'); for(const i of [0,1]){ const b=p.s.bikes[i],r=p.s.riders[i]; r.x=b.x; r.y=b.y; p.w.act(i,{a:'lock'}); r.x+=200; } p.wait(9); ok(p.s.f.parade,'parade'); });
test('simultaneous pickup resolves once',()=>{ const p=mk(null,'coop'); const m=p.s.items[0]; for(const r of p.s.riders) Object.assign(r,{x:m.x,y:m.y}); p.w.act(0,{a:'use'}); p.w.act(1,{a:'use'}); ok(p.s.f.pop===1&&m.got===0,'count '+p.s.f.pop); });
test('headlamp returned exactly once',()=>{ const p=mk(null,'coop'); for(const r of p.s.riders) Object.assign(r,{x:P.dave,y:32}); p.w.act(1,{a:'use'}); p.w.act(0,{a:'use'}); ok(p.s.f.lampBy===1&&p.s.phase==='wake','by '+p.s.f.lampBy); });
test('disconnect mid-haul brakes and offers Cricket; reconnect hands back',()=>{ const p=mk(null,'coop'); errand(p); hitch(p); p.s.f.cone=1; for(let k=0;k<120;k++) p.tick({r:true},{r:true}); p.w.leave(1); p.wait(6); ok(p.s.wagon.brake&&Math.abs(p.s.wagon.v)<1,'braked'); ok(p.r.dlg?.id==='cricket','offer'); p.say(0); ok(p.s.riders[1].bot,'bot'); const x=p.s.wagon.x; p.wait(6,{r:true}); ok(p.s.wagon.x>x+60,'moves with Cricket'); p.w.rejoin(1,'Bee'); ok(!p.s.riders[1].bot&&p.s.riders[1].name==='Bee','back'); });
test('one rider lights the sequin, the other picks it up',()=>{ const p=mk(null,'coop'),s=p.s; s.phase='boss'; const q=s.seq; Object.assign(s.riders[0],{st:3,x:q.x-55,y:q.y,lx:1,ly:0}); Object.assign(s.riders[1],{st:3,x:q.x+14,y:q.y+2,lx:1,ly:0}); ok(p.w.best(0)?.id==='plant','the lit side can still plant'); ok(p.w.best(1)?.id==='sequin','E would '+p.w.best(1)?.label); p.w.act(1,{a:'use'}); ok(s.seq.got===1,'got'); });
test('disconnect during cleanup still completes',()=>{ const p=mk(); errand(p); hitch(p); cone(p); short(p); shrimp(p,'talk'); setup(p,3); p.s.riders[1].bot=false; p.s.riders[1].name='Bee'; p.both=false; p.w.leave(1); p.wait(6); p.say(0); finish(p); });
for(const g of ['headlight','bungee','bell']) for(const origin of ['player','camp'] as const) test(`gift ${g} from ${origin}`,()=>{ const p=mk({item:g,origin}); if(g==='bell'){ p.goto(700,60); p.wait(20); p.goto(p.s.npcs.witness.x,30); p.wait(1); p.goto(p.s.bikes[0].x,p.s.bikes[0].y,12); p.use('bike0'); p.wait(6); } else { errand(p); hitch(p); cone(p); short(p); if(g==='headlight') shrimp(p,'talk'); p.wait(6); } const t=p.log.find(t=>t.includes(origin==='player'?'pair of riders':'camp donation')); ok(t,'origin line missing'); ok(!p.log.some(t=>t.includes(origin==='player'?'camp donation':'pair of riders')),'wrong origin claimed'); return t!; });
test('camps: hold, exit, wren, moth, gift',()=>{ const p=mk(); p.gouse('bike0'); p.goto(P.hold-34,40); p.until(()=>Math.abs(p.r.vx)<3,5,()=>({brake:true})); p.use('rope'); p.use('holdopts'); p.say(1); p.wait(3); p.gouse('exit'); p.say(0); ok(p.s.f.wren&&p.s.f.exit===1,'wren'); p.wait(1); p.gouse('crankA'); p.use('leave'); p.gouse('crankB'); p.wait(3); ok(p.s.f.moth,'moth'); p.gouse('moth',6); p.say(0); ok(p.s.f.gift===1&&!p.s.f.spare,'gift'); });
for(const [n,o,d] of res) console.log((o?'PASS ':'FAIL ')+n+(d?'  -> '+d:''));
const bad=res.filter(r=>!r[1]).length; console.log(`${res.length-bad}/${res.length} passed`); process.exit(bad?1:0);
