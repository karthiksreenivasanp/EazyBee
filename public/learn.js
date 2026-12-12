// Learning screens: lesson hub, interactive classroom with stories, quizzes (lesson, boss, term, practice, placement),
// drag-and-drop assignments, Recall flashcards (FSRS) and the mentor doubt chat.
import { route, go, here, screen, sheet, modal, toast, confetti, sleep, avatar, onLeave, leaving, el, esc, shuffle, stat, $ } from './ui.js';
import { px } from './pixel.js';
import { artHTML } from './hdart.js';
import { Bee } from './bee.js';
import { sfx, haptic, stars as starBurst } from './fx.js';
import * as V from './voice.js';
import { mix } from './audio.js';
import { Scene } from './scene.js';
import { render as renderQ } from './questions.js';
import { C, lesson, chapter, concept, itemRef, qtypeOf, conceptList, ideaLine, rememberLine } from './content.js';
import { S, me, uuid, submitAttempts, finishSession, rpc, saveMemory, mentorChat, checkSpoken, resolveDoubts } from './cloud.js';
import { bktUpdate, guessOf, fsrs, predict, pickItems, recommend, unlocks, placementNext, placementTheta, PASS, RECENT_ROUNDS, practicePool, examPaper } from './models.js';

export const HEXA = 'hexa';
const online = () => navigator.onLine !== false;
export const progress = () => ({ lessons: S.lessons, chapters: S.chapters, terms: S.terms });
export const opened = () => unlocks({ terms: C.terms, chapters: C.chapters }, progress());
const PRAISE = ['Exactly right!', 'Spot on!', 'Yes! Clear thinking.', 'Brilliant!', 'You got it!'];
const COMFORT = ['Close! Let us look again.', 'Not quite. Here is the idea.', 'Good try. Look at this.'];
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- lesson hub ----------
route('/lesson/:id', id => {
  const L = lesson(id); if (!L) return go('/home');
  const o = opened(); if (!o.lessons.has(id)) { toast('Finish the lesson before this one first.'); return go('/home', { replace: true }); }
  const lp = S.lessons[id] || {};
  const s = screen('hub', { title: L.title, backTo: '/home' });
  s.append(el('div', 'hub-head', `${artHTML(L.art || L.ch.art, 56, { animate: false })}<div><small>Chapter ${L.ch.no} · ${esc(L.ch.n)}</small><b>${esc(L.title)}</b><span class="book">${esc(L.book || '')}</span></div>`));
  const steps = [
    ['class', 'Class with Prof. Hexa', `${L.concepts.length} ideas with stories`, 'book', lp.class_done, `/class/${id}`],
    ['quiz', 'Lesson quiz', lp.stars ? '★'.repeat(lp.stars) + '☆'.repeat(3 - lp.stars) : 'Pass at 60% to open the next lesson', 'check', (lp.best ?? 0) >= PASS, `/quiz/lesson/${id}`],
    ['cards', 'Flashcards', 'Add this lesson to your Recall deck', 'cards', lp.cards_done, `/cards/${id}`],
    ['assign', 'Hands-on task', L.assign ? L.assign.prompt : '', 'hand', (lp.assign_best ?? 0) >= PASS, `/assign/${id}`]
  ];
  const list = el('div', 'steps');
  steps.forEach(([k, t, sub, ic, done, to], i) => {
    if (k === 'assign' && !L.assign) return;
    const b = el('button', 'step' + (done ? ' done' : ''), `<span class="n">${done ? px('check', 22) : i + 1}</span>${px(ic, 32)}<span class="t"><b>${esc(t)}</b><small class="${/^[★☆]+$/.test(sub) ? 'stars' : ''}">${esc(sub)}</small></span>`);
    b.style.animationDelay = i * 60 + 'ms'; b.onclick = () => go(to); list.append(b);
  });
  s.append(list);
  const ask = el('button', 'btn sky wide', px('chat', 22) + 'Ask Prof. Hexa a doubt'); ask.onclick = () => doubtChat(id, null); s.append(ask);
});

