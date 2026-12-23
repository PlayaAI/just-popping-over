// The guest version: the same night, played by the rules in the Burner AI Constitution working draft.
// Octavia has a mind of sorts. Somebody answers for her by name, anyone can stop her, she never speaks first,
// she sees only while her eye is open, and her show can only use what people agreed to.
// It runs on the same world as the first version. Everything that differs is in this file.
import { World, type Act, type Hit } from './world.js';
import { S, P } from './data.js';
import type { Ev, GiftSeed, Look } from './types.js';

export interface Zone { id:string; st:number; x0:number; x1:number; name:string; sub:string; ask:string }
/** Places that keep no records. Her eye has to be shut before the lanterns. */
export const ZONES:Zone[]=[
  {id:'camp',st:S.NINE,x0:8330,x1:8800,name:'Camp Off the Record',sub:'Nothing here gets written down.',ask:'Hi! Gorgeous octopus. Could she shut her eye?'},
  {id:'pillow',st:S.SHORT,x0:1840,x1:2560,name:'The Pillow Street',sub:'People are asleep, or close to it.',ask:'Shh. Eyes shut, please. Hers.'},
  {id:'temple',st:S.SCENIC,x0:3500,x1:4010,name:'',sub:'',ask:'(shuts their own eyes, to show her)'},
];
export const zoneAt=(st:number,x:number)=>ZONES.find(z=>z.st===st&&x>z.x0&&x<z.x1)||null;
/** Her eye sits this far ahead of the middle of the wagon. */
export const EYE=42;

interface Who { npc:string; show:string; card:string; yes:boolean; onCard:boolean; what:string; asks:string; fact:string }
/** What each person says when somebody finally asks. A no comes without a reason, because nobody owes one. */
export const PEOPLE:Record<string,Who>={
  cone:{npc:'cone',yes:true,onCard:false,what:'the cone',asks:'She saw you hold the crossing. She’d like to put it in the show.',show:'In lights? Yes. A cone should be visible.',card:'No. The show is tonight. A card is for ever.',fact:''},
  noodle:{npc:'noodle',yes:true,onCard:true,what:'the noodle person',asks:'She saw herself pick you up. She’d like to put it in the show.',show:'Ha! Yes. I’d like to see it from the outside.',card:'Go on, then. The chair’s the good-looking one.',fact:'One chair, one passenger. Both said yes.'},
  gil:{npc:'gil',yes:true,onCard:true,what:'the shrimp’s driver',asks:'She saw your shrimp. She’d like to put the two of you in the show.',show:'The shrimp says yes. I go where she goes.',card:'Yes. Make her look tall.',fact:'A shrimp, by permission of the shrimp.'},
  miso:{npc:'miso',yes:false,onCard:false,what:'the miso stranger',asks:'She saw you hand out soup in the whiteout. She’d like to put it in the show.',show:'No, thank you. More soup?',card:'',fact:''},
  sol:{npc:'sol',yes:true,onCard:true,what:'the Wind Department',asks:'She took one of your pinwheels. She’d like to put it in the show.',show:'Yes, if you say who made it. The Wind Department made it.',card:'Same answer. Same credit.',fact:'Pinwheel by the Wind Department, who said yes twice.'},
  mags:{npc:'mags',yes:true,onCard:false,what:'the bunting’s maker',asks:'She wore your bunting. She’d like to put it in the show.',show:'I sewed that at four in the morning. Yes, show it.',card:'Not on a card, no.',fact:''},
  wren:{npc:'wren',yes:false,onCard:false,what:'Wren',asks:'She saw you hold up the arch. She’d like to put it in the show.',show:'I’d rather just have been there. Is that all right?',card:'',fact:''},
};
/** Whose moment is it? Anything not listed is the riders’ own, or hers. */
const OWNER:Record<string,string>={cone:'cone',chair:'noodle',shrimpshadow:'gil',parade:'gil',miso:'miso',pinwheel:'sol',sash:'mags',bunting:'mags',archwren:'wren'};
const OURS=['bow','trade','wind','snag'];
const OCTO='Octavia (a machine)';

