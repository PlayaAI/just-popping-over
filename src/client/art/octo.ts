// Octavia: riveted copper, oxblood enamel, black steel, one very old projector lens.
import { Px, ramp, rng, shade, mix } from './px.js';
export const COPPER=[0x2a1218,0x5c2620,0x94442a,0xc86c38,0xec9c56,0xffd498], OX=[0x1e0a14,0x451020,0x721c28,0x9c3032,0xc85444,0xf09478], BRASS=[0x2e1c14,0x6a4420,0xa87830,0xd8ac4c,0xf8e094], STEEL=[0x0e0a14,0x1c1622,0x2c2634,0x443c4c,0x6c6274,0xa49aa4], VERD=[0x182428,0x2a4a48,0x44786c,0x74a890,0xb0d8b8], WOOD=[0x24141a,0x4a2c24,0x74482e,0x9c6a40,0xc49460];
const noise=(x:number,y:number)=>{ const h=Math.sin(x*12.9898+y*78.233)*43758.5453; return h-Math.floor(h); };
export const OW=210,OH=190,OX0=104,OY0=184;
/** Skeleton, deck and drive train. The flywheel, wheels, gears and arms are separate and move. */
export function chassis(){ const p=new Px(OW,OH).at(OX0,OY0); const st=(k:number)=>(x:number,y:number)=>ramp(STEEL,k,Math.round(x),Math.round(y));
  // back ribs of the frame, seen through the gaps
  for(const [x0,x1,b] of [[-50,-62,-10],[-26,-34,-6],[0,0,0],[26,30,6],[46,46,8]] as const){ let q=[x0,-30]; for(let i=1;i<=10;i++){ const t=i/10; const n=[x0+(x1-x0)*t+Math.sin(t*3.14)*b,-30-t*62]; p.line(q[0],q[1],n[0],n[1],st(.3),2); q=n; } }
  p.line(-54,-56,46,-56,st(.36),2); p.line(-60,-78,48,-76,st(.32),2);
  for(const [a,b] of [[-50,-26],[-26,0],[0,26],[26,46]]) { p.line(a,-32,b,-56,st(.22)); }
  // arm collar
  p.poly([[-56,-66],[50,-66],[46,-58],[-52,-58]],(x,y)=>ramp(COPPER,.72-(y+66)*.07-Math.abs(x)*.003,Math.round(x),Math.round(y))); for(let x=-50;x<48;x+=7) p.set(x,-62,0xffe0a8);
  // deck
  p.rect(-80,-30,158,3,(x,y)=>ramp(WOOD,y<-29?.85:.55,Math.round(x),Math.round(y))); p.rect(-80,-27,158,6,(x,y)=>Math.round(x+80)%19===0?0x24141a:ramp(WOOD,.5-(y+27)*.05+noise(Math.round(x/3),Math.round(y))*.22,Math.round(x),Math.round(y)));
  p.rect(-76,-21,150,3,st(.4)); for(let x=-76;x<76;x+=19) p.set(x+3,-25,0xa49aa4);
  p.rect(-30,-26,34,5,(x,y)=>ramp(OX,.55+noise(Math.round(x),Math.round(y))*.15,Math.round(x),Math.round(y))); p.text('SHE BITES',-28,-26,0xf8e0b0);
  // springs and axles
  for(const x of [-52,50]){ for(let i=0;i<5;i++) p.line(x-7+i,-18+i*1.5,x+7-i,-18+i*1.5,st(.6-i*.06)); p.rect(x-2,-19,4,8,st(.5)); }
  // counterweights on chains
  for(const [x,l] of [[-68,16],[-40,20],[58,14]]){ for(let y=0;y<l;y+=2) p.set(x+(y%4?0:1),-56+y,0xa87830); p.rect(x-3,-56+l,7,9,(a,b)=>ramp(BRASS,.75-(a-x)*.09,Math.round(a),Math.round(b))); }
  // control box and lever slots
  p.rect(-74,-44,16,14,(x,y)=>ramp(OX,.5+(x+74)*.01-(y+44)*.015,Math.round(x),Math.round(y))); p.rect(-71,-41,3,3,0xf8c860); p.rect(-66,-41,3,3,0x74a890); p.line(-70,-44,-73,-54,0xa49aa4,2); p.line(-63,-44,-61,-54,0xa49aa4,2); p.ell(-73,-55,2,2,0xe8705a); p.ell(-61,-55,2,2,0x74c8b8);
  // front plate and lamps
  p.rect(74,-32,5,12,(x,y)=>ramp(COPPER,.6,Math.round(x),Math.round(y))); p.rect(78,-30,8,3,st(.6));
  return p.outline(0x120a14).rim(0xffc07a,1,.4); }
