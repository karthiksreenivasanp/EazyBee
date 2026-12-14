import { el, esc, shuffle, go, screen, avatar, onLeave } from './ui.js';
import { C, lesson } from './content.js';
import { Scene } from './scene.js';
import { artHTML } from './hdart.js';
import { backdropURL } from './tiles.js';
import { notes } from './field-notes.js';
import { plan, record, probe, stageFor, stages } from './field-plan.js';

function journal(student) {
  const key = 'eb.field.v1.' + student.id;
  let rows = {};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (student.id && saved && typeof saved === 'object' && !Array.isArray(saved)) rows = saved;
  } catch { /* Storage may be disabled on a shared device. */ }
  return { rows, mark(id, mastery, evidence) {
    rows[id] = record(rows[id], mastery, evidence);
    if (!student.id) return false;
    try { localStorage.setItem(key, JSON.stringify(rows)); return true; } catch { return false; }
  }};
}

const available = open => [...C.concepts.values()].filter(k => open.lessons.has(k.lesson) && k.story && k.teach?.length);
const fieldURL = k => '/field/' + encodeURIComponent(k.id);
function button(label, action, cls = '') {
  const b = el('button', 'field-action ' + cls, esc(label));
  b.onclick = action;
  return b;
}

export function fieldLink(state, open, scope) {
  if (!state.student) return '';
  const ideas = available(open).filter(k => !scope || k.lesson === scope);
  const rows=journal(state.student).rows;
  const { top, reason } = plan(ideas, state.mastery, rows);
  if (!top) return '';
  const b = el('button', 'field-link');
  b.innerHTML = '<span class="field-window"></span><span><small>Field journal · ' + esc(reason) +
    '</small><strong>' + esc(top.name) + '</strong></span><span aria-hidden="true">›</span>';
  const view = b.firstElementChild;
  view.style.backgroundImage = 'url("' + backdropURL(top.story.bg) + '")';
  view.innerHTML = artHTML(lesson(top.lesson).ch.art, 40);
  b.onclick = () => go(fieldURL(top));
  return b;
}

