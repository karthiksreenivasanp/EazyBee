import {glass,phaseOf} from './beaker.js';
import {drawFrame,mouth,quiet} from '../public/science/motion.js';
import {voiceTracks} from '../public/science/animation.js';
import {workshops} from '../public/science/workshops.js';
import {clips} from '../public/science/voice-index.js';
import {follow,rest} from '../public/science/lips.js';
import {chooseTeacher} from '../public/science/teachers.js';
const school=globalThis.__EB_SCHOOL__?window.EBStudent:null;
const signedIn=school?school.current().catch(()=>null):null;
let turn=0;
const $=s=>document.querySelector(s);
const caption=$('#caption'),initial=caption.textContent;
const prof=$('#prof'),sound=[...document.querySelectorAll('.sound i')],mute=$('#voice');
const actions=new Map();
let active,muted=false,origin=performance.now(),lastPaint=-1;
function dismiss(){
 if(!active)return;
 active.audio.pause();
 if(school){turn++;school.cancel();rest();}
 active.end=performance.now();
 active=null;
}
async function play(item){
 dismiss();
 active=item;
 item.start=school?null:performance.now();
 item.end=null;
 item.spoken=false;
 item.audio.muted=muted;
 item.audio.currentTime=0;
 item.button.classList.add('tried');
 item.button.querySelector('span').textContent='Replay '+item.id;
 caption.textContent=item.why;
 if(school&&!muted){
   const serial=++turn;
   caption.textContent='Preparing Mira’s explanation…';
   try{
     if(!await signedIn||serial!==turn)throw Error();
     const src=await school.narrate(item.why,chooseTeacher('mira'));
     if(serial!==turn)return;
     item.audio.src=src;
     caption.textContent=item.why;
   }catch{
     if(serial===turn){caption.textContent=item.why+' Tap replay to retry the audio.';item.start=performance.now();}
     return;
   }
 }
 if(school){item.start=performance.now();if(muted)return;}
 item.audio.play().catch(()=>{
   if(active===item)caption.textContent=item.why+' Audio unavailable. Tap replay to try again.';
 });
}
for(const [id,name,,,why] of workshops[6].items.slice(0,2)){
 const file='mira-'+clips.get(why);
 const audio=school?new Audio():new Audio('science/voice/'+file);
 const button=$('[data-mix="'+id+'"]'),canvas=$('#'+id);
 const item={id,name,button,why,audio,track:voiceTracks[file],start:null,end:null,spoken:false,
   draw:glass(canvas,id),label:$('#'+id+'-label'),canvas,phase:'idle'};
 audio.preload='auto';
 audio.addEventListener('playing',()=>{item.spoken=true;if(school)follow(item.audio,null);});
 audio.addEventListener('ended',()=>{if(active===item)dismiss();});
 button.addEventListener('click',()=>play(item));
 actions.set(id,item);
}
mute.onclick=()=>{
 muted=!muted;if(active)active.audio.muted=muted;
 mute.setAttribute('aria-pressed',String(muted));
 mute.title=muted?'Unmute voice':'Mute voice';mute.setAttribute('aria-label',mute.title);
};
$('#reset').onclick=()=>{
 dismiss();
 caption.textContent=initial;origin=performance.now();
 for(const item of actions.values()){
   item.start=item.end=null;item.spoken=false;
   item.button.classList.remove('tried');
   item.button.querySelector('span').textContent='Add '+item.id;
 }
};
function tick(now){
 if(quiet()&&lastPaint>=0&&now-lastPaint<150){requestAnimationFrame(tick);return;}
 lastPaint=now;
 const still=quiet(),clock=still?0:(now-origin)/1000;
 for(const item of actions.values()){
   const t=item.start==null?-1:item.end!=null||still?6:(now-item.start)/1000;
   const phase=t<0?'idle':phaseOf(item.id,t);
   if(phase!==item.phase){
     item.phase=phase;
     const result=phase==='settled'?'Sand settles':phase==='dissolved'?'Sugar dissolves':'';
     item.label.textContent=result;
     item.canvas.setAttribute('aria-label',result||'Glass for '+item.id);
   }
   item.draw(t,clock);
 }
 const talking=!still&&active?.spoken&&!muted;
 const pos=talking?Math.floor(active.audio.currentTime*30):0;
 const pose=talking?active.track.slice(pos*4,pos*4+4):'';
 const opening=pose?parseInt(pose.slice(2),16)/100:.16;
 if(!school||!talking)mouth(opening,pose?parseInt(pose.slice(0,2),16)/100:.89);
 const anim=still?'Welcome':'Explain';
 drawFrame(prof,'Mira'+anim,(clock*30)%180);
 sound.forEach((el,i)=>{el.style.transform='scaleY('+(talking?1+opening*(2.5+sinusoid(clock,i)):1)+')';});
 requestAnimationFrame(tick);
}
function sinusoid(t,i){return Math.sin(t*15+i*1.4);}
window.addEventListener('pagehide',dismiss);
requestAnimationFrame(tick);
