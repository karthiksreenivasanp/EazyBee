// Build the signed-in Science Lab inside the production app's original web origin.
import {courseBuild} from './course-build.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export async function packageScience(dest){
 const copy=(src,name)=>fs.cpSync(src,path.join(dest,name),{recursive:true});
 const save=(file,data)=>fs.writeFileSync(path.join(dest,file),data);
 const read=file=>fs.readFileSync(file,'utf8');
 fs.mkdirSync(path.join(dest,'science'),{recursive:true});
 copy('public/science/art','science/art');
 copy('public/science/style.css','science/style.css');
 copy('public/science.html','science.html');
 copy('site/plane.svg','plane.svg');
 // The web player draws the exported artwork. Do not ship an unused editor file or runtime.
 for(const file of ['science/art/EazyBee.riv','vendor/rive.js'])fs.rmSync(path.join(dest,file),{force:true});
 const html=read('site/index.html')
   .replace(/<header>[\s\S]*?<\/header>/,
     '<header><div class="toolbar"><a class="lessons" href="science.html?from=welcome#labs">← Field labs</a>'+
     '<a href="science.html?from=welcome">All lessons →</a></div></header>')
   .replaceAll('href="science/"','href="science.html?from=welcome"');
 save('experiment.html',html);
 save('lab.css',read('site/lab.css').replaceAll('url(science/','url(fonts/')+
   '\nbody{padding-top:var(--safe-area-inset-top,env(safe-area-inset-top,0px));padding-bottom:var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))}');
 await courseBuild(path.join(dest,'science/app.js'),true);
 await courseBuild(path.join(dest,'lab.js'),true,true);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await packageScience('android-app/www');
