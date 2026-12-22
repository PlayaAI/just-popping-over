// Plain JSON files, written atomically. Enough for a private group; swap for a database before opening the gates.
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import { join } from 'node:path';
export interface Card { id:string; at:string; kind:'story'|'pitch'; fields:Record<string,string>; tags:string[]; name:string; credit:boolean; status:'new'|'reading'|'approved'|'declined'|'published'; hash:string; dedupe:string }
export const LIMITS:Record<string,number>={trying:600,showed:600,next:600,job:300,riders:600,sideways:600,ending:600,solo:300};
export const TAGS=['Inclusion','Gifting','Self-reliance','Self-expression','Communal effort','Civic responsibility','Leave no trace','Participation','Immediacy'];
export class Store {
  constructor(public dir:string){ mkdirSync(dir,{recursive:true}); }
  read<T>(f:string,d:T):T{ const p=join(this.dir,f); if(!existsSync(p)) return d; try{ return JSON.parse(readFileSync(p,'utf8')); }catch{ throw new Error(f+' is not valid JSON. Refusing to overwrite it.'); } }
  write(f:string,v:unknown){ const p=join(this.dir,f),t=p+'.'+process.pid+'.tmp'; writeFileSync(t,JSON.stringify(v,null,2),{mode:0o600}); renameSync(t,p); }
  /** Validates and saves one card. Resubmitting the same draft returns the first receipt. */
  addCard(b:any):{ok:true;id:string;again:boolean}|{ok:false;error:string}{
    if(b?.consent!==true) return {ok:false,error:'Tick the box that says we may read it.'}; const kind=b.kind==='pitch'?'pitch':b.kind==='story'?'story':null; if(!kind) return {ok:false,error:'Unknown card type.'};
    const keys=kind==='story'?['trying','showed','next']:['job','riders','sideways','ending','solo']; const fields:Record<string,string>={}; for(const k of keys){ const v=typeof b.fields?.[k]==='string'?b.fields[k].replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'').trim():''; if(v.length>LIMITS[k]) return {ok:false,error:'One of the answers is too long.'}; fields[k]=v; }
    if(Object.values(fields).join('').length<12) return {ok:false,error:'Tell us a little more first.'}; const tags=(Array.isArray(b.tags)?b.tags:[]).filter((t:any)=>TAGS.includes(t)).slice(0,9); const name=String(b.name??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,40);
    const hash=createHash('sha256').update(kind+JSON.stringify(fields)).digest('hex').slice(0,24),dedupe=String(b.draftId??'').slice(0,64); const all=this.read<Card[]>('inbox.json',[]); const old=all.find(c=>c.hash===hash||(dedupe&&c.dedupe===dedupe)); if(old) return {ok:true,id:old.id,again:true};
    if(all.length>=5000) return {ok:false,error:'The pigeonhole box is full. Your draft is still on this device.'}; const id='SPOKE-'+randomUUID().slice(0,8).toUpperCase(); all.push({id,at:new Date().toISOString(),kind,fields,tags,name,credit:b.credit===true&&!!name,status:'new',hash,dedupe}); this.write('inbox.json',all); return {ok:true,id,again:false}; }
  board(){ const pub=this.read<Card[]>('inbox.json',[]).filter(c=>c.status==='published'); const st=this.read<Record<string,string[]>>('stamps.json',{}); return pub.map(c=>({id:c.id,kind:c.kind,fields:c.fields,tags:c.tags,credit:c.credit?c.name:'',stamps:(st[c.id]||[]).length})); }
  stamp(id:string,device:string){ if(!this.read<Card[]>('inbox.json',[]).some(c=>c.id===id&&c.status==='published')) return -1; const st=this.read<Record<string,string[]>>('stamps.json',{}); const h=createHash('sha256').update(id+device).digest('hex').slice(0,16); const l=st[id]=st[id]||[]; if(!l.includes(h)){ l.push(h); this.write('stamps.json',st); } return l.length; }
  addGift(item:string){ const g=this.read<{id:string;item:string;used:boolean}[]>('gifts.json',[]); const id=randomUUID(); g.push({id,item,used:false}); this.write('gifts.json',g); return id; }
  claimGift(){ const g=this.read<{id:string;item:string;used:boolean}[]>('gifts.json',[]); const x=g.find(x=>!x.used); if(!x) return null; x.used=true; this.write('gifts.json',g); return x.item; }
}
