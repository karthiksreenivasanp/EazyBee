// EazyBee's chiptune songs (public/songs.js): well-formed, in key, in range, loop cleanly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, compile, midi, freq } from '../public/songs.js';

test('note names map to pitches', () => {
  assert.equal(midi('A4'), 69); assert.equal(midi('C4'), 60); assert.equal(midi('Bb3'), 58); assert.equal(midi('F#5'), 78);
  assert.ok(Math.abs(freq('A4') - 440) < 1e-9);
});

test('there is a song for home, the classroom and quizzes', () => {
  for (const n of ['home', 'class', 'quiz']) assert.ok(SONGS[n], n);
});

test('every song compiles to whole bars of 8 steps, at least 16 bars, at a calm-to-lively tempo', () => {
  for (const [n, s] of Object.entries(SONGS)) {
    const c = compile(s);
    assert.ok(c.steps >= 128 && c.steps % 8 === 0, n);
    assert.ok(s.bpm >= 80 && s.bpm <= 120, n);
    for (const e of c.events) assert.ok(e.at >= 0 && e.at + e.len <= c.steps, `${n}: event past the loop end`);
  }
});

test('the melody stays in the song key and in a singable range; voices never overlap themselves', () => {
  for (const [n, s] of Object.entries(SONGS)) {
    const pcs = new Set(s.scale.split(' ').map(k => midi(k + '4') % 12)), c = compile(s);
    for (const v of ['lead', 'bass', 'arp']) {
      const notes = c.events.filter(e => e.v === v);
      for (const e of notes) assert.ok(pcs.has(midi(e.note) % 12), `${n} ${v}: ${e.note} is out of key`);
      for (let i = 1; i < notes.length; i++) assert.ok(notes[i - 1].at + notes[i - 1].len <= notes[i].at, `${n} ${v}: overlap at step ${notes[i].at}`);
    }
    for (const e of c.events.filter(e => e.v === 'lead')) assert.ok(midi(e.note) >= midi('F4') && midi(e.note) <= midi('G6'), `${n}: ${e.note}`);
    for (const e of c.events.filter(e => e.v === 'bass')) assert.ok(midi(e.note) >= midi('C2') && midi(e.note) <= midi('B3'), `${n} bass: ${e.note}`);
  }
});

test('the classroom song leaves room for the voice: no drums, slower than the others', () => {
  const c = compile(SONGS.class);
  assert.equal(c.events.filter(e => e.v === 'drum').length, 0);
  assert.ok(SONGS.class.bpm < SONGS.home.bpm && SONGS.class.bpm < SONGS.quiz.bpm);
});

test('a malformed bar is rejected rather than played wrong', () => {
  assert.throws(() => compile({ bpm: 100, scale: 'C D E F G A B', chords: 'C', drums: '', lead: 'C5 - E5' }), /8 steps/);
  assert.throws(() => compile({ bpm: 100, scale: 'C D E F G A B', chords: 'C', drums: '', lead: '- C5 . . . . . .' }), /hold/);
});
