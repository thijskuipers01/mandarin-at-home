import fs from 'fs';import crypto from 'crypto';
const NAME='Mandarin',R=f=>fs.readFileSync(f,'utf8');
const font=(s,w)=>`@font-face{font-family:'Alegreya Sans';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/alegreya-sans/files/alegreya-sans-${s}-${w}-normal.woff2`).toString('base64')}) format('woff2');unicode-range:${s==='latin'?'U+0000-00FF,U+2000-206F':'U+0100-02BA,U+0300-036F,U+1E00-1EFF'}}`;
const css=[400,500,700,800].flatMap(w=>[font('latin',w),font('latin-ext',w)]).join('')+R('src/style.css');
const js=`{const DATA=${R('src/words.json')};\n${R('src/icons.js')}${R('src/app.js')}}`.replace(/<\/script/g,'<\\/script');
const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Mandarin at home</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${NAME}">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#2347a8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#101f52" media="(prefers-color-scheme: dark)">
<meta name="format-detection" content="telephone=no">
<meta name="robots" content="noindex">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-192.png">
<style>${css}</style>
</head>
<body>
<div id="app"><main></main><nav aria-label="Main"></nav></div>
<script>${js}</script>
</body>
</html>
`;
fs.mkdirSync('docs',{recursive:true});fs.writeFileSync('docs/index.html',html);fs.writeFileSync('docs/.nojekyll','');
fs.writeFileSync('docs/manifest.webmanifest',JSON.stringify({name:'Mandarin at home',short_name:NAME,start_url:'./',scope:'./',display:'standalone',background_color:'#2347a8',theme_color:'#2347a8',icons:[192,512].map(n=>({src:`icon-${n}.png`,sizes:`${n}x${n}`,type:'image/png'}))},null,1));
const ver=crypto.createHash('sha1').update(html).digest('hex').slice(0,10);
fs.writeFileSync('docs/sw.js',`const A='mandarin-${ver}',FILES=['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',(e)=>e.waitUntil(caches.open(A).then((c)=>Promise.all(FILES.map((f)=>fetch(new Request(f,{cache:'reload'})).then((r)=>{if(!r.ok)throw Error(f);return c.put(f,r);})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',(e)=>e.waitUntil(caches.keys().then((k)=>Promise.all(k.filter((x)=>x.startsWith('mandarin-')&&x!==A).map((x)=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',(e)=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;const q=e.request.mode==='navigate'?'./':e.request;e.respondWith(caches.open(A).then((c)=>c.match(q,{ignoreSearch:true})).then((r)=>r||fetch(e.request)));});
`);
console.log('built',ver,Math.round(html.length/1024)+' KB');
