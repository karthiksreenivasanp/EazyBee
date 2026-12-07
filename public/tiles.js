// Original pixel tiles: quiet 16×16 screen backgrounds and the 21×21 stepping stones of the home path.
import { Pix, RAMPS, INK } from './gba.js';

const tufts = (p, at, base, shade, deep, hi) => at.forEach(([a, b]) => { p.set(a, b, shade); p.set(a + 2, b, shade); p.set(a + 1, b + 1, deep); p.set(a + 1, b - 1, hi); });

// Screen backgrounds: low contrast so text windows on top stay easy to read.
export const TILES = {
  grass: p => { p.rect(0, 0, 16, 16, '#A8DC88'); tufts(p, [[3, 4], [11, 2], [7, 10], [13, 12], [1, 13]], '#A8DC88', '#8CCB6E', '#76B85C', '#C4EAA6'); },
  wall: p => { p.rect(0, 0, 16, 16, '#FFF3D6'); [[5, 5], [6, 5], [7, 5], [8, 5], [3, 6], [10, 6], [2, 7], [11, 7], [2, 8], [11, 8], [3, 9], [10, 9], [5, 10], [6, 10], [7, 10], [8, 10]].forEach(([x, y]) => p.set(x + 1, y, '#F4DFB0')); },
  dots: p => { p.rect(0, 0, 16, 16, '#FFF8E8'); p.rect(3, 3, 2, 2, '#F4E6C6'); p.rect(11, 11, 2, 2, '#F4E6C6'); },
  notebook: p => { p.rect(0, 0, 16, 16, '#FFFDF6'); p.rect(0, 15, 16, 1, '#DCEAF5'); p.set(7, 7, '#F4ECDC'); }
};
export const tilePix = name => { const p = new Pix(16, 16); TILES[name](p); return p; };

// Path stones, lit from the top left; the boss node is a stone hive tower.
const stone = ramp => p => { p.rect(3, 18, 15, 2, '#C9B98F'); p.rect(5, 20, 11, 1, '#D8CBA6'); p.ball(10, 9, 8, ramp, INK); };
export const STONES = {
  open: stone(RAMPS.honey),
  done: stone(RAMPS.leaf),
  locked: stone(RAMPS.rock),
  boss: p => {
    p.rect(2, 19, 17, 2, '#C9B98F');
    [[8, 13], [6, 15], [5, 16], [4, 17], [3, 18], [3, 18], [3, 18], [4, 17]].forEach(([a, b], i) => {
      const y = 3 + i * 2;
      p.rect(a - 1, y - (i ? 0 : 1), b - a + 2, i ? 2 : 3, INK);
      p.rect(a, y, b - a, 2, i % 2 ? RAMPS.rock[2] : RAMPS.rock[1]);
      p.rect(a, y, 2, 1, RAMPS.rock[0]);
    });
    p.rect(3, 19, 15, 1, INK); p.rect(8, 13, 5, 7, INK); p.rect(9, 14, 3, 5, RAMPS.rock[3]);
  }
};
export const stonePix = name => { const p = new Pix(21, 21); STONES[name](p); return p; };
