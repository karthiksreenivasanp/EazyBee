// Bee characters from the Figma "Bee Crew" page: 12 student bees in 3 age bands + 4 mentor bees.
// One shared face rig: 7 eye moods + 9 mouth shapes (Rhubarb visemes X, A–H) stacked on each body.
import { RIG } from './rig.js';

export const CREW = [
  { id: 'pip', n: 'Pip', tag: 'Curious sprout', band: 1, g: 'boy' },
  { id: 'bo', n: 'Bo', tag: 'Giggle champ', band: 1, g: 'boy' },
  { id: 'lulu', n: 'Lulu', tag: 'Sparkle friend', band: 1, g: 'girl' },
  { id: 'mimi', n: 'Mimi', tag: 'Flower buddy', band: 1, g: 'girl' },
  { id: 'zip', n: 'Zip', tag: 'Speedy thinker', band: 2, g: 'boy' },
  { id: 'rex', n: 'Rex', tag: 'Brave explorer', band: 2, g: 'boy' },
  { id: 'kiki', n: 'Kiki', tag: 'Story lover', band: 2, g: 'girl' },
  { id: 'nova', n: 'Nova', tag: 'Hero in training', band: 2, g: 'girl' },
  { id: 'ace', n: 'Ace', tag: 'Beat maker', band: 3, g: 'boy' },
  { id: 'dash', n: 'Dash', tag: 'Cool coder', band: 3, g: 'boy' },
  { id: 'ivy', n: 'Ivy', tag: 'Science whiz', band: 3, g: 'girl' },
  { id: 'skye', n: 'Skye', tag: 'Big dreamer', band: 3, g: 'girl' }
];
export const BANDS = { 1: ['Bumble Buds', 'Class 1–3'], 2: ['Hive Heroes', 'Class 4–7'], 3: ['Sky Squad', 'Class 8–10'] };
export const MENTOR_INFO = {
  hexa: { n: 'Prof. Hexa', tag: 'Wise & kind', love: 'Science & books' },
  guru: { n: 'Guru Buzz', tag: 'Calm genius', love: 'Stories & wisdom' },
  nix: { n: 'Ninja Nix', tag: 'Silent & quick', love: 'Comics & action' },
  comb: { n: 'Captain Comb', tag: 'Brave helper', love: 'Superheroes' }
};
export const bandOf = grade => (grade <= 3 ? 1 : grade <= 7 ? 2 : 3);
const LEGACY = { s1b: 'pip', s1g: 'lulu', s2b: 'zip', s2g: 'kiki', s3b: 'dash', s3g: 'ivy' };
export const lookId = id => (RIG.body[id] ? id : RIG.body[LEGACY[id]] ? LEGACY[id] : 'hexa');

const C = RIG.colors, CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const COL = Object.fromEntries([...CH].slice(0, C.length).map((k, i) => [k, C[i]]));
const memo = new Map();
function rects(rows, filter) {
  const key = rows.join('|') + (filter ? filter.toString() : '');
  if (memo.has(key)) return memo.get(key);
  let s = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const k = row[x];
      if (k === '.' || (filter && !filter(x))) { x++; continue; }
      let w = 1; while (row[x + w] === k && (!filter || filter(x + w))) w++;
      s += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${COL[k]}"/>`; x += w;
    }
  });
  memo.set(key, s); return s;
}
const MOODS = ['happy', 'wow', 'think', 'sad', 'wink', 'joy', 'blink'];
const VIS = 'XABCDEFGH';

// Explorer wings and jacket sit on the same anchors as the original facial rig.
const wing = [
  '....DDDD....', '..DDRRRRD...', '.DRaaRRRRD..', 'DRaRRRRRRRD.',
  'DRRRRRIRRRD.', 'DRRRIRRIRRRD', '.DRRRIRRIRRD', '..DIIIIIIRRD',
  '...DRRRRIIRD', '..DRaaRRRIID', '.DRRRRRRIID.', '.DRRRIIIDD..',
  '..DIIIDD....', '...DDD......'
];
// Each explorer has a different silhouette, jacket and enamel pin.
const badges = {
  pip:['G','..GG...GG..','.GZZG.GZZG.','..GGGEGGG..','.....E.....'],
  bo:['W','...WWWWW...','..WZZZZZW..','.WWWWWWWWW.','WWWWWWWWWWW'],
  lulu:['N','.....Z.....','....ZZZ....','..ZZZaZZZ..','....ZZZ....'],
  mimi:['T','..TT...TT..','.TTTTTTTTT.','.TTTZZZTTT.','..TT...TT..'],
  zip:['D','......ZZZZ.','....ZZZZ...','...ZZZZZZ..','.....ZZ....'],
  rex:['P','..EEEEEEE..','.EWWWWWWWE.','EWWZZZZZWWE','EEEEEEEEEEE'],
  kiki:['Q','.KK.....KK.','.KKa...aKK.','.KKKaaaKKK.','..KKKKKKK..'],
  nova:['J','.Z...Z...Z.','.ZZ.ZZZ.ZZ.','.ZZZZZZZZZ.','.ZTTZZZTTZ.'],
  ace:['N','...BBBBB...','..BNNNNNB..','.BN.....NB.','.B.......B.'],
  dash:['B','..DD...DD..','.DR.....RD.','..DD...DD..','...DD.DD...'],
  ivy:['G','...RRRRR...','....D.D....','...DGGGD...','..DGGGGGD..'],
  skye:['I','....RRR....','..RRaaaRR..','.RRaaaaaRR.','.DDDDDDDDD.'],
  hexa:['K','.....E.....','..EEEEEEE..','EEEEEEEEEEE','...EEEEE.Z.'],
  guru:['H','....WWW....','..WWZZZWW..','.WWZZZZZWW.','.HHHHHHHHH.'],
  nix:['C','...BBBBB...','..BCCCCCBB.','.BBBRRRBBB.','.BBBBBBBBB.'],
  comb:['P','..PPPPPPP..','.PPZZZZZPP.','.PZZZZZZZP.','.PPPPPPPPP.']
};
function crest(id) {
  const rows=badges[id].slice(1);
  return '<g class="bee-crest" transform="translate(13 3)">'+rects(rows)+'</g>';
}
function explorer(id) {
  const trim = badges[id][0];
  const rows = RIG.body[id].map((row,y) => [...row].map((c,x) => {
    if (c !== 'Y') return c;
    if (x >= 26 || y >= 28) return 'W';
    if (x <= 9 && y < 21) return 'Z';
    return c;
  }).join(''));
  const coat = [
    '..EE........EE..',
    '.EttEEEEEEEEttE.',
    'EttttttZZttttttE',
    '.EttttZYYZttttE.',
    '..EEEEEEEEEEEE..'
  ].map(row => row.replaceAll('t',trim));
  return rects(rows) + '<g transform="translate(10 24)">' + rects(coat) + '</g>';
}

