// EazyBee v2 app shell: start-up, sign-in (student / grown-up), home path, store, profile, grown-up dashboard,
// updates and the Bee Dash game. Learning screens live in learn.js.
import './sprites2.js';
import { fieldLink, vista } from './field.js';
import { route, go, back, render, here, screen, sheet, modal, toast, confetti, sleep, avatar, stat, el, esc, $, app, setParentCheck, onLeave, costumeArt, installSpeechPill } from './ui.js';
import { px } from './pixel.js';
import { artHTML } from './hdart.js';
import { installSkin } from './frames.js';
import { drawTrails } from './trail.js';
import { Bee, CREW } from './bee.js';
import { sfx, haptic, installTouch, prefs, savePrefs, countUp } from './fx.js';
import { mix, saveMix, startMusic, stopMusic, setSong, audioCtx } from './audio.js';
import * as V from './voice.js';
import { runner } from './runner.js';
import { CONFIG } from './config.js';
import { C, useBundle, lesson, chapter } from './content.js';
import * as Cl from './cloud.js';
import { S, me } from './cloud.js';
import { opened, nextUp, dueCards, HEXA, doubtChat } from './learn.js';
import { PASS, pathSteps } from './models.js';

const NATIVE = !!window.Capacitor?.isNativePlatform?.();
const Plugins = window.Capacitor?.Plugins || {};
const STUDENT_BEES = [...CREW.map(c => c.id), 'guru', 'nix', 'comb'];
const BEE_NAME = id => CREW.find(c => c.id === id)?.n || { guru: 'Guru Buzz', nix: 'Ninja Nix', comb: 'Captain Comb' }[id] || 'Bee';
const INTERESTS = [['cricket', 'ruler'], ['football', 'wheel'], ['superheroes', 'star'], ['cartoons', 'chat'], ['games', 'crown'], ['music', 'speaker'], ['cooking', 'egg'], ['animals', 'frog'], ['space', 'planet'], ['stories', 'book'], ['art', 'pen'], ['dance', 'flame']];
setParentCheck(() => me.role === 'guardian');

// ---------- start-up ----------
async function boot() {
  installSkin(); installTouch(); installSpeechPill();
  // each screen has its song: the classroom is calm, quizzes are focused, everything else is the home tune
  const songFor = () => { const r = here(); return r.startsWith('/class') ? 'class' : /^\/(quiz|recall|cards)/.test(r) ? 'quiz' : 'home'; };
  setSong(songFor()); addEventListener('eb-route', () => setSong(songFor()));
  app().insertAdjacentHTML('beforeend', '<section class="scr boot"><div class="logo"><b>Eazy</b><b>Bee</b></div><i class="spin"></i></section>');
  document.documentElement.style.fontSize = (mix.text || 100) + '%';
  const t0 = performance.now();
  const b = await Cl.loadContent(); useBundle(b);
  V.loadAudioIndex();
  await Cl.whoAmI().catch(() => { });
  if(NATIVE && me.role==='student' && !location.hash && !location.search){
    // Keep the existing release gate available to returning students.
    const update=await Cl.latestRelease().catch(()=>null);
    if(!update || update.version_code<=CONFIG.versionCode){
      location.replace('science.html?from=welcome');return;
    }
  }
  if (me.role === 'student') {
    // offline-first: with a cached state the app opens at once and refreshes in the background
    const fresh = Cl.loadState().then(() => { if (['/home', '/me', '/store'].includes(here()) && !document.querySelector('.sheet.on, .modal')) render(); }).catch(() => { });
    if (!S.updated) await fresh;
    Cl.startRealtime(); Cl.flush(); loadDifficulty();
  }
  window.__eb = { boot_ms: Math.round(performance.now() - t0), content_version: C.bundle.version };
  Cl.checkContentUpdate(C.bundle).then(nb => { if (nb) { useBundle(nb); toast('New lessons downloaded.'); if (here() === '/home') render(); } });
  if (NATIVE) setupNative();
  Cl.loadConfig(applyConfig);
  Cl.sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') go('/welcome', { replace: true }); });
  Cl.onChange(w => { if (w === 'state') paintBar(); if (String(w).startsWith('achievement:')) toast(px('crown', 18) + ' New achievement!'); });
  const first = () => { audioCtx(); if (me.role === 'student') startMusic(); removeEventListener('pointerdown', first); };
  addEventListener('pointerdown', first);
  const last = (() => { try { return localStorage.getItem('eb.last'); } catch { return null; } })();
  const safe = p => p && /^\/(home|lesson\/[\w]+|recall|store|me|parent(\/[\w-]+)?)$/.test(p);
  if (!me.role) go('/welcome', { replace: true });
  else if (me.role === 'guardian') go(here().startsWith('/parent') ? here() : '/parent', { replace: true });
  else if (!S.student?.settings?.placed && !S.student?.settings?.skipPlacement) go('/placement', { replace: true });
  else go(safe(here()) ? here() : safe(last) ? last : '/home', { replace: true });
  if (NATIVE && CONFIG.channel !== 'dev') checkUpdate(true);
  Cl.verifyAccount().then(gone => { if (gone) { go('/welcome', { replace: true }); modal({ title: 'Please sign in again', html: '<p>That account no longer exists on the server. Create a new student account, or sign in with another one.</p>', art: 'lock' }); } });
}
async function loadDifficulty() { try { const rows = await Cl.fetchTable('items', q => q.select('id,difficulty').eq('status', 'live')); rows.forEach(r => (C.difficulty[r.id] = r.difficulty)); } catch { } }
function setupNative() {
  Plugins.App?.addListener('backButton', () => { if (!back()) Plugins.App.minimizeApp?.(); });
  Plugins.App?.addListener('appStateChange', s => { if (s.isActive) { Cl.flush(); if (me.role === 'student') Cl.loadState().catch(() => { }); } else { V.stopAll(); stopMusic(); } });
  Plugins.App?.addListener('appUrlOpen', async e => { if (String(e.url).includes('auth')) { const u = new URL(e.url.replace('#', '?')); const at = u.searchParams.get('access_token'), rt = u.searchParams.get('refresh_token'); if (at && rt) { await Cl.sb.auth.setSession({ access_token: at, refresh_token: rt }); await Cl.whoAmI(); go(me.role === 'guardian' ? '/parent' : '/home'); } } });
}

