/* Grammar: 28 short lessons (grammar/lessons.js), one a day, with reviews spaced further and further apart.
   State: P.gram = {i:{exerciseId:{b:step,d:day it is due}}, l:{lessonId:day learned}, r:{day:reviews answered}, chk:{lessonId:1|0}}.
   Uses the helpers of index.html (L, esc, shuffle, app, shell, S, P, save, SFX…), so everything here only runs after that script. */
const GR_FULL=36; // more reviews than this waiting: no new lesson that day
const GR_GAP=[1,4,10,30,90],GR_MAX=12,GR_FIRST=[0,1,3,5,6,7]; // days between reviews; reviews a day; exercises asked with a new lesson
const gDay=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)};
const gSt=()=>{const g=P.gram||(P.gram={});for(const k of ['i','l','r','chk'])g[k]=g[k]||{};return g};
const gLes=id=>GR.find(g=>g.id===id.slice(0,3));
const gEx=id=>gLes(id).i[+id.slice(4)];
const gT=a=>L(a[0],a[1],a[2]);
const gMd=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b class="fr" lang="fr">$1</b>');

/* ---------- what to do today ---------- */
function gDue(){const s=gSt(),t=gDay();return Object.keys(s.i).filter(id=>s.i[id].d<=t).sort((a,b)=>s.i[a].b-s.i[b].b||s.i[a].d-s.i[b].d)}
/* lessons missed in the check-up come first, lessons passed in it come last */
function gNext(){const s=gSt(),rank=g=>s.chk[g.id]===0?0:s.chk[g.id]===1?2:1;return GR.filter(g=>!s.l[g.id]).sort((a,b)=>rank(a)-rank(b))[0]||null}
function gPlan(){
 const s=gSt(),t=gDay(),due=gDue(),rev=due.slice(0,Math.max(0,GR_MAX-(s.r[t]||0)));
 const les=Object.values(s.l).includes(t)||due.length+(s.r[t]||0)>GR_FULL?null:gNext(); // too many reviews waiting: catch up first
 return {rev,les,ids:les?GR_FIRST.map(j=>les.id+'-'+j).filter(id=>!s.i[id]):[]};
}
window.GRAMMAR={due:()=>{const p=gPlan();return p.rev.length+p.ids.length},start:()=>gToday(),
 doneToday:()=>{const s=gSt(),t=gDay();return !window.GRAMMAR.due()&&(!!s.r[t]||Object.values(s.l).includes(t))}};

/* only the first answer of a session counts */
function gRecord(id,ok){
 const s=gSt(),t=gDay(),c=s.i[id];
 if(S.kind==='day'&&c&&c.d<=t)s.r[t]=(s.r[t]||0)+1;
 if(!ok)s.i[id]={b:0,d:t+1};
 else if(c&&c.n)s.i[id]={b:2,d:t+GR_GAP[2]}; // a sentence never seen before, right at once: the rule is known
 else if(!c||c.d<=t){const b=Math.min((c?c.b:0)+1,GR_GAP.length-1);s.i[id]={b,d:t+GR_GAP[b]}}
 const g=gLes(id);
 if(!s.l[g.id]&&GR_FIRST.every(j=>s.i[g.id+'-'+j])){s.l[g.id]=t; // learned: its other sentences come tomorrow
  g.i.forEach((_,j)=>{const k=g.id+'-'+j;if(!s.i[k])s.i[k]={b:0,d:t+1,n:1}})}
}
/* 1 star: learned, 2: half of it sticks, 3: all of it sticks */
function gStars(g){const s=gSt();if(!s.l[g.id])return 0;const n=g.i.filter((_,j)=>(s.i[g.id+'-'+j]||{b:0}).b>=2).length;return n===g.i.length?3:n*2>=g.i.length?2:1}

