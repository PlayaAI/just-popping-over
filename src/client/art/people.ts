import { Px, ramp, rng, shade, mix, bayer } from './px.js';
export interface Spec { skin:number; hair:number; style:'short'|'long'|'bun'|'curl'|'bald'|'beard'; top:number; kind:'cape'|'shag'|'moon'|'tails'|'robe'|'overall'|'vest'|'tee'|'cone'|'poncho'|'apron'; under?:number; legs:number; boots:number; hat?:'top'|'beanie'|'straw'|'bandana'|'goggles'|'headlamp'|'veil'|'cap'; hatc?:number; }
export const FIT:Spec[]=[
  {skin:0xb8754a,hair:0x2a1a22,style:'curl',top:0xe89a1e,kind:'cape',under:0x7a2f3a,legs:0x3b3450,boots:0x5a3324,hat:'goggles',hatc:0xd8a24a},
  {skin:0xe0a884,hair:0x8a4326,style:'bun',top:0x86d8b6,kind:'shag',under:0x3a2b4a,legs:0xc05a4a,boots:0x33243a,hat:'goggles',hatc:0xe8d8b0},
  {skin:0x7a4a34,hair:0x1c1420,style:'short',top:0xe6d29a,kind:'moon',under:0x31506a,legs:0x56607a,boots:0x7a4a2a,hat:'bandana',hatc:0xc8503a},
  {skin:0xd49a70,hair:0x3a3a44,style:'beard',top:0x4a2438,kind:'tails',under:0xe8dcc0,legs:0x2e6a5a,boots:0x241a24,hat:'top',hatc:0x2a1826},
];
export const CAST:Record<string,Spec>={
  dave:{skin:0xc98a62,hair:0x9a9088,style:'beard',top:0x5a6a7a,kind:'overall',under:0xa84a34,legs:0x5a6a7a,boots:0x4a3020,hat:'beanie',hatc:0x3a5a4a},
  robe:{skin:0xe0b090,hair:0x5a3a2a,style:'long',top:0x7ab0c8,kind:'robe',legs:0xe0b090,boots:0xd87a8a},
  prof:{skin:0x8a5a3e,hair:0xd8d0c8,style:'curl',top:0xa8405a,kind:'robe',legs:0x8a5a3e,boots:0x4a3a5a,hat:'goggles',hatc:0xc8b070},
  wren:{skin:0xd8a078,hair:0x3a2430,style:'short',top:0x8a8a5a,kind:'poncho',legs:0x4a4a5a,boots:0x3a2a2a,hat:'beanie',hatc:0xc87a3a},
  sol:{skin:0x6a4030,hair:0x1a1418,style:'bun',top:0xe0d4bc,kind:'vest',under:0x4a7a8a,legs:0xc8a878,boots:0x5a3a28,hat:'straw'},
  bo:{skin:0xd89a78,hair:0xb8602a,style:'beard',top:0x3a4a6a,kind:'apron',under:0xc8b89a,legs:0x3a3440,boots:0x2a2028,hat:'cap',hatc:0xb8402a},
  tuck:{skin:0x5a3828,hair:0x1a1218,style:'long',top:0x6a7a4a,kind:'overall',under:0xe0c060,legs:0x6a7a4a,boots:0x3a2820},
  ines:{skin:0xc08860,hair:0x2a1a20,style:'bun',top:0x3a3a5a,kind:'apron',under:0xd87a5a,legs:0x4a4458,boots:0x3a2a2a,hat:'headlamp'},
  gil:{skin:0xe0a080,hair:0xe0c080,style:'short',top:0xe8785a,kind:'tee',legs:0xf0b0a0,boots:0xc85a4a,hat:'cap',hatc:0xf09a80},
  kit:{skin:0x9a6040,hair:0x3a2a2a,style:'curl',top:0xd8b84a,kind:'vest',under:0x5a4a7a,legs:0x7a6a5a,boots:0x4a3428,hat:'headlamp'},
  cook:{skin:0xe0b090,hair:0x7a3a2a,style:'bald',top:0xe8e0d0,kind:'apron',under:0xc8605a,legs:0x4a5a7a,boots:0x3a2a30,hat:'bandana',hatc:0xe0d8c0},
  june:{skin:0x8a5638,hair:0x201418,style:'curl',top:0xf0e8d8,kind:'tee',legs:0xe8dcc8,boots:0xc87a5a,hat:'veil'},
  teo:{skin:0xd8a078,hair:0x4a2a1a,style:'short',top:0x2a2430,kind:'tails',under:0xf0e8d8,legs:0x3a3440,boots:0x201820,hat:'top',hatc:0x2a2430},
  noodle:{skin:0xd09468,hair:0x4a4a50,style:'short',top:0x4a7a7a,kind:'tee',legs:0xa8906a,boots:0x4a3a30,hat:'straw'},
  miso:{skin:0xb07850,hair:0xd8d0d0,style:'bun',top:0x7a3a4a,kind:'poncho',legs:0x3a3a4a,boots:0x3a2a2a,hat:'goggles',hatc:0x90a8a0},
  witness:{skin:0xe0b898,hair:0xc8a050,style:'long',top:0x9a6ab0,kind:'tee',legs:0xd8c8a0,boots:0x5a3a30,hat:'straw'},
  helper:{skin:0x7a4a30,hair:0x2a1a1a,style:'beard',top:0xc8703a,kind:'vest',under:0x3a5a5a,legs:0x5a5a6a,boots:0x3a2a20,hat:'bandana',hatc:0x4a8a8a},
};
export function crowd(seed:number):Spec{ const r=rng(seed*7919+13),pk=<T,>(a:T[])=>a[Math.floor(r()*a.length)];
  return {skin:pk([0xe0b090,0xc98a62,0x9a6040,0x6a4030,0xd8a078]),hair:pk([0x2a1a20,0x7a3a2a,0xc8a050,0xb0483a,0x4a6a8a,0xd8d0c8]),style:pk(['short','long','bun','curl','bald','beard'] as const),top:pk([0xc8603a,0x4a7a8a,0xd8a83a,0x8a4a6a,0x5a8a5a,0xd8c8a8,0x6a5a9a]),kind:pk(['vest','tee','poncho','shag','robe','overall','cape'] as const),under:pk([0x5a3a4a,0xd8c8a8,0x3a4a5a]),legs:pk([0x4a4458,0x8a6a4a,0xb85a4a,0x3a5a5a]),boots:pk([0x3a2820,0x5a3a2a]),hat:pk([undefined,'straw','beanie','goggles','bandana','top',undefined] as const),hatc:pk([0xc8503a,0xd8b050,0x4a8a8a,0x8a6ab0])}; }