export const DW=164,DH=130,DX=92,DY=74;
/** The dome. Origin is its centre; it is swept back and slightly smug about it. */
export function dome(){ const p=new Px(DW,DH).at(DX,DY); const rot=.36,cr=Math.cos(rot),sr=Math.sin(rot); const lt=[.38,-.72,.58];
  const shape=(x:number,y:number)=>{ const u0=(x*cr+y*sr),v0=(-x*sr+y*cr); const back=u0<0?1:0; const rx=back?74:52; const taper=u0<0?1-(-u0/74)**2*.12:1-(u0/52)**2*.05; return [u0/rx,v0/(43*taper),u0,v0]; };
  for(let y=-DY;y<DH-DY;y++) for(let x=-DX;x<DW-DX;x++){ const [u,v]=shape(x,y); const d=u*u+v*v; if(d>1) continue; if(y>31+x*.06) continue; // cut flat above the collar
    const nz=Math.sqrt(1-d),nx=u*cr-v*sr,ny=u*sr+v*cr; let L=Math.max(0,nx*lt[0]+ny*lt[1]+nz*lt[2]); const spec=Math.max(0,L-.86)*4; L=.12+L*.74+spec*.5; if(ny>.35) L+=(ny-.35)*.22; // bounce from the playa
    const lon=Math.asin(Math.max(-1,Math.min(1,u/Math.sqrt(Math.max(.001,1-v*v))))),lat=v; const a=(lon+1.571)/.449,b=(lat+1)/.5; const pi=Math.floor(a),pj=Math.floor(b),fa=a-pi,fb=b-pj; const id=pi*5+pj;
    const seam=Math.min(fa*24*Math.cos(lon)*.9,(1-fa)*24*Math.cos(lon)*.9,fb*20,(1-fb)*20);
    const gap=(pi===1&&pj===2)||(pi===2&&pj===3)||(pi===0&&pj>=2)||(pi===3&&pj===3)||(pi===1&&pj===3); // open work: ribs with night between them
    if(gap){ const edge=Math.min(fa,1-fa)*26*Math.cos(lon); if(edge<2.4||fb*20<1.6||Math.abs(fa-.5)*26*Math.cos(lon)<1.1) p.set(x,y,ramp(STEEL,.25+L*.5,x,y)); continue; }
    const enamel=[6,11,12,17,22,26,27,31].includes(id),verd=id===16,patch=id===21; const n=noise(Math.floor(x/2),Math.floor(y/2)),n2=noise(Math.floor(x/5),Math.floor(y/4)); let R=enamel?OX:verd?VERD:patch?BRASS:COPPER; if(enamel&&(n*.5+n2*.6>.86||(seam<3&&n>.5))) R=COPPER; if(!enamel&&!verd&&n2>.93&&n>.4) R=VERD;
    let c=ramp(R,L+(n-.5)*.07,x,y); if(seam<1.05) c=ramp(R,L*.34,x,y); else if(seam<2) c=ramp(R,Math.min(1,L+.14),x,y); p.set(x,y,c); }
  // rivets walk along every seam
  for(let i=0;i<=7;i++) for(let k=0;k<15;k++){ const lon=-1.571+i*.449,v=-1+k/7.3; const s=Math.sqrt(Math.max(0,1-v*v)); const u=Math.sin(lon)*s; const rx=u<0?74:52,X=u*rx,Y=v*43*.98; const x=Math.round(X*cr-Y*sr)+3,y=Math.round(X*sr+Y*cr); if(p.a(x+DX,y+DY)&&p.a(x+DX+1,y+DY)){ p.set(x,y,mix(p.get(x+DX,y+DY),0xfff0c8,.55)); p.set(x,y+1,mix(p.get(x+DX,y+DY+1<DH?y+DY+1:y+DY),0x120a14,.5)); } }
  // repairs by different hands: a stitched plate, a taped heart, a stencilled number
  p.poly([[-34,-30],[-16,-35],[-13,-20],[-31,-16]],(x,y)=>ramp(STEEL,.72-(y+30)*.015+(x+30)*.006,Math.round(x),Math.round(y))); for(const [x,y] of [[-32,-29],[-17,-33],[-15,-21],[-30,-18],[-24,-31],[-22,-19]]) p.set(x,y,0xfff0d0);
  p.line(6,-30,14,-24,0xf0e4c8,2); p.line(14,-30,6,-24,0xf0e4c8,2); p.text('9',-2,-15,0xf8e0b0,2);
  // crown vent
  p.poly([[-22,-49],[-10,-52],[-7,-46],[-20,-43]],(x,y)=>ramp(BRASS,.7+(x+15)*.02,Math.round(x),Math.round(y))); p.line(-20,-46,-8,-49,0x2e1c14);
  return p.outline(0x120a14).rim(0xffd8a0,1,.5); }
