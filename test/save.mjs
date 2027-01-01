// takes files from the page and writes them next to the film renderer
import { fileURLToPath } from 'node:url'; import http from 'node:http'; import fs from 'node:fs';
const ROOT = process.env.SP_HOME ?? fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, ''); // the folder that holds parts, film and test
const D = ROOT + '/film/dump/'; fs.mkdirSync(D, { recursive: true });
http.createServer((q, r) => { r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Access-Control-Allow-Headers', '*'); if (q.method !== 'POST') return r.end(ROOT); const n = decodeURIComponent(q.url.slice(1)).replace(/[^\w.-]/g, '_'), L = []; q.on('data', c => L.push(c)); q.on('end', () => { fs.writeFileSync(D + n, Buffer.concat(L)); r.end('ok'); }); }).listen(8124, '127.0.0.1');
