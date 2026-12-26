import {glass,phaseOf} from './beaker.js';
import {drawFrame,mouth,quiet} from '../public/science/motion.js';
import {voiceTracks} from '../public/science/animation.js';
import {workshops} from '../public/science/workshops.js';
import {clips} from '../public/science/voice-index.js';
const $=s=>document.querySelector(s);
const caption=$('#caption'),initial=caption.textContent;
const prof=$('#prof'),sound=[...document.querySelectorAll('.sound i')],mute=$('#voice');
const actions=new Map();
let active,muted=false,origin=performance.now(),lastPaint=-1;
function dismiss(){
 if(!active)return;
 active.audio.pause();
 active.end=performance.now();
 active=null;
}
function play(item){
 dismiss();
 active=item;
 item.start=performance.now();
 item.end=null;
 item.spoken=false;
 item.audio.muted=muted;
 item.audio.currentTime=0;
 item.button.classList.add('tried');
 item.button.querySelector('span').textContent='Replay '+item.id;
 caption.textContent=item.why;
 item.audio.play().catch(()=>{
   if(active===item)caption.textContent=item.why+' Audio unavailable. Tap replay to try again.';
 });
}
for(const [id,name,,,why] of workshops[6].items.slice(0,2)){
 const file='mira-'+clips.get(why);
 const audio=new Audio('science/voice/'+file);
 const button=$('[data-mix="'+id+'"]'),canvas=$('#'+id);
 const item={id,name,button,why,audio,track:voiceTracks[file],start:null,end:null,spoken:false,
   draw:glass(canvas,id),label:$('#'+id+'-label'),canvas,phase:'idle'};
 audio.preload='auto';
 audio.addEventListener('playing',()=>{item.spoken=true;});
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
 mouth(opening,pose?parseInt(pose.slice(0,2),16)/100:.89);
 const anim=still?'Welcome':'Explain';
 drawFrame(prof,'Mira'+anim,(clock*30)%180);
 sound.forEach((el,i)=>{el.style.transform='scaleY('+(talking?1+opening*(2.5+sinusoid(clock,i)):1)+')';});
 requestAnimationFrame(tick);
}
function sinusoid(t,i){return Math.sin(t*15+i*1.4);}
window.addEventListener('pagehide',dismiss);
requestAnimationFrame(tick);
