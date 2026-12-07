// Pixel art: every icon and picture is authored as a 12×12 grid and drawn as a shaded 24×24 SVG.
import { scale2x, shadeGrid, toSVG } from './gba.js';
const PAL = {
  k: '#2B1D0E', y: '#FFC531', Y: '#FFF1A8', o: '#F28C28', r: '#E5484D', R: '#A3262A', g: '#4CBB5C', G: '#2E7D3A',
  b: '#3E8EDE', B: '#1F4E9E', c: '#9FE0FF', w: '#FFFFFF', s: '#B4B9C4', S: '#5B6070', n: '#B07A45', N: '#6B4423',
  p: '#FF8FB1', v: '#8E6CFF', V: '#4B2FB0', t: '#F6C9A0', e: '#E8D9B5'
};

const ART = {
  magnifier: ['....kkkk....', '...kccccK...', '..kcwcccck..', '..kccccccK..', '..kccccccK..', '..kcccccck..', '...kccccK...', '....kkkkkn..', '.........nn.', '..........nn', '...........n', '............'],
  bulb: ['....kkkk....', '...kYYYYk...', '..kYwYYYYk..', '..kYwYYYYk..', '..kYYYYYYk..', '..kYYYYYYk..', '...kYYYYk...', '....kyyk....', '....kssk....', '....kSSk....', '....kssk....', '.....kk.....'],
  book: ['............', '.kkkkkkkkkk.', '.kbbbbbbbbk.', '.kbwwwwwwbk.', '.kbbbbbbbbk.', '.kbwwwwbbbk.', '.kbbbbbbbbk.', '.kbbbbbbbbk.', '.kBBBBBBBBk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '............'],
  pen: ['.........kk.', '........kbbk', '.......kbbk.', '......kbbk..', '.....kbbk...', '....kbbk....', '...kbbk.....', '..kssk......', '..kSk.......', '.kk.........', '.k..........', '............'],
  cactus: ['.....kk.....', '....kggk....', '....kggk.k..', '.k..kggkkgk.', 'kgk.kggkggk.', 'kgkkkggkgk..', '.kgggggggk..', '..kkkggkk...', '....kggk....', '..kkkkkkkk..', '..knnnnnnk..', '...kkkkkk...'],
  leafNet: ['......kk....', '....kkggk...', '...kgggGgk..', '..kgGgGgGk..', '..kggGGgggk.', '.kgGgGgGgk..', '.kggGGGggk..', '.kgGgGgGk...', '..kggGgk....', '...kkGkk....', '....kG......', '...kG.......'],
  leafPar: ['.....kk.....', '....kgGk....', '....kgGk....', '...kgGgGk...', '...kgGgGk...', '...kgGgGk...', '...kgGgGk...', '...kgGgGk...', '...kgGgGk...', '....kgGk....', '....kgGk....', '.....kk.....'],
  taproot: ['....g..g....', '.....gg.....', '.....GG.....', '.nnnnnnnnnn.', '.....NN.....', '....nNN.....', '.....NNn....', '...n.NN.....', '.....NN.n...', '.....kN.....', '......N.....', '......k.....'],
  fibrous: ['....g..g....', '.....gg.....', '.....GG.....', '.nnnnnnnnnn.', '...N.NN.N...', '..N.N.N.N.N.', '..N.N.NN..N.', '.N..N..N.N..', '.N.N..N..N..', '..N...N...N.', '.N...N.....N', '............'],
  camel: ['............', '.......kk...', '..kk..knnk..', '.knnkknnnkk.', '.knnnnnnnnnk', 'knnnnnnnnnk.', 'knnnnnnnnk..', '.knnnnnnk...', '.kn.kn.kn...', '.kn.kn.kn...', '.kk.kk.kk...', 'eeeeeeeeeeee'],
  waterGlass: ['............', '..k......k..', '..kw.....k..', '..kw.....k..', '..kccccccck..', '..kcwcccccK.', '..kccccbcck.', '..kcccbbbck.', '...kccccck..', '...kcccbck..', '...kkkkkkk..', '............'],
  orange: ['......Gk....', '.....kgk....', '...kkkkkk...', '..koooooook.', '.kooYoooook.', '.koYooooook.', '.koooooooook', '.kooooooook.', '.kooooooook.', '..koooooook.', '...kkkkkk...', '............'],
  egg: ['....kkkk....', '...kwwwwk...', '..kwwwwwwk..', '..kwwwwwwk..', '.kwwwyyywwk.', '.kwwyyyyywk.', '.kwwyyyyywk.', '.kwwwyyywwk.', '.kwwwwwwwwk.', '..kwwwwwwk..', '...kkkkkk...', '............'],
  iodine: ['....kkkk....', '....kSSk....', '....kSSk....', '...kkkkkk...', '..kNNNNNNk..', '..kNwNNNNk..', '..kNNNNNNk..', '..kNNNNNNk..', '..kNNNNNNk..', '..kkkkkkkk..', '.....k......', '.....V......'],
  sun: ['.....y......', '..y..y..y...', '...yyyyy....', '..yYYYYYy...', 'yyYYwYYYyyy.', '..yYYYYYy...', '..yYYYYYy...', '...yyyyy....', '..y..y..y...', '.....y......', '............', '............'],
  magnet: ['............', '.kkkk..kkkk.', '.krrk..kbbk.', '.krrk..kbbk.', '.krrk..kbbk.', '.krrk..kbbk.', '.krrkkkkbbk.', '.krrrrbbbbk.', '..krrrbbbk..', '...kkkkkk...', '............', '............'],
  clip: ['............', '...kkkkk....', '..ks...sk...', '..ks.kk.sk..', '..ks.ks.sk..', '..ks.ks.sk..', '..ks.ks.sk..', '..ks.kkk.k..', '..ks.....k..', '...ksssssk..', '....kkkkk...', '............'],
  compass: ['...kkkkkk...', '..kwwwwwwk..', '.kwwwrwwwwk.', '.kwwwrwwwwk.', '.kwwrrrwwwk.', '.kwwwkwwwwk.', '.kwwwbwwwwk.', '.kwwwbwwwwk.', '.kwwwwwwwwk.', '..kwwwwwwk..', '...kkkkkk...', '............'],
  ruler: ['............', '............', 'kkkkkkkkkkkk', 'kyykykyykyyk', 'kyykykyykyyk', 'kyyyyyyyyyyk', 'kyyyyyyyyyyk', 'kkkkkkkkkkkk', '............', '............', '............', '............'],
  wheel: ['...kkkkkk...', '..kSSSSSSk..', '.kSs.s..sSk.', '.kS.s.s.sSk.', '.kS..kk..Sk.', '.kSsskksssk.', '.kS..kk..Sk.', '.kS.s..s.Sk.', '.kSs.s..sSk.', '..kSSSSSSk..', '...kkkkkk...', '............'],
  swing: ['kkkkkkkkkkkk', 'k..........k', 'k..s....s..k', 'k..s....s..k', 'k...s....s.k', 'k...s....s.k', 'k....s....sk', 'k....nnnnnnk', 'k....kkkkkkk', 'k..........k', 'k..........k', 'gggggggggggg'],
  car: ['............', '............', '....kkkkk...', '...kccbcck..', '..kbbbbbbbk.', '.kbbbbbbbbbk', '.kbbbbbbbbbk', '.kkkkkkkkkkk', '..kSk...kSk.', '...k.....k..', 'ssssssssssss', '............'],
  glass: ['kkkkkkkkkkkk', 'kccccckcccck', 'kcwcccckcwck', 'kccwccckccck', 'kcccccckccck', 'kkkkkkkkkkkk', 'kcccccckccck', 'kcwcccckcwck', 'kccwccckccck', 'kcccccckccck', 'kkkkkkkkkkkk', '............'],
  thermo: ['.....kk.....', '....kwwk....', '....kwwk....', '....kwrk.k..', '....kwrk....', '....kwrk.k..', '....kwrk....', '....kwrk.k..', '...krrrrk...', '...krrrrk...', '....kkkk....', '............'],
  cloud: ['............', '............', '....kkk.....', '...kwwwkkk..', '..kwwwwwwwk.', '.kwwwwwwwwwk', '.kwwwwwwwwwk', '..kkkkkkkkk.', '...b..b..b..', '..b..b..b...', '............', '............'],
  ice: ['............', '..kkkkkkkk..', '.kccccccck..', 'kwccccccck..', 'kcwcccccckk.', 'kccccccccck.', 'kccccccccck.', 'kcccccccccc.', '.kkkkkkkkk..', '............', '............', '............'],
  sieve: ['............', 'kkkkkkkkkk..', 'kssssssssk..', '.kk.k.k.kk..', '.k.k.k.k.k..', '.kk.k.k.kk..', '..kk.k.kk...', '...kkkkk.kkk', '.........kkk', '...y.y......', '..y.y.y.....', '............'],
  hand: ['....k.k.....', '...kyk.kk...', '...kyktkyk..', '.k.kyktkyk..', 'kyk.ktttyk..', 'kytkttttyk..', '.kytttttk...', '..ktttttk...', '...kttttk...', '...ktttk....', '...kkkkk....', '............'],
  frog: ['............', '..kk....kk..', '.kwkk..kkwk.', '.kkgggggggk.', '.kggggggggk.', 'kgggkkkkgggk', 'kggggggggggk', '.kggggggggk.', '.kGggggggGk.', 'kGGk....kGGk', '............', '............'],
  seed: ['............', '.......g....', '......gG....', '.....kGk....', '....knnnk...', '...knnnnnk..', '...knNnnnk..', '...knnNnnk..', '...knnnnnk..', '....knnnk...', '.....kkk....', '............'],
  tree: ['....kkkk....', '..kkggggkk..', '.kgggGgggGk.', 'kgGgggggGggk', 'kggggGgggggk', 'kgGggggGgggk', '.kggGgggggk.', '..kkkNNkkk..', '.....NN.....', '.....NN.....', '....NNNN....', '..gggggggg..'],
  coal: ['............', '............', '....kkk.....', '...kSkkkk...', '..kkSkkkSk..', '.kkkkkSkkkk.', '.kSkkkkkkSk.', '.kkkkSkkkkk.', '..kkkkkkkk..', '............', '............', '............'],
  star: ['.....kk.....', '.....yk.....', '....kyyk....', 'kkkkyyyykkkk', '.kyyyYyyyyk.', '..kyyYYyyk..', '...kyyyyk...', '..kyykkyyk..', '..kyk..kyk..', '..kk....kk..', '............', '............'],
  planet: ['............', '....kkkk....', '...koooork..', '..kooYooork.', 'kkkkkkkkkkkk', 'yyyyyyyyyyyy', 'kkkkkkkkkkkk', '..koooooork.', '...koooork..', '....kkkk....', '............', '............'],
  moon: ['....kkkk....', '..kkwwww....', '.kwwwk......', '.kwwk.......', 'kwwsk.......', 'kwwwk.......', 'kwswk.......', '.kwwk.......', '.kwwwk......', '..kkwwww....', '....kkkk....', '............'],
  galaxy: ['............', '..v....w....', '...vvvv...w.', '.vv.....v...', 'v..wYYw..v..', 'v.wYYYYw..v.', '.v..wYYw..v.', '..v.......v.', '...vv...vv..', '.w...vvv....', '...........w', '............'],
  lock: ['............', '....kkkk....', '...ks..sk...', '...ks..sk...', '..kkkkkkkk..', '..kyyyyyyk..', '..kyyNNyyk..', '..kyyNNyyk..', '..kyyyyyyk..', '..kkkkkkkk..', '............', '............'],
  honey: ['............', '...kkkkkk...', '..kYYYYYYk..', '..kkkkkkkk..', '.koyyyyyyok.', '.kyyyyYyyyk.', '.kyyyYYyyyk.', '.kyyyyyyyyk.', '.koyyyyyyok.', '..kkkkkkkk..', '............', '............'],
  mic: ['....kkkk....', '...kssssk...', '...ksSSsk...', '...kssssk...', '...ksSSsk...', '.k.kssssk.k.', '.k..kkkk..k.', '..k......k..', '...kkkkkk...', '.....kk.....', '...kkkkkk...', '............'],
  chat: ['............', '.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwkkwkkwkkwk', 'kwwwwwwwwwwk', 'kwkkkkkwwwwk', 'kwwwwwwwwwwk', '.kkkwwkkkkk.', '...kwk......', '...kk.......', '............', '............'],
  flame: ['.....k......', '....kok.....', '....kook....', '...koook.k..', '..kooyook.k.', '..koyyyooko.', '.kooyYyyook.', '.kooyYYyook.', '.koyyYYyyok.', '..koyyyyok..', '...kkkkkk...', '............'],
  crown: ['............', 'k....k....k.', 'yk..kyk..ky.', 'yyk.kyk.kyy.', 'yyykyyykyyy.', 'yyyyyryyyyy.', 'yyyyyyyyyyy.', 'kkkkkkkkkkk.', '............', '............', '............', '............'],
  brain: ['............', '...kkkkkk...', '..kppppppk..', '.kpppkpppk..', '.kppkpppppk.', '.kpppkkpppk.', '.kpppppkppk.', '.kppkpppppk.', '..kppppppk..', '...kkkkkk...', '............', '............'],
  speaker: ['............', '.....k......', '....kk...k..', '...ksk.k..k.', 'kkksssk..k.k', 'ksssssk.k.k.', 'ksssssk.k.k.', 'kkksssk..k.k', '...ksk.k..k.', '....kk...k..', '.....k......', '............'],
  check: ['............', '..........gk', '.........ggk', '........ggk.', '.gk....ggk..', '.ggk..ggk...', '..ggkggk....', '...gggk.....', '....gk......', '............', '............', '............'],
  cross: ['............', '.rk......rk.', '.rrk....rrk.', '..rrk..rrk..', '...rrkrrk...', '....rrrk....', '...rrkrrk...', '..rrk..rrk..', '.rrk....rrk.', '.rk......rk.', '............', '............'],
  home: ['.....kk.....', '....kyyk....', '...kyyyyk...', '..kyyyyyyk..', '.kyyyyyyyyk.', 'kkkkkkkkkkkk', '.knnnnnnnnk.', '.knnkkkknnk.', '.knnkNNknnk.', '.knnkNNknnk.', '.kkkkkkkkkk.', '............'],
  cards: ['............', '..kkkkkkkk..', '.kYYYYYYYYk.', 'kkkkkkkkkkYk', 'kwwwwwwwwkYk', 'kwbbbbbwwkYk', 'kwwwwwwwwkYk', 'kwbbbwwwwkk.', 'kwwwwwwwwk..', 'kwwwwwwwwk..', 'kkkkkkkkkk..', '............'],
  pot: ['............', '....kkkk....', '...kNNNNk...', '..kkkkkkkk..', '.kooyyyyook.', '.koyyyyyyok.', '.koyyyyyyok.', '..kooooook..', '...kkkkkk...', '............', '............', '............'],
  pause: ['............', '............', '...kkk.kkk..', '...kwk.kwk..', '...kwk.kwk..', '...kwk.kwk..', '...kwk.kwk..', '...kwk.kwk..', '...kkk.kkk..', '............', '............', '............'],
  play: ['............', '...kk.......', '...kwk......', '...kwwk.....', '...kwwwk....', '...kwwwwk...', '...kwwwk....', '...kwwk.....', '...kwk......', '...kk.......', '............', '............'],
  back: ['............', '.....k......', '....kk......', '...kwkkkkk..', '..kwwwwwwk..', '.kwwwwwwwk..', '..kwwwwwwk..', '...kwkkkkk..', '....kk......', '.....k......', '............', '............'],
  replay: ['............', '...kkkkk....', '..kk...kk...', '.kk.....k...', '.k......k...', '.k....kkkkk.', '.k.....kkk..', '.kk.....k...', '..kk...kk...', '...kkkkk....', '............', '............'],
  gear: ['.....kk.....', '..k.kssk.k..', '.ksksssskk..', '..kssSSssk..', '.kssS..Sssk.', 'kssS....Sssk', 'kssS....Sssk', '.kssS..Sssk.', '..kssSSssk..', '.kksssskssk.', '..k.kssk.k..', '.....kk.....'],
  boy: ['....kkkk....', '...kbbbbk...', '..kbbbbbbkk.', '..kkkkkkkk..', '..kttttttk..', '..ktkttktk..', '..kttttttk..', '...kttrtk...', '....kkkk....', '...kbbbbk...', '..kbbbbbbk..', '............'],
  girl: ['....kkkk....', '...kNNNNk.pp', '..kNNNNNNkpp', '..kNkkkkNk..', '..kNttttNk..', '..kNkttkNk..', '..kNttttNk..', '...kttrtk...', '....kkkk....', '...kppppk...', '..kppppppk..', '............']
};

const cache = new Map();
// Hand-drawn 24×24 art (sprite audit): the automatic upgrade speckles these one-pixel diagonals.
const ART24 = {
  check: ['........................', '........................', '....................YYkk', '....................ggkk', '..................YYggkk', '..................ggggkk', '................YYggkk..', '................ggggkk..', '..YYkk........YYggkk....', '..ggkk........ggggkk....', '..ggggkk....YYggkk......', '..ggggkk....ggggkk......', '....ggggkkYYggkk........', '....ggggkkggggkk........', '......ggggggkk..........', '......ggggggkk..........', '........ggkk............', '........ggkk............', '........................', '........................', '........................', '........................', '........................', '........................'],
  cross: ['........................', '........................', '..ppkk............ppkk..', '..rrkk............rrkk..', '..rrrrkk........pprrkk..', '..rrrrkk........rrrrkk..', '....rrrrkk....pprrkk....', '....rrrrkk....rrrrkk....', '......rrrrkkpprrkk......', '......rrrrkkrrrrkk......', '........rrrrrrkk........', '........rrrrrrkk........', '......pprrkkrrrrkk......', '......rrrrkkrrrrkk......', '....pprrkk....rrrrkk....', '....rrrrkk....rrrrkk....', '..pprrkk........rrrrkk..', '..rrrrkk........rrrrkk..', '..rrkk............rrkk..', '..rrkk............rrkk..', '........................', '........................', '........................', '........................']
};
export function addArt(o) { Object.assign(ART, o); cache.clear(); }
// Hand-drawn 24×24 replacements for sprites the automatic upgrade renders badly; drawn as-is, already shaded.
export function addArt24(o) { Object.assign(ART24, o); cache.clear(); }
export const hasArt = n => !!ART[n];
export const artRows = n => ART[n] ? ART[n].map(r => r || '............') : null;  // the 12×12 grid ('_' rows are empty)
const PALK = { ...PAL, K: PAL.k };
// Every 12×12 sprite is drawn as a shaded 24×24 (Scale2x + 3-tone light from the top left); `flat` keeps the
// original 12×12 look (used for costumes worn by the bee avatars, which stay unchanged).
export function px(name, size = 48, cls = '', { flat = false } = {}) {
  const key = name + '|' + size + '|' + cls + '|' + (flat ? 1 : 0);
  if (cache.has(key)) return cache.get(key);
  const id = ART[name] ? name : 'star', g = ART[id];
  let svg;
  if (flat) svg = toSVG(g.map(row => [...row].map(c => PALK[c] ?? null)), size, cls);
  else if (ART24[id]) svg = toSVG(ART24[id].map(row => [...row].map(c => PALK[c] ?? null)), size, cls);
  else svg = toSVG(shadeGrid(scale2x(g), PAL).cells, size, cls);
  cache.set(key, svg); return svg;
}
export const ART_NAMES = Object.keys(ART);
