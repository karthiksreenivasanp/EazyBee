// Client view of the content bundle (bundled in the app, updated from the cloud): lookups and item payloads.
export const C = { bundle: null, chapters: [], terms: [], lessons: new Map(), concepts: new Map(), items: new Map(), difficulty: {} };
export function useBundle(b) {
  C.bundle = b; C.chapters = b.chapters; C.terms = b.terms; C.lessons.clear(); C.concepts.clear(); C.items.clear();
  for (const ch of b.chapters) for (const s of ch.sections) {
    C.lessons.set(s.id, { ...s, ch });
    for (const k of s.concepts || []) C.concepts.set(k.id, { ...k, lesson: s.id, ch: ch.id });
  }
  for (const i of b.items) C.items.set(i.id, i);
  return C;
}
export const lesson = id => C.lessons.get(id);
export const chapter = id => C.chapters.find(c => c.id === id);
export const concept = id => C.concepts.get(id);
export const termOf = chId => C.terms.find(t => t.chapters.includes(chId));
// The question payload for an item id, built from the bundle (same objects the server grades).
export function itemRef(id) {
  let m;
  if ((m = id.match(/^(c\d+s\d+)\.q(\d+)$/))) return lesson(m[1])?.quiz[+m[2]];
  if ((m = id.match(/^(c\d+s\d+)\.k(\d+)$/))) return { t: 'card', ...lesson(m[1])?.cards[+m[2]] };
  if ((m = id.match(/^(c\d+s\d+)\.as$/))) return lesson(m[1])?.assign;
  if ((m = id.match(/^(c\d+)\.b(\d+)$/))) return chapter(m[1])?.boss[+m[2]];
  if ((m = id.match(/^(.+)\.qc$/))) { const k = concept(m[1]); return k && { t: 'mcq', ...k.quick }; }
  return null;
}
export const qtypeOf = id => C.items.get(id)?.qtype;
export const itemsOf = (pred) => C.bundle.items.filter(pred);
export const conceptList = () => [...C.concepts.values()].map(k => ({ id: k.id, name: k.name, pre: k.pre, lesson: k.lesson }));
// Lines Prof. Hexa says around each idea (pre-made as audio by scripts/pregen-v2.mjs, so the text must match exactly).
export const ideaLine = (i, k) => `Idea ${i + 1}: ${k.name}.`;
export const rememberLine = k => `Remember: ${k.sum}`;
