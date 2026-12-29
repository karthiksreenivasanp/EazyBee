let recorder;
export function abortRecording(){if(recorder){const r=recorder;recorder=null;r.cancel();}}
// A second tap stops collection and sends the current turn. Navigation or
// cancellation releases the mic and discards the recording.
export function finishQuestion(){recorder?.send();}
export async function recordQuestion(onStatus,transcribe){
  const id={cancel:()=>{recorder=null;},send:()=>{}};
  recorder=id;
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
  let timer;
  try{
    if(id!==recorder)throw Error('Cancelled');
    const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(x=>MediaRecorder.isTypeSupported(x));
    if(!mimeType)throw Error('No audio encoder');
    const r=new MediaRecorder(stream,{mimeType});
    const chunks=[];
    const clip=await new Promise((resolve,reject)=>{
      r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      r.onerror=()=>reject(Error('No audio'));
      r.onstop=()=>id===recorder?resolve(new Blob(chunks,{type:mimeType})):reject(Error('Cancelled'));
      id.send=()=>{if(r.state==='recording')r.stop();};
      id.cancel=()=>{id.send();stream.getTracks().forEach(t=>t.stop());};
      r.start();onStatus('Recording');timer=setTimeout(id.send,12000);
    });
    stream.getTracks().forEach(t=>t.stop());
    onStatus('Transcribing');
    return await transcribe(clip);
  }finally{
    stream.getTracks().forEach(t=>t.stop());clearTimeout(timer);
    if(id===recorder)recorder=null;
  }
}
