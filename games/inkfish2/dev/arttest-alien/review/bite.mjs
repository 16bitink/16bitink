// Close-ups of the mouth at set gapes, then a real bite frame by frame.
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs';
const types={html:'text/html',js:'text/javascript',webp:'image/webp'};
const srv=http.createServer((q,r)=>{let u=q.url.split('?')[0]; const f=u.startsWith('/three/')?'node_modules'+u:'alien'+(u==='/'?'/index.html':u); if(!fs.existsSync(f)){r.writeHead(404);return r.end()} let b=fs.readFileSync(f); if(f.endsWith('index.html'))b=b.toString().replaceAll('https://cdn.jsdelivr.net/npm/three@0.188.0/','/three/'); r.writeHead(200,{'content-type':types[f.split('.').pop()]||'text/plain'});r.end(b)}).listen(0);
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu']});
const p=await b.newPage({viewport:{width:900,height:560}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,700)));
await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.artTest);await p.waitForTimeout(600);
const look=(who,fov)=>p.evaluate(([w,fov])=>{const c=artTest.camera,f=c.__l||(c.__l=c.lookAt.bind(c));c.fov=fov;c.updateProjectionMatrix();c.lookAt=()=>{const y=w==='you'?artTest.you:artTest.hunters[0];f(y.root.position.x+y.dir*y.shown*.9,y.root.position.y,0)}},[who,fov]);
const force=(who,g)=>p.evaluate(([w,g])=>{const y=w==='you'?artTest.you:artTest.hunters[0];Object.defineProperty(y,'want',{get:()=>g,set(){},configurable:true})},[who,g]);
for(const [w,fov] of [['you',5.5],['hunter',11]]){await look(w,fov);for(const g of [0,.5,1]){await force(w,g);await p.waitForTimeout(450);await p.screenshot({path:`bite-${w}-${g*10}.png`})}}
await p.evaluate(()=>{for(const y of [artTest.you,artTest.hunters[0]]){delete y.want;y.want=0}});
await p.waitForTimeout(500);
for(const kind of ['eat','bitten']){const strip=await p.evaluate((kind)=>new Promise(done=>{const c=artTest.camera,g=artTest.renderer.domElement,y=artTest.you,[h,h2]=artTest.hunters;c.fov=kind==='eat'?11:17;c.updateProjectionMatrix();c.lookAt=()=>c.__l(y.root.position.x,y.root.position.y,0);
 h2.root.position.x=-26;h2.speed=0;
 if(kind==='eat'){h.root.position.x=26;h.speed=0;window.__c=artTest.chase(3000)}else{artTest.shoal.forEach(f=>{f.root.position.x=-24;f.speed=0});window.dispatchEvent(new Event('x'));h.speed=1.1;h.dir=y.root.position.x>0?1:-1;h.root.position.set(y.root.position.x-h.dir*7,y.root.position.y+.6,0)}
 const o=document.createElement('canvas');o.width=2000;o.height=1110;const x=o.getContext('2d'),ring=[];let after=-1,n=0;
 const snap=()=>{const t=document.createElement('canvas');t.width=500;t.height=370;const k=g.width/900;t.getContext('2d').drawImage(g,200*k,95*k,500*k,370*k,0,0,500,370);return t};
 const f=()=>{n++;if(n%2===0){ring.push(snap());if(after<0&&ring.length>5)ring.shift()}
  if(after<0&&(kind==='eat'?artTest.shoal.some(q=>q.caught!==null):h.shut>.6))after=0; if(after>=0&&++after>14){while(ring.length>12)ring.shift();ring.forEach((t,i)=>x.drawImage(t,i%4*500,Math.floor(i/4)*370));return done(o.toDataURL('image/png'))} if(n>400)return done('');requestAnimationFrame(f)};requestAnimationFrame(f)}),kind);
if(strip)fs.writeFileSync(`strip-${kind}.png`,Buffer.from(strip.split(',')[1],'base64'));else console.log('none seen:',kind);await p.evaluate(()=>window.__c);}
await p.evaluate(()=>artTest.shoal.forEach((f,i)=>{f.speed=1.2;f.root.position.x=artTest.you.root.position.x+(i-7)*2}));
await p.evaluate(()=>{const c=artTest.camera;c.fov=30;c.updateProjectionMatrix();delete c.lookAt});await p.waitForTimeout(300);
console.log('mouth log',await p.evaluate(()=>new Promise(r=>{const l=[];let i=0;artTest.chase(3500).then(n=>r({eaten:n,max:Math.max(...l),min:Math.min(...l),snaps:l.filter((v,i)=>i&&l[i-1]>.5&&v<=.5).length}));const f=()=>{l.push(artTest.you.gape.value);if(++i<205)requestAnimationFrame(f)};f()})));
await b.close();srv.close();
