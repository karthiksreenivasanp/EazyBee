// Pixel window frames (9-slice) and glyphs, drawn from text grids and installed as CSS variables.
// One art pixel = 3 CSS px: outline, light top-left edge, fill, dark bottom-right edge, notched corners.
import { INK, toDataURL } from './gba.js';
import { TILES, STONES, tilePix, stonePix } from './tiles.js';

const F8 = ['.kkkkkk.', 'kwwwwwwk', 'kwppppsk', 'kwppppsk', 'kwppppsk', 'kwppppsk', 'kssssssk', '.kkkkkk.'];
const frame = (w, p, s) => ({ rows: F8, pal: { k: INK, w, p, s }, slice: 3 });
export const FRAMES = {
  win: frame('#FFFFFF', '#FFFDF6', '#E6D9BC'),
  btn: frame('#FFFFFF', '#FFFDF6', '#D9C9A6'),
  honey: frame('#FFF1A8', '#FFC83D', '#E89B0C'),
  leaf: frame('#C4F2B8', '#4CC26A', '#2E8A47'),
  berry: frame('#FFC2CC', '#FF5C7A', '#C7334F'),
  sky: frame('#D2F1FF', '#5BC0EB', '#2E86B8'),
  plum: frame('#A98BE8', '#7A55C8', '#563A9E'),
  wood: frame('#C2864E', '#9A6230', '#6A3F1C'),
  chip: frame('#FFFDF6', '#FFFDF6', '#FFFDF6'),
  honeychip: frame('#FFF1A8', '#FFC83D', '#FFC83D'),
  tile: frame('#FFFFFF', '#FFF1D2', '#E6D2A8'),
  ok: frame('#FFFFFF', '#E7F8E1', '#A8DE98'),
  bad: frame('#FFFFFF', '#FFE6EB', '#F2A7B6'),
  // Dialogue box: outline, a honey band, an inner outline, then the page.
  dlg: { rows: ['.kkkkkkkk.', 'kcccccccck', 'kckkkkkkck', 'kckwwwwkck', 'kckwwwwkck', 'kckwwwwkck', 'kckwwwwkck', 'kckkkkkkck', 'kcccccccck', '.kkkkkkkk.'], pal: { k: INK, c: '#FFE07A', w: '#FFFDF6' }, slice: 3 }
};
export const GLYPHS = {
  cursor: { rows: ['.kk.....', '.kwk....', '.kwwk...', '.kwwwk..', '.kwwwk..', '.kwwk...', '.kwk....', '.kk.....'], pal: { k: INK, w: '#FFFDF6' } },
  more: { rows: ['kkkkkkk', '.kkkkk.', '..kkk..', '...k...', '.......'], pal: { k: INK } }
};

const svgURL = (rows, pal) => {
  let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (pal[c]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[c]}"/>`; }));
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length}" height="${rows.length}" shape-rendering="crispEdges">${r}</svg>`);
};
export const frameURL = name => { const f = FRAMES[name] || GLYPHS[name]; return svgURL(f.rows, f.pal); };

// Sets --f-<frame>, --g-<glyph>, --t-<tile> and --stone-<state> on the root; safe to call more than once.
export function installSkin(root = document.documentElement, { png = toDataURL } = {}) {
  const vars = {};
  for (const n of Object.keys(FRAMES)) vars['--f-' + n] = frameURL(n);
  for (const n of Object.keys(GLYPHS)) vars['--g-' + n] = frameURL(n);
  for (const n of Object.keys(TILES)) vars['--t-' + n] = png(tilePix(n));
  for (const n of Object.keys(STONES)) vars['--stone-' + n] = png(stonePix(n));
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, `url("${v}")`);
  return Object.keys(vars).length;
}