// ---------- live config: seasonal theme + banner (changes apply in open apps via realtime) ----------
const SEASONS = new Set(['monsoon', 'diwali', 'winter', 'summer', 'exam']);
function applyConfig(cfg) {
  const id = cfg.season?.id;
  document.documentElement.classList.forEach(c => c.startsWith('season-') && document.documentElement.classList.remove(c));
  if (SEASONS.has(id)) document.documentElement.classList.add('season-' + id);
  if (here() === '/home' && !document.querySelector('.sheet.on, .modal')) render();
}
function seasonBanner() {
  const b = Cl.CFG.season?.banner || (Cl.CFG.announcement?.title ? Cl.CFG.announcement : null);
  if (!b?.title) return null;
  const card = el('div', 'season-banner', `${px(b.art || 'star', 34)}<span><b>${esc(b.title)}</b>${b.text ? `<small>${esc(b.text)}</small>` : ''}</span>`);
  if (b.route && /^\/[\w/-]+$/.test(b.route)) { card.classList.add('tap'); card.onclick = () => go(b.route); }
  return card;
}

// ---------- welcome + sign-in ----------
route('/welcome', () => {
  stopMusic();
  if(NATIVE){
    const page=screen('science-welcome');
    const logo=el('div','first-brand','<img src="science/art/welcome-still.webp" alt="Prof. Hexa"><h1>Eazy<span>Bee</span></h1><p>Discover Class 6 science.</p>');
    const controls=el('div','first-actions');
    const begin=el('button','start-science','Get started');
    begin.onclick=()=>location.assign('science.html?from=welcome&new');
    const login=el('button','lab-login','Student or grown-up sign in');
    login.onclick=async()=>{
      const choice=await modal({title:'Who’s signing in?',buttons:[{label:'Student',value:'student',cls:'honey'},{label:'Grown-up',value:'grownup'}]});
      if(choice==='student')location.assign('science.html?from=welcome');
      else if(choice)go('/'+choice);
    };
    controls.append(begin,login);
    page.append(logo,controls);
    return;
  }
  const s = screen('welcome');
  const sky = el('div', 'sky-bees'); s.append(sky);
  ['pip', 'lulu', 'zip', 'kiki', 'ivy'].forEach((id, i) => { const b = el('div', 'sky-bee'); b.style.cssText = `left:${8 + i * 19}%;animation-delay:${i * .4}s`; sky.append(b); new Bee(b, id); });
  s.append(el('div', 'logo', '<b>Eazy</b><b>Bee</b>'), el('p', 'tag', 'CBSE Class 6 Science, the fun way'));
  const stu = el('button', 'btn honey big wide', px('star', 24) + "I'm a student"), gr = el('button', 'btn wide', px('home', 24) + "I'm a grown-up");
  stu.onclick = () => go('/student'); gr.onclick = () => go('/grownup');
  s.append(el('div', 'welcome-btns'), el('p', 'fine', 'Grown-ups can follow progress with the child’s Student ID.'));
  const guest = el('button', 'btn wide science-entry', px('book', 24) + 'Open Science Lab');
  guest.onclick = () => location.assign('science.html?from=welcome');
  s.querySelector('.welcome-btns').append(stu, gr, guest);
});
function field(label, attrs = {}) { const w = el('label', 'field', `<span>${esc(label)}</span>`); const i = el('input'); Object.assign(i, attrs); w.append(i); return [w, i]; }
function busy(btn, on, text) { btn.disabled = on; if (on) { btn.dataset.t = btn.innerHTML; btn.innerHTML = '<i class="spin"></i>' + (text || ''); } else if (btn.dataset.t) btn.innerHTML = btn.dataset.t; }

route('/student', () => {
  const s = screen('auth', { title: 'Student', backTo: '/welcome' });
  const tabs = el('div', 'seg', '<button class="on" data-t="in">I have an ID</button><button data-t="new">I am new</button>'); s.append(tabs);
  const body = el('div', 'auth-body'); s.append(body);
  const show = t => {
    tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); body.innerHTML = '';
    if (t === 'new') { const b = el('button', 'btn honey big wide', 'Make my bee'); b.onclick = () => go('/new'); body.append(el('p', '', 'You will pick your bee, tell us what you like, and get your own Student ID.'), b); return; }
    const [f1, code] = field('Student ID', { placeholder: 'BEE-XXXX-XXXX', autocapitalize: 'characters', autocomplete: 'username', spellcheck: false });
    const [f2, pw] = field('Password', { type: 'password', autocomplete: 'current-password' });
    const go1 = el('button', 'btn honey big wide', 'Sign in'), err = el('p', 'err');
    body.append(f1, f2, err, go1);
    go1.onclick = async () => { busy(go1, true); err.textContent = ''; try { await Cl.studentLogin(code.value, pw.value); await Cl.loadState(); Cl.startRealtime(); loadDifficulty(); sfx('unlock'); go('/home', { replace: true }); } catch (e) { err.textContent = e.message; sfx('bad'); } busy(go1, false); };
  };
  tabs.onclick = e => e.target.dataset.t && show(e.target.dataset.t);
  show('in');
});

