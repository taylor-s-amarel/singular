import { open } from './lib.mjs';
const { b, p, errs } = await open('/chipped/index.html'); await p.waitForFunction('window.chipped?.ready',null,{timeout:120000}); console.log(JSON.stringify(await p.evaluate(process.argv[2]))); console.log(errs.filter(e=>!/404|GPU|KHR/.test(e)).join('\n')); await b.close();
