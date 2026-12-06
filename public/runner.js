// Loading game (dino-runner style): your own Figma bee flies over cacti and collects flowers while the lesson loads.
import { RIG } from './rig.js';
import { lookId } from './bee.js';

const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function sprite(id, wingsUp) {
  const c = document.createElement('canvas'); c.width = 36; c.height = 36; const g = c.getContext('2d');
  const put = (rows, dy = 0) => rows.forEach((row, y) => [...row].forEach((k, x) => { if (k !== '.') { g.fillStyle = RIG.colors[CH.indexOf(k)]; g.fillRect(x, y + dy, 1, 1); } }));
  put(RIG.wings[id], wingsUp ? -3 : 0); put(RIG.body[id]); put(RIG.eyes.happy); put(RIG.mouth.B);
  return c;
}

export function runner(canvas, { onScore, onJump, onHit, bee = 'pip' } = {}) {
  const S = 4, W = 160, H = 72;
  canvas.width = W * S; canvas.height = H * S;
  const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false;
  const id = lookId(window.__eb?.ME?.profile?.bee || bee);
  const spr = [sprite(id, false), sprite(id, true)];
  const GROUND = 60, BS = 18; // bee size in logical px
  const b = { x: 18, y: GROUND - BS, vy: 0, t: 0 };
  let obs = [], flowers = [], clouds = [{ x: 30, y: 10 }, { x: 110, y: 18 }], hills = [0, 60, 120], speed = 1.3, dist = 0, score = 0, dead = 0, raf, last = performance.now(), pops = [];
  const P = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x) * S, Math.round(y) * S, w * S, h * S); };
  function jump() { if (b.y >= GROUND - BS - .5) { b.vy = -3.3; onJump?.(); } }
  const onKey = e => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); } };
  canvas.addEventListener('pointerdown', jump); window.addEventListener('keydown', onKey);

  function drawCactus(o) { P('#3B2316', o.x - 1, GROUND - o.h - 1, 5, o.h + 1); P('#4CC26A', o.x, GROUND - o.h, 3, o.h); P('#2E7D3A', o.x + 1, GROUND - o.h + 1, 1, o.h - 1); if (o.h > 7) { P('#3B2316', o.x - 3, GROUND - o.h + 2, 3, 4); P('#4CC26A', o.x - 2, GROUND - o.h + 3, 2, 2); } }
  function drawFlower(f) { const bob = Math.sin((dist + f.x) / 6) | 0; P('#FF7A93', f.x - 1, f.y + bob, 3, 1); P('#FF7A93', f.x, f.y - 1 + bob, 1, 3); P('#FFC83D', f.x, f.y + bob); }
  function frame(now) {
    const dt = Math.max(0, Math.min(3, (now - last) / 16.7)); last = now;
    if (dead > 0) dead -= dt; else {
      dist += speed * dt; speed = Math.min(2.6, speed + 0.0009 * dt); b.t += dt;
      b.vy += 0.22 * dt; b.y = Math.min(GROUND - BS, b.y + b.vy * dt); if (b.y >= GROUND - BS) b.vy = 0;
      if (!obs.length || obs[obs.length - 1].x < W - 60 - Math.random() * 40) obs.push({ x: W + 10, h: 5 + Math.floor(Math.random() * 6) });
      if (Math.random() < 0.014 * dt) flowers.push({ x: W + 5, y: 22 + Math.random() * 18 });
      obs.forEach(o => (o.x -= speed * dt)); flowers.forEach(f => (f.x -= speed * dt)); clouds.forEach(c => { c.x -= speed * .25 * dt; if (c.x < -20) c.x = W + 10; });
      hills = hills.map(h => { h -= speed * .5 * dt; return h < -60 ? h + 180 : h; });
      obs = obs.filter(o => o.x > -8); flowers = flowers.filter(f => f.x > -4 && !f.got);
      for (const o of obs) if (o.x < b.x + BS - 5 && o.x + 3 > b.x + 4 && b.y + BS - 2 > GROUND - o.h) { dead = 40; obs = []; onHit?.(); break; }
      for (const f of flowers) if (Math.abs(f.x - (b.x + BS / 2)) < 8 && Math.abs(f.y - (b.y + BS / 2)) < 9) { f.got = true; score++; pops.push({ x: f.x, y: f.y, t: 0 }); onScore?.(score); }
    }
    g.fillStyle = '#BFE9FF'; g.fillRect(0, 0, W * S, H * S);
    P('#FFE07A', 134, 6, 10, 10); P('#FFC83D', 135, 7, 8, 8);
    hills.forEach(h => { P('#A6DE8C', h, 44, 60, 16); P('#A6DE8C', h + 10, 38, 40, 6); P('#A6DE8C', h + 20, 34, 20, 4); });
    clouds.forEach(c => { P('#FFFFFF', c.x, c.y, 14, 3); P('#FFFFFF', c.x + 3, c.y - 2, 7, 2); });
    P('#7BCB62', 0, GROUND, W, 2); P('#B07A45', 0, GROUND + 2, W, H - GROUND - 2);
    for (let i = 0; i < W + 8; i += 8) P('#8E5A2E', ((i - dist) % (W + 8) + W + 8) % (W + 8), GROUND + 5, 2, 1);
    obs.forEach(drawCactus); flowers.forEach(drawFlower);
    pops = pops.filter(p => (p.t += dt) < 20); pops.forEach(p => { P('#FFC83D', p.x - p.t / 3, p.y - p.t / 2); P('#FFE07A', p.x + p.t / 3, p.y - p.t / 2); P('#FFFFFF', p.x, p.y - p.t * .7); });
    if (!(dead > 0 && Math.floor(dead / 4) % 2)) {
      const up = Math.floor(b.t / 5) % 2;
      g.save(); g.translate((b.x + BS / 2) * S, (b.y + BS / 2) * S); g.rotate(Math.max(-.3, Math.min(.3, b.vy * .08)));
      g.drawImage(spr[up], -BS / 2 * S, -BS / 2 * S, BS * S, BS * S); g.restore();
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return { stop() { cancelAnimationFrame(raf); canvas.removeEventListener('pointerdown', jump); window.removeEventListener('keydown', onKey); }, score: () => score };
}
