// Release smoke test with a temporary account and synthetic, authored sample.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {readFileSync} from 'node:fs';
const {SUPABASE_URL:url,SUPABASE_SECRET_KEY:key,SUPABASE_PUBLISHABLE_KEY:pub}=process.env;
if(!url||!pub||!key)throw Error('Missing backend test configuration');
const opts={auth:{persistSession:false,autoRefreshToken:false}};
const admin=createClient(url,key,opts),client=createClient(url,pub,opts);
const code=Array.from({length:8},()=> '0123456789ABCDEFGHJKMNPQRSTVWXYZ'[Math.floor(Math.random()*32)]).join('');
const auth={email:'bee-'+code.slice(0,4)+'-'+code.slice(4)+'@students.eazybee.app',password:randomUUID()};
const temporary=await admin.auth.admin.createUser({...auth,email_confirm:true});
if(temporary.error)throw Error('Could not prepare temporary account');
const id=temporary.data.user.id;
try{
 const login=await client.auth.signInWithPassword(auth);
 assert.ok(login.data.session?.user.id===id,'Test login');
 const student=await client.rpc('ensure_student',{p_profile:{name:'Tester',grade:6,bee:'pip'}});
 assert.ok(!student.error,'Student profile');
 const row={student_id:id,slot:'eb.science.guest.v1',revision:1,state:{chapter:6,goal:2}};
 const write=await client.from('science_paths').insert(row).select('revision').single();
 assert.equal(write.data?.revision,1,'Progress creation');
 const update=await client.from('science_paths').update({state:{goal:3,skills:{'c10s3.frog':{attempts:2,lastId:'c10s3.frog.reason'}}},revision:2}).eq('student_id',id).eq('revision',1).select('state').single();
 assert.equal(update.data?.state.goal,3,'Progress synchronization');
 const variants=await client.from('science_variants').select('id,difficulty').order('id');
 assert.ok(!variants.error,'Readable practice bank');
 const ids=new Set(variants.data.map(row=>row.id));
 assert.equal(ids.size,498,'Six variants per concept');
 for(const form of ['guide','apply','scene','recall','evidence','reason']){
   assert.ok(ids.has('c10s3.frog.'+form),'Missing frog variant '+form);
 }
 console.log('Verified all 498 variant IDs for signed-in students');
 const progress=await client.from('science_concept_progress').select('student_id,attempts,last_item');
 assert.deepEqual(progress.data,[{student_id:id,attempts:2,last_item:'c10s3.frog.reason'}],'Only own practice results');
 console.log('Verified variant access and private concept tracking');
 console.log('Verified student authentication and progress sync');
 async function call(route,body){
   const form=body instanceof FormData;
   const r=await fetch(url+'/functions/v1/ai/'+route,{method:'POST',headers:{apikey:pub,
     Authorization:'Bearer '+login.data.session.access_token,...(form?{}:{'Content-Type':'application/json'})},
     body:form?body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
   if(!r.ok){
    const details=await r.json().catch(()=>({}));
    throw Error(route+' failed with HTTP '+r.status+(details.code==='ai_credits'?' (voice service credits)':''));
   }
   return r;
 }
 const form=new FormData();
 form.append('file',new Blob([readFileSync('public/science/voice/mira-work-sand.mp3')],{type:'audio/mpeg'}),'sand.mp3');
 form.append('lang','en-IN');
 const text=await (await call('stt',form)).json();
 assert.ok(text.transcript?.length>8,'Missing speech transcript');
 console.log('Verified speech recognition');
 const stream=await (await call('chat',{lesson:'c4s3',concept:'c4s3.like',text:'Why do two north poles of magnets push apart?',teacher:'mira',lang:'en-IN'})).text();
 const message=stream.match(/event: done\r?\ndata: ([^\n]+)/);
 assert.ok(message,'Missing tutor reply');
 const answer=JSON.parse(message[1]).text.replace(/^\s*\[\w+\]\s*/,'');
 assert.ok(answer.length>12,'Empty tutor reply');
 console.log('Verified grounded tutor reply');
 const speech=await call('tts',{text:answer,lang:'en-IN',teacher:'mira'});
 assert.ok(speech.headers.get('cache-control')?.includes('no-store'),'Private voice route');
 assert.ok(speech.headers.get('content-type')?.startsWith('audio/mpeg')&&(await speech.arrayBuffer()).byteLength>1000,'Missing audio');
 console.log('Verified private teacher narration');
}finally{
 const deleted=await admin.auth.admin.deleteUser(id);
 const usage=await admin.from('ai_usage').delete().eq('user_id',id);
 if(deleted.error||usage.error)throw Error('Temporary release check cleanup failed for '+id);
 console.log('Cleared temporary account and usage');
}