// onboarding: name → bee → interests → password → ID card
const ONB = { name: '', bee: null, interests: [], grade: 6 };
route('/new', () => {
  const s = screen('onb', { title: 'New student', backTo: '/student' });
  const guide = el('div', 'onb-guide'), gb = el('div', 'mentor-mini'), say = el('div', 'say'); guide.append(gb, say);
  const meter = el('div', 'meter', '<i></i>'), body = el('div', 'onb-body'), next = el('button', 'btn honey big wide', 'Next');
  s.append(meter, guide, body, next);
  const hexa = new Bee(gb, HEXA);
  let step = 0; const N = 4;
  const talk = (t, m = 'happy') => { say.textContent = t; hexa.mood(m, 1400); };
  const paint = () => {
    meter.firstChild.style.width = (step + 1) / N * 100 + '%'; body.innerHTML = ''; next.textContent = step === N - 1 ? 'Create my account' : 'Next';
    if (step === 0) {
      talk("Hi! I'm Prof. Hexa, your science teacher. What should I call you?");
      const [f, i] = field('Your first name', { value: ONB.name, maxLength: 24, autocomplete: 'given-name' }); body.append(f, el('p', 'fine', 'Only your first name. No surname needed.'));
      i.oninput = () => { ONB.name = i.value.trim(); next.disabled = !ONB.name; }; next.disabled = !ONB.name; setTimeout(() => i.focus(), 200);
    } else if (step === 1) {
      talk(`Pick your bee, ${ONB.name}! It will learn and play with you.`);
      const g = el('div', 'bee-grid');
      STUDENT_BEES.forEach((id, k) => { const c = el('button', 'pick' + (ONB.bee === id ? ' sel' : '')); c.style.animationDelay = k * 30 + 'ms'; const h = el('div', 'pick-bee'); c.append(h, el('span', '', esc(BEE_NAME(id)))); new Bee(h, id, { tap: false }); c.onclick = () => { ONB.bee = id; g.querySelectorAll('.pick').forEach(x => x.classList.remove('sel')); c.classList.add('sel'); next.disabled = false; sfx('select'); }; g.append(c); });
      body.append(g); next.disabled = !ONB.bee;
    } else if (step === 2) {
      talk('What do you love? I will use it in my examples.', 'wow');
      const g = el('div', 'chips');
      INTERESTS.forEach(([k, ic]) => { const c = el('button', 'chip' + (ONB.interests.includes(k) ? ' used' : ''), px(ic, 22) + k); c.onclick = () => { const i = ONB.interests.indexOf(k); i >= 0 ? ONB.interests.splice(i, 1) : ONB.interests.length < 4 && ONB.interests.push(k); c.classList.toggle('used', ONB.interests.includes(k)); }; g.append(c); });
      body.append(g, el('p', 'fine', 'Pick up to 4.')); next.disabled = false;
    } else {
      talk('Last step: choose a secret password. Ask a grown-up to help you remember it.', 'wink');
      const [f1, p1] = field('Password (6 or more letters)', { type: 'password', autocomplete: 'new-password' }), [f2, p2] = field('Type it again', { type: 'password', autocomplete: 'new-password' });
      const err = el('p', 'err'); body.append(f1, f2, err);
      next.disabled = false;
      next.onclick = async () => {
        if (p1.value.length < 6) return (err.textContent = 'Use at least 6 letters or numbers.');
        if (p1.value !== p2.value) return (err.textContent = 'The two passwords are different.');
        busy(next, true, 'Making your account…');
        try { const st = await Cl.studentSignup({ name: ONB.name, password: p1.value, bee: ONB.bee, interests: ONB.interests, grade: 6 }); await Cl.loadState(); Cl.startRealtime(); idCard(st.student_code); }
        catch (e) { err.textContent = e.message; busy(next, false); }
      };
      return;
    }
    next.onclick = () => { step++; sfx('select'); paint(); };
  };
  paint();
});
function idCard(code) {
  const s = screen('idcard');
  const b = el('div', 'res-bee'); s.append(b); avatar(b, S.student?.bee || ONB.bee || 'pip').mood('joy', 3000);
  s.append(el('h2', '', `Welcome, ${esc(S.student?.display_name || ONB.name)}!`), el('p', '', 'This is your Student ID. You need it and your password to sign in.'));
  s.append(el('div', 'idcard', `<small>STUDENT ID</small><b>${esc(code)}</b>`));
  s.append(el('p', 'fine', 'Ask a grown-up to write it down. They also need it to follow your progress.'));
  const ok = el('button', 'btn honey big wide', 'I wrote it down'); ok.onclick = () => go('/placement', { replace: true }); s.append(ok);
  confetti(); sfx('levelup');
}
route('/placement', async () => {
  const s = screen('placement');
  const b = el('div', 'res-bee'); s.append(b); new Bee(b, HEXA).mood('wow', 2000);
  s.append(el('h2', '', 'Quick level check'), el('p', '', '6 short questions so I can explain things at your level. No lives are used and nothing is locked by it.'));
  const go1 = el('button', 'btn honey big wide', 'Start'), skip = el('button', 'btn wide', 'Skip for now');
  const mark = async k => { try { await Cl.updateProfile({ settings: { ...(S.student?.settings || {}), [k]: true } }); } catch { } };
  go1.onclick = async () => { await mark('placed'); go('/quiz/placement/start'); };
  skip.onclick = async () => { await mark('skipPlacement'); go('/home', { replace: true }); };
  s.append(go1, skip);
});

route('/grownup', () => {
  const s = screen('auth', { title: 'Grown-up', backTo: '/welcome' });
  const tabs = el('div', 'seg', '<button class="on" data-t="in">Sign in</button><button data-t="new">Create account</button>'); s.append(tabs);
  const body = el('div', 'auth-body'); s.append(body);
  let gOk = false; Cl.googleAvailable().then(v => (gOk = v));
  const show = t => {
    tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); body.innerHTML = '';
    const [fn, nm] = field('Your name', { autocomplete: 'name', maxLength: 40 });
    const [f1, em] = field('Email', { type: 'email', autocomplete: 'email' });
    const [f2, pw] = field('Password', { type: 'password', autocomplete: t === 'new' ? 'new-password' : 'current-password' });
    const btn = el('button', 'btn honey big wide', t === 'new' ? 'Create account' : 'Sign in'), err = el('p', 'err');
    if (t === 'new') body.append(fn); body.append(f1, f2, err, btn);
    btn.onclick = async () => { busy(btn, true); err.textContent = ''; try { if (t === 'new') await Cl.guardianSignup({ email: em.value.trim(), password: pw.value, name: nm.value.trim() || 'Parent' }); else await Cl.guardianLogin(em.value.trim(), pw.value); go('/parent', { replace: true }); } catch (e) { err.textContent = e.message; } busy(btn, false); };
    const g = el('button', 'btn wide google', '<b>G</b> Continue with Google');
    g.onclick = async () => { if (!gOk) return modal({ title: 'Google sign-in is not set up yet', html: '<p>Please use email and password for now.</p>', art: 'lock' }); try { await Cl.googleLogin(); } catch (e) { err.textContent = e.message; } };
    body.append(el('div', 'or', '<span>or</span>'), g);
  };
  tabs.onclick = e => e.target.dataset.t && show(e.target.dataset.t);
  show('in');
});

