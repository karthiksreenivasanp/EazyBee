// Original field club vectors. See scripts/science-studio.py for Blender scenes and actions.
import {art} from './animation.js';
import {teacher,teachers} from './teachers.js';
const moods=['Welcome','Cheer','Think','Explain','Wink','Focus'];
const preference=matchMedia('(prefers-reduced-motion: reduce)');
export const quiet=()=>document.documentElement.classList.contains('reduced')||preference.matches;
const shapes=new WeakMap(),players=new Map();
const lips=[.89,.16];
export function mouth(height,width){lips[0]=width;lips[1]=height;}
function path(geo,stroke){
  if(shapes.has(geo))return shapes.get(geo);
  const p=new Path2D(),[tag,a,b,c]=geo;
  if(tag==='o')p.ellipse(0,0,a,b,0,0,2*Math.PI);
  else if(tag==='b'){
    if(p.roundRect)p.roundRect(-a,-b,a*2,b*2,c);
    else p.rect(-a,-b,a*2,b*2);
  }else{
    const edge=(q,r)=>{
      const f=Math.min(.48,a/(Math.hypot(q[0]-r[0],q[1]-r[1])||1));
      return [q[0]+f*(r[0]-q[0]),q[1]+f*(r[1]-q[1])];
    };
    b.forEach((q,i)=>{
      const prev=b[(i+b.length-1)%b.length],next=b[(i+1)%b.length];
      if(!a||(stroke&&(!i||i===b.length-1)))p.lineTo(...q);
      else{p.lineTo(...edge(q,prev));p.quadraticCurveTo(...q,...edge(q,next));}
    });
    if(!stroke)p.closePath();
  }
  shapes.set(geo,p);return p;
}
function value(frames,t,initial){
  if(!frames)return initial;
  for(let i=1;i<frames.length;i++){
    const [end,y]=frames[i];
    if(t>end)continue;
    const [start,x]=frames[i-1];
    const f=Math.max(0,(t-start)/(end-start||1));
    return x+(y-x)*f*f*(3-2*f);
  }
  return frames[frames.length-1][1];
}
function paint(ctx,nodes,t,host){
  for(const node of nodes){
    ctx.save();
    if(typeof node[0]==='string'){
      const [name,x,y,r,k,children]=node;
      ctx.translate(value(k.x,t,x),value(k.y,t,y));
      ctx.rotate(value(k.rotation,t,r));
      if(name==='Frame')ctx.scale(.9,.9);
      else if(name==='jaw'){
        ctx.scale(...lips);
        host.dataset.jaw=lips[1].toFixed(2);
      }else ctx.scale(value(k.scaleX,t,1),value(k.scaleY,t,1));
      ctx.globalAlpha*=value(k.opacity,t,1);
      if(ctx.globalAlpha)paint(ctx,children,t,host);
    }else{
      const [x,y,r,col,stroke,geo]=node;
      ctx.translate(x,y);if(r)ctx.rotate(r);
      const p=path(geo,stroke);
      if(stroke){
        ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=stroke;ctx.strokeStyle='#'+col;ctx.stroke(p);
      }else{ctx.fillStyle='#'+col;ctx.fill(p);}
    }
    ctx.restore();
  }
}
export function drawFrame(canvas,key,frame,host=canvas){
  const [w,h,nodes]=art[key],ctx=canvas.getContext('2d');
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  const scale=key==='Valley'?Math.max(canvas.width/w,canvas.height/h):Math.min(canvas.width/w,canvas.height/h);
  ctx.setTransform(scale,0,0,scale,(canvas.width-w*scale)/2,(canvas.height-h*scale)/2);
  paint(ctx,nodes,frame,host);
}
function play(host){
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  let start=performance.now(),last=-100,token,key,visible=true;
  function draw(now){
    if(!visible||document.hidden||!host.isConnected)return;
    const name=host.dataset.board;
    const who=teachers.find(t=>t.offset===Number(host.dataset.offset))||teacher;
    const scene=moods.includes(name)?who.prefix+name:name;
    if(!art[scene])return;
    if(scene!==key){key=scene;start=now;last=-100;delete host.dataset.jaw;}
    if(now-last>=30){drawFrame(canvas,key,((now-start)*.03)%180,host);last=now;}
    token=requestAnimationFrame(draw);
  }
  function size(){
    const dpr=Math.max(2,Math.min(3,devicePixelRatio));
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*dpr));
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*dpr));
    last=-100;
  }
  function resume(){cancelAnimationFrame(token);draw(performance.now());}
  const resize=new ResizeObserver(size);
  const watch=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;resume();});
  host.prepend(canvas);host.classList.add('playing');
  size();resize.observe(canvas);watch.observe(host);resume();
  players.set(host,{resume,remove(){
    visible=false;cancelAnimationFrame(token);resize.disconnect();watch.disconnect();
    host.classList.remove('playing');canvas.remove();
  }});
}
export function release(){
  for(const player of players.values())player.remove();
  players.clear();
}
export function mount(){
  if(quiet())return;
  document.querySelectorAll('#view [data-board]').forEach(host=>{if(!players.has(host))play(host);});
}
export function showBoard(el,name){el.dataset.board=name;if(players.has(el)){el.classList.add('playing');players.get(el).resume();}}
export function react(name,el=document.querySelector('#view .hexa')){
  if(!el)return;
  el.className='hexa '+name.toLowerCase()+(players.has(el)?' playing':'');
  showBoard(el,name);
}
preference.addEventListener?.('change',()=>{release();mount();});
document.addEventListener('visibilitychange',()=>{for(const p of players.values())p.resume();});
