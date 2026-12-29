import {setCalibration} from './adaptive.js';
import {sb,studentLogin,studentSignup,mentorChat,logout} from '../cloud.js';
import {CONFIG} from '../config.js';
import {teacher} from './teachers.js';

let account,controller;
const snapshots=new Map(),pending=new Map(),versions=new Map();
let saving=null;
const syncStatus=(state)=>{
 const banner=document.getElementById('sync-state');
 if(banner){
   banner.hidden=state==='saved';
   banner.textContent=state==='conflict'?'Changed on another device. Reload to see the latest version.':
    state==='error'?'Progress hasn’t synced. Tap to retry.':'';
   banner.onclick=state==='conflict'?()=>location.reload():()=>flush();
 }
};
async function current(){
 const {data,error}=await sb.auth.getSession();
 if(error)throw error;
 const user=data.session?.user;
 if(!user)return null;
 const profile=await sb.from('students').select('display_name,student_code').eq('id',user.id).maybeSingle();
 if(profile.error)throw profile.error;
 if(!profile.data)return null;
 const [rows,bank]=await Promise.all([
   sb.from('science_paths').select('slot,revision,state').eq('student_id',user.id),
   sb.from('science_variants').select('id,difficulty').order('id')
 ]);
 if(bank.error)throw bank.error;
 setCalibration(bank.data);
 if(rows.error)throw rows.error;
 account=user.id;snapshots.clear();versions.clear();
 for(const row of rows.data){
   snapshots.set(row.slot,JSON.stringify(row.state));
   versions.set(row.slot,row.revision);
 }
 return profile.data;
}
async function commit(){
 while(pending.size){
   const [slot,state]=pending.entries().next().value;
   const revision=versions.get(slot)||0;
   const row={student_id:account,slot,state,revision:revision+1};
   const q=sb.from('science_paths');
   const result=await (revision?q.update(row).eq('student_id',account).eq('slot',slot).eq('revision',revision):q.insert(row)).select('revision').maybeSingle();
   if(result.error?.code==='23505'||(!result.error&&!result.data)){syncStatus('conflict');return false;}
   if(result.error)throw result.error;
   versions.set(slot,revision+1);
   if(pending.get(slot)===state)pending.delete(slot);
 }
 syncStatus('saved');return true;
}
function flush(){
 if(!saving)saving=commit().catch(()=>{syncStatus('error');return false;}).finally(()=>{saving=null;});
 return saving;
}
function write(slot,state){
 if(!account)return false;
 const data=JSON.stringify(state);
 snapshots.set(slot,data);pending.set(slot,JSON.parse(data));flush();
 return true;
}
function cancel(){controller?.abort();controller=null;}
async function request(route,body){
 cancel();const c=controller=new AbortController();
 const timer=setTimeout(()=>c.abort(),30000);
 try{
  if(route==='chat')return await mentorChat(body,{signal:c.signal});
  const {data}=await sb.auth.getSession();
  if(!data.session||data.session.user.id!==account)throw Error('Sign in again');
  const headers={Authorization:'Bearer '+data.session.access_token,apikey:CONFIG.supabaseKey};
  const form=body instanceof FormData;
  if(!form)headers['Content-Type']='application/json';
  const r=await fetch(CONFIG.supabaseUrl+'/functions/v1/ai/'+route,{method:'POST',signal:c.signal,redirect:'error',
    headers,body:form?body:JSON.stringify(body)});
  if(!r.ok)throw Error('Voice service unavailable');
  if(route==='tts'){
    const blob=await r.blob();
    if(!blob.size||!blob.type.startsWith('audio/'))throw Error('Missing audio');
    return await new Promise((ok,fail)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=fail;f.readAsDataURL(blob);});
  }
  return await r.json();
 }finally{clearTimeout(timer);if(controller===c)controller=null;}
}
window.addEventListener('online',()=>{if(pending.size)flush();});
sb.auth.onAuthStateChange((event,session)=>{
 if(account&&session?.user.id!==account){cancel();location.reload();}
});
window.EBStudent={
 current,studentLogin,studentSignup,logout,flush,cancel,write,read:key=>snapshots.get(key)||null,
 async tutor(text,k){
   const answer=await request('chat',{text:text.slice(0,160),lesson:k.lesson,concept:k.id,teacher:teacher.id,lang:'en-IN'});
   const clean=answer.replace(/^\s*\[(happy|think|wink|wow)\]\s*/i,'').replace(/\bpp?\.\s*\d+(?:[–-]\d+)?/gi,'').trim();
   if(!clean)throw Error('Empty reply');
   return clean;
 },
 narrate:(text,voice)=>request('tts',{text:text.slice(0,1200),lang:'en-IN',teacher:voice.id}),
 async transcribe(form){
   form.set('lang','en-IN');
   const data=await request('stt',form);
   if(!data.transcript?.trim())throw Error('No speech');
   return data.transcript.trim().slice(0,160);
 }
};
