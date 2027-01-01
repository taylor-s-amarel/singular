import { open } from './lib.mjs';
const { b, p, errs } = await open('/chipped/index.html'); await p.waitForTimeout(4000);
console.log(await p.evaluate("import('/chipped/js/main.js').then(()=>'ok',e=>String(e)+' '+(e.stack||'').slice(0,600))")); console.log([...new Set(errs)].slice(0,8).join('\n')); await b.close();
