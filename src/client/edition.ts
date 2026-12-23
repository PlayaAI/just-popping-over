// Which version this page is. The build writes it on the <html> tag; everything the guest version adds to the screen starts here.
import type { State } from '../shared/types.js';
import { World } from '../shared/world.js';
import { GuestWorld, PEOPLE, ZONES } from '../shared/guest.js';
export const GUEST=typeof document!=='undefined'&&document.documentElement.dataset.edition==='guest';
export const EDITION=GUEST?'guest' as const:'first' as const;
export const makeWorld=(...a:ConstructorParameters<typeof World>)=>new (GUEST?GuestWorld:World)(...a);
export const OWNERS:Record<string,string>={cone:'cone',chair:'noodle',shrimpshadow:'gil',parade:'gil',pinwheel:'sol',sash:'mags',bunting:'mags'};
/** What the tape at the top says, where the guest version differs. Null means: same as the first version. */
export function guestGoal(s:State):[string,string]|null{ const f=s.f,w=s.wagon;
  if(f.hush==='temple') return ['','']; if(f.hush){ const z=ZONES.find(z=>z.id===f.hush)!; return [z.name,z.sub]; }
  if(f.edge) return ['She stopped at the lanterns','V shuts her eye. Then carry on.'];
  if(s.phase==='wake') return ['Return Dave’s headlamp. 9:00.','Done! …Dave?'];
  if(s.phase==='hitch') return !f.sign.length?['Somebody has to answer for her','Read the tag on the wagon.']:!f.live?['Test the off switch','X turns her off. X again wakes her.']:['Help Octavia get to Last Spoke','One bike on each side of the wagon. ▲ near arms, ■ far arms.'];
  if(s.phase==='haul'){ if(!f.on) return ['She’s switched off','X wakes her.']; const z=ZONES.find(z=>z.st===w.st&&w.x<z.x0&&z.x0-w.x<620); if(z&&f.eye) return ['Lanterns ahead: no records past them','Shut her eye with V before she gets there.']; return null; }
  if(s.phase==='setup'){ const t=[]; if(!f.on) return ['She’s switched off','X wakes her, if you want her lamp.']; if(!f.cloth) t.push('unfold her arms'); if(!f.focus) t.push('aim her lamp at the cloth'); if(!t.length) t.push('start the show from beside the wagon'); const left=new Set((f.seen as string[]).map(k=>({...OWNERS,miso:'miso',archwren:'wren'} as Record<string,string>)[k]).filter(k=>k&&!(f.asked||[]).includes(k))).size; return ['Set up the show',t.join(', then ').replace(/^./,c=>c.toUpperCase())+'.'+(left?` ${left} ${left===1?'person hasn’t':'people haven’t'} been asked yet. Unasked means not shown.`:'')]; }
  if(s.phase==='strike'&&!f.mindOff) return [f.mind?'Say goodnight to her':'Decide what she keeps','There are three tins under her dome. The packing waits for that.'];
  return null; }
/** The chip beside the arm levers: what her eye is doing, in words and shape as well as colour. */
export function eyeChip(s:State,key:(k:string)=>string):{k:string;m:string;b:string;t:string}|null{ const f=s.f; if(!f.live||!['hitch','haul','setup','show'].includes(s.phase)||f.hush==='temple') return null;
  if(!f.on) return {k:'#8a8090',m:'○',b:'Switched off',t:key('power')+' wakes her'}; if(f.hand) return {k:'var(--saff)',m:'!',b:'She has a hand up',t:key('ask')+' to hear it, or don’t'}; if(f.eye) return {k:'#ff5a4a',m:'●',b:'Eye open',t:'she sees, and keeps'};
  return {k:'var(--mint)',m:'–',b:'Eye shut',t:s.phase==='haul'||s.phase==='hitch'?'nothing is kept':'lamp only'}; }
export const consent=(s:State,k:string)=>{ const p=OWNERS[k]; return p&&s.f.yes?.includes(p)?', with a yes from '+PEOPLE[p].what:''; };
