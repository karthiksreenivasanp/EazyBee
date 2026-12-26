// Match playback time, including pauses, seeking and changes in playback speed.
import {voiceTracks} from './animation.js';
import {quiet,mouth} from './motion.js';
let tick=0;
export function rest(){
  cancelAnimationFrame(tick);
  mouth(.16,.89);
}
export function follow(audio,filename){
  if(quiet())return;
  let last=-1,track=voiceTracks[filename],baked=!!track,previous=0;
  if(!track)decode(audio.src).then(result=>{track=result;}).catch(()=>{});
  function step(now){
    if(audio.ended||!audio.src||quiet())return rest();
    const frame=Math.floor(audio.currentTime*30);
    if(frame!==last){
      last=frame;
      if(baked){
        const key=track.slice(frame*4,frame*4+4)||'5910';
        mouth(parseInt(key.slice(2),16)/100,parseInt(key.slice(0,2),16)/100);
      }else{
      const pose=parseInt(track?.[frame]||'0',36);
      const target=Math.floor(pose/6);
      previous=target===0?0:.26*previous+.74*target;
      mouth(.16+.209*previous,target?.52+.118*(pose%6):.89);
      }
    }
    tick=requestAnimationFrame(step);
  }
  tick=requestAnimationFrame(step);
}
// Decode new replies separately so a failed analysis never interrupts playback.
async function decode(src){
  if(!src.startsWith('data:audio/'))return '';
  const raw=Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),x=>x.charCodeAt(0));
  const context=new OfflineAudioContext(1,1,15000);
  const pcm=(await context.decodeAudioData(raw.buffer)).getChannelData(0);
  let result='';
  for(let i=0;i<pcm.length;i+=500){
    let energy=0,crossings=0;
    for(let k=i;k<Math.min(pcm.length,i+500);k++){
      energy+=pcm[k]*pcm[k];
      if(k>i&&pcm[k]*pcm[k-1]<0)crossings++;
    }
    const width=Math.min(5,Math.floor(crossings/15));
    const open=Math.max(0,Math.min(5,Math.round((10*Math.log10(energy/500+1e-10)+48)/5.5)));
    result+=(open?6*open+width:0).toString(36);
  }
  return result;
}
// Operating system voices expose no audio samples. Re-align on word events where available.
export function devicePose(text,rate){
  if(quiet())return ()=>{};
  let index=0,base=performance.now();
  function frame(now){
    const pos=index+(now-base)*.014*rate;
    const c=text[Math.floor(pos)]||' ';
    const voice=/[a-z0-9]/i.test(c)&&!/[mbp]/i.test(c);
    mouth(voice?(/[aeiou]/i.test(c)?1.1:.61):.16,/[ou]/i.test(c)?.55:.98);
    tick=requestAnimationFrame(frame);
  }
  tick=requestAnimationFrame(frame);
  return i=>{index=i;base=performance.now();};
}
