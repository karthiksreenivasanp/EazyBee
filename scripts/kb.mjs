// Builds the mentor's server-only knowledge base: the NCERT textbook in ~70-word passages (kb/fecu1NN.txt, kept out
// of the public repo) plus our own concept notes. Refuses to build without the book text: loading without it once
// left the live knowledge base with notes only, and the mentor could not find answers.
import fs from 'node:fs';
import path from 'node:path';

export function buildKb(chapters, root, { allowNoBook = false } = {}) {
  const kb = [], missing = [];
  for (const c of chapters) {
    const f = path.join(root, 'kb', `fecu1${String(c.no).padStart(2, '0')}.txt`);
    if (fs.existsSync(f)) {
      const words = fs.readFileSync(f, 'utf8').replace(/Chapter \d+\.indd[^\n]*/g, ' ').replace(/Reprint 20\d\d-\d\d/g, ' ').replace(/Curiosity \| Textbook of Science \| Grade 6/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
      for (let i = 0; i < words.length; i += 55) { const body = words.slice(i, i + 70).join(' '); if (body.split(' ').length >= 15) kb.push({ chapter_id: c.id, src: 'book', body }); }
    } else missing.push(path.relative(root, f));
    for (const s of c.sections) for (const k of s.concepts) kb.push({ chapter_id: c.id, lesson_id: s.id, concept_id: k.id, src: 'concept', body: `${k.name}. ${k.sum} ${k.teach.join(' ')}` });
  }
  if (missing.length && !allowNoBook) throw new Error(`textbook text missing (${missing.join(', ')}): the mentor would lose the book. Put the files in kb/ or set EB_ALLOW_NO_BOOK=1.`);
  return kb;
}