export function fieldStudy(id, state, open) {
  const all = available(open), k = all.find(x => x.id === id);
  if (!k || !state.student) return go('/home', { replace: true });
  const L = lesson(k.lesson), book = journal(state.student);
  const s = screen('journal', { title: 'Field journal' });
  const page = el('div', 'field-page'), intro = el('div','field-intro');
  const buddy = el('div','field-buddy');
  intro.append(buddy, el('div','', '<small>Chapter ' + L.ch.no + ' · ' + esc(L.title) +
    '</small><h2>' + esc(k.name) + '</h2>'));
  const sceneHost = el('div','field-scene'), prompt = el('div','field-prompt');
  const controls = el('div','field-controls'), nav = el('details','field-index');
  nav.append(el('summary','', 'Explore unlocked ideas'));
  for (const ch of C.chapters) {
    const group = all.filter(x => x.ch === ch.id);
    if (!group.length) continue;
    nav.append(el('h3','',esc(ch.no + ' · ' + ch.n)));
    for (const idea of group) {
      const link = button(idea.name, () => go(fieldURL(idea), { replace: true }));
      if (idea === k) { link.disabled = true; link.setAttribute('aria-current','page'); }
      nav.append(link);
    }
  }
  prompt.setAttribute('aria-live','polite');
  page.append(intro, sceneHost, prompt, controls, nav);
  s.append(page);
  const bee = avatar(buddy, state.student.bee, state.student.equipped || {});
  const [question, answer] = notes[id] || [k.quick.q, k.quick.why];
  const row=book.rows[id], mastery=state.mastery[id], level=stageFor(row,mastery);
  const quiz=probe(k,L,row,level);
  let scene, hint=false, correct=false, answered=false;
  const pace=el('div','field-pace');
  pace.append(el('small','',esc(stages[level])+' · '+(level+1)+'/4'));
  const inspect=Object.values(k.story.cast).find(a=>['seed','ant','tadpole','mosquito','worm','grain','egg'].includes(a[0]));
  if(inspect){
    const lens=el('div','field-lens field-intro',artHTML(inspect[0],76,{animate:false})+
      '<span>Magnified view · '+esc(inspect[0])+'</span>');
    lens.hidden=true;
    const toggle=button('Inspect',()=>{
      lens.hidden=!lens.hidden;
      toggle.setAttribute('aria-pressed',String(!lens.hidden));
    });
    pace.append(toggle);
    page.insertBefore(lens,prompt);
  }
  page.insertBefore(pace,sceneHost);
  const view=button('Replay scene',()=>{if(!answered && level>0)hint=true;start();});
  pace.append(view);
  onLeave(() => scene?.destroy());
  function show(label, line, ...actions) {
    prompt.replaceChildren(el('small','',esc(label)), el('p','',esc(line)));
    controls.replaceChildren(...actions);
    prompt.tabIndex=-1;
    if(document.activeElement===document.body)prompt.focus({preventScroll:true});
  }
  function start() {
    scene?.destroy();
    view.hidden=true;
    sceneHost.hidden = false;
    scene = new Scene(sceneHost, k.story);
    step(0);
  }
  async function step(i) {
    const active = scene;
    const last = i === k.teach.length - 1;
    const next = button(last ? 'Try it' : 'Next step', () => last ? (answered ? apply() : check()) : step(i+1), 'primary');
    next.disabled = true;
    show('Observe · ' + (i+1) + ' of ' + k.teach.length, k.teach[i], next, button('Restart', start));
    await active.playStep(i);
    if (last) for (const j of new Set(k.story.beats.map(b => b[0]))) {
      if (active !== scene || !active.alive) return;
      if (j > i) await active.playStep(j);
    }
    if (active.alive) next.disabled = false;
  }
  function check(){
    view.hidden=false;
    sceneHost.hidden=true;
    const choices=shuffle(quiz.o.map((_,i)=>i)).map(i=>button(quiz.o[i],()=>{
      if(answered)return;
      answered=true;
      correct=i===quiz.a;
      bee.mood(correct?'joy':'think');
      show(correct?'Correct · Why it works':'Look again · '+quiz.o[quiz.a],quiz.why,
        button('Use the idea',apply,'primary'),button('Show the scene',start));
    },'answer'));
    const help=button('Show a clue',()=>{
      hint=true;help.disabled=true;prompt.append(el('p','field-rule',esc(k.sum)));
    });
    show(stages[level]+' · Choose one',quiz.q,...choices,help);
  }
  function apply() {
    sceneHost.hidden=true;
    view.hidden=false;
    bee.mood('think',1200);
    show('Explain it aloud before checking', question, button('Check my reasoning', () => {
      show('Compare your explanation', answer, button('I explained it', () => finish(true), 'primary'),
        button('I need practice', () => finish(false)));
      prompt.append(el('p','field-rule',esc(k.sum)));
    },'primary'), button('Watch again',start));
  }
  function finish(ok) {
    view.hidden=true;
    const saved=book.mark(id,mastery,{correct,explained:ok,hint});
    const due = new Date(book.rows[id].due);
    bee.mood(ok ? 'joy' : 'happy');
    const next = plan(all.filter(x => x.id !== id && !(book.rows[x.id]?.due > Date.now())),state.mastery,book.rows).top;
    const actions = [button('Back to map', () => go('/home',{ replace:true }), 'primary')];
    if (!ok || !correct) actions.push(button('Practise again',()=>go(fieldURL(k),{replace:true})));
    if (next) actions.push(button('Next · ' + next.name, () => go(fieldURL(next), { replace:true })));
    show('Next round · '+stages[book.rows[id].level], saved ? (hint || !correct || !ok ? 'Try again with support from ' : 'Review from ') +
      due.toLocaleString(undefined,{ day:'numeric',month:'short',hour:'numeric',minute:'2-digit' }) + '.' :
      'This device could not save your review time.', ...actions);
  }
  if(level===0)start();
  else if(level===1)check();
  else {
    sceneHost.hidden=true;
    const other=all.find(x=>x.id!==id && x.ch!==k.ch && book.rows[x.id]?.due<=Date.now());
    if(level===3 && other){
      const bridge=notes[other.id] || [other.quick.q,other.quick.why];
      show('Mixed review · '+other.name,bridge[0],button('Compare explanations',()=>{
        show(other.name,bridge[1],button('Apply '+k.name,transfer,'primary'));
      },'primary'));
    }else transfer();
  }
  function transfer(){
    show('Predict before seeing the example',question,button('Test my prediction',check,'primary'));
  }
}

export function practiceTarget(state, pool){
  const rows=journal(state.student).rows;
  const ids=[...new Set(pool.map(x=>x.concept).filter(Boolean))];
  const levels=ids.map(id=>stageFor(rows[id],state.mastery[id]));
  const mean=levels.reduce((a,b)=>a+b,0)/Math.max(1,levels.length);
  return .86-.055*mean;
}

// Use the same sprite renderer and landscape palette in the chapter map and journal.
const vistas = [
  ['sky','magnifier','seed'], ['forest','bird','tree'], ['kitchen','carrot','milk'],
  ['lab','magnet','clip'], ['sky','car','ruler'], ['class','glass','book'],
  ['lab','thermo','beaker'], ['pond','cloud','drop'], ['farm','sieve','grain'],
  ['pond','frog','tadpole'], ['forest','sun','sprout'], ['space','earth','moon']
];
export function vista(ch, locked) {
  const [bg, left, right] = vistas[ch.no - 1] || ['sky',ch.art,'star'];
  const box = el('div','chapter-vista');
  box.setAttribute('aria-hidden','true');
  box.style.backgroundImage = 'url("' + backdropURL(bg) + '")';
  box.innerHTML = '<span>' + artHTML(left,54,{ animate: !locked }) + '</span><span>' +
    artHTML(right,38,{ animate: !locked,delay: .7 }) + '</span>';
  return box;
}
