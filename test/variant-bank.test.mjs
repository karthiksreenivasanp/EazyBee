import {test} from 'node:test';
import assert from 'node:assert/strict';
import data from '../public/data/content.json' with {type:'json'};
import {C,useBundle} from '../public/content.js';
import {questionsFor, itemFor, promptFor,followUp} from '../public/science/adaptive.js';
import {fresh,begin,answer,load,grade,solutions} from '../public/science/journey.js';
import {registry} from '../scripts/variant-registry.mjs';
useBundle(data);
test('a guided version, transfer task and new situation for every science concept',()=>{
 const rows=registry();
 assert.equal(rows.length,C.concepts.size*6);
 for(const k of C.concepts.values()){
   const siblings=rows.filter(r=>r.concept_id===k.id);
   assert.equal(new Set(siblings.map(r=>r.prompt.q)).size,6);
   for(const v of siblings){
     assert.ok(v.source && v.review_status && v.prompt.hint && v.prompt.why);
     assert.deepEqual(v.prerequisites,k.pre);
     assert.equal(itemFor(v.id).concept,k.id);
     assert.deepEqual(v.prompt,promptFor(v.id));
     assert.ok(grade(v.prompt,solutions(v.prompt)));
     assert.ok(v.prompt.o.every((_,n)=>solutions(v.prompt)[0]===n||v.prompt.misconceptions[n]));
     assert.ok(Number.isFinite(v.difficulty));
   }
 }
});
test('retry a different version of a missed practice item without awarding mastery twice',()=>{
 for(const k of C.concepts.values()){
   const p=fresh(),id=k.id+'.apply',run=begin('practice',[id]);
   answer(p,run,false,false);
   assert.equal(run.queue.length,2);
   assert.notEqual(run.queue[1],id);
   assert.equal(itemFor(run.queue[1]).concept,k.id);
   const state=JSON.stringify(p.skills);
   answer(p,run,true,false);
   assert.equal(JSON.stringify(p.skills),state);
   assert.equal(p.count,1);
   const next=followUp(load(JSON.stringify(p)),k.id);
   assert.ok(!next.includes(id));
 }
});
test('placement always stops at three questions',()=>{
 const p=fresh(),run=begin('practice',['c1s1.q0','c1s2.q1','c2s1.q0']);
 run.diagnostic=true;
 for(let i=0;i<3;i++)answer(p,run,false,false);
 assert.equal(run.queue.length,3);
});
test('repeat lessons can draw a new application of the same concept',()=>{
 const p=fresh();
 for(const k of C.concepts.values()){
   const ids=questionsFor(k.lesson).filter(i=>i.concept===k.id).map(i=>i.id);
   p.recent=[ids.filter(id=>!id.endsWith('.scene'))];
   assert.ok(followUp(p,k.id).includes(k.id+'.scene'));
 }
});