/* ---------- sentences and sound ---------- */
const gJoin=s=>s.replace(/\s*\([^)]*\)/g,'').replace(/(['’]) /g,'$1').replace(/\s+/g,' ').trim();
function gFull(q){ // the right sentence, with the answer between two marks
 if(q[0]==='c'||q[0]==='t'){const s=q[1].split('→').pop().trim(),a=q[2][0];return gJoin(s.replace('___','\u0001'+(/^___/.test(s)?a[0].toUpperCase()+a.slice(1):a)+'\u0002')).replace(/(['’])\u0002 /,'$1\u0002')}
 if(q[0]==='e')return q[1].replace(/\[[^|]+\|([^\]]+)\]/,'\u0001$1\u0002');
 return q[1]}
const gPlain=q=>gFull(q).replace(/[\u0001\u0002]/g,'');
const gShow=q=>esc(gFull(q)).replace('\u0001','<b class="fr">').replace('\u0002','</b>');
function gSay(key,text){
 try{speechSynthesis.cancel()}catch(e){}
 if(curA)curA.pause();const a=curA=new Audio('grammar/audio/'+key+'.mp3');let fb=false;const back=()=>{if(fb||curA!==a)return;fb=true;speakTTS(text)};
 a.addEventListener('ended',()=>{if(curA===a)duck(false)});a.onerror=back;duck(true);const p=a.play();p&&p.catch(e=>{if(e.name==='AbortError')return;duck(false);if(e.name!=='NotAllowedError')back()})}
const gBtn=key=>`<button class="say" type="button" data-gs="${key}">▶ ${L('Nghe','Listen','Écouter')}</button>`;
function gBindSay(el){el.querySelectorAll('[data-gs]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.gs,m=k.match(/^(g\d\d)-x(\d)$/);gSay(k,m?gLes(m[1]).ex[+m[2]][0]:gPlain(gEx(k)))}))}

/* ---------- the grammar page ---------- */
let GW=null; // part shown
const gOpen=()=>(location.hash.match(/^#gram-(g\d\d)$/)||[])[1];
function gGo(id){try{history.pushState(null,'','#gram'+(id?'-'+id:''))}catch(e){}TAB='gram';SFX.flip();render()}
function gramPage(){
 const o=gOpen();if(o&&GR.some(g=>g.id===o))return gLesson(gLes(o));
 const s=gSt(),p=gPlan(),left=window.GRAMMAR.due(),nx=gNext(),known=Object.keys(s.l).length,miss=gMiss().length;
 if(GW===null)GW=nx?nx.u:0;const wk=GR_U[GW],A=GR.filter(g=>g.u===GW);
 const tom=Object.values(s.i).filter(x=>x.d<=gDay()+1).length;
 const what=[p.rev.length?L(`${p.rev.length} câu ôn lại`,`${p.rev.length} review question${p.rev.length>1?'s':''}`,`${p.rev.length} question${p.rev.length>1?'s':''} à revoir`):'',p.les?L('bài mới: ','new: ','nouveau : ')+gT(p.les.t):''].filter(Boolean).join(' + ');
 app.innerHTML=`<div class="mapw"><div class="dock gday"><div><b>${left?L('Ngữ pháp hôm nay','Today’s grammar','La grammaire du jour'):L('Hôm nay xong rồi!','Done for today!','C’est fini pour aujourd’hui !')}</b>
   <small>${left?`${esc(what)} · ${L('khoảng','about','environ')} ${Math.max(3,Math.round(left*.6)+(p.les?2:0))} ${L('phút','min','min')}`:tom?L(`Ngày mai có ${Math.min(tom,GR_MAX)} câu ôn lại chờ bạn.`,`${Math.min(tom,GR_MAX)} review question${tom>1?'s':''} will be waiting tomorrow.`,`${Math.min(tom,GR_MAX)} question${tom>1?'s':''} à revoir demain.`):L('Muốn học thêm, hãy chọn một bài bên dưới.','For more, pick a lesson below.','Pour continuer, choisis une leçon ci-dessous.')}</small></div>
   ${left?`<button type="button" class="btn" id="gd">${L('Bắt đầu','Start','Commencer')}</button>`:''}</div>
  <div class="areas" role="group" aria-label="${L('Các phần','Parts','Parties')}">${GR_U.map((_,i)=>`<button type="button" data-w="${i}" aria-pressed="${i===GW}">${GR.filter(g=>g.u===i).every(g=>s.l[g.id])?'✓ ':''}${L('Phần','Part','Partie')} ${i+1}</button>`).join('')}</div>
  <div class="frame"><div class="sign"><b>${esc(gT(wk.t))}</b><small>${known}/${GR.length} ${L('bài đã học','lessons learned','leçons apprises')}</small></div>${gScene(A,nx)}</div>
  <div class="row gmore"><button type="button" class="ghost" id="gc">🔎 ${Object.keys(s.chk).length?L('Tìm lại điểm yếu','Check my weak points again','Refaire le bilan'):L('Tìm điểm yếu của tôi','Find my weak points','Trouver mes points faibles')} (${GR.length})</button>
   <button type="button" class="ghost" id="gm" ${miss?'':'disabled'}>🎯 ${L('Câu ngữ pháp đã sai','Grammar I missed','Mes erreurs de grammaire')} (${miss})</button></div></div>`;
 app.querySelector('#gd')?.addEventListener('click',gToday);
 app.querySelector('#gc').addEventListener('click',()=>gStart('chk',L('Tìm điểm yếu','Find my weak points','Mes points faibles'),GR.map(g=>({id:g.id+'-2'}))));
 app.querySelector('#gm').addEventListener('click',()=>gStart('free',L('Câu ngữ pháp đã sai','Grammar I missed','Mes erreurs de grammaire'),shuffle(gMiss()).slice(0,15).map(id=>({id}))));
 app.querySelectorAll('[data-w]').forEach(b=>b.addEventListener('click',()=>{GW=+b.dataset.w;trip++;SFX.flip();gramPage()}));
 const at=nx&&A.includes(nx)?A.indexOf(nx):A.every(g=>s.l[g.id])?A.length-1:-1,pts=gGeo.pts;
 if(at>=0)placeMonkey(...pts[at]);
 app.querySelectorAll('.gstop').forEach(b=>b.addEventListener('click',async()=>{const j=+b.dataset.j,id=++trip;
  if(at>=0&&j!==at&&!calm()){document.getElementById('mk').classList.add('walk');if(!await glide(pts[at],pts[j],650,id))return}
  gGo(A[j].id)}));
}
const gMiss=()=>{const s=gSt();return Object.keys(s.i).filter(id=>s.i[id].x)};
let gGeo=null;
function gScene(A,nx){
 const w=Math.min(900,document.documentElement.clientWidth-(innerWidth>640?32:16)),per=w<560?3:w<760?4:7,rows=Math.ceil(A.length/per),rh=w<560?134:140,mx=w<560?58:74,H=rows===1?360:112+rows*rh,pts=[];
 A.forEach((_,i)=>{const r=Math.floor(i/per),c=i%per,k=r%2?per-1-c:c;pts.push([mx+k*(w-2*mx)/(per-1),rows===1?H*.52+(i%2?-46:46):H-104-r*rh+(k%2?-14:8)])});
 const wk=GR_U[A[0].u],id='G'+A[0].u,sz={btree:96,bush:54,flower:30,bamboo:92,rock:44,falls:100,peak:100};
 LOOK[id]={it:wk.it.map(x=>[x,sz[x]])};gGeo={w,H,pts};const seg=pts.slice(1).map((_,i)=>segPath(pts,i)),s=gSt();
 return `<div class="scene2" id="gsc" style="height:${H}px;background:radial-gradient(circle at 20% 15%,rgba(255,255,255,.28),transparent 40%),linear-gradient(180deg,${wk.bg})"><div class="decor" aria-hidden="true">${scenery({id},gGeo)}</div>
  <svg class="way" width="${w}" height="${H}" aria-hidden="true"><path d="${seg.join(' ')}" fill="none" stroke="rgba(60,35,10,.22)" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="${seg.join(' ')}" fill="none" stroke="${wk.tr}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/></svg>
  ${A.map((g,j)=>{const n=gStars(g);return `<button type="button" class="stop gstop ${n?'done':g===nx?'cur':''}" data-j="${j}" style="left:${pts[j][0]}px;top:${pts[j][1]}px"><span class="disc">${GR.indexOf(g)+1}</span><span class="gl">${n?`<span class="gs" role="img" aria-label="${n}/3">${starHtml(n)}</span>`:''}${s.chk[g.id]===0&&!n?'<span class="gs" aria-hidden="true">🔎</span>':''}${esc(gT(g.t))}</span></button>`}).join('')}
  <div class="hero2 hide" id="mk"><div class="body" style="left:-39px"><svg viewBox="0 0 120 120" width="78" height="78"><use href="#monkey"/></svg></div></div></div>`;
}

/* ---------- a lesson ---------- */
const gBody=g=>`<div><span class="tag">${g.lv}</span>${g.m?`<span class="tag">${L('Hay gặp trong bài đọc TCF','Common in TCF reading','Fréquent en lecture TCF')}</span>`:''}</div>
 <p class="gw">${gMd(gT(g.w))}</p><ol class="grules">${g.r.map(r=>`<li>${gMd(gT(r))}</li>`).join('')}</ol>
 <div class="gexs">${g.ex.map((e,j)=>`<div class="ex"><span><b lang="fr">${esc(e[0])}</b><em>${esc(L(e[1],e[2]))}</em></span>${gBtn(g.id+'-x'+j)}</div>`).join('')}</div>
 <p class="gtrap"><b>⚠ ${L('Chú ý','Watch out','Attention')}</b> ${gMd(gT(g.x))}</p>`;
function gLesson(g){
 const k=GR.indexOf(g),n=gStars(g);
 app.innerHTML=`<div class="wrap tq"><div class="row" style="margin:0 0 12px"><button class="ghost" id="gb" type="button">← ${tabName('gram')}</button><span style="flex:1"></span>${n?`<span class="stars" role="img" aria-label="${n}/3">${starHtml(n)}</span>`:''}</div>
  <div class="card gles"><h2 class="ttl">${k+1}. ${esc(gT(g.t))}</h2>${gBody(g)}
  <div class="row" style="justify-content:space-between">${GR[k+1]?`<button class="ghost" id="gn" type="button">${L('Bài sau','Next lesson','Leçon suivante')} →</button>`:'<span></span>'}<button class="btn" id="gp" type="button">${L('Luyện bài này','Practise this','S’exercer')}</button></div></div></div>`;
 gBindSay(app);
 app.querySelector('#gb').addEventListener('click',()=>{GW=g.u;gGo()});
 app.querySelector('#gn')?.addEventListener('click',()=>gGo(GR[k+1].id));
 app.querySelector('#gp').addEventListener('click',()=>{const js=gSt().l[g.id]?shuffle(g.i.map((_,j)=>j)):GR_FIRST;gStart('les',gT(g.t),js.map(j=>({id:g.id+'-'+j})),g.id)});
}

/* ---------- a session ---------- */
/* S = {mode:'gram',kind:'day'|'les'|'chk'|'free',queue:[{id}|{les}],total,done,first:{id:ok},cur,ans} */
function gStart(kind,title,queue,les){
 if(!queue.length)return;trip++;
 S={mode:'gram',kind,title,queue,les:les||null,total:queue.filter(q=>q.id).length,done:0,first:{},cur:null,ans:null,combo:0};
 window.scrollTo?.(0,0);draw();
}
function gToday(){const p=gPlan();
 if(!p.rev.length&&!p.ids.length){const k=Object.keys(gSt().i); // today is done: a free mix of what was learned
  return k.length?gStart('free',L('Luyện thêm ngữ pháp','More grammar','Encore de la grammaire'),shuffle(k).slice(0,10).map(id=>({id}))):gGo()}
 gStart('day',L('Ngữ pháp hôm nay','Today’s grammar','La grammaire du jour'),[...shuffle(p.rev).map(id=>({id})),...(p.les&&p.ids.length?[{les:p.les.id}]:[]),...p.ids.map(id=>({id}))],p.les&&p.les.id)}
const gProgress=()=>S.total?S.done/S.total:0;
function gramDraw(){
 const it=S.queue[0];if(!it)return gEnd();
 if(it.les){const g=gLes(it.les);
  shell(`<div class="gles"><div class="meta"><span>${L('Bài mới hôm nay','New today','Nouveau aujourd’hui')}</span></div><h2 class="ttl">${esc(gT(g.t))}</h2>${gBody(g)}<div class="row" style="justify-content:flex-end"><button class="btn" id="gok" type="button">${L('Vào bài tập','Start the exercises','Passer aux exercices')}</button></div></div>`);
  gBindSay(app);app.querySelector('#gok').addEventListener('click',()=>{S.queue.shift();SFX.flip();window.scrollTo?.(0,0);draw()});return}
 if(!S.cur||S.cur.id!==it.id){const q=gEx(it.id);S.ans=null;S.cur={id:it.id};
  if(q[0]==='c')S.cur.ord=shuffle([0,1,2]);if(q[0]==='r')S.cur.ord=shuffle([0,1,2]);
  if(q[0]==='b'){const w=gTiles(q[1]);S.cur.ord=shuffle(w.map((_,i)=>i));if(S.cur.ord.every((o,i)=>o===i))S.cur.ord.reverse()}}
 gDrawQ();
}
/* tiles without the capital and the final stop, which would give the order away */
const gTiles=s=>{const w=s.replace(/[.!?]\s*$/,'').replace(/,/g,'').trim().split(/\s+/);w[0]=w[0][0].toLowerCase()+w[0].slice(1);return w};
const gChunks=s=>{const m=s.match(/^(.*?)\[([^|]+)\|([^\]]+)\](.*)$/),a=m[1].trim().split(/\s+/).filter(Boolean);return {w:[...a,m[2],...m[4].trim().split(/\s+/)],k:a.length,bad:m[2],good:m[3]}};
function gDrawQ(){
 const id=S.cur.id,q=gEx(id),t=q[0],mean=esc(L(q[q.length-2],q[q.length-1]));
 const ask={c:L('Chọn từ đúng:','Choose the right word:','Choisis le bon mot :'),t:L('Gõ từ còn thiếu:','Type the missing word:','Écris le mot qui manque :'),b:L('Xếp các từ thành câu đúng:','Put the words in order:','Remets les mots dans l’ordre :'),e:L('Có một từ sai. Bấm vào từ đó:','One word is wrong. Tap it:','Un mot est faux. Touche-le :'),r:L('Đọc rồi trả lời:','Read, then answer:','Lis, puis réponds :')}[t];
 const opts=A=>`<div class="opts gopts">${S.cur.ord.map((o,i)=>`<button type="button" class="opt" data-o="${o}"><kbd>${i+1}</kbd><span lang="fr">${esc(A[o])}</span></button>`).join('')}</div>`;
 let b='';
 if(t==='c'||t==='t'){const [x,y]=q[1].split('___');b=`<div class="cloze" lang="fr">${esc(x)}<span class="blank">?</span>${esc(y)}</div>`}
 if(t==='r')b=`<div class="doc" lang="fr"><div>${esc(q[1])}</div></div>`;
 if(t==='b')b=`<div class="qhint">${L('Nghĩa','Meaning','Sens')}: <i>${mean}</i></div><div class="bld" id="bld" aria-live="polite"></div><div class="tiles" id="tiles" lang="fr">${S.cur.ord.map(o=>`<button type="button" class="tile" data-k="${o}">${esc(gTiles(q[1])[o])}</button>`).join('')}</div><button class="btn" id="gchk" type="button" disabled>${L('Kiểm tra','Check','Vérifier')}</button>`;
 if(t==='e')b=`<div class="gerr" lang="fr">${gChunks(q[1]).w.map((w,i)=>/^[?!:;»]$/.test(w)?`<span>${esc(w)}</span>`:`<button type="button" data-e="${i}">${esc(w)}</button>`).join(' ')}</div>`;
 else if(t!=='b')b+=`<details class="gmean"><summary>${L('Xem nghĩa','Show the meaning','Voir la traduction')}</summary>${mean}</details>`;
 if(t==='r')b+=`<h3 class="tqq" lang="fr">${esc(q[2])}</h3>`+opts(q[3]);
 if(t==='c')b+=opts(q[2]);
 if(t==='t')b+=`<form class="typ" id="tf"><input id="ti" lang="fr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${L('Gõ câu trả lời…','Type your answer…','Tape ta réponse…')}" aria-label="${L('Câu trả lời','Answer','Réponse')}"><button class="btn" type="submit">${L('Kiểm tra','Check','Vérifier')}</button></form><div class="acc">${[...'éèêàâçîôûù'].map(c=>`<button type="button" data-c="${c}">${c}</button>`).join('')}<button type="button" id="idk">${L('Không biết','I don’t know','Je ne sais pas')}</button></div>`;
 const again=S.first[id]===false;
 shell(`<div class="meta"><span>${S.done+1} / ${S.total}${S.combo>1?` <span class="combo">Combo ×${S.combo}</span>`:''}</span><span>${again?L('Thử lại nhé','Try this one again','Essaie encore'):S.kind==='chk'?'':esc(gT(gLes(id).t))}</span></div><div class="prog"><i style="width:${gProgress()*100}%"></i></div><div class="qhint">${ask}</div>${b}<div id="fbx"></div>`);
 const $=s=>app.querySelector(s);
 app.querySelectorAll('[data-o]').forEach(x=>x.addEventListener('click',()=>gAnswer(+x.dataset.o)));
 app.querySelectorAll('[data-e]').forEach(x=>x.addEventListener('click',()=>gAnswer(+x.dataset.e)));
 if(t==='t'){const ti=$('#ti');if(S.ans===null)ti.focus({preventScroll:true});
  $('#tf').addEventListener('submit',e=>{e.preventDefault();if(ti.value.trim())gAnswer(ti.value)});$('#idk').addEventListener('click',()=>gAnswer(''));
  app.querySelectorAll('[data-c]').forEach(x=>x.addEventListener('click',()=>{ti.setRangeText(x.dataset.c,ti.selectionStart,ti.selectionEnd,'end');ti.focus()}))}
 if(t==='b'){const pick=[],w=gTiles(q[1]),sync=()=>{$('#bld').innerHTML=pick.map((o,j)=>`<button type="button" class="tile on" data-j="${j}">${esc(w[o])}</button>`).join('');
   app.querySelectorAll('#tiles .tile').forEach(x=>x.classList.toggle('used',pick.includes(+x.dataset.k)));$('#gchk').disabled=pick.length<w.length;
   app.querySelectorAll('#bld .tile').forEach(x=>x.addEventListener('click',()=>{if(S.ans!==null)return;pick.splice(+x.dataset.j,1);SFX.click();sync()}))};
  app.querySelectorAll('#tiles .tile').forEach(x=>x.addEventListener('click',()=>{const o=+x.dataset.k;if(S.ans!==null||pick.includes(o))return;pick.push(o);SFX.click();sync()}));
  $('#gchk').addEventListener('click',()=>gAnswer(pick.map(o=>w[o]).join(' ')))}
 if(S.ans!==null)gFeedback(true);
}
/* accents are forgiven, except a final é, which changes the tense (parle / parlé) */
const gKey=s=>s.toLowerCase().normalize('NFC').replace(/[’`]/g,"'").replace(/[.!?,;:]/g,'').replace(/\s+/g,' ').trim();
const gLoose=s=>gKey(s).replace(/é(?=(e?s?)(\s|$))/g,'\u0003').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function gAnswer(v){
 if(!S||S.mode!=='gram'||S.ans!==null)return;
 const id=S.cur.id,q=gEx(id),t=q[0];let ok,close=false;
 if(t==='c'||t==='r')ok=v===0;
 else if(t==='e')ok=v===gChunks(q[1]).k;
 else if(t==='b')ok=[q[1],...(q[2]||[])].some(a=>gKey(gTiles(a).join(' '))===gKey(v));
 else{ok=q[2].some(a=>gKey(a)===gKey(v));if(!ok&&v&&q[2].some(a=>gLoose(a)===gLoose(v)))ok=close=true}
 S.ans={v,ok,close};S.queue.shift();
 if(S.first[id]===undefined){S.first[id]=ok;
  if(S.kind==='chk')gSt().chk[id.slice(0,3)]=ok?1:0;
  else{gRecord(id,ok);const r=gSt().i[id];if(ok)delete r.x;else r.x=1}}
 if(ok||S.kind==='chk')S.done++;else S.queue.splice(Math.min(3,S.queue.length),0,{id});
 if(ok){S.combo++;SFX.ok(Math.min(S.combo,10));if(S.combo%5===0){P.bananas++;setTimeout(SFX.bonus,250)}}else{S.combo=0;SFX.bad()}
 save();header();gFeedback(false);
 if(t!=='r'&&S.kind!=='chk')setTimeout(()=>{if(S&&S.mode==='gram'&&S.cur?.id===id)gSay(id,gPlain(q))},ok?350:1700);
}
function gFeedback(restoring){
 const id=S.cur.id,q=gEx(id),t=q[0],a=S.ans,g=gLes(id),chk=S.kind==='chk';
 app.querySelectorAll('.opt').forEach(b=>{b.disabled=true;const o=+b.dataset.o;if(o===0)b.classList.add('right');else if(o===a.v)b.classList.add('wrong')});
 const ti=app.querySelector('#ti');if(ti){ti.value=a.v;ti.blur()}
 if(t==='e'){const k=gChunks(q[1]).k;app.querySelectorAll('[data-e]').forEach(b=>{const i=+b.dataset.e;if(i===k)b.classList.add('bad');else if(i===a.v)b.classList.add('miss')})}
 app.querySelectorAll('#card button,#card input').forEach(b=>b.disabled=true);
 const you=!a.ok&&a.v!==''&&(t==='t'||t==='b')?`<div class="tip">${L('Bạn viết','You wrote','Tu as écrit')}: <span lang="fr">${esc(a.v)}</span></div>`:'';
 const e=t==='e'?gChunks(q[1]):null;
 document.getElementById('fbx').innerHTML=`<div class="fb ${a.ok?'ok':'no'}" role="status"><h4>${a.ok?L('Chính xác!','Correct!','Correct !'):L('Chưa đúng','Not quite','Pas tout à fait')}</h4>
  ${e?`<div class="w" lang="fr"><s>${esc(e.bad)}</s> → ${esc(e.good)}</div>`:t==='r'?`<div class="w" lang="fr">${esc(q[3][0])}</div>`:''}
  <div class="ex"><span lang="fr" class="gsn">${gShow(q)}</span><em>${esc(L(q[q.length-2],q[q.length-1]))}</em></div>${you}
  ${a.close?`<div class="tip">${L('Chú ý dấu','Watch the accents','Attention aux accents')}: <b>${esc(q[2].find(x=>gLoose(x)===gLoose(a.v)))}</b></div>`:''}
  <div class="grule">${gMd(gT(g.r[q[q.length-3]]))}</div>
  ${!a.ok&&!chk?`<div class="tip">${L('Câu này sẽ quay lại trong bài hôm nay và cả ngày mai.','This one comes back later in this session, and again tomorrow.','Cette question revient dans cette séance, puis demain.')}</div>`:''}
  <div class="row">${gBtn(id)}${chk?'':`<button class="ghost" id="gl" type="button">${L('Xem lại bài','See the lesson','Voir la leçon')}</button>`}<button class="btn" id="cont" type="button">${L('Tiếp tục','Continue','Continuer')} ↵</button></div></div>`;
 const fb=document.getElementById('fbx');gBindSay(fb);
 fb.querySelector('#gl')?.addEventListener('click',()=>modal(`<div class="gles gmod"><h2 class="ttl">${esc(gT(g.t))}</h2>${gBody(g)}<div class="row" style="justify-content:flex-end"><button class="btn" data-x type="button">${L('Đóng','Close','Fermer')}</button></div></div>`,gBindSay));
 if(!restoring){const m=document.getElementById('tmk'),f=gProgress();
  if(sea())m.style.left=seaX(f);else if(innerWidth<=640)m.style.left=(16+f*70)+'%';else m.style.bottom=(8+f*300)+'px';
  m.classList.add(a.ok?'hop':'slip');app.querySelector('.tree .pct,.sea .pct').textContent=Math.round(f*100)+'%';app.querySelector('#card .prog i').style.width=f*100+'%'}
 const c=document.getElementById('cont');c.addEventListener('click',()=>{S.cur=null;S.ans=null;if(curA){curA.pause();duck(false)}draw();window.scrollTo?.(0,0)});
 c.focus({preventScroll:true});fb.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'});snap();
}
function gEnd(){
 const {kind,first,les}=S,ids=Object.keys(first),ok=ids.filter(id=>first[id]).length,bad=ids.filter(id=>!first[id]),chk=kind==='chk',left=window.GRAMMAR.due();
 const gain=kind==='day'?3:1;P.bananas+=gain;save();S=null;header();
 SFX.win();rain(28);if(!chk)monkeyBurst([1,2,4][rnd(3)]);
 const nx=gNext(),all=!nx&&Object.keys(gSt().l).length===GR.length;
 app.innerHTML=`<div class="wrap"><div class="card end"><svg class="mkbig" viewBox="0 0 120 120"><use href="#monkey"/></svg>
  <h2>${chk?L('Đã tìm ra điểm yếu!','Check-up done!','Bilan terminé !'):kind==='day'&&!left?L('Xong ngữ pháp hôm nay!','Today’s grammar is done!','Grammaire du jour terminée !'):L('Luyện xong!','Practice done!','Exercices terminés !')}</h2>
  <p>${L('Đúng ngay lần đầu','Right on the first try','Réussi du premier coup')}: <b>${ok}/${ids.length}</b> · +${gain} 🍌</p>
  ${chk?`<p>${bad.length?L('Các bài này sẽ được dạy trước trong phần học mỗi ngày:','Your daily practice will teach these first:','Ces leçons passeront en premier dans ta séance du jour :'):L('Không có điểm yếu nào rõ ràng. Tuyệt vời!','No clear weak point. Impressive!','Aucun point faible net. Bravo !')}</p>`:all?`<p>${L('Bạn đã học đủ 28 bài. Từ giờ mỗi ngày chỉ cần ôn lại.','You have learned all 28 lessons. From now on it is just reviews.','Tu as appris les 28 leçons. Maintenant, il suffit de réviser.')}</p>`:''}
  ${bad.length?`<ul class="list">${chk?bad.map(id=>`<li><button type="button" class="glink" data-g="${id.slice(0,3)}">${esc(gT(gLes(id).t))} →</button></li>`).join(''):bad.map(id=>{const q=gEx(id);return `<li><span lang="fr">${gShow(q)}</span>${q[0]==='r'?`<br><b lang="fr">${esc(q[3][0])}</b>`:''}<br><small>${gMd(gT(gLes(id).r[q[q.length-3]]))}</small></li>`}).join('')}</ul>`:chk?'':`<p>${L('Không sai câu nào!','No mistakes!','Aucune erreur !')}</p>`}
  <div class="row" style="justify-content:center">${kind!=='day'&&left?`<button class="ghost" id="gd" type="button">${L('Bài hôm nay','Today’s grammar','Séance du jour')}</button>`:''}<button class="btn" id="gx" type="button">${tabName(TAB)} →</button></div></div></div>`;
 app.querySelector('#gd')?.addEventListener('click',gToday);
 app.querySelectorAll('[data-g]').forEach(b=>b.addEventListener('click',()=>gGo(b.dataset.g)));
 app.querySelector('#gx').addEventListener('click',()=>{if(TAB==='gram'){GW=null;try{history.replaceState(null,'','#gram')}catch(e){}}render()});
 app.querySelector('#gx').focus({preventScroll:true});window.scrollTo?.(0,0);snap();
}
addEventListener('keydown',e=>{
 if(!S||S.mode!=='gram'||S.ans!==null||!S.cur||!M.classList.contains('hide')||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return;
 const o=S.cur.ord,t=gEx(S.cur.id)[0];if((t==='c'||t==='r')&&/^[1-3]$/.test(e.key)){e.preventDefault();gAnswer(o[+e.key-1])}
});
