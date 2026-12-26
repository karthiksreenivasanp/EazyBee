import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import data from '../public/data/content.json' with {type:'json'};
import {C,useBundle} from '../public/content.js';
import * as j from '../public/science/journey.js';
useBundle(data);
const now=Date.UTC(2026,11,26);
test('lesson planner reports each idea, question, recall card and concept check',()=>{
 for(const lesson of C.lessons.values()){
  const tasks=j.sectionTasks(lesson);
  assert.equal(tasks.questions.length,4);
  assert.equal(tasks.ideas,lesson.concepts.length);
  assert.equal(tasks.checks.length,tasks.ideas);
  assert.equal(tasks.cards.length,3);
  tasks.checks.forEach(id=>assert.equal(C.items.get(id).sec,lesson.id));
 }
});
test('a learner gets fresh targeted checks before recent items and only unlocked questions',()=>{
 let p=j.fresh();p.practiceSize=10;
 const plan=j.nextPractice(p,now);
 assert.equal(plan.ids.length,10);
 assert.ok(plan.ids.every(x=>x.startsWith("c1s1.")));
 assert.equal(new Set(plan.ids).size,10);
 p.best.c1s1=1;
 const run=j.begin('practice',['c1s1.q0']);
 j.answer(p,run,false,false,now);p.recent=[['c1s1.q0']];
 const ready=j.nextPractice(p,now);
 assert.equal(ready.ids.length,10);
 assert.equal(ready.ids[0],'c1s1.what.qc');
 assert.equal(new Set(ready.ids).size,10);
 assert.equal(j.nextPractice(p,now+601000).ids[0],'c1s1.q0');
 assert.equal(j.load(JSON.stringify({...p,practiceSize:23})).practiceSize,4);
});
test('every voice recording has a timed jaw and lip width track, with silence and open vowels',async()=>{
 const {cues}=await import('../public/science/speech-cues.js');
 const mp3=fs.readdirSync('public/science/voice').filter(f=>f.endsWith('.mp3'));
 assert.deepEqual(Object.keys(cues).sort(),mp3.sort());
 for(const key of mp3){
   assert.match(cues[key],/^[0-9a-z]+$/);
   assert.ok(cues[key].includes('0') && /[o-z]/.test(cues[key]),key);
 }
 const source=fs.readFileSync('design/hexa/scene.rml','utf8');
 for(const i of [10,11])assert.equal(source.split('sourcePathIds="0:10007-0:100'+i+'"').length-1,5);
});
test('preview uses the original canvas artwork and speech tracks exported by Blender',async()=>{
 const html=fs.readFileSync('public/science.html','utf8');
 assert.doesNotMatch(html,/rive\.js/);
 const {art,voiceTracks}=await import('../public/science/animation.js');
 assert.equal(Object.keys(art).length,94);
 assert.equal(Object.keys(voiceTracks).length,240);
 for(const name of ['','Flora','Orbit','Mira','Jay']){
   assert.match(JSON.stringify(art[name+'Explain']),/jaw/);
 }
});
