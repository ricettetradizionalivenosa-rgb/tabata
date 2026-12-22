const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){alert('Memoria piena: usa meno foto.')}};
let list=load('tabata',[{name:'Tabata classico',prep:10,work:20,rest:10,cyc:8,sets:1,srest:60,cool:60,desc:''}]);
let pref=load('pref',{on:true,vol:.5,src:'app'}),cur,idx;
const F=[['prep','Preparazione','🚶',0],['work','Lavoro','🏋️',1],['rest','Riposo','🧍',0],['cyc','Cicli','🔁',1],['sets','Serie','📚',1],['srest','Riposo tra serie','⏸️',0],['cool','Defaticamento','🧘',0]];
const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
function steps(w){let a=[['Preparazione',w.prep,'#a15c00']];
 for(let s=1;s<=w.sets;s++){for(let c=1;c<=w.cyc;c++){const i=`Serie ${s}/${w.sets}, ciclo ${c}/${w.cyc}`;a.push(['Lavoro',w.work,'#b3261e',i,w.desc,w.wimg],['Riposo',w.rest,'#1b6e3c',i,'',w.rimg])}
 if(s<w.sets)a.push(['Riposo tra serie',w.srest,'#283593'])}
 a.push(['Defaticamento',w.cool,'#00667a']);return a.filter(x=>x[1]>0)}
const total=w=>steps(w).reduce((n,x)=>n+x[1],0);
function home(){cur=null;$('m').innerHTML='<h1>I miei allenamenti</h1>'+list.map((w,i)=>`<div class="it"><b>${esc(w.name)}</b><div>${fmt(total(w))}, ${w.cyc} cicli, ${w.sets} serie</div><div class="row"><button onclick="start(${i})">Avvia</button><button class="s" onclick="edit(${i})">Modifica</button><button class="s" onclick="dup(${i})">Duplica</button><button class="s" onclick="del(this,${i})">Elimina</button></div></div>`).join('')+(list.length?'':'<p>Nessun allenamento. Creane uno.</p>')+'<p><button onclick="edit(-1)">Nuovo allenamento</button></p>'+library()}
function dup(i){list.splice(i+1,0,{...list[i],name:list[i].name+' (copia)'});save('tabata',list);home()}
function del(b,i){if(b.textContent!='Conferma'){b.textContent='Conferma';return}list.splice(i,1);save('tabata',list);home()}
function edit(i){idx=i;cur={...(list[i]||{name:'Nuovo allenamento',prep:10,work:20,rest:10,cyc:8,sets:3,srest:60,cool:60,desc:''})};draw()}
function draw(){$('m').innerHTML=`<input type="text" value="${esc(cur.name)}" oninput="cur.name=this.value" aria-label="Nome">`+F.map(([k,l,ic,min])=>`<div class="f"><i>${ic}</i><div>${l}${k=='work'?`<input type="text" placeholder="Aggiungi descrizione" value="${esc(cur.desc)}" oninput="cur.desc=this.value">`:''}<div class="row"><button class="b" onclick="chg('${k}',-1,${min})">−</button><input type="number" inputmode="numeric" id="${k}" value="${cur[k]}" onchange="chg('${k}',0,${min})"><button class="b" onclick="chg('${k}',1,${min})">+</button></div><button class="s" onclick="zero('${k}',${min})">Azzera</button>${k=='work'||k=='rest'?photo(k[0]+'img'):''}</div></div>`).join('')+'<div class="row" style="margin-top:16px"><button class="s" onclick="home()">Annulla</button><button onclick="keep()">Salva</button></div>'}
const photo=k=>`<label>🖼️ Foto <input type="file" accept="image/*" onchange="pic('${k}',this.files[0])"></label>${cur[k]?`<br><img src="${cur[k]}" alt=""> <button class="s" onclick="delete cur.${k};draw()">Togli foto</button>`:''}`;
function zero(k,min){cur[k]=min;$(k).value=min}
function chg(k,d,min){cur[k]=Math.max(min,Math.min(3600,(parseInt($(k).value)||0)+d));$(k).value=cur[k]}
function pic(k,f){if(!f)return;const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),r=Math.min(1,400/Math.max(im.width,im.height));c.width=im.width*r;c.height=im.height*r;c.getContext('2d').drawImage(im,0,0,c.width,c.height);cur[k]=c.toDataURL('image/jpeg',.7);draw()};im.src=URL.createObjectURL(f)}
function keep(){if(idx<0)list.push(cur);else list[idx]=cur;save('tabata',list);home()}

