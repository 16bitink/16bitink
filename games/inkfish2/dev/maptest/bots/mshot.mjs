import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs';
const types={html:'text/html',js:'text/javascript',webp:'image/webp'};
const srv=http.createServer((q,r)=>{let u=q.url.split('?')[0]; const f=u.startsWith('/three/')?'node_modules'+u:'map'+(u==='/'?'/index.html':u); if(!fs.existsSync(f)){r.writeHead(404);return r.end()} let b=fs.readFileSync(f); if(f.endsWith('index.html'))b=b.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.188.0/','/three/'); r.writeHead(200,{'content-type':types[f.split('.').pop()]||'text/plain'});r.end(b)}).listen(0);
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu']});
const die=setTimeout(()=>{console.log('gave up after 45 s');process.exit(1)},45000);
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,900)));
await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.artTest,null,{timeout:15000});await p.waitForTimeout(1500);
const s=async(n)=>p.screenshot({path:`map-${n}.png`});await s('start');
await p.evaluate(()=>artTest.calm());for(const [n,x,y] of [['shelf',-8,-3],['nest',-19,-16],['hall',-7,-17],['spring',19,1.4],['trench',38,-14],['dark',16,-30],['left',-50,-9]]){await p.evaluate(([x,y])=>artTest.at(x,y),[x,y]);await p.waitForTimeout(500);await s(n)}
await p.evaluate(()=>artTest.offer());await p.waitForTimeout(300);await s('cards');
console.log(await p.evaluate(()=>({calls:artTest.renderer.info.render.calls,tris:artTest.renderer.info.render.triangles,fps:document.getElementById('fps').textContent})));clearTimeout(die);await b.close();srv.close();
