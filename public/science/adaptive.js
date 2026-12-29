// Local routing only. The shared grading, BKT, FSRS and Elo helpers stay unchanged.
import {C,itemRef} from '../content.js';
import {variants} from './variants.js';
import {pickItems} from '../models.js';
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
const rated=i=>i.form?{...i,difficulty:i.challenge}:i;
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
    (prev.independent.length>=2&&prev.transfer&&prev.lastId!==item.id&&now-prev.lastAt>=DAY));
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
const urgency={support:0,new:1,building:2,apply:3,secure:4};
function scoreKinds(level,after){
  if(after==='solo')return ['apply','quiz','check','guide'];
  if(after==='help'||after==='miss')return ['guide','check','quiz','apply'];
  return level==='support'?['check','guide','quiz','apply']:
    ['secure','apply','building'].includes(level)?['apply','quiz','check','guide']:['quiz','check','guide','apply'];
}
export function selectMix(p,lessons,rec,n,now){
  const recent=new Set(p.recent.flat());
  const pool=[...lessons].flatMap(questionsFor);
  if(rec&&!pool.some(i=>i.concept===rec.concept))rec=null;
  const ranked=pickItems(pool.map(rated),{mastery:p.mastery,theta:p.theta,recent,n:pool.length});
  const counts=new Map(),ids=[];
  // Favour an unseen form of the target and interleave other concepts.
  while(ids.length<Math.min(n,ranked.length)){
    let best=Infinity,pick;
    for(const i of ranked){
      if(ids.includes(i.id)||(!ids.length&&rec&&i.concept!==rec.concept))continue;
      const k=i.concept,level=levelFor(p,k,now),seen=counts.get(k)||0;
      const score=(recent.has(i.id)?32:0)+(p.skills?.[k]?.lastId===i.id?16:0)+seen*18+
        (k===rec?.concept?0:i.sec===rec?.lesson?7:10)+urgency[level]+scoreKinds(level).indexOf(i.kind);
      if(score<best){best=score;pick=i;}
    }
    ids.push(pick.id);counts.set(pick.concept,(counts.get(pick.concept)||0)+1);
  }
  return ids;
}
function choose(p,pool,used,k,level,after,review=false){
  const skill=p.skills?.[k];
  const forms=review?['guide','check','quiz','apply']:scoreKinds(level,after);
  const recent=p.recent.flat();
  let result,lowest=Infinity;
  const eligible=pool.filter(row=>row.concept===k&&!used.has(row.id));
  // Use the existing calibrated predictor to break ties between equivalent tasks.
  const ranked=!skill||skill.attempts<2?eligible:pickItems(eligible.map(rated),{mastery:p.mastery,theta:p.theta,n:eligible.length});
  for(const row of ranked){
    const score=(!review&&row.kind==='guide'&&after==='miss'?20:0)+(recent.includes(row.id)?6:0)+(row.id===skill?.lastId?9:0)+forms.indexOf(row.kind)+(p.memory[row.id] ? .25 : 0);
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
      available.includes(previous)&&(step==='solo'||step==='help')&&
      !used.has(previous+(step==='solo'?'.apply':'.guide'));
    const options=uncovered.length?uncovered:available;
    const cost=k=>seen.get(k)*4+urgency[levels[k]]+(previous===k?12:0);
    const k=pair?previous:options.slice().sort((a,b)=>cost(a)-cost(b))[0];
    const after=pair?step:seen.get(k)&&r.missed.some(id=>itemFor(id).concept===k)?'miss':null;
    const next=choose(p,pool,used,k,levels[k],after);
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
    const probe=choose(p,pool,used,k,levels[k],null,true);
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
  if(r.index>=r.size)return r.adaptive?'Quick review':'Previous mistake';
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
  const first=choose(p,pool,used,k.id,level,null);
  used.add(first.id);
  const second=choose(p,pool,used,k.id,level,level==='support'?'help':'solo');
  if(second)used.add(second.id);
  return [...used];
}

export function correctionId(p,id,queue,now){
  const item=itemFor(id);
  const pool=questionsFor(item.sec);
  return choose(p,pool,new Set(queue),item.concept,levelFor(p,item.concept,now),null,true)?.id??id;
}
