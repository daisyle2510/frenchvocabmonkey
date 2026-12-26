/* Community: the monkey village with four houses for the TCF Canada exam (listening, reading, speaking, writing).
   Uses the helpers of index.html (L, esc, shuffle, app, header, render, P, save, SFX…), so everything here only runs after that script. */
let TV=null;            // open house: null = village square, 'L','R','S','W'
let tcfQuiet=false;     // true while the village needs silence: background music stays off
let tTick=null,tAud=null,tRec=null,tStream=null,tUrl=null,tTrip=0;
const LVS=['A1','A2','B1','B2','C1','C2'],PTS={A1:3,A2:9,B1:15,B2:21,C1:26,C2:33}; // 39 questions, 699 points
const EXMIN={L:35,R:60},NCLC7={L:458,R:453};
const bank=k=>k==='L'?TCF_L:TCF_R;
const L3=a=>L(a[0],a[1],a[2]);
const tp=()=>{const t=P.tcf||(P.tcf={});for(const f of ['ok','miss','best','run'])t[f]=t[f]||{};return t};
const houseName=k=>({L:L('Nghe','Listening','Écoute'),R:L('Đọc','Reading','Lecture'),S:L('Nói','Speaking','Oral'),W:L('Viết','Writing','Écrit')})[k];
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const setQuiet=q=>{if(tcfQuiet===q)return;tcfQuiet=q;if(q)music(false);else if(musicStarted)music(true)};
function hashTab(){const [t,v]=location.hash.slice(1).split('-');TV=t==='town'&&'LRSW'.includes(v||'?')?v:null;return TABS.includes(t)?t:'today'}

/* stop clocks, sound and the microphone; called every time a page is drawn */
function tcfStop(){
 clearInterval(tTick);tTick=null;tTrip++;
 if(tAud){tAud.pause();tAud=null}
 try{speechSynthesis.cancel()}catch(e){}
 if(tRec&&tRec.state!=='inactive'){tRec.onstop=null;try{tRec.stop()}catch(e){}}
 tRec=null;tStream?.getTracks().forEach(t=>t.stop());tStream=null;if(tUrl){URL.revokeObjectURL(tUrl);tUrl=null}
}

/* ---------- the village ---------- */
const HOUSES=[['L','#e2574c','#fff3df'],['R','#3d7fc4','#eaf4ff'],['S','#e59a1c','#fff7dc'],['W','#8a5cc2','#f5ecff']];
const HIC={L:'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.500" y="13" width="5" height="7" rx="2"/><rect x="16.500" y="13" width="5" height="7" rx="2"/>',
 R:'<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',
 S:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>',
 W:'<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M13 7l4 4"/>'};
const houseSvg=([k,roof,wall])=>`<svg viewBox="0 0 160 140" aria-hidden="true">
 <ellipse cx="80" cy="132" rx="70" ry="8" fill="rgba(0,0,0,.18)"/>
 <rect x="26" y="62" width="108" height="68" rx="6" fill="${wall}" stroke="#6b4220" stroke-width="4"/>
 <path d="M10 68L80 12l70 56z" fill="${roof}" stroke="#6b4220" stroke-width="4" stroke-linejoin="round"/>
 <path d="M34 60h92M50 47h60M66 34h28" stroke="rgba(0,0,0,.18)" stroke-width="4" stroke-linecap="round"/>
 <path d="M94 130V96a13 13 0 0 1 26 0v34z" fill="#8a5a32" stroke="#6b4220" stroke-width="3"/><circle cx="113" cy="113" r="2.500" fill="#ffd23f"/>
 <rect x="38" y="78" width="42" height="42" rx="8" fill="#fff" stroke="#6b4220" stroke-width="3"/>
 <g transform="translate(43 83) scale(1.330)" fill="none" stroke="${roof}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${HIC[k]}</g></svg>`;
function houseNote(k){
 const t=tp();
 if(k==='L'||k==='R'){const n=bank(k).filter(q=>t.ok[q.id]).length;return t.best[k]?L('Cao nhất ','Best ','Record ')+t.best[k]+'/699':n+'/39 ✓'}
 return L('3 bài','3 tasks','3 tâches')}
