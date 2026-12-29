import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const read=file=>fs.readFileSync(file,'utf8');
const app='android-app/android/app/src/main/';
test('the Android release keeps the updater and requires microphone access',()=>{
 const activity=read(app+'java/in/eazybee/app/MainActivity.java');
 for(const plugin of ['AppUpdater'])assert.ok(activity.includes('registerPlugin('+plugin+'Plugin.class);'),plugin);
 assert.match(read(app+'AndroidManifest.xml'),/android.permission.RECORD_AUDIO/);
 assert.match(read('scripts/build-apk.sh'),/android-science.mjs/);
 assert.match(read('scripts/build-apk.sh'),/certificate SHA-256 digest/);
});
test('production assets include the online lab, synced course and account navigation',async t=>{
 const {packageScience}=await import('../scripts/android-science.mjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eb-assets-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 await packageScience(dir);
 const load=name=>read(path.join(dir,name));
 const html=load('experiment.html');
 assert.match(html,/science.html\?from=welcome#labs/);
 assert.doesNotMatch(html,/android.html|mix-it-up.mp4|href="science\//);
 assert.match(load('lab.css'),/url\(fonts\/Nunito-900-latin.woff2\)/);
 assert.ok(load('lab.js').includes('/functions/v1/ai'));
 assert.match(load('science.html'),/src="science\/app.js"/);
 assert.match(load('science/app.js'),/experiment.html/);
 assert.doesNotMatch(load('science/app.js'),/Set up live voice/);
 assert.match(read('public/app.js'),/Open Science Lab/);
 for(const file of ['art/welcome-still.webp'])assert.ok(fs.existsSync(path.join(dir,'science',file)));
});
test('production voice requests stay behind authenticated account services',()=>{
 const source=read('public/science/school.js');
 assert.match(source,/mentorChat/);
 assert.match(source,/request\('stt'/);
 assert.match(source,/request\('tts'/);
 assert.match(source,/sb.auth.getSession/);
 assert.doesNotMatch(source,/api-subscription-key/);
});
