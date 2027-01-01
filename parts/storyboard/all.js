// Every board: the first set, with newer versions laid over it.
import { FRAMES as A } from './frames.js';
import { MORE } from './frames2.js';
import { LAST } from './frames3.js';
import { FIRST } from './frames4.js';
import { LATER } from './frames5.js';
export const FRAMES = [...A];
for (const f of [...MORE, ...LAST, ...FIRST, ...LATER]) { const i = FRAMES.findIndex(g => g.id === f.id); i < 0 ? FRAMES.push(f) : (FRAMES[i] = f); }