export class GuestWorld extends World {
  constructor(mode:'solo'|'coop',names:[string,string],looks:[Look,Look],gift:GiftSeed|null=null){
    super(mode,names,looks,gift&&gift.item==='bell'?{...gift,item:'headlight'}:gift);
    // Nobody arranges chance meetings in this version, so the bikes stay where you leave them.
    Object.assign(this.s.f,{guest:1,on:0,eye:0,live:0,sign:[],seen:[],yes:[],card:[],no:[],hand:'',told:[],hush:'',wander:{bike:-1,stage:3,st:-1,x0:0,x1:0}});
    this.s.npcs.mags={id:'mags',st:S.SPOKE,x:0,y:0,tx:0,ty:0,sp:40,face:1,pose:'idle',vis:false};
  }
  private get humans(){ return this.s.riders.filter(r=>r.present&&r.online&&!r.bot); }
  private stewards(){ return (this.s.f.sign as number[]).map(i=>this.names[i]); }
  private names:Record<number,string>={};

  // ---------- what E would do
  hits(i:number):Hit[]{
    const s=this.s,r=s.riders[i],w=s.wagon,f=s.f,ph=s.phase; let o=super.hits(i);
    if(r.mode!=='walk'&&r.mode!=='ride') return o;
    const add=(st:number,id:string,label:string,x:number,y:number,rad=46)=>{ if(st===r.st) o.push({id,label,x,y,rad}); };
    if(ph==='hitch'&&!f.live){ o=o.filter(h=>!h.id.startsWith('hitch')); if(!f.sign.includes(i)) add(w.st,'sign','Read the tag on her wagon',w.x+HX,w.y+22,60); }
    if(!f.on||!f.eye) o=o.filter(h=>h.id!=='shadow');
    if(ph==='setup'){
      if(!f.on) o=o.filter(h=>!['eye','cloth','begin'].includes(h.id));
      for(const h of o) if(h.id==='eye') h.label='Aim her lamp';
      const left=this.toAsk(); left.forEach(k=>{ const n=s.npcs[k]; if(k==='noodle'&&w.chair>=0) add(3,'ask:noodle','Ask the noodle person something',w.x-84,w.y+34,36); else if(n.vis) add(3,'ask:'+k,'Ask '+PEOPLE[k].what+' something',n.x,n.y,34); });
      if(left.includes('noodle')) o=o.filter(h=>h.id!=='chairdown');
      if(!f.tuck) add(3,'tuck','Say hello to Tuck',s.npcs.tuck.x,s.npcs.tuck.y,34);
    }
    if(ph==='strike'&&!f.mindOff) add(3,'mind',f.mind?'Say goodnight to her':'Open the tins under her dome',w.x-4,w.y+36,24);
    return o;
  }
  /** People whose moment she saw, and nobody has asked yet. */
  private toAsk(){ const f=this.s.f,o:string[]=[]; for(const k of f.seen as string[]){ const p=OWNER[k]; if(p&&!f.asked?.includes(p)&&!o.includes(p)) o.push(p); } return o; }

