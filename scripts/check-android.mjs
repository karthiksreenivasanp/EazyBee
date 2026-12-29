// Inspect the built APK itself, including the live service and production update configuration.
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [apk,code,name]=process.argv.slice(2);
const entries=new Set(execFileSync('unzip',['-Z1',apk],{encoding:'utf8'}).trim().split('\n'));
function contents(file){
  return execFileSync('unzip',['-p',apk,'assets/public/'+file],{encoding:'utf8',maxBuffer:8000000});
}
for(const file of ['index.html','science.html','science/style.css','science/art/welcome-still.webp','experiment.html',
  'lab.css','lab.js','plane.svg','fonts/Nunito-900-latin.woff2']){
  assert.ok(entries.has('assets/public/'+file),'Missing '+file);
}
const config=contents('config.js');
assert.ok(config.includes("versionName: '"+name+"'")&&config.includes('versionCode: '+code+',')&&config.includes("channel: 'release'"));
const course=contents('science/app.js'),shell=contents('app.js');
assert.ok(course.includes('experiment.html')&&!course.includes('Voice access key'));
assert.ok(shell.includes('Open Science Lab')&&shell.includes('AppUpdater'));
assert.ok(JSON.parse(contents('data/content.json')).chapters.length===12);
assert.ok(![...entries].some(f=>/\.(?:jks|keystore|pem)$|\/\.env$/.test(f)));
for(const data of [config,course,shell,contents('lab.js')]){
  assert.ok(!/sb_secret_[A-Za-z0-9]{8}|sk_[A-Za-z0-9_-]{25,}/.test(data),'Unexpected private configuration');
}
assert.ok(course.includes('science_paths')&&course.includes('/functions/v1/ai')&&!course.includes('api-subscription-key'));
console.log('Verified app shell, 12 chapters, tutor service, student sync, lab and updater.');
