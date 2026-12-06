// Loads the curriculum, knowledge graph, items and the server-only knowledge base into Supabase.
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY in the environment (service role; never shipped in the app).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { chapters, SUBJECT, allItems, edges, CONCEPTS, bundle } from '../content/index.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const must = async (p, what) => { const { error } = await p; if (error) throw new Error(what + ': ' + error.message); };
const VERSION = +(process.argv[2] || Date.now() / 1000 | 0);

await must(sb.from('subjects').upsert([{ id: SUBJECT.id, name: SUBJECT.name, sort: 1 }]), 'subjects');
await must(sb.from('chapters').upsert(chapters.map((c, i) => ({ id: c.id, subject_id: SUBJECT.id, term: c.term, no: c.no, name: c.n, full_name: c.full, art: c.art, sort: i }))), 'chapters');
const lessons = chapters.flatMap((c, ci) => c.sections.map((s, i) => ({ id: s.id, chapter_id: c.id, no: i + 1, title: s.title, book_ref: s.book, art: s.art, sort: ci * 10 + i })));
await must(sb.from('lessons').upsert(lessons), 'lessons');
const concepts = Object.entries(CONCEPTS).flatMap(([lid, ks]) => ks.map((k, i) => ({ id: k.id, lesson_id: lid, name: k.name, summary: k.sum, sort: lessons.find(l => l.id === lid).sort * 10 + i })));
await must(sb.from('concepts').upsert(concepts), 'concepts');
await must(sb.from('concept_edges').delete().neq('src', ''), 'clear edges');
await must(sb.from('concept_edges').insert(edges().filter(e => e.ok).map(({ ok, ...e }) => e)), 'edges');
// items: keep learned difficulty when re-seeding (only payload/structure columns are written)
const items = allItems().map(i => ({ id: i.id, lesson_id: i.sec, chapter_id: i.ch, concept_id: i.concept, kind: i.kind, qtype: i.qtype, payload: i.ref, marks: i.marks, status: 'live', source: 'authored' }));
for (let k = 0; k < items.length; k += 200) await must(sb.from('items').upsert(items.slice(k, k + 200), { ignoreDuplicates: false }), 'items');
// initial difficulty prior by type (only for items never answered)
const prior = { mcq: -0.4, pic: -0.5, tf: -0.6, fill: -0.2, ar: 0.5, match: 0.3, order: 0.4, case: 0.3, card: 0.2, sort: 0.2, seq: 0.3, label: 0.3, spot: 0 };
for (const [t, v] of Object.entries(prior)) await must(sb.from('items').update({ difficulty: v }).eq('qtype', t).eq('n_answers', 0), 'prior ' + t);
await must(sb.from('items').update({ difficulty: 0.6 }).eq('kind', 'boss').gte('marks', 3).eq('n_answers', 0), 'boss prior');

// knowledge base: NCERT text in ~70-word chunks (server-only) + our concept summaries and lines
const kb = [];
for (const c of chapters) {
  const f = path.join(ROOT, 'kb', `fecu1${String(c.no).padStart(2, '0')}.txt`);
  if (fs.existsSync(f)) {
    const words = fs.readFileSync(f, 'utf8').replace(/Chapter \d+\.indd[^\n]*/g, ' ').replace(/Reprint 20\d\d-\d\d/g, ' ').replace(/Curiosity \| Textbook of Science \| Grade 6/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
    for (let i = 0; i < words.length; i += 55) { const body = words.slice(i, i + 70).join(' '); if (body.split(' ').length >= 15) kb.push({ chapter_id: c.id, src: 'book', body }); }
  }
  for (const s of c.sections) for (const k of s.concepts) kb.push({ chapter_id: c.id, lesson_id: s.id, concept_id: k.id, src: 'concept', body: `${k.name}. ${k.sum} ${k.teach.join(' ')}` });
}
await must(sb.from('kb_chunks').delete().gt('id', 0), 'clear kb');
for (let k = 0; k < kb.length; k += 300) await must(sb.from('kb_chunks').insert(kb.slice(k, k + 300)), 'kb');

const b = bundle(VERSION);
fs.mkdirSync(path.join(ROOT, 'public', 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'public', 'data', 'content.json'), JSON.stringify(b));
await must(sb.from('content_meta').upsert({ key: 'sci6', version: VERSION, bundle: b, updated_at: new Date().toISOString() }), 'content_meta');
console.log(JSON.stringify({ version: VERSION, chapters: chapters.length, lessons: lessons.length, concepts: concepts.length, items: items.length, kb: kb.length }));
