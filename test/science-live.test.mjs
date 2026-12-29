import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../public/data/content.json' with {type:'json'};
import {C,useBundle} from '../public/content.js';
import {fresh,answer,begin,beginLesson,nextPractice,load,finish,solutions,grade} from '../public/science/journey.js';
import {questionsFor,itemFor,promptFor,levelFor,followUp,setCalibration} from '../public/science/adaptive.js';
import {registry} from '../scripts/variant-registry.mjs';
useBundle(data);
const start=Date.UTC(2026,11,29),day=86400000;
const frog='c10s3.frog';
const tryOne=(p,id,ok=true,hint=false,t=start)=>answer(p,begin('practice',[id]),ok,hint,t);

test('each concept has six distinct, self-contained prompts with valid alternatives',()=>{
 const seen=new Set();
 for(const k of C.concepts.values()){
  const rs=registry().filter(x=>x.concept_id===k.id);
  assert.deepEqual(rs.map(x=>x.form).sort(),['apply','evidence','guide','reason','recall','scene']);
  for(const r of rs){
   const q=promptFor(r.id),key=solutions(q);
   assert.ok(!seen.has(q.q),q.q);seen.add(q.q);
   assert.ok(q.hint&&q.why&&r.review_status&&r.source);
   assert.equal(new Set(q.o.map(String)).size,q.o.length);
   assert.equal(key.length,1);
   if(r.form==='recall'){assert.equal(q.t,'fill');assert.match(q.q,/___/);}
   if(r.form==='reason')assert.ok(q.o.length>=3);
   q.o.forEach((x,i)=>{
    assert.equal(grade(q,[i]),i===key[0]);
    assert.equal(Boolean(q.misconceptions[i]),i!==key[0]);
   });
   assert.ok(key[0]>=0&&key[0]<q.o.length);
   assert.ok(!/\bpp?\.\s*\d|<|>/.test(q.q));
  }
 }
 assert.equal(seen.size,498);
});
test('an identical two-question practice plan branches after the first answer',()=>{
 for(const k of C.concepts.values()){
  const plan=[k.id+'.qc',k.id+'.scene'];
  const outcomes=[[true,false],[true,true],[false,false]].map(([ok,hint])=>{
   const p=fresh(),r=begin('practice',plan);answer(p,r,ok,hint,start);
   assert.equal(r.queue[0],plan[0]);assert.equal(r.size,2);
   assert.equal(itemFor(r.queue[1]).concept,k.id);
   assert.equal(r.queue.length,new Set(r.queue).size);
   return itemFor(r.queue[1]);
  });
  assert.equal(outcomes[0].kind,'apply');
  assert.equal(outcomes[1].kind,'guide');
  assert.equal(outcomes[2].kind,'guide');
  assert.equal(new Set(outcomes.map(row=>row.id)).size,3);
 }
});
test('secure requires delayed independent recall on a different form, never just the same answer',()=>{
 const p=fresh();
 tryOne(p,frog+'.guide');tryOne(p,frog+'.apply',true,false,start+5000);
 tryOne(p,frog+'.guide',true,false,start+day+6000);
 assert.notEqual(levelFor(p,frog,start+day+6000),'secure');
 tryOne(p,frog+'.reason',true,false,start+2*day+7000);
 assert.equal(levelFor(p,frog,start+2*day+7000),'secure');
 const first=followUp(p,frog,start+2*day+7100)[0];
 assert.equal(itemFor(first).kind,'apply');
 tryOne(p,frog+'.evidence',false,false,start+2*day+8000);
 assert.equal(levelFor(p,frog,start+2*day+8000),'support');
 assert.equal(levelFor(fresh(),frog),'new');
});
test('practice backs off on a miss, handles interruptions and limits the review phase',()=>{
 const p=fresh();p.chapter=2;p.best.c2s1=1;p.practiceSize=10;
 const r=begin('practice',nextPractice(p,start).ids);
 const planned=r.queue.map(x=>itemFor(x).concept).sort();
 for(let i=0;i<r.size;i++){
   const history=r.queue.slice(0,i+1);
   answer(p,r,false,false,start+5000*i);
   assert.deepEqual(r.queue.slice(0,i+1),history);
   assert.equal(new Set(r.queue).size,r.queue.length);
   p.resume=r;assert.deepEqual(load(JSON.stringify(p)).resume,r);
 }
 assert.deepEqual(r.queue.slice(0,r.size).map(x=>itemFor(x).concept).sort(),planned);
 assert.equal(r.queue.length,r.size+2);
 const state=JSON.stringify(p.skills);
 while(r.index<r.queue.length)answer(p,r,true,false);
 assert.equal(JSON.stringify(p.skills),state);
 assert.equal(finish(p,r).score,0);
});
test('a due review keeps the exact spaced repetition item even after a different answer',()=>{
 const p=fresh();const ids=['c1s1.what.apply','c1s1.question.guide'];
 ids.forEach(id=>tryOne(p,id,false,false));
 const run=begin('practice',nextPractice(p,start+700000).ids,'scheduled');
 answer(p,run,true,false,start+700000);
 assert.deepEqual(run.queue.slice(0,2),ids);
});
test('the two practice profiles remain independent when reloaded and switched',()=>{
 const a=fresh(),b=fresh();
 for(let i=0;i<3;i++){
  tryOne(a,frog+['.qc','.scene','.evidence'][i],true,false,start+i*day);
  tryOne(b,frog+['.qc','.scene','.evidence'][i],false,true,start+i*day);
 }
 const select=p=>followUp(load(JSON.stringify(p)),frog,start+3*day)[0];
 assert.equal(itemFor(select(a)).kind,'apply');
 assert.notEqual(itemFor(select(b)).kind,'apply');
 assert.deepEqual(fresh().skills,{});
});
test('a complete history stays below the Supabase 512 KiB limit',()=>{
 const p=fresh();
 for(const s of C.lessons.keys()){
   for(const item of questionsFor(s))tryOne(p,item.id,false,false,start);
 }
 assert.ok(Buffer.byteLength(JSON.stringify(p))<524288);
});

