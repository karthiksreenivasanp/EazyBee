import {avatars,roster,rosterKey,studentKey,changeStudent} from './students.js';
import {opening,landmark,valley} from './field.js';
import {emblem,garnish,burst} from './scenery.js';
import {cue} from './earcons.js';
import { teachers, teacher, selectTeacher } from './teachers.js';
import {connected,connect,disconnect,finishQuestion,tutor} from './sarvam.js';
import { workshops, workbench, workshopUI } from './workshops.js';
import { say, stop, listen } from './speech.js';
import { respond } from './mentor.js';
import { mount, release, react, quiet, showBoard } from './motion.js';
import { read, saveProgress } from './storage.js';
import {itemFor,promptFor,levelFor,phase,lessonReason,followUp} from './adaptive.js';
import { C, useBundle, concept, lesson } from '../content.js';
import { fresh, load, journey, sectionTasks, beginLesson, today, streak, begin, grade, answer, finish, nextPractice, recommendStep, due, cardGrade, deckFor } from './journey.js';
import { chapters, scenes, covers } from './book.js';
import { notes } from '../field-notes.js';
import { labs, model, animateModel } from './labs.js';
import { icon as I } from './icons.js';
import { exercise, correction } from './exercise.js';

const view=document.querySelector('#view'), nav=document.querySelector('nav'), dialog=document.querySelector('dialog');
const $=sel=>document.querySelector(sel);
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const current=()=>C.chapters[p.chapter-1], meta=()=>chapters[p.chapter-1];
const photo=(n,css='',id=covers[n-1])=>`<div class="photo ${id} ${css}" role="img" ${css==='wide'?'data-board="'+id+'"':''} aria-label="${scenes[id][0]}"></div>`;
const professor=(mood='welcome')=>`<button type="button" class="hexa ${mood}" data-board="${mood[0].toUpperCase()+mood.slice(1)}" data-act="hexa" aria-label="Tap Prof. ${teacher.name} for a reaction"></button>`;

