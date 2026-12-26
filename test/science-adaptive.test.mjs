import {test} from 'node:test';
import assert from 'node:assert/strict';
import data from '../public/data/content.json' with {type:'json'};
import {C,useBundle} from '../public/content.js';
import {fresh,load,answer,finish,begin,nextPractice,grade,solutions,beginLesson} from '../public/science/journey.js';
import {itemFor,promptFor,levelFor,questionsFor,phase,lessonPlan} from '../public/science/adaptive.js';
import {respond} from '../public/science/mentor.js';
useBundle(data);
const start=Date.UTC(2026,11,26),day=86400000;
const submit=(p,r,ok,hint=false,at=start)=>answer(p,r,ok,hint,at+r.index*5000,5000);

test('every concept has grounded guidance and transfer tests with answer explanations',()=>{
 for(const k of C.concepts.values()){
   const rows=questionsFor(k.lesson).filter(item=>item.concept===k.id);
   for(const type of ['guide','apply']){
     const row=rows.find(i=>i.kind===type),q=promptFor(row.id);
     assert.ok(row.source && row.status && q.why && q.hint);
     assert.deepEqual(row.pre,k.pre);
     assert.ok(grade(q,solutions(q)));
     assert.equal(new Set(q.o.map(String)).size,q.o.length);
     assert.ok(q.o.every((_,n)=>n===q.a||q.misconceptions[n]));
   }
 }
});
test('six-personalised-question sessions cover every section with distinct correction prompts',()=>{
 for (const s of C.lessons.values()) for(let mask=0;mask<64;mask++){
   const p=fresh(),run=beginLesson(p,s.id,start);
   for(let i=0;i<6;i++){
     assert.equal(phase(run).total,6);
     assert.equal(phase(run).index,i);
     const prefix=run.queue.slice(0,i+1);
     submit(p,run,!!(mask&(1<<i)));
     assert.deepEqual(run.queue.slice(0,i+1),prefix);
   }
   const main=run.queue.slice(0,6).map(id=>itemFor(id).concept);
   assert.equal(new Set(main).size,s.concepts.length,s.id);
   const misses=new Set(run.missed.map(id=>itemFor(id).concept));
   assert.equal(run.queue.length,6+Math.min(2,misses.size));
   assert.equal(new Set(run.queue).size,run.queue.length,s.id);
   const reviews=run.queue.slice(6).map(id=>itemFor(id).concept);
   assert.equal(new Set(reviews).size,reviews.length);
   assert.ok(reviews.every(x=>misses.has(x)));
   const before=JSON.stringify([p.mastery,p.theta,p.memory,p.skills,p.count]);
   while(run.index<run.queue.length){
     assert.equal(phase(run).review,true);
     submit(p,run,true);
   }
   assert.equal(before,JSON.stringify([p.mastery,p.theta,p.memory,p.skills,p.count]));
   assert.equal(finish(p,run,start).score,run.right/6);
   assert.equal(p.count,6);
 }
});
test('two learners get different follow-ups after the same question and resume exactly',()=>{
 const a=fresh(),b=fresh();
 const r=beginLesson(a,'c1s1',start),s=beginLesson(b,'c1s1',start);
 assert.equal(r.queue[0],s.queue[0]);
 submit(a,r,true);submit(b,s,false);
 assert.notEqual(r.queue[1],s.queue[1]);
 assert.equal(itemFor(r.queue[1]).kind,'apply');
 assert.equal(itemFor(r.queue[1]).concept,'c1s1.what');
 assert.ok(!s.queue.slice(1).includes(s.queue[0]));
 b.resume=s;
 assert.deepEqual(load(JSON.stringify(b)).resume,s);
 assert.equal(levelFor(b,'c1s1.what',start),'support');
 assert.equal(levelFor(b,'c1s1.question',start),'new');
 assert.equal(nextPractice(b,start).ids[0],'c1s1.what.qc');
});
test('confidence requires varied independent evidence and a delayed success',()=>{
 const p=fresh(), k='c1s1.what';
 function tryOne(id,hint,n,ok=true){
   submit(p,begin('practice',[id]),ok,hint,start+n);
   return levelFor(p,k,start+n);
 }
 assert.equal(tryOne('c1s1.q0',true,0),'support');
 for(let n=1;n<6;n++)assert.notEqual(tryOne('c1s1.q0',false,n*day),'secure');
 assert.notEqual(tryOne(k+'.apply',false,5*day+3000),'secure');
 assert.equal(tryOne(k+'.qc',false,8*day),'secure');
 assert.equal(tryOne(k+'.guide',false,9*day,false),'support');
 assert.equal(levelFor(fresh(),k,start),'new');
 assert.equal(lessonPlan('c1s1').main,6);
});
test('tadpole confusion and correct order produce contrasting next tasks',()=>{
 const k='c10s3.frog',p=fresh();
 const r=beginLesson(p,'c10s3',start);
 while(r.index<6&&r.queue[r.index]!=='c10s3.q1')submit(p,r,true);
 assert.ok(r.index<6);
 const a=structuredClone(r),b=structuredClone(p);
 submit(p,r,false);submit(b,a,true);
 assert.equal(a.queue[a.index],k+'.apply');
 while(r.index<6)submit(p,r,true);
 assert.equal(r.queue[6],k+'.guide');
 assert.equal(promptFor(r.queue[6]).t,'pic');
 assert.ok(!/pp\.|page\s+\d/i.test(respond('What is a froglet?').page));
});
test('a legacy four-item round with saved feedback is preserved',()=>{
 const p=fresh(),r=begin('c1s1',['c1s1.q0','c1s1.q1','c1s1.q2','c1s1.q3']);
 submit(p,r,false);r.feedback={id:r.queue[0],ok:false,retry:false};p.resume=r;
 assert.deepEqual(load(JSON.stringify(p)).resume,r);
 assert.equal(phase(r).total,4);
});
test('review prompts are protected from immediate repeats and mixed practice honours the exact target',()=>{
 const p=fresh(), r=beginLesson(p,'c1s1',start);
 while(r.index<r.queue.length)submit(p,r,false);
 finish(p,r,start+80000);
 const plan=nextPractice(p,start+90000);
 assert.equal(itemFor(plan.ids[0]).concept,'c1s1.what');
 assert.ok(!r.queue.includes(plan.ids[0]));
 assert.deepEqual(p.recent[0],r.queue);
 assert.equal(nextPractice(p,start+900000).kind,'due');
});
test('a delayed question with a hint cannot verify independent recall',()=>{
 const p=fresh();
 for(const [id,hint,t] of [['c1s1.q0',false,0],['c1s1.what.apply',false,5000],['c1s1.q1',true,2*day]]){
   submit(p,begin('practice',[id]),true,hint,start+t);
 }
 assert.equal(levelFor(p,'c1s1.what',start+4*day),'support');
 assert.ok(['c1s1.what.qc','c1s1.what.guide'].includes(nextPractice(p,start+2*day).ids[0]));
 assert.equal(nextPractice(p,start+3*day).kind,'due');
});
test('review waits for the six original questions and never grows after another mistake',()=>{
 const p=fresh(),r=beginLesson(p,'c3s2',start);
 while(r.index<6){
   assert.equal(r.queue.length,6);
   submit(p,r,false);
 }
 while(r.index<8)submit(p,r,false);
 assert.equal(r.queue.length,8);
 assert.equal(finish(p,r).passed,false);
 assert.equal(p.errors.length,6);
});
test('a later easy item in the same round cannot hide a misunderstanding from Practice',()=>{
 const p=fresh();p.chapter=10;p.best={c10s1:1,c10s2:1};
 const r=beginLesson(p,'c10s3',start);
 while(r.index<r.queue.length)submit(p,r,r.queue[r.index]!=='c10s3.q1');
 finish(p,r,start+50000);
 const plan=nextPractice(p,start+60000);
 assert.equal(itemFor(plan.ids[0]).concept,'c10s3.frog');
 assert.equal(plan.title,'Focus practice');
 assert.ok(!r.queue.includes(plan.ids[0]));
 assert.equal(levelFor(p,'c10s3.frog',start+60000),'support');
 const duePlan=nextPractice(p,start+700000);
 assert.equal(duePlan.kind,'due');
 submit(p,begin('practice',[duePlan.ids[0]]),true,false,start+700000);
 assert.notEqual(levelFor(p,'c10s3.frog',start+700000),'support');
});
