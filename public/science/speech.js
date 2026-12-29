import {rest,follow,devicePose} from './lips.js';
import { teacher } from './teachers.js';
import {connected,narrate,cancelSarvam,recordQuestion} from './sarvam.js';
import {clips} from './voice-index.js';
let track;
// A single utterance or mic request at a time. Never ask for the mic on page load.
const native=window.Capacitor?.isNativePlatform?.()?window.Capacitor.Plugins?.ScienceVoice:null;
let serial=0, recognizer, timer, speaking=false;
let started=null;
if(native)native.addListener('voiceStart',()=>started?.());
export function stop(){
  ++serial;rest();clearTimeout(timer);started=null;
  cancelSarvam();
  if(track){
    track.onended=null;track.onplaying=null;track.onerror=null;track.pause();track.removeAttribute('src');track=null;
  }
  recognizer?.abort();recognizer=null;
  if(speaking){
    if(native)native.stop().catch(()=>{});
    else window.speechSynthesis?.cancel();
  }
  speaking=false;
}
export function say(text,update,voice=teacher){
  stop();
  const recorded=text===voice.greeting?'greeting.mp3':clips.get(text);
  const file=recorded&&voice.file+recorded;
  if(!file&&!connected())return deviceSpeech(text,update);
  const id=serial;
  let fallbackStarted=false;
  function fallback(){
    if(id!==serial||fallbackStarted)return;
    fallbackStarted=true;
    if(globalThis.__EB_SCHOOL__){stop();update('Voice unavailable. Tap again to retry.');return;}
    deviceSpeech(text,update);
  }
  update('Preparing voice');
  function play(src){
    if(id!==serial)return;
    const audio=track=new Audio(src);
    audio.onplaying=()=>{if(id===serial){update('Speaking');rest();follow(audio,globalThis.__EB_SCHOOL__?null:file);}};
    audio.onended=()=>{if(id===serial){stop();update('Ready');}};
    audio.onerror=fallback;
    audio.play().catch(fallback);
  }
  if(globalThis.__EB_SCHOOL__)narrate(text,fetch,voice).then(play,fallback);
  else if(file){
    const inline=globalThis.__VOICE__?.[file];
    play(inline?'data:audio/mpeg;base64,'+inline:(globalThis.__SCIENCE_DATA__?'./voice/':'./science/voice/')+file);
  }else narrate(text).then(play,fallback);
}
function deviceSpeech(text,update){
  stop();
  const id=serial;
  let align;
  speaking=true;
  function finish(status){
    if(id!==serial)return;
    speaking=false;stop();update(status);
  }
  update('Preparing voice');
  started=()=>{if(id!==serial)return;clearTimeout(timer);timer=setTimeout(fail,45000);update('Speaking');align=devicePose(text,teacher.pace);};
  const fail=()=>finish('No English voice available. Read the caption or install a device voice.');
  timer=setTimeout(()=>{if(id===serial){stop();update('Voice unavailable. Read the caption below.');}},5000);
  if(native){native.speak({text,rate:teacher.pace,pitch:1+teacher.pitch*.45}).then(()=>finish('Ready'),fail);return;}
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return fail();
  const line=new SpeechSynthesisUtterance(text);
  const english=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en')&&v.localService);
  const local=english.filter(v=>v.lang==='en-IN');
  const voice=local[teacher.offset/6]||english[teacher.offset/6]||local[0]||english[0];
  if(voice)line.voice=voice;
  line.lang=voice?.lang||'en-IN';line.rate=teacher.pace;line.pitch=1+teacher.pitch*.45;
  line.onboundary=e=>{if(id===serial)align?.(e.charIndex);};
  line.onstart=started;line.onend=()=>finish('Ready');line.onerror=fail;
  speechSynthesis.speak(line);
}
export function listen(done,update){
  stop();
  const id=serial;
  const fail=()=>{if(id!==serial)return;stop();update('Voice input unavailable or cancelled. Type your question below.');};
  const heard=text=>{
    if(id!==serial)return;
    if(!text?.trim())return fail();
    stop();done(text.trim().slice(0,160));
  };
  update('Listening');
  if(connected()){
    recordQuestion(s=>{if(serial===id)update(s);}).then(heard,fail);return;
  }
  if(native){native.listen().then(r=>heard(r.text),fail);return;}
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition)return fail();
  try{
    recognizer=new Recognition();
    recognizer.lang='en-IN';recognizer.maxAlternatives=1;
    recognizer.continuous=false;recognizer.interimResults=false;
    recognizer.onresult=e=>heard(e.results[0]?.[0]?.transcript);
    recognizer.onerror=fail;recognizer.onend=fail;
    timer=setTimeout(fail,18000);recognizer.start();
  }catch{fail();}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(speaking||track))stop();});
window.addEventListener('pagehide',stop);
