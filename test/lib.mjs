// opens a page in a browser without a window. Every script here uses it
import fs from 'fs'; fs.mkdirSync('/tmp', { recursive: true }); /* pictures land in /tmp (on Windows: C:\tmp) */ const NPM = '/opt/npm-tools/node_modules/playwright/index.mjs', { chromium } = await import(fs.existsSync(NPM) ? NPM : 'playwright'), CHROME = ['/usr/bin/google-chrome', process.env.CHROME].find(p => p && fs.existsSync(p)); // npm i playwright && npx playwright install chromium
export async function open(url, o={}) {
  const b = await chromium.launch({ executablePath: CHROME, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl','--no-sandbox','--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport:{ width:o.w??1280, height:o.h??720 }, deviceScaleFactor:o.dpr??1, hasTouch:!!o.touch, isMobile:!!o.touch });
  const p = await c.newPage(); const errs=[]; p.on('console',m=>{ if(['error','warning'].includes(m.type())) errs.push(m.type()+': '+m.text().slice(0,1500)); }); p.on('pageerror',e=>errs.push('PAGEERROR '+(e.stack||e).toString().slice(0,1500)));
  await p.goto(`http://localhost:${process.env.PORT ?? 8123}`+url); return { b, p, errs };
}
