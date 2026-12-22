// A tiny pixel canvas. No anti-aliasing, no surprises. Everything in the game is painted with this.
export type Ink = number | ((x:number,y:number)=>number); // 0xRRGGBB, or -1 for "leave it"
const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
export const bayer=(x:number,y:number)=>(B[(x&3)+((y&3)<<2)]+.5)/16;
/** Pick from a ramp (dark to light) with ordered dithering between neighbours. */
export function ramp(r:number[],t:number,x:number,y:number,soft=.8){ const v=Math.max(0,Math.min(.9999,t))*(r.length-1); const i=Math.floor(v),f=v-i; return r[Math.min(r.length-1,i+((f-.5)/soft+.5>bayer(x,y)?1:0))]; }
export function rng(seed:number){ let s=seed>>>0||1; return ()=>{ s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }
export const mix=(a:number,b:number,t:number)=>{ const f=(s:number)=>Math.round(((a>>s)&255)+(((b>>s)&255)-((a>>s)&255))*t)<<s; return f(16)|f(8)|f(0); };
export const shade=(c:number,k:number)=>k<0?mix(c,0x120a1c,-k):mix(c,0xffe9c4,k);
export class Px {
  d:Uint8ClampedArray; ox=0; oy=0;
  constructor(public w:number,public h:number){ this.d=new Uint8ClampedArray(w*h*4); }
  at(x:number,y:number){ this.ox=x; this.oy=y; return this; }
  raw(x:number,y:number,c:number,a=255){ if(x<0||y<0||x>=this.w||y>=this.h||c<0) return; const i=(y*this.w+x)*4; this.d[i]=c>>16; this.d[i+1]=c>>8&255; this.d[i+2]=c&255; this.d[i+3]=a; }
  a(x:number,y:number){ return x<0||y<0||x>=this.w||y>=this.h?0:this.d[(y*this.w+x)*4+3]; }
  get(x:number,y:number){ const i=(y*this.w+x)*4; return this.d[i]<<16|this.d[i+1]<<8|this.d[i+2]; }
  set(x:number,y:number,c:Ink,a=255){ x=Math.round(x+this.ox); y=Math.round(y+this.oy); this.raw(x,y,typeof c==='number'?c:c(x-this.ox,y-this.oy),a); return this; }
  rect(x:number,y:number,w:number,h:number,c:Ink){ x=Math.round(x);y=Math.round(y); for(let j=0;j<h;j++) for(let i=0;i<w;i++) this.set(x+i,y+j,c); return this; }
  line(x0:number,y0:number,x1:number,y1:number,c:Ink,th=1){ const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0)))); const o=(th-1)/2;
    for(let i=0;i<=n;i++){ const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n; if(th<=1) this.set(x,y,c); else if(th<=2){ this.set(x,y,c); Math.abs(x1-x0)>Math.abs(y1-y0)?this.set(x,y+1,c):this.set(x+1,y,c); } else this.ell(x,y,o,o,c); } return this; }
  ell(cx:number,cy:number,rx:number,ry:number,c:Ink){ for(let y=Math.floor(-ry-1);y<=ry+1;y++) for(let x=Math.floor(-rx-1);x<=rx+1;x++) if((x*x)/((rx+.35)**2)+(y*y)/((ry+.35)**2)<=1) this.set(cx+x,cy+y,c); return this; }
  ring(cx:number,cy:number,r:number,c:Ink,th=1){ for(let y=-Math.ceil(r)-1;y<=r+1;y++) for(let x=-Math.ceil(r)-1;x<=r+1;x++){ const d=Math.hypot(x,y); if(d<=r+.4&&d>r-th+.4) this.set(cx+x,cy+y,c); } return this; }
  poly(p:number[][],c:Ink){ let y0=1e9,y1=-1e9; for(const q of p){ y0=Math.min(y0,q[1]); y1=Math.max(y1,q[1]); }
    for(let y=Math.floor(y0);y<=Math.ceil(y1);y++){ const xs:number[]=[]; const Y=y+.01; for(let i=0;i<p.length;i++){ const a=p[i],b=p[(i+1)%p.length]; if((a[1]<=Y)!==(b[1]<=Y)) xs.push(a[0]+(Y-a[1])/(b[1]-a[1])*(b[0]-a[0])); } xs.sort((m,n)=>m-n); for(let i=0;i+1<xs.length;i+=2) for(let x=Math.round(xs[i]);x<=Math.round(xs[i+1]);x++) this.set(x,y,c); } return this; }
  /** Dark one-pixel keyline around whatever is painted so far. */
  outline(c:number){ const m:number[]=[]; for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++) if(!this.a(x,y)&&(this.a(x-1,y)||this.a(x+1,y)||this.a(x,y-1)||this.a(x,y+1))) m.push(x,y); for(let i=0;i<m.length;i+=2) this.raw(m[i],m[i+1],c); return this; }
  /** Light catching the edges that face up and to one side. */
  rim(c:number,dir=1,k=.5){ const m:number[]=[]; for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++) if(this.a(x,y)&&(!this.a(x,y-1)||!this.a(x+dir,y))&&this.a(x-dir,y)) m.push(x,y); for(let i=0;i<m.length;i+=2) this.raw(m[i],m[i+1],mix(this.get(m[i],m[i+1]),c,k)); return this; }
  tint(f:(c:number,x:number,y:number)=>number){ for(let y=0;y<this.h;y++) for(let x=0;x<this.w;x++) if(this.a(x,y)) this.raw(x,y,f(this.get(x,y),x,y),this.a(x,y)); return this; }
  blit(o:Px,x:number,y:number,flip=false){ for(let j=0;j<o.h;j++) for(let i=0;i<o.w;i++) if(o.a(i,j)) this.raw(Math.round(x+(flip?o.w-1-i:i)),Math.round(y+j),o.get(i,j),o.a(i,j)); return this; }
  text(s:string,x:number,y:number,c:number,sc=1){ for(const ch of s.toUpperCase()){ const g=FONT[ch]; if(!g){ x+=3*sc; continue; } const w=g[0].length; for(let j=0;j<5;j++) for(let i=0;i<w;i++) if(g[j][i]==='#') this.rect(x+i*sc,y+j*sc,sc,sc,c); x+=(w+1)*sc; } return this; }
  static tw(s:string,sc=1){ let w=0; for(const ch of s.toUpperCase()) w+=((FONT[ch]?.[0].length??2)+1)*sc; return w-sc; }
}
const F=`A.#.,#.#,###,#.#,#.#|B##.,#.#,##.,#.#,##.|C.##,#..,#..,#..,.##|D##.,#.#,#.#,#.#,##.|E###,#..,##.,#..,###|F###,#..,##.,#..,#..|G.##,#..,#.#,#.#,.##|H#.#,#.#,###,#.#,#.#|I#,#,#,#,#|J..#,..#,..#,#.#,.#.|K#.#,#.#,##.,#.#,#.#|L#..,#..,#..,#..,###|M#...#,##.##,#.#.#,#...#,#...#|N#..#,##.#,#.##,#..#,#..#|O.#.,#.#,#.#,#.#,.#.|P##.,#.#,##.,#..,#..|Q.#.,#.#,#.#,##.,.##|R##.,#.#,##.,#.#,#.#|S.##,#..,.#.,..#,##.|T###,.#.,.#.,.#.,.#.|U#.#,#.#,#.#,#.#,###|V#.#,#.#,#.#,#.#,.#.|W#...#,#...#,#.#.#,##.##,#...#|X#.#,#.#,.#.,#.#,#.#|Y#.#,#.#,.#.,.#.,.#.|Z###,..#,.#.,#..,###|0###,#.#,#.#,#.#,###|1.#,##,.#,.#,.#|2##.,..#,.#.,#..,###|3##.,..#,.#.,..#,##.|4#.#,#.#,###,..#,..#|5###,#..,##.,..#,##.|6.##,#..,###,#.#,###|7###,..#,.#.,.#.,.#.|8###,#.#,###,#.#,###|9###,#.#,###,..#,##.|:.,#,.,#,.|..,.,.,.,#|!#,#,#,.,#|?##.,..#,.#.,...,.#.|'#,#,.,.,.|-...,...,##.,...,...|>#..,.#.,..#,.#.,#..|<..#,.#.,#..,.#.,..#|&.#.,#.#,.#.,#.#,.##|,.,.,.,#,#`;
const FONT:Record<string,string[]>={}; for(const g of F.split('|')) if(g) { const rows=g.slice(1).split(','); FONT[g[0]]=rows; }
FONT[',']=['..','..','..','.#','#.'];
