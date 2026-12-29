// WebView batches localStorage disk writes. Use a second, transactional checkpoint
// in the native shell so a quick force-stop is less likely to undo a checked answer.
const initialKey='eb.science.guest.v1';
let database;
export async function read(key=initialKey) {
  if(globalThis.__EB_SCHOOL__)return window.EBStudent.read(key);
  let raw=null;
  try {raw=localStorage.getItem(key);}catch{}
  if (!window.Capacitor?.isNativePlatform?.())return raw;
  try {
    database??=await new Promise((ok,fail)=>{
      const request=indexedDB.open('eb.science',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('local');
      request.onsuccess=()=>ok(request.result);
      request.onerror=request.onblocked=()=>fail();
    });
    const other=await new Promise((ok,fail)=>{
      const req=database.transaction('local').objectStore('local').get(key);
      req.onsuccess=()=>ok(req.result);req.onerror=()=>fail();
    });
    if(other && (!raw || (JSON.parse(other).revision||0)>(JSON.parse(raw).revision||0)))return other;
  } catch { /* local storage is still available if the database is disabled */ }
  return raw;
}
export function saveProgress(profile,key=initialKey) {
  profile.revision=(profile.revision||0)+1;
  if(globalThis.__EB_SCHOOL__)return window.EBStudent.write(key,profile);
  const data=JSON.stringify(profile);
  let ok=false;
  try {localStorage.setItem(key,data);ok=true;}catch{}
  if(database){
    try {
      const transaction=database.transaction('local','readwrite',{durability:'strict'});
      transaction.objectStore('local').put(data,key);
    }catch{}
  }
  return ok;
}
