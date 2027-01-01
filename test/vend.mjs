import { build } from '/opt/npm-tools/node_modules/esbuild/lib/main.js';
await build({ stdin:{ contents:"export * from 'three';", resolveDir:'/home/claude/test' }, bundle:true, format:'esm', minify:true, legalComments:'inline', target:'es2022', outfile:'/home/claude/chipped/lib/three.min.js' });
