// Enumerate the original English lines shipped in the Science preview.
// This script contains no credentials and makes no network requests.
import {teachers} from '../public/science/teachers.js';
import {labs} from '../public/science/labs.js';
import {workshops} from '../public/science/workshops.js';
import {respond} from '../public/science/mentor.js';
import {useBundle} from '../public/content.js';
import data from '../public/data/content.json' with {type:'json'};
useBundle(data);
const lines=[];
const add=(key,text)=>lines.push({filename:key+'.mp3',text});
add('greeting','Hi! I’m Prof. Hexa. What are you curious about today?');
for(const [key,q] of [['cold','Why does a cold glass get drops?'],['poles','How do magnets repel?']]){
 const reply=respond(q);
 add(key,reply.text);
 add(key+'-more',respond('Tell me more',reply.id).text);
 add(key+'-example',respond('Give me an example',reply.id).text);
}
labs.forEach(([,choices,notes],i)=>notes.forEach((line,j)=>add('lab-'+(i+1)+'-'+j,line)));
for(const lab of Object.values(workshops))for(const [id,,,,text] of lab.items)add('work-'+id,text);
console.log(JSON.stringify(teachers.flatMap(t=>lines.map(row=>({
  filename:t.file+row.filename,text:row.filename==='greeting.mp3'?t.greeting:row.text,
  voice:t.id
}))),null,1));
