// Detailed 32×32 lesson art on the page. The sprites ship pre-drawn in hd-data.js (built from art/hd.mjs);
// anything without a detailed version falls back to the shaded 24×24 icon.
import { wildPix, wildlife } from './wild.js';
import { HD_DATA } from './hd-data.js';
import { toSVG } from './gba.js';
import { px } from './pixel.js';

export const hasHD = n => !!HD_DATA[n];
const svgs = new Map();
export function hdSVG(n, size = 48, frame = 0) {
  const k = `${n}|${size}|${frame}`;
  if (!svgs.has(k)) {
    const d = HD_DATA[n], s = d.f[frame], cells = [];
    for (let y = 0; y < 32; y++) { const row = []; for (let x = 0; x < 32; x++) { const c = s[y * 32 + x]; row.push(c === '.' ? null : d.p[parseInt(c, 16)]); } cells.push(row); }
    svgs.set(k, toSVG(cells, size));
  }
  return svgs.get(k);
}
// Animated sprites stack their frames; skin.css shows one at a time (.hd-anim). `delay` (seconds) offsets
// several animals on one stage so they do not move in step.
export function artHTML(n, size = 48, { animate = true, delay = 0 } = {}) {
  if (wildlife.includes(n)) {
    const frame = i => {
      const key = 'wild:' + n + ':' + size + ':' + i;
      if (!svgs.has(key)) svgs.set(key,toSVG(wildPix(n,i).cells,size));
      return svgs.get(key);
    };
    const motion = { frog:'blink', bird:'flight', fish:'swim', mosquito:'buzz', ant:'walk', camel:'walk', worm:'wiggle', larva:'wiggle', tadpole:'swim' }[n];
    if (!animate || !motion) return frame(0);
    return '<span class="hd-anim hd-' + motion + '" style="--d:' + (-delay).toFixed(2) + 's">' + frame(0) + frame(1) + '</span>';
  }
  const d = HD_DATA[n];
  if (!d) return px(n, size);
  if (!animate || d.f.length < 2 || !d.a) return hdSVG(n, size, 0);
  return `<span class="hd-anim hd-${d.a}" style="--d:${(-delay).toFixed(2)}s">${d.f.map((_, i) => hdSVG(n, size, i)).join('')}</span>`;
}
