// Question and assignment renderers. Each returns { ready(), response(), local(), hint() } where response() is what the
// server grades (eb_grade) and local() is the same grading done offline for instant feedback.
import { artHTML } from './hdart.js';
import { px } from './pixel.js';
import { sfx, haptic } from './fx.js';
import { Scene } from './scene.js';

export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
export const AR_OPTS = ['Both A and R are true, and R explains A.', 'Both A and R are true, but R does not explain A.', 'A is true but R is false.', 'A is false but R is true.'];
export const TYPE_LABEL = { mcq: ['check', 'Choose one'], pic: ['spot', 'Pick the picture'], tf: ['check', 'True or false'], fill: ['pen', 'Fill the gap'], ar: ['brain', 'Assertion & reason'], order: ['ruler', 'Put in order'], match: ['cards', 'Match the pairs'], case: ['book', 'Read and answer'], card: ['cards', 'Recall'], sort: ['cards', 'Drag into groups'], seq: ['ruler', 'Drag into order'], label: ['pen', 'Drag the labels'], spot: ['magnifier', 'Tap to find'] };

const stagger = box => [...box.children].forEach((c, i) => (c.style.animationDelay = 60 + i * 50 + 'ms'));
function choiceList(opts, render, correct, onPick, cls = '') {
  const box = el('div', 'opts ' + cls); let sel = null;
  shuffle(opts.map((_, i) => i)).forEach((i, order) => {
    const b = el('button', 'opt', render(opts[i], i)); b.dataset.i = i;
    b.dataset.letter = String.fromCharCode(65 + order);
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      for (const x of box.children) {
        x.classList.toggle('sel', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      }
      sel = i;
      onPick(i);
    };
    box.append(b);
  });
  stagger(box);
  box.hint = () => { const w = [...box.querySelectorAll('.opt:not(.dim)')].filter(b => +b.dataset.i !== correct && !b.classList.contains('sel')); if (w.length > 1) { const b = pick(w); b.classList.add('dim'); b.disabled = true; return true; } return false; };
  box.sel = () => sel;
  return box;
}

