import {pathToFileURL} from 'node:url';
import data from '../public/data/content.json' with {type:'json'};
import {C,useBundle} from '../public/content.js';
import {variants} from '../public/science/variants.js';
import {createClient} from '@supabase/supabase-js';

export function registry(){
 return C.chapters.flatMap(ch=>ch.sections.flatMap(s=>s.concepts.flatMap(k=>
  variants(k,s,ch).map(v=>({
   id:v.id,concept_id:k.id,lesson_id:s.id,form:v.form,prerequisites:k.pre,
   source:v.source,review_status:v.status,prompt:v.q,difficulty:v.challenge
  })))));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 useBundle(data);
 const rows=registry();
 if(rows.length!==C.concepts.size*6||new Set(rows.map(row=>row.id)).size!==rows.length)
   throw Error('Incomplete variant bank');
 const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,
    {auth:{autoRefreshToken:false,persistSession:false}});
 const result=await db.from('science_variants').upsert(rows,{onConflict:'id'}).select('id');
 const ids=new Set(result.data?.map(x=>x.id));
 if(result.error||ids.size!==rows.length||rows.some(row=>!ids.has(row.id)))throw Error('Variant bank could not be verified: '+result.error?.code);
 console.log('Verified '+rows.length+' science variants for '+C.concepts.size+' concepts.');
}
