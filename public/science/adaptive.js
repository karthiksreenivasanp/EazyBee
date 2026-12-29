// Local routing only. The shared grading, BKT, FSRS and Elo helpers stay unchanged.
import {C,itemRef} from '../content.js';
import {variants} from './variants.js';
import {BKT,predict} from '../models.js';
const DAY=86400000, MAIN=6, EXTRA=2;
let catalogue;
let calibration=new Map();
// Supabase may adjust the ranking of known variants. Never inject remote HTML,
// change a saved answer key or treat a server value as a student's grade.
export function setCalibration(rows){
  calibration=new Map(rows.filter(x=>Number.isFinite(x.difficulty)&&Math.abs(x.difficulty)<=3)
    .map(x=>[x.id,x.difficulty]));
  catalogue=null;
}
function bank(){
  if(catalogue?.bundle===C.bundle)return catalogue;
  const local=new Map(),sections=new Map();
  for(const ch of C.chapters)for(const s of ch.sections){
    const base=s.quiz.map((_,i)=>C.items.get(s.id+'.q'+i));
    for(const k of s.concepts){
      base.push(C.items.get(k.id+'.qc'));
      for(const row of variants(k,s,ch)){row.challenge=calibration.get(row.id)??row.challenge;local.set(row.id,row);base.push(row);}
    }
    sections.set(s.id,base);
  }
  return catalogue={bundle:C.bundle,local,sections};
}
export const questionsFor=sec=>bank().sections.get(sec)||[];
export const itemFor=id=>C.items.get(id)||bank().local.get(id);
export const promptFor=id=>bank().local.get(id)?.q||itemRef(id);
export const lessonPlan=sec=>({main:MAIN,extra:EXTRA,ideas:C.lessons.get(sec).concepts.length});

// Bounded, per-concept evidence. No names, free text, raw answers or timing profiles.
// A hint or error breaks the independent run. Repeating one answer never proves transfer.
export function observe(p,item,correct,hint,now){
  const k=item.concept;
  const prev=p.skills[k]||{attempts:0,misses:0,assisted:0,independent:[]};
  const independent=correct&&!hint;
  const step=independent?'solo':correct?'help':'miss';
  // A cue can help in the moment. Check independent recall after the short FSRS interval.
  const revisitAt=independent?(prev.revisitAt>now?prev.revisitAt:0):now+600000;
  const ids=independent?[...new Set([...prev.independent,item.id])].slice(-6):[];
  const transfer=independent&&(prev.transfer||item.kind==='apply'||['case','ar'].includes(item.qtype));
  const verified=independent&&(prev.verified||
    (prev.independent.length>=2&&prev.transfer&&!prev.independent.includes(item.id)&&now-prev.lastAt>=DAY));
  p.skills[k]={attempts:prev.attempts+1,misses:prev.misses+Number(!correct),assisted:prev.assisted+Number(!!hint),
    independent:ids,revisitAt,lastAt:now,lastId:item.id,step,transfer:!!transfer,verified:!!verified};
}
export function levelFor(p,k,now=Date.now()){
  const skill=p.skills?.[k];
  if(!skill)return p.mastery[k]==null?'new':p.mastery[k]<.5?'support':'building';
  if(skill.step!=='solo'||skill.revisitAt)return 'support';
  if(skill.verified&&now-skill.lastAt<=30*DAY&&p.mastery[k]>=.8)return 'secure';
  if(skill.independent.length>=2&&p.mastery[k]>=.6)return 'apply';
  return 'building';
}
// A first encounter is a diagnostic. Once there is evidence, use the same
// predictor as school practice, with difficulty read from the variant bank.
// The internal band sets the kind of help to offer, never a mark or unlock.
const urgency={support:0,new:1,building:2,apply:3,secure:4};
function bands(level,after,review){
  if(review||after==='help'||after==='miss')return ['guide','check','quiz','apply'];
  if(level==='support')return ['check','guide','quiz','apply'];
  if(level==='new')return ['quiz','check','guide','apply'];
  return ['apply','quiz','check','guide'];
}
function challenge(row){return row.challenge??row.difficulty??0;}
export function chance(p,row){
  return predict(p.mastery[row.concept]??BKT.prior,row.qtype,p.theta,challenge(row));
}
function context(p,k,now,after=null,review=false){
  const level=levelFor(p,k,now),skill=p.skills[k];
  const forms=bands(level,after,review);
  // A child returning to a shaky area needs a higher chance of success.
  // A later independent application gives a reason to stretch.
  const target=review||level==='support'||after==='help'||after==='miss' ? .85 :
    level==='secure' ? .69 : level==='apply' ? .73 : .75;
  return {level,skill,forms,target,after,review};
}
function cost(p,row,ctx,recent){
  const {skill,forms,level,target,review,after}=ctx;
  const memory=p.memory[row.id];
  const repetition=(recent.has(row.id)?10:0)+(skill?.lastId===row.id?16:0)
    +(memory?Math.min(2,.45*(memory.reps||1)):0);
  const form=2*forms.indexOf(row.kind);
  // Preserve the original introductory order for new learners. Use a familiar
  // transfer prompt for the first unaided success, then vary it on replay.
  if(level==='new'&&!review)return repetition+form;
  if(!review&&after==='solo'&&skill?.attempts===1&&level==='building')
    return repetition+form+(row.form==='apply'?0:.5);
  const picture=review&&row.qtype==='pic' ? -.7 : 0;
  const harder=row.form==='reason'&&!['apply','secure'].includes(level)?1.5:0;
  const recovery=after==='miss'&&!review&&row.form==='guide'?4:0;
  const variety=skill?.lastId&&itemFor(skill.lastId)?.form===row.form&&row.form ? .25 : 0;
  return repetition+form+picture+harder+recovery+variety+Math.abs(chance(p,row)-target)*4;
}

