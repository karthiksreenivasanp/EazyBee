// Private practice progress. School grades, XP and unlocks remain server-authoritative.
import { C, conceptList } from '../content.js';
import { BKT, PASS, bktUpdate, guessOf, eloUpdate, fsrs, recommend, RECENT_ROUNDS } from '../models.js';

import {adaptPractice,itemFor,promptFor,levelFor,observe,reroute,selectMix,lessonPlan} from './adaptive.js';
export const fresh = () => ({chapter:1, teacher:'hexa', goal:1, practiceSize:4, xp:0, best:{}, days:{}, mastery:{}, memory:{}, skills:{},
  theta:0, count:0, recent:[], errors:[], labs:{}, sound:true, reduced:false, large:false});
export function today(time=Date.now()) {
  const d=new Date(time);
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
}
export function streak(p,time=Date.now()) {
  const d=new Date(time);
  if (!p.days[today(d)]) d.setDate(d.getDate()-1);
  let n=0;
  while(p.days[today(d)]) { n++; d.setDate(d.getDate()-1); }
  return n;
}
export function journey(p,ch) {
  let open=true;
  const path=ch.sections.map((s,i)=>{
    const done=p.best[s.id]>=PASS;
    const node={id:s.id,title:s.title,kind:'lesson',idx:i,total:lessonPlan(s.id).main,locked:!open,done,ids:s.quiz.map((_,j)=>s.id+'.q'+j)};
    open=open&&done;
    return node;
  });
  path.push({id:ch.id+'.lab',kind:'lab',title:'Field lab',locked:false,done:!!p.labs[ch.id],ids:[]});
  // Some legacy ordering items admit more than one valid sequence. Use the
  // unambiguous choice, assertion and two-part case items in guest challenges.
  path.push({id:ch.id,kind:'boss',title:'Chapter challenge',locked:!open,done:p.best[ch.id]>=PASS,
    ids:ch.boss.flatMap((q,i)=>q.t==='order'?[]:[ch.id+'.b'+i])});
  return path;
}
export const due=(p,time=Date.now())=>Object.keys(p.memory)
  .filter(id=>itemFor(id)&&Date.parse(p.memory[id].due)<=time)
  .sort((a,b)=>Date.parse(p.memory[a].due)-Date.parse(p.memory[b].due));
export function sectionTasks(s){
  return {ideas:s.concepts.length,questions:s.quiz.map((_,i)=>s.id+'.q'+i),
    cards:s.cards.map((_,i)=>s.id+'.k'+i),checks:s.concepts.map(k=>k.id+'.qc')};
}
export function nextPractice(p,time=Date.now()){
  const n=p.practiceSize||4;
  const ready=due(p,time).filter(id=>itemFor(id).kind!=='card');
  if(ready.length){
    const k=C.concepts.get(itemFor(ready[0]).concept);
    return {kind:'due',ids:ready.slice(0,n),title:'Time to revisit',why:'Start with “'+k.name+'”. It’s time to check what you remember.'};
  }
  const lessons=new Set();
  for(const ch of C.chapters) for(const stop of journey(p,ch))
    if(stop.kind==='lesson' && !stop.locked && (ch.no===p.chapter || Object.hasOwn(p.best,stop.id))) lessons.add(stop.id);
  const concepts=conceptList();
  const rec=recommend({mastery:p.mastery,open:{lessons},concepts})[0];
  const trouble=concepts.filter(k=>lessons.has(k.lesson)&&levelFor(p,k.id,time)==='support')
    .sort((a,b)=>(p.skills[b.id]?.lastAt||0)-(p.skills[a.id]?.lastAt||0))[0];
  const weak=trouble&&{concept:trouble.id,lesson:trouble.lesson};
  const target=rec||weak;
  const ids=selectMix(p,lessons,target,n,time);
  const first=C.concepts.get(itemFor(ids[0])?.concept);
  const reason=rec?.concept===first?.id&&rec.why.includes('first')?'Review “'+first.name+'” first. It helps with the next idea.':
    first&&levelFor(p,first.id,time)==='support'?'Try a new question on “'+first.name+'” after a hint or a missed answer.':
    first&&levelFor(p,first.id,time)!=='new'?'Apply “'+first.name+'” to another example.':'A mix from your open lessons. Recent questions go to the back.';
  return {kind:'mix',ids,title:target?'Focus practice':'Quick practice',why:reason};
}
export function beginLesson(p,sec,time=Date.now()){
  const run=begin(sec,[]);
  run.adaptive=true;run.size=lessonPlan(sec).main;
  reroute(p,run,time);
  return run;
}