function townPage(){
 if(TV)return({L:skillPage,R:skillPage,S:speakPage,W:writePage})[TV](TV);
 app.innerHTML=`<div class="mapw"><div class="frame town" id="town">
  <div class="sign"><b>${L('Làng Khỉ','Monkey Community','Le village des singes')}</b><small>TCF Canada · ${L('mục tiêu B2','goal: B2','objectif B2')}</small></div>
  <svg class="roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M23 48L50 62L77 48M23 80L50 62L77 80" fill="none" stroke="#e8cf9a" stroke-width="34" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
  <svg class="tt" viewBox="0 0 303 420" style="left:50%;top:14%"><use href="#btree"/></svg>
  <svg class="tt s" viewBox="0 0 303 420" style="left:4%;top:46%"><use href="#btree"/></svg><svg class="tt s" viewBox="0 0 303 420" style="left:96%;top:46%"><use href="#btree"/></svg>
  ${HOUSES.map((h,i)=>`<button type="button" class="house" data-h="${h[0]}" style="left:${i%2?77:23}%;top:${i<2?32:72}%">${houseSvg(h)}<b>${houseName(h[0])}</b><small>${houseNote(h[0])}</small></button>`).join('')}
  <div class="hero2 hide" id="mk"><div class="body" style="left:-39px"><svg viewBox="0 0 120 120" width="78" height="78"><use href="#monkey"/></svg></div></div></div>
  <div class="dock"><div><b>${L('Bốn ngôi nhà, bốn phần thi TCF Canada','Four houses, the four parts of the TCF Canada','Quatre maisons, les quatre épreuves du TCF Canada')}</b><small>${L('Bấm vào một ngôi nhà để khỉ con đi tới đó.','Tap a house and the monkey goes in.','Touche une maison et le singe y va.')}</small></div></div></div>`;
 const box=app.querySelector('#town'),mid=()=>[box.clientWidth/2,box.clientHeight*.64];
 placeMonkey(...mid());let busy=false;
 app.querySelectorAll('.house').forEach(b=>b.addEventListener('click',async()=>{
  if(busy)return;busy=true;const id=++trip,k=b.dataset.h,to=[b.offsetLeft+b.offsetWidth*.17,b.offsetTop+b.offsetHeight*.3];
  if(!calm()){document.getElementById('mk').classList.add('walk');if(!await glide(mid(),to,750,id))return}
  openHouse(k)}));
}
function openHouse(k){TV=k;try{history.pushState(null,'','#town'+(k?'-'+k:''))}catch(e){}SFX.flip();render()}
const tHead=(title,back)=>`<div class="row" style="margin:0 0 14px"><button class="ghost" id="tback" type="button">← ${back}</button><h2 class="ttl" style="font-size:28px;flex:1">${title}</h2></div>`;
const townName=()=>tabName('town');