export function beeSVG(id, { mouth = true, cls = '' } = {}) {
  id = lookId(id);
  const wl = '<g transform="translate(0 13)">' + rects(wing) + '</g>';
  const wr = '<g transform="translate(36 13) scale(-1 1)">' + rects(wing) + '</g>';
  const eyes = MOODS.map(m => `<g data-m="${m}"${m === 'happy' ? '' : ' style="display:none"'}>${rects(RIG.eyes[m])}</g>`).join('');
  const mouths = mouth ? VIS.split('').map(v => `<g data-v="${v}"${v === 'X' ? '' : ' style="display:none"'}>${rects(RIG.mouth[v])}</g>`).join('') : rects(RIG.mouth.X);
  return `<svg class="bee ${cls}" viewBox="0 0 36 36" shape-rendering="crispEdges" aria-hidden="true">` +
    `<g class="shadow"><rect x="10" y="34" width="16" height="1" fill="rgba(43,29,14,.18)"/></g>` +
    `<g class="fly"><g class="wing wl">${wl}</g><g class="wing wr">${wr}</g>` +
    `<g class="bod">${explorer(id)}${crest(id)}<g class="eyes">${eyes}</g><g class="mouth">${mouths}</g></g></g></svg>`;
}

export class Bee {
  constructor(host, id, { tap = true } = {}) {
    this.id = lookId(id);
    host.innerHTML = beeSVG(this.id);
    this.el = host.querySelector('svg');
    this.v = {}; this.el.querySelectorAll('[data-v]').forEach(g => (this.v[g.dataset.v] = g));
    this.m = {}; this.el.querySelectorAll('[data-m]').forEach(g => (this.m[g.dataset.m] = g));
    this.cur = 'X'; this.curM = 'happy'; this.base = 'happy';
    const blink = () => {
      if (!this.el.isConnected) return;
      if (this.curM === this.base && this.base === 'happy') { this.eye('blink'); setTimeout(() => this.curM === 'blink' && this.eye(this.base), 120); }
      this.bt = setTimeout(blink, 2000 + Math.random() * 3000);
    };
    this.bt = setTimeout(blink, 900 + Math.random() * 1500);
    if (tap) { host.classList.add('tappable'); host.addEventListener('pointerdown', () => this.poke()); }
  }
  setV(v) { if (!this.v[v]) v = 'X'; if (v === this.cur) return; this.v[this.cur].style.display = 'none'; this.v[v].style.display = ''; this.cur = v; }
  eye(m) { if (m === 'normal' || !this.m[m]) m = 'happy'; if (m === this.curM) return; this.m[this.curM].style.display = 'none'; this.m[m].style.display = ''; this.curM = m; }
  play(cls, ms) { this.el.classList.remove('hop', 'shake', 'wiggle', 'cheer', 'droop'); void this.el.getBoundingClientRect(); this.el.classList.add(cls); clearTimeout(this.pt); this.pt = setTimeout(() => this.el.classList.remove(cls), ms); }
  mood(m, ms = 1800) {
    clearTimeout(this.mt);
    this.base = !m || m === 'normal' ? 'happy' : m; this.eye(this.base);
    if (m === 'joy') this.play('cheer', 900); else if (m === 'wow') this.play('hop', 700); else if (m === 'sad') this.play('droop', 900); else if (m === 'think') this.play('wiggle', 600);
    if (ms) this.mt = setTimeout(() => { this.base = 'happy'; this.eye('happy'); }, ms);
  }
  poke() { if (this.cur !== 'X') return; this.mood(Math.random() < .5 ? 'wink' : 'joy', 900); this.play('hop', 700); window.dispatchEvent(new CustomEvent('bee-poke', { detail: this.id })); }
  talking(on) { this.el.classList.toggle('talk', !!on); if (!on) this.setV('X'); }
}