// ---------- classroom ----------
// One stage, four camera modes: "talk" (Prof. Hexa centred, you in a corner), "story" (Hexa steps away, the pixel story
// fills the stage), "duo" (Hexa and you side by side for the quick check) and "recap" (a Remember card to memorise).
route('/class/:id', async id => {
  const L = lesson(id); if (!L || !opened().lessons.has(id)) return go('/home');
  const N = L.concepts.length;
  const s = screen('class', { title: L.title });
  const dots = el('div', 'class-dots', L.concepts.map((k, i) => `<i data-i="${i}" title="${esc(k.name)}"></i>`).join(''));
  const stage = el('div', 'cls-stage mode-talk'), room = el('div', 'cls-room', '<i class="desk"></i>'), story = el('div', 'cls-story');
  const hexaSlot = el('div', 'cls-slot hexa class-mentor'), kidSlot = el('div', 'cls-slot pupil'), tag = el('div', 'cls-tag'), recapBox = el('div', 'cls-recap');
  const hb = el('div', 'cls-card'), kb = el('div', 'cls-card');
  hexaSlot.append(hb, el('span', 'cls-name', 'Prof. Hexa')); kidSlot.append(kb, el('span', 'cls-name', esc(S.student?.display_name || 'You')), el('i', 'cls-hand', px('hand', 22)));
  stage.append(room, story, recapBox, hexaSlot, kidSlot, tag);
  const panel = el('div', 'cls-panel'), sub = el('div', 'subtitle'); sub.setAttribute('aria-live', 'polite'); panel.append(sub);
  const ctl = el('div', 'class-ctl');
  s.append(dots, stage, panel, ctl);
  const hexa = new Bee(hb, HEXA, { tap: false });
  const kid = avatar(kb, S.student?.bee || 'pip', S.student?.equipped || {}, { tap: false });
  const B = (ic, label, sfxName = 'tap') => { const b = el('button', 'cbtn', px(ic, 22) + `<span>${label}</span>`); b.dataset.sfx = sfxName; b.setAttribute('aria-label', label); return b; };
  const bPrev = B('back', 'Back'), bPause = B('pause', 'Pause'), bReplay = B('replay', 'Replay'), bHand = B('hand', 'Ask', 'chirp'), bNext = B('play', 'Next');
  ctl.append(bPrev, bReplay, bPause, bHand, bNext);
  const sid = uuid();
  let ci = S.lessons[id]?.class_done ? 0 : Math.min(N - 1, S.lessons[id]?.class_pos ?? 0);
  let paused = false, resumeGate = null, resumeFn = null, scene = null, alive = true, jump = null;
  const gate = async () => { while (paused && alive) await resumeGate; if (jump) throw jump; };
  const setPause = p => {
    paused = p; stage.classList.toggle('paused', p);
    bPause.innerHTML = px(p ? 'play' : 'pause', 22) + `<span>${p ? 'Resume' : 'Pause'}</span>`;
    if (p) { resumeGate = new Promise(r => (resumeFn = r)); V.pause(); document.getAnimations().forEach(a => a.pause()); }
    else { V.resume(); document.getAnimations().forEach(a => { try { a.play(); } catch { } }); resumeFn?.(); }
  };
  onLeave(() => { alive = false; V.stopAll(); scene?.destroy(); resumeFn?.(); });
  bPause.onclick = () => setPause(!paused);
  hexaSlot.addEventListener('click', () => setPause(!paused)); hexaSlot.setAttribute('aria-label', 'Tap Prof. Hexa to pause or resume');
  const jumpTo = to => { jump = { to }; V.stop(); if (paused) setPause(false); };
  bReplay.onclick = () => jumpTo(ci); bPrev.onclick = () => jumpTo(Math.max(0, ci - 1)); bNext.onclick = () => jumpTo(Math.min(N, ci + 1));
  bHand.onclick = () => {
    if (!paused) setPause(true);
    kidSlot.classList.add('asking'); kid.play('hop', 700);
    doubtChat(id, L.concepts[ci]?.id, { onClose: () => { kidSlot.classList.remove('asking'); if (alive && paused) setPause(false); } });
  };
  const mode = async m => { if (stage.classList.contains('mode-' + m)) return; stage.className = `cls-stage mode-${m}` + (paused ? ' paused' : ''); await sleep(mix.reduced ? 0 : 600); };
  // transcript: the current line is bold, earlier lines stay above it (scroll back to re-read)
  const line = text => { panel.classList.remove('line-done'); sub.querySelectorAll('p.now').forEach(p => p.classList.remove('now')); const p = el('p', 'now', esc(text)); sub.append(p); panel.scrollTo({ top: panel.scrollHeight, behavior: mix.reduced ? 'auto' : 'smooth' }); };
  const speak = async (text, who = hexa) => { line(text); const ok = await V.say(text, who); if (!ok && alive && !jump) await sleep(Math.max(1500, text.split(' ').length * 330 / mix.speed)); if (alive && !jump && !panel.querySelector('.class-check')) panel.classList.add('line-done'); };
  const mainArt = k => { const a = Object.values(k.story.cast)[0]?.[0] || 'star'; return a.startsWith('bee:') ? 'star' : a; };

  async function teach(k) {
    scene?.destroy(); scene = new Scene(story, k.story);
    tag.innerHTML = `<small>Idea ${ci + 1} of ${N}</small><b>${esc(k.name)}</b>`;
    dots.querySelectorAll('i').forEach((d, i) => (d.className = i < ci ? 'done' : i === ci ? 'on' : ''));
    sub.innerHTML = ''; panel.querySelector('.class-check')?.remove();
    V.prefetch([ideaLine(ci, k), ...k.teach]);
    await mode('talk'); hexa.mood('joy', 1200); kid.mood('wow', 1200);
    await gate(); await speak(ideaLine(ci, k));
    await gate(); await mode('story');
    for (let j = 0; j < k.teach.length; j++) { await gate(); await Promise.all([speak(k.teach[j]), scene.playStep(j)]); }
    for (const st of [...new Set(k.story.beats.map(b => b[0]))].filter(x => x >= k.teach.length)) { await gate(); await scene.playStep(st); }
    await gate();
  }
  async function check(k, tries = 0) {
    await mode('duo'); kid.mood('think', 1000);
    const q = { t: 'mcq', ...k.quick }, box = el('div', 'class-check');
    await speak(tries ? 'Let us try that one again.' : 'Quick check!');
    panel.append(box); panel.classList.remove('line-done'); if (window.__eb) window.__eb.q = q;
    const done = new Promise(res => { const ui = renderQ(q, box, () => { if (ui.ready()) res({ sc: ui.local(), resp: ui.response() }); }); });
    requestAnimationFrame(() => box.scrollIntoView({ block: 'nearest', behavior: mix.reduced ? 'auto' : 'smooth' }));
    const { sc, resp } = await done;
    submitAttempts([{ session_id: sid, session_kind: 'class', session_ref: id, item_id: `${k.id}.qc`, mode: 'check', response: resp, ms: 0, p_pred: predict(S.mastery[k.id] ?? 0.2, 'mcq', S.student?.theta ?? 0, 0) }]);
    S.mastery[k.id] = bktUpdate(S.mastery[k.id] ?? 0.2, sc === 1, guessOf('mcq'));
    box.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (+b.dataset.i === q.a) b.classList.add('right'); else if (b.classList.contains('sel')) b.classList.add('wrong'); });
    if (sc === 1) { sfx('good'); haptic('success'); kid.mood('joy', 1500); hexa.mood('joy', 1500); await speak(pick(PRAISE)); box.remove(); return; }
    sfx('bad'); haptic('error'); kid.mood('think', 1500); hexa.mood('think', 1500);
    await speak(q.why || `The answer is: ${q.o[q.a]}.`);
    box.remove();
    if (tries === 0 && online()) {
      const want = await modal({ title: 'Want it explained another way?', bee: HEXA, buttons: [{ label: 'Yes, explain', value: true, cls: 'sky' }, { label: 'Try again', value: false }] });
      if (want) { await mode('talk'); const bub = el('p', 'now'); sub.append(bub); await mentorSpeak({ lesson: id, concept: k.id, mode: 'simpler', text: `I did not understand: ${k.name}` }, hexa, bub); }
    } else if (tries === 0) { await mode('story'); scene.destroy(); scene = new Scene(story, k.story); await scene.playAll(); }
    if (tries < 1) return check(k, tries + 1);
  }
  async function recap(k) {
    recapBox.innerHTML = `<div class="rc-art">${artHTML(mainArt(k), 56, { animate: false })}</div><div class="rc-text"><small>Remember</small><p>${esc(k.sum)}</p><span class="rc-deck">✓ Flashcards for this lesson go to your Recall deck</span></div>`;
    await mode('recap'); hexa.mood('wink', 1200);
    await speak(rememberLine(k));
    await gate(); await sleep(mix.reduced ? 300 : 900);
  }

  await sleep(250);
  if (!S.lessons[id]?.class_done && ci > 0) toast(`Welcome back! Continuing from idea ${ci + 1}.`);
  while (alive && ci < N) {
    try { const k = L.concepts[ci]; await teach(k); await check(k); await gate(); await recap(k); rpc('save_class_pos', { p_lesson: id, p_pos: ci + 1 }).catch(() => { }); ci++; }
    catch (e) { if (e && 'to' in e) { ci = e.to; jump = null; continue; } throw e; }
  }
  if (!alive) return;
  dots.querySelectorAll('i').forEach(d => (d.className = 'done'));
  await mode('duo'); kid.mood('joy', 2500); hexa.mood('joy', 2500);
  const r = await finishSession(sid, 'class', id, { pos: ci });
  if (!alive) return;
  confetti(); sfx('levelup'); haptic('heavy');
  await speak('Class done! Now try the lesson quiz.');
  const nx = await modal({ title: 'Class complete!', html: `<p>You learned ${N} ideas.${r?.earned ? ` +${r.earned} Pots` : ''}</p>`, bee: HEXA, buttons: [{ label: 'Start quiz', value: 'quiz', cls: 'honey' }, { label: 'Lesson page', value: 'hub' }] });
  go(nx === 'quiz' ? `/quiz/lesson/${id}` : `/lesson/${id}`);
});

