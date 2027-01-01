// the light in four colours on a test scene
import { open } from './lib.mjs'; const { b, p, errs } = await open('/parts/tools/light-test.html', { w: 640, h: 360 }); const t0 = Date.now(); await p.waitForFunction('window.ready', null, { timeout: 300000 }).catch(() => console.log('NOT READY')); console.log('built', Date.now() - t0);
const J = JSON.parse(process.argv[2]); for (const [n, a] of Object.entries(J)) { const t = Date.now(); try { console.log(n, JSON.stringify(await p.evaluate(x => shot(...x), a)), Date.now() - t, 'ms'); await p.screenshot({ path: `/tmp/l_${n}.png` }); } catch (e) { console.log('!!', n, String(e).slice(0, 400)); } }
console.log([...new Set(errs)].filter(e => !/GPU stall|404|KHR_parallel/.test(e)).slice(0, 6).join('\n').slice(0, 3500)); await b.close();