export function selectMix(p,lessons,rec,n,now){
  const recent=new Set(p.recent.flat());
  const pool=[...lessons].flatMap(questionsFor);
  if(rec&&!pool.some(i=>i.concept===rec.concept))rec=null;
  const contexts=new Map(),counts=new Map(),ids=new Set();
  // Evaluate each candidate once, then interleave the best matches.
  const scored=pool.map(row=>{
    const k=row.concept;
    if(!contexts.has(k))contexts.set(k,context(p,k,now));
    const ctx=contexts.get(k);
    return {row,score:cost(p,row,ctx,recent)+urgency[ctx.level]+
      (k===rec?.concept?0:row.sec===rec?.lesson?7:10)};
  });
  while(ids.size<Math.min(n,scored.length)){
    let best=Infinity,pick;
    for(const {row,score} of scored){
      if(ids.has(row.id)||(!ids.size&&rec&&row.concept!==rec.concept))continue;
      const total=score+18*(counts.get(row.concept)||0);
      if(total<best){best=total;pick=row;}
    }
    if(!pick)break;
    ids.add(pick.id);counts.set(pick.concept,(counts.get(pick.concept)||0)+1);
  }
  return [...ids];
}

function choose(p,pool,used,k,now,after=null,review=false){
  const ctx=context(p,k,now,after,review),recent=new Set(p.recent.flat());
  let result,lowest=Infinity;
  for(const row of pool){
    if(row.concept!==k||used.has(row.id))continue;
    const score=cost(p,row,ctx,recent);
    if(score<lowest){result=row;lowest=score;}
  }
  return result;
}
export function reroute(p,r,now){
  const pool=questionsFor(r.id),ks=C.lessons.get(r.id).concepts.map(k=>k.id);
  const prefix=r.queue.slice(0,r.index),used=new Set(prefix);
  const capacity=new Map(ks.map(k=>[k,pool.filter(x=>x.concept===k).length-1]));
  const seen=new Map(ks.map(k=>[k,0]));
  for(const id of prefix){
    const k=itemFor(id).concept;
    seen.set(k,seen.get(k)+1);
  }
  const levels=Object.fromEntries(ks.map(k=>[k,levelFor(p,k,now)]));
  const last=prefix.length?itemFor(prefix.at(-1)).concept:null;
  let previous=last;
  // Plan only the unanswered suffix. Reserve one unused form per concept for correction.
  while(prefix.length<r.size){
    const remaining=r.size-prefix.length;
    const uncovered=ks.filter(k=>seen.get(k)===0);
    const available=ks.filter(k=>seen.get(k)<capacity.get(k));
    const step=previous&&prefix.length===r.index?p.skills[previous]?.step:null;
    const pair=previous&&seen.get(previous)===1&&remaining>uncovered.length&&
      available.includes(previous)&&(step==='solo'||step==='help');
    const options=uncovered.length?uncovered:available;
    const cost=k=>seen.get(k)*4+urgency[levels[k]]+(previous===k?12:0);
    const k=pair?previous:options.slice().sort((a,b)=>cost(a)-cost(b))[0];
    const after=pair?step:seen.get(k)&&r.missed.some(id=>itemFor(id).concept===k)?'miss':null;
    const next=choose(p,pool,used,k,now,after);
    if(!next)throw Error('Question coverage failed in '+r.id);
    prefix.push(next.id);used.add(next.id);seen.set(k,seen.get(k)+1);previous=k;
  }
  r.queue=prefix;
  if(r.index!==r.size)return;
  // A separate short review never changes the original score or repeats the exact item.
  const misses=r.missed.map(id=>itemFor(id).concept);
  const weight=k=>misses.filter(id=>id===k).length*5-urgency[levels[k]];
  const targets=[...new Set(misses)].sort((a,b)=>weight(b)-weight(a)).slice(0,EXTRA);
  for(const k of targets){
    const probe=choose(p,pool,used,k,now,null,true);
    if(probe){r.queue.push(probe.id);used.add(probe.id);}
  }
}
export function phase(r){
  const position=r.feedback?r.index-1:r.index;
  const review=position>=r.size;
  return {review,index:position-(review?r.size:0),total:review?r.queue.length-r.size:r.size};
}
export function lessonReason(r){
  const row=itemFor(r.queue[r.index]);
  if(r.index>=r.size)return r.adaptive||r.mode?'Quick review':'Previous mistake';
  if(row.form==='recall')return 'Complete the idea';
  if(row.form==='evidence')return 'What do you notice?';
  if(row.form==='reason')return 'Think it through';
  if(row.form==='scene')return 'Try a new example';
  if(row.kind==='apply')return 'Apply what you know';
  if(row.kind==='guide')return 'Look for the clue';
  return '';
}
export function followUp(p,concept,now=Date.now()){
  const k=C.concepts.get(concept);
  if(!k)return [];
  const pool=questionsFor(k.lesson),used=new Set();
  const level=levelFor(p,k.id,now);
  const first=choose(p,pool,used,k.id,now,null);
  used.add(first.id);
  const second=choose(p,pool,used,k.id,now,level==='support'?'help':'solo');
  if(second)used.add(second.id);
  return [...used];
}

