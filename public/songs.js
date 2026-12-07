// EazyBee's own chiptune music (original compositions). Four GBA-style voices: a pulse lead, a thin pulse
// arpeggio, a triangle bass and noise drums. Each bar is 8 eighth-note steps.
//   lead: one token per step: a note (E5, Bb4), '-' holds the note before, '.' is silence; bars split by '|'
//   chords: one chord per bar; the bass and arpeggio are written from them
//   drums: one bar's pattern repeated: k kick, s snare, h hat, . nothing
export const SONGS = {
  // home, lesson map, store: bright and bouncy
  home: {
    bpm: 104, scale: 'C D E F G A B', chords: 'C Am F G C Am Dm G F G Em Am F G C C', drums: 'k.h.s.h.', bass: 'walk', arp: 'offbeat',
    lead: `E5 - G5 E5 C6 - G5 - | A5 - E5 - C5 - E5 - | F5 - A5 F5 C6 - A5 G5 | G5 - - - D5 - . . |
           E5 - G5 E5 C6 - E6 - | D6 - C6 - A5 - E5 - | F5 - A5 - D6 - C6 A5 | B5 - - - G5 - . . |
           A5 - C6 - F6 - E6 D6 | B5 - D6 - G5 - - . | E6 - B5 - G5 - E5 G5 | A5 - - - C6 - B5 A5 |
           A5 - F5 - C6 - A5 - | B5 - G5 - D6 - B5 G5 | C6 - G5 - E5 - G5 - | C6 - - - - - . .`
  },
  // the classroom: calm and sparse, no drums, so Prof. Hexa's voice stays clear
  class: {
    bpm: 84, scale: 'F G A Bb C D E', chords: 'F Dm Bb C F Am Bb C Dm Bb F C Bb C F F', drums: '', bass: 'hold', arp: 'every',
    lead: `A4 - - - C5 - - - | D5 - - - A4 - - - | F4 - - - Bb4 - - - | G4 - - - - - . . |
           A4 - C5 - F5 - - - | E5 - - - C5 - - - | D5 - C5 - Bb4 - - - | C5 - - - - - . . |
           F5 - - - D5 - - - | D5 - - - Bb4 - - - | C5 - A4 - F4 - A4 - | G4 - - - - - . . |
           D5 - - - F5 - - - | E5 - - - G5 - - - | F5 - - - C5 - - - | F4 - - - - - . .`
  },
  // quizzes, Recall and flashcards: steady and focused
  quiz: {
    bpm: 112, scale: 'A B C D E F G', chords: 'Am F C G Am F G G Am F C G Am F G G', drums: 'k.h.s.h.', bass: 'walk', arp: '',
    lead: `A4 - C5 - E5 - C5 - | F5 - E5 - C5 - A4 - | G4 - C5 - E5 - G5 - | D5 - - - B4 - . . |
           A4 - C5 - E5 - A5 - | G5 - F5 - E5 - C5 - | D5 - B4 - G4 - B4 - | D5 - - - - - . . |
           E5 - A5 - E5 - C5 - | F5 - A5 - F5 - C5 - | E5 - G5 - C6 - G5 - | D5 - G5 - B5 - D6 - |
           C6 - B5 - A5 - E5 - | F5 - A5 - C6 - A5 - | B5 - A5 - G5 - D5 - | G5 - - - . . . .`
  }
};

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// note name ('A4', 'Bb3', 'F#5') to MIDI number and frequency
export function midi(n) {
  const m = /^([A-G])(b|#)?(-?\d)$/.exec(n); if (!m) throw new Error('bad note ' + n);
  return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0);
}
export const freq = n => 440 * 2 ** ((midi(n) - 69) / 12);
export const CHORDS = { C: ['C', 'E', 'G'], Dm: ['D', 'F', 'A'], Em: ['E', 'G', 'B'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Am: ['A', 'C', 'E'], Bb: ['Bb', 'D', 'F'] };
// the bass sits in octave 2–3: the chord root low, the fifth above it
const low = (pc, above = null) => { for (let o = 2; o <= 3; o++) { const n = pc + o; if (above === null || midi(n) > midi(above)) return n; } return pc + 3; };

// A song as a list of timed events on four voices; `at` and `len` count steps (eighth notes).
export function compile(song) {
  const bars = song.lead.split('|').map(b => b.trim().split(/\s+/)), chords = song.chords.split(/\s+/), ev = [];
  if (bars.length !== chords.length) throw new Error('lead and chords differ in length');
  bars.forEach((bar, b) => {
    if (bar.length !== 8) throw new Error(`bar ${b + 1} has ${bar.length} steps, not 8 steps`);
    bar.forEach((t, i) => {
      const at = b * 8 + i;
      if (t === '-') { const last = ev.findLast(e => e.v === 'lead'); if (!last || last.at + last.len !== at) throw new Error(`bar ${b + 1}: '-' has no note to hold`); last.len++; }
      else if (t !== '.') { midi(t); ev.push({ v: 'lead', at, len: 1, note: t }); }
    });
    const [r, third, fifth] = CHORDS[chords[b]], root = low(r), top = low(fifth, root);
    if (song.bass === 'hold') ev.push({ v: 'bass', at: b * 8, len: 4, note: root }, { v: 'bass', at: b * 8 + 4, len: 4, note: top });
    else for (const [i, n] of [[0, root], [2, top], [4, root], [6, top]]) ev.push({ v: 'bass', at: b * 8 + i, len: 2, note: n });
    const tones = [r, third, fifth, third];
    if (song.arp) for (let i = 0; i < 8; i++) if (song.arp === 'every' || i % 2) ev.push({ v: 'arp', at: b * 8 + i, len: 1, note: tones[i % 4] + 4 });
    if (song.drums) [...song.drums].forEach((d, i) => { if (d !== '.') ev.push({ v: 'drum', at: b * 8 + i, len: 1, hit: d }); });
  });
  return { steps: bars.length * 8, step: 60 / song.bpm / 2, events: ev.sort((a, b) => a.at - b.at) };
}
