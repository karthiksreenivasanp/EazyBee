// Where each story actor really is in its backdrop, and so how it sits and moves. Board units (160×100).
//   env: ground | floor | surface (on a bench, shelf, counter or the water's surface) | wall (held up in front of
//        an indoor wall) | air | perch (a bird up a tree) | water: underwater | surface | space
//   shadowY: where its contact shadow falls (null: none); waterY: the water line when it is in water;
//   lineY: the clothesline it hangs from
//   behaviour: how it idles there (see skin.css .bh-*)
import { HD_DATA } from './hd-data.js';
import { artRows } from './pixel.js';

// Lines measured from the backdrop painters in tiles.js.
export const SURFACES = {
  sky: { ground: 72 }, farm: { ground: 52 }, desert: { ground: 66 }, forest: { ground: 70 }, night: { ground: 75 },
  pond: { ground: 52, water: 55 },
  lab: { floor: 70, bench: 70, shelves: [[30, 12, 72], [52, 12, 72]] },
  kitchen: { floor: 70, bench: 70, shelves: [[34, 10, 74]] },
  class: { floor: 76, bench: 76, shelves: [[46, 28, 132]] },
  space: {}
};

const KIND = {
  plant: 'sprout tree leafNet leafPar shrub herb flower grain millet stalk cactus taproot fibrous',
  hopper: 'frog', crawler: 'ant worm larva', swimmer: 'fish tadpole', flyer: 'bird mosquito', walker: 'camel',
  skybody: 'sun moon star cloud earth planet galaxy comet', light: 'flame bulb', cloth: 'shirt', kite: 'kite'
};
const KINDS = Object.fromEntries(Object.entries(KIND).flatMap(([k, v]) => v.split(' ').map(n => [n, k])));
export const kindOf = art => art.startsWith('bee:') ? 'flyer' : KINDS[art] || 'object';
const RIGHT = new Set(['bird', 'worm', 'camel']);
export const facing = art => RIGHT.has(art) ? 'right' : 'left';

// top and bottom of the painted pixels, as fractions of the sprite box
const spans = new Map();
export function vspan(art) {
  if (spans.has(art)) return spans.get(art);
  let s = [0.1, 0.9];
  const d = HD_DATA[art];
  if (d) { const f = d.f[0]; let t = 32, b = -1; for (let i = 0; i < 1024; i++) if (f[i] !== '.') { const y = i >> 5; t = Math.min(t, y); b = Math.max(b, y); } s = [t / 32, (b + 1) / 32]; }
  else { const r = artRows(art); if (r) { const rows = r.map((x, i) => /[^.]/.test(x) ? i : -1).filter(i => i >= 0); s = [rows[0] / 12, (rows.at(-1) + 1) / 12]; } }
  spans.set(art, s); return s;
}

const BEHAVIOUR = {
  plant: e => e === 'underwater' ? 'drift' : e === 'ground' ? 'sway' : e === 'air' ? 'flutter' : e === 'wall' ? 'hover' : 'rest',   // wind only blows outdoors; a loose leaf flutters
  hopper: e => e === 'surface' || e === 'underwater' ? 'paddle' : e === 'ground' || e === 'floor' ? 'hop' : 'hover',
  crawler: e => e === 'underwater' || e === 'surface' ? 'wiggle' : e === 'ground' || e === 'floor' ? 'crawl' : 'hover',
  swimmer: () => 'swim',
  flyer: (e, art) => e === 'perch' ? 'perch' : art === 'bird' && (e === 'ground' || e === 'floor') ? 'peck' : 'fly',
  walker: e => e === 'ground' ? 'stand' : 'hover',
  skybody: (e, art) => art === 'galaxy' ? 'spin' : art === 'cloud' ? 'drift' : art === 'sun' || art === 'star' ? 'glow' : 'float',
  light: () => 'glow',
  cloth: e => e === 'air' ? 'hang' : e === 'wall' ? 'hover' : 'rest',             // washing outdoors hangs on a line
  kite: () => 'flutter',
  object: e => e === 'underwater' ? 'drift' : e === 'water-surface' ? 'bob' : e === 'wall' || e === 'air' ? 'hover' : e === 'space' ? 'float' : 'rest'
};

// a bird whose feet are in the crown of a tree on the stage sits on a branch
const CROWN = new Set(['tree', 'shrub']);
function perchOn(others, x, feet) {
  return others.some(o => { if (!CROWN.has(o.art)) return false; const box = 12 * (o.scale ?? 3), top = o.y - box / 2, [t] = vspan(o.art), head = top + box * t;
    return Math.abs(x - o.x) <= box * 0.35 && feet >= head && feet <= head + (box * 0.95 - box * t) * 0.55; });
}

// others: the rest of the cast ({ art, x, y, scale }), for things that sit on each other (birds in trees)
export function place(bg, art, x, y, scale = 3, others = []) {
  const S = SURFACES[bg] || SURFACES.sky, kind = kindOf(art), box = 12 * scale, top = y - box / 2, [ft, fb] = vspan(art);
  const head = top + box * ft, feet = top + box * fb;
  let env, shadowY = null, waterY = null, floating = false;
  if (bg === 'space') env = 'space';
  else if (S.water != null && feet > S.water + 0.5) { waterY = S.water; env = head >= S.water ? 'underwater' : 'surface'; floating = env === 'surface'; }
  else if (S.floor != null) {                                            // indoors
    const shelf = (S.shelves || []).find(([sy, x0, x1]) => x >= x0 && x <= x1 && Math.abs(feet - sy) <= 4);
    if (shelf) { env = 'surface'; shadowY = shelf[0]; }
    else if (feet >= S.floor - 4) { env = Math.abs(feet - S.bench) <= 4 ? 'surface' : 'floor'; shadowY = Math.max(feet, S.bench); }
    else {
      env = 'wall';
      const below = [...(S.shelves || []).filter(([sy, x0, x1]) => x >= x0 && x <= x1 && sy > feet).map(s => s[0]), S.bench].sort((a, b) => a - b)[0];
      if (below - feet <= 14) shadowY = below;
    }
  } else if (feet >= S.ground - 1 + (kind === 'flyer' || kind === 'skybody' ? 3 : 0)) { env = 'ground'; shadowY = feet; }   // outdoors; fliers must really touch down
  else env = 'air';
  if (env === 'air' && art === 'bird' && perchOn(others, x, feet)) env = 'perch';
  if (kind === 'skybody' || kind === 'kite' || (kind === 'flyer' && env !== 'ground' && env !== 'floor')) shadowY = null;   // in the air or up a tree
  const behaviour = BEHAVIOUR[kind](kind === 'object' && floating ? 'water-surface' : env, art);
  const lineY = behaviour === 'hang' ? head + 1 : null;                 // the clothesline runs across the top
  return { env, kind, behaviour, shadowY, waterY, lineY, feet, head, facing: facing(art) };
}
