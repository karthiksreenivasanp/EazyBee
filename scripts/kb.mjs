// The mentor's server-only knowledge base (kb_chunks) has two parts:
//   src 'concept': our own concept notes, built from content/ (always available);
//   src 'book':    the NCERT textbook in ~70-word passages, from kb/fecu1NN.txt (kept out of the public repo).
// Publishing lesson content from CI runs without kb/, and once wiped the book that way. So each part is
// replaced only when it can be rebuilt: without the book text, the book passages already loaded stay.
import fs from 'node:fs';
import path from 'node:path';

export function conceptNotes(chapters) {
  return chapters.flatMap(c => c.sections.flatMap(s => s.concepts.map(k => ({ chapter_id: c.id, lesson_id: s.id, concept_id: k.id, src: 'concept', body: `${k.name}. ${k.sum} ${k.teach.join(' ')}` }))));
}
// null when any chapter's text is missing
export function bookPassages(chapters, root) {
  const out = [];
  for (const c of chapters) {
    const f = path.join(root, 'kb', `fecu1${String(c.no).padStart(2, '0')}.txt`);
    if (!fs.existsSync(f)) return null;
    const words = fs.readFileSync(f, 'utf8').replace(/Chapter \d+\.indd[^\n]*/g, ' ').replace(/Reprint 20\d\d-\d\d/g, ' ').replace(/Curiosity \| Textbook of Science \| Grade 6/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
    for (let i = 0; i < words.length; i += 55) { const body = words.slice(i, i + 70).join(' '); if (body.split(' ').length >= 15) out.push({ chapter_id: c.id, src: 'book', body }); }
  }
  return out;
}
const must = async (p, what) => { const { error } = await p; if (error) throw new Error(what + ': ' + error.message); };
async function replace(sb, src, rows) {
  await must(sb.from('kb_chunks').delete().eq('src', src), 'clear ' + src);
  for (let k = 0; k < rows.length; k += 300) await must(sb.from('kb_chunks').insert(rows.slice(k, k + 300)), src);
}
// Returns { concept: n, book: n | 'kept' }.
export async function reloadKb(sb, chapters, root, { requireBook = false } = {}) {
  const notes = conceptNotes(chapters), book = bookPassages(chapters, root);
  if (!book && requireBook) throw new Error('textbook text missing: put fecu101.txt … fecu112.txt in kb/');
  await replace(sb, 'concept', notes);
  if (book) await replace(sb, 'book', book);
  else console.warn('kb/: textbook text not on this machine, keeping the book passages already loaded');
  return { concept: notes.length, book: book ? book.length : 'kept' };
}