const act=(key,label,css='',attrs='')=>`<button type="button" class="${css}" data-act="${key}" ${attrs}>${label}</button>`;
const round=(key,icon,label)=>act(key,I(icon),'round',`aria-label="${label}"`);
const bar=(n,max)=>`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuenow="${Math.min(n,max)}" aria-valuemax="${max}"><i style="width:${100*Math.min(1,n/max)}%"></i></div>`;
const foot=(key,label,disabled=false)=>`<footer>${act(key,label,'primary',disabled?'disabled':'')}</footer>`;
const header=(title,info='',back='back')=>`<header class="sub">${round(back,'back','Back')}<div><strong>${title}</strong><small>${info}</small></div></header>`;
const row=(key,symbol,title,sub='',color='gold',end=I('next',18))=>act(key,`<span class="tile ${color}">${symbol}</span><span><strong>${title}</strong><small>${sub}</small></span>${end}`,'row');
const tabs=[['learn','Learn'],['practice','Practice'],['talk','Talk'],['lab','Labs'],['progress','Progress']];
let dispose, p, section='learn', screen, events={}, exit, saved=true;
const path=()=>journey(p,current());
function save(){
  saved=saveProgress(p,studentKey(family.active));
}
function apply(){
  selectTeacher(p.teacher);
  document.documentElement.classList.toggle('reduced',p.reduced);
  document.documentElement.classList.toggle('large',p.large);
}
function ring(kind=true){if(p.sound)cue(kind);}
document.addEventListener('click',e=>{
  if(p&&e.target.closest('.choices button,.segments button,.lab-tabs button,nav button,.tray button'))ring('tap');
},true);
function paint(html,handlers={},back,tab){
  clearTimeout(splashTimer);
  if(dialog.open)dialog.close();
  release();
  dispose?.();dispose=null;stop();
  events=handlers; exit=back;
  screen=tab||'detail';
  if(tab)section=tab;
  nav.hidden=!tab;
  nav.innerHTML=tab?tabs.map(([id,label])=>id==='talk'?act('talk','<span>'+I('mic',24)+'</span>Talk','nav-talk'):act('tab-'+id,emblem(id,30)+label,'',id===tab?'aria-current="page"':'')).join(''):'';
  view.innerHTML=html;view.dataset.screen=tab||'detail';mount();
  view.scrollTop=0;view.focus({preventScroll:true});
}
function modal(title,body,handlers={}){
  dialog.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2>${round('dismiss','close','Close')}</div>${body}`;
  dialog.onclick=e=>{
    const key=e.target.closest('[data-act]')?.dataset.act;
    if(key==='dismiss')dialog.close();
    else handlers[key]?.();
  };
  dialog.showModal();
}
function goBack(){
  if(dialog.open)return dialog.close();
  if(exit)return exit();
  if(section!=='learn')return home();
  if(new URLSearchParams(location.search).get('from')==='welcome')return studentAccount?window.EBStudent.flush().then(ok=>{if(ok)location.replace('index.html?account=1');}):location.replace('index.html?account=1');
  window.Capacitor?.Plugins?.App?.minimizeApp();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(!b||b.disabled||b.closest('dialog'))return;
  const key=b.dataset.act;
  if(key==='skip-open')return dismissOpening();
  if(key==='talk')return talk(returnTab);
  if(key.startsWith('tab-'))return openTab(key.slice(4));
  if(key==='back')return goBack();
  if(key==='hexa'&&!events.hexa){
    const name=b.dataset.board;
    react(name==='Wink'?'Cheer':'Wink',b);ring();
    setTimeout(()=>{if(b.isConnected&&b.dataset.board===(name==='Wink'?'Cheer':'Wink'))react(name,b);},1950);
    return;
  }
  events[key]?.(b);
});
document.addEventListener('click',async event=>{
 const link=event.target.closest('a[href]');
 if(!link||!studentAccount||!window.EBStudent)return;
 event.preventDefault();
 if(await window.EBStudent.flush())location.assign(link.href);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&!switching)goBack();});
function openTab(tab){({learn:home,practice,lab:gallery,progress})[tab]();}
const returnTab=()=>openTab(section);
function change(n){p.chapter=n;save();home();}
let family, switching=false;
const learner=()=>family.people.find(k=>k.id===family.active);
const avatar=(who=learner().avatar,pose='')=>`<span aria-hidden="true" class="kid kid-${who}" ${pose?'data-board="'+who+pose+'"':''}></span>`;
const studentChip=()=>act('students',avatar(),'student-chip','aria-label="Switch student, '+escape(learner().name)+'"');
// A single compact student header for the switcher and the progress view.
function identity(progress=false){
 const person=learner(),tag=progress?'h1':'h2';
 const control=progress?act('students','Switch '+I('down',14),'edit-link','aria-label="Switch student"'):
   act('edit','Edit '+I('next',14),'edit-link','aria-label="Edit character"');
 return `<section class="identity${progress?' profile-banner':''}">${avatar(person.avatar,'Hi')}
   <div><small>${progress?'My progress':'My character'}</small><${tag}>${escape(person.name)}</${tag}></div>${control}</section>`;
}
const countLabel=n=>n>=10000?new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n):String(n);
async function switchStudent(next){
  if(switching)return;
  switching=true;
  try{
    const changed=family.active!==next.active;
    if(changed){
      disconnect();stop();
      view.inert=true;
      p=load(await read(studentKey(next.active)));
    }
    family=next;
    saved=saveProgress(family,rosterKey);
    apply();view.inert=false;home();
  }finally{switching=false;view.inert=false;}
}
function students(back=home){
 const handlers={add:()=>customise(null,back),edit:()=>customise(learner(),back)};
 const rows=family.people.map((student,i)=>{
   const {id,avatar:who,name}=student;
   const active=id===family.active;
   handlers['switch'+i]=()=>active?back():switchStudent({...family,active:id});
   return act('switch'+i,`${avatar(who)}<span><strong>${escape(name)}</strong><small>${active?'Learning now':'Switch student'}</small></span>${I(active?'check':'next',20)}`,'student-row','aria-pressed="'+active+'"');
 }).join('');
 paint(header('Students',studentAccount?'My account':'On this device')+`<div class="page profiles">
   ${identity()}
   <h2>Who’s learning?</h2>${rows}
   <p class="caption">Each student has their own teacher, goals and lesson history. Anyone using this account can open these profiles.</p>
   </div>`+foot('add','+ Add a student'),handlers,back);
}
function customise(person,back){
 let who=person?.avatar||avatars.find(id=>!family.people.some(k=>k.avatar===id))||avatars[family.people.length%avatars.length];
 const cancel=()=>students(back);
 const suggested=person?.name||who;
 const handlers={saveKid:()=>{
   const input=$('#nickname');
   const nickname=input.value.trim()||who;
   if(family.people.some(k=>k.id!==person?.id&&k.name.toLocaleLowerCase()===nickname.toLocaleLowerCase())){
     $('.name-note').textContent='That nickname is taken here. Choose a different one.';
     input.focus();return;
   }
   switchStudent(changeStudent(family,person?.id,nickname,who));
 }};
 const picks=avatars.map((name,i)=>{
   handlers['kid'+i]=()=>{
     const input=$('#nickname');
     if(!person&&input.value===who)input.value=name;
     who=name;
     for(const b of view.querySelectorAll('.kid-option'))b.setAttribute('aria-pressed',String(b.dataset.act==='kid'+i));
     const face=$('.featured-kid .kid');
     face.className='kid kid-'+name;showBoard(face,who+'Hi');ring('tap');
   };
   return act('kid'+i,avatar(name)+'<b>'+name+'</b>','kid-option','aria-pressed="'+(who===name)+'"');
 }).join('');
 paint(header(person?'Edit character':'New student','Choose a character and nickname')+`<div class="page customise">
   <div class="name-entry">
     <div class="featured-kid">${avatar(who,'Hi')}</div>
     <label for="nickname">Nickname<input id="nickname" autocomplete="off" maxlength="18" value="${escape(suggested)}" aria-describedby="nickname-note" placeholder="Use a nickname"></label>
   </div>
   <small aria-live="polite" id="nickname-note" class="name-note">Use a nickname everyone here can see.</small>
   <h2>Choose a character</h2><div class="kid-picker">${picks}</div>
   </div>`+foot('saveKid',person?'Save character':'Start learning'),handlers,cancel);
 $('#nickname').onkeydown=e=>{if(e.key==='Enter')handlers.saveKid();};
}


let splashTimer;
function dismissOpening(){
  const opening=$('#opening');
  if(!opening)return;
  clearTimeout(splashTimer);
  opening.remove();
  release();mount();
}
function playOpening(){
  if(quiet())return;
  view.insertAdjacentHTML('beforeend',opening());
  mount();
  splashTimer=setTimeout(dismissOpening,3090);
}
function home(){
  const c=current(),m=meta(),stops=path(),count=stops.filter(x=>x.done).length;
  const plan=recommendStep(p);
  const first=stops.findIndex(x=>!x.locked&&!x.done);
  const focus=plan.kind==='path'?plan.index:Math.max(0,first);
  const handlers={students:()=>students(home),teachers:()=>faculty(home),choose:chooser,guide,stats:progress,settings,
    practice,advance:()=>change(plan.chapter),resume:resumeRound,review:()=>plan.cards?cards(plan.ids):start('practice',plan.ids,plan.kind==='due'||plan.kind==='review'?'scheduled':'mix')};
  const positions=[50,34,26,34,50,66];
  const trail=stops.map((stop,i)=>{
    const active=i===focus&&plan.kind==='path', left=positions[i],flipped=left>50;
    const title=stop.kind==='lab'?m.lab:stop.title;
    const info=stop.kind==='lab'?'Field lab':(stop.kind==='boss'?'':'Lesson '+(i+1)+' · ')+(stop.total||stop.ids.length)+' questions';
    const icon=stop.done?I('check',30):stop.kind==='lab'?emblem('lab',34):stop.kind==='boss'?emblem('trophy',34):I(stop.locked?'lock':'star',31);
    handlers['node'+i]=()=>{
      if(stop.locked)return modal('One step at a time',`<p>Get at least 60% on ${stop.kind==='boss'?'each lesson in this chapter':stops[i-1].title} to open ${title}.</p>${act('next','Go to the next lesson','primary')}`,{next:()=>handlers['node'+stops.findIndex(x=>x.kind==='lesson'&&!x.done)]()});
      if(stop.kind==='lab')return lab(c.no,home);
      if(p.resume?.id===stop.id)return resumeRound();
      if(stop.kind==='boss')return start(stop.id,stop.ids);
      intro(stop);
    };
    if(active)handlers['next-up']=handlers['node'+i];
    const cls=stop.done?'done':active?'active':stop.locked?'locked':'available';
    const connector=i===stops.length-1?'':`<svg class="thread" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${left} 0 C${left} 57 ${positions[i+1]} 43 ${positions[i+1]} 100"/></svg>`;
    const actor=i===1?`<div class="hero">${professor()}${act('teachers',teacher.name+I('down',12),'swap','aria-label="Change Prof. '+teacher.name+'"')}</div>`:i===3?'<div class="path-prop">'+emblem(['compass','plant','book','compass','book','lab','lab','lab','lab','plant','plant','compass'][c.no-1],57)+'</div>':'';
    const label=`<span class="coin">${icon}</span><span class="copy"><small>${stop.done?'Completed':info}</small><strong>${title} ${stop.locked?I('lock',13):''}</strong></span>`;
    return `<div class="station ${cls} ${flipped?'reverse':''}" style="--x:${left}%">${connector}${actor}
      ${act('node'+i,label,'station-link','aria-label="'+escape(title)+(stop.locked?', locked':active?', start':stop.done?', completed':'')+'"')}
      ${active?act('next-up',p.best[stop.id]!=null?'Retry':stop.kind==='lab'?'Try':'Start','flag'):''}
      </div>`;
  }).join('');
  let extra='';
  if(plan.kind!=='path'){
    const n=plan.ids?.length;
    const text=plan.kind==='review'?'Review '+n+(plan.cards?' flashcard':' question')+(n===1?'':'s'):plan.kind==='resume'?'Resume '+(C.lessons.get(p.resume.id)?.title||(p.resume.id==='practice'?'practice':'challenge')):plan.kind==='advance'?'Continue to Chapter '+plan.chapter:'Choose practice';
    extra=act(plan.kind,I('play',16)+text+I('arrow',17),'path-resume');
  }
  const next=chapters[c.no%chapters.length];
  handlers.browse=()=>change(next.no);
  paint(`<header class="top">
    ${act('choose',emblem('book',23)+' Class 6 '+I('down',15),'course-select','aria-label="Choose a chapter"')}
    ${act('stats',I('flame',19)+countLabel(streak(p)),'tally','aria-label="Streak, '+streak(p)+' days"')}
    ${act('stats',I('bolt',18)+countLabel(p.xp)+' XP','tally','aria-label="'+p.xp+' XP"')}${studentChip()}${round('settings','settings','Settings')}
   </header>
   <div class="page learn club honey-path">
    <section class="chapter-line">
     ${act('choose',`<span><small>Chapter ${c.no} of 12 ${I('down',14)}</small><strong>${m.title}</strong></span>`,'chapter-name')}
     ${act('guide',I('book',26),'guide-small','aria-label="Chapter guidebook"')}
     <div class="chapter-meter">${bar(count,stops.length)}<small>${count} / ${stops.length}</small></div>
    </section>
    ${saved?'':'<p role="alert">Storage is unavailable. Progress lasts only in this window.</p>'}
    <section class="route" aria-label="Lesson path">${extra}<div class="track">${trail}</div></section>
    ${act('browse',`<span>Chapter ${next.no}</span>${next.title} ${I('next',14)}`,'trail-next')}
    </div>`,handlers,null,'learn');
}
function chooser(){
  const handlers={};
  paint(header('Class 6 Science','NCERT · Curiosity')+'<div class="page"><h1>Chapters</h1><label class="find-topic"><input type="search" placeholder="Search for a chapter or topic" aria-label="Search for a chapter or topic"></label><small class="match-count" role="status">12 chapters</small>'+
   chapters.map(m=>{
     const path=journey(p,C.chapters[m.no-1]);handlers[m.no]=()=>change(m.no);
     return row(m.no,photo(m.no),m.title,'Chapter '+m.no+' · '+path.filter(x=>x.done).length+' of '+path.length+' complete','photo-tile',m.no===p.chapter?I('check'):I('next',17));
   }).join('')+'</div>',handlers,home);
  const options=[...view.querySelectorAll('.row')];
  const texts=chapters.map((m,i)=>[m.no,m.title,m.lab,workshops[m.no]?.name,...C.chapters[i].sections.flatMap(s=>[s.title,...s.concepts.map(k=>k.name+' '+k.sum)])].join(' ').toLowerCase());
  $('.find-topic input').oninput=e=>{
    const q=e.target.value.toLowerCase().trim().replace(/^ch(?:apter)?\s*/,v=>v.length>2?'':v);
    let count=0;
    options.forEach((el,i)=>{
      el.hidden=q&&/^\d+$/.test(q)?i+1!==Number(q):!q.split(/\s+/).every(word=>texts[i].includes(word));
      if(!el.hidden)count++;
    });
    $('.match-count').textContent=count?count+' chapter'+(count===1?'':'s'):'No match. Try magnets, water or seeds.';
  };
}
function guide(){
 const m=meta(), c=current();
 paint(header('Guidebook','Chapter '+c.no)+`<div class="page"><h1>${m.title}</h1>${photo(c.no,'wide')}
   <p>${scenes[covers[c.no-1]][1]}</p>${c.sections.map((s,i)=>`<section class="notes"><small>Lesson ${i+1}</small><h2>${s.title}</h2>${s.concepts.map(k=>`<details><summary>${k.name}</summary><p>${k.sum}</p><strong>Try explaining</strong><p>${notes[k.id][0]}</p><details><summary>See an example</summary><p>${notes[k.id][1]}</p></details></details>`).join('')}</section>`).join('')}</div>`,{},home);
}
function intro(node){
  const s=lesson(node.id), m=meta(), tasks=sectionTasks(s);
  paint(header('Lesson '+(node.idx+1),'Chapter '+m.no)+`<div class="page intro"><h1>${s.title}</h1>
    <small class="task-count">${tasks.ideas} ideas · ${node.total} questions · ${tasks.cards.length} flashcards</small>
    ${photo(m.no,'wide',s.id)}<p class="caption">${scenes[s.id][0]}</p>
    <div class="tip">${professor()}<b>${scenes[s.id][1]}</b></div>
    <div class="lesson-controls">${act('explain',I('sound',18)+' Explain','ask-link')}${act('discuss',I('mic',18)+' Ask Prof. '+teacher.name,'ask-link')}</div><small class="voice-status"></small>
    ${s.concepts.map(k=>`<section class="idea"><h3>${k.name}</h3><p>${k.sum}</p><details><summary>See how</summary><p>${k.teach.join(' ')}</p></details></section>`).join('')}
    <h2>More practice</h2>
    ${row('concepts',I('bulb'),'Check each idea',tasks.checks.length+' short questions','mint')}
    ${row('recall',I('cards'),'Remember it',tasks.cards.length+' flashcards','sky')}
   </div>`+foot('go','Try '+node.total+' questions '+I('arrow')), {explain:b=>{
      if(b.dataset.active){stop();b.innerHTML=I('sound',18)+' Explain';delete b.dataset.active;react('Welcome');$('.voice-status').textContent='';return;}
      say(s.concepts.map(k=>k.sum).join(' '),status=>{
        react(status==='Speaking'?'Explain':'Welcome');
        $('.voice-status').textContent=status==='Ready'?'':status;
        if(['Preparing voice','Speaking'].includes(status)){b.dataset.active='1';b.innerHTML=I('close',18)+' Stop';}
        else{delete b.dataset.active;b.innerHTML=I('sound',18)+' Explain';}
      });
    },discuss:()=>talk(()=>intro(node),s.concepts[0].id),go:()=>start(node.id,node.ids),recall:()=>cards(tasks.cards,0,false,()=>intro(node)),concepts:()=>start('practice',tasks.checks)}, home);
}
function providers(done){
 if(globalThis.__EB_ANDROID__||globalThis.__EB_PAGES__)return;
 if(connected()){disconnect();done();return;}
 modal('Set up live voice',`<p>For an adult’s private test device. Live voice sends audio, typed questions and relevant notes to an online speech and tutoring service. Usage may cost money. Avoid personal information.</p>
 <label class="provider-label">Voice access key<input type="password" spellcheck="false" autocomplete="off" autocapitalize="none" data-token></label>
 <small>The key stays in memory for up to 30 minutes. Reload or disconnect to clear it. Use a dedicated, limited key. Never share it with a class.</small>
 ${act('enable','Enable live voice','primary')}${act('dismiss','Keep device mode','secondary')}`,{enable:()=>{
    const field=dialog.querySelector('[data-token]');
    if(field.value.trim().length<10){field.focus();return;}
    connect(field.value);field.value='';dialog.close();done();
 }});
 dialog.addEventListener('close',()=>{const field=dialog.querySelector('[data-token]');if(field)field.value='';},{once:true});
}
function faculty(back){
 const actions={};
 function audition(id){
   release();
   for(const entry of view.querySelectorAll('.cast-member')){
     const face=entry.querySelector('.portrait');
     const chosen=entry.dataset.who===id;
     entry.classList.toggle('preview',chosen);
     if(chosen)face.dataset.board='Explain';else delete face.dataset.board;
   }
   mount();
 }
 const options=teachers.map(t=>{
   const current=t.id===teacher.id;
   actions['pick-'+t.id]=()=>{p.teacher=t.id;selectTeacher(t.id);save();back();};
   actions['voice-'+t.id]=()=>{
     const note=$('.audition');
     note.textContent=t.greeting;
     audition(t.id);
     say(t.greeting,s=>{
       if(s!=='Speaking'&&s!=='Preparing voice'){
         audition(null);
         if(s!=='Ready')note.textContent=s;
       }
     },t);
   };
   return `<div class="cast-member ${current?'picked':''}" data-who="${t.id}">
     ${act('pick-'+t.id,'<span data-offset="'+t.offset+'" class="portrait '+t.id+'"></span><span><strong>Prof. '+t.name+'</strong><small>'+t.style+'</small><b>'+(current?'Your teacher':'Choose '+t.name)+'</b></span>','choose-teacher','aria-pressed="'+current+'"')}
     ${act('voice-'+t.id,I('sound',23),'preview-voice','aria-label="Hear Prof. '+t.name+'"')}
    </div>`;
 }).join('');
 paint(header('Choose your teacher','Class 6 Science')+`<div class="page roster"><h1>Who’s teaching today?</h1>
 <p>Listen first, then tap a teacher to choose them.</p>
 ${options}<p class="audition" role="status">You can switch at any time. Your progress stays with you.</p></div>`,actions,back);
}
function talk(back=home,topic){
 const chapter=topic?C.lessons.get(concept(topic).lesson).ch:current();
 let last=topic,turn=0,busy=false,serial=0,recording=false;
 const first=topic?concept(topic):chapter.sections[0].concepts[0];
 const intro=topic?'Let’s explore '+first.name.toLowerCase()+'. Ask me a question or try an example.':teacher.greeting;
 const suggested=topic?['Tell me more','Give me an example']:['Why does a cold glass get drops?','How do magnets repel?'];
 const action=(n,q)=>act('ask'+n,escape(q),'ask-chip');
 const probe=()=>act('probe',I('play',14)+' Try two questions','ask-chip probe');
 const handlers={probe:()=>{cancel();start('practice',followUp(p,last));},teachers:()=>faculty(()=>talk(back,topic)),provider:()=>{cancel();providers(()=>talk(back,topic));},mic:()=>recording?finishQuestion():busy?cancel():listen(answer,status),read:()=>busy?cancel():readAloud(),hexa:()=>busy?cancel():readAloud()};
 paint(header('Talk to Prof. '+teacher.name,connected()?'Live voice · English':'Class 6 Science · English').replace('</header>',act('teachers','Switch '+I('down',15),'switch-teacher')+'</header>')+`<div class="page talk">
   <div class="studio field-scene">${valley()}<div class="desk-props">${emblem(teacher.id==='flora'?'plant':teacher.id==='orbit'?'compass':'book',56)}${emblem(teacher.id==='jay'?'compass':'lab',55)}</div>${professor()}<span aria-hidden="true">✦</span><span aria-hidden="true">✦</span></div>
   <div class="dialogue"><small class="asked" hidden></small><div class="spoken" aria-live="polite">${escape(intro)}</div>
    <div class="meta"><small class="page-ref">Class 6 · Curiosity</small>${act('read',I('sound',20)+' Listen','say-again')}</div></div>
   <div class="ask-options">${suggested.map((q,i)=>action(i,q)).join('')}${topic?probe():''}</div>
   <form class="ask-form"><input aria-label="Type a science question" placeholder="Type a question…" autocomplete="off" maxlength="160" required><button aria-label="Ask question" type="submit">${I('arrow')}</button></form>
   <small class="voice-status" role="status">Ready</small>
   ${!globalThis.__EB_SCHOOL__&&connected()?act('provider','Turn off live voice','provider'):''}
   <small class="privacy">${connected()?'Questions and recordings go online. Tap Send when finished, up to 12 seconds. Check answers against your book.':'Answers use Class 6 notes. Device voice input may send audio online.'} Avoid personal details. Topics may be saved to guide future practice.</small>
 </div>`+foot('mic',I('mic')+' Tap to talk'),handlers,back);
 const input=$('.ask-form input'),line=$('.spoken'),mic=$('[data-act=mic]'),read=$('.say-again');
 function status(s){
   recording=s==='Recording';
   busy=['Listening','Speaking','Preparing voice','Recording','Transcribing','Thinking'].includes(s);
   $('.voice-status').textContent=s;
   react(s==='Speaking'?'Explain':busy?'Focus':'Welcome');
   $('.studio').classList.toggle('active-voice',busy);
   mic.innerHTML=recording?I('arrow')+' Send question':busy?I('close')+' Stop':I('mic')+' Tap to talk';
   read.innerHTML=busy?'Stop':I('sound',20)+' Listen';
 }
 function cancel(){serial++;stop();status('Ready');}
 function readAloud(){say(line.textContent,status);}
 async function answer(question){
   if(!question.trim())return;
   const n=++serial;
   stop();
   const reply=respond(question,last,turn);
   let tag='';
   if(connected()&&(reply.id||globalThis.__EB_SCHOOL__)){
     status('Thinking');
     input.value='';input.blur();
     $('.asked').textContent=question;$('.asked').hidden=false;
     try{
       reply.text=await tutor(question,concept(reply.id)||concept(last)||concept(first.id),reply.text);
       tag=' · Live';
     }catch{
       if(serial!==n)return;
       if(globalThis.__EB_SCHOOL__){
         input.value=question;
         line.textContent='I couldn’t connect. Please send your question again.';
         status('Try again');return;
       }
       tag=' · Course notes';
     }
     if(serial!==n)return;
   }
   if(reply.id){last=reply.id;turn=reply.step;}
   const asked=$('.asked');asked.textContent=question;asked.hidden=false;
   line.textContent=reply.text;$('.page-ref').textContent=(reply.page||'Class 6 · Curiosity')+tag;
   input.value='';input.blur();
   if(reply.id){suggested[0]='Tell me more';suggested[1]='Give me an example';}
   else{suggested[0]='What is evaporation?';suggested[1]='What is filtration?';}
   $('.ask-options').innerHTML=suggested.map((q,i)=>action(i,q)).join('')+(reply.id?probe():'');
   view.scrollTop=0;
   readAloud();
 }
 suggested.forEach((_,i)=>handlers['ask'+i]=()=>answer(suggested[i]));
 $('.ask-form').onsubmit=e=>{e.preventDefault();answer(input.value);};
 function visibility(){if(document.hidden&&busy&&(connected()||$('.voice-status').textContent!=='Listening'))cancel();}
 document.addEventListener('visibilitychange',visibility);
 dispose=()=>{serial++;stop();document.removeEventListener('visibilitychange',visibility);};
}
function workshop(ch,back=gallery){
 const lab=workshops[ch];
 const handlers={again:()=>workshop(ch,back),done:back};
 paint(header(lab.name,'Chapter '+ch+' · Drag and drop')+`<div class="page bench"><div class="bench-count"><small>Drag or tap</small>${bar(0,lab.items.length)}<b class="done-count">0 / 4</b></div>
   ${workbench(ch)}
   <div class="tip advice">${professor()}<div><b class="response" aria-live="polite">Drag an object to your prediction. Tap me for a clue.</b><small class="voice-status"></small></div><button class="listen-why" aria-label="Listen to explanation">${I('sound',20)}</button></div>
   </div><footer>${act('again',I('repeat',19)+' Restart','restart')}${act('done','Finish','primary','disabled')}</footer>`,handlers,back);
 const clean=workshopUI(ch,view,mood=>{
   stop();$('.voice-status').textContent='';react(mood);
   if(['Think','Cheer'].includes(mood))ring(mood==='Cheer'?(ch===6?'splash':true):false);
 },()=>{$('[data-act="done"]').disabled=false;},text=>{
   say(text,s=>{react(s==='Speaking'?'Explain':'Welcome');$('.voice-status').textContent=s==='Ready'?'':s;});
 },showBoard);
 dispose=()=>{clean();stop();};
}


