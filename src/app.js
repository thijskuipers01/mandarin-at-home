const $=s=>document.querySelector(s),decks=DATA.decks,all=DATA.words,sents=DATA.sentences,stories=DATA.stories;
for(const d of decks)d.w=all.filter(w=>w.d===d.id);
const byId=Object.fromEntries(decks.map(d=>[d.id,d]));
const GROUPS=[['Out and about',['restaurant','shop','traffic','town','travel']],['Every day',['family','body','time','numbers','describe','verbs','feelings','weather','tech','small']]];
const HOME=['food','cook','kitchen','baby','clothes','decor','bath','talk'];
const NEW=10,MAXDUE=20,GAP=[0,1,3,7,14,30];
const SP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9q2 3 0 6M19 6q4 6 0 12"/></svg>';
/* pinyin */
const tone=s=>{const d=s.normalize('NFD');return d.includes('\u0304')?1:d.includes('\u0301')?2:d.includes('\u030c')?3:d.includes('\u0300')?4:0};
const base=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const py=p=>p.split(' ').map(s=>`<span class="t${tone(s)}">${s}</span>`).join(' ');
const rb=(h,p)=>{const q=p.split(' ');let i=0;return[...h].map(c=>{if(!/\p{Script=Han}/u.test(c))return c;const s=q[i++];return`<ruby>${c}<rt class="t${tone(s)}">${s}</rt></ruby>`}).join('')};
/* other words that share a character, to help with reading */
const COMMON=new Set('子的了一不是我你他吗呢吧个么有在来去上下大小好天点儿');
const kin=w=>{const out=[];for(const c of new Set(w.h)){if(COMMON.has(c)||!/\p{Script=Han}/u.test(c))continue;const x=all.find(o=>o!==w&&o.h.length>1&&o.h.length<4&&o.h.includes(c)&&!o.h.includes(w.h)&&!w.h.includes(o.h)&&!out.some(y=>y[1]===o));if(x)out.push([c,x])}return out.slice(0,2)};
/* saved on this phone only. P: {mode+word:[box, due day, saved at]} */
/* M: {word:[times missed, last missed]}, all topics and modes together */
let P={},M={},S={m:'r',slow:false,auto:true,d:'food',pin:true,eng:true};
try{P=JSON.parse(localStorage.getItem('mandarin-progress'))||{};M=JSON.parse(localStorage.getItem('mandarin-mistakes'))||{};Object.assign(S,JSON.parse(localStorage.getItem('mandarin-settings')))}catch(e){}
if(!byId[S.d])S.d='food';
let saveFail=false;
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){saveFail=true}};
const missed=()=>all.filter(w=>M[w.h]).sort((a,b)=>M[b.h][0]-M[a.h][0]||M[b.h][1]-M[a.h][1]);
const saveAll=()=>{put('mandarin-progress',P);put('mandarin-mistakes',M)};
const keep=()=>put('mandarin-settings',S);
try{navigator.storage?.persist?.()}catch(e){}
const day=()=>{const n=new Date;return Math.floor(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/864e5)};
const key=w=>S.m+w.h,box=w=>P[key(w)]?.[0]||0,due=w=>{const x=P[key(w)];return!!x&&x[1]<=day()};
/* voice: the phone's own Mandarin voice */
let vz=null;const syn=window.speechSynthesis;
const pick=()=>{const v=(syn?.getVoices()||[]).filter(v=>/^(zh|cmn)[-_](Hans[-_])?CN/i.test(v.lang)&&!/Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley/i.test(v.name));vz=v.find(x=>/premium|enhanced|natural/i.test(x.name))||v.find(x=>/Ting|婷|Lili|Google|Xiaoxiao/i.test(x.name))||v[0]||null};
pick();syn?.addEventListener?.('voiceschanged',pick);
let noteT;const note=t=>{const n=$('#note');if(n)n.textContent=t};
let cur=null;
function say(t){if(!syn)return note('This browser has no Mandarin voice. On iPhone, use Safari.');if(!vz)pick();if(syn.speaking||syn.pending)syn.cancel();
 const u=cur=new SpeechSynthesisUtterance(t);u.lang='zh-CN';if(vz)u.voice=vz;u.rate=S.slow?.55:.85;u.onstart=()=>note('');u.onerror=e=>{if(!/interrupted|canceled/.test(e.error))note('No sound? Turn silent mode off and turn the volume up.')};syn.speak(u)}