// ---------- drag and drop (pointer + tap-to-place so it works with one finger, a mouse or switch access) ----------
let armed = null;
function draggable(chip, zones, onDrop) {
  chip.classList.add('drag'); chip.setAttribute('role', 'button');
  chip.addEventListener('pointerdown', e => {
    e.preventDefault();
    const r = chip.getBoundingClientRect(), sx = e.clientX, sy = e.clientY; let ghost = null, moved = false;
    const mv = ev => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
      if (!moved) { moved = true; ghost = chip.cloneNode(true); ghost.classList.add('ghost'); ghost.style.width = r.width + 'px'; document.body.append(ghost); chip.classList.add('lifting'); haptic('light'); }
      ghost.style.transform = `translate(${ev.clientX - r.width / 2}px,${ev.clientY - r.height / 2}px)`;
      const z = zoneAt(ev.clientX, ev.clientY, zones); zones().forEach(x => x.classList.toggle('over', x === z));
    };
    const up = ev => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      zones().forEach(x => x.classList.remove('over')); chip.classList.remove('lifting');
      if (moved) { ghost.remove(); const z = zoneAt(ev.clientX, ev.clientY, zones); if (z) { onDrop(z); sfx('pop'); haptic('medium'); } else sfx('back'); }
      else { if (armed && armed !== chip) armed.classList.remove('armed'); armed = chip.classList.toggle('armed') ? chip : null; if (armed) zones().forEach(z => z.classList.add('ready')); else zones().forEach(z => z.classList.remove('ready')); }
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  chip._drop = onDrop;
}
function zoneAt(x, y, zones) { return zones().find(z => { const b = z.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom; }) || null; }
function tapZones(zones) {
  zones().forEach(z => z.addEventListener('click', () => { if (!armed) return; const c = armed; armed = null; c.classList.remove('armed'); zones().forEach(x => x.classList.remove('ready')); c._drop(z); sfx('pop'); }));
}

export function render(q, body, onChange) {
  body.innerHTML = '';
  const t = q.t || q.type || 'card';
  const [ic, lab] = TYPE_LABEL[t] || TYPE_LABEL.mcq;
  body.append(el('div', 'qtype', px(ic, 20) + lab + (q.marks > 1 ? ` · ${q.marks} marks` : '')));
  const change = () => onChange?.();
  if (t === 'mcq' || t === 'pic') {
    const box = choiceList(q.o, t === 'pic' ? o => artHTML(o[0], 56, { animate: false }) + `<span>${esc(o[1])}</span>` : o => esc(o), q.a, change, t === 'pic' ? 'grid3 pics' : '');
    body.append(el('div', 'qtext', esc(q.q)), box);
    return { ready: () => box.sel() != null, response: () => ({ choice: box.sel() }), local: () => (box.sel() === q.a ? 1 : 0), answer: () => (t === 'pic' ? q.o[q.a][1] : q.o[q.a]), hint: box.hint };
  }
  if (t === 'ar') {
    body.append(el('div', 'arbox', `<div><b>A</b>${esc(q.A)}</div><div><b>R</b>${esc(q.R)}</div>`));
    const box = el('div', 'opts'); let sel = null;
    AR_OPTS.forEach((o, i) => { const b = el('button', 'opt small', esc(o)); b.dataset.i = i; b.onclick = () => { box.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = i; change(); }; box.append(b); });
    stagger(box); body.append(box);
    return { ready: () => sel != null, response: () => ({ choice: sel }), local: () => (sel === q.a ? 1 : 0), answer: () => AR_OPTS[q.a], hint: () => { const w = [...box.querySelectorAll('.opt:not(.dim)')].filter(b => +b.dataset.i !== q.a && !b.classList.contains('sel')); if (w.length > 1) { const b = pick(w); b.classList.add('dim'); b.disabled = true; return true; } return false; } };
  }
  if (t === 'tf') {
    body.append(el('div', 'qtext', esc(q.q)));
    const box = el('div', 'opts grid2'); let sel = null;
    [[true, 'True', 'check'], [false, 'False', 'cross']].forEach(([v, s, i]) => { const b = el('button', 'opt tfb', px(i, 28) + s); b.onclick = () => { box.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = v; change(); }; box.append(b); });
    body.append(box);
    return { ready: () => sel != null, response: () => ({ value: sel }), local: () => (sel === q.a ? 1 : 0), answer: () => (q.a ? 'True' : 'False'), hint: () => false };
  }
  if (t === 'fill') {
    const [a, b] = q.q.split('___'); let sel = null;
    const line = el('div', 'fillq', `${esc(a)}<span class="slot">&nbsp;</span>${esc(b || '')}`), chips = el('div', 'chips');
    shuffle(q.o).forEach(o => { const c = el('button', 'chip', esc(o)); c.dataset.v = o; c.onclick = () => { chips.querySelectorAll('.chip').forEach(x => x.classList.remove('used')); c.classList.add('used'); sel = o; line.querySelector('.slot').textContent = o; change(); }; chips.append(c); });
    stagger(chips); body.append(line, chips);
    return { ready: () => sel != null, response: () => ({ value: sel }), local: () => (sel === q.a ? 1 : 0), answer: () => q.q.replace('___', q.a), hint: () => { const w = [...chips.querySelectorAll('.chip:not(.dim)')].filter(c => c.dataset.v !== q.a); if (w.length > 1) { const c = pick(w); c.classList.add('dim'); c.disabled = true; return true; } return false; } };
  }
  if (t === 'order') {
    body.append(el('div', 'qtext', esc(q.q)));
    const line = el('div', 'answer-line'), chips = el('div', 'chips'); const picked = [];
    const draw = () => { line.innerHTML = ''; picked.forEach((st, k) => { const c = el('button', 'chip in', `<i>${k + 1}</i>${esc(st)}`); c.onclick = () => { picked.splice(k, 1); draw(); }; line.append(c); }); chips.querySelectorAll('.chip').forEach(c => c.classList.toggle('used', picked.includes(c.dataset.s))); change(); };
    shuffle(q.steps).forEach(st => { const c = el('button', 'chip', esc(st)); c.dataset.s = st; c.onclick = () => { if (!picked.includes(st)) { picked.push(st); draw(); } }; chips.append(c); });
    body.append(line, chips);
    const sc = () => { const ok = picked.filter((p, i) => p === q.steps[i]).length; return ok === q.steps.length ? 1 : 0.5 * ok / q.steps.length; };
    return { ready: () => picked.length === q.steps.length, response: () => ({ order: picked }), local: sc, answer: () => q.steps.map((s, i) => `${i + 1}. ${s}`).join('  '), hint: () => { if (picked[0] !== q.steps[0]) { picked.length = 0; picked.push(q.steps[0]); draw(); return true; } return false; } };
  }
  if (t === 'match') {
    body.append(el('div', 'qtext', esc(q.q)));
    const grid = el('div', 'opts grid2'), L = el('div', 'opts'), R = el('div', 'opts'); const pairs = new Map(); let cur = null;
    const paint = () => {
      const keys = [...pairs.keys()];
      L.querySelectorAll('.opt').forEach(b => { b.className = 'opt' + (b.dataset.k === cur ? ' sel' : '') + (pairs.has(b.dataset.k) ? ' pair-' + keys.indexOf(b.dataset.k) : ''); });
      R.querySelectorAll('.opt').forEach(b => { const k = [...pairs.entries()].find(([, v]) => v === b.dataset.v); b.className = 'opt' + (k ? ' pair-' + keys.indexOf(k[0]) : ''); });
      change();
    };
    shuffle(q.pairs.map(p => p[0])).forEach(k => { const b = el('button', 'opt', esc(k)); b.dataset.k = k; b.onclick = () => { pairs.delete(k); cur = k; paint(); }; L.append(b); });
    shuffle(q.pairs.map(p => p[1])).forEach(v => { const b = el('button', 'opt', esc(v)); b.dataset.v = v; b.onclick = () => { if (!cur) return; for (const [k, x] of pairs) if (x === v) pairs.delete(k); pairs.set(cur, v); cur = null; paint(); }; R.append(b); });
    grid.append(L, R); body.append(grid);
    const sc = () => { const ok = q.pairs.filter(([a, b]) => pairs.get(a) === b).length; return ok === q.pairs.length ? 1 : 0.5 * ok / q.pairs.length; };
    return { ready: () => pairs.size === q.pairs.length, response: () => ({ pairs: Object.fromEntries(pairs) }), local: sc, answer: () => q.pairs.map(p => `${p[0]} → ${p[1]}`).join(' · '), hint: () => { const p = q.pairs.find(([a, b]) => pairs.get(a) !== b); if (!p) return false; for (const [k, x] of pairs) if (x === p[1]) pairs.delete(k); pairs.set(p[0], p[1]); paint(); return true; } };
  }
  if (t === 'case') {
    body.append(el('div', 'passage', esc(q.passage)));
    const boxes = q.parts.map((p, pi) => { body.append(el('div', 'part', `(${String.fromCharCode(97 + pi)}) ${esc(p.q)}`)); const b = choiceList(p.o, o => esc(o), p.a, change); body.append(b); return b; });
    return { ready: () => boxes.every(b => b.sel() != null), response: () => ({ choices: boxes.map(b => b.sel()) }), local: () => q.parts.filter((p, i) => boxes[i].sel() === p.a).length / q.parts.length, answer: () => q.parts.map((p, i) => `(${String.fromCharCode(97 + i)}) ${p.o[p.a]}`).join('  '), hint: () => boxes.some(b => b.hint()) };
  }
  // ---------- drag-and-drop assignments ----------
  if (t === 'sort') {
    body.append(el('div', 'qtext', esc(q.prompt)));
    const tray = el('div', 'tray'), bins = el('div', 'bins'); const place = {};
    const binEls = q.bins.map(b => { const z = el('div', 'bin', `<div class="bin-h">${artHTML(b.art || 'cards', 26, { animate: false })}${esc(b.label)}</div><div class="bin-in"></div>`); z.dataset.bin = b.id; bins.append(z); return z; });
    const zones = () => [...binEls, tray];
    shuffle(q.items).forEach(it => {
      const c = el('div', 'dchip', artHTML(it.art || 'star', 32, { animate: false }) + `<span>${esc(it.label)}</span>`); c.dataset.id = it.id;
      draggable(c, zones, z => { if (z === tray) { delete place[it.id]; tray.append(c); } else { place[it.id] = z.dataset.bin; z.querySelector('.bin-in').append(c); } change(); });
      tray.append(c);
    });
    tapZones(zones);
    body.append(bins, tray);
    const sc = () => { const ok = q.items.filter(i => place[i.id] === i.bin).length; return ok === q.items.length ? 1 : 0.5 * ok / q.items.length; };
    return { ready: () => Object.keys(place).length === q.items.length, response: () => ({ place: { ...place } }), local: sc, answer: () => q.bins.map(b => `${b.label}: ${q.items.filter(i => i.bin === b.id).map(i => i.label).join(', ')}`).join(' · '), hint: () => { const w = q.items.find(i => place[i.id] !== i.bin); if (!w) return false; const c = body.querySelector(`.dchip[data-id="${w.id}"]`); const z = binEls.find(b => b.dataset.bin === w.bin); c._drop(z); return true; } };
  }
  if (t === 'seq') {
    body.append(el('div', 'qtext', esc(q.prompt)));
    const slots = el('div', 'slots' + (q.layout === 'cycle' ? ' cycle' : '')), tray = el('div', 'tray');
    const slotEls = q.items.map((_, k) => { const s = el('div', 'slot-box', `<i>${k + 1}</i>`); s.dataset.k = k; slots.append(s); return s; });
    const order = Array(q.items.length).fill(null);
    const zones = () => [...slotEls, tray];
    shuffle(q.items).forEach(it => {
      const c = el('div', 'dchip', artHTML(it.art || 'star', 32, { animate: false }) + `<span>${esc(it.label)}</span>`); c.dataset.id = it.id;
      draggable(c, zones, z => {
        const was = order.indexOf(it.id); if (was >= 0) order[was] = null;
        if (z === tray) tray.append(c);
        else { const k = +z.dataset.k; if (order[k]) { const other = body.querySelector(`.dchip[data-id="${order[k]}"]`); if (was >= 0) { order[was] = order[k]; slotEls[was].append(other); } else tray.append(other); } order[k] = it.id; z.append(c); }
        change();
      });
      tray.append(c);
    });
    tapZones(zones);
    body.append(slots, tray);
    const sc = () => { const ok = q.items.filter((it, i) => order[i] === it.id).length; return ok === q.items.length ? 1 : 0.5 * ok / q.items.length; };
    return { ready: () => order.every(Boolean), response: () => ({ order: [...order] }), local: sc, answer: () => q.items.map((it, i) => `${i + 1}. ${it.label}`).join('  '), hint: () => { const k = q.items.findIndex((it, i) => order[i] !== it.id); if (k < 0) return false; body.querySelector(`.dchip[data-id="${q.items[k].id}"]`)._drop(slotEls[k]); return true; } };
  }
  if (t === 'label' || t === 'spot') {
    body.append(el('div', 'qtext', esc(q.prompt)));
    const host = el('div', 'scene-box'); body.append(host);
    const scene = new Scene(host, { ...q.scene, beats: [] });
    if (t === 'spot') {
      const tapped = new Set();
      Object.entries(scene.actors).forEach(([id, a]) => { a.el.classList.add('pickable'); a.el.onclick = () => { tapped.has(id) ? tapped.delete(id) : tapped.add(id); a.el.classList.toggle('picked', tapped.has(id)); sfx(tapped.has(id) ? 'pop' : 'back'); change(); }; });
      const sc = () => Math.max(0, [...tapped].filter(x => q.targets.includes(x)).length - [...tapped].filter(x => !q.targets.includes(x)).length) / q.targets.length;
      return { ready: () => tapped.size > 0, response: () => ({ tapped: [...tapped] }), local: sc, answer: () => q.targets.join(', '), hint: () => { const m = q.targets.find(x => !tapped.has(x)); if (!m) return false; scene.actors[m].el.classList.add('glow'); return true; }, destroy: () => scene.destroy() };
    }
    const place = {}, tray = el('div', 'tray');
    const zoneEls = q.targets.map(tg => { const a = scene.actors[tg.id]; a.el.classList.add('dropzone'); a.el.dataset.target = tg.id; return a.el; });
    const zones = () => [...zoneEls, tray];
    shuffle(q.targets.map(t => t.label)).forEach(lbl => {
      const c = el('div', 'dchip small', `<span>${esc(lbl)}</span>`); c.dataset.label = lbl;
      draggable(c, zones, z => {
        for (const k in place) if (place[k] === lbl) delete place[k];
        if (z === tray) tray.append(c);
        else { const id = z.dataset.target; const prev = place[id]; if (prev) tray.append(body.querySelector(`.dchip[data-label="${CSS.escape(prev)}"]`)); place[id] = lbl; z.append(c); }
        change();
      });
      tray.append(c);
    });
    tapZones(zones);
    body.append(tray);
    const sc = () => { const ok = q.targets.filter(tg => place[tg.id] === tg.label).length; return ok === q.targets.length ? 1 : 0.5 * ok / q.targets.length; };
    return { ready: () => Object.keys(place).length === q.targets.length, response: () => ({ place: { ...place } }), local: sc, answer: () => q.targets.map(t => t.label).join(', '), hint: () => { const tg = q.targets.find(x => place[x.id] !== x.label); if (!tg) return false; body.querySelector(`.dchip[data-label="${CSS.escape(tg.label)}"]`)._drop(zoneEls[q.targets.indexOf(tg)]); return true; }, destroy: () => scene.destroy() };
  }
  // flashcard (recall): answer is self-rated or spoken
  body.append(el('div', 'card-face', `${artHTML(q.art || 'cards', 72, { animate: false })}<div class="qtext">${esc(q.q)}</div>`));
  return { ready: () => false, response: () => ({}), local: () => 0, answer: () => q.a, hint: () => false };
}