// ---------- home: Term → Chapter → Lesson path ----------
let bar = null;
function paintBar() {
  if (!bar?.isConnected || !S.student) return;
  const st = S.student;
  bar.querySelector('.pots b') && (bar.querySelector('.pots b').textContent = st.pots ?? 0);
  bar.querySelector('.lives b') && (bar.querySelector('.lives b').textContent = st.lives ?? 5);
  bar.querySelector('.streak b') && (bar.querySelector('.streak b').textContent = st.streak ?? 0);
}
function topStats() {
  const st = S.student || {};
  bar = el('div', 'stats');
  const me1 = el('button', 'me-chip'); me1.setAttribute('aria-label', 'My bee'); me1.onclick = () => go('/me');
  avatar(me1, st.bee || 'pip', st.equipped || {}, { tap: false });
  const pots = stat('honey', st.pots ?? 0, 'Pots', 'pots'), lives = stat('heart', st.lives ?? 5, 'Lives', 'lives'), streak = stat('flame', st.streak ?? 0, 'Day streak', 'streak');
  pots.classList.add('tap'); pots.onclick = () => go('/store'); lives.onclick = () => toast(`${st.lives ?? 5} of 5 lives. At 0 your answers still count, but Pots wait. A new life every 30 minutes, or finish a practice round.`);
  bar.append(me1, pots, lives, streak);
  return bar;
}
function tabsBar(on) {
  const t = el('nav', 'tabs');
  [['home', 'Learn', '/home'], ['brain', 'Recall', '/recall'], ['crown', 'Store', '/store'], ['gear', 'Me', '/me']].forEach(([ic, n, to]) => {
    const b = el('button', 'tab' + (on === to ? ' on' : ''), px(ic, 26) + `<span>${n}</span>`);
    if (to === '/recall') { const d = dueCards(); const c = d.due.length + d.newOnes.length; if (c) b.append(el('i', 'badge', String(Math.min(99, c)))); }
    b.onclick = () => go(to); t.append(b);
  });
  return t;
}
// The roadmap's stops: each step of a lesson opens its own screen (class, quiz, flashcards, task); the chapter
// challenge ends the chapter.
const STEP = {
  class: { route: s => `/class/${s.lesson}`, label: s => lesson(s.lesson).title, locked: 'Pass the quiz before this lesson (60%) to open it.' },
  quiz: { route: s => `/quiz/lesson/${s.lesson}`, label: () => 'Quiz', icon: 'check', locked: 'Watch the class first.' },
  cards: { route: s => `/cards/${s.lesson}`, label: () => 'Flashcards', icon: 'cards', locked: 'Pass the quiz first (60%).' },
  task: { route: s => `/assign/${s.lesson}`, label: () => 'Hands-on task', icon: 'hand', locked: 'Pass the quiz first (60%).' },
  challenge: { route: s => `/quiz/boss/${s.chapter}`, label: () => 'Chapter challenge', icon: 'crown', locked: 'Finish every lesson quiz in this chapter first.' }
};
// the first open stop across the whole path (where the bee stands, and where "Continue" goes)
const firstOpenStep = (open, lessonId) => {
  for (const ch of C.chapters) {
    if (lessonId && !ch.sections.some(x => x.id === lessonId)) continue;
    const st = pathSteps(ch, { lessons: S.lessons, chapters: S.chapters }, open).filter(x => !lessonId || x.lesson === lessonId).find(x => x.state === 'open');
    if (st) return st;
  }
  return null;
};

