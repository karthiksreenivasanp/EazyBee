import { el, esc, screen, go } from './ui.js';
import { artHTML } from './hdart.js';
import { fsrs } from './models.js';

// A single surface shared by graded Recall and the independent practice book.
export function pageTurn(host, q, number, count, reveal) {
  host.className='flash paper-book';
  host.setAttribute('tabindex','0');
  host.setAttribute('role','button');
  const picture=artHTML(q.art||'cards',72,{animate:false});
  host.innerHTML='<div class="f-front"><small>Page '+number+' / '+count+'</small>'+picture+
    '<p>'+esc(q.q)+'</p><small>Think first · Tap or swipe to turn</small></div>'+
    '<div class="f-back"><small>'+esc(q.q)+'</small><b>'+esc(q.a)+'</b><small>Tap to return</small></div>';
  const [front,back]=host.children;
  let seen=false,down=null,ignoreUntil=0;
  function turn(on){
    host.classList.toggle('flipped',on);
    host.setAttribute('aria-pressed',String(on));
    front.setAttribute('aria-hidden',String(on));back.setAttribute('aria-hidden',String(!on));
    if(on && !seen){seen=true;reveal();}
  }
  const toggle=()=>turn(!host.classList.contains('flipped'));
  host.onclick=()=>{ if(Date.now()>ignoreUntil)toggle(); };
  host.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();toggle();}};
  host.onpointerdown=e=>{down=[e.clientX,e.clientY];};
  host.onpointercancel=()=>{down=null;};
  host.onpointerup=e=>{
    if(!down)return;
    const dx=e.clientX-down[0],dy=e.clientY-down[1];down=null;
    if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy)*1.5){
      ignoreUntil=Date.now()+500;turn(dx<0);
    }
  };
  turn(false);
  return ()=>turn(true);
}

export function bookSession(deck,student,scope='all'){
  const s=screen('recall',{title:'Science flipbook',backTo:'/home'});
  const key='eb.book.v1.'+student.id;
  let memo={};
  try { memo=JSON.parse(localStorage.getItem(key))||{}; } catch {}
  const due=id=>memo[id]?new Date(memo[id].due).getTime():0;
  const cards=deck.filter(x=>scope==='all'||x.lesson===scope).sort((a,b)=>due(a.id)-due(b.id));
  const now=Date.now();
  const ready=cards.filter(x=>due(x.id)<=now);
  const queue=(ready.length?ready:cards).slice(0,6);
  const heading=el('div','field-intro'),page=el('div','flash'),actions=el('div','field-controls');
  s.append(heading,page,actions);
  let pos=0,again=0;
  function button(label,fn,primary=false){
    const b=el('button','field-action'+(primary?' primary':''),esc(label));b.onclick=fn;return b;
  }
  function display(){
    const q=queue[pos];
    if(!q){
      heading.textContent=pos+' pages reviewed · '+again+' marked for another look';
      page.remove();
      actions.replaceChildren(button('Return to map',()=>go('/home'),true));return;
    }
    heading.textContent=q.title+' · '+(ready.length?'Practice':'Extra review');
    const reveal=pageTurn(page,q,pos+1,queue.length,()=>{
      const grades=['Again','Hard','Good','Easy'].map((label,i)=>{
        const next=fsrs(memo[q.id],i+1);
        return button(label+' · '+(i?next.days+'d':'10 min'),()=>{
          if(queue[pos]!==q)return;
          if(!i)again++;
          if(due(q.id)<=Date.now()||i===0)memo[q.id]=next;
          try{localStorage.setItem(key,JSON.stringify(memo));}catch{ s.append(el('p','fine','Practice stays in this session.')); }
          pos++;display();
        },i===2);
      });
      actions.replaceChildren(...grades);
    });
    actions.replaceChildren(button('Turn page',reveal,true),button('Study this idea',()=>go('/field/'+q.idea)));
  }
  display();
}
