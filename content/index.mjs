import a from './ch01-03.mjs';
import b from './ch04-06.mjs';
import c from './ch07-09.mjs';
import d from './ch10-12.mjs';
import ca from './concepts-a.mjs';
import cb from './concepts-b.mjs';
import { ASSIGN, BOSS_CONCEPTS } from './assign.mjs';

export const SUBJECT = { id: 'sci6', name: 'Science · Class 6 (NCERT Curiosity)' };
export const CONCEPTS = { ...ca, ...cb };
export const chapters = [...a, ...b, ...c, ...d];

// Structure: Subject → Term → Chapter → Lesson (section) → Concept. Every lesson gets its concepts and assignment.
for (const ch of chapters) for (const s of ch.sections) { s.concepts = CONCEPTS[s.id] || []; s.assign = ASSIGN[s.id] || null; }

// CBSE 2025-26 Class VI split-up: Term 1 = Ch 1–6, Term 2 = Ch 7–12.
export const terms = [
  { id: 1, n: 'Term 1', chapters: chapters.filter(c => c.term === 1).map(c => c.id) },
  { id: 2, n: 'Term 2', chapters: chapters.filter(c => c.term === 2).map(c => c.id) }
];

// Mock exams: which chapters each school pattern examines (see the exam-pattern report, Dec 2026).
// Delhi govt schools (DoE 2026-27): mid-term Ch 1-6 and 11; annual all chapters, Ch 1 not examined.
// Kendriya Vidyalaya (2025-26): half-yearly Ch 1-6; annual the complete syllabus.
const chs = (...nos) => nos.map(n => `c${n}`);
export const EXAM_PATTERNS = [
  { id: 'delhi', n: 'Delhi govt schools' },
  { id: 'kv', n: 'KV and other schools' }
];
export const exams = [
  { id: 'half-delhi', pattern: 'delhi', n: 'Half-yearly', chapters: chs(1, 2, 3, 4, 5, 6, 11) },
  { id: 'annual-delhi', pattern: 'delhi', n: 'Annual', chapters: chs(2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12) },
  { id: 'half-kv', pattern: 'kv', n: 'Half-yearly', chapters: chs(1, 2, 3, 4, 5, 6) },
  { id: 'annual-kv', pattern: 'kv', n: 'Annual', chapters: chs(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12) }
];

export const AR = [
  'Both A and R are true, and R explains A',
  'Both A and R are true, but R does not explain A',
  'A is true, R is false',
  'A is false, R is true'
];

export const RULES = { passSection: 0.6, passBoss: 0.6, passTerm: 0.6, maxLives: 5, freeHintsPerQuiz: 2, lifeMinutes: 30 };

export function sectionById(id) {
  for (const ch of chapters) for (const s of ch.sections) if (s.id === id) return { ch, s };
  return null;
}
export function conceptById(id) {
  for (const ch of chapters) for (const s of ch.sections) for (const k of s.concepts) if (k.id === id) return { ch, s, k };
  return null;
}
// concept of a lesson item (q#/k#) from the concept's items list; falls back to the lesson's first concept
function conceptFor(s, key) { return (s.concepts.find(k => k.items.includes(key)) || s.concepts[0])?.id || null; }

// Every gradable item: lesson quiz (q), flip cards (k), in-class quick checks (qc), assignment (as), boss (b).
export function allItems() {
  const out = [];
  for (const ch of chapters) {
    for (const s of ch.sections) {
      s.quiz.forEach((q, i) => out.push({ id: `${s.id}.q${i}`, ch: ch.id, sec: s.id, concept: conceptFor(s, 'q' + i), kind: 'quiz', qtype: q.t, ref: q, marks: 1 }));
      s.cards.forEach((k, i) => out.push({ id: `${s.id}.k${i}`, ch: ch.id, sec: s.id, concept: conceptFor(s, 'k' + i), kind: 'card', qtype: 'card', ref: k, marks: 1 }));
      s.concepts.forEach(k => k.quick && out.push({ id: `${k.id}.qc`, ch: ch.id, sec: s.id, concept: k.id, kind: 'check', qtype: 'mcq', ref: { t: 'mcq', ...k.quick }, marks: 1 }));
      if (s.assign) out.push({ id: `${s.id}.as`, ch: ch.id, sec: s.id, concept: s.concepts[0]?.id || null, kind: 'assign', qtype: s.assign.type, ref: s.assign, marks: 1 });
    }
    ch.boss.forEach((q, i) => out.push({ id: `${ch.id}.b${i}`, ch: ch.id, sec: null, concept: BOSS_CONCEPTS[ch.id]?.[i] || null, kind: 'boss', qtype: q.t, ref: q, marks: q.marks || 1 }));
  }
  return out;
}

// Knowledge graph edges (prerequisite + related), checked to point at real concepts
export function edges() {
  const ids = new Set(Object.values(CONCEPTS).flat().map(k => k.id)), out = [];
  for (const k of Object.values(CONCEPTS).flat()) {
    for (const p of k.pre) out.push({ src: p, dst: k.id, kind: 'prereq', ok: ids.has(p) });
    for (const r of k.rel) out.push({ src: k.id, dst: r, kind: 'related', ok: ids.has(r) });
  }
  return out;
}

// Everything the app needs, as one JSON bundle (shipped in the APK and updatable from the cloud)
export function bundle(version) {
  return { version, subject: SUBJECT, terms, exams, examPatterns: EXAM_PATTERNS, AR, rules: RULES, chapters, concepts: CONCEPTS, edges: edges().filter(e => e.ok).map(({ ok, ...e }) => e), items: allItems().map(({ ref, ...i }) => i) };
}
