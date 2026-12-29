const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),assert=require('assert');
const T={html:'text/html',js:'text/javascript',png:'image/png',webmanifest:'application/manifest+json'};
(async()=>{const s=http.createServer((q,r)=>{const f='docs'+(q.url==='/'?'/index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[f.split('.').pop()]||'text/plain'});r.end(fs.readFileSync(f))}).listen(8123);
const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 13'],colorScheme:process.env.DARK?'dark':'light'}),p=await c.newPage(),err=[];p.on('pageerror',e=>err.push(e.message));
const shot=n=>process.env.SHOTS&&p.screenshot({path:`${process.env.SHOTS}/${n}.png`});
await p.goto('http://localhost:8123/');assert.equal(await p.locator('[data-deck]').count(),23);await shot('home');
const over=()=>p.evaluate(()=>document.querySelector('main').scrollWidth-document.querySelector('main').clientWidth);assert.equal(await over(),0);
await p.click('[data-deck=restaurant]');await shot('front');await p.click('#show');await shot('back');await p.click('#again');
for(let i=0;i<10;i++){await p.click('#show');await p.click('#got')}await p.waitForSelector('#next');await shot('done');
await p.click('#undo');assert(await p.locator('#got').isVisible());await p.click('#got');
await p.click('nav [data-tab=home]');await p.click('[data-mode=s]');await p.click('[data-deck=traffic]');await p.click('#show');
await p.click('nav [data-tab=words]');await p.fill('#q','fridge');assert.match(await p.textContent('#list li'),/冰箱/);await p.fill('#q','bingxiang');assert.match(await p.textContent('#list li'),/冰箱/);await shot('words');
await p.click('nav [data-tab=help]');await shot('help');await p.fill('#paste','nonsense');await p.click('#restore');assert.match(await p.textContent('#bk'),/not a backup/);
/* mistakes from different topics and modes end up in one list */
const n=async()=>+(await p.textContent('#mistakes')).match(/\d+/)[0];
await p.click('nav [data-tab=home]');assert.equal(await n(),1);await p.click('[data-deck=baby]');await p.click('#show');await p.click('#again');
await p.click('nav [data-tab=home]');assert.equal(await n(),2);await shot('mhome');
await p.click('nav [data-tab=words]');await p.selectOption('#deck','miss');assert.equal(await p.locator('#list li').count(),2);await shot('mlist');
await p.click('nav [data-tab=home]');await p.click('#mistakes');await p.click('#show');await p.click('#again');for(let i=0;i<2;i++){await p.click('#show');await p.click('#got')}
assert.match(await p.textContent('#face'),/1 word is still/);await shot('mdone');await p.click('#undo');await p.click('#got');
await p.click('#mistakes');await p.click('#show');await p.click('#got');assert.match(await p.textContent('#face'),/list is empty/);
await p.click('nav [data-tab=home]');assert.equal(await p.locator('#mistakes').count(),0);
await p.click('nav [data-tab=stories]');assert.equal(await p.locator('[data-story]').count(),69);await shot('stories');await p.click('[data-story="20"]');await shot('story');
await p.click('[data-line="1"]');await p.click('[data-set=pin]');assert.equal(await p.locator('.line rt').count(),0);await p.click('[data-set=eng]');assert.equal(await p.locator('.len').count(),0);await shot('plainstory');await p.click('[data-set=pin]');await p.click('[data-set=eng]');
for(let i=0;i<69;i++){assert.equal(await over(),0);await p.click('#story > [data-story]')}await p.click('nav [data-tab=stories]');assert.equal(await p.locator('[data-story]').count(),69);
await p.waitForFunction(()=>navigator.serviceWorker.controller);await c.setOffline(true);s.close();await p.reload();assert.match(await p.textContent('.sub'),/^1\d of/);
assert.deepEqual(err,[]);console.log('all good');await b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
