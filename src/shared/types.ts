export type Phase = 'errand'|'wake'|'hitch'|'haul'|'setup'|'show'|'party'|'strike'|'sweep'|'boss'|'leave'|'postcard';
export type Mode = 'walk'|'ride'|'tow'|'eye'|'hold'|'crank'|'sit';
export interface Held { l?:boolean; r?:boolean; u?:boolean; d?:boolean; brake?:boolean; fold?:boolean; pfold?:boolean }
export interface Dialog { id:string; who:string; text:string; opts:string[] }
export interface Look { fit:number; decor:number }
export interface Rider {
  i:number; name:string; present:boolean; online:boolean; bot:boolean; look:Look;
  st:number; x:number; y:number; vx:number; vy:number; face:number; mode:Mode; bike:number;
  side:number; lead:number; eff:number; fold:boolean; brake:boolean;
  lx:number; ly:number;            // lamp direction
  dlg:Dialog|null; carry:string; crank:number; lamp:{x:number;y:number;lx:number;ly:number}|null;
  bell:number; work:{id:string;t:number;need:number}|null; gest:string; gestT:number; pin:string;
}
export interface Bike { id:number; name:string; owner:number; st:number; x:number; y:number; vx:number; face:number; locked:boolean; rider:number; hitched:boolean }
export interface Wagon {
  st:number; x:number; y:number; v:number; h:number; brake:boolean; curl:[number,number]; aim:number;
  wake:number; look:number; chair:number; sash:number; pin:number; snag:{bank:number;thing:string;t:number}|null; parts:number; bow:number; jam:boolean;
}
export interface Npc { id:string; st:number; x:number; y:number; tx:number; ty:number; sp:number; face:number; pose:string; vis:boolean }
export interface Bubble { text:string; until:number; st:number }
export interface Ev { k:string; who:number; side:number; st:number; x:number; t:number }
export interface Moop { id:string; name:string; kind:'moop'|'hardware'|'lost'; st:number; x:number; y:number; got:number; early:boolean; seen:boolean; ping:boolean; echo?:string; live:boolean }
export interface State {
  t:number; phase:Phase; pt:number; tod:number; mode:'solo'|'coop'; riders:Rider[]; bikes:Bike[]; wagon:Wagon;
  npcs:Record<string,Npc>; say:Record<string,Bubble>; f:Record<string,any>; items:Moop[]; ev:Ev[]; trail:string[];
  wx:{warn:number;gust:number;white:number}; second:number; show:{t0:number;acts:Ev[]}|null; cover:number[];
  toast:{id:number;text:string;to:number}[]; echo:{k:string;x:number;y:number;t0:number}|null; cine:{st:number;x:number;until:number}|null;
  seq:{x:number;y:number;got:number;hint:number}; card:{line:string;route:string;facts:string[]}|null;
}
export interface GiftSeed { item:string; origin:'player'|'camp' }