route('/home', () => {
  if (me.role !== 'student') return go(me.role === 'guardian' ? '/parent' : '/welcome', { replace: true });
  startMusic();
  const s = screen('home');
  s.append(topStats());
  const scroller = el('div', 'path-scroll'); s.append(scroller, tabsBar('/home'));
  const { rec, open } = nextUp();
  const lab = el('button', 'btn wide science-entry', px('book', 22) + 'Open Science Lab');
  lab.onclick = () => location.assign('science.html?from=welcome');
  scroller.append(lab, fieldLink(S, open));
  const sb0 = seasonBanner(); if (sb0) scroller.append(sb0);
  // next-best card
  const r0 = rec[0];
  if (r0) {
    const card = el('button', 'next-card ' + r0.kind);
    const label = r0.kind === 'recall' ? 'Review cards' : r0.kind === 'practice' ? 'Practise' : 'Continue';
    const sub = r0.kind === 'lesson' ? lesson(r0.lesson).title : r0.why;
    card.innerHTML = `${px(r0.kind === 'recall' ? 'brain' : r0.kind === 'practice' ? 'bulb' : 'play', 34)}<span><small>${esc(label)}</small><b>${esc(sub)}</b></span>`;
    card.onclick = () => { const st = r0.kind === 'lesson' && firstOpenStep(open, r0.lesson); go(r0.kind === 'recall' ? '/recall' : r0.kind === 'practice' ? `/quiz/practice/${r0.concept}` : st ? STEP[st.type].route(st) : `/class/${r0.lesson}`); };
    scroller.append(card);
  }
  const termSel = +(sessionStorage.getItem('eb.term') || (open.terms.has(2) ? 2 : 1));
  const seg = el('div', 'seg terms');
  C.terms.forEach(t => { const b = el('button', t.id === termSel ? 'on' : '', esc(t.n) + (open.terms.has(t.id) ? '' : ' ' + px('lock', 16))); b.onclick = () => { sessionStorage.setItem('eb.term', t.id); render(); }; seg.append(b); });
  scroller.append(seg);
  const term = C.terms.find(t => t.id === termSel);
  let idx = 0, beeSet = false;
  for (const chId of term.chapters) {
    const ch = chapter(chId), chOpen = open.chapters.has(chId);
    const head = el('div', 'unit' + (chOpen ? '' : ' locked'), `<div><small>Chapter ${ch.no}</small><b>${esc(ch.n)}</b></div>`);
    head.prepend(vista(ch, !chOpen));
    if (chOpen) {
      const explore = el('button', 'unit-journal', 'Explore');
      explore.setAttribute('aria-label', 'Explore ' + ch.n);
      explore.onclick = () => {
        const first = ch.sections.find(x => open.lessons.has(x.id) && x.concepts?.length);
        if (first) go('/field/' + encodeURIComponent(first.concepts[0].id));
      };
      head.append(explore);
    }
    scroller.append(head);
    const path = el('div', 'path');
    for (const st of pathSteps(ch, { lessons: S.lessons, chapters: S.chapters }, open)) {
      const D = STEP[st.type], isOpen = st.state !== 'locked', done = st.state === 'done', here = st.current && !beeSet;
      const sct = st.lesson && lesson(st.lesson), lp = (st.lesson && S.lessons[st.lesson]) || {};
      const n = el('button', `node step-${st.type}` + (st.type === 'challenge' ? ' boss' : '') + (done ? ' done' : isOpen ? ' open' : ' locked') + (here ? ' current' : ''));
      n.style.setProperty('--x', st.type === 'challenge' ? 0 : [0, 1, 0, -1][idx++ % 4]);
      const icon = !isOpen ? px('lock', 34) : st.type === 'class' ? artHTML(sct.art || ch.art, 34, { animate: false }) : px(D.icon, 34);
      const stars = st.type === 'quiz' && lp.stars ? `<em>${'★'.repeat(lp.stars)}</em>` : '';
      n.innerHTML = `<span class="disc">${icon}</span><span class="nlabel">${esc(D.label(st))}${stars}</span>`;
      n.setAttribute('aria-label', `${D.label(st)}${st.type === 'class' ? ' class' : ''}${done ? ', done' : isOpen ? '' : ', locked'}`);
      n.onclick = () => { if (!isOpen) { sfx('lock'); n.classList.add('shake'); setTimeout(() => n.classList.remove('shake'), 400); return toast(D.locked); } go(D.route(st)); };
      if (here) { beeSet = true; const b = el('div', 'node-bee'); n.append(b); avatar(b, S.student?.bee || 'pip', S.student?.equipped || {}, { tap: false }); }
      path.append(n);
    }
    scroller.append(path);
  }
  const tt = el('button', 'term-test' + (open.termTest.has(term.id) ? '' : ' locked'), `${px(open.termTest.has(term.id) ? 'star' : 'lock', 30)}<b>${esc(term.n)} test</b><small>${open.termTest.has(term.id) ? 'Mixed questions from every chapter' : 'Pass every chapter challenge to unlock'}</small>`);
  tt.onclick = () => open.termTest.has(term.id) ? go(`/quiz/term/${term.id}`) : sfx('lock');
  scroller.append(tt);
  // Keep the personalised activities in view. Jump down the trail on request.
  const currentNode = s.querySelector('.node.current');
  if (currentNode) {
    const jump = el('button', 'unit-journal', 'Find me');
    jump.onclick = () => { currentNode.scrollIntoView({ block: 'center', behavior: mix.reduced ? 'auto' : 'smooth' }); currentNode.focus({ preventScroll: true }); };
    seg.append(jump);
  }
  // pixel skin: dirt trail behind the stones, redrawn when the screen resizes or the fonts settle
  const trails = () => drawTrails(s); requestAnimationFrame(trails); document.fonts?.ready.then(trails);
  let rt; const onResize = () => { clearTimeout(rt); rt = setTimeout(trails, 120); };
  window.addEventListener('resize', onResize); onLeave(() => window.removeEventListener('resize', onResize));
});

// ---------- store ----------
route('/store', async () => {
  const s = screen('store'); s.append(topStats());
  const body = el('div', 'store-body', '<div class="loading"><i class="spin"></i></div>'); s.append(body, tabsBar('/store'));
  let items = [];
  for (let a = 0; a < 2 && !items.length; a++) { try { items = await Cl.fetchTable('store_items', q => q.eq('active', true).order('sort')); } catch (e) { if (a) { body.innerHTML = `<p class="err">Could not load the store (${esc(e.message)}).</p>`; const r = el('button', 'btn honey', 'Try again'); r.onclick = () => render(); body.append(r); return; } } }
  body.innerHTML = '';
  const preview = el('div', 'store-preview'); body.append(preview);
  const paintPreview = eq => avatar(preview, S.student?.bee || 'pip', eq || S.student?.equipped || {});
  paintPreview();
  const groups = [['power', 'Power-ups'], ['costume', 'Costumes'], ['game', 'Bee Dash themes']];
  for (const [kind, title] of groups) {
    const list = items.filter(i => (kind === 'power' ? ['life', 'lives_full', 'hints', 'shield'].includes(i.kind) : i.kind === kind));
    if (!list.length) continue;
    body.append(el('h3', '', esc(title)));
    const grid = el('div', 'shop-grid');
    for (const it of list) {
      const owned = S.inventory.includes(it.id), equipped = Object.values(S.student?.equipped || {}).includes(it.id);
      const art = costumeArt(it.id) || it.art || { life: 'heart', lives_full: 'heart', hints: 'bulb', shield: 'flame' }[it.kind] || 'star';
      const c = el('div', 'shop-card' + (owned ? ' owned' : ''), `${px(art, 48)}<b>${esc(it.name)}</b><small>${esc(it.description || '')}</small>`);
      const btn = el('button', 'btn small ' + (owned ? (equipped ? '' : 'leaf') : 'honey'), owned ? (equipped ? 'Wearing' : 'Wear') : px('honey', 16) + it.price);
      if (owned && equipped) btn.disabled = true;
      if (kind === 'costume' && !owned) c.onpointerenter = () => paintPreview({ ...(S.student?.equipped || {}), [it.slot]: it.id });
      btn.onclick = async () => {
        if (owned) { try { await Cl.rpc('equip_item', { p_slot: it.slot, p_item: it.id }); S.student.equipped = { ...(S.student.equipped || {}), [it.slot]: it.id }; sfx('select'); render(); } catch (e) { toast(e.message); } return; }
        if ((S.student?.pots ?? 0) < it.price) { sfx('bad'); return toast(`You need ${it.price - (S.student?.pots ?? 0)} more Pots. Earn them in lessons, Recall and Bee Dash.`); }
        const ok = await modal({ title: `Buy ${it.name}?`, html: `<p>${px('honey', 18)} ${it.price} Pots</p>`, art, buttons: [{ label: 'Buy', value: true, cls: 'honey' }, { label: 'Cancel', value: false }] });
        if (!ok) return;
        busy(btn, true);
        try { await Cl.rpc('buy_item', { p_item: it.id, p_idem: Cl.uuid() }); if (['costume', 'game'].includes(it.kind)) S.inventory.push(it.id); sfx('coin'); haptic('success'); confetti(20); toast(`${esc(it.name)} is yours!`); render(); }
        catch (e) { toast(e.message); busy(btn, false); }
      };
      c.append(btn); grid.append(c);
    }
    body.append(grid);
  }
});