/* ---------- listening and reading: choose what to practise ---------- */
function skillPage(k){
 const t=tp(),A=bank(k),miss=A.filter(q=>t.miss[q.id]),run=t.run[k],b=t.best[k];
 app.innerHTML=`<div class="wrap">${tHead(k==='L'?L('Nghe hiểu','Listening','Compréhension orale'):L('Đọc hiểu','Reading','Compréhension écrite'),townName())}
  <div class="tsk">
  <section class="card"><h3 class="ttl">${L('Thi thử đầy đủ','Full practice test','Test complet')}</h3>
   <p>${L(`39 câu trong ${EXMIN[k]} phút, từ A1 tới C2, giống cấu trúc TCF Canada. ${k==='L'?'Mỗi đoạn chỉ nghe một lần. ':''}Đáp án hiện ở cuối.`,`39 questions in ${EXMIN[k]} minutes, from A1 to C2, set out like the TCF Canada. ${k==='L'?'You hear each recording once. ':''}Answers come at the end.`,`39 questions en ${EXMIN[k]} minutes, de A1 à C2, sur le modèle du TCF Canada. ${k==='L'?'Une seule écoute par question. ':''}Les réponses arrivent à la fin.`)}</p>
   ${b?`<p><b>${L('Điểm cao nhất','Best score','Meilleur score')}: ${b}/699</b></p>`:''}
   <div class="row">${run?`<button class="btn" id="cont" type="button">${L('Làm tiếp','Continue','Continuer')} (${mmss(run.left)})</button><button class="ghost" id="full" type="button">${L('Làm lại từ đầu','Start again','Recommencer')}</button>`:`<button class="btn" id="full" type="button">${L('Bắt đầu thi','Start the test','Commencer le test')}</button>`}</div></section>
  <section class="card"><h3 class="ttl">${L('Luyện theo trình độ','Practise one level','S’exercer par niveau')}</h3>
   <p>${k==='L'?L('Nghe lại bao nhiêu lần cũng được. Lời thoại và giải thích hiện sau mỗi câu.','Replay as often as you like. The script and an explanation appear after each answer.','Réécoute autant que tu veux. Le texte et une explication suivent chaque réponse.'):L('Không giới hạn thời gian. Giải thích hiện sau mỗi câu.','No clock. An explanation appears after each answer.','Sans chrono. Une explication suit chaque réponse.')}</p>
   <div class="lvs">${LVS.map(l=>{const q=A.filter(x=>x.lv===l),n=q.filter(x=>t.ok[x.id]).length;return `<button type="button" data-lv="${l}" class="${n===q.length?'full':''}"><b>${l}</b><small>${n}/${q.length}</small></button>`}).join('')}</div>
   <div class="row"><button class="ghost" id="miss" type="button" ${miss.length?'':'disabled'}>${L('Câu đã sai','Questions I missed','Questions ratées')} (${miss.length})</button></div></section></div>
  <p class="fine">${L('Các câu hỏi này do Claude viết riêng cho trò chơi, không phải đề thật. Muốn làm thêm:','These questions were written by Claude for this game. They are not real exam papers. For more:','Ces questions ont été écrites par Claude pour ce jeu. Ce ne sont pas de vrais sujets. Pour aller plus loin :')} <a href="https://freetcf.com/free-practice-tests" target="_blank" rel="noopener">FreeTCF</a> · <a href="https://www.france-education-international.fr/test/exemples-epreuves-tcf?langue=fr" target="_blank" rel="noopener">${L('bài mẫu chính thức','official samples','exemples officiels')}</a>${k==='L'?`<br>${L('Giọng đọc','Voices','Voix')}: Piper, SIWIS (CC BY 4.0), UPMC (CC BY-SA 4.0)`:''}</p></div>`;
 app.querySelector('#tback').addEventListener('click',()=>openHouse(null));
 const go=(ids,exam)=>tcfStart(k,ids,exam);
 app.querySelector('#full').addEventListener('click',()=>go(A.map(q=>q.id),true));
 app.querySelector('#cont')?.addEventListener('click',()=>{S={...run,mode:'tcf'};header();tcfDraw()});
 app.querySelectorAll('[data-lv]').forEach(b=>b.addEventListener('click',()=>go(shuffle(A.filter(q=>q.lv===b.dataset.lv).map(q=>q.id)),false)));
 app.querySelector('#miss').addEventListener('click',()=>go(shuffle(miss.map(q=>q.id)),false));
}
/* S = {mode:'tcf',k,exam,ids,ord,i,ans,left,heard,end}; ans[n] is the option index in the data (0 = right) */
function tcfStart(k,ids,exam){
 S={mode:'tcf',k,exam,ids,ord:ids.map(()=>shuffle([0,1,2,3])),i:0,ans:ids.map(()=>null),heard:{},left:exam?EXMIN[k]*60:0,end:false};
 keepRun();header();window.scrollTo?.(0,0);tcfDraw();
}
function keepRun(){if(S?.mode!=='tcf'||!S.exam)return;const t=tp();if(S.end)delete t.run[S.k];else t.run[S.k]=JSON.parse(JSON.stringify(S));save()}
const qOf=n=>bank(S.k).find(q=>q.id===S.ids[n]);

function tPlay(q,btn){
 if(tAud){tAud.pause();tAud=null}
 const my=++tTrip,st=app.querySelector('#lst'),alive=()=>my===tTrip&&S&&st?.isConnected;
 const done=()=>{if(!alive())return;btn.classList.remove('on');if(S.exam){btn.disabled=true;st.textContent=L('Đã nghe xong. Chọn câu trả lời.','That was the recording. Choose your answer.','L’écoute est terminée. Choisis ta réponse.')}else st.textContent=L('Bấm để nghe lại','Tap to hear it again','Touche pour réécouter')};
 const a=tAud=new Audio('tcf/audio/'+q.id+'.mp3');btn.classList.add('on');
 st.textContent=L('Đang phát…','Playing…','Écoute en cours…');
 a.onended=done;a.ontimeupdate=()=>{const b=app.querySelector('#lbar');if(alive()&&b&&a.duration)b.style.width=a.currentTime/a.duration*100+'%'};
 a.onplaying=()=>{if(S){S.heard[q.id]=1;if(S.exam){btn.disabled=true;keepRun()}}};
 const fail=()=>{if(!alive())return;btn.classList.remove('on');btn.disabled=false;st.textContent=L('Chưa phát được. Bấm nút để thử lại.','The recording did not start. Tap the button to try again.','L’écoute n’a pas démarré. Touche le bouton pour réessayer.')};
 a.onerror=fail;const p=a.play();p&&p.catch(fail);
}
const scriptHtml=q=>`<div class="scr">${q.s.map(([v,t])=>`<p><b aria-hidden="true">${'FG'.includes(v)?'♀':'♂'}</b> ${esc(t)}</p>`).join('')}</div>`;
const whyHtml=q=>`<p class="why">${esc(L3(q.x))}</p>`;
const docHtml=q=>`<div class="doc ${q.t}"><span class="tag">${L3(TK[q.t])}</span><div>${esc(q.d)}</div></div>`;

