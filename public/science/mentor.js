// English topic lookup over the approved course. No student text leaves this module
// for answer generation. Only course-authored language is read back.
import {teacher} from './teachers.js';
import {C} from '../content.js';
import {notes} from '../field-notes.js';

const stop=new Set('please hi hello hexa orbit flora prof professor what which could that then only many where about with need again have inside from into like turn they why how any give cause their does when will after there explain different show would tell want know learn more help can are the for you they and get make our some also'.split(' '));
function terms(s){
 return [...new Set((s.toLowerCase().match(/[a-z]{3,}/g)||[]).filter(x=>!stop.has(x)).map(x=>x.replace(/ies$/,'y').replace(/s$/,'')))];
}
const topics=[
 [/iron.*(mixture|sand|sawdust)|(sand|sawdust).*iron/,'c9s3.magsep'],
 [/pebble.*sand|sand.*pebble/,'c9s2.sieve'],
 [/rice.*stone|stone.*rice/,'c9s1.handpick'],
 [/tea.*leave|leave.*tea/,'c9s2.filter'],
 [/salt.*(filter|separat|recover)|separat.*salt/,'c9s3.evap'],
 [/sediment|decant/,'c9s2.settle'],
 [/separat.*(sand|mud).*water|separat.*water.*(sand|mud)|filter.*sand/,'c9s2.filter'],
 [/^what is water$|states of water/,'c8s1.states'],
 [/^(what are )?veins$/,'c2s2.venation'],
 [/froglet|tadpole|frog spawn|frog life cycle|life cycle of (a )?frog/,'c10s3.frog'],
 [/cold (glass|bottle)|condens|wet clothes|water vapo[u]?r/,'c8s1.evap'],
 [/repel|repulsion|unlike poles|like poles|opposite poles/,'c4s3.like'],
 [/magnet.*(iron|wood|plastic|attract)|^(?:what is a |what are |how do )?magnets?(?: work)?$/,'c4s1.magnetic'],

 [/filtrat|filter paper|filtering/,'c9s2.filter'],
 [/dissolv|solub/,'c6s3.soluble'],[/germinat|sprout|seed.*(need|grow)/,'c10s2.germinate'],
 [/water cycle/,'c8s3.cycle'],[/solar system|planets/,'c12s2.solar'],
 [/why.*star.*day/,'c12s3.day'],[/venation|leaf vein/,'c2s2.venation'],
 [/what is science/,'c1s1.what'],[/food mile/,'c3s4.miles'],[/measure.*length/,'c5s2.correct']
];
function match(q,last){
 if(/\b(cells?|nucleus|organelles?|chloroplasts?|mitochondria|cytoplasm|computers?)\b/.test(q))return;
 const exact=topics.find(([pattern])=>pattern.test(q));
 if(exact)return exact[1];
 const words=terms(q);
 let best=0,id;
 for(const k of C.concepts.values()){
   const strong=terms(k.name),medium=terms(k.sum),context=terms(k.teach.join(' '));
   if(words.length>1&&!words.some(w=>strong.includes(w))&&words.filter(w=>medium.includes(w)||context.includes(w)).length<2)continue;
   const score=words.reduce((v,w)=>v+(strong.includes(w)?5:medium.includes(w)?2:context.includes(w)?1:0),0);
   const rank=score+(k.id===last?.id ? 0.3 : 0);
   if(score>=Math.max(3,words.length*1.15)&&rank>best){best=rank;id=k.id;}
 }
 return id;
}
export function respond(input,previous,step=0){
 const q=input.toLowerCase().trim().replace(/[.!?]+$/,'');
 const example=/^(give (me )?(an |another )?)?example|^(show me|another example|for example)/.test(q);
 const more=/^(why|what changes|what changes between them|what happens after that|how|tell me more|what happens next|say more|explain (it|again)|more|why is that|go on|can you explain|what does that mean|and then)$/.test(q);
 const id=(example||more)&&previous?previous:match(q,C.concepts.get(previous));
 const k=C.concepts.get(id);
 if(!k)return {text:/^(hi|hello|hey)( (professor )?(hexa|orbit|flora))?$/.test(q)?teacher.greeting:'I couldn’t match that to a Class 6 topic. Try naming the object or process, like a magnet or evaporation.'};
 const ch=C.lessons.get(k.lesson).ch;
 const explanation=id==='c10s2.germinate'?'A seed needs water, air and a suitable temperature to sprout. Light requirements depend on the kind of seed.':k.sum;
 const examples=notes[id].join(' ');
 const deeper=k.teach.join(' ');
 let text=example?examples:more?(step%2?examples:deeper):explanation;
 if(id==='c10s3.frog'&&!example&&!more&&/froglet|tadpole/.test(q))text='A tadpole swims with its long tail. As its legs develop and the tail gets shorter, it becomes a froglet. A froglet looks like a small frog with a little tail.';
 if(!example&&!more&&id==='c8s1.evap'&&/cold|drops/.test(q))text='Water vapour in the air cools against the glass and turns into liquid drops. This is condensation.';
 if(!example&&!more&&id==='c4s3.like')text='Like poles push apart. Put two north poles or two south poles together and you feel repulsion. Turn one magnet round and the opposite poles pull together.';
 if(id==='c9s2.filter'&&!more&&!example&&/sand/.test(q))text='Pour the mixture through filter paper. Water passes through the tiny pores. The sand grains are too large, so they stay on the paper.';
 if(id==='c9s3.magsep'&&!more&&!example&&/sand/.test(q))text='Move a magnet over the mixture. It pulls up the iron pieces while the sand stays behind.';
 return {id,text,page:'Chapter '+ch.no,step:example?2:more?step+1:0};
}
