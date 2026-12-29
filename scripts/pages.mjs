// Assemble only the public files. Keep local configs, source maps and Android builds out of Pages.
import {courseBuild} from './course-build.mjs';
import fs from 'node:fs';
import {build} from 'esbuild';
import './science.mjs';
const dest='dist/site';
fs.mkdirSync(dest,{recursive:true});
for(const name of ['index.html','android.html','lab.css','plane.svg','icon-32.png','favicon.ico','apple-touch-icon.png','vendor/qrcode.js','mix-it-up.mp4']){
  if(name==='mix-it-up.mp4'&&!fs.existsSync('site/'+name)&&process.env.EB_RECORDING==='1')continue;
  fs.mkdirSync(dest+'/'+name.split('/').slice(0,-1).join('/'),{recursive:true});
  fs.copyFileSync('site/'+name,dest+'/'+name);
}
for(const dir of ['voice','art'])fs.cpSync('dist/science/'+dir,dest+'/science/'+dir,{recursive:true});
for(const f of ['index.html','course.css',...fs.readdirSync('dist/science').filter(x=>x.endsWith('.woff2'))])fs.copyFileSync('dist/science/'+f,dest+'/science/'+f);
const common={bundle:true,minify:true,target:'es2020',format:'iife'};
await build({...common,entryPoints:['site/lab.js'],outfile:dest+'/lab.js'});
const html=dest+'/science/index.html';
fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace('<script defer src="course.js">','<script src="../config.js"></script><script defer src="course.js">'));
await courseBuild(dest+'/science/course.js');
console.log('Built the lab, Android download page and the key-free web course in '+dest);