// ---------- me: profile, achievements, settings, grown-up link, game ----------
route('/me', async () => {
  const st = S.student || {};
  const s = screen('me'); const body = el('div', 'me-body'); s.append(body, tabsBar('/me'));
  const top = el('div', 'me-top'), ab = el('div', 'me-bee'); top.append(ab, el('div', '', `<b>${esc(st.display_name || '')}</b><button class="idchip" aria-label="Copy Student ID">${esc(st.student_code || '')} ${px('cards', 14)}</button>`));
  body.append(top); avatar(ab, st.bee || 'pip', st.equipped || {});
  top.querySelector('.idchip').onclick = () => { navigator.clipboard?.writeText(st.student_code || ''); toast('Student ID copied'); };
  body.append(el('div', 'me-stats', `<div>${px('honey', 22)}<b>${st.pots ?? 0}</b><small>Pots</small></div><div>${px('flame', 22)}<b>${st.streak ?? 0}</b><small>Streak</small></div><div>${px('star', 22)}<b>${st.best_streak ?? 0}</b><small>Best</small></div><div>${px('brain', 22)}<b>${Object.values(S.mastery).filter(p => p >= 0.85).length}</b><small>Mastered</small></div>`));
  const actions = el('div', 'me-actions');
  const A = (ic, t, fn, cls = '') => { const b = el('button', 'row-btn ' + cls, px(ic, 26) + `<span>${esc(t)}</span>`); b.onclick = fn; actions.append(b); };
  A('wheel', 'Play Bee Dash (earn Pots)', () => go('/game'));
  A('star', 'Change my bee', () => pickBee());
  A('home', 'Link a grown-up', () => linkCode());
  A('bulb', 'Practise weak spots', () => go('/quiz/practice/auto'));
  body.append(actions);
  // achievements
  body.append(el('h3', '', 'Achievements'));
  const ag = el('div', 'ach-grid'); body.append(ag);
  Cl.fetchTable('achievements', q => q.order('sort')).then(rows => rows.forEach(a => { const got = S.achievements.includes(a.id); ag.append(el('div', 'ach' + (got ? ' got' : ''), `${px(got ? a.art || 'crown' : 'lock', 34)}<b>${esc(a.name)}</b><small>${esc(a.description || '')}</small>`)); })).catch(() => ag.append(el('p', 'fine', 'Connect to see achievements.')));
  // settings
  body.append(el('h3', '', 'Sound and display'));
  const set = el('div', 'settings'); body.append(set);
  const slider = (label, key, min, max, stepv, fmt = v => Math.round(v * 100) + '%') => {
    const w = el('label', 'slider', `<span>${label}</span><output>${fmt(mix[key])}</output>`); const r = el('input'); Object.assign(r, { type: 'range', min, max, step: stepv, value: mix[key] }); r.setAttribute('aria-label', label);
    r.oninput = () => { mix[key] = +r.value; w.querySelector('output').textContent = fmt(mix[key]); saveMix(); if (key === 'speed') V.setSpeed(mix.speed); if (key === 'music') { mix.music > 0 ? startMusic() : stopMusic(); } };
    r.onchange = () => { if (key === 'voice' || key === 'speed') V.say('This is how I sound.', null); if (key === 'sfx') sfx('coin'); };
    w.append(r); set.append(w);
  };
  slider('Music', 'music', 0, 1, 0.05); slider('Sound effects', 'sfx', 0, 1, 0.05); slider('Teacher voice', 'voice', 0, 1, 0.05); slider('Speaking speed', 'speed', 0.75, 1.25, 0.05, v => v.toFixed(2) + '×');
  mix.text = mix.text || 100; slider('Text size', 'text', 85, 130, 5, v => Math.round(v) + '%');
  set.lastChild.querySelector('input').addEventListener('input', () => (document.documentElement.style.fontSize = mix.text + '%'));
  const tog = (label, get, setv) => { const w = el('label', 'toggle', `<span>${label}</span>`); const c = el('input'); c.type = 'checkbox'; c.checked = get(); c.onchange = () => { setv(c.checked); sfx('toggle'); }; w.append(c, el('i')); set.append(w); };
  tog('Less motion', () => !!mix.reduced, v => { mix.reduced = v; saveMix(); });
  tog('Vibration', () => prefs.haptics, v => { prefs.haptics = v; savePrefs(); });
  // account
  body.append(el('h3', '', 'Account'));
  const acc = el('div', 'me-actions'); body.append(acc);
  const B2 = (ic, t, fn, cls = '') => { const b = el('button', 'row-btn ' + cls, px(ic, 24) + `<span>${esc(t)}</span>`); b.onclick = fn; acc.append(b); };
  if (NATIVE) B2('replay', 'Check for app update', () => checkUpdate(false));
  B2('lock', 'Privacy', () => modal({ title: 'Your privacy', html: '<p>We keep only your first name, your bee, your interests and your learning progress. Doubts you ask are saved so Prof. Hexa can help you later. Nothing is shown to other students. Only grown-ups you link can see your progress.</p>', art: 'lock' }));
  B2('back', 'Sign out', async () => { if (await modal({ title: 'Sign out?', html: `<p>You will need your ID <b>${esc(st.student_code || '')}</b> and password to sign in again.</p>`, buttons: [{ label: 'Sign out', value: true, cls: 'berry' }, { label: 'Cancel', value: false }] })) { stopMusic(); await Cl.logout(); go('/welcome', { replace: true }); } });
  B2('cross', 'Delete my account', async () => {
    const a = await modal({ title: 'Delete account?', html: '<p>This removes your progress, Pots and items for ever. Ask a grown-up first.</p>', buttons: [{ label: 'Delete for ever', value: true, cls: 'berry' }, { label: 'Keep it', value: false }] });
    if (!a) return; try { await Cl.deleteAccount(); go('/welcome', { replace: true }); toast('Account deleted.'); } catch (e) { toast(e.message); }
  }, 'danger');
  body.append(el('p', 'fine ver', `EazyBee ${CONFIG.versionName || 'web'} · content v${C.bundle.version}${Cl.pending() ? ` · ${Cl.pending()} to sync` : ''}`));
});
function pickBee() {
  const g = el('div', 'bee-grid');
  const sh = sheet(el('div', '', '<h3>Choose your bee</h3>'));
  STUDENT_BEES.forEach(id => { const c = el('button', 'pick' + (S.student?.bee === id ? ' sel' : '')); const h = el('div', 'pick-bee'); c.append(h, el('span', '', esc(BEE_NAME(id)))); new Bee(h, id, { tap: false }); c.onclick = async () => { try { await Cl.updateProfile({ bee: id }); sfx('select'); sh.close(); render(); } catch (e) { toast(e.message); } }; g.append(c); });
  sh.el.append(g);
}
async function linkCode() {
  try {
    const r = await Cl.rpc('create_link_code');
    await modal({ title: 'Link a grown-up', html: `<p>On the grown-up’s phone: EazyBee → I’m a grown-up → Add child. Enter:</p><div class="idcard"><small>STUDENT ID</small><b>${esc(S.student.student_code)}</b></div><div class="idcard code"><small>CODE (15 min)</small><b>${esc(r.code)}</b></div>`, art: 'home' });
  } catch (e) { toast(e.message); }
}

