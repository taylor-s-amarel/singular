import { open } from './lib.mjs';
const { b, p, errs } = await open('/test/gallery.html');
await p.waitForFunction('window.ready',null,{timeout:60000}).catch(()=>{});
const shots = JSON.parse(process.argv[2]);
for (const [f,n,o] of shots) { const t=Date.now(); await p.evaluate(([n,o])=>window.show(n,o),[n,o]).catch(e=>errs.push(String(e).slice(0,900))); await p.locator('#c').screenshot({path:`/tmp/g_${f}.png`}); console.log(f,Date.now()-t,'ms'); }
console.log(errs.slice(0,8).join('\n')); await b.close();