/* story voice: one sentence after the other, the current one marked */
let storyAt=-1,telling=0;
const mark=i=>document.querySelectorAll('.line').forEach((b,k)=>b.classList.toggle('on',k===i));
const tellText=t=>{const b=$('#tell span');if(b)b.textContent=t};
function hush(){telling++;if(syn&&(syn.speaking||syn.pending))syn.cancel();mark(-1);tellText('Read it to me')}
function tell(from,one){if(!syn)return note('This browser has no Mandarin voice. On iPhone, use Safari.');hush();if(!vz)pick();const run=telling,L=stories[storyAt].t.flat();if(!one)tellText('Stop');
 const next=i=>{if(run!==telling)return;if(i>=L.length||one&&i>from)return hush();const u=cur=new SpeechSynthesisUtterance(L[i][0]);u.lang='zh-CN';if(vz)u.voice=vz;u.rate=S.slow?.55:.8;
  u.onend=()=>setTimeout(next,one?0:350,i+1);u.onerror=e=>{if(run!==telling)return;hush();if(!/interrupted|canceled/.test(e.error))note('No sound? Turn silent mode off and turn the volume up.')};
  mark(i);if(!one)document.querySelectorAll('.line')[i]?.scrollIntoView({block:'nearest'});syn.speak(u)};next(from)}