// Streams an AI answer into a bubble and speaks it sentence by sentence in the detected language.
export async function mentorSpeak(body, bee, bubble, history = []) {
  const ep = V.epochNow(), live = () => V.epochNow() === ep;
  const queue = []; let lang = 'en-IN', mood = null, spoken = 0, speaking = null;
  const pump = async () => { if (speaking) return; while (queue.length && live()) { const t = queue.shift(); speaking = V.say(t, bee, { lang }); await speaking; } queue.length = 0; speaking = null; };
  bubble.textContent = '…'; bubble.classList.add('thinking');
  let full = '';
  try {
    full = await mentorChat({ ...body, history }, {
      onMeta: m => { lang = m.lang; bubble.dataset.lang = m.lang; if (!m.grounded) bubble.dataset.note = 'Not in your book'; },
      onDelta: (_, all) => {
        let t = all.replace(/^\s*\[(happy|think|wow|wink|sad)\]\s*/i, (x, m) => { if (!mood) { mood = m; bee?.mood(m === 'happy' ? 'joy' : m, 1500); } return ''; });
        bubble.classList.remove('thinking'); bubble.textContent = t;
        const parts = t.slice(spoken).match(/[^.!?।]+[.!?।]+["')]?\s/g);
        if (parts) for (const p of parts) { spoken += p.length; if (live()) { queue.push(p.trim()); pump(); } }
      }
    });
    const clean = full.replace(/^\s*\[(\w+)\]\s*/, ''); bubble.textContent = clean;
    const tail = clean.slice(spoken).trim(); if (tail && live()) { queue.push(tail); pump(); }
    while ((queue.length || speaking) && live()) await (speaking || sleep(100));
    return clean;
  } catch (e) { bubble.classList.remove('thinking'); bubble.textContent = e.message; return ''; }
}
// Reads a finished answer again, sentence by sentence; Stop in the speech control ends it.
export async function speakText(text, bee, lang = 'en-IN') {
  V.stopAll(); const ep = V.epochNow();
  for (const t of text.match(/[^.!?।]+[.!?।]*["')]?/g) || [text]) { if (V.epochNow() !== ep) break; if (t.trim()) await V.say(t.trim(), bee, { lang }); }
}

// ---------- doubt chat (raise hand) ----------
export function doubtChat(lessonId, conceptId, { onClose } = {}) {
  const box = el('div', 'chat');
  const head = el('div', 'chat-head'), mb = el('div', 'chat-bee'); head.append(mb, el('div', '', '<b>Prof. Hexa</b><small>Ask in any language: type or speak</small>'));
  const log = el('div', 'chat-log'), form = el('form', 'chat-in');
  const inp = el('input'); inp.placeholder = online() ? 'Type your doubt…' : 'You are offline'; inp.maxLength = 300; inp.disabled = !online(); inp.setAttribute('aria-label', 'Your doubt');
  const mic = el('button', 'icon-btn mic', px('mic', 26)); mic.type = 'button'; mic.setAttribute('aria-label', 'Speak'); mic.dataset.sfx = 'mic';
  const send = el('button', 'icon-btn send', px('play', 26)); send.setAttribute('aria-label', 'Send');
  const resume = el('button', 'btn honey wide', px('play', 20) + 'Resume class');
  form.append(inp, mic, send); box.append(head, log, form, resume);
  const sh = sheet(box, { cls: 'tall', onClose: () => { V.stopAll(); onClose?.(); } });
  resume.onclick = () => sh.close();
  const bee = new Bee(mb, HEXA);
  const hist = [];
  const add = (who, text) => { const b = el('div', 'msg ' + who, esc(text)); log.append(b); log.scrollTop = log.scrollHeight; return b; };
  add('bot', online() ? 'What is your doubt? You can ask in English, Hindi, Tamil or any Indian language.' : 'I need the internet to answer doubts. Your class is saved.');
  const ask = async (text, lang) => {
    if (!text.trim()) return;
    V.stopAll(); add('me', text); hist.push({ role: 'user', content: text });
    const b = add('bot', '');
    const ans = await mentorSpeak({ lesson: lessonId, concept: conceptId, text, lang }, bee, b, hist.slice(0, -1));
    if (b.dataset.note) b.insertAdjacentHTML('beforeend', `<small class="note">${esc(b.dataset.note)}</small>`);
    if (ans) {
      hist.push({ role: 'assistant', content: ans });
      const again = el('button', 'listen', px('speaker', 18) + '<span>Listen again</span>'); again.setAttribute('aria-label', 'Listen again');
      again.onclick = () => speakText(ans, bee, b.dataset.lang || 'en-IN'); b.append(again);
    }
  };
  form.onsubmit = e => { e.preventDefault(); const t = inp.value; inp.value = ''; ask(t); };
  mic.onclick = async () => {
    if (mic._r) return mic._r.stop();
    try {
      V.stopAll(); mic._r = await V.listen({ onLevel: l => mic.style.setProperty('--lvl', l) }); mic.classList.add('rec');
      const blob = await mic._r.result; mic.classList.remove('rec'); mic._r = null; sfx('micoff');
      const b = add('me', '…'); const r = await V.transcribe(blob); b.textContent = r.transcript || '(I could not hear that)';
      if (r.transcript) { b.remove(); ask(r.transcript, r.lang); }
    } catch (e) { mic.classList.remove('rec'); mic._r = null; toast(/denied|Permission/i.test(e.message) ? 'Please allow the microphone.' : e.message); }
  };
  return sh;
}

// ---------- quizzes ----------
const KIND = { lesson: ['quiz', 'lesson_quiz'], boss: ['boss', 'boss'], term: ['term', 'term'], practice: ['practice', 'practice'], placement: ['placement', 'placement'], exam: ['exam', 'exam'] };
const examOf = id => (C.bundle?.exams || []).find(e => e.id === id);
function buildQuiz(kind, ref) {
  const o = opened();
  if (kind === 'lesson') { if (!o.lessons.has(ref)) return null; return shuffle(lesson(ref).quiz.map((_, i) => `${ref}.q${i}`)); }
  if (kind === 'boss') { if (!o.boss.has(ref)) return null; return chapter(ref).boss.map((_, i) => `${ref}.b${i}`); }
  if (kind === 'term') { const t = C.terms.find(x => x.id === +ref); if (!t || !o.termTest.has(t.id)) return null; return shuffle(t.chapters.flatMap(c => shuffle(chapter(c).boss.map((_, i) => `${c}.b${i}`)).slice(0, 2))); }
  // mock exams are always open: a school exam does not wait for the app's path. The start screen names unopened chapters.
  if (kind === 'exam') { const e = examOf(ref); return e ? examPaper(C.bundle.items, e.chapters) : null; }
  if (kind === 'practice') {
    const pool = practicePool(C.bundle.items, { open: o.lessons, concepts: conceptList(), target: ref });
    // the last few rounds on this device, per student, so the same questions do not come back round after round
    const key = `eb.recent.${S.student?.id || 'me'}`, rounds = (() => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } })();
    const ids = pickItems(pool.map(i => ({ ...i, difficulty: C.difficulty[i.id] ?? 0 })), { mastery: S.mastery, theta: S.student?.theta ?? 0, n: 6, recent: new Set(rounds.flat()) }).map(i => i.id);
    try { localStorage.setItem(key, JSON.stringify([...rounds, ids].slice(-RECENT_ROUNDS))); } catch { }
    return ids;
  }
  return [];
}
// Lives never block learning: at zero lives a test still counts for progress; only Pots wait for a life.
const heartsNote = () => {
  const next = S.student?.lives_at ? Math.max(0, 30 - Math.floor((Date.now() - new Date(S.student.lives_at)) / 60e3)) : 30;
  return `<p>Your answers still count for your progress. Pots wait until a life comes back: one in about <b>${next} min</b>, or one after a practice round or 3 Recall cards.</p>`;
};
const outOfLives = async () => {
  const v = await modal({ title: 'Out of lives', art: 'honey', html: heartsNote(), buttons: [{ label: 'Start the test', value: 't', cls: 'honey' }, { label: 'Practise first', value: 'p', cls: 'leaf' }] });
  if (v === 't') return true;
  go('/quiz/practice/auto'); return false;
};
route('/quiz/:kind/:ref', async (kind, ref) => {
  const gone = leaving();
  if (!KIND[kind]) return go('/home');
  const [mode, sKind] = KIND[kind];
  const graded = ['quiz', 'boss', 'term'].includes(mode);
  if (graded && (S.student?.lives ?? 5) <= 0 && !(await outOfLives())) return;
  let ids = kind === 'placement' ? [] : buildQuiz(kind, ref);
  if (!ids) { toast('That test is still locked.'); return go('/home'); }
  if (kind !== 'placement' && !ids.length) { toast('Nothing to practise yet. Start a lesson first!'); return go('/home'); }
  if (kind === 'exam') {
    const e = examOf(ref), o = opened(), notYet = e.chapters.filter(c => !o.chapters.has(c)).map(c => chapter(c).no);
    const go_ = await modal({ title: `${e.n} mock exam`, art: 'book', html: `<p>${ids.length} questions from ${e.chapters.length} chapters, like the objective part of your school paper. No lives are lost and no hints are given.</p>${notYet.length ? `<p>It includes chapters you have not opened in the app yet: <b>${notYet.join(', ')}</b>.</p>` : ''}`,
      buttons: [{ label: 'Start', value: 's', cls: 'honey' }, { label: 'Not now', value: 'n' }] });
    if (go_ !== 's') return go('/home');
  }
  const title = kind === 'lesson' ? lesson(ref).title : kind === 'boss' ? `Chapter ${chapter(ref).no} challenge` : kind === 'term' ? `Term ${ref} test` : kind === 'exam' ? `${examOf(ref).n} mock exam` : kind === 'placement' ? 'Quick level check' : 'Practice';
  const s = screen('quiz ' + kind, { title });
  const bar = el('div', 'qbar', '<i></i>'), lives = el('div', 'qlives'), body = el('div', 'qbody'), foot = el('div', 'qfoot'), buddy = el('div', 'qbuddy');
  s.querySelector('.topbar').insertBefore(bar, s.querySelector('.tb-gap')); s.querySelector('.tb-gap').replaceWith(lives);
  s.append(body, foot); foot.append(buddy);
  const bee = avatar(buddy, S.student?.bee || 'pip', S.student?.equipped || {});
  const hintB = el('button', 'btn small', px('bulb', 20) + '<span>Hint</span>'), checkB = el('button', 'btn honey big', 'Check'); checkB.disabled = true; hintB.dataset.sfx = 'hint';
  foot.append(hintB, checkB); if (kind === 'exam') hintB.style.display = 'none';
  const showLives = () => { lives.innerHTML = graded ? px('honey', 20) + `<b>${S.student?.lives ?? 5}</b>` : ''; };
  showLives();
  const sid = uuid(); let freeHints = C.bundle.rules?.freeHintsPerQuiz ?? 2, n = 0, total = 0, got = 0;
  const answers = [], used = new Set(), byCh = {};
  let theta = 0, heartsTold = false; const maxN = kind === 'placement' ? 6 : ids.length;
  const nextId = () => {
    if (kind !== 'placement') return ids[n];
    const pool = C.bundle.items.filter(i => i.kind === 'check' && C.terms[0].chapters.includes(i.ch)).map(i => ({ ...i, difficulty: C.difficulty[i.id] ?? 0 }));
    return placementNext(pool, theta, used)?.id;
  };
  while (n < maxN) {
    const id = nextId(); if (!id) break; used.add(id);
    const q = itemRef(id), qtype = qtypeOf(id) || q?.t; if (!q) { n++; continue; }
    bar.firstChild.style.width = (n / maxN * 100) + '%';
    let hints = 0; const t0 = performance.now();
    const ui = renderQ(q, body, () => (checkB.disabled = !ui.ready()));
    if (window.__eb) window.__eb.q = { id, ...q };
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    checkB.disabled = true; checkB.textContent = 'Check';
    hintB.onclick = async () => {
      if (freeHints <= 0) { if ((S.student?.hints ?? 0) <= 0) return toast('No hints left. Get more in the Store.'); try { await rpc('use_hint'); } catch (e) { return toast(e.message); } } else freeHints--;
      if (ui.hint()) hints++; else toast('No more hints for this one.');
    };
    await new Promise(r => (checkB.onclick = r));
    const sc = ui.local(), ms = Math.round(performance.now() - t0), ok = sc >= 0.999;
    const k = C.items.get(id)?.concept, pPred = predict(S.mastery[k] ?? 0.2, qtype, S.student?.theta ?? 0, C.difficulty[id] ?? 0);
    const marks = q.marks || 1; total += marks; got += sc * marks; answers.push({ difficulty: C.difficulty[id] ?? 0, correct: ok });
    const chId = C.items.get(id)?.ch; if (chId) { const r = (byCh[chId] ||= { got: 0, total: 0 }); r.got += sc * marks; r.total += marks; }
    if (kind === 'placement') theta = placementTheta(answers);
    if (k) S.mastery[k] = bktUpdate(S.mastery[k] ?? 0.2, ok, guessOf(qtype, { hints, ms }));
    const req = submitAttempts([{ session_id: sid, session_kind: sKind, session_ref: kind === 'practice' || kind === 'placement' ? null : ref, item_id: id, mode, response: ui.response(), ms, hints, p_pred: pPred }]);
    body.querySelectorAll('.opt,.chip,.dchip').forEach(b => (b.disabled = true));
    const fb = el('div', 'feedback ' + (ok ? 'good' : 'bad'));
    if (ok) { sfx('good'); haptic('success'); bee.mood('joy'); fb.innerHTML = `${px('check', 26)}<b>${pick(PRAISE)}</b>`; starBurst(checkB, 10); }
    else { sfx('bad'); haptic('error'); bee.mood('think'); fb.innerHTML = `${px('cross', 26)}<b>${sc > 0 ? 'Partly right.' : pick(COMFORT)}</b><p>Answer: ${esc(ui.answer())}</p>${q.why ? `<p class="why">${esc(q.why)}</p>` : ''}`; if (graded && S.student) { S.student.lives = Math.max(0, (S.student.lives ?? 5) - 1); showLives(); lives.classList.add('lost'); setTimeout(() => lives.classList.remove('lost'), 600); } }
    body.append(fb); fb.scrollIntoView({ block: 'nearest', behavior: mix.reduced ? 'auto' : 'smooth' });
    checkB.disabled = false; checkB.textContent = 'Continue'; checkB.focus();
    req.then(r => { const x = r?.results?.[0]; if (x?.error === 'no lives' && S.student) S.student.lives = 0; showLives(); });
    await new Promise(r => (checkB.onclick = r));
    ui.destroy?.(); n++;
    if (graded && (S.student?.lives ?? 1) <= 0 && n < maxN && !heartsTold) { heartsTold = true; toast('Out of lives. Keep going: your answers still count. Pots wait for a life.'); }
  }
  bar.firstChild.style.width = '100%';
  const score = total ? got / total : 0;
  const res = await finishSession(sid, sKind, kind === 'practice' || kind === 'placement' ? null : ref, kind === 'placement' ? { theta } : {});
  if (k_concepts(ids).length) k_concepts(ids).forEach(c => (S.mastery[c] ?? 0) >= 0.6 && resolveDoubts(c));
  if (gone()) return;  // the student moved on: keep the work above, skip only the results screen
  const fs = res?.score ?? score; results({ kind, ref, byCh, score: fs, stars: kind === 'lesson' ? (fs >= 1 ? 3 : fs >= 0.75 ? 2 : fs >= 0.6 ? 1 : 0) : null, earned: res?.earned ?? 0, achievements: res?.achievements || [], offline: !res });
});
const k_concepts = ids => [...new Set(ids.map(i => C.items.get(i)?.concept).filter(Boolean))];

export async function results({ kind, ref, score, stars, earned, achievements, offline, byCh = {} }) {
  const s = screen('results');
  const pct = Math.round(score * 100), pass = score >= PASS;
  const b = el('div', 'res-bee'); s.append(b);
  const bee = avatar(b, S.student?.bee || 'pip', S.student?.equipped || {}); bee.mood(pass ? 'joy' : 'think', 2500);
  s.append(el('h2', '', kind === 'placement' ? 'Thanks! I know your level now.' : pass ? 'Well done!' : 'Good effort!'));
  if (stars != null) s.append(el('div', 'res-stars', [0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${300 + i * 250}ms">★</span>`).join('')));
  s.append(el('div', 'res-row', `<div><b>${pct}%</b><small>score</small></div><div><b>+${earned}</b><small>Pots</small></div>`));
  if (offline) s.append(el('p', 'note', 'Saved on this phone. It will sync when you are online.'));
  if (kind === 'placement') s.append(el('p', 'note', 'Every learner starts at Chapter 1. Questions and explanations will now adjust to you.'));
  else if (kind === 'exam') {
    const weak = Object.entries(byCh).filter(([, r]) => r.total && r.got / r.total < PASS).map(([c]) => chapter(c)).sort((a, b) => a.no - b.no);
    s.append(el('p', 'note', weak.length ? `Revise: ${weak.map(c => `Chapter ${c.no} (${esc(c.n)})`).join(', ')}.` : 'Every chapter at 60% or more.'));
    if (!pass) s.append(el('p', 'note', `Aim for ${Math.round(PASS * 100)}% or more. Practise the chapters above, then try again.`));
  }
  else if (!pass && kind !== 'practice') s.append(el('p', 'note', `You need ${Math.round(PASS * 100)}% to move on. Try the class again or practise.`));
  if (pass && kind !== 'practice') { confetti(); sfx('levelup'); haptic('heavy'); }
  const row = el('div', 'res-btns');
  const again = el('button', 'btn', px('replay', 20) + 'Try again'); again.onclick = () => go(`/quiz/${kind}/${ref}`);
  const home = el('button', 'btn honey', 'Continue'); home.onclick = () => go(kind === 'lesson' ? `/lesson/${ref}` : '/home');
  if (kind !== 'placement') row.append(again); row.append(home); s.append(row);
  const at = location.hash;
  for (const a of achievements) if (location.hash === at && s.isConnected) await modal({ title: 'Achievement!', html: `<p><b>${esc(a.name || a.id)}</b></p><p>${esc(a.description || '')}</p>`, art: 'crown', sound: 'unlock' });
}

// ---------- assignments ----------
route('/assign/:id', async id => {
  const L = lesson(id); if (!L?.assign || !opened().lessons.has(id)) return go('/home');
  const s = screen('assign', { title: 'Hands-on task' });
  const body = el('div', 'qbody'), foot = el('div', 'qfoot'), checkB = el('button', 'btn honey big', 'Check'), hintB = el('button', 'btn small', px('bulb', 20) + '<span>Hint</span>');
  checkB.disabled = true; s.append(body, foot); foot.append(hintB, checkB);
  const ui = renderQ(L.assign, body, () => (checkB.disabled = !ui.ready()));
  let hints = 0; hintB.onclick = () => { if (ui.hint()) hints++; };
  onLeave(() => ui.destroy?.());
  const t0 = performance.now();
  await new Promise(r => (checkB.onclick = r));
  const sc = ui.local(), sid = uuid();
  body.classList.add('locked'); checkB.disabled = true; checkB.innerHTML = '<i class="spin"></i>'; hintB.disabled = true;
  const fb = el('div', 'feedback ' + (sc >= 0.999 ? 'good' : 'bad'), `${px(sc >= 0.999 ? 'check' : 'cross', 26)}<b>${sc >= 0.999 ? 'All correct!' : `You got ${Math.round(sc * 100)}%`}</b>${sc < 1 ? `<p>${esc(ui.answer())}</p>` : ''}<p class="why">${esc(L.assign.why || '')}</p>`);
  body.append(fb); sfx(sc >= 0.999 ? 'good' : 'bad');
  await submitAttempts([{ session_id: sid, session_kind: 'assign', session_ref: id, item_id: `${id}.as`, mode: 'assign', response: ui.response(), ms: Math.round(performance.now() - t0), hints }]);
  const r = await finishSession(sid, 'assign', id);
  checkB.disabled = false; checkB.textContent = 'Continue'; checkB.onclick = () => results({ kind: 'assign', ref: id, score: r?.score ?? sc, earned: r?.earned ?? 0, achievements: r?.achievements || [], offline: !r });
});

// ---------- flashcards: add a lesson's cards to Recall ----------
route('/cards/:id', async id => {
  const L = lesson(id); if (!L || !opened().lessons.has(id)) return go('/home');
  const ids = L.cards.map((_, i) => `${id}.k${i}`);
  return recallSession(ids, { title: 'Flashcards: ' + L.title, kind: 'cards', ref: id });
});
// ---------- Recall: FSRS-scheduled review ----------
export function dueCards(now = Date.now()) {
  const due = Object.values(S.memory).filter(m => new Date(m.due).getTime() <= now).sort((a, b) => new Date(a.due) - new Date(b.due)).map(m => m.item_id);
  const o = opened(), newOnes = [];
  for (const id of o.lessons) { if (!(S.lessons[id]?.class_done || (S.lessons[id]?.best ?? 0) > 0)) continue; lesson(id).cards.forEach((_, i) => { const k = `${id}.k${i}`; if (!S.memory[k]) newOnes.push(k); }); }
  return { due, newOnes: newOnes.slice(0, 8) };
}
route('/recall', () => { const { due, newOnes } = dueCards(); return recallSession([...due.slice(0, 20), ...newOnes].slice(0, 20), { title: 'Recall', kind: 'recall', ref: null, empty: !due.length && !newOnes.length }); });
async function recallSession(ids, { title, kind, ref, empty }) {
  const gone = leaving();
  const s = screen('recall', { title, backTo: kind === 'cards' ? `/lesson/${ref}` : '/home' });
  if (empty || !ids.length) { s.append(el('div', 'empty', `${px('brain', 72)}<h2>All caught up!</h2><p>Cards come back here just before you would forget them. Finish a class to add new cards.</p>`)); return; }
  const meter = el('div', 'qbar', '<i></i>'), card = el('div', 'flash'), ctl = el('div', 'flash-ctl'), heard = el('div', 'heard');
  s.append(meter, card, heard, ctl);
  const sid = uuid(); let n = 0;
  for (const id of ids) {
    const q = itemRef(id); if (!q) continue;
    meter.firstChild.style.width = n / ids.length * 100 + '%';
    card.className = 'flash'; card.innerHTML = `<div class="f-front">${artHTML(q.art || 'cards', 88, { animate: false })}<p>${esc(q.q)}</p></div><div class="f-back"><b>${esc(q.a)}</b></div>`;
    heard.textContent = ''; ctl.innerHTML = '';
    const mic = el('button', 'btn sky', px('mic', 22) + 'Say it'), flip = el('button', 'btn honey', px('cards', 22) + 'Show answer');
    mic.dataset.sfx = 'mic'; flip.dataset.sfx = 'flip';
    if (online()) ctl.append(mic); ctl.append(flip);
    let spokenOk = null;
    const shown = new Promise(res => {
      flip.onclick = () => res();
      mic.onclick = async () => {
        if (mic._r) return mic._r.stop();
        try { mic._r = await V.listen(); mic.classList.add('rec'); const blob = await mic._r.result; mic.classList.remove('rec'); mic._r = null;
          heard.textContent = '…'; const t = await V.transcribe(blob); heard.textContent = `“${t.transcript}”`;
          const j = await checkSpoken(id, t.transcript); spokenOk = !!j.ok; res();
        } catch (e) { mic.classList.remove('rec'); mic._r = null; toast(e.message); }
      };
    });
    await shown; card.classList.add('flipped');
    ctl.innerHTML = '';
    const grades = [[1, 'Again', 'berry'], [2, 'Hard', ''], [3, 'Good', 'leaf'], [4, 'Easy', 'sky']];
    const memo = S.memory[id];
    const g = await new Promise(res => grades.forEach(([v, label, cls]) => {
      const nx = fsrs(memo, v); const b = el('button', 'btn grade ' + cls, `${label}<small>${v === 1 ? '10 min' : nx.days + 'd'}</small>`);
      if (spokenOk != null && ((spokenOk && v === 3) || (!spokenOk && v === 1))) b.classList.add('suggest');
      b.onclick = () => res(v); ctl.append(b);
    }));
    const nx = fsrs(memo, g); saveMemory(id, nx);
    submitAttempts([{ session_id: sid, session_kind: kind, session_ref: ref, item_id: id, mode: 'recall', response: spokenOk != null ? { ok: spokenOk && g >= 2, voice: true } : { ok: g >= 3 }, ms: 0 }]);
    sfx(g >= 3 ? 'good' : 'flip'); n++;
  }
  meter.firstChild.style.width = '100%';
  const r = await finishSession(sid, kind, ref);
  if (gone()) return;
  results({ kind: kind === 'cards' ? 'cards' : 'recall', ref, score: r?.score ?? 1, earned: r?.earned ?? 0, achievements: r?.achievements || [], offline: !r });
}

// ---------- what next (home card) ----------
export function nextUp() {
  const o = opened();
  let current = null;
  for (const ch of C.chapters) for (const sct of ch.sections) if (!current && o.lessons.has(sct.id) && (S.lessons[sct.id]?.best ?? 0) < PASS) current = sct.id;
  const rec = recommend({ concepts: conceptList(), mastery: S.mastery, memory: Object.values(S.memory), open: o, current });
  return { current, rec, open: o };
}