// ---------- Bee Dash (Dino game) ----------
route('/game', () => {
  const s = screen('game', { title: 'Bee Dash' });
  const theme = S.student?.equipped?.game; if (theme) s.classList.add('theme-' + theme.replace('game_', ''));
  const cv = el('canvas', 'runner'), info = el('div', 'game-info', 'Tap to jump. Collect flowers for Pots (max 5 a run, 20 a day).'), sc = el('div', 'game-score', '0');
  s.append(sc, cv, info);
  const run = Cl.uuid(), t0 = performance.now(); let score = 0, sent = false;
  const g = runner(cv, { bee: S.student?.bee || 'pip', onScore: n => { score = n; sc.textContent = n; sfx('coin'); }, onJump: () => sfx('chirp'), onHit: () => { sfx('bad'); haptic('error'); } });
  const finish = async () => {
    if (sent) return; sent = true; g.stop();
    if (!score) return;
    try { const r = await Cl.rpc('game_reward', { p_run: run, p_collected: score, p_ms: Math.round(performance.now() - t0) }); if (r.earned) toast(`+${r.earned} Pots from Bee Dash!`); else toast('Daily Bee Dash Pots reached. Play just for fun!'); } catch { }
  };
  const done = el('button', 'btn honey', 'Finish and collect'); done.onclick = async () => { await finish(); go('/me'); }; s.append(done);
  onLeave(finish);
});

