import { test } from 'node:test';
import assert from 'node:assert/strict';
import data from '../public/data/content.json' with { type: 'json' };
import { useBundle, C, itemRef } from '../public/content.js';
import { fresh, load, journey, begin, answer, finish, nextPractice, due, streak, grade, cardGrade, today, solutions } from '../public/science/journey.js';
import { chapters } from '../public/science/book.js';
useBundle(data);
const now = new Date(2026,4,9,12).getTime();
test('every textbook lesson has an anchor and four usable quiz items', () => {
  assert.equal(chapters.length,12);
  assert.equal(C.lessons.size,36);
  assert.equal(C.concepts.size,83);
  for (const c of C.chapters) {
    const meta=chapters[c.no-1];
    assert.equal(meta.pages.length,c.sections.length);
    for (const s of c.sections) {
      const questions=journey(fresh(), c).find(stop=>stop.id===s.id).ids;
      assert.equal(questions.length,4);
      assert.equal(begin(s.id,questions).queue.length,4);
    }
    assert.ok(journey(fresh(), c).at(-1).ids.length>=4);
  }
});
test('all questions used in lessons, practice and challenges are gradable', () => {
  for (const {id,kind} of C.items.values()) {
    if(!['quiz','boss','check'].includes(kind))continue;
    const q=itemRef(id), key=solutions(q);
    assert.ok(key.length && key.every(x=>x != null && x!==-1),id);
    assert.ok(grade(q,key),id);
    assert.ok(!grade(q,[]),id);
    assert.ok(!grade(q,[...key,99]),id);
  }
});
test('mistakes move to the end once, with score and review evidence protected', () => {
  const p=fresh(), stop=journey(p,C.chapters[0])[0], run=begin(stop.id,stop.ids);
  answer(p,run,false,false,now);
  assert.equal(run.queue.at(-1),stop.ids[0]);
  assert.equal(run.queue.length,5);
  assert.equal(due(p,now).length,0);
  assert.equal(due(p,now+600001).length,1);
  const m=p.mastery['c1s1.what'];
  for(let i=1;i<4;i++)answer(p,run,true,false,now);
  const before=structuredClone(p.mastery);
  answer(p,run,true,false,now);
  assert.deepEqual(p.mastery,before);
  assert.ok(m<.2);
  assert.equal(run.right,3);
  assert.equal(run.fixed,1);
  assert.ok(finish(p,run,now).passed);
  assert.equal(p.best[stop.id],.75);
  assert.equal(streak(p,now),1);
  assert.equal(journey(p,C.chapters[0])[1].locked,false);
  assert.ok(due(p,now+600001).includes(stop.ids[0]));
});
test('a second miss ends that question. Low first-attempt scores keep the next lesson closed',()=>{
  const p=fresh(),stop=journey(p,C.chapters[0])[0],run=begin(stop.id,stop.ids);
  for(let i=0;i<8;i++)answer(p,run,false,false,now);
  assert.equal(run.queue.length,8);
  assert.equal(finish(p,run,now).passed,false);
  assert.equal(journey(p,C.chapters[0])[1].locked,true);
  assert.equal(nextPractice(p,now+600001).ids.length,4);
  assert.equal(nextPractice(p,now+600001).kind,'due');
});
test('hinted attempts carry less evidence and recall grades persist independently',()=>{
  const a=fresh(),b=fresh();
  for(const p of [a,b])answer(p,begin('practice',['c1s1.q0']),true,p===b,now);
  assert.ok(a.mastery['c1s1.what']>b.mastery['c1s1.what']);
  cardGrade(b,'c1s1.k0',1,now);
  assert.ok(due(b,now+600001).includes('c1s1.k0'));
  assert.deepEqual(b.best,{});
  assert.equal(streak(b,now),0);
});
test('streak uses calendar days, never counts the same date twice',()=>{
  const p=fresh();
  p.days[today(now)]=2;p.days[today(now-86400000)]=1;
  assert.equal(streak(p,now),2);assert.equal(streak(p,now+86400000),2);
  assert.equal(streak(p,now+172800000),0);
});
test('temperature lessons distinguish an approximate average from a fever threshold',()=>{
  const s=C.lessons.get('c7s2');
  assert.doesNotMatch(JSON.stringify(s),/above (37 °C means|that is) fever/i);
  assert.match(s.concepts[0].sum,/var(y|ies)/i);
  assert.match(s.concepts[1].sum,/instructions/);
});
test('new flashcards rotate past already studied cards',async()=>{
  const {deckFor}=await import('../public/science/journey.js');
  const p=fresh(),c=C.chapters[0];
  const ids=deckFor(p,c,now);
  assert.equal(ids.length,5);
  ids.forEach(id=>cardGrade(p,id,3,now));
  assert.deepEqual(deckFor(p,c,now),['c1s2.k2']);
  cardGrade(p,'c1s2.k2',1,now);
  assert.deepEqual(deckFor(p,c,now+600001),['c1s2.k2']);
});
test('each lab state renders a complete illustration with a different explanation',async()=>{
 const {labs,model}=await import('../public/science/labs.js');
 assert.equal(labs.length,12);
 labs.forEach(([prompt,choices,notes],i)=>{
   assert.equal(choices.length,notes.length);
   const pictures=choices.map((_,j)=>model(i+1,j));
   assert.equal(new Set(pictures).size,choices.length);
   assert.equal(new Set(notes).size,choices.length);
   assert.ok(pictures.every(html=>!(/undefined|NaN/.test(html)) && html.includes('</svg>')),prompt);
 });
});