export const begin=(id,ids,mode='mix')=>({id,...(id==='practice'?{mode}:{}),queue:[...ids],size:ids.length,index:0,right:0,fixed:0,missed:[],xp:0});
export function solutions(q) {
  switch(q.t){
    case 'tf': return [q.a?0:1];
    case 'fill': return [q.o.indexOf(q.a)];
    case 'match': return q.pairs.map(pair=>pair[1]);
    case 'order': return q.steps.map((_,i)=>i);
    case 'case': return q.parts.map(part=>part.a);
    default: return [q.a];
  }
}
export function grade(q,values) {
  const key=solutions(q);
  return values.length===key.length && key.every((v,i)=>v===values[i]);
}
export function cardGrade(p,id,rating,time=Date.now()) {
  p.memory[id]=fsrs(p.memory[id],rating,time);
}
export function answer(p,run,correct,hint,time=Date.now(),ms=5000) {
  const id=run.queue[run.index];
  if(!id || run.finished) return;
  const retry=run.index>=run.size;
  run.index++;
  if(retry) { if(correct)run.fixed++; return; }
  const item=itemFor(id),k=item.concept;
  observe(p,item,correct,hint,time);
  const prior=p.mastery[k]??BKT.prior;
  p.mastery[k]=bktUpdate(prior,correct,guessOf(item.qtype,{hints:+hint,ms}));
  p.theta=eloUpdate(p.theta,p.count++,item.difficulty??0,0,+correct).theta;
  cardGrade(p,id,correct?(hint?2:3):1,time);
  p.errors=p.errors.filter(x=>x!==id);
  if(correct)run.right++;
  else {
    p.errors.unshift(id);
    run.missed.push(id);
    if(!run.adaptive&&!run.diagnostic&&!run.mode)run.queue.push(id);
  }
  if(run.adaptive)reroute(p,run,time);
  else if(run.id==='practice'&&run.mode&&!run.diagnostic)adaptPractice(p,run,time);
}
export function finish(p,run,time=Date.now()) {
  if(run.finished)return run.finished;
  if(!run.size || run.index!==run.queue.length)throw Error('Round incomplete');
  const score=run.right/run.size,passed=score>=PASS;
  if(run.id!=='practice') p.best[run.id]=Math.max(p.best[run.id]||0,score);
  p.recent=[[...new Set(run.queue)],...p.recent].slice(0,RECENT_ROUNDS);
  p.days[today(time)]=(p.days[today(time)]||0)+1;
  run.xp=5+run.right*2+run.fixed;
  p.xp+=run.xp;
  run.finished={passed,score};
  return run.finished;
}
export function load(raw){
  try{
    const value=JSON.parse(raw);
    if(!value || !Number.isInteger(value.chapter)||!C.chapters[value.chapter-1])return fresh();
    const p={...fresh(),...value};
    for (const key of ['best','days','mastery','memory','labs']) if(!p[key] || typeof p[key]!=='object')return fresh();
    if(!p.skills||typeof p.skills!=='object'||Array.isArray(p.skills))p.skills={};
    for(const [id,skill] of Object.entries(p.skills)){
      if(!C.concepts.has(id)||!Array.isArray(skill?.independent)||!Number.isFinite(skill.lastAt))delete p.skills[id];
    }
    if(![4,7,10].includes(p.practiceSize))p.practiceSize=4;
    p.errors=p.errors.filter(id=>itemFor(id));
    if(p.resume && !p.resume.queue.every(id=>itemFor(id)&&promptFor(id)))delete p.resume;
    if(!Array.isArray(p.recent)||![1,2,3].includes(p.goal))return fresh();
    return p;
  }catch{ return fresh(); }
}

export function deckFor(p,ch,time=Date.now()) {
  const ready=due(p,time).filter(id=>itemFor(id).kind==='card');
  if(ready.length)return ready.slice(0,5);
  const ids=ch.sections.flatMap(s=>s.cards.map((_,i)=>s.id+'.k'+i));
  const unseen=ids.filter(id=>!p.memory[id]);
  if(unseen.length)return unseen.slice(0,5);
  return ids.sort((a,b)=>Date.parse(p.memory[a].last_review)-Date.parse(p.memory[b].last_review)).slice(0,5);
}

// Navigation only. Never alter grades or schedules when suggesting an activity.
export function recommendStep(p,time=Date.now()){
  if(p.resume)return {kind:'resume'};
  const ready=due(p,time);
  if(ready.length){
    const cards=itemFor(ready[0]).kind==='card';
    return {kind:'review',cards,ids:ready.filter(id=>(itemFor(id).kind==='card')===cards).slice(0,cards?5:p.practiceSize)};
  }
  const current=journey(p,C.chapters[p.chapter-1]);
  const index=current.findIndex(stop=>!stop.locked&&!stop.done);
  if(index>=0)return {kind:'path',index};
  for(let i=1;i<C.chapters.length;i++){
    const ch=C.chapters[(p.chapter-1+i)%C.chapters.length];
    if(journey(p,ch).some(x=>!x.done))return {kind:'advance',chapter:ch.no};
  }
  return {kind:'practice'};
}
