// Pack the same guest entry as a single offline browser file and slim Capacitor folder.
import fs from 'node:fs';
import { build } from 'esbuild';
const dest='dist/science';
fs.mkdirSync(dest+'/art',{recursive:true});
const text=path=>fs.readFileSync(path,'utf8');
for(const name of ['rive.js','art/EazyBee.riv'])fs.rmSync(dest+'/'+name,{force:true});
const recorded={};
fs.mkdirSync(dest+'/voice',{recursive:true});
for(const file of fs.readdirSync('public/science/voice').filter(f=>f.endsWith('.mp3'))){
 const recording=fs.readFileSync('public/science/voice/'+file);
 recorded[file]=recording.toString('base64');
 fs.writeFileSync(dest+'/voice/'+file,recording);
}
const data=text('public/data/content.json').replaceAll('<','\\u003c');
const js=await build({entryPoints:['public/science/app.js'],write:false,format:'iife',target:'es2020',bundle:true,minify:true});
const script='globalThis.__SCIENCE_DATA__='+data+';\n'+js.outputFiles[0].text;
const css=(text('public/fonts/fonts.css').split('@font-face').filter(rule=>rule.includes('Nunito')).map(rule=>'@font-face'+rule).join('')+text('public/science/style.css'));
const page=text('public/science.html').replace(/<link rel="stylesheet".*\n<link rel="stylesheet".*/, '<link rel="stylesheet" href="course.css">').replace('type="module" src="science/app.js"','defer src="course.js"');
const inline=css.replace(/url\(([^)]+)\)/g,(_,name)=>{
 const font=name.endsWith('.woff2');
 const file=fs.readFileSync('public/'+(font?'fonts/':'science/')+name);
 fs.writeFileSync(dest+'/'+name,file);
 return 'url(data:'+(font?'font/woff2':name.endsWith('.webp')?'image/webp':'image/png')+';base64,'+file.toString('base64')+')';
});
fs.writeFileSync(dest+'/index.html',page);
fs.writeFileSync(dest+'/course.css',css);
fs.writeFileSync(dest+'/course.js',script);
fs.writeFileSync('dist/EazyBee.html',page.replace(/<link .*?>/,()=>'<style>'+inline+'</style>').replace(/<script defer .*?><\/script>/,()=>'<script>globalThis.__VOICE__='+JSON.stringify(recorded)+';'+script.replace(/<\/script/gi,'<\\/script')+'</script>'));
console.log('Built dist/EazyBee.html and dist/science/');