// Keep the concepts, length and checked prefix of a practice plan. Due cards
// and explicit mistake reviews must still reschedule the original item IDs.
// Only a first answer can change the lesson. Corrections never recurse.
export function adaptPractice(p,run,now){
  const last=itemFor(run.queue[run.index-1]);
  if(run.index===run.size){
    const misses=new Map();
    for(const id of run.missed){
      const k=itemFor(id).concept;
      misses.set(k,(misses.get(k)||0)+1);
    }
    const weight=k=>5*misses.get(k)-urgency[levelFor(p,k,now)];
    const used=new Set(run.queue);
    for(const k of [...misses.keys()].sort((a,b)=>weight(b)-weight(a))){
      const section=C.concepts.get(k)?.lesson;
      const next=choose(p,questionsFor(section),used,k,now,null,true);
      if(next){run.queue.push(next.id);used.add(next.id);}
      if(run.queue.length>=run.size+EXTRA)break;
    }
    return;
  }
  if(run.mode==='scheduled'||run.mode==='mistakes')return;
  const k=last.concept,after=p.skills[k].step;
  const i=run.queue.findIndex((id,n)=>n>=run.index&&n<run.size&&itemFor(id).concept===k);
  // When topics differ, change the next task without overwriting any evidence
  // about that next topic. Only consider prerequisites already in this plan.
  if(i<0){
    const pre=C.concepts.get(k)?.pre||[];
    const bridge=after==='solo'?-1:run.queue.findIndex((id,n)=>{
      const key=itemFor(id).concept;
      return n>=run.index&&pre.includes(key)&&(p.mastery[key]??BKT.prior)<.5;
    });
    if(bridge>run.index)run.queue.splice(run.index,0,...run.queue.splice(bridge,1));
    const planned=itemFor(run.queue[run.index]);
    const used=new Set(run.queue);
    used.delete(planned.id);
    const next=choose(p,questionsFor(planned.sec),used,planned.concept,now,
      after==='solo'?null:'help');
    if(next)run.queue[run.index]=next.id;
    return;
  }
  const used=new Set(run.queue);
  used.delete(run.queue[i]);
  const next=choose(p,questionsFor(last.sec),used,k,now,after);
  if(!next)return;
  run.queue[i]=next.id;
  // Let a missed idea rest for one intervening task where possible.
  // Bring a scaffold or a first transfer test forward while the idea is fresh.
  const earlier=run.index>1&&itemFor(run.queue[run.index-2]).concept===k;
  if(i>run.index&&after!=='miss'&&!earlier){
    run.queue.splice(run.index,0,...run.queue.splice(i,1));
  }else if(i===run.index&&(after==='miss'||earlier)){
    const gap=run.queue.findIndex((id,n)=>n>i&&itemFor(id).concept!==k);
    if(gap>i)run.queue.splice(i,0,...run.queue.splice(gap,1));
  }
}