test('a practice mix can adjust the very next slot even when all concepts differ',()=>{
 const ids=['c1s1.q0','c1s2.method.qc','c1s1.question.qc'];
 const routes=[true,false].map(ok=>{
   const p=fresh(),run=begin('practice',ids);
   answer(p,run,ok,false,start);
   assert.deepEqual(run.queue.map(id=>itemFor(id).concept).sort(),ids.map(id=>itemFor(id).concept).sort());
   return itemFor(run.queue[1]);
 });
 assert.notEqual(routes[0].id,routes[1].id);
 assert.equal(routes[1].kind,'guide');
});

test('prioritise an available missing prerequisite after an error, then return to the requested topics',()=>{
 const p=fresh(),ids=['c1s2.test.qc','c2s1.biodiv.qc','c1s2.method.qc'];
 const run=begin('practice',ids);
 answer(p,run,false,false,start);
 assert.equal(itemFor(run.queue[1]).concept,'c1s2.method');
 assert.equal(itemFor(run.queue[2]).concept,'c2s1.biodiv');
});

test('difficulty metadata changes ranking without touching content or grades',()=>{
 const p=fresh(),id=frog+'.scene',other=frog+'.evidence';
 tryOne(p,frog+'.qc');tryOne(p,frog+'.apply',true,false,start+5000);
 p.recent=[questionsFor('c10s3').filter(i=>![id,other].includes(i.id)).map(i=>i.id)];
 const saved=JSON.stringify(p),expected=structuredClone(promptFor(id));
 try{
  setCalibration([{id,difficulty:-2},{id:other,difficulty:2}]);
  const first=followUp(p,frog,start+10000)[0];
  setCalibration([{id,difficulty:2},{id:other,difficulty:-2}]);
  assert.notEqual(first,followUp(p,frog,start+10000)[0]);
  assert.deepEqual(promptFor(id),expected);
  assert.equal(saved,JSON.stringify(p));
 }finally{setCalibration([]);}
});

test('replay across 36 lessons reaches the full bank without repeating a prompt in a round',()=>{
 const used=new Set();
 for(const s of C.lessons.values())for(const style of ['solo','mixed','miss']){
  let p=fresh();
  for(let d=0;d<6;d++){
   let time=start+d*day;
   const r=beginLesson(p,s.id,time);
   while(r.index<r.queue.length){
    const row=itemFor(r.queue[r.index]);
    if(row.form)used.add(row.id);
    const mixed=style==='mixed';
    answer(p,r,style==='solo'||(mixed&&r.index%3>0),mixed&&r.index%4===0,time);
    assert.equal(new Set(r.queue).size,r.queue.length);
    assert.ok(r.queue.length<=8);
    time+=5000;
   }
   assert.equal(r.size,6);
   finish(p,r,time);
   p=load(JSON.stringify(p));
  }
 }
 assert.deepEqual(used,new Set(registry().map(row=>row.id)));
});