test('all lesson IDs point to original Rive artboards and their offline assets',async()=>{
 const {scenes,covers}=await import('../public/science/book.js');
 const {readFileSync,statSync}=await import('node:fs');
 const project=readFileSync(new URL('../design/hexa/scene.rml',import.meta.url),'utf-8');
 assert.equal(Object.keys(scenes).length,36);
 for(const id of C.lessons.keys()){
   assert.ok(scenes[id][0] && scenes[id][1]);
   assert.ok(project.includes('<Node name="'+id+'"'));
   assert.ok(statSync(new URL('../public/science/art/'+id+'.png',import.meta.url)).size>500);
 }
 covers.forEach((id,i)=>assert.equal(C.lessons.get(id).ch.no,i+1));
 for(const id of ['Welcome','Think','Cheer','Explain','Wink','Focus',...C.lessons.keys()]){
   const clip=project.split('<LinearAnimation ').find(a=>a.includes('name="'+id+'" duration="360"'));
   assert.ok(clip.includes('name="'+id+'" duration="360"') && clip.includes('<KeyFrameDouble'),id);
 }
 const bytes=readFileSync(new URL('../public/science/art/EazyBee.riv',import.meta.url));
 assert.equal(bytes.subarray(0,4).toString(),'RIVE');
});
test('hands-on labs have specific help and outcomes for each Class 6 object',async()=>{
 const {workshops}=await import('../public/science/workshops.js');
 assert.deepEqual(Object.keys(workshops),['4','6','9']);
 for(const lab of Object.values(workshops)){
   const outcomes=new Set();
   assert.ok(lab.items.length>=4);
   for(const [id,name,index,clue,why] of lab.items){
     assert.ok(id && name && lab.zones[index] && clue && why);
     outcomes.add(why);
   }
   assert.equal(outcomes.size,lab.items.length);
 }
});
test('a weak idea recommends its open prerequisite and successful practice does not unlock a lesson',()=>{
 const p=fresh();p.best.c1s1=1;p.mastery['c1s1.question']=.18;
 const plan=nextPractice(p);
 assert.match(plan.why,/first/);
 const run=begin('practice',plan.ids);
 plan.ids.forEach(()=>answer(p,run,true,false,now));
 finish(p,run,now);
 assert.deepEqual(p.best,{c1s1:1});
});
test('Talk to Hexa stays inside the course and remembers the topic for follow-ups',async()=>{
 const {respond}=await import('../public/science/mentor.js');
 for(const [q,id] of [['How do magnets repel?','c4s3.like'],['Why does a cold glass get drops?','c8s1.evap'],['How do seeds sprout?','c10s2.germinate'],['Will sand dissolve in water?','c6s3.soluble'],['What is filtration?','c9s2.filter'],['How many planets are in our solar system?','c12s2.solar']]){
   const reply=respond(q);
   assert.equal(reply.id,id,q);
   assert.ok(reply.page && reply.text);
   const next=respond('Give me an example',id);
   assert.equal(next.id,id);
   assert.notEqual(next.text,reply.text);
 }
 for(const q of ['explain chloroplasts','why did my computer freeze','what is the capital of Spain','hi','my name is Ash'])assert.ok(!respond(q).id,q);
});
test('Talk to Hexa distinguishes mixture types and unsupported topics',async()=>{
 const {respond}=await import('../public/science/mentor.js');
 for (const [question,id] of [['How can we separate sand from water?','c9s2.filter'],['How do we separate iron from sand?','c9s3.magsep'],['Which solids will dissolve in water?','c6s3.soluble'],['What are veins?','c2s2.venation'],['What is a plant cell?',undefined],['What is a helicopter?',undefined]])
   assert.equal(respond(question).id,id,question);
});
test('Sarvam preview keeps keys out of storage and validates the transcript and response',async()=>{
 const api=await import('../public/science/sarvam.js');
 assert.equal(api.connected(),false);
 api.connect('synthetic-credential');
 const urls=[];
 const request=async (url,opts)=>{
   assert.equal(opts.headers['api-subscription-key'],'synthetic-credential');
   assert.ok(url.startsWith('https://api.sarvam.ai/'));
   urls.push(url);
   return {ok:true,json:async()=>({choices:[{message:{content:'Like poles push apart.'}}],transcript:'How do magnets repel?',audios:['eA==']})};
 };
 assert.equal(await api.transcribe(new Blob(['synthetic'],{type:'audio/webm;codecs=opus'}),request),'How do magnets repel?');
 assert.equal(await api.tutor('How do magnets repel?',C.concepts.get('c4s3.like'),'Poles repel.',request),'Like poles push apart.');
 assert.match(await api.narrate('Like poles push apart.',request),/^data:audio\/mpeg/);
 assert.equal(urls.length,3);
 api.disconnect();assert.equal(api.connected(),false);
 await assert.rejects(api.narrate('test',request));
});
test('one-tap next action prioritises a saved round, review, open lesson, lab and challenge',async()=>{
 const {recommendStep}=await import('../public/science/journey.js');
 const p=fresh();
 assert.equal(recommendStep(p,now).index,0);
 p.best.c1s1=1;
 assert.equal(recommendStep(p,now).index,1);
 p.memory['c1s1.q0']={due:new Date(now-1).toISOString()};
 assert.equal(recommendStep(p,now).kind,'review');
 p.resume=begin('c1s2',['c1s2.q0']);
 assert.equal(recommendStep(p,now).kind,'resume');
 delete p.resume;p.memory={};p.best.c1s2=1;
 assert.equal(recommendStep(p,now).index,2);
 p.labs.c1=true;
 assert.equal(recommendStep(p,now).index,3);
 p.best.c1=1;assert.equal(recommendStep(p,now).chapter,2);
});
test('each teacher has a saved identity, six animated poses and a full set of classroom lines',async()=>{
 const {teachers,chooseTeacher}=await import('../public/science/teachers.js');
 const {clips}=await import('../public/science/voice-index.js');
 const {readFileSync,statSync}=await import('node:fs');
 const art=readFileSync(new URL('../design/hexa/scene.rml',import.meta.url),'utf8');
 assert.equal(teachers.length,5);
 assert.equal(new Set(teachers.map(t=>t.speaker)).size,5);
 for(const t of teachers){
   const state={...fresh(),teacher:t.id};
   assert.equal(chooseTeacher(load(JSON.stringify(state)).teacher).id,t.id);
   for(const name of ['Welcome','Cheer','Think','Explain','Wink','Focus']){
     assert.ok(art.includes('name="'+t.prefix+name+'" duration="360"'),t.id+name);
   }
   for(const file of clips.values())assert.ok(statSync(new URL('../public/science/voice/'+t.file+file,import.meta.url)).size>1500);
 }
 assert.equal(chooseTeacher('missing').id,'hexa');
});
test('each learner can select a different Rive portrait and retain their own saved path',async()=>{
 const {avatars,roster,studentKey,changeStudent}=await import('../public/science/students.js');
 const {readFileSync}=await import('node:fs');
 const rml=readFileSync(new URL('../design/hexa/scene.rml',import.meta.url),'utf8');
 const r=roster(null);
 assert.equal(studentKey(r.active),'eb.science.guest.v1');
 assert.equal(avatars.length,6);
 for (const id of avatars)for (const suffix of ['Hi','Win']){
   assert.ok(rml.includes('name="'+id+suffix+'" duration="360"'),id+suffix);
 }
 const other=changeStudent(r,'','  Alex  ',avatars[4]);
 assert.notEqual(other.active,r.active);
 assert.equal(other.people[1].name,'Alex');
 assert.equal(other.people[1].avatar,avatars[4]);
 assert.notEqual(studentKey(r.active),studentKey(other.active));
 const first=changeStudent(other,r.active,'Ki',avatars[2]);
 assert.equal(first.people.length,2);
 assert.equal(first.active,r.active);
 assert.deepEqual(roster(JSON.stringify(first)),first);
 assert.deepEqual(roster('invalid'),r);
 assert.equal(roster('{"people":[{"id":"constructor","name":"L","avatar":"oops"}]}').active,r.active);
});
