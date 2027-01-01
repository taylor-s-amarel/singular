// the web server the scripts use, port 8123
import { fileURLToPath } from 'node:url'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.env.SP_HOME ?? fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, ''); // the folder that holds parts, film and test
const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.woff2':'font/woff2','.png':'image/png','.json':'application/json'};
http.createServer((q,s)=>{ if (q.url === '/__root') return s.end(ROOT); const p=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname)); fs.readFile(p.endsWith('/')?p+'index.html':p,(e,d)=>{ if(e){s.writeHead(404);return s.end();} s.writeHead(200,{'content-type':T[path.extname(p)]||'text/html','cache-control':'no-store'}); s.end(d); }); }).listen(+(process.env.PORT ?? 8123));