function tcfDraw(){
 tcfStop();setQuiet(true);
 if(S.end)return tcfResult();
 const q=qOf(S.i),n=S.ids.length,a=S.ans[S.i],shown=!S.exam&&a!==null,last=S.i===n-1;
 app.innerHTML=`<div class="wrap tq"><div class="row" style="margin:0 0 12px"><button class="ghost" id="tback" type="button">← ${S.exam?L('Tạm dừng','Pause','Pause'):houseName(S.k)}</button><b style="flex:1">${L('Câu','Question','Question')} ${S.i+1}/${n}</b>${S.exam?`<span class="clock" id="clk" role="timer">${mmss(S.left)}</span>`:`<span class="tag">${q.lv}</span>`}</div>
 <div class="prog"><i style="width:${(S.i+(a!==null?1:0))/n*100}%"></i></div>
 <div class="card">${S.k==='L'?`<div class="lsn"><button type="button" id="ply" aria-label="${L('Nghe đoạn ghi âm','Play the recording','Lancer l’écoute')}"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${HIC.L}</svg></button><div class="lbr"><i id="lbar"></i></div><small id="lst" role="status"></small></div>`:docHtml(q)}
  <h3 class="tqq">${esc(q.q)}</h3>
  <div class="topts">${S.ord[S.i].map((o,j)=>`<button type="button" class="opt ${shown?(o===0?'right':o===a?'wrong':''):o===a?'pick':''}" data-o="${o}" ${shown?'disabled':''}><kbd>${'ABCD'[j]}</kbd><span>${esc(q.o[o])}</span></button>`).join('')}</div>
  ${shown?`<div class="fb ${a===0?'ok':'no'}" role="status"><h4>${a===0?L('Đúng rồi!','Correct!','Bravo !'):L('Chưa đúng','Not quite','Pas tout à fait')}</h4>${whyHtml(q)}${S.k==='L'?scriptHtml(q):''}</div>`:''}
  <div class="row">${S.exam&&S.k==='R'&&S.i?`<button class="ghost" id="prv" type="button">← ${L('Câu trước','Previous','Précédente')}</button>`:''}<span style="flex:1"></span>${S.exam||shown?`<button class="btn" id="nxt" type="button">${last?L('Kết thúc','Finish','Terminer'):S.exam&&a===null?L('Bỏ qua','Skip','Passer'):L('Câu tiếp','Next','Suivante')}</button>`:''}</div>
  ${S.exam&&S.k==='R'?`<div class="grid39">${S.ids.map((_,j)=>`<button type="button" data-j="${j}" class="${S.ans[j]!==null?'dn':''}" ${j===S.i?'aria-current="true"':''} aria-label="${L('Câu','Question','Question')} ${j+1}">${j+1}</button>`).join('')}</div>`:''}
 </div></div>`;
 const $=s=>app.querySelector(s);
 $('#tback').addEventListener('click',()=>{keepRun();render()});
 $('#nxt')?.addEventListener('click',tcfNext);
 $('#prv')?.addEventListener('click',()=>{S.i--;keepRun();tcfDraw()});
 app.querySelectorAll('[data-j]').forEach(b=>b.addEventListener('click',()=>{S.i=+b.dataset.j;keepRun();tcfDraw()}));
 app.querySelectorAll('.topts .opt').forEach(b=>b.addEventListener('click',()=>tcfPick(+b.dataset.o)));
 if(S.k==='L'){const p=$('#ply');p.addEventListener('click',()=>{if(!p.classList.contains('on'))tPlay(q,p)});
  if(S.exam&&S.heard[q.id]){p.disabled=true;$('#lst').textContent=L('Đoạn này đã phát một lần.','You have already heard this one.','Tu as déjà écouté cet extrait.')}
  else if(!shown)tPlay(q,p);else $('#lst').textContent=L('Bấm để nghe lại','Tap to hear it again','Touche pour réécouter')}
 if(S.exam)runClock(()=>S.left,v=>{S.left=v},$('#clk'),()=>{say(L('Hết giờ!','Time is up!','Le temps est écoulé !'));tcfEnd()});
 if(shown)$('#nxt').focus({preventScroll:true});
}
/* counts real time, so a tab in the background does not slow the clock down */
function runClock(get,set,el,end){let t=performance.now();clearInterval(tTick);
 tTick=setInterval(()=>{const n=performance.now();set(get()-(n-t)/1000);t=n;const v=get();if(el?.isConnected){el.textContent=mmss(v);el.classList.toggle('low',v<=60)}if(v<=0){clearInterval(tTick);tTick=null;end()}},250)}
