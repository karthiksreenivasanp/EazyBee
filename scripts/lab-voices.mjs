// Optional speech preparation. Run from the project root on a trusted machine.
// Only the two original Chapter 6 lines are sent. Review new MP3s in dist before replacing assets.
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {workshops} from '../public/science/workshops.js';
import {clips} from '../public/science/voice-index.js';
import {chooseTeacher} from '../public/science/teachers.js';
import {connect,disconnect,narrate} from '../public/science/sarvam.js';

export async function prepare(key,request=fetch){
  if(!key?.trim())throw Error('Set SARVAM_API_KEY in the local environment.');
  const guide=chooseTeacher('mira'),result=[];
  connect(key);
  try{
    for(const [,,,,text] of workshops[6].items.slice(0,2)){
      const file=guide.file+clips.get(text);
      const url=await narrate(text,request,guide);
      result.push({file,audio:Buffer.from(url.slice(url.indexOf(',')+1),'base64')});
    }
  }finally{disconnect();}
  return result;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const out='dist/lab-voices';
  const recordings=await prepare(process.env.SARVAM_API_KEY);
  await mkdir(out,{recursive:true});
  for(const {file,audio} of recordings){
    await writeFile(out+'/'+file,audio);
    console.log('Prepared '+file);
  }
}
