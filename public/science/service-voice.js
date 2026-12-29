// Release builds accept a signed-in account only. All providers and voices are selected by the server.
import {abortRecording,finishQuestion,recordQuestion as record} from './recording.js';
export {finishQuestion};
export const connected=()=>true;
export const cancelSarvam=()=>{abortRecording();window.EBStudent.cancel();};
export const disconnect=cancelSarvam;
export const connect=()=>{throw Error('Sign in to use voice');};
export const tutor=(question,k)=>window.EBStudent.tutor(question,k);
export const narrate=(text,_request,voice)=>window.EBStudent.narrate(text,voice);
export const recordQuestion=status=>record(status,blob=>{
 const form=new FormData();
 form.append('file',blob,'question.'+(blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'webm'));
 return window.EBStudent.transcribe(form);
});