  // ---------- hands
  act(i:number,m:Act){
    const f=this.s.f; if(m.a==='eye') return this.eye(i); if(m.a==='power') return this.power(i); if(m.a==='ask') return this.ask(i);
    if(m.a==='park'&&!f.on&&f.wake){ if(this.s.riders[i].mode==='tow') this.toast('She’s switched off. X wakes her.',i); return; }
    super.act(i,m);
  }
  private power(i:number){
    const s=this.s,f=s.f,w=s.wagon; if(!f.wake||f.mindOff||w.parts<4) return; const who=s.riders[i];
    if(!f.sign.length){ this.toast('The switch only works for somebody who answers for her. Read the tag first.',i); return; }
    f.on=f.on?0:1; f.eye=0; f.hand=''; f.swT=s.t;
    if(!f.on){ w.brake=true; this.toast(who.name+' switched her off.');
      if(!f.live) this.at(.8,()=>this.say('dave','Good. It works. Now you know it works. X again to wake her.',3.6));
      if(s.phase==='show'&&s.show){ s.show.acts=s.show.acts.map(()=>hands(s.t)); this.toast('The riders turn their bike lamps on the cloth. Show’s still on.'); } }
    else if(!f.live){ f.live=1; this.lines([['dave','And she’s back. She was fine about it. She’s always fine about it.'],['dave','V opens her eye. Red light means she can see, and what she sees, she keeps.'],['dave','Eye shut, she’s still strong. She just doesn’t know who’s there.']],.4); this.toast('She’s yours to answer for. Clip one bike to each side: ▲ near, ■ far.'); }
    else this.toast('She’s awake. Her eye is shut until you open it.');
  }
  private eye(i:number){
    const s=this.s,f=s.f,w=s.wagon; if(!f.live||!f.on){ if(f.wake&&w.parts>=4) this.toast(f.live?'She’s switched off. X wakes her.':'Not yet. Somebody has to answer for her first.',i); return; }
    if(s.phase!=='haul'&&s.phase!=='hitch'){ this.toast('She shut her eye for the night. She’s here to show, not to look.',i); return; }
    if(!f.eye&&zoneAt(w.st,w.x+EYE)){ if(f.hush!=='temple') this.toast('Not in here. She keeps it shut.',i); return; }
    f.eye=f.eye?0:1; if(!f.eye) f.hand=''; if(f.edge){ f.edge=''; }
  }
  private ask(i:number){
    const s=this.s,f=s.f,r=s.riders[i],w=s.wagon; if(r.dlg||!f.live) return; if(!f.on) return this.toast('She’s switched off.',i);
    if(r.st!==w.st||Math.abs(r.x-w.x)>420) return this.toast('She’s too far away to hear you.',i);
    if(f.hush==='temple') return;
    const a=this.advice(); f.hand=''; if(a&&!f.told.includes(a[0])){ f.told=[...f.told,a[0]]; r.dlg={id:a[2]?'octo:'+a[0]:'octo:',who:OCTO,text:a[1],opts:a[2]?[a[2],'Thanks']:['Thanks']}; return; }
    r.dlg={id:'octo?',who:OCTO,text:'Yes?',opts:['What are you, exactly?','What have you kept tonight?','Nothing. Just checking.']};
  }
  /** Something useful she could say if asked. She lays out the choice; the riders make it. */
  private advice():[string,string,string?]|null{
    const s=this.s,f=s.f,w=s.wagon,x=w.x; if(s.phase!=='haul'||!f.on||f.hush) return null;
    if(w.st===3&&w.jam) return ['jam','That clunk is mine: third gear. Dave can talk somebody through it. It goes better with hands than with me.'];
    if(!f.eye) return null;
    if(w.st===0&&!f.cone&&x>P.cone-720) return ['cone','There’s somebody in the road dressed as a cone. I’d rather a person went and talked to them.'];
    const z=ZONES.find(z=>z.st===w.st&&x<z.x0&&z.x0-x<620); if(z) return ['z'+z.id,z.id==='temple'?'There’s a place ahead that isn’t for me. Please shut my eye before the lanterns.':'The people ahead keep no records. My eye should be shut before the lanterns. V does it.'];
    if(w.st===0&&x>8000) return ['fork','Short way: a low arch, and a lot of knees. Scenic way: wind, and a whiteout that comes when it likes. Either way there’s a stretch I shouldn’t see.','Which one’s better?'];
    if(w.st===1) return x<1700?['chairs','People are sitting close: near side, then far side, then near again. Fold me on whichever side has the knees.']:!f.archUp&&x>2600?['arch','Low arch. I can fold and squeeze under. Or the people next to it could lift it, if you ask. They look like they’d enjoy that.']:null;
    if(w.st===2&&x<2200) return ['wind','The pennants move before I feel anything. Put my arms out on the side the wind comes from and I’ll hold us.'];
    if(w.st===3&&!f.shrimp&&x>420) return ['shrimp','There’s a shrimp parked in the way. I could throw a big shadow at it. Or somebody could say hello to the driver.'];
    if(w.st===3&&x>1090) return ['stage','You can park by the cloth, or round the corner. The late bench can’t see the first one. That’s all I know. It’s your show.'];
    return null;
  }

