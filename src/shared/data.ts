// World layout. Every street is a side-on strip: x runs along it, y is depth (0 = far kerb, 100 = near kerb).
export const S = { NINE:0, SHORT:1, SCENIC:2, SPOKE:3, PLAYA:4 } as const;
export const LEN = [9600, 3400, 4200, 3000, 2600];
export const STREET = ['9:00 Street','The Short Way','The Scenic Way','Last Spoke Row','Open Playa'];
export const P = {
  start:340, kit:250, rack0:180, mechs:800, cut0:1120, hold:1900, wind:3900, stand:5250, cut1:6250, dave:7080, octo:7330,
  hill:7790, cone:8120, fork:9000,
  // Last Spoke Row
  jam:300, shrimp:930, kit3:1330, rack3:1450, park0:1540, park1:1735, corner0:1800, corner1:1930, wall:2095, bench:2190, truck:2430, booth:2640,
  foot0:1500, foot1:2350,
  // routes
  arch:2800, shelter:2650,
};
export const REPAIR = [{st:0,x:P.stand},{st:3,x:2330},{st:0,x:120}];
export const RACKS = [{st:0,x:P.rack0},{st:0,x:1780},{st:0,x:3760},{st:0,x:6960},{st:3,x:P.rack3}];
export const BUNTING = [1250, 1720];
export const CHAIRS:{x0:number;x1:number;bank:number}[] = [{x0:420,x1:760,bank:0},{x0:870,x1:1130,bank:1},{x0:1270,x1:1690,bank:0}];
export const SCULPT:{x0:number;x1:number;bank:number}[] = [{x0:600,x1:2150,bank:0},{x0:3100,x1:3750,bank:1}];
/** Ground height above the flat, in px. The hill is a tiny rise with enormous self-regard. */
export function elev(st:number,x:number){
  const b=(c:number,w:number,h:number)=>{const d=Math.abs(x-c)/w;return d>=1?0:h*(.5+.5*Math.cos(d*Math.PI));};
  if(st===0) return b(P.hill,170,20)+b(3000,120,5)+b(5700,110,6);
  if(st===2) return b(1500,160,10)+b(3500,160,9);
  if(st===4) return b(700,140,7)+b(1700,160,9);
  return 0;
}
/** Centre line of the passable lane in the pillow chicane on the short way. */
export function lane(st:number,x:number):[number,number]{
  if(st!==1||x<1840||x>2560) return [50,40];
  const s=(a:number,b:number,u:number)=>a+(b-a)*(.5-.5*Math.cos(Math.max(0,Math.min(1,u))*Math.PI));
  const c = x<2060?s(50,30,(x-1840)/220): x<2380?s(30,70,(x-2060)/320): s(70,50,(x-2380)/180);
  return [c,19];
}
export const FITS = [
  {name:'Saffron cape', note:'For dramatic coasting'},
  {name:'Mint shag coat', note:'Sheds. Keep an eye on it'},
  {name:'Cardboard moon', note:'Waxing, structurally'},
  {name:'Kilt and top hat', note:'Formal below the knee'},
];
export const DECOR = ['Bare and honest','Paper flowers','Foil streamers','Lantern pole'];
export const GIFTS:Record<string,{name:string;use:string}> = {
  headlight:{name:'spare headlight',use:'It lit a repair.'}, bungee:{name:'short bungee',use:'It held something up.'}, bell:{name:'bicycle bell',use:'It got a rider back to the right bike.'},
};
export const PROPS:Record<string,{name:string;owner:string}> = {
  griddle:{name:'polished griddle',owner:'cook'}, banner:{name:'JUST MARRIED banner',owner:'june'}, glove:{name:'silver parade glove',owner:'prof'},
};
/** Twelve authored finds. Four are out on the streets from the start; whatever nobody bags blows into the footprint by dawn. */
export const MOOP:[string,string,'moop'|'hardware'|'lost',number,number,number,number,number,string?][] = [
  // id, name, kind, street, x, y, footprint x, footprint y, echo
  ['ziptie','a cable-tie end','moop',0,2060,82,1640,30],
  ['washer','a brass washer','hardware',0,7230,86,1720,62,'octavia'],
  ['feather','a mint shag tuft','moop',0,5080,28,2250,24],
  ['ticket','a lecture handout, page 46','moop',4,1300,70,1870,82,'route'],
  ['splinter','a splinter','moop',3,1590,22,1590,22],
  ['noodle','one noodle','moop',3,-1,0,1780,28,'chair'],
  ['earring','a lost earring','lost',3,-1,0,2010,46],
  ['bulb','a tungsten bulb','hardware',3,-1,0,1930,18],
  ['thread','a thread of bunting','moop',3,-1,0,2110,78],
  ['staple','a staple','moop',3,2210,66,2210,66],
  ['key','a tiny bike-lock key','lost',3,-1,0,1555,84],
  ['cork','half a cork','moop',3,-1,0,2300,50],
];
export const NAMES:Record<string,string> = { dave:'Dave', robe:'Person in a bathrobe', prof:'The lecturer', wren:'Wren', sol:'Sol, Wind Department', cone:'Municipal cone', bo:'Bo', tuck:'Tuck', ines:'Ines', gil:'Shrimp driver', kit:'Kit, volunteer', cook:'Pancake cook', june:'June', teo:'Teo', noodle:'Noodle person', miso:'Miso stranger', witness:'Witness', helper:'A local', octavia:'Octavia' };