/* practice */
let tab='home',Q=[],total=0,open=false,hist=null,title='',again=0,slip=new Set;
const shuf=a=>{for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function start(id,extra){let W;slip=new Set;if(id==='miss'){Q=shuf(missed().slice(0,MAXDUE));title='Mistakes';total=Q.length;open=false;hist=null;again=id;go('practice');return autoplay()}
 if(id){S.d=id;keep();W=byId[id].w;title=byId[id].en}else{W=all;title='Review'}
 const d=shuf(W.filter(due)).slice(0,MAXDUE);
 Q=[...d,...(id?W.filter(w=>!P[key(w)]).slice(0,NEW):[])];
 if(extra&&!Q.length)Q=shuf([...W]).slice(0,NEW);
 total=Q.length;open=false;hist=null;again=id;go('practice');autoplay()}
const autoplay=()=>{if(S.m==='l'&&Q[0]&&!open)say(Q[0].h)};
function reveal(){open=true;draw();if(S.auto)say(Q[0].h);$('#got').focus({preventScroll:true})}
function rate(ok){const w=Q.shift(),k=key(w),o=P[k];m=M[w.h];hist={k,o,w,m,s:slip.has(w)};
 const b=ok?Math.min((o?.[0]||0)+1,5):0;
 P[k]=ok&&o&&o[1]>day()?[o[0],o[1],Date.now()]:[b,day()+GAP[b],Date.now()];
 // a mistake leaves the list when it is right first time in a mistakes round
 if(!ok){M[w.h]=[(m?.[0]||0)+1,Date.now()];slip.add(w);Q.splice(3,0,w)}else if(again==='miss'&&!slip.has(w))delete M[w.h];
 open=false;saveAll();draw();autoplay()}
function undo(){const{k,o,w,m,s}=hist;if(o)P[k]=o;else delete P[k];if(m)M[w.h]=m;else delete M[w.h];if(!s)slip.delete(w);Q=[w,...Q.filter(x=>x!==w)];hist=null;open=true;saveAll();draw()}
/* screens */
const seg=()=>`<div class="seg" role="group" aria-label="Practice mode">${[['r','Read'],['s','Speak'],['l','Listen']].map(([m,t])=>`<button data-mode="${m}" aria-pressed="${S.m===m}">${t}</button>`).join('')}</div>`;
const tile=id=>{const d=byId[id],n=d.w.filter(w=>box(w)>0).length;return`<button data-deck="${id}" aria-label="${d.en}, ${n} of ${d.w.length} learned"><svg viewBox="0 0 120 70" aria-hidden="true">${ART[id]}</svg><b class="zh">${d.zh}</b><span>${d.en}</span><i style="width:${n/d.w.length*100}%"></i></button>`};
const ROOF='<svg class="roof" viewBox="0 0 400 46" aria-hidden="true"><path d="M0 46C10 40 30 38 52 22 64 12 72 8 84 8H316c12 0 20 4 32 14 22 16 42 18 52 24z" fill="var(--roof)"/><path d="M78 16H322M58 28H342M36 38H364" stroke="var(--wash)" stroke-width="2" fill="none"/><path d="M80 8q-6-8-14-6 4 8 10 10zM320 8q6-8 14-6-4 8-10 10z" fill="var(--roof)"/></svg>';
const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
let onMiss=false;
const SIDX=()=>stories[storyAt];
const tick=(k,t)=>`<label><input type="checkbox" data-set="${k}" ${S[k]?'checked':''}> ${t}</label>`;
const V={
stories(){const s=SIDX();if(!s)return`<h1>Stories for baby</h1><p class="mute">Short stories to read aloud, three for every topic.</p>${[...HOME,...GROUPS[0][1],...GROUPS[1][1]].map(id=>`<h2>${byId[id].en}</h2><ul class="st">${stories.map((x,i)=>x.d===id?`<li><button data-story="${i}"><b class="zh">${x.h}</b><span>${x.e}</span></button></li>`:'').join('')}</ul>`).join('')}`;
 let n=0;return`<div id="story"><div class="bar"><button data-story="-1">All stories</button><span class="mute">${byId[s.d].en}</span></div>
 <h1 class="zh" lang="zh-CN">${S.pin?rb(s.h,s.p):s.h}</h1>${S.eng?`<p class="ten">${s.e}</p>`:''}
 <button class="wide" id="tell">${SP}<span>Read it to me</span></button><div class="foot">${tick('pin','Pinyin')}${tick('eng','English')}${tick('slow','Slow voice')}</div><p id="note" role="status"></p>
 ${s.t.map(q=>`<div class="para">${q.map(l=>`<button class="line" data-line="${n++}"><span class="zh" lang="zh-CN">${S.pin?rb(l[0],l[1]):l[0]}</span>${S.eng?`<span class="len">${l[2]}</span>`:''}</button>`).join('')}</div>`).join('')}
 <p class="mute">Tap a sentence to hear it.</p><button class="wide plain" data-story="${(storyAt+1)%stories.length}">Next story</button></div>`},
home(){const known=all.filter(w=>['r','s','l'].some(m=>P[m+w.h]?.[0]>0)).length,n=all.filter(due).length,x=missed().length;
 return`<h1>Mandarin at home</h1><p class="sub">${known?`${known} of ${all.length} words learned so far`:`${all.length} words. Pick a room to start.`}</p>
 ${installed?'':`<p class="tip"><strong>Put this app on your phone:</strong> in Safari tap Share, then “Add to Home Screen”. Do this before you start, because the installed app keeps its own progress.</p>`}
 ${saveFail?'<p class="tip">Your progress can’t be saved in this window. Turn off private browsing.</p>':''}
 ${seg()}${n?`<button class="wide" id="review">Review ${n===1?'1 card':n+' cards'} due today</button>`:''}${x?`<button class="wide plain" id="mistakes">Practise my mistakes (${x})</button>`:''}
 ${ROOF}<div class="rooms">${HOME.map(tile).join('')}</div>${GROUPS.map(([t,ids])=>`<h2>${t}</h2><div class="tiles">${ids.map(tile).join('')}</div>`).join('')}`},
practice(){const w=Q[0],D=byId[S.d];let face,act;
 if(!w){const mis=again==='miss',x=missed().length,left=mis?0:again?byId[again].w.filter(x=>!P[key(x)]).length:0,more=!again&&all.some(due);
  face=`<div class="big m zh">${rb('很好','hěn hǎo')}</div><div class="en">${total?'Very good, round finished':'Nothing to practise right now'}</div><p class="mute">${mis?x?`${x===1?'1 word is':x+' words are'} still on your mistakes list.`:'Your mistakes list is empty.':left?`${left} new words left in ${title}.`:again?'You have seen every word here.':'Pick a topic for new words.'}</p>`;
  act=`${mis&&x?'<button class="wide" id="mistakes">Practise mistakes again</button>':!mis&&(again||more)?`<button class="wide" id="next">${left?'Next 10 words':more?'Keep reviewing':'Practise again'}</button>`:''}<button class="wide plain" data-tab="home">Choose a topic</button>`}
 else if(!open){const z=w.h.length>4?' l':w.h.length>2?' m':'';
  face=S.m==='r'?`<div class="big${z} zh" lang="zh-CN">${w.h}</div><p class="mute">Read it aloud. What does it mean?</p>`:S.m==='s'?`<div class="en ask">${w.e}</div><p class="mute">Say it in Mandarin, then check.</p>`:`<button class="say xl" data-say="${w.h}">${SP}Play the word</button><p class="mute">Say it back. What does it mean?</p>`;
  act='<button class="wide" id="show">Show answer</button>'}
 else{const z=w.h.length>4?' l':w.h.length>2?' m':'',s=sents[w.s],k=kin(w);
  face=`<div class="big${z} zh" lang="zh-CN">${rb(w.h,w.p)}</div><div class="en">${w.e}</div>${w.l?`<p class="mute">${w.l}</p>`:''}${k.length?`<p class="mute">${k.map(([c,x])=>`<span class="zh">${c}</span> is also in <span class="zh">${x.h}</span>, ${x.e.split(/[;,(]/)[0].trim()}`).join('<br>')}</p>`:''}<div class="row"><button class="say" data-say="${w.h}">${SP}Word</button>${s?`<button class="say" data-say="${s.h}">${SP}Sentence</button>`:''}</div>${s?`<div class="sen zh" lang="zh-CN">${rb(s.h,s.p)}<p lang="en">${s.e}</p></div>`:''}`;
  act='<button class="wide plain" id="again">Again</button><button class="wide" id="got">Got it</button>'}
 return`<div id="practice"><div class="bar"><strong>${title||D.en}</strong><span>${w?`${Q.length} left`:''}</span><button id="undo" ${hist?'':'disabled'}>Undo</button></div><div class="prog"><i style="width:${total?(total-Q.length)/total*100:0}%"></i></div>
 <div id="card"><div id="face">${face}</div><div class="act">${act}</div></div>
 <div class="foot"><label><input type="checkbox" data-set="slow" ${S.slow?'checked':''}> Slow voice</label><label><input type="checkbox" data-set="auto" ${S.auto?'checked':''}> Say the answer</label></div><p id="note" role="status"></p></div>`},
words(){return`<h1>All words</h1><input class="f" id="q" type="search" placeholder="Search English, pinyin or characters" aria-label="Search all words" autocomplete="off"><select class="f" id="deck" aria-label="Topic"><option value="miss" ${onMiss?'selected':''}>My mistakes (${missed().length})</option>${decks.map(d=>`<option value="${d.id}" ${!onMiss&&d.id===S.d?'selected':''}>${d.en} (${d.w.length})</option>`).join('')}</select><p id="note" class="mute" role="status"></p><ul id="list"></ul>`},
help(){return`<div class="help"><h1>The four tones</h1><p>The tone changes the meaning. Tap one to hear it. The colours are the same on every card.</p><div class="tones">${[['妈','mā','mum','High and flat','M20 24H140'],['麻','má','hemp','Rising, like “what?”','M20 62 140 20'],['马','mǎ','horse','Dips low, then up','M20 46Q70 100 140 28'],['骂','mà','to scold','Falling, like “no!”','M20 18 140 76']].map(([h,p,e,d,c],i)=>`<button data-say="${h}"><svg viewBox="0 0 160 92" aria-hidden="true"><path d="${c}" fill="none" stroke="var(--t${i+1})" stroke-width="9" stroke-linecap="round"/></svg><b><span class="zh">${h}</span> <span class="t${i+1}">${p}</span></b>${d}<br><span class="mute">${e}</span></button>`).join('')}</div><p id="note" role="status"></p>
 <p><strong>Grey syllables</strong> are short and light, like <em>zi</em> in <em>bēi zi</em>.</p><p><strong>Two third tones in a row:</strong> the first one rises, so <em>shuǐ guǒ</em> sounds like <em>shuí guǒ</em>. The cards keep the dictionary marks.</p><p><strong>不 and 一</strong> change with the next tone. The cards show them as you say them.</p>
 <h2>How practice works</h2><p>Each round has up to 10 new words, plus older ones that are due. “Got it” brings a card back after 1, 3, 7, 14 and then 30 days. “Again” brings it back in the same round and puts it on your mistakes list, which covers all topics. It leaves the list when you get it right first time in “Practise my mistakes”. Reading, speaking and listening are tracked separately.</p>
 <h2>Your progress</h2><p>It is saved only on this phone. Copy a backup if you change phones.</p><button class="wide plain" id="copy">Copy backup</button><textarea class="f" id="paste" placeholder="Paste a backup here" aria-label="Paste a backup"></textarea><button class="wide plain" id="restore">Restore backup</button><p id="bk" role="status"></p>
 <p class="mute">Pinyin based on CC-CEDICT (CC BY-SA 4.0).</p></div>`}};
function list(){const q=base($('#q').value.trim()),z=q.replace(/\s/g,'');$('#deck').hidden=!!q;
 let W=q?all.filter(w=>w.h.toLowerCase().includes(z)||base(w.e).includes(q)||base(w.p).replace(/ /g,'').includes(z)):onMiss?missed():byId[S.d].w;
 if(q)W=[...W].sort((a,b)=>rank(a,q,z)-rank(b,q,z));
 note(q?W.length?`${W.length} found${W.length>80?', showing the first 80':''}`:'No word matches. Try the English word, or pinyin without tone marks.':onMiss?W.length?'Every word you marked “Again”, most missed first. Get it right in “Practise my mistakes” to take it off.':'No mistakes yet. Words you mark “Again” appear here.':'');
 $('#list').innerHTML=W.slice(0,q?80:999).map(w=>`<li><button class="spk" data-say="${w.h}" aria-label="Hear ${w.e}">${SP}</button><div><b class="zh">${w.h}</b> ${py(w.p)}<br>${w.e}</div><small>${onMiss&&!q?`Missed ${M[w.h][0]}×`:box(w)>0?'Learned':P[key(w)]?'Learning':''}</small></li>`).join('')}
const rank=(w,q,z)=>{const e=base(w.e).replace(/^to /,'');return w.h===z||e===q||base(w.p).replace(/ /g,'')===z?0:e.split(/[;,(] ?/).some(x=>x.trim()===q)?1:(' '+e).includes(' '+q)?2:3};
const TABS=[['home','Home','M4 11 12 4l8 7v9H4z'],['practice','Practise','M7 7h13v13H7zM4 16V4h12'],['words','Words','M4 6h16M4 12h16M4 18h10'],['stories','Stories','M12 6q-3-2-8-2v14q5 0 8 2 3-2 8-2V4q-5 0-8 2zV20'],['help','Tones','M4 7h6M4 17q4-8 7 0M14 17l6-10']];
function draw(){const m=$('main');m.className=tab==='home'||tab==='practice'?'blue':'';m.innerHTML=V[tab]();$('nav').innerHTML=TABS.map(([id,t,p])=>`<button data-tab="${id}" ${tab===id?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>${t}</button>`).join('');if(tab==='words')list()}
function go(t){if(telling)hush();tab=t;draw();$('main').scrollTop=0}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.say)say(d.say);else if(d.line)tell(+d.line,true);else if(d.story){storyAt=+d.story;go('stories')}else if(b.id==='tell'){b.textContent.trim()==='Stop'?hush():tell(0)}else if(d.deck)start(d.deck,true);
 else if(d.tab){if(d.tab==='stories')storyAt=-1;if(d.tab==='practice'&&!Q.length)start(S.d,true);else go(d.tab)}
 else if(d.mode){S.m=d.mode;Q=[];total=0;keep();draw()}
 else switch(b.id){case'review':start(null);break;case'mistakes':start('miss');break;case'show':reveal();break;case'got':rate(true);break;case'again':rate(false);break;case'undo':undo();break;case'next':start(again,true);break;
 case'copy':{const t=btoa(unescape(encodeURIComponent(JSON.stringify({P,M}))));(navigator.clipboard?.writeText(t)??Promise.reject()).then(()=>$('#bk').textContent='Copied. Paste it in Notes or a message to yourself.',()=>{$('#paste').value=t;$('#paste').select();$('#bk').textContent='Copy the text in the box above.'});break}
 case'restore':try{const all2=JSON.parse(decodeURIComponent(escape(atob($('#paste').value.trim())))),o=all2.P||all2;let n=0;for(const k in o){const v=o[k];if(/^[rsl]./.test(k)&&Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&(!P[k]||v[2]>P[k][2])){P[k]=v.slice();n++}}for(const w of all){const v=all2.M?.[w.h];if(Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&(!M[w.h]||v[1]>M[w.h][1]))M[w.h]=v.slice()}saveAll();$('#bk').textContent=`Restored ${n} cards.`}catch(x){$('#bk').textContent='That is not a backup from this app. Paste the whole text.'}}});
document.addEventListener('input',e=>{if(e.target.id==='q')list()});
document.addEventListener('change',e=>{const k=e.target.dataset?.set;if(k){S[k]=e.target.checked;keep();if(k==='pin'||k==='eng'){hush();const y=$('main').scrollTop;draw();$('main').scrollTop=y}}else if(e.target.id==='deck'){onMiss=e.target.value==='miss';if(!onMiss){S.d=e.target.value;keep()}list()}});
document.addEventListener('keydown',e=>{if(tab!=='practice'||!Q.length||e.target.matches('input,button'))return;if(e.key===' '){e.preventDefault();open?rate(true):reveal()}else if(open&&e.key==='1')rate(false);else if(open&&e.key==='2')rate(true)});
let shown=day();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&day()!==shown){shown=day();if(tab==='home')draw()}});
draw();
if('serviceWorker'in navigator&&location.protocol==='https:'||location.hostname==='localhost')navigator.serviceWorker?.register('sw.js').catch(()=>{});
