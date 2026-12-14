import test from 'node:test';
import assert from 'node:assert/strict';
import { CONCEPTS, chapters } from '../content/index.mjs';
import { notes } from '../public/field-notes.js';
import { plan, review } from '../public/field-plan.js';
import { weather } from '../public/habitat.js';
import { BACKDROPS } from '../public/tiles.js';
import { beeSVG, CREW, MENTOR_INFO } from '../public/bee.js';

test('all journal entries match real concepts and have a separate application prompt', () => {
  const ideas = Object.values(CONCEPTS).flat();
  assert.deepEqual(Object.keys(notes).sort(),ideas.map(x=>x.id).sort());
  assert.equal(chapters.length,12);
  for (const k of ideas) {
    const [q,a] = notes[k.id];
    assert.ok(q.length > 12 && a.length > 20 && q !== k.quick.q,k.id);
    assert.ok(k.teach.length && BACKDROPS[k.story.bg],k.id);
  }
});

test('due review precedes weak concepts, unseen work and future reviews', () => {
  const ideas = ['a','b','c'].map(id=>({id}));
  const mastery = { b:.3, c:.1 };
  const rows = { c:review(null,false,0) };
  assert.equal(plan(ideas,mastery,rows,100).top.id,'b');
  assert.equal(plan(ideas,mastery,rows,600000).top.id,'c');
  assert.equal(plan(ideas,{},rows,100).top.id,'a');
  assert.equal(plan([],{},rows,100).top,undefined);
  assert.deepEqual(ideas.map(x=>x.id),['a','b','c']);
});

test('confident intervals grow and cap, a difficult recall resets them', () => {
  let row;
  for (const days of [1,3,7,21,21]) {
    row = review(row,true,0);
    assert.equal(row.due,days*86400000);
  }
  assert.deepEqual(review(row,false,0),{step:0,due:600000});
});

test('each landscape animates with a sparse transparent layer', () => {
  for (const bg of Object.keys(BACKDROPS)) {
    const a = weather(bg,0).cells, b = weather(bg,1).cells;
    assert.notDeepEqual(a,b,bg);
    assert.ok(a.flat().filter(Boolean).length < 1200,bg);
  }
});

test('explorer art keeps facial expressions and lip sync for each bee', () => {
  for (const id of [...CREW.map(c=>c.id),...Object.keys(MENTOR_INFO)]) {
    const svg = beeSVG(id);
    assert.equal(svg.match(/data-m=/g).length,7);
    assert.equal(svg.match(/data-v=/g).length,9);
    assert.ok(!svg.includes('undefined'));
  }
});

import { wildPix, wildlife } from '../public/wild.js';
import { valley } from '../public/valley.js';
test('distinct field specimens and different motion frames', () => {
  const images=new Set();
  for(const n of wildlife){
    const a=wildPix(n).cells;
    assert.ok(a.flat().filter(Boolean).length>100,n);
    images.add(JSON.stringify(a));
  }
  assert.equal(images.size,wildlife.length);
  for(const n of ['bird','fish','frog','camel','ant','worm','mosquito','larva','tadpole']){
    assert.notDeepEqual(wildPix(n,0).cells,wildPix(n,1).cells,n);
  }
});
test('ten illustrated environments cover the entire camera board', () => {
  for(const name of Object.keys(BACKDROPS)){
    const v=valley(name);
    assert.equal(v.w,320);
    assert.equal(v.h,200);
    assert.ok(v.cells.flat().every(c=>/^#[a-f0-9]{6}$/i.test(c)),name);
  }
});

import {record,stageFor,probe} from '../public/field-plan.js';
import {scaleStory,growthPose,travel} from '../public/scale.js';

test('unassisted due checks advance one stage, repetition cannot farm levels, support backs off',()=>{
  const yes={correct:true,explained:true,hint:false};
  const a=record(null,0,yes,0);
  assert.equal(a.level,1);
  const b=record(a,0,yes,100);
  assert.equal(b.level,1);assert.equal(b.due,a.due);
  const c=record(b,0,yes,b.due);
  assert.equal(c.level,2);
  const d=record(c,0,yes,c.due);
  assert.equal(d.level,3);
  assert.equal(record(d,0,{...yes,hint:true},d.due).level,2);
  assert.equal(record(a,0,{...yes,correct:false},a.due).level,0);
  assert.equal(stageFor(null,.9),2);
});
test('recommendations respect unlocked prerequisites and exclude unavailable material',()=>{
  const a={id:'a'}, b={id:'b',pre:['a']};
  assert.equal(plan([b,a],{b:.2},{}).top.id,'a');
  assert.equal(plan([b],{b:.2},{}).top.id,'b');
});
test('each stage uses a valid check from the same lesson',()=>{
  for(const l of chapters.flatMap(c=>c.sections))for(const k of l.concepts){
    for(let i=0;i<4;i++){
      const q=probe(k,l,{checks:i},i);
      assert.ok(q.o[q.a] && q.why && (q===k.quick || l.quiz.includes(q)));
    }
  }
});
test('tiny objects retain their scale and growth keeps the roots in place',()=>{
  const s=CONCEPTS.c1s1[0].story;
  const actual=scaleStory(s);
  assert.ok(actual.cast.seed[3]<1 && actual.cast.seed[3]<actual.cast.mag[3]/2);
  assert.equal(s.cast.seed[3],2);
  for(const a of ['seed','sprout','herb']){
    const p=growthPose('farm',a,3,84);
    assert.equal(p.y+p.scale*(a==='seed'?3:5),84);
  }
  assert.equal(travel('frog',40,0,1)[6].transform,'translate(20px,-9px)');
  assert.equal(travel('bird',40,10,1).at(-1).transform,'translate(40px,10px)');
});