function gallery(filter='all'){
 const back=()=>gallery(filter);
 const m=meta(),handlers={all:()=>gallery(),hands:()=>gallery('hands'),demos:()=>gallery('demos')};
 const tabs=[['all','For you'],['hands','Drag & drop'],['demos','Experiments']];
 const feature=filter==='all';
 const labCard=x=>{
   handlers[x.no]=()=>lab(x.no,back);
   return act(x.no,photo(x.no)+'<small>Chapter '+x.no+(p.labs['c'+x.no]?' · Done':'')+'</small><strong>'+x.lab+'</strong>','lab-card');
 };
 const hands=[6,4,9].sort((a,b)=>Number(b===m.no)-Number(a===m.no));
 const menu=hands.map(ch=>{
   const l=workshops[ch];handlers['work'+ch]=()=>workshop(ch,back);
   return filter==='hands'?row('work'+ch,photo(ch,'',l.scene),l.name,'Ch '+ch+' · '+l.prompt,'photo-tile'):
     act('work'+ch,photo(ch,'',l.scene)+'<strong>'+l.name+'</strong><small>Ch '+ch+'</small>','lab-card');
 }).join('');
 handlers[m.no]=()=>lab(m.no,back);
 const unfinished=chapters.filter(x=>!feature||x.no!==m.no);
 if(feature)unfinished.sort((a,b)=>Number(!!p.labs['c'+a.no])-Number(!!p.labs['c'+b.no]));
 paint(`<div class="page lab-menu"><div class="heading"><small>Class 6 Science</small><h1>Field labs</h1>${garnish('lab')}</div>
 ${(globalThis.__EB_PAGES__||globalThis.__EB_ANDROID__)?'<a class="secondary" style="margin:0 0 16px;color:#066b5b" href="'+(globalThis.__EB_ANDROID__?'experiment.html':'../')+'">Compare sand and sugar with Mira →</a>':''}
 <div class="lab-tabs">${tabs.map(([k,t])=>act(k,t,'','aria-pressed="'+(k===filter)+'"')).join('')}</div>
 ${feature?act(m.no,photo(m.no)+'<span><small>Your chapter · '+m.no+'</small><strong>'+m.lab+'</strong><small>'+labs[m.no-1][0]+'</small></span>'+I('next',19),'current-lab'):''}
 ${feature?'<div class="special"><small>Drag & drop</small>'+menu+'</div>':filter==='hands'?menu:''}
 ${filter==='hands'?'':(feature?'<h2>More experiments</h2>':'')+'<div class="grid">'+unfinished.map(labCard).join('')+'</div>'}
 </div>`,handlers,null,'lab');
}
function lab(no,back){
 const m=chapters[no-1], [question,choices,observations]=labs[no-1];
 const visited=new Set();
 let currentIndex=0,tour=false,timer,token=0;
 const play=()=>I('play',16)+' Explain';
 const handlers={finish:()=>{p.labs['c'+no]=true;save();ring();back();},
   demo:()=>{if(tour){pause();return;}tour=true;show(0);},
   work:()=>workshop(no,()=>lab(no,back)),
   hexa:()=>{pause();narrate(false);}
 };
 paint(header(m.lab,'Chapter '+m.no+' · Field lab')+`<div class="page experiment"><div class="bench-count"><small>Predict, then try it</small>${act('demo',play(),'play-lab')}</div>
 <h2>${question}</h2><div class="stage"></div>
 <div class="segments">${choices.map((label,i)=>{handlers[i]=()=>{pause();show(i);};return act(i,label);}).join('')}</div>
 <div class="tip lab-note">${professor()}<div><b role="status" class="finding"></b><small class="voice-status"></small></div></div>
 <small class="explored"></small>
 ${workshops[no]?act('work','Drag & drop · '+workshops[no].name+I('next',16),'secondary'):''}</div>`+foot('finish','Try each setting',true),handlers,back);
 function pause(){
   tour=false;stop();clearTimeout(timer);token++;
   $('[data-act="demo"]').innerHTML=play();
   $('.voice-status').textContent='';react('Welcome');
 }
 function narrate(advance){
   const stamp=++token;
   const time=performance.now();
   say(observations[currentIndex],status=>{
     if(stamp!==token)return;
     react(status==='Speaking'?'Explain':'Welcome');
     $('.voice-status').textContent=status==='Ready'?'':status;
     if(['Preparing voice','Speaking'].includes(status)||!advance)return;
     const duration=Math.max(5600,observations[currentIndex].split(' ').length*340);
     timer=setTimeout(()=>{
       if(stamp!==token)return;
       if(currentIndex+1<choices.length)show(currentIndex+1);
       else{pause();react('Cheer');}
     },Math.max(850,duration-(performance.now()-time)));
   });
 }
 function show(index){
   const previous=currentIndex;currentIndex=index;
   visited.add(index);
   $('.stage').innerHTML=model(no,index);
   if(!quiet())animateModel($('.model'),no,index,previous);
   [...view.querySelectorAll('.segments button')].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)));
   $('.finding').textContent=observations[index];
   $('.explored').textContent='Model · '+visited.size+' of '+choices.length+' settings explored';
   if(visited.size===choices.length){
     const finish=$('[data-act="finish"]');finish.disabled=false;finish.innerHTML='Finish lab '+I('check');
   }
   if(tour){$('[data-act="demo"]').innerHTML=I('close',17)+' Stop';narrate(true);}
   else react(index?'Focus':'Welcome');
 }
 const hidden=()=>{if(document.hidden)pause();};
 document.addEventListener('visibilitychange',hidden);
 dispose=()=>{token++;stop();clearTimeout(timer);document.removeEventListener('visibilitychange',hidden);};
 show(0);
}