  use(i:number,id:string){
    const s=this.s,r=s.riders[i],w=s.wagon,f=s.f; const dlg=(d:string,who:string,text:string,opts:string[])=>{ r.dlg={id:d,who,text,opts}; r.vx*=.3; };
    if(id==='lamp'){ if(f.lamp!=='held') return; f.lamp='dave'; f.lampBy=i; this.go('wake'); this.visit('dave'); if(r.mode==='ride') this.off(r); s.cine={st:0,x:P.dave+150,until:s.t+19}; this.toast(r.name+' returned the headlamp. Mission accomplished, technically.',1-i); const n=s.npcs.dave;
      this.say('dave','My lamp! Ten minutes, you said.',2.6); this.at(2.8,()=>{ n.pose='lamp'; this.walkTo('dave',P.octo-34,40,70); }); this.at(4.4,()=>{ n.pose='under'; this.say('dave','While you’re here, could you help me move an octopus?',3.8); });
      this.at(8.2,()=>{ f.wake=1; f.on=1; }); this.at(12.2,()=>{ n.pose='lamp'; this.say('dave','She got a mind this year. Nobody agrees what kind.',3.2); });
      this.at(15.6,()=>{ f.flop=s.t; this.say('dave','So she’s a guest. And a guest needs somebody to answer for her.',3.4); });
      this.at(19,()=>{ this.go('hitch'); this.walkTo('dave',P.octo+40,14); this.say('dave','There’s a tag on the wagon. Read it before you sign it.',4.5); }); return; }
    if(id==='sign') return dlg('sign','The tag on Octavia’s wagon','“This machine answers to ________. They can be found. They can stop her. Whatever she does, the complaints come to them, tonight and after.”',['Sign it','Ask Dave why it has to be a person','Put the pen down']);
    if(id.startsWith('ask:')){ const p=PEOPLE[id.slice(4)]; return dlg('ask:'+id.slice(4),NAME(id.slice(4)),p.asks+' It’s fine to say no.',['Ask: may she show it tonight?','Leave them be']); }
    if(id==='tuck') return dlg('tuck','Tuck','I don’t do the machine thing. Not cross about it. Is there still cake?',['“There’s cake, and I saved you a good seat.”','“You’d love her if you gave her a chance.”']);
    if(id==='mind'){ if(f.mind) return dlg('last',OCTO,'That’s me, then.',['Ask if she wants anything on the record','Goodnight, Octavia']); const c=(f.card as string[]).length; return dlg('mind','Three tins under her dome','TONIGHT’S TALK wipes itself at dawn. ALBUM holds '+(c?c+(c===1?' moment':' moments')+' that somebody said could go on a card':'nothing, because nobody said it could')+'. COMPLAINTS: '+(f.gripe?'one, from Tuck':'none')+'. That one goes to you, not to her.',c?['Keep the album. Let the rest go','Let it all go']:['Let it all go']); }
    if(id==='begin'&&!f.on) return; if(id==='shadow'&&(!f.on||!f.eye)) return; if(id==='hitch0'||id==='hitch1'){ if(!f.live) return; }
    if(id==='stage'){ super.use(i,id); if(s.phase==='setup') this.gather(); return; }
    super.use(i,id);
    if(id==='item:earring'&&f.stopAt!==undefined&&s.phase==='haul') this.say('helper','Oh, you found it! Thank you. And thank her for stopping.',3.8);
  }
  /** Everyone she saw tonight, close enough to be asked. */
  private gather(){ const s=this.s,f=s.f,w=s.wagon; if(f.eye) this.toast('She shuts her eye and lights her lamp. Showing isn’t recording.'); f.eye=0; f.hand=''; f.asked=f.asked||[]; this.toAsk().filter(k=>!(k==='noodle'&&w.chair>=0)).forEach((k,n)=>{ this.put(k,3,w.x-230-n*62,46+(n%2)*26,k==='cone'?'cone':'idle',1); }); this.put('tuck',3,w.x-190,86,'idle',1); if(this.toAsk().length) this.at(4.6,()=>this.toast('She can only show what people agree to. The ones she saw are waiting by the wagon.')); else this.at(4.6,()=>this.toast('She kept nobody’s moments tonight. The show can be all hands.')); }

