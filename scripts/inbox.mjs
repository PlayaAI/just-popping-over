#!/usr/bin/env node
// Maintainer-only. Reads the private inbox on this machine; nothing here is reachable over the network.
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
const file=(process.env.DATA_DIR||'data')+'/inbox.json'; const [cmd,a,b]=process.argv.slice(2);
const all=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[]; const ST=['new','reading','approved','declined','published'];
const save=()=>{ const t=file+'.cli.tmp'; writeFileSync(t,JSON.stringify(all,null,2),{mode:0o600}); renameSync(t,file); };
const q=v=>{ let s=String(v??''); if(/^[=+\-@\t\r]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; };
if(cmd==='list'){ for(const c of all.filter(c=>!a||c.status===a)) console.log(c.id,c.at.slice(0,10),c.status.padEnd(9),c.kind.padEnd(5),Object.values(c.fields).find(Boolean)?.slice(0,70)); console.log(all.length+' cards'); }
else if(cmd==='show'){ console.log(all.find(c=>c.id===a)||'No such card.'); }
else if(cmd==='review'){ const c=all.find(c=>c.id===a); if(!c||!ST.includes(b)){ console.error('usage: npm run inbox -- review <id> '+ST.join('|')); process.exit(1); } if(b==='published'&&!['approved','published'].includes(c.status)){ console.error('Approve it first. Publishing puts it on the public board.'); process.exit(1); } c.status=b; save(); console.log(c.id,'->',b); }
else if(cmd==='export'&&(a==='json'||a==='csv')){ if(a==='json') console.log(JSON.stringify(all.map(({hash,dedupe,...c})=>c),null,2)); else { const k=['trying','showed','next','job','riders','sideways','ending','solo']; console.log(['id','at','status','kind','name','public_credit','tags',...k].join(',')); for(const c of all) console.log([c.id,c.at,c.status,c.kind,c.name,c.credit,c.tags.join('; '),...k.map(x=>c.fields[x])].map(q).join(',')); } }
else console.log(`Private suggestion inbox
  npm run inbox -- list [status]
  npm run inbox -- show <id>
  npm run inbox -- review <id> ${ST.join('|')}
  npm run --silent inbox -- export json|csv > cards.csv`);
