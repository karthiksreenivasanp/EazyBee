import {build} from 'esbuild';
import fs from 'node:fs';

// The public website and production Android package use the same student service.
// Only a public Supabase URL and publishable key are exposed to the browser.
export async function courseBuild(outfile,android=false,lab=false){
 const config={supabaseUrl:process.env.SUPABASE_URL,supabaseKey:process.env.SUPABASE_PUBLISHABLE_KEY};
 if(config.supabaseKey?.startsWith('sb_secret_'))throw Error('Unexpected private key');
 await build({bundle:true,minify:true,format:'iife',target:'es2020',outfile,
   stdin:{resolveDir:process.cwd(),contents:"import './public/science/school.js';"+(lab?"import './site/lab.js';":"import './public/science/app.js';")},
   footer:lab?{js:"window.Capacitor?.Plugins?.App?.addListener('backButton',()=>location.replace('science.html?from=welcome#labs'));"}:{},
   define:{'globalThis.__EB_PAGES__':String(!android),'globalThis.__EB_ANDROID__':String(android),'globalThis.__EB_SCHOOL__':'true'},
   banner:android?{}:{js:'globalThis.__SCIENCE_DATA__='+fs.readFileSync('public/data/content.json','utf8')+';'},
   plugins:[{name:'public-config',setup(b){
     b.onResolve({filter:/^\.\/sarvam\.js$/},()=>({path:process.cwd()+'/public/science/service-voice.js'}));
     b.onResolve({filter:/^\.\.?\/config\.js$/},()=>({path:'config',namespace:'eb'}));
     b.onLoad({filter:/.*/,namespace:'eb'},()=>({contents:'export const CONFIG='+(android?JSON.stringify(config):'window.EAZYBEE')+';'}));
   }}]
 });
}