function tcfPick(o){
 if(!S||S.end||(!S.exam&&S.ans[S.i]!==null))return;
 S.ans[S.i]=o;
 if(S.exam){SFX.click();keepRun();
  app.querySelectorAll('.topts .opt').forEach(b=>b.classList.toggle('pick',+b.dataset.o===o));
  app.querySelector(`[data-j="${S.i}"]`)?.classList.add('dn');
  if(S.i<S.ids.length-1)app.querySelector('#nxt').textContent=L('Câu tiếp','Next','Suivante');return}
 const y=scrollY;mark(S.ids[S.i],o===0);if(o===0){P.bananas++;SFX.ok(1)}else SFX.bad();save();header();tcfDraw();window.scrollTo?.(0,y);
}
function mark(id,ok){const t=tp();if(ok){t.ok[id]=1;delete t.miss[id]}else t.miss[id]=1}
function tcfNext(){
 if(S.i<S.ids.length-1){S.i++;keepRun();window.scrollTo?.(0,0);tcfDraw();return}
 const left=S.ans.filter(a=>a===null).length;
 if(S.exam&&left)return modal(`<h3 class="ttl" style="font-size:26px">${L('Nộp bài?','Finish the test?','Terminer le test ?')}</h3><p>${L(`Còn ${left} câu chưa trả lời. Trả lời sai không bị trừ điểm.`,`${left} ${left>1?'questions have':'question has'} no answer yet. Wrong answers do not cost points.`,`${left} question${left>1?'s':''} sans réponse. Une erreur n’enlève pas de points.`)}</p><div class="row"><button class="ghost" data-x>${L('Quay lại','Go back','Revenir')}</button><button class="btn" id="yes">${L('Nộp bài','Finish','Terminer')}</button></div>`,b=>b.querySelector('#yes').addEventListener('click',()=>{closeModal();tcfEnd()}));
 tcfEnd();
}
const scoreOf=()=>S.ids.reduce((s,_,n)=>s+(S.ans[n]===0?PTS[qOf(n).lv]:0),0);
function tcfEnd(){
 if(!S||S.end)return;closeModal();S.end=true;
 if(S.exam){const t=tp(),sc=scoreOf();S.ids.forEach((id,n)=>mark(id,S.ans[n]===0));S.newBest=sc>(t.best[S.k]||0);t.best[S.k]=Math.max(t.best[S.k]||0,sc);S.gain=Math.floor(S.ans.filter(a=>a===0).length/2);P.bananas+=S.gain;keepRun()}
 save();SFX.win();window.scrollTo?.(0,0);header();tcfDraw();
}
function tcfResult(){
 const n=S.ids.length,ok=S.ans.filter(a=>a===0).length,sc=scoreOf(),k=S.k,cef=sc>=600?'C2':sc>=500?'C1':sc>=400?'B2':sc>=300?'B1':sc>=200?'A2':sc>=100?'A1':'—';
 const goal=sc>=NCLC7[k]?L('Đạt mức NCLC 7 cho phần này.','That reaches NCLC 7 for this part.','C’est le niveau NCLC 7 pour cette épreuve.'):sc>=400?L(`Đã vào vùng B2! Còn ${NCLC7[k]-sc} điểm nữa là tới NCLC 7.`,`You are in the B2 range! ${NCLC7[k]-sc} more points to NCLC 7.`,`Tu es dans la zone B2 ! Encore ${NCLC7[k]-sc} points pour le NCLC 7.`):L(`Còn ${400-sc} điểm nữa là tới B2 (400).`,`${400-sc} more points to B2, which starts at 400.`,`Encore ${400-sc} points pour le B2, à partir de 400.`);
 app.innerHTML=`<div class="wrap"><div class="card end"><svg class="mkbig" viewBox="0 0 120 120"><use href="#monkey"/></svg>
  <h2 class="ttl">${S.exam?sc+' / 699':ok+' / '+n}</h2>
  ${S.exam?`<p><b>${L('Khoảng','About','Environ')} ${cef}</b> · ${ok}/${n} ${L('câu đúng','correct','bonnes réponses')}${S.newBest&&sc?' · '+L('Kỷ lục mới!','New best!','Nouveau record !'):''} · +${S.gain} 🍌</p><p>${goal}</p>
  <div class="lvb">${LVS.map(l=>{const ix=S.ids.map((_,j)=>j).filter(j=>qOf(j).lv===l),g=ix.filter(j=>S.ans[j]===0).length;return `<span>${l}</span><div class="prog"><i style="width:${g/ix.length*100}%"></i></div><span>${g}/${ix.length}</span>`}).join('')}</div>
  <p class="fine">${L('Đây là ước tính. Điểm TCF thật được tính theo thang riêng.','This is an estimate. The real TCF uses its own scoring scale.','C’est une estimation. Le vrai TCF a son propre barème.')}</p>`:''}
  <div class="row" style="justify-content:center">${ok<n?`<button class="btn" id="redo" type="button">${L('Làm lại câu sai','Retry the ones I missed','Refaire les ratées')} (${n-ok})</button>`:''}<button class="ghost" id="tback" type="button">${L('Xong','Done','Fini')}</button></div></div>
  <h3 class="ttl pg" style="font-size:24px;margin-top:22px">${L('Xem lại','Review','Correction')}</h3>
  <div class="rvw">${S.ids.map((id,j)=>{const q=qOf(j),a=S.ans[j];return `<details class="card" ${''}><summary><span class="st ${a===0?'ok':'weak'}">${a===0?'✓':'✗'}</span><b>${j+1}. ${esc(q.q)}</b><span class="tag">${q.lv}</span></summary>
   ${k==='L'?`<button type="button" class="say" data-re="${id}">▶ ${L('Nghe lại','Listen again','Réécouter')}</button>${scriptHtml(q)}`:docHtml(q)}
   <p>${L('Đáp án','Answer','Réponse')}: <b>${esc(q.o[0])}</b>${a===0?'':`<br>${L('Bạn chọn','You chose','Ton choix')}: ${a===null?L('chưa trả lời','no answer','pas de réponse'):esc(q.o[a])}`}</p>${whyHtml(q)}</details>`}).join('')}</div></div>`;
 app.querySelector('#tback').addEventListener('click',()=>render());
 app.querySelector('#redo')?.addEventListener('click',()=>tcfStart(k,S.ids.filter((_,j)=>S.ans[j]!==0),false));
 app.querySelectorAll('[data-re]').forEach(b=>b.addEventListener('click',()=>{tAud?.pause();tAud=new Audio('tcf/audio/'+b.dataset.re+'.mp3');tAud.play().catch(()=>{})}));
}
function tcfKey(e){ // A-D or 1-4 to answer, Enter for next
 if(!S||S.mode!=='tcf'||S.end||!M.classList.contains('hide')||e.ctrlKey||e.metaKey||e.altKey)return;
 const i='1234'.includes(e.key)?+e.key-1:'abcd'.indexOf(e.key.toLowerCase());
 if(e.key.length===1&&i>=0&&i<4){e.preventDefault();tcfPick(S.ord[S.i][i])}
 else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'&&S.ans[S.i]!==null){e.preventDefault();tcfNext()}
}
addEventListener('keydown',tcfKey);

