import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs';
const types={html:'text/html',js:'text/javascript',webp:'image/webp'};
const srv=http.createServer((q,r)=>{let u=q.url.split('?')[0]; const f=u.startsWith('/three/')?'node_modules'+u:'map'+(u==='/'?'/index.html':u); if(!fs.existsSync(f)){r.writeHead(404);return r.end()} let b=fs.readFileSync(f); if(f.endsWith('index.html'))b=b.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.188.0/','/three/'); r.writeHead(200,{'content-type':types[f.split('.').pop()]||'text/plain'});r.end(b)}).listen(0);
export const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu']});
const die=setTimeout(()=>{console.log('gave up after 45 s');process.exit(1)},45000);
const [W,H]=(process.env.SIZE||'1280x720').split('x').map(Number);export const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,900)));
await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.artTest,null,{timeout:15000});await p.waitForTimeout(1500);
export const s=async(n)=>p.screenshot({path:`map-${n}.png`});export const end=async()=>{clearTimeout(die);await b.close();srv.close();};