export interface Pose { hip:[number,number]; lean:number; head:number; hands:[[number,number],[number,number]]; feet:[[number,number],[number,number]]; flap:number; seed?:number; }
const ik=(ax:number,ay:number,bx:number,by:number,l1:number,l2:number,bend:number):[number,number]=>{ const dx=bx-ax,dy=by-ay; const d=Math.min(l1+l2-.01,Math.max(.01,Math.hypot(dx,dy))); const a=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d)))); const b=Math.atan2(dy,dx)+a*bend; return [ax+Math.cos(b)*l1,ay+Math.sin(b)*l1]; };
/** Paint a person facing right. Coordinates are relative to the ground point under them. `mid` runs between far and near limbs, for bikes and seats. */
export function person(p:Px,s:Spec,o:Pose,mid?:()=>void){
  const [hx,hy]=o.hip; const L=13.5; const tx=hx+Math.sin(o.lean)*L, ty=hy-Math.cos(o.lean)*L; const nx=tx+Math.sin(o.lean)*3, ny=ty-3; const hdx=nx+1+Math.sin(o.head)*2, hdy=ny-5;
  const leg=(f:[number,number],k:number,ox:number)=>{ const kn=ik(hx+ox,hy,f[0],f[1]-3,10.5,10.5,-1); const c=shade(s.legs,k); const robe=s.kind==='robe'; p.line(hx+ox,hy,kn[0],kn[1],robe?shade(s.legs,k):c,4.4); p.line(kn[0],kn[1],f[0],f[1]-3,robe?shade(s.legs,k):c,3.4); p.ell(f[0]+1,f[1]-2,3,1.6,shade(s.boots,k)); p.line(f[0]-2,f[1],f[0]+4,f[1],shade(s.boots,k-.4)); p.line(f[0],f[1]-3,f[0],f[1]-6,shade(s.boots,k),3); };
  const slv=['cape','moon','vest','apron'].includes(s.kind)?(s.under??s.top):s.top;
  const arm=(h:[number,number],k:number,ox:number)=>{ const sx=tx+ox,sy=ty+2; const el=ik(sx,sy,h[0],h[1],8.5,8.5,h[0]>=sx-3?1:-1); const wide=s.kind==='robe'||s.kind==='shag'; p.line(sx,sy,el[0],el[1],s.kind==='vest'?shade(s.skin,k):shade(slv,k),wide?5:3.6); p.line(el[0],el[1],h[0],h[1],s.kind==='vest'||s.kind==='tee'?shade(s.skin,k):shade(slv,k),wide?4:3); if(s.kind==='shag') shag(p,el[0],el[1],3.4,s.top,k,o.seed||1); p.ell(h[0],h[1],1.2,1.2,shade(s.skin,k)); };
  // behind everything
  if(s.kind==='cape'){ const f=o.flap,b=-1; const l=19+Math.abs(f)*6; const w=(a:number)=>Math.sin(a+f*5)*2.4; const ex=tx+b*(6+f*15),ey=ty+l*(1-f*.62); p.poly([[tx+2,ty-2],[tx-4,ty-1],[tx-7-f*8,ty+l*.45*(1-f*.4)+w(0)],[ex-3,ey+w(1.4)],[ex+4,ey+3+w(2.4)],[ex+9-f*2,ey+2+w(3.2)],[tx,ty+13]],(x,y)=>ramp([0x7a3a12,0xb8681a,0xe89a1e,0xf8c050],.62-(tx-x)*.016+Math.sin(x*.9+y*.25+f*6)*.2,Math.round(x),Math.round(y))); }
  if(s.kind==='moon') { p.ell(tx-3,ty+1,13,15,(x,y)=>{ const d=Math.hypot(x-tx-5,(y-ty+2)*.9); return d<11?-1:ramp([0x8a6a3a,0xc8a868,0xe6d29a,0xf8ecc0],.8-(d-11)*.05+((Math.round(y)%5===0)?-.25:0),Math.round(x),Math.round(y)); }); }
  if(s.kind==='tails'){ p.poly([[hx-4,hy-6],[hx+3,hy-4],[hx-3-o.flap*8,hy+13-o.flap*5],[hx-8-o.flap*9,hy+11-o.flap*6]],shade(s.top,-.25)); }
  arm(o.hands[1],-.42,1); leg(o.feet[1],-.38,1); if(mid) mid(); leg(o.feet[0],0,-1);
  // torso
  const body=s.kind==='cape'||s.kind==='moon'||s.kind==='vest'||s.kind==='apron'||s.kind==='overall'?(s.under??s.top):s.top;
  const sh=(c:number)=>(x:number,y:number)=>ramp([shade(c,-.45),shade(c,-.2),c,shade(c,.25)],.35+(x-hx-(hy-y)*Math.sin(o.lean))*.085+.12,Math.round(x),Math.round(y));
  const q=(k:number,w:number):[number,number]=>[hx+(tx-hx)*k+Math.cos(o.lean)*w,hy+(ty-hy)*k+Math.sin(o.lean)*w];
  p.poly([q(-.05,-4.4),q(.5,-4.2),q(1,-4.8),q(1.12,-2),q(1.12,2.4),q(.95,4.8),q(.45,4.2),q(-.05,4)],sh(body));
  if(s.kind==='overall'||s.kind==='apron'){ p.poly([q(-.1,-3),q(.62,-2),q(.62,4.6),q(-.1,4.4)],sh(s.top)); p.line(...q(.62,3),...q(1.1,1),s.top); if(s.kind==='apron') p.poly([q(0,-3),q(0,5),[hx+5,hy+8],[hx-3,hy+8]],sh(s.top)); }
  if(s.kind==='vest'){ p.poly([q(0,-4.6),q(1.1,-4.6),q(1.1,1),q(0,2)],sh(s.top)); p.line(...q(.6,-4),...q(.55,4),shade(s.top,.4)); }
  if(s.kind==='robe'){ p.poly([q(.1,-5),q(.1,5),[hx+7+o.flap*2,hy+15],[hx-7-o.flap*5,hy+15-o.flap*2]],sh(s.top)); p.line(...q(.12,-5),...q(.12,5),shade(s.top,.5),2); p.line(...q(1,2),...q(.2,1),shade(s.top,.35)); }
  if(s.kind==='poncho'){ p.poly([q(1.1,-2),q(1.1,3),[hx+8,hy+2],[hx+1,hy+5],[hx-8-o.flap*4,hy+2]],(x,y)=>Math.round(y-ty)%5===0?shade(s.top,.4):sh(s.top)(x,y)); }
  if(s.kind==='tails'){ p.poly([q(0,-5),q(1.1,-4.6),q(1.1,1),q(.3,1.5),q(0,1)],sh(s.top)); p.line(...q(1,3),...q(.5,4),0xc83a3a,2); p.poly([[hx-5,hy-1],[hx+5,hy-1],[hx+7,hy+7],[hx-7,hy+7]],(x,y)=>(Math.round(x-hx+20)%4===0||Math.round(y-hy+20)%4===0)?0xb84a3a:ramp([0x1e4a40,0x2e6a5a,0x4a8a74],.5+(x-hx)*.06,Math.round(x),Math.round(y))); }
  if(s.kind==='shag'){ for(const [k,r] of [[.95,5.4],[.6,6],[.25,6.4],[-.15,6.6],[-.45,6.2]] as const){ const c=q(k,0); shag(p,c[0],c[1],r,s.top,-.02+k*.06,(o.seed||1)+k*10); } }
  if(s.kind==='cape'){ p.poly([[tx-5,ty-1],[tx+4,ty-2],[tx+5,ty+3],[tx-4,ty+6]],(x,y)=>ramp([0xb8681a,0xe89a1e,0xf8c050,0xffdf90],.4+(x-tx)*.09,Math.round(x),Math.round(y))); p.set(tx+4,ty+1,0xfff0c0); }
  if(s.kind==='moon') p.line(tx-4,ty,tx+4,ty+9,0x8a6a3a);
  head(p,s,hdx,hdy,nx,ny);
  arm(o.hands[0],.04,-1);
}
function shag(p:Px,cx:number,cy:number,r:number,c:number,k:number,seed:number){ const rd=rng(Math.round(seed*97+cx*3+cy*5)); p.ell(cx,cy,r,r*.8,(x,y)=>ramp([shade(c,-.5+k),shade(c,-.25+k),shade(c,k),shade(c,.35+k)],.45+(x-cx)*.05-(y-cy)*.06+(rd()-.5)*.5,Math.round(x),Math.round(y))); for(let i=0;i<9;i++){ const a=rd()*6.28,l=1+rd()*2.6; const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.8; p.line(x,y,x+Math.cos(a)*l*.6-.6,y+l,shade(c,(rd()-.6)*.6)); } }
function head(p:Px,s:Spec,x:number,y:number,nx:number,ny:number){
  const sk=(a:number,b:number)=>ramp([shade(s.skin,-.45),shade(s.skin,-.15),s.skin,shade(s.skin,.3)],.5+(a-x)*.1-(b-y)*.04,Math.round(a),Math.round(b));
  p.line(nx-.5,ny+2,x-.5,y+3,shade(s.skin,-.25),3); const H=s.hair,h=(a:number,b:number)=>ramp([shade(H,-.3),H,shade(H,.3)],.4+(a-x)*.07-(b-y)*.08,Math.round(a),Math.round(b));
  if(s.style==='long'){ p.ell(x-2.4,y+3,3.4,6.6,h); } if(s.style==='bun'){ p.ell(x-3.4,y-4.6,2.6,2.6,h); }
  p.ell(x,y,3.7,4.3,sk); p.set(x+4.4,y+.6,sk); p.set(x+4.4,y+1.4,shade(s.skin,-.1)); // nose
  if(s.style!=='bald'){ p.poly([[x-4.4,y+1.4],[x-4.6,y-2.6],[x-1.6,y-5.4],[x+2.6,y-4.8],[x+3.6,y-2.4],[x-.6,y-2.2],[x-1.8,y+1.8]],h); if(s.style==='curl'){ for(const [a,b] of [[-4.5,-1],[-4.4,-3.8],[-2,-5.6],[1,-5.8],[3.2,-4.2],[-4.8,1.6]] as const) p.ell(x+a,y+b,2,2,h); } }
  if(s.style==='beard') p.poly([[x-2.4,y+1.6],[x+3.6,y+2],[x+3.4,y+5.4],[x+.6,y+6.4],[x-2.2,y+4]],h);
  p.set(x+2.2,y-.4,0x1a1018); p.set(x+2.2,y-1.6,shade(s.hair,-.3)); if(s.style!=='beard') p.set(x+2.4,y+2.6,shade(s.skin,-.5)); p.set(x-1.2,y+.6,shade(s.skin,-.3));
  const c=s.hatc??0xc8a050;
  switch(s.hat){
    case 'goggles': p.line(x-4,y-2.6,x+3.4,y-3,0x2a1c22,2); p.ell(x+2.2,y-3,2,1.7,c); p.set(x+2.4,y-3.4,0xfff4d0); p.set(x+1.6,y-2.6,0x5a3a2a); break;
    case 'headlamp': p.line(x-4,y-3,x+3.6,y-3.4,0xc84a3a,2); p.ell(x+4,y-3.4,1.6,1.6,0x3a3038); p.set(x+5,y-3.4,0xfff0b8); p.set(x+5,y-2.6,0xfff0b8); break;
    case 'top': p.rect(x-5.5,y-4,12,1.6,shade(c,-.1)); p.rect(x-3.4,y-13,8,9,(a,b)=>ramp([shade(c,-.3),c,shade(c,.3)],.3+(a-x+3)*.1,Math.round(a),Math.round(b))); p.rect(x-3.4,y-6,8,2,0xc8503a); break;
    case 'beanie': p.poly([[x-4.4,y-1.8],[x-4,y-5],[x-1,y-7],[x+2.4,y-6],[x+4,y-3],[x+4,y-1.8]],(a,b)=>Math.round(a)%3?c:shade(c,-.25)); p.line(x-4.6,y-1.8,x+4,y-2,shade(c,.25),2); p.ell(x-1.4,y-7.6,1.4,1.4,shade(c,.3)); break;
    case 'straw': p.ell(x,y-3.4,7.4,1.5,(a,b)=>(Math.round(a)+Math.round(b))%3?0xd8b468:0xa88040); p.poly([[x-3.6,y-4],[x-2.8,y-7.4],[x+2.4,y-7.4],[x+3.2,y-4]],0xe4c680); p.line(x-3.6,y-4.4,x+3.2,y-4.4,0x8a3a3a); break;
    case 'bandana': p.poly([[x-4.4,y-1.4],[x-3.8,y-4.6],[x,y-5.4],[x+3.6,y-3.6],[x+3.8,y-2.2]],(a,b)=>(Math.round(a)*3+Math.round(b)*5)%7===0?0xf0e0c0:c); p.line(x-4.6,y-1.6,x-7,y+1,c,2); break;
    case 'cap': p.poly([[x-4.2,y-2],[x-3.4,y-5.2],[x+1,y-5.6],[x+3.4,y-2.6]],c); p.line(x+2,y-2.6,x+7,y-2,shade(c,-.25),2); break;
    case 'veil': p.poly([[x-1,y-6],[x-5,y-3],[x-9,y+11],[x-4,y+10],[x-3,y-1]],(a,b)=>bayer(Math.round(a),Math.round(b))>.35?0xf4ecdc:-1); for(let i=-3;i<4;i+=2) p.ell(x+i,y-5.6,1,1,i%4?0xe88a8a:0xf0d070); break;
  }
}
// ---------- bikes
export interface BikeSpec { frame:number; tire:number; basket?:boolean; pennant?:number; trike?:boolean; rim:number }
export const BIKES:BikeSpec[]=[{frame:0xe8705a,tire:0x2a2028,basket:true,rim:0xc8b8a0},{frame:0x74c8a8,tire:0x2a2028,pennant:0xe8b03a,rim:0xd8d0c0},{frame:0xd8b040,tire:0x30242a,trike:true,rim:0xb8a898},{frame:0x7a6a8a,tire:0x2a2028,rim:0xa89888}];
export const WR=11;
/** Paint a cruiser. Rear axle at (-19,-11), front axle at (20,-11), cranks at (-1,-10). */
export function bike(p:Px,b:BikeSpec,wa:number,ca:number,decor=0,part:0|1|2=0,flap=0){
  const c=b.frame,wh=(x:number,r:number,k=0)=>{ p.ring(x,-r,r,shade(b.tire,k),2); p.ring(x,-r,r-2,shade(b.rim,-.35+k),1); for(let i=0;i<6;i++){ const a=wa+i*Math.PI/3; p.line(x+Math.cos(a)*2,-r+Math.sin(a)*2,x+Math.cos(a)*(r-3),-r+Math.sin(a)*(r-3),shade(b.rim,-.3+k)); } p.ell(x,-r,1.4,1.4,b.rim); if(decor===2) for(let i=0;i<3;i++){ const a=wa+i*2.1; p.set(x+Math.cos(a)*(r-4),-r+Math.sin(a)*(r-4),0xf8f0d0); } };
  if(b.trike){ if(part!==2){ wh(-20,8,-.3); } wh(-17,8); wh(15,9); p.line(-17,-8,-2,-9,c,2.4); p.line(-2,-9,10,-21,c,2.4); p.line(15,-9,11,-26,shade(c,.1),2); p.line(-9,-9,-10,-19,shade(c,-.2),2); p.rect(-15,-22,10,3,0x5a2a3a); p.line(11,-26,6,-28,0xc8c0b0,2); p.rect(-28,-20,15,8,(x,y)=>(Math.round(x)+Math.round(y))%3?0xa87848:0x7a5230); p.ell(0,-9,3,3,0x5a5058); return; }
  if(part!==2){ wh(-19,WR); wh(20,WR);
    p.line(-19,-11,-1,-10,shade(c,-.25),1.6); p.line(-19,-11,-9,-26,shade(c,-.1),1.6); // stays
    p.line(-1,-10,-9,-27,c,2.4); p.line(-1,-10,14,-27,c,2.6); { let q=[-8,-23]; for(let i=1;i<=8;i++){ const t=i/8,x=-8+22*t,y=-23-Math.sin(t*2.4)*4.5+t*-1.5; p.line(q[0],q[1],x,y,shade(c,.18),2); q=[x,y]; } }
    p.line(20,-11,13,-31,shade(c,-.08),2.2); p.line(-26,-15,-12,-22.5,shade(c,.1),1.6); p.line(13,-22.5,27,-16,shade(c,.1),1.6); // fenders
    p.line(-9,-27,-10,-31,0xa8a0a0,2); p.poly([[-16,-34],[-6,-33],[-5,-31.5],[-13,-30.5]],0x5a3428); // saddle
    p.line(13,-31,12,-36,0xc8c0b8,2); p.line(12,-36,6,-38,0xd8d0c8,2); p.rect(3,-39,4,3,0x6a3a2a); p.ell(9,-39,1.4,1.4,0xf0d070); // bars, bell
    p.rect(17,-28,4,4,0x4a4048); p.rect(20,-27,2,2,0xfff2c0); p.rect(-25,-24,2,3,0xe8402a);
    p.line(-19,-13,-1,-13,0x4a3c44); p.line(-19,-9,-1,-7,0x4a3c44); p.ring(-1,-10,3.4,0xc8b080,1);
    if(b.basket){ p.poly([[16,-37],[28,-37],[26,-29],[18,-29]],(x,y)=>(Math.round(x)+Math.round(y)*2)%4<2?0xc89858:0x8a5c30); p.line(15,-37,29,-37,0xe0b878); }
    if(b.pennant){ p.line(-21,-12,-25,-52,0xd8d0c0); const w=Math.sin(flap*6)*1.5; p.poly([[-25,-52],[-25,-45],[-37,-48+w]],b.pennant); }
    if(decor===1) for(const [x,y,k] of [[12,-38,0xf07a8a],[16,-35,0xf8d060],[-2,-20,0xf0f0e0],[4,-27,0xf07a8a],[9,-24,0xf8a040],[-18,-24,0xf8d060]] as const){ p.ell(x,y,1.6,1.6,k); p.set(x,y,0xfff8e0); }
    if(decor===2) for(let i=0;i<5;i++) p.line(5,-38,-3-i*1.5-flap*5,-35+i*2.4+Math.sin(flap*9+i)*1.4,i%2?0xf0e8d8:0xc8d8e8);
    if(decor===3){ p.line(-22,-22,-24,-50,0x8a6a4a); p.line(-24,-50,-18,-52,0x8a6a4a); p.ell(-17,-48,2.6,3.2,0xf8c860); p.set(-17,-48,0xfff4d0); }
  }
  // crank and near pedal
  const px=-1+Math.cos(ca)*5.4,py=-10+Math.sin(ca)*5.4; if(part!==2){ p.line(-1,-10,-1-Math.cos(ca)*5.4,-10-Math.sin(ca)*5.4,0x8a8088,1.4); } p.line(-1,-10,px,py,0xc8c0b8,1.8); p.rect(px-2,py,5,2,0x3a2e36);
}
export const RW=92,RH=84,RX=46,RY=78;
/** One frame of somebody riding. effort: 0 coasting, 1 pedalling, 2 hauling, 3 braking. */
export function rideFrame(s:Spec,b:BikeSpec,phase:number,effort:number,decor:number,speed:number){ const p=new Px(RW,RH).at(RX,RY); const ca=phase*Math.PI/6; const lean=[.12,.3,.68,-.12][effort],hipy=[-34,-34,-37,-33][effort],hx=[-11,-10,-6,-13][effort];
  const f=(a:number):[number,number]=>b.trike?[1+Math.cos(a)*3,-6+Math.sin(a)*3]:[-1+Math.cos(a)*5.4,-9+Math.sin(a)*5.4+(1)]; const bob=effort===2?Math.sin(ca*2)*1.2:effort===1?Math.sin(ca*2)*.4:0; const by=b.trike?6:0; const hd:[number,number]=b.trike?[7,-29]:[5,-38];
  person(p,s,{hip:[hx,hipy+bob+by],lean,head:effort===2?.5:0,hands:[hd,[hd[0]+1,hd[1]]],feet:[f(ca),f(ca+Math.PI)],flap:effort===3?.15:.25+speed*.6+Math.sin(ca)*.08,seed:3},()=>bike(p,b,ca*1.6,ca,decor,0,ca*.16)); return p.outline(0x1c1220).rim(0xffc98a,1,.42); }