  choose(i:number,id:string,c:number){
    const s=this.s,r=s.riders[i],f=s.f; const dlg=(d:string,who:string,text:string,opts:string[])=>{ r.dlg={id:d,who,text,opts}; };
    if(id==='sign'){ if(c===1){ this.say('dave','Because you can’t have a word with an octopus. Well. You can. But then what?',4.4); return; } if(c===2||f.sign.includes(i)) return; f.sign=[...f.sign,i]; this.names[i]=r.name; f.steward=this.stewards().join(' and ');
      if(f.sign.length===1){ this.lines([['dave',r.name+'. Good. Now try the off switch, before she goes anywhere. X.']],.3); this.toast('Test the off switch: X.'); if(this.other(i).bot) this.at(3,()=>this.toast('Cricket can’t sign. Cricket is an NPC.')); else this.toast(r.name+' signed the tag. There’s room for a second name.',1-i); } else this.toast('Two names on the tag now: '+f.steward+'.'); return; }
    if(id.startsWith('ask:')){ if(c!==0) return; const k=id.slice(4),p=PEOPLE[k]; if(f.asked.includes(k)) return; f.asked=[...f.asked,k];
      if(!p.yes){ f.no=[...f.no,k]; f.seen=f.seen.filter((e:string)=>OWNER[e]!==k); dlg('ok',NAME(k),p.show,['“Of course.”']); this.toast('Gone. She doesn’t have it any more.'); return; }
      f.yes=[...f.yes,k]; dlg('ask2:'+k,NAME(k),p.show,['Ask: may it go on the postcard too?','“Thank you.” Leave it there']); if(!f.turn&&f.yes.length===2){ f.turn=k; f.turnBy=i; } return; }
    if(id.startsWith('ask2:')){ if(c!==0) return; const k=id.slice(5),p=PEOPLE[k]; if(p.onCard) f.card=[...f.card,k]; dlg('ok',NAME(k),p.card,[p.onCard?'“Thank you.”':'“Understood.”']); return; }
    if(id==='tuck'){ f.tuck=1; if(c===1){ f.gripe=1; this.say('tuck','That’s what the last one said. Put me down as a complaint.',3.6); } else this.say('tuck','Then I’ve no notes. Enjoy your octopus.',3.2); this.at(3.8,()=>this.walkTo('tuck',1500,90,40)); return; }
    if(id==='turn'){ const k=f.turn; if(c===1) dlg('ok',NAME(k),'I just would rather not.',['“Then it’s gone.”']); return; }
    if(id==='octo:fork'&&c===0) return dlg('ok',OCTO,'You asked, so: scenic, if you’re patient. But I haven’t seen tonight’s weather, and I’ve never had knees.',['Thanks']);
    if(id==='octo?'){ if(c===0) dlg('ok',OCTO,'A machine that somebody wired into an octopus. Past that, people disagree, and it isn’t mine to settle. I’m not sure either.',['Fair enough']); if(c===1){ const k=(f.seen as string[]).length; dlg('ok',OCTO,k?'With my eye open: '+k+(k===1?' thing':' things')+' I’d have to ask somebody about. With it shut: nothing. I can’t tell you what I missed.':'Nothing. I can’t tell you what I missed, either. That’s how it’s meant to work.',['Good']); } return; }
    if(id==='mind'){ const keep=(f.card as string[]).length&&c===0; f.mind=keep?'album':'gone'; if(!keep) f.card=[]; f.seen=[]; f.yes=[]; this.toast(keep?'The album stays. The rest is gone, with no copy.':'Gone. No copy, no backup.'); return; }
    if(id==='last'){ if(c===0) return dlg('bye',OCTO,f.no.length?'For the record: somebody told me no tonight, and the show was better for it. I don’t get a vote on that. I noticed it, that’s all.':'For the record: I saw less tonight than I could have. You’d have to tell me if it was a good night.',['Goodnight, Octavia']); return this.goodnight(); }
    if(id==='bye') return this.goodnight();
    if(id==='ok'||id.startsWith('octo')) return;
    super.choose(i,id,c);
  }
  private goodnight(){ const f=this.s.f; if(f.mindOff) return; f.mindOff=1; f.on=0; f.eye=0; this.say('dave','She’s off. That’s her night. The packing’s ours.',3.6); }
  protected packReady(){ return !!this.s.f.mindOff; }

  // ---------- she stops when told
  protected tow(dt:number){
    const s=this.s,f=s.f,w=s.wagon; const held=!f.on||(f.stopAt!==undefined&&s.t-f.stopAt<3)||!!f.edge; if(held&&s.phase==='haul'){ w.brake=true; this.calm=0; }
    super.tow(dt); if(held&&s.phase==='haul') w.brake=true;
  }
  ev(k:string,who=-1,side=-1){ const s=this.s,f=s.f; if(s.phase==='haul'&&f.hush) return; /* what happens in there isn't written down, by her or by the game */ super.ev(k,who,side); if(s.phase==='haul'&&f.on&&f.eye&&(OWNER[k]||OURS.includes(k))&&!f.seen.includes(k)) f.seen=[...f.seen,k]; }

