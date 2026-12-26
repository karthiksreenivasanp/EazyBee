"""Record the actual local Pages build at 30 fps, advancing its animation clock between frames.
Run EB_RECORDING=1 npm run pages and serve dist/site on localhost:8931 first.
Requires Playwright, Chrome, imageio-ffmpeg. No account, key, synthesis or student data.
"""
import os,subprocess
from pathlib import Path
import imageio_ffmpeg
from playwright.sync_api import sync_playwright
ff=imageio_ffmpeg.get_ffmpeg_exe()
out=Path('test/results/recording')
out.mkdir(parents=True,exist_ok=True)
video=out/'lab-silent.mp4'
fps=30
hits={33:'sand',222:'sugar'}
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=os.environ.get('EB_CHROME','chrome'),headless=True)
 pg=b.new_page(viewport={'width':1280,'height':720},device_scale_factor=1.5,has_touch=True)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.add_init_script("""
 // Offline capture clock. Keep the real media and scene renderer aligned on slow machines.
 let timestamp=0,callbacks=[],playing,down;
 performance.now=()=>timestamp;
 window.requestAnimationFrame=fn=>callbacks.push(fn);
 window.records=[];
 const base=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){
   const el=this;
   el.addEventListener('playing',()=>{
     el.pause();playing=el;window.records.push([el.currentSrc.split('/').pop(),timestamp]);down=timestamp;
   },{once:true});
   return base.call(this);
 };
 window.frameAt=(ms)=>{
   timestamp=ms;
   if(playing){
     let t=(ms-down)/1000;
     playing.currentTime=Math.min(t,playing.duration);
     if(t>=playing.duration){playing.dispatchEvent(new Event('ended'));playing=null;}
   }
   const list=callbacks;callbacks=[];
   for(const fn of list)fn(ms);
   // A small touch indicator is the only overlay.
   const spot=document.getElementById('touch-ring');
   if(spot){
     const n=Math.min(1,(ms-Number(spot.dataset.at))/560);
     spot.style.transform='scale('+(0.2+1.35*(1-(1-n)**3))+')';
     spot.style.opacity=String(.94*(1-n*n));
   }
 };
 window.addEventListener('pointerdown',e=>{
   document.querySelector('#touch-ring')?.remove();
   const ring=document.createElement('div');
   ring.id='touch-ring';ring.dataset.at=String(timestamp);
   ring.style.cssText='position:fixed;z-index:99;border-radius:50%;width:48px;height:48px;box-shadow:0 0 0 3px #098577;border:4px solid white;background:#30c8a53b;pointer-events:none;left:'+(e.clientX-28)+'px;top:'+(e.clientY-28)+'px';
   document.body.append(ring);
 });
 """)
 pg.goto('http://127.0.0.1:8931/',wait_until='networkidle')
 pg.evaluate('document.fonts.ready')
 assert pg.evaluate('document.documentElement.scrollWidth===innerWidth')
 buttons={name:pg.locator('[data-mix="'+name+'"]').bounding_box() for name in hits.values()}
 start=int(os.environ.get('BEGIN_FRAME','0'))
 limit=int(os.environ.get('END_FRAME','450'))
 try:
  for f in range(limit):
   if f<start and f not in hits:continue
   t=f*1000/fps
   pg.evaluate('t=>window.frameAt(t)',t)
   if f in hits:
    rect=buttons[hits[f]]
    pg.touchscreen.tap(rect['x']+rect['width']*.80,rect['y']+rect['height']*.52)
    pg.wait_for_function('n=>records.length>=n',arg=1 if hits[f]=='sand' else 2,polling=10,timeout=5000)
    if f<start:pg.wait_for_timeout(380) # Let the completed button transition settle on a resumed take.
    pg.evaluate('t=>frameAt(t)',t)
   if f%75==0:print(f,pg.locator('#caption').inner_text()[:26],flush=True)
   if f>=start:pg.screenshot(path=out/('frame%03d.png'%f),type='png',timeout=12000)
  if limit!=450:print('Part ready',limit);quit()
  records=pg.evaluate('records')
  assert records==[['mira-work-sand.mp3',1100],['mira-work-sugar.mp3',7400]],records
  assert not errors,errors
  assert pg.locator('#sand-label').inner_text()=='Sand settles'
  assert pg.locator('#sugar-label').inner_text()=='Sugar dissolves'
  print('Actual playback',records,flush=True)
 finally:
  b.close()
subprocess.run([ff,'-v','error','-y','-framerate',str(fps),'-i',str(out/'frame%03d.png'),'-frames:v','450','-an','-c:v','libx264','-preset','fast','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',str(video)],check=True)
# Mix the exact two browser playback assets at their recorded start times.
cmd=[ff,'-v','error','-y','-i',str(video)]
tracks=''
for i,(file,ms) in enumerate(records):
 cmd+=['-i',str(Path('dist/site/science/voice')/file)]
 tracks+=f'[{i+1}:a]aresample=48000,adelay={ms}:all=1[a{i}];'
tracks+='[a0][a1]amix=inputs=2:normalize=0,apad,atrim=duration=15,loudnorm=I=-16:TP=-1.5:LRA=8,aresample=48000[a]'
subprocess.run(cmd+['-filter_complex',tracks,'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','160k','-t','15','-movflags','+faststart','site/mix-it-up.mp4'],check=True)
print('Recorded 450 frames',flush=True)