// Brano dell'utente in IndexedDB
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('tabata',1);r.onupgradeneeded=()=>r.result.createObjectStore('m');r.onsuccess=()=>ok(r.result);r.onerror=no});
let song=null,songs=new Map();
const store=m=>db().then(d=>d.transaction('m',m).objectStore('m'));
function pickSong(){song=pref.src=='file'?songs.get(pref.key||'song')||null:null;buf=null}
store('readonly').then(st=>{st.openCursor().onsuccess=e=>{const c=e.target.result;if(c){songs.set(c.key,c.value);c.continue()}else{pickSong();if(!run&&!cur)home()}}}).catch(()=>{});
const fail=()=>alert('Brano non salvato: libera spazio e riprova.');
function upload(files){for(const f of files){songs.set(f.name,f);pref.src='file';pref.key=f.name;store('readwrite').then(st=>{st.transaction.onabort=fail;st.put(f,f.name)}).catch(fail)}save('pref',pref);pickSong();home()}
function choose(i){if(i<0)pref.src='app';else{pref.src='file';pref.key=[...songs.keys()][i]}save('pref',pref);pickSong();home()}
function delSong(b,i){if(b.textContent!='Conferma'){b.textContent='Conferma';return}const k=[...songs.keys()][i];songs.delete(k);store('readwrite').then(st=>st.delete(k));if(pref.src=='file'&&(pref.key||'song')==k){pref.src='app';save('pref',pref)}pickSong();home()}
function library(){const on=k=>pref.src=='file'&&(pref.key||'song')==k;
 return '<h3>Musica di sottofondo</h3><div class="it"><button class="s" onclick="choose(-1)">'+(pref.src=='app'?'✅':'⚪')+' Ritmo dell’app</button></div>'+[...songs].map(([k,f],i)=>`<div class="it row"><button class="s" onclick="choose(${i})">${on(k)?'✅':'⚪'} ${esc(f.name||'Brano')}</button><button class="s" onclick="delSong(this,${i})">Elimina</button></div>`).join('')+'<p><label>Aggiungi brani: <input type="file" accept="audio/*" multiple onchange="upload(this.files)"></label></p>'}

// Audio
let ac,mg,buf,node,next=0,beat=0,noise;
function initAudio(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();mg.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*.05,ac.sampleRate);noise.getChannelData(0).forEach((_,i,a)=>a[i]=Math.random()*2-1)}
 ac.resume();mg.gain.value=pref.vol}
function tone(f,t,d,v,out,type='sine',end){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d)}
const beep=(f,d=.15)=>tone(f,ac.currentTime,d,.8,ac.destination,'square');
const BASS=[55,55,65.4,49];
function groove(){if(!pref.on||node||(pref.src=='file'&&song))return;if(next<ac.currentTime)next=ac.currentTime+.05;
 while(next<ac.currentTime+.4){const s=beat%8,root=BASS[Math.floor(beat/8)%4];
  if(s%2==0)tone(150,next,.18,.9,mg,'sine',45);
  else{const n=ac.createBufferSource(),g=ac.createGain();n.buffer=noise;g.gain.value=.15;n.connect(g).connect(mg);n.start(next)}
  tone(root*(s%2?2:1),next,.18,.2,mg,'sawtooth');
  if([0,3,6].includes(s))tone(root*[4,6,8][s/3],next,.2,.12,mg,'triangle');
  next+=60/130/2;beat++}}
async function playSong(){if(!pref.on||pref.src!='file'||!song||node)return;try{if(!buf)buf=await ac.decodeAudioData(await song.arrayBuffer());if(node||!run||!pref.on)return;node=ac.createBufferSource();node.buffer=buf;node.loop=true;node.connect(mg);node.start()}catch(e){alert('Brano non leggibile: prova un MP3.')}}
function stopSong(){if(node){node.stop();node=null}}
function label(){$('mu').textContent=pref.on?'Spegni musica':'Accendi musica'}
function toggleMusic(){pref.on=!pref.on;save('pref',pref);label();if(pref.on)playSong();else stopSong()}
function setVol(v){pref.vol=+v;mg.gain.value=+v;save('pref',pref)}

// Timer
let run=null,lock;
const wake=async()=>{try{lock=await navigator.wakeLock.request('screen')}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(run&&!document.hidden){wake();if(!run.paused)ac.resume()}});
function start(i){initAudio();wake();run={s:steps(list[i]),i:0,paused:false};if(!run.s.length){run=null;return}
 $('run').style.display='flex';$('vo').value=pref.vol;label();$('pa').textContent='Pausa';playSong();go(0);run.tm=setInterval(tick,100)}
function go(i){run.i=i;const [n,d,col,info,desc,img]=run.s[i];run.left=d*1000;run.end=Date.now()+run.left;run.last=0;
 $('run').style.background=col;$('ph').textContent=n;$('ds').textContent=desc||'';$('info').textContent=info||'';$('pi').style.display=img?'':'none';if(img)$('pi').src=img;$('t').textContent=fmt(d);if(!run.paused)beep(n=='Lavoro'?1320:880,.4)}
function tick(){if(run.paused)return;groove();const ms=run.end-Date.now(),s=Math.ceil(ms/1000);
 if(ms<=0){if(run.i+1<run.s.length)go(run.i+1);else done();return}
 $('t').textContent=fmt(s);if(s<=3&&s!=run.last&&s<run.s[run.i][1]){run.last=s;beep(660)}}
function done(){clearInterval(run.tm);stopSong();beep(1760,1);$('ph').textContent='Allenamento completato';$('t').textContent='🏆';$('ds').textContent=$('info').textContent='';$('pi').style.display='none';run.paused=true;run.over=true}
function pause(){if(run.over)return;run.paused=!run.paused;$('pa').textContent=run.paused?'Riprendi':'Pausa';if(run.paused){run.left=run.end-Date.now();ac.suspend()}else{run.end=Date.now()+run.left;ac.resume()}}
function skip(d){if(!run.over)go(Math.max(0,Math.min(run.s.length-1,run.i+d)))}
function stop(){clearInterval(run.tm);stopSong();run=null;ac.resume();try{lock.release()}catch(e){}$('run').style.display='none';home()}
home();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