/* ---------- speaking ---------- */
let SP={t:0,p:0};
const taskTabs=(A,cur)=>`<div class="areas" role="group">${A.map((t,i)=>`<button type="button" data-t="${i}" aria-pressed="${i===cur}">${L('Bài','Task','Tâche')} ${t.n} · ${L3(t.t)}</button>`).join('')}</div>`;
const subTabs=(A,cur)=>`<div class="areas sm" role="group">${A.map((_,i)=>`<button type="button" data-p="${i}" aria-pressed="${i===cur}">${L('Đề','Topic','Sujet')} ${i+1}</button>`).join('')}</div>`;
const checks=A=>`<h4 class="ttl hq">${L('Tự kiểm tra','Check yourself','Auto-évaluation')}</h4><div class="cks">${A.map(c=>`<label><input type="checkbox"> <span>${esc(L3(c))}</span></label>`).join('')}</div>`;
function speakPage(){
 const t=TCF_S[SP.t],dur=s=>mmss(s);
 app.innerHTML=`<div class="wrap">${tHead(L('Nói','Speaking','Expression orale'),townName())}${taskTabs(TCF_S,SP.t)}
 <div class="card"><p class="qhint">${esc(L3(t.how))}</p>${subTabs(t.p,SP.p)}
  <div class="doc"><div>${esc(t.p[SP.p])}</div></div>
  <div class="row"><button class="say" id="hear" type="button">▶ ${L('Nghe đề bài','Hear the topic','Écouter le sujet')}</button></div>
  <div class="stage"><span class="clock big" id="clk" role="timer">${dur(t.prep||t.talk)}</span><b id="ph" role="status">${t.prep?L('2 phút chuẩn bị, rồi nói','2 minutes to prepare, then speak','2 minutes pour préparer, puis parle'):L('Bấm và nói ngay','Press and start speaking','Appuie et parle')}</b>
   <div class="row" style="justify-content:center"><button class="btn" id="go" type="button">${t.prep?L('Bắt đầu chuẩn bị','Start preparing','Commencer la préparation'):L('Bắt đầu nói','Start speaking','Commencer à parler')}</button></div><div id="play"></div>
   <small>${L('Bản ghi âm chỉ ở trên máy bạn và mất khi bạn rời trang này.','Your recording stays on this device and is gone when you leave this page.','L’enregistrement reste sur ton appareil et disparaît quand tu quittes la page.')}</small></div>
  <details><summary class="ttl hq">${L('Câu mẫu hữu ích','Useful phrases','Phrases utiles')}</summary><ul>${t.ph.map(x=>`<li lang="fr">${esc(x)}</li>`).join('')}</ul></details>
  ${checks(t.ck)}</div></div>`;
 const $=s=>app.querySelector(s);let st='idle',left=0;
 $('#tback').addEventListener('click',()=>openHouse(null));
 app.querySelectorAll('[data-t]').forEach(b=>b.addEventListener('click',()=>{SP={t:+b.dataset.t,p:0};render()}));
 app.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{SP.p=+b.dataset.p;render()}));
 $('#hear').addEventListener('click',()=>speakTTS(t.p[SP.p],.95));
 const go=$('#go'),clk=$('#clk'),ph=$('#ph');
 const clock=(s,end)=>{left=s;clk.textContent=mmss(s);runClock(()=>left,v=>{left=v},clk,end)};
 const stop=()=>{if(st!=='talk')return;st='idle';clearInterval(tTick);go.textContent=L('Nói lại','Try again','Recommencer');ph.textContent=L('Xong! Nghe lại và tự kiểm tra bên dưới.','Done! Listen back, then check yourself below.','Terminé ! Réécoute-toi, puis vérifie ci-dessous.');clk.classList.remove('low');
  if(tRec&&tRec.state!=='inactive')tRec.stop();else ph.textContent=L('Xong! Tự kiểm tra bên dưới.','Done! Check yourself below.','Terminé ! Vérifie ci-dessous.')};
 const talk=async()=>{const my=tTrip;st='wait';clearInterval(tTick);go.disabled=true;$('#play').innerHTML='';try{speechSynthesis.cancel()}catch(e){}
  let ok=false;ph.textContent=L('Cho phép dùng micro để ghi âm','Allow the microphone to record yourself','Autorise le micro pour t’enregistrer');
  try{const s=await navigator.mediaDevices.getUserMedia({audio:true});if(my!==tTrip){s.getTracks().forEach(x=>x.stop());return}
   tStream=s;const parts=[],r=tRec=new MediaRecorder(s);r.ondataavailable=e=>e.data.size&&parts.push(e.data);
   r.onstop=()=>{s.getTracks().forEach(x=>x.stop());if(my!==tTrip)return;if(tUrl)URL.revokeObjectURL(tUrl);tUrl=URL.createObjectURL(new Blob(parts,{type:r.mimeType}));$('#play').innerHTML=`<audio controls src="${tUrl}"></audio>`};r.start();ok=true}catch(e){if(my!==tTrip)return}
  st='talk';go.disabled=false;go.textContent=L('Dừng','Stop','Arrêter');ph.textContent=ok?L('Đang ghi âm. Nói đi!','Recording. Speak now!','Enregistrement en cours. À toi !'):L('Không có micro, nhưng đồng hồ vẫn chạy. Nói đi!','No microphone, but the clock is running. Speak now!','Pas de micro, mais le chrono tourne. À toi !');
  clock(t.talk,stop)};
 go.addEventListener('click',()=>{setQuiet(true);if(st==='talk')return stop();
  if(st==='idle'&&t.prep){st='prep';go.textContent=L('Nói luôn','Speak now','Parler maintenant');ph.textContent=L('Chuẩn bị: ghi ra các câu hỏi','Prepare: note down your questions','Prépare : note tes questions');return clock(t.prep,talk)}
  talk()});
}

