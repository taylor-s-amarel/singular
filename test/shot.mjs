// usage: node shot.mjs '<json steps>'  steps: ["go",name,data] ["tick",n,dt] ["eval",js] ["shot",name] ["press",k] ["hold",k] ["rel",k]
import { open } from './lib.mjs';
const steps = JSON.parse(process.argv[2]), o = JSON.parse(process.argv[3]||'{}');
const { b, p, errs } = await open('/chipped/index.html', o); const t0=Date.now();
await p.waitForFunction('window.chipped?.ready||document.getElementById("play").textContent.startsWith("Could")',null,{timeout:120000}).catch(e=>errs.push('NOT READY '+e.message.slice(0,200))); console.log('ready',Date.now()-t0,'ms', await p.evaluate('document.getElementById("play").textContent'));
await p.evaluate('chipped.manual=true; chipped.playing=true; chipped.ui.play=true; chipped.input.enabled=true; document.getElementById("menu").hidden=true; if(chipped.cur) chipped.cur.title=false;');
for (const s of steps) { const [k,...a]=s; try {
  if(k==='go') await p.evaluate(([n,d])=>chipped.go(n,d),a);
  else if(k==='tick') { const t=Date.now(); await p.evaluate(([n,d])=>{ for(let i=0;i<n;i++) chipped.update(d||1/60); },a); if(o.v) console.log('tick',a[0],Date.now()-t,'ms'); }
  else if(k==='eval') console.log('eval →',JSON.stringify(await p.evaluate(a[0])));
  else if(k==='press') await p.evaluate(k=>{chipped.input.press(k);chipped.update(1/60);chipped.input.release(k)},a[0]);
  else if(k==='hold') await p.evaluate(k=>chipped.input.press(k),a[0]);
  else if(k==='rel') await p.evaluate(k=>chipped.input.release(k),a[0]);
  else if(k==='shot') { const t=Date.now(); await p.evaluate('chipped.draw()'); await p.screenshot({path:`/tmp/s_${a[0]}.png`}); if(o.v) console.log('shot',a[0],Date.now()-t,'ms'); }
  else if(k==='sync') console.log('sync →',JSON.stringify(await p.evaluate(([max,early])=>{ const G=chipped; let n=0,taps=0; while(n++<max){ const K=G.cur.knock?.pulse??G.cur.pulse; if(!K&&!G.cur.shot&&!G.cur.knock&&n>30) break; if(K&&!K.done){ const f=K.t/K.P, k=Math.round(f); if(k>=0&&K.used!==k&&Math.abs(f-k)*K.P<.012&&K.live(k)){ G.input.press('act'); taps++; } } G.update(1/60); G.input.release('act'); } return {frames:n,taps,stage:G.cur.stage,me:G.cur.me?.kind,mind:G.cur.me?.mind,name:G.name}; },[a[0]||3000])));
  else if(k==='until') console.log('until',a[0],'→',await p.evaluate(([e,max])=>{ const f=new Function('G','c','return ('+e+')'); let n=0; while(n<max&&!f(chipped,chipped.cur)){ chipped.update(1/60); n++; } return n; },[a[0],a[1]||2000]));
  else if(k==='walkto') console.log('walkto',a.join(),'→',JSON.stringify(await p.evaluate(([x,z,r,max])=>{ const G=chipped,I=G.input; let n=0; while(n++<max){ const c=G.cur,me=c.me??c.loose; if(!me) break; const P=me.pos,dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz); if(d<r) break; const yaw=G.rig.yaw,fx=-Math.sin(yaw),fz=-Math.cos(yaw); const fwd=(dx*fx+dz*fz)/d, rt=(dx*-fz+dz*fx)/d; for(const [k,v] of [['up',fwd>.35],['dn',fwd<-.35],['rt',rt>.35],['lf',rt<-.35]]) v?I.on.add(k):I.on.delete(k); if(me.kind==='fox'&&!me.air&&me.speed<1.5&&n>20&&n%40===0) I.press('act'); G.update(1/60); I.release('act'); } ['up','dn','rt','lf'].forEach(k=>I.on.delete(k)); const me=G.cur.me??G.cur.loose; return {n,at:me&&[me.pos.x,me.pos.y,me.pos.z].map(v=>+v.toFixed(1)),stage:G.cur.stage,me:G.cur.me?.kind,mind:G.cur.me?.mind,will:G.cur.me?.will}; },[a[0],a[1],a[2]||2,a[3]||1500])));
  else if(k==='menu') await p.evaluate('chipped.playing=false;document.getElementById("menu").hidden=false;');
} catch(e){ errs.push('STEP '+JSON.stringify(s).slice(0,80)+' '+e.message.slice(0,900)); } }
const uniq=[...new Set(errs)].filter(e=>!/GPU stall|404/.test(e)); console.log(uniq.slice(0,12).join('\n')); await b.close();