// ---------- grown-up dashboard ----------
route('/parent', async () => {
  if (me.role !== 'guardian') return go('/welcome', { replace: true });
  stopMusic();
  const s = screen('parent');
  s.append(el('header', 'p-head', `<div><small>Grown-up</small><b>${esc(me.guardian?.display_name || '')}</b></div>`));
  const out = el('button', 'btn small', 'Sign out'); out.onclick = async () => { await Cl.logout(); go('/welcome', { replace: true }); }; s.querySelector('.p-head').append(out);
  const list = el('div', 'kids', '<div class="loading"><i class="spin"></i></div>'); s.append(list);
  const add = el('button', 'btn honey big wide', px('star', 22) + 'Add a child'); add.onclick = linkChild; s.append(add);
  try {
    const kids = await Cl.rpc('my_children'); list.innerHTML = '';
    if (!kids?.length) list.append(el('p', 'empty-p', 'No child linked yet. Ask your child to open Me → Link a grown-up. Then tap Add a child and enter their Student ID and code.'));
    (kids || []).forEach(k => { const b = el('button', 'kid', `<div class="kid-bee"></div><div><b>${esc(k.name)}</b><small>${esc(k.code)} · ${k.streak || 0}-day streak</small></div>${px('play', 22)}`); new Bee(b.querySelector('.kid-bee'), k.bee || 'pip', { tap: false }); b.onclick = () => go('/parent/' + k.id); list.append(b); });
  } catch (e) { list.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
});
async function linkChild() {
  const box = el('div', 'link-form', '<h3>Add a child</h3><p class="fine">On the child’s phone: Me → Link a grown-up shows a 6-digit code for 15 minutes.</p>');
  const [f1, code] = field('Student ID', { placeholder: 'BEE-XXXX-XXXX', autocapitalize: 'characters' }), [f2, otp] = field('6-digit code', { inputMode: 'numeric', maxLength: 6 });
  const err = el('p', 'err'), btn = el('button', 'btn honey big wide', 'Link'); box.append(f1, f2, err, btn);
  const sh = sheet(box);
  btn.onclick = async () => {
    busy(btn, true); err.textContent = '';
    const n = Cl.normCode(code.value); const full = n.length === 8 ? `BEE-${n.slice(0, 4)}-${n.slice(4)}` : code.value;
    try { const r = await Cl.rpc('link_child', { p_student_code: full, p_code: otp.value.trim() }); sh.close(); toast(`${esc(r.name)} is linked!`); sfx('unlock'); render(); }
    catch (e) { err.textContent = /too many/i.test(e.message) ? 'Too many tries. Wait 15 minutes.' : 'That ID or code is not right, or the code has expired.'; busy(btn, false); }
  };
}
route('/parent/:sid', async sid => {
  if (me.role !== 'guardian') return go('/welcome', { replace: true });
  const s = screen('report', { title: 'Progress', backTo: '/parent' });
  const body = el('div', 'rep', '<div class="loading"><i class="spin"></i></div>'); s.append(body);
  let r; try { r = await Cl.rpc('child_report', { p_student: sid }); } catch (e) { body.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  body.innerHTML = '';
  const st = r.student || {};
  const head = el('div', 'rep-head'), hb = el('div', 'kid-bee'); head.append(hb, el('div', '', `<b>${esc(st.name)}</b><small>${esc(st.code)} · Class ${st.grade || 6}${st.last_day ? ' · last active ' + esc(st.last_day) : ''}</small>`)); new Bee(hb, st.bee || 'pip', { tap: false });
  body.append(head);
  const doneL = (r.lessons || []).filter(l => +l.best >= PASS).length, allL = C.lessons.size;
  const days = Object.keys(r.days || {}).length;
  body.append(el('div', 'me-stats', `<div><b>${doneL}/${allL}</b><small>Lessons passed</small></div><div><b>${st.streak || 0}</b><small>Day streak</small></div><div><b>${days}</b><small>Active days (14)</small></div><div><b>${st.pots ?? 0}</b><small>Pots</small></div>`));
  // chapter progress
  body.append(el('h3', '', 'Chapters'));
  const chg = el('div', 'rep-ch');
  for (const ch of C.chapters) {
    const ls = ch.sections.map(x => (r.lessons || []).find(l => l.lesson === x.id));
    const pct = Math.round(ls.reduce((a, l) => a + Math.min(1, (l?.best || 0) / PASS), 0) / ch.sections.length * 100);
    const boss = +(r.bosses || {})[ch.id] || 0;
    chg.append(el('div', 'rep-row', `<span>${ch.no}. ${esc(ch.n)}</span><i class="barw"><b style="width:${pct}%"></b></i><em>${boss >= PASS ? px('crown', 16) : pct + '%'}</em>`));
  }
  body.append(chg);
  // mastery (weakest first)
  const mast = (r.mastery || []).slice().sort((a, b) => a.p - b.p);
  body.append(el('h3', '', 'Understanding by idea'), el('p', 'fine', 'Estimated from answers (Bayesian Knowledge Tracing). Weakest first.'));
  const mg = el('div', 'rep-ch');
  mast.slice(0, 12).forEach(m => { const p = Math.round(m.p * 100); mg.append(el('div', 'rep-row', `<span>${esc(m.name)}</span><i class="barw ${p < 50 ? 'low' : p >= 85 ? 'hi' : ''}"><b style="width:${p}%"></b></i><em>${p}%</em>`)); });
  if (!mast.length) mg.append(el('p', 'fine', 'No answers yet.'));
  body.append(mg);
  if (r.doubts?.length) { body.append(el('h3', '', 'Recent doubts')); const dl = el('ul', 'doubts'); r.doubts.slice(0, 6).forEach(d => dl.append(el('li', d.resolved ? 'ok' : '', esc(d.text) + (d.resolved ? ' <small>understood now</small>' : '')))); body.append(dl); }
  if (r.recent?.length) { body.append(el('h3', '', 'Recent activity')); const rl = el('ul', 'recent'); r.recent.slice(0, 8).forEach(a => rl.append(el('li', a.correct ? 'ok' : 'no', `${a.correct ? '✓' : '✗'} ${esc(String(a.q || '').slice(0, 80))} <small>${esc(a.mode)} · ${new Date(a.at).toLocaleDateString()}</small>`))); body.append(rl); }
  if (r.calibration?.n >= 10) body.append(el('p', 'fine', `Prediction check: the app’s guesses of right/wrong had a Brier score of ${(+r.calibration.brier).toFixed(2)} over ${r.calibration.n} answers (lower is better; 0.25 = coin flip).`));
  if (r.achievements?.length) body.append(el('h3', '', 'Achievements'), el('p', '', r.achievements.map(a => esc(String(a).replace(/_/g, ' '))).join(' · ')));
  const un = el('button', 'btn small berry', 'Unlink this child');
  un.onclick = async () => { if (!(await modal({ title: 'Unlink?', html: '<p>You will stop seeing this child’s progress.</p>', buttons: [{ label: 'Unlink', value: true, cls: 'berry' }, { label: 'Cancel', value: false }] }))) return; const { error } = await Cl.sb.from('guardian_links').delete().eq('guardian_id', me.user.id).eq('student_id', sid); if (error) toast(error.message); else go('/parent'); };
  body.append(un);
});

// ---------- private app updates (Android) ----------
async function checkUpdate(quiet) {
  try {
    const rel = await Cl.latestRelease();
    if (!rel || rel.version_code <= (CONFIG.versionCode || 0)) { if (!quiet) toast('You have the latest version.'); return; }
    const mustUpdate = (CONFIG.versionCode || 0) < (rel.min_supported || 0);
    const v = await modal({ title: `Update ${rel.version_name} is ready`, html: `<p>${esc(rel.notes || '')}</p><p class="fine">${(rel.size_bytes / 1048576).toFixed(1)} MB</p>`, art: 'star', dismiss: !mustUpdate, buttons: [{ label: 'Update now', value: true, cls: 'honey' }, ...(mustUpdate ? [] : [{ label: 'Later', value: false }])] });
    if (v) runUpdate(rel);
  } catch (e) { if (!quiet) toast(e.message); }
}
async function runUpdate(rel) {
  const U = Plugins.AppUpdater;
  if (!U) return toast('Updater not available in this build.');
  const box = el('div', 'upd', `<h3>Downloading ${esc(rel.version_name)}</h3><i class="barw"><b></b></i><p class="fine">0%</p>`);
  const sh = sheet(box);
  const h = await U.addListener('progress', p => { const pct = Math.round(p.done / Math.max(1, p.total) * 100); box.querySelector('b').style.width = pct + '%'; box.querySelector('p').textContent = `${pct}% · ${(p.done / 1048576).toFixed(1)} MB`; });
  try {
    const r = await U.download({ url: rel.apk_url, sha256: rel.sha256, size: rel.size_bytes });
    box.querySelector('p').textContent = 'Checked: the file is genuine (SHA-256 matches).';
    const perm = await U.canInstall();
    if (!perm.allowed) { await modal({ title: 'One-time permission', html: '<p>Android will open settings. Turn on <b>Allow from this source</b> for EazyBee, then come back.</p>', art: 'lock' }); await U.openInstallSettings(); }
    await U.install({ path: r.path });
    box.querySelector('p').textContent = 'Android will ask you to confirm the install.';
  } catch (e) { box.querySelector('p').textContent = 'Update failed: ' + e.message + '. Your current app still works. Try again later.'; }
  finally { h?.remove?.(); }
}

boot();