export const EW=56,EH=48,EX=26,EY=24;
/** The projector eye. open 0..8, gx/gy glance -2..2. */
export function eye(open:number,gx:number,gy:number,lid=0){ const p=new Px(EW,EH).at(EX,EY);
  p.poly([[-24,-12],[0,-19],[0,19],[-24,13]],(x,y)=>ramp(BRASS,.62-(y+4)*.021+(Math.round(x)%6===0?-.3:0),Math.round(x),Math.round(y))); p.poly([[-24,-12],[-19,-14],[-19,14],[-24,13]],(x,y)=>ramp(COPPER,.5-y*.02,Math.round(x),Math.round(y)));
  p.ell(3,0,17,20,(x,y)=>ramp(COPPER,.62-(y)*.02+(x-3)*.012,Math.round(x),Math.round(y))); p.ell(4,0,14,17,(x,y)=>ramp(BRASS,.4-(y)*.022,Math.round(x),Math.round(y)));
  for(let i=0;i<12;i++){ const a=i/12*6.283; p.set(3+Math.cos(a)*15.6,Math.sin(a)*18.4,0xffe8b0); }
  const G=[0x5a2208,0xa84a10,0xe88a1e,0xffbe48,0xffe9a0,0xfffbe0]; const cx=5+gx,cy=gy; const rO=3+open*1.25;
  p.ell(5,0,11.4,14,(x,y)=>{ const dx=(x-cx),dy=(y-cy)*.84,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx); if(d>rO){ const bl=((a/6.283*9+9)+(d-rO)*.05)%1; return bl<.13?0x140a10:ramp(STEEL,.34+bl*.3-(y)*.012,Math.round(x),Math.round(y)); } return ramp(G,1.02-d/Math.max(4,rO)*.72,Math.round(x),Math.round(y)); });
  if(open>1){ p.ell(5+gx*.4-4,-6+gy*.3,2,2.6,0xfffbe8); p.set(5+gx*.4+5,6,0xffe9a0); }
  if(lid>0){ const h=-20+lid*41; p.ell(4,0,16,19,(x,y)=>y<h?ramp(COPPER,.82-(y+20)*.02-Math.abs(x-4)*.012+(Math.abs(y-h)<2?.3:0),Math.round(x),Math.round(y)):-1); if(lid>.1) for(let x=-9;x<18;x+=5) if(h>-14) p.set(x,h-3,0xffe0a8); }
  return p.outline(0x120a14); }
