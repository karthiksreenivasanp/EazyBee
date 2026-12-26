// Practice demonstrations. No attempt, grade or skill estimate is recorded here.
export const workshops={
 4:{name:'Magnet hunt',pages:'62–64',scene:'c4s1',prompt:'What will the magnet pull?',zones:['Attracted','Not attracted'],
 items:[
 ['nail','Iron nail',0,'Think about the material in this nail.','Iron is magnetic. The nail moves towards the magnet before they touch.'],
 ['wood','Wood',1,'The stick is made entirely of wood.','The magnet moves closer, but the wooden stick stays on the table. Wood is non-magnetic.'],
 ['rubber','Eraser',1,'This eraser is plain rubber, without a metal sleeve.','The rubber eraser stays put. Being small does not make it magnetic.'],
 ['clip','Iron clip',0,'What do the clip and the nail have in common?','The clip jumps up because it is made of iron. Its bent shape makes no difference.']]},
 6:{name:'Mix it up',pages:'111–112',scene:'c6s3',prompt:'Which solids dissolve in water?',zones:['Dissolves','Doesn’t dissolve'],
 items:[
 ['sand','Sand',1,'Look for grains at the bottom after stirring.','Sand is insoluble. Stirring moves the grains around, but they settle again.'],
 ['sugar','Sugar',0,'Think about stirring a little sugar into a full glass of water.','A little sugar dissolves. The crystals break up and the sugar spreads through the water.'],
 ['salt','Salt',0,'Can you see individual grains in a clear salt solution?','Salt dissolves. It is still in the water even when you cannot see the crystals.'],
 ['chalk','Chalk powder',1,'Cloudy water can contain tiny pieces of solid.','Chalk powder makes the water cloudy. It does not dissolve. Given time, the particles settle.']]},
 9:{name:'Separate a mixture',pages:'164–175',scene:'c9s2',prompt:'Which tool will separate each pair?',zones:['Sieve','Filter','Magnet','By hand'],
 items:[
 ['tea','Tea + leaves',1,'Let the liquid pass through and catch the leaves on paper.','Filter paper catches the tea leaves. Liquid tea drips into the cup below.'],
 ['stones','Rice + stones',3,'Only two large stones are mixed into the rice. Spot them both.','The stones stand out against the rice. You can pick out a few by hand.'],
 ['iron','Sand + iron',2,'Only one material here is magnetic.','The magnet lifts the iron pieces and leaves the sand behind.'],
 ['pebbles','Sand + pebbles',0,'Choose holes big enough for sand but too small for pebbles.','Fine sand falls through the holes. Larger pebbles stay on the sieve.']]}
};
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rect=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const path=(d,c,w)=>`<path d="${d}" fill="${w?'none':c}" stroke="${w?c:'none'}" stroke-width="${w||0}" stroke-linejoin="round" stroke-linecap="round"/>`;
const colours={sand:'#ae6025',sugar:'#fff5cc',salt:'#fff',chalk:'#fffbdc'};
const rock=(x,y)=>path(`M${x} ${y}l6 -9 11 2 4 9 -18 2Z`,'#585779');
const magnet=rect(0,0,116,39,8,'#ff6557')+rect(56,0,60,39,7,'#4474de')+rect(5,4,106,5,2,'#ffffff66')+
 '<g fill="#fff" font-size="20" font-weight="900"><text x="20" y="28">N</text><text x="79" y="28">S</text></g>';