function start(id,ids,mode='mix'){
  if(!ids.length)return;
  const launch=()=>{
    p.resume=C.lessons.has(id)?beginLesson(p,id):begin(id,ids,mode);p.resume.from=section;
    save();resumeRound();
  };
  if(p.resume)return modal('Replace saved round?',`<p>Checked answers stay in your practice history. Starting a new round replaces your saved spot.</p>${act('resume','Keep going','primary')}${act('replace','Start a new round','secondary')}`,{replace:launch,resume:resumeRound});
  launch();
}
function roundProgress(run){
  const {review,index,total}=phase(run);
  const current=index+Number(!!run.feedback);
  return `<div class="phase-meter ${review?'is-review':''}">${review?'<small>Review</small>':''}${bar(current,total)}<b>${index+1}/${total}</b></div>`;
}
function resumeRound(){
  const run=p.resume;
  section=run.from||'learn';
  if(run.feedback)return feedback();
  const id=run.queue[run.index],item=itemFor(id),q=promptFor(id),retry=run.index>=run.size;
  const started=Date.now();
  const label=run.diagnostic?'Find your starting point':lessonReason(run)||(run.id==='practice'?'Personal practice':item.kind==='boss'?'Chapter challenge':lesson(item.sec).title);
  function hint(b){
    run.hint=true;save();b.disabled=true;
    const clue=q.hint||concept(item.concept).sum;
    b.insertAdjacentHTML('afterend','<p class="passage" role="status">'+clue+'</p>');
    b.nextElementSibling.scrollIntoView({block:'nearest'});
  }
  paint(`<header class="quizbar">${round('back','close','Pause round')}${roundProgress(run)}${round('audio',p.sound?'sound':'mute','Toggle sound')}</header>
    <div class="page question"><div class="asker">${professor('think')}<div class="round-label">${label}</div></div>
    <div id="exercise"></div>${act('hint',I('bulb',20)+' Show a hint','hint')}</div>${foot('check','Check answer',true)}`,
    {hint,audio:b=>{p.sound=!p.sound;save();b.innerHTML=I(p.sound?'sound':'mute');ring();}},
    ()=>modal('Take a break?',`<p>${saved?'Your spot and checked answers are saved here.':'Your spot is kept while this window is open.'}</p>${act('dismiss','Keep learning','primary')}${act('leave','Leave round','secondary')}`,{leave:returnTab}));
  exercise(q,$('#exercise'),$('[data-act="check"]'),values=>{
    const ok=grade(q,values);
    const now=Date.now();
    answer(p,run,ok,!!run.hint,now,now-started);
    run.feedback={id,ok,retry,wrong:!ok&&q.misconceptions?q.misconceptions[values[0]]:null};run.hint=false;save();ring(ok);feedback();
  });
  if(run.hint)hint($('[data-act="hint"]'));
}
function feedback(){
  const run=p.resume,{id,ok,retry}=run.feedback, q=promptFor(id);
  const toReview=run.index===run.size&&run.queue.length>run.size;
  const prompt=q.t==='ar'?q.A:q.t==='case'?q.passage:q.q;
  paint(`<header class="quizbar">${round('back','close','Save and exit')}${roundProgress(run)}</header>
   <div class="page feedback answer-result ${ok?'good':'fix'}"><div class="reward-sky">${ok?burst():''}${professor(ok?'cheer':'think')}</div><h1>${ok?(retry?'You fixed it!':'That’s right!'):'Let’s look again'}</h1>
    <p>${prompt}</p><section class="explain"><small>${I(ok?'check':'repeat',18)} Correct answer</small><h3>${correction(q)}</h3>${run.feedback.wrong?'<p class="picked-answer">You chose “'+escape(run.feedback.wrong)+'”</p>':''}<p>${q.why}</p>${act('reason',I('sound',17)+' Explain why','why-button')}<small class="voice-status" role="status"></small></section>
    ${toReview?'<p class="review-note">Main questions complete. Review '+(run.queue.length-run.size)+(run.queue.length-run.size===1?' idea':' ideas')+' separately. Your first score stays the same.</p>':ok?'':`<p class="caption">${retry||run.adaptive||run.mode||run.diagnostic?'Saved for later practice.':'We’ll save this idea for practice.'}</p>`}</div>`+
   foot('continue',toReview?'Start review '+I('arrow'):run.index===run.queue.length?'See results':'Continue '+I('arrow')),
   {reason:b=>{
     const idle=ok?'Cheer':'Think';
     const note=$('.voice-status');
     const set=active=>{
       b.setAttribute('aria-pressed',String(active));
       b.innerHTML=active?I('close',17)+' Stop':I('sound',17)+' Explain why';
     };
     if(b.getAttribute('aria-pressed')==='true'){
       stop();set(false);note.textContent='';react(idle);return;
     }
     say(q.why,state=>{
       set(state==='Preparing voice'||state==='Speaking');
       react(state==='Speaking'?'Explain':idle);
       note.textContent=['Ready','Speaking'].includes(state)?'':state;
     });
   },continue:()=>{
     delete run.feedback;
     if(run.index===run.queue.length){
       finish(p,run);
       if(run.diagnostic){
         const idea=run.missed[0]||run.queue[run.size-1];
         p.chapter=C.chapters.find(ch=>ch.sections.some(s=>s.id===itemFor(idea).sec))?.no||1;
       }
       delete p.resume;save();results(run);
     }else{save();resumeRound();}
   }},returnTab);
}
function results(run){
  const practiceRound=run.id==='practice';
  const pass=run.finished.passed;
  const prompt=run.diagnostic?'Try Chapter '+p.chapter:practiceRound?'Practice complete':pass?C.lessons.has(run.id)?'Lesson complete!':'Chapter cleared!':'Good effort!';
  const goal=p.days[today()]||0;
  const follow=pass&&C.lessons.has(run.id)?sectionTasks(lesson(run.id)):null;
  const focus=run.missed.length?itemFor(run.missed[0]).concept:null;
  const footnote=run.diagnostic?chapters[p.chapter-1].title+(focus?' · Let’s revisit '+concept(focus).name+'.':' · You got all three. Try an experiment next!'):practiceRound?'You can find your next review in Practice.':pass?(studentAccount?'Your practice counts toward your daily goal.':'Your progress is saved on this device.'):'Score 60% on the first try to pass. Take another look at the guidebook.';
  ring('reward');
  paint(`<div class="page results finish-page"><div class="reward-sky">${burst()}${avatar(learner().avatar,'Win')}${professor('cheer')}</div>
    <small class="well-done">${escape(learner().name)} · Prof. ${teacher.name}</small><h1>${prompt}</h1>
    <div class="scores"><div><small>First try</small><strong>${run.right}/${run.size}</strong></div><div><small>${run.missed.length&&run.queue.length>run.size?'Review':'Accuracy'}</small><strong>${run.missed.length&&run.queue.length>run.size?run.fixed+'/'+(run.queue.length-run.size):Math.round(run.right/run.size*100)+'%'}</strong></div><div><small>Earned</small><strong>+${run.xp} XP</strong></div></div>
    <section class="panel"><div class="section-head"><b>Daily goal</b><b>${goal} / ${p.goal}</b></div>${bar(goal,p.goal)}<p>${goal>=p.goal?'Goal reached. A good time for a break!':'Every finished round counts.'}</p></section>
    <p>${saved?footnote:'Progress will last only while this page stays open.'}</p>
    ${follow?act('recall',I('cards')+' Review '+follow.cards.length+' flashcards','secondary'):''}
    ${focus?act('retry','Practise '+escape(concept(focus).name)+I('next',16),'secondary'):''}</div>`+foot('done',run.diagnostic?'Explore Chapter '+p.chapter:practiceRound&&section==='practice'?'Back to practice':'Back to path'),
    {done:returnTab,recall:()=>cards(follow.cards,0,false,returnTab),retry:()=>start('practice',followUp(p,focus))},returnTab);
}
function practice(){
 const plan=nextPractice(p),ready=due(p).filter(id=>itemFor(id).kind==='card');
 const deck=deckFor(p,current());
 const handlers={go:()=>p.resume?resumeRound():start('practice',plan.ids,plan.kind==='due'||plan.kind==='review'?'scheduled':'mix'),missed:()=>start('practice',p.errors.slice(0,5),'mistakes'),cards:()=>cards(deck.slice(0,5)),resume:resumeRound,choose:chooser};
 const sizes=[4,7,10].map(n=>{
   handlers['size'+n]=()=>{p.practiceSize=n;save();practice();};
   return act('size'+n,n+' max','','aria-pressed="'+(n===p.practiceSize)+'"');
 }).join('');
 const next=Object.entries(p.memory).filter(([,r])=>Date.parse(r.due)>Date.now()).sort((a,b)=>Date.parse(a[1].due)-Date.parse(b[1].due))[0];
 paint(`<div class="page"><div class="heading"><small class="learner-name">For ${escape(learner().name)}</small><h1>Practice</h1>${garnish('practice')}</div>
  <section class="panel featured">${professor()}<h2>${p.resume?'Pick up where you left off':plan.title}</h2><p>${p.resume?'Your checked answers are saved.':escape(plan.why)}</p>${act('go',(p.resume?'Resume round':'Start · '+plan.ids.length+(plan.ids.length===1?' question':' questions'))+I('arrow',19),'primary')}</section>
  <h2>Round length</h2><div class="segments">${sizes}</div>
  <p class="caption">Your first answers set the score. Up to two short reviews can follow.</p>
  <h2>Review</h2>
  ${row('cards',I('cards'),ready.length?'Due flashcards':'Flashcards',ready.length?ready.length+' ready to recall':'Chapter '+p.chapter+' · '+deck.length+(deck.length===1?' card':' cards'),'sky')}
  ${p.errors.length?row('missed',I('repeat'),'Mistakes',p.errors.length+' to revisit','rose'):'<div class="quiet">No mistakes waiting for review.</div>'}
  ${next?`<section class="notes"><small>Next scheduled review</small><h3>${escape(concept(itemFor(next[0]).concept).name)}</h3><p>${new Date(next[1].due).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</p></section>`:''}
  <details><summary>How is practice picked?</summary><p>Due questions come first. We use the ideas you have studied, hints you used and questions you missed to choose what comes next. You may see a clue, a different example or a question asking why. Try it again another day to check what you remember.</p></details>
 </div>`,handlers,null,'practice');
}
function cards(ids,index=0,revealed=false,back=practice){
 const id=ids[index],q=promptFor(id),m=chapters[itemFor(id).ch.slice(1)-1];
 const handlers={flip:()=>cards(ids,index,true,back)};
 const grades=['Again','Hard','Good','Easy'].map((label,i)=>{
   handlers[i]=()=>{cardGrade(p,id,i+1);save();index+1===ids.length?back():cards(ids,index+1,false,back);};
   return act(i,label);
 });
 paint(header('Flashcards',(index+1)+' of '+ids.length)+`<div class="page">${bar(index,ids.length)}
   <section class="card">${photo(m.no,'wide',itemFor(id).sec)}<small>Recall it first</small><h2>${q.q}</h2>
    ${revealed?'<p class="reveal">'+q.a+'</p>':''}</section>${revealed?'<p>How easy was that to remember?</p><div class="segments">'+grades.join('')+'</div>':''}</div>`+
   (revealed?'':foot('flip','Reveal answer')),handlers,back);
}
function progress(){
 const complete=Array.from(C.lessons.keys()).filter(id=>p.best[id]>=.6).length;
 const goal=p.days[today()]||0;
 const handlers={settings,choose:chooser,students:()=>students(progress)};
 const labels={support:'Try a clue',building:'Practise',apply:'Apply it',secure:'Recall later',new:'Explore'};
 const studied=Object.keys(p.mastery).filter(k=>concept(k)).sort((a,b)=>p.mastery[a]-p.mastery[b]);
 const topics=studied.map((k,i)=>{
   handlers['idea'+i]=()=>start('practice',followUp(p,k));
   return act('idea'+i,'<strong>'+escape(concept(k).name)+'</strong><small>'+labels[levelFor(p,k)]+' '+I('next',13)+'</small>','skill');
 }).join('');
 paint(`<div class="page">${identity(true)}
   <div class="scores"><div>${I('flame',26)}<strong>${streak(p)}</strong><small>Day streak</small></div><div>${I('bolt',26)}<strong>${p.xp}</strong><small>Total XP</small></div><div>${I('book',26)}<strong>${complete}/36</strong><small>Lessons</small></div></div>
   <section class="panel"><div class="section-head"><h2>Daily goal</h2><b>${goal} / ${p.goal}</b></div>${bar(goal,p.goal)}
   <p>Finish one round to keep your streak. Pick your own daily target.</p><div class="segments">${[1,2,3].map(n=>{
     handlers[n]=()=>{p.goal=n;save();progress();};return act(n,n+' round'+(n===1?'':'s'),'','aria-pressed="'+(p.goal===n)+'"');
   }).join('')}</div></section>
   ${row('choose',I('map'),'Chapter progress',C.chapters.filter(c=>p.best[c.id]>=.6).length+' of 12 challenges cleared','mint')}
   ${row('settings',I('settings'),'Settings','Sound, text and progress','sky')}
   <h2>Ideas you’ve practised</h2>${topics?'<p class="caption">Pick an idea for two questions. These suggestions change as you practise.</p>'+topics:'<p>Your first answers will appear here.</p>'}
   </div>`,handlers,null,'progress');
}
function settings(){
 const handlers={replay:()=>{home();playOpening();},teachers:()=>faculty(settings),provider:()=>providers(settings),reset:()=>modal('Clear this student’s progress?',`<p>Lessons, XP and review dates for ${escape(learner().name)} will be erased. Other students keep their progress.</p>${act('dismiss','Keep progress','primary')}${act('clear','Clear my history','secondary')}`,{clear:()=>{disconnect();p={...fresh(),revision:p.revision};save();apply();home();}})};
 const items=[['sound','Sound effects','sound'],['reduced','Reduce motion','repeat'],['large','Larger text','book']].map(([key,label,icon])=>{
   handlers[key]=()=>{p[key]=!p[key];apply();save();settings();if(key==='sound')ring();};
   return row(key,I(icon),label,'','gold','<b>'+(p[key]?'On':'Off')+'</b>');
 });
 handlers.logout=async()=>{if(await window.EBStudent.flush()){await window.EBStudent.logout();location.replace(globalThis.__EB_ANDROID__?'index.html':'./');}};
 paint(header('Settings',studentAccount?'My account':'Guest mode')+`<div class="page">${row('teachers',I('book'),'Prof. '+teacher.name,'Change your teacher','sky')}${items.join('')}${quiet()?'':row('replay',I('play'),'Replay opening','Visit the hilltop observatory','mint')}${(globalThis.__EB_PAGES__||globalThis.__EB_ANDROID__)?'':row('provider',I('mic'),connected()?'Turn off live voice':'Set up live voice','For parents and teachers','mint')}<h2>My progress</h2>
  ${studentAccount?'<p>Student ID · '+escape(studentAccount.student_code)+'</p><p>Lessons and practice sync with your student account.</p>'+act('logout','Sign out','secondary'):'<p>Progress stays on this device.</p>'}
  ${act('reset','Clear my progress','secondary')}
  ${new URLSearchParams(location.search).get('from')==='welcome'?'<a class="secondary" href="index.html?account=1">Student dashboard</a>':''}
  <p class="caption">EazyBee · Class 6 Science<br>Based on NCERT Curiosity. The drawings are models. Use the numbered lab scales for measurements.</p></div>`,handlers,returnTab);
}
// One decision per screen. The student can change any of these choices later.
function getStarted(){
 const choices=[null,null,null,null];
 const steps=[
  ['Who should guide you?',teachers.map(t=>[t.id,'Prof. '+t.name,t.style,'<span class="portrait '+t.id+'"></span>'])],
  ['Choose your character',avatars.map(name=>[name,name,'',avatar(name)])],
  ['What’s your daily goal?',[[1,'1 round','A quick start',emblem('book',38)],[2,'2 rounds','A little more practice',emblem('practice',38)],[3,'3 rounds','A bigger challenge',emblem('trophy',38)]]],
  ['Where would you like to begin?',[
   ['start','Start from the beginning','Explore the first chapter',emblem('learn',38)],
   ['check','Find my starting point','Try three short questions',emblem('practice',38)],
   ['pick','Choose a chapter','Follow along with school',emblem('book',38)]]]
 ];
 const exit=()=>new URLSearchParams(location.search).get('from')==='welcome'?location.replace('index.html?account=1'):finishSetup('start');
 function finishSetup(route){
   p.teacher=choices[0]||p.teacher;
   p.goal=choices[2]||p.goal;
   if(choices[1])learner().avatar=choices[1];
   saveProgress(family,rosterKey);
   p.introduced=true;
   save();apply();
   if(route==='check'){
    const ids=['c1s1.q0','c2s1.q1','c6s1.q2'];
    p.resume={...begin('practice',ids),from:'learn',diagnostic:true};
    save();resumeRound();return;
   }
   if(route==='pick')return chooser();
   home();
   try{sessionStorage.setItem('eb.open.6','yes');}catch{}
   playOpening();
 }
 function welcome(){
  paint('<div class="page hello-guide"><div class="speech-note">Hi! I’m Prof. Hexa.<br>Let’s explore science together.</div>'+professor()+
    '<button class="listen-greeting" data-act="listen">'+I('sound',18)+' Hear my voice</button></div>'+
    '<footer>'+act('begin','Continue','primary')+act('skip','Skip setup','skip-setup')+'</footer>',
    {begin:()=>ask(0),skip:()=>finishSetup('start'),listen:()=>say(teachers[0].greeting,s=>react(s==='Speaking'?'Explain':'Welcome'),teachers[0])},exit);
 }
 function ask(step){
  const [title,answers]=steps[step],handlers={skip:()=>finishSetup('start'),next:()=>step===3?finishSetup(choices[3]):ask(step+1)};
  const options=answers.map(([id,name,detail,art],i)=>{
    handlers['select'+i]=button=>{
      choices[step]=id;
      for(const option of view.querySelectorAll('.setup-option'))option.setAttribute('aria-pressed',String(option===button));
      view.querySelector('[data-act="next"]').disabled=false;
      if(step===0){
        const t=teachers[i];selectTeacher(id);release();mount();
        say(t.greeting,s=>react(s==='Speaking'?'Explain':'Welcome'),t);
      }else if(step===1){
        release();
        for(const kid of view.querySelectorAll('.setup-option .kid'))delete kid.dataset.board;
        button.querySelector('.kid').dataset.board=id+'Hi';mount();ring();
      }else ring();
    };
    return act('select'+i,art+'<span><strong>'+name+'</strong><small>'+detail+'</small></span><i>'+I('check',16)+'</i>',
      'setup-option','aria-pressed="'+(choices[step]===id)+'"');
  }).join('');
  paint('<header class="quizbar">'+round('back','back','Back')+bar(step+1,steps.length)+act('skip','Skip','skip-setup')+'</header>'+
    '<div class="page setup-flow"><div class="tip-guide">'+professor()+'<h1 class="speech-note">'+title+'</h1></div>'+(step===1?'<div class="cast-grid">'+options+'</div>':options)+'</div>'+
    foot('next',step===3?'Let’s go':'Continue',choices[step]===null),handlers,()=>step?ask(step-1):welcome());
 }
 welcome();
}

let studentAccount;
function portal(create=false){
 const title=create?'Get started':'Welcome back';
 const prompt=create?'Create a student ID to save your progress.':'Pick up where you left off.';
 const back=()=>globalThis.__EB_ANDROID__?location.replace('index.html?account=1'):location.assign('../');
 paint('<div class="page account"><div class="account-brand">'+professor()+'<h1>'+title+'</h1><p>'+prompt+'</p></div>'+
   '<form id="login-form"><label>'+(create?'First name':'Student ID')+'<input name="who" autocomplete="'+(create?'given-name':'username')+'" placeholder="'+(create?'Your first name':'BEE-XXXX-XXXX')+'" maxlength="'+(create?18:16)+'" required></label>'+
   '<label>Password<input type="password" name="secret" autocomplete="'+(create?'new-password':'current-password')+'" placeholder="'+(create?'At least 8 characters':'Your password')+'" minlength="'+(create?8:1)+'" maxlength="128" required></label>'+
   '<p class="account-error" role="alert"></p><button class="primary" type="submit">'+(create?'Create student ID':'Sign in')+'</button></form>'+
   act('swap-account',create?'I already have an account':'Create a student ID','secondary')+
   act('back','Go back','skip-setup')+'<small>Ask a grown-up to help. Your progress is saved to your account. Voice questions are processed online.</small></div>',
   {'swap-account':()=>portal(!create)},back);
 const form=$('#login-form');
 form.onsubmit=async event=>{
   event.preventDefault();
   const id=form.elements.who.value.trim(),password=form.elements.secret.value;
   if(!id)return;
   const err=form.querySelector('.account-error');
   const controls=[...view.querySelectorAll('button,input')];
   controls.forEach(el=>el.disabled=true);err.textContent='Connecting…';
   try{
     if(create){
       const profile=await window.EBStudent.studentSignup({name:id,password,bee:'pip',interests:[]});
       paint('<div class="page hello-guide">'+professor('cheer')+'<h1>Your student ID</h1><strong class="id-card">'+escape(profile.student_code)+'</strong><p>Keep this ID and your password safe. Use them to sign in on another device.</p></div>'+foot('proceed','Continue'),{proceed:()=>launchAccount()});
     }else{await window.EBStudent.studentLogin(id,password);await launchAccount();}
   }catch(e){
     if(form.isConnected){
       err.textContent=e.message?.includes('ID')?'Check your student ID and password.':'Couldn’t connect. Check your details and try again.';
       controls.forEach(el=>el.disabled=false);
     }
   }
 };
}
async function launchAccount(){
 try{
   studentAccount=await window.EBStudent.current();
   if(!studentAccount)return portal(new URLSearchParams(location.search).has('new'));
   if(!document.getElementById('sync-state')){
     const banner=document.createElement('button');banner.hidden=true;banner.id='sync-state';banner.setAttribute('role','status');
     document.querySelector('#shell').prepend(banner);
   }
   await enterCourse();
 }catch{
   paint('<div class="page hello-guide">'+professor('think')+'<h1>Let’s reconnect</h1><p>We couldn’t load your science progress. Check your connection and try again.</p></div>'+foot('retry','Try again'),{retry:launchAccount},()=>history.back());
 }
}
async function boot(){
 useBundle(globalThis.__SCIENCE_DATA__||await (await fetch('./data/content.json')).json());
 window.Capacitor?.Plugins?.App?.addListener('backButton',goBack);
 if(globalThis.__EB_SCHOOL__)return launchAccount();
 return enterCourse();
}
async function enterCourse(){
 const profiles=await read(rosterKey);
 family=roster(profiles);
 if(studentAccount&&!profiles)family.people[0].name=studentAccount.display_name;
 const stored=await read(studentKey(family.active));
 p=load(stored);
 apply();
 if(globalThis.__EB_ANDROID__&&location.hash==='#labs')gallery();
 else if(!stored&&(globalThis.__EB_PAGES__||globalThis.__EB_ANDROID__))getStarted();
 else home();
 try{if(screen==='learn'&&!sessionStorage.getItem('eb.open.6')){sessionStorage.setItem('eb.open.6','yes');playOpening();}}catch{if(screen==='learn')playOpening();}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&screen!=='detail'&&!dialog.open)openTab(section);});
}
boot().catch(err=>{view.textContent='Could not open the course. Please reopen EazyBee.';console.error(err);});
