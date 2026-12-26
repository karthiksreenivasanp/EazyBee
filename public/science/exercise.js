import { diagram } from './pictures.js';
import { C } from '../content.js';
import { solutions } from './journey.js';

const indices=n=>Array.from({length:n},(_,i)=>i);
function shuffle(list){
 const a=list.slice();
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 return a;
}
const options=q=>q.t==='tf'?['True','False']:q.t==='ar'?C.bundle.AR:q.t==='pic'?q.o.map(o=>o[1]):q.o;
export function correction(q) {
 const key=solutions(q);
 if(q.t==='order')return q.steps.join(' → ');
 if(q.t==='match')return q.pairs.map(pair=>pair.join(' → ')).join(' • ');
 if(q.t==='case')return q.parts.map((part,i)=>part.o[key[i]]).join(' • ');
 return options(q)[key[0]];
}

export function exercise(q,box,check,submit) {
 const type={mcq:'Choose one',tf:'True or false',ar:'Assertion and reason',match:'Match the pairs',order:'Build a sequence',case:'Read and answer',fill:'Fill the gap',pic:'Choose one'}[q.t];
 const prompt=q.t==='ar'?'Does the reason explain the statement?':q.t==='case'?'Think it through':q.t==='pic'?q.q.replace(/^Tap the taproot\./,'Which root has one main root?').replace('Tap the circular motion.','Which example shows circular motion?'):q.q;
 box.innerHTML=`<small>${type}</small><h2>${prompt}</h2>`;
 if(q.t==='ar')box.insertAdjacentHTML('beforeend',`<p class="passage"><strong>A</strong> · ${q.A}<br><strong>R</strong> · ${q.R}</p>`);
 const key=solutions(q), values=Array(key.length).fill(null);
 const refresh=()=>{check.disabled=values.some(x=>x===null);};
 check.onclick=()=>{if(!check.disabled){check.disabled=true;submit(values);}};
 function choice(opts,j,random=true){
   const div=document.createElement('div');div.className='choices';
   const order=indices(opts.length);
   for(const [n,k] of (random?shuffle(order):order).entries()){
     const b=document.createElement('button');
     b.innerHTML=`<span>${String.fromCharCode(65+n)}</span>${opts[k]}`;
     if(q.t==='pic'){
       const [art,label]=q.o[k];
       const pond={tadpole:'Long tail, no legs',froglet:'Four legs, short tail'};
       const caption=pond[art]?'Picture '+String.fromCharCode(65+n):{taproot:'Root A',fibrous:'Root B',leafPar:'Leaf',cloud:'Water vapour (model)'}[art]||label;
       b.innerHTML=diagram(art)+caption;
       if(pond[art])b.setAttribute('aria-label',caption+', '+pond[art]);
     }
     b.dataset.index=k;
     b.setAttribute('aria-pressed','false');
     b.onclick=()=>{values[j]=k; for(const child of div.children)child.setAttribute('aria-pressed',child===b);refresh();};
     div.append(b);
   }
   box.append(div);
 }
 if(q.t==='order'){
   let order=shuffle(indices(q.steps.length));
   if(order.every((v,i)=>v===i))order.push(order.shift());
   const div=document.createElement('div');div.className='choices';
   box.insertAdjacentHTML('beforeend','<p>Tap the steps in order. Tap a step again to remove it.</p>');
   box.append(div);
   const selected=[];
   for(const k of order){
     const b=document.createElement('button');b.dataset.index=k;b.setAttribute('aria-pressed','false');
     b.innerHTML='<span>+</span>'+q.steps[k];
     b.onclick=()=>{
       const index=selected.indexOf(k);
       if(index<0)selected.push(k);else selected.splice(index,1);
       values.forEach((v,i)=>{values[i]=selected[i]??null;});
       for(const el of div.children){
         const n=selected.indexOf(+el.dataset.index);
         el.querySelector('span').textContent=n===-1?'+':n+1;
         el.setAttribute('aria-pressed',n>=0);
       }
       refresh();
     };
     div.append(b);
   }
 }else if(q.t==='match'){
   const opts=shuffle([...new Set(key)]);
   q.pairs.forEach(([label],j)=>{
     const slot=document.createElement('label');slot.className='pair';
     slot.innerHTML=`<b>${label}</b><select><option value="">Choose a match</option></select>`;
     const pick=slot.querySelector('select');
     for(const opt of opts)pick.add(new Option(opt,opt));
     pick.onchange=()=>{values[j]=pick.value||null;refresh();};
     box.append(slot);
   });
 }else if(q.t==='case'){
   box.insertAdjacentHTML('beforeend','<p class="passage">'+q.passage+'</p>');
   q.parts.forEach((part,j)=>{box.insertAdjacentHTML('beforeend','<h3>'+part.q+'</h3>');choice(part.o,j);});
 }else choice(options(q),0,q.t!=='tf');
}