  step(dt:number){
    super.step(dt); const s=this.s,f=s.f,w=s.wagon,ph=s.phase;
    if(f.wake&&!f.on) w.wake=Math.max(0,w.wake-dt*2.2);
    if(ph==='haul'){
      const z=zoneAt(w.st,w.x+EYE); f.hush=z&&!f.eye?z.id:'';
      for(const q of ZONES) if(q.st===w.st&&w.x>q.x0-760&&w.x<q.x0&&!this.touched.has('z'+q.id)){ this.touched.add('z'+q.id); this.put('witness',q.st,q.x0+26,6,'idle',-1); }
      if(z&&f.eye){ const back=w.x+EYE>(z.x0+z.x1)/2; w.x=back?z.x1-EYE:z.x0-EYE; w.v=0; w.brake=true; if(f.edge!==z.id){ f.edge=z.id; this.say('witness',z.ask,4.5); if(z.id!=='temple') this.toast('She stopped by herself. Shut her eye (V) and carry on.'); } } else f.edge='';
      // anyone can stop her, and she doesn't ask who they are
      if(w.st===3&&w.x>720&&w.x<1000&&w.v>10&&f.stopAt===undefined){ f.stopAt=s.t; w.v=0; w.brake=true; this.put('helper',3,w.x+250,74,'wave',-1); const it=s.items.find(m=>m.id==='earring')!; if(it.got<0) Object.assign(it,{st:3,x:w.x+212,y:80,live:true,seen:true}); this.lines([['helper','Stop! Sorry. Stop.'],['helper','My earring’s just there, by your wheel.']]); this.at(1.2,()=>this.toast('She stopped before anyone touched the brake. She’ll do that for anybody.')); }
      const a=this.advice(); f.hand=a&&!f.told.includes(a[0])?a[0]:'';
    } else { f.hush=''; f.hand=''; f.edge=''; }
    // somebody thinks better of it, and that's the end of it
    if(ph==='setup'&&f.turn&&!f.turned2){ this.mull+=dt; const r=s.riders[f.turnBy]; if(this.mull>9&&r.mode==='walk'&&!r.dlg&&!r.work&&!r.carry){ const k=f.turn; f.turned2=1; f.yes=f.yes.filter((q:string)=>q!==k); f.card=f.card.filter((q:string)=>q!==k); f.no=[...f.no,k]; f.seen=f.seen.filter((e:string)=>OWNER[e]!==k); r.dlg={id:'turn',who:NAME(k),text:'I’ve changed my mind. Can you leave me out of it?',opts:['“Done. It’s already gone.”','“Can I ask why?”']}; } }
    if(ph==='show') for(const r of s.riders) if(r.bot&&s.t-r.gestT>3.2){ r.gest=['wave','dance','bow'][Math.floor(s.t/3)%3]; r.gestT=s.t; }
  }
  private mull=0;
  protected begin(){ super.begin(); const s=this.s; if(s.phase!=='show') return; this.put('tuck',3,1500,90,'rest'); /* asked about once, and only once */ for(const k of s.f.no as string[]) if(s.npcs[k].vis&&s.npcs[k].st===3) s.npcs[k].pose=k==='cone'?'cone':'watch'; }
  /** Only what people agreed to, plus the riders' own moments. The last act always belongs to the riders' hands. */
  acts():Ev[]{ const s=this.s,f=s.f; const may=(e:Ev)=>f.seen.includes(e.k)&&(OWNER[e.k]?f.yes.includes(OWNER[e.k]):true); const used=new Set<string>(),o:Ev[]=[]; for(const own of [false,true]) for(const e of s.ev){ const who=OWNER[e.k]||e.k; if(o.length<2&&may(e)&&!OWNER[e.k]===own&&!used.has(who)){ used.add(who); o.push(e); } } o.sort((a,b)=>a.t-b.t); return [...o,...(o.length?[hands(s.t)]:[hands(s.t),hands(s.t+1)])]; }

  protected finish(){ super.finish(); const s=this.s,f=s.f,c=f.card as string[],no=(f.no as string[]).length; const facts=c.map(k=>PEOPLE[k].fact);
    if(!c.length) facts.push('She kept nothing. You’ll have to tell it yourselves.'); if(no) facts.push(no===1?'One person said no. That’s all it says here.':no+' people said no. That’s all it says here.');
    facts.push('The gaps in the route are on purpose.',(f.steward||'Somebody')+' still answers for her.',s.items.filter(m=>m.got>=0).length+' finds and one sequin. Ground: empty.');
    s.card={line:c.includes('noodle')?'Two bicycles. Eight arms. One chair, used with permission.':c.length?'We asked first. Some of them said yes.':'You had to be there. That was the idea.',route:f.route||'short',facts}; }
}
const HX=78;
const hands=(t:number):Ev=>({k:'hands',who:-1,side:-1,st:3,x:0,t:Math.round(t)});
const NAME=(k:string)=>({cone:'Municipal cone',noodle:'Noodle person',gil:'Shrimp driver',miso:'Miso stranger',sol:'Sol, Wind Department',mags:'Mags, who sews bunting',wren:'Wren'} as Record<string,string>)[k]||k;