/* ---------- writing ---------- */
let WR={t:0,p:0};
const countW=s=>s.trim()?s.trim().split(/\s+/).length:0; // the exam counts what stands between two spaces
function drafts(){try{return JSON.parse(localStorage.getItem('khi-tcf-w')||'{}')||{}}catch(e){return{}}}
function writePage(){
 const t=TCF_W[WR.t],p=t.p[WR.p],id=WR.t+'-'+WR.p;
 app.innerHTML=`<div class="wrap">${tHead(L('Viết','Writing','Expression écrite'),townName())}${taskTabs(TCF_W,WR.t)}
 <div class="card"><p class="qhint">${esc(L3(t.how))} <b>${t.min}–${t.max} ${L('từ','words','mots')}</b></p>${subTabs(t.p,WR.p)}
  <div class="doc"><div><b>${esc(p.q)}</b></div></div>${p.d?`<div class="two">${p.d.map((d,i)=>`<div class="doc"><span class="tag">${L('Văn bản','Text','Document')} ${i+1}</span><div>${esc(d)}</div></div>`).join('')}</div>`:''}
  <div class="row"><b id="wc" style="flex:1 1 150px" role="status"></b><span class="clock" id="clk" role="timer">${mmss(t.time*60)}</span><button class="ghost" id="tm" type="button">${L('Bật đồng hồ','Start the clock','Lancer le chrono')}</button></div>
  <textarea id="txt" lang="fr" spellcheck="false" aria-label="${L('Bài viết của bạn','Your text','Ton texte')}" placeholder="${L('Viết bằng tiếng Pháp ở đây…','Write in French here…','Écris ici…')}"></textarea>
  <div class="acc">${[...'éèêàâçùûîïôœ'].map(c=>`<button type="button" data-c="${c}">${c}</button>`).join('')}</div>
  ${checks(t.ck)}
  <details><summary class="ttl hq">${L('Xem bài mẫu','See a model answer','Voir un exemple de réponse')}</summary><p class="fine">${L('Hãy viết bài của bạn trước. Đây là một cách trả lời, trong đúng số từ.','Write yours first. This is one possible answer, within the word limit.','Écris d’abord ta réponse. Voici un exemple, dans la limite de mots.')}</p><div class="doc" lang="fr"><div>${esc(p.m)}</div></div></details>
  <p class="fine">${L('Trò chơi đếm từ nhưng không chấm ngữ pháp. Muốn được sửa bài, hãy dán bài viết vào cuộc trò chuyện với Claude.','The game counts words but does not mark grammar. To get your text corrected, paste it into a chat with Claude.','Le jeu compte les mots mais ne corrige pas la grammaire. Pour une correction, colle ton texte dans une conversation avec Claude.')}</p></div></div>`;
 const $=s=>app.querySelector(s),x=$('#txt');x.value=drafts()[id]||'';
 const upd=()=>{const n=countW(x.value),c=$('#wc');c.textContent=n+' '+L('từ','words','mots')+(n&&n<t.min?` · ${L('còn thiếu','add','encore')} ${t.min-n}`:n>t.max?` · ${L('dư','over by','en trop :')} ${n-t.max}`:n?' ✓':'');c.className=n>=t.min&&n<=t.max?'good':n>t.max?'badc':''};
 const keep=()=>{const d=drafts();if(x.value)d[id]=x.value;else delete d[id];try{localStorage.setItem('khi-tcf-w',JSON.stringify(d))}catch(e){}upd()};
 x.addEventListener('input',keep);upd();
 $('#tback').addEventListener('click',()=>openHouse(null));
 app.querySelectorAll('[data-t]').forEach(b=>b.addEventListener('click',()=>{WR={t:+b.dataset.t,p:0};render()}));
 app.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{WR.p=+b.dataset.p;render()}));
 app.querySelectorAll('[data-c]').forEach(b=>b.addEventListener('click',()=>{x.setRangeText(b.dataset.c,x.selectionStart,x.selectionEnd,'end');x.focus();keep()}));
 let left=t.time*60;$('#tm').addEventListener('click',e=>{
  if(tTick){clearInterval(tTick);tTick=null;e.target.textContent=L('Chạy tiếp','Resume','Reprendre');return}
  if(left<=0)left=t.time*60;e.target.textContent=L('Tạm dừng','Pause','Pause');
  runClock(()=>left,v=>{left=v},$('#clk'),()=>{SFX.bonus();e.target.textContent=L('Bật lại','Restart','Relancer');say(L('Hết giờ! Bạn vẫn có thể viết tiếp.','Time is up! You can still keep writing.','Temps écoulé ! Tu peux continuer à écrire.'))})});
}