export function parkFrame(b:BikeSpec,decor:number,wa=0,turn=0){ const p=new Px(RW,RH).at(RX,RY); bike(p,b,wa,.6,decor,0,turn); if(!wa) p.line(-6,-9,-10,0,0x8a8088,1.4); return p.outline(0x1c1220).rim(0xffc98a,1,.42); }
export const PW=64,PH=72,PX_=32,PY=68;
/** Named poses, each a small loop. */
export const LOOP:Record<string,number>={idle:4,walk:8,run:8,wave:4,dance:8,bow:6,work:4,lecture:6,shy:4,sit:4,hold:4,raise:4,cone:2,lamp:4,under:4,crouch:4,watch:4,crank:8,carry:8,eye:2,griddle:2,glove:2,banner:2,box:4,noodle:6,rest:4};
export function poseFrame(s:Spec,pose:string,k:number){ const p=new Px(PW,PH).at(PX_,PY); const n=LOOP[pose]||4,t=k/n*Math.PI*2; const S=Math.sin(t),C=Math.cos(t);
  let o:Pose={hip:[0,-23.4],lean:.03,head:0,hands:[[2,-20],[6,-20]],feet:[[-3,0],[4,0]],flap:.06+S*.03,seed:2}; let extra:(()=>void)|null=null;
  const b=Math.round(S*.6);
  switch(pose){
    case 'idle': case 'shy': o.hip=[0,-23.4+b*.4]; if(pose==='shy'){ o.head=.5; o.lean=.12; o.hands=[[4,-23],[6,-24]]; } break;
    case 'walk': case 'run': case 'carry': { const r=pose==='run'?1.35:1; o.hip=[0,-22-Math.abs(C)*1.4]; o.lean=pose==='run'?.3:.1; o.feet=[[S*9*r,-Math.max(0,C)*4*r],[-S*9*r,-Math.max(0,-C)*4*r]]; o.hands=pose==='carry'?[[12,-27],[13,-28]]:[[-S*8*r+2,-21-Math.abs(S)*2],[S*8*r+3,-21-Math.abs(S)*2]]; o.flap=.3*r+S*.06; break; }
    case 'wave': o.hands=[[8+C*3,-46],[5,-20]]; break;
    case 'dance': o.hip=[S*3,-20+Math.abs(C)*2]; o.lean=-S*.18; o.hands=[[-7+S*4,-38+C*6],[10+S*4,-40-C*6]]; o.feet=[[-5,S>0?-3:0],[5,S<0?-3:0]]; o.flap=.35+C*.2; break;
    case 'bow': { const q=Math.sin(k/n*Math.PI); o.lean=q*1.15; o.hip=[-q*4,-20]; o.hands=[[10+q*4,-18+q*8],[-9,-26]]; o.head=q*.8; break; }
    case 'work': o.lean=.42; o.hip=[-3,-20]; o.hands=[[12+C*2,-21+S*2],[13-C*2,-23-S*2]]; extra=()=>p.line(12+C*2,-21+S*2,18+C*3,-24+S*3,0xc8c0b8,2); break;
    case 'lecture': o.hands=[[11+C*2,-36+S*4],[8,-22]]; o.lean=-.05+S*.04; break;
    case 'sit': case 'noodle': case 'rest': o.hip=[-3,-14]; o.feet=[[8,0],[10,0]]; o.lean=-.08; o.hands=pose==='rest'?[[4,-15],[5,-15]]:[[7,-19-(S>.5?6:0)],[7,-19]]; extra=()=>{ if(pose!=='rest'){ p.poly([[4,-20],[12,-20],[10,-16],[6,-16]],0xe8dcc8); p.line(5,-21,11,-21,0xf0c860); if(S>.5) p.line(8,-21,6,-27,0xf0c860); } }; break;
    case 'hold': case 'crank': o.hands=pose==='hold'?[[6,-42+b],[8,-44+b]]:[[12+C*4,-26+S*4],[12-C*2,-26-S*4]]; o.lean=pose==='hold'?-.12:.15; break;
    case 'raise': o.hands=[[-4,-46+b],[9,-46+b]]; o.head=-.4; break;
    case 'lamp': case 'crouch': case 'under': if(pose!=='lamp'){ o.hip=[-4,-11]; o.feet=[[4,0],[-8,0]]; o.lean=pose==='under'?1.1:.6; o.hands=[[13,-4],[10,-2]]; } else o.hands=[[9,-24+b],[5,-20]]; extra=()=>{ const h=o.hands[0]; if(pose!=='lamp'){ p.ell(h[0]+2,h[1]-1,2,2,0x4a4048); p.rect(h[0]+3,h[1]-2,2,3,0xfff0b8);} }; break;
    case 'watch': o.head=-.5; o.lean=-.06; o.hands=[[4,-24],[6,-25]]; break;
    case 'eye': o.lean=.2; o.hands=[[11,-32],[13,-34]]; break;
    case 'griddle': case 'glove': case 'banner': o.hands=[[10,-32],[12,-34]]; break;
    case 'box': o.lean=.35; o.hip=[-4,-19]; o.hands=[[10,-14+b],[13,-14-b]]; break;
  }
  if(pose==='cone'){ for(let y=0;y<44;y++){ const w=3+y*.33; for(let x=-w;x<=w;x++) p.set(x,-46+y,ramp((y>12&&y<20)||(y>28&&y<36)?[0xa89888,0xe8dcc8,0xfff4e0]:[0x9a3414,0xe0601e,0xf88a3a],.45+x/w*.4,Math.round(x),y)); } p.rect(-19,-4,38,4,0xc04a18); p.ell(1,-29,4,3.6,s.skin); p.set(3,-30,0x1a1018); p.set(0,-30,0x1a1018); p.rect(-6,-1,5,2,s.boots); p.rect(3,-1,5,2,s.boots); return p.outline(0x1c1220).rim(0xffc98a,1,.42); }
  person(p,s,o); if(extra) (extra as any)(); if(s===CAST.dave&&(pose==='lamp'||pose==='crouch')) { }
  return p.outline(0x1c1220).rim(0xffc98a,1,.42); }
CAST.mags={skin:0xc08058,hair:0xb0483a,style:'curl',top:0x4a8a8a,kind:'vest',under:0xd8b050,legs:0x5a3a4a,boots:0x3a2a2a,hat:'bandana',hatc:0xc8503a};
CAST.cone={skin:0xd8a078,hair:0x2a1a1a,style:'bald',top:0xe0601e,kind:'cone',legs:0x3a3040,boots:0x3a2a2a};
export { mix };
