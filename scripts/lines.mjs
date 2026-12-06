// Every line Prof. Hexa says from pre-made audio, and the cache key the app uses to find it.
import crypto from 'node:crypto';
import { CONCEPTS } from '../content/index.mjs';
import { ideaLine, rememberLine } from '../public/content.js';

export const LANG = 'en-IN', SPEAKER = 'ritu_en_edtech', PACE = 0.92;
export const keyOf = t => crypto.createHash('sha1').update(JSON.stringify([t.trim(), LANG, SPEAKER, 0.1, PACE, 'v4f-22k'])).digest('hex').slice(0, 24);
const COMMON = ['Quick check!', 'Your turn! Tap the answer.', 'Let us see what you remember.', 'Let us try that one again.',
  'Class done! Now try the lesson quiz.', 'This is how I sound.', 'Exactly right!', 'Spot on!', 'Yes! Clear thinking.', 'Brilliant!', 'You got it!'];
export function narrationLines() {
  const lines = new Set(COMMON);
  for (const ks of Object.values(CONCEPTS)) ks.forEach((k, i) => {
    k.teach.forEach(t => lines.add(t)); if (k.quick?.why) lines.add(k.quick.why);
    lines.add(ideaLine(i, k)); lines.add(rememberLine(k));
  });
  return [...lines];
}