export function spokeWheel(r:number,w:'wagon'|'fly'|'gear'){ const n=r*2+8,p=new Px(n,n).at(n/2-.5,n/2-.5); if(w==='gear'){ for(let i=0;i<12;i++){ const a=i/12*6.283; p.ell(Math.cos(a)*(r+1),Math.sin(a)*(r+1),1.2,1.2,0xd8ac4c); } p.ell(0,0,r,r,(x,y)=>{ const d=Math.hypot(x,y); return d<r-3&&d>r*.35&&(Math.abs(x)>1.4&&Math.abs(y)>1.4)?-1:ramp(BRASS,.6-(x+y)*.02,Math.round(x),Math.round(y)); }); p.ell(0,0,1,1,0x2e1c14); return p.outline(0x120a14); }
  const R=w==='fly'?STEEL:WOOD; p.ring(0,0,r,(x,y)=>ramp(R,.62-(x+y)*.012,Math.round(x),Math.round(y)),w==='fly'?5:3); if(w==='wagon') p.ring(0,0,r+1,0x4a4048,1); const k=w==='fly'?5:10; for(let i=0;i<k;i++){ const a=i/k*6.283; p.line(Math.cos(a)*2,Math.sin(a)*2,Math.cos(a)*(r-3),Math.sin(a)*(r-3),w==='fly'?0x9c3032:0x9c6a40,w==='fly'?2.4:2); } if(w==='fly'){ p.ell(r*.62,0,4,3,0xd8ac4c); } p.ell(0,0,3,3,0xd8ac4c); p.set(0,0,0x2a1218); return p.outline(0x120a14); }
export const SEGS=11;
/** Arm segment i, drawn pointing right from its joint. Cuffs are copper; the working end is dark steel. */
export function segment(i:number,far:boolean){ const w=Math.max(3,12.5-i*.95),l=segLen(i)+3; const p=new Px(Math.ceil(l)+10,20).at(5,10); const cuff=i<2; const R=cuff?COPPER:STEEL;
  p.poly([[0,-w/2],[l-2,-w/2+.6],[l-2,w/2-.6],[0,w/2]],(x,y)=>ramp(R,.74-(y+w/2)/w*.55+(Math.round(x)%4===0&&!cuff?-.2:0),Math.round(x),Math.round(y))); if(cuff){ p.line(l-3,-w/2,l-3,w/2,0xffd498); p.set(3,0,0xffe0a8); p.set(7,0,0xffe0a8); }
  p.ell(0,0,w/2,w/2,(x,y)=>ramp(i%3===0||cuff?COPPER:STEEL,.72-(y)*.07,Math.round(x),Math.round(y))); p.set(0,0,0xf8e094); if(i>1) p.ell(l*.5,w/2,1.4,1.2,0x5c2620);
  if(i===SEGS-1){ p.ell(l-1,0,2.2,2.2,0xc86c38); }
  p.outline(0x120a14); if(far) p.tint(c=>mix(c,0x2a1830,.38)); else p.rim(0xffc98a,-1,.25); return p; }
export const segLen=(i:number)=>16.5-i*.85;
export interface ArmDef { x:number; y:number; far:boolean; out:number[]; fold:number[] }
const D=Math.PI/180;
const mk=(x:number,y:number,far:boolean,base:number,k:number,tip:number,fb:number,fk:number):ArmDef=>{ const out=[base*D],fold=[fb*D]; for(let i=1;i<SEGS;i++){ out.push((i<7?k:tip)*D); fold.push(fk*(1+i*.035)*D); } return {x,y,far,out,fold}; };
/** Eight silhouettes. 0-3 near, 4-7 far; each pair of banks fans rear to front. */
export const ARMS:ArmDef[]=[
  mk(-48,-60,false,196,-11,30,215,-33), mk(-20,-58,false,140,9,-34,150,33), mk(14,-58,false,50,-10,32,35,-33), mk(42,-60,false,-14,12,-32,-30,33),
  mk(-42,-66,true,232,-7,-24,240,-34), mk(-14,-68,true,262,-12,24,250,-34), mk(20,-68,true,-66,9,-26,-60,34), mk(44,-66,true,-38,4,24,-45,34),
];
/** The noodle person, mid-noodle, in a chair that is no longer on the ground. */
export function chair(){ const p=new Px(34,34).at(14,30); p.line(-8,0,6,-13,0x8a8088,2); p.line(6,0,-8,-13,0x6a6068,2); p.rect(-9,-15,17,3,0xc84a3a); p.line(-9,-15,-12,-29,0x8a8088,2); p.poly([[-13,-29],[-9,-29],[-7,-19],[-10,-18]],0xc84a3a); return p.outline(0x1c1220); }
export { shade, rng };