function grains(c,n=19){
 return repeat(n,i=>dot(10+(i*13)%43,31-Math.sin(i*6.2)*-5-(i%4)*3,3.8,c));
}
function part(id){
 if(id==='salt')return rect(14,10,36,40,9,'#6b9ab7')+rect(17,20,30,27,7,'#effaff')+rect(14,4,36,13,6,'#445990')+repeat(3,i=>dot(23+i*9,10,2.1,'#fff'))+rect(20,28,25,11,3,'#69c6ec');
 if(id==='sugar')return [[6,26],[32,26],[19,5]].map(([x,y])=>rect(x,y,25,24,5,'#d6a056')+rect(x+1,y,22,21,4,'#fff8db')+rect(x+2,y+13,20,7,2,'#f8dda0')+dot(x+8,y+7,2,'#f2d488')).join('');
 if(id==='chalk')return rect(4,14,56,28,8,'#65a2a9')+rect(9,20,31,12,4,'#fffeef')+rect(42,20,12,12,4,'#fffeef')+repeat(7,i=>dot(19+i*5,38-i%3*2,2,'#fff'));
 if(id==='clip')return path('M20 16V36Q20 48 31 48Q44 48 44 36V14Q44 5 35 5Q27 5 27 15V36Q27 41 33 41Q37 41 37 34V17','#667691',4);
 if(id==='nail')return path('M15 7H48V15H36V fortyL31 51L26 40V15H15Z'.replace(' forty','40'),'#526788')+rect(18,8,28,3,1,'#b1cfe5');
 if(id==='wood')return rect(3,17,58,21,7,'#b96135')+rect(6,18,54,14,6,'#df9751')+path('M15 24h22M33 28h15','#bb642b',2);
 if(id==='rubber')return rect(8,11,48,33,9,'#ed6577')+rect(8,10,48,28,9,'#ff8792')+rect(8,18,48,14,1,'#fef2d8');
 const mix=id==='tea'?rect(9,19,46,15,5,'#a04f25')+repeat(4,i=>rect(12+i*11,15+i%2*6,9,5,2,'#418b49')):
  id==='stones'?grains('#fffbde')+rock(12,20)+rock(33,26):id==='iron'?grains('#e39a35')+repeat(3,i=>rect(11+i*15,14+i%2*5,5,13,2,'#5a6074')):
  id==='pebbles'?grains('#e39a35')+rock(19,18)+rock(32,24):grains(colours[id]);
 return rect(5,11,54,34,15,'#86bedd')+mix+path('M4 29H60L51 44Q48 48 38 48H25Q13 48 10 40Z',id==='tea'?'#5cb585':'#7970cc')+rect(3,28,58,5,2,'#fff');
}
function object(id){return `<svg aria-hidden="true" viewBox="0 0 64 56">${part(id)}</svg>`;}
const fx=(name,s,delay=0)=>`<g class="${name}" style="--wait:${delay}s">${s}</g>`;
const at=(x,y,s)=>`<g transform="translate(${x} ${y})">${s}</g>`;
function demo(ch,id,zone){
 const sand=id==='sand'||id==='chalk';
 let art='';
 if(ch===6){
  art=rect(86,13,152,143,25,'#91bcdc')+rect(91,14,142,136,21,'#f7fdff')+rect(96,51,132,94,15,'#46b7ef')+
   path('M96 56Q129 43 162 55T228 55V74H96Z','#70d7ff')+rect(78,10,168,10,5,'#fff')+rect(105,33,8,89,4,'#ffffff77')+
   repeat(10,i=>fx('bubble',dot(117+(i*23)%96,111-i%4*11,2+i%3,'#c5f6ff'),-.31*i))+
   repeat(27,i=>fx(sand?'settle':'mix',dot(110+(i*19)%104,sand?138-i%3*4:68+(i*19)%65,id==='chalk'?2:3.6,colours[id]),(i%9)*.075));
 }else if(ch===4||id==='iron'){
   art=rect(30,140,264,13,6,'#c88149')+rect(30,139,264,5,2,'#ffbc73')+
    fx('testmag',at(104,12,magnet))+(id==='iron'?
    repeat(68,i=>dot(83+(i*23)%157,136-i%5*3,3,'#e3974b'))+repeat(8,i=>fx('pull',rect(115+i*13,54+(i%3)*4,6,13,2,'#586a89'),i*.06)):
    fx(zone===0?'pull':'rest',at(128,zone===0?47:89,part(id))));
 }else if(id==='tea'){
   art=rect(117,104,90,51,12,'#abd8f7')+fx('collect',rect(122,117,80,34,8,'#c56e31'))+
    path('M73 12H251L170 76V92H154V76Z','#80acce')+path('M84 14H240L162 71Z','#fff')+
    path('M99 21H225L162 59Z','#eb9654')+repeat(7,i=>rect(117+i*13,24+i%2*6,11,6,3,'#306645'))+
    repeat(4,i=>fx('drip',dot(162,92,4,'#c67432'),-.5*i));
 }else if(id==='stones'){
   art='<ellipse cx="162" cy="105" rx="123" ry="50" fill="#f4b349"/>'+repeat(95,i=>dot(162+Math.sqrt(i)*11*Math.cos(i*2.4),105+Math.sqrt(i)*4.2*Math.sin(i*2.4),5,'#fffcdd'))+
     fx('pickup',rock(118,87))+fx('pickup',rock(189,121),.55);
 }else{
   art=rect(34,135,256,15,7,'#e5a644')+repeat(36,i=>fx('sift',dot(75+(i*13)%170,130-i%4*3,3,'#d98730'),(i%8)*.13))+
    fx('shake',path('M48 19L70 66H254L276 19','#7087ab',9)+repeat(18,i=>rect(67+i*11,58,7,10,3,'#ceeff4'))+repeat(9,i=>rock(76+i*19,53-(i%2)*10)));
 }
 return `<svg class="trial" role="img" aria-label="Demonstration" viewBox="0 0 324 166">${art}</svg>`;
}
export function workshopUI(ch,root,notify,finish,ask,showBoard=()=>{}){
 const lab=workshops[ch];
 let active,drag,complete=new Set();
 const stage=root.querySelector('.trial-stage'),result=stage.querySelector('.demo-fallback'),msg=root.querySelector('.response'),bins=[...root.querySelectorAll('[data-zone]')];
 const parts=[...root.querySelectorAll('[data-part]')];
 const say=(mood,text)=>{notify(mood);msg.textContent=text;};
 function clear(){bins.forEach(b=>b.classList.remove('over','oops','hit'));}
 function select(i){
   if(complete.has(i))return;
   active=i;clear();
   parts.forEach((p,j)=>p.setAttribute('aria-pressed',String(i===j)));
   const [id,name]=lab.items[i];
   say('Focus',name+' selected. Choose where it belongs.');
   stage.setAttribute('aria-label',name+' selected');
   stage.classList.add('selecting');
   result.innerHTML='<div class="test-piece">'+object(id)+'</div>';
 }
 function drop(z){
   clear();
   if(active==null)return say('Think','Pick an object first, then choose a box.');
   const [id,name,right,clue,why]=lab.items[active];
   if(z!==right){
     bins[z].classList.add('oops');say('Think',name+' — try again. '+clue);
     return;
   }
   bins[z].classList.add('hit');
   complete.add(active);parts[active].disabled=true;parts[active].setAttribute('aria-pressed','false');
   active=null;
   stage.classList.remove('selecting');
   result.innerHTML=demo(ch,id,right);
   stage.setAttribute('aria-label',name+'. '+why);
   showBoard(stage,id);
   say('Cheer',why);
   root.querySelector('.done-count').textContent=complete.size+' / '+parts.length;
   root.querySelector('.bar i').style.width=(100*complete.size/parts.length)+'%';
   root.querySelector('.bar').setAttribute('aria-valuenow',complete.size);
   if(complete.size===parts.length)finish();
 }
 bins.forEach((b,z)=>b.onclick=()=>drop(z));
 function target(e){
   const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-zone]');
   return bins.indexOf(el);
 }
 function remove(){
   drag?.ghost?.remove();drag=null;bins.forEach(b=>b.classList.remove('over'));
 }
 parts.forEach((p,i)=>{
   p.onclick=()=>{if(active!==i)select(i);};
   p.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0||p.disabled)return;
     p.setPointerCapture(e.pointerId);drag={i,x:e.clientX,y:e.clientY};
   };
   p.onpointermove=e=>{
     if(drag?.i!==i||!e.isPrimary)return;
     if(!drag.ghost){
       if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
       select(i);
       const g=document.createElement('div');g.className='flying';g.innerHTML=object(lab.items[i][0]);document.body.append(g);drag.ghost=g;
     }
     drag.ghost.style.transform='translate('+(e.clientX-33)+'px,'+(e.clientY-65)+'px)';
     const z=target(e);bins.forEach((b,j)=>b.classList.toggle('over',j===z));
   };
   p.onpointerup=e=>{
     if(drag?.i!==i||!e.isPrimary)return;
     const moved=!!drag.ghost,z=target(e);remove();
     if(moved){if(z>=0)drop(z);else say('Focus','Aim for a labelled box. You can also tap the box.');}
   };
   p.onpointercancel=remove;p.onlostpointercapture=remove;
 });
 root.querySelector('.hexa').onclick=e=>{e.stopPropagation();say('Wink',active==null?'Pick a piece and drag it into a box. You can also tap both.':lab.items[active][3]);};
 root.querySelector('.listen-why').onclick=()=>ask(msg.textContent);
 return remove;
}
export function workbench(ch){
 const lab=workshops[ch];
 return `<h2>${lab.prompt}</h2><div class="trial-stage" data-board="setup${ch}" role="img" aria-label="${lab.name}"><div class="demo-fallback"><div class="sample-set">${lab.items.map(([id])=>object(id)).join('')}</div></div></div>
 <div class="bins b${lab.zones.length}">${lab.zones.map((z,i)=>`<button data-zone="${i}">${z}</button>`).join('')}</div>
 <div class="tray">${lab.items.map(([id,name],i)=>`<button data-part="${i}" aria-pressed="false">${object(id)}<span>${name}</span></button>`).join('')}</div>`;
}
