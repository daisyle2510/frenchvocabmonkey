/* Today: one page to open every day. It brings back every learned word just before it is forgotten,
   then teaches a few words from "My mistakes" (daily/words.js), then opens the grammar practice when it exists.
   State: P.srs[wordId]={i:step,d:day it is due}, P.days[day]={r,n,g} for the parts done that day.
   Uses the helpers of index.html, so everything here only runs after that script. */
const GAPS=[1,2,4,8,16,35,70],REVIEW_MAX=20,NEW_PER_DAY=7;
const dayNo=(d=new Date())=>Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5);
const MINE=()=>SETW[2];

/* every learned or missed word gets a review date. A big backlog is spread out so no day is too heavy. */
function srsSync(){
 const s=P.srs||(P.srs={}),t=dayNo(),add=Object.keys(P.w).filter(id=>W[id]&&!s[id]&&(P.w[id].m||P.w[id].weak));
 if(!add.length)return;
 const weak=add.filter(id=>P.w[id].weak),rest=shuffle(add.filter(id=>!P.w[id].weak));
 if(add.length>15){weak.forEach((id,k)=>{s[id]={i:0,d:t+Math.floor(k/REVIEW_MAX)}});rest.forEach((id,k)=>{s[id]={i:1,d:t+Math.floor((weak.length+k)/REVIEW_MAX)}})}
 else add.forEach(id=>{s[id]={i:0,d:t+1}});
}
/* called for the first answer to a word in a session */
function srsAnswer(id,ok){
 const s=P.srs||(P.srs={}),t=dayNo(),c=s[id];
 if(!ok){s[id]={i:0,d:t+1};return}
 if(c&&c.d<=t){const i=Math.min(c.i+1,GAPS.length-1);s[id]={i,d:t+GAPS[i]}}
}
const srsDue=()=>{const s=P.srs||{},t=dayNo();return Object.keys(s).filter(id=>s[id].d<=t&&P.w[id]&&W[id]).sort((a,b)=>(P.w[b].weak?1:0)-(P.w[a].weak?1:0)||s[a].d-s[b].d).map(Number)};
const newMine=()=>MINE().filter(x=>!P.w[x.id]?.m).map(x=>x.id);
const today=()=>{const d=P.days||(P.days={});return d[dayNo()]||{}};
function dayMark(k){const d=P.days||(P.days={}),t=dayNo();(d[t]=d[t]||{})[k]=1;save()}
const active=t=>{const d=P.days?.[t];return !!d&&Object.keys(d).length>0};
/* today not being done yet does not break the streak */
function streak(){let t=dayNo(),n=0;if(!active(t))t--;while(active(t)){n++;t--}return n}

function startReview(){
 const ids=srsDue().slice(0,REVIEW_MAX);if(!ids.length)return;
 S={key:null,daily:'r',test:true,boss:true,weak:true,mode:'quiz',title:L('Ôn từ hôm nay','Today’s word review','Révision du jour'),zone:null,ids,card:0,queue:shuffle(ids).map(id=>({id,need:1,k:1})),total:ids.length,doneN:0,first:{},missed:[],cur:null,ans:null,qn:0,log:[]};
 draw();
}
function startNew(){
 const ids=newMine().slice(0,NEW_PER_DAY);if(!ids.length)return;
 S={key:null,daily:'n',boss:false,mode:'learn',title:L('Từ mới từ lỗi sai của tôi','New words from my mistakes','Nouveaux mots de mes erreurs'),zone:null,ids,card:0,queue:[],total:0,doneN:0,first:{},missed:[],cur:null,ans:null,qn:0};
 draw();
}

function todayPage(){
 srsSync();save();
 const G=window.GRAMMAR;if(G?.doneToday()&&!today().g)dayMark('g');
 const t=dayNo(),d=today(),due=srsDue().length,nw=newMine().length,mine=MINE().length,st=streak(),steps=[];
 const n1=Math.min(due,REVIEW_MAX),known=Object.keys(P.srs||{}).length;
 steps.push({id:'r',ic:'🔁',done:d.r||!due&&known,off:!due,t:L('Ôn từ cũ','Review old words','Réviser les anciens mots'),
  p:due?L(`${n1} từ sắp quên${due>n1?` (còn ${due} từ đang chờ)`:''}.`,`${n1} word${n1>1?'s':''} to see again before you forget ${n1>1?'them':'it'}${due>n1?` (${due} waiting in total)`:''}.`,`${n1} mot${n1>1?'s':''} à revoir avant de l${n1>1?'es':'’'} oublier${due>n1?` (${due} en attente)`:''}.`.replace('l’ oublier','l’oublier'))
   :known?L('Hôm nay không còn từ nào cần ôn.','Nothing left to review today.','Plus rien à réviser aujourd’hui.'):L('Các từ bạn học sẽ quay lại đây từ ngày mai.','The words you learn will come back here from tomorrow.','Les mots appris reviendront ici dès demain.'),
  b:d.r?L('Ôn thêm','Review more','Réviser encore'):L('Bắt đầu','Start','Commencer'),go:startReview});
 const k=Math.min(nw,NEW_PER_DAY);
 steps.push({id:'n',ic:'🌱',done:d.n||!nw,off:!nw,t:L('Từ mới từ lỗi sai của tôi','New words from my mistakes','Nouveaux mots de mes erreurs'),
  p:nw?L(`${k} từ trong các câu đọc bạn đã làm sai. Đã học ${mine-nw}/${mine}.`,`${k} words from the reading questions you got wrong. ${mine-nw} of ${mine} learned.`,`${k} mots des questions de lecture ratées. ${mine-nw} sur ${mine} appris.`)
   :L('Bạn đã học hết! Gửi thêm lỗi sai cho Claude để có từ mới, hoặc đi tiếp trên bản đồ.','All learned! Send Claude more mistakes for new words, or carry on along the map.','Tout est appris ! Envoie d’autres erreurs à Claude, ou continue sur la carte.'),
  b:d.n?L('Học thêm','Learn more','Encore des mots'):L('Bắt đầu','Start','Commencer'),go:startNew});
 if(G){const q=G.due();steps.push({id:'g',ic:'🧩',done:d.g,off:false,t:L('Ngữ pháp','Grammar','Grammaire'),
  p:d.g?L('Xong phần ngữ pháp hôm nay.','Today’s grammar is done.','La grammaire du jour est terminée.'):L(`${q} câu ngữ pháp cho hôm nay.`,`${q} grammar question${q>1?'s':''} for today.`,`${q} question${q>1?'s':''} de grammaire aujourd’hui.`),
  b:d.g?L('Luyện thêm','Practise more','Continuer'):L('Bắt đầu','Start','Commencer'),go:()=>G.start()})}
 const next=steps.find(s=>!s.done&&!s.off),all=!next;
 const week=[6,5,4,3,2,1,0].map(b=>{const n=t-b,dt=new Date();dt.setDate(dt.getDate()-b);return `<li class="${active(n)?'on':''}${b?'':' now'}"><span>${active(n)?'🍌':''}</span>${dt.toLocaleDateString(LANG==='vi'?'vi-VN':LANG==='fr'?'fr-FR':'en-GB',{weekday:'short'})}</li>`}).join('');
 app.innerHTML=`<div class="wrap"><section class="tdh"><svg viewBox="0 0 120 120" aria-hidden="true"><use href="#monkey"/></svg><div>
   <h2 class="ttl">${all?L('Xong bài hôm nay!','All done for today!','Fini pour aujourd’hui !'):L('Bài hôm nay','Today’s practice','Au programme aujourd’hui')}</h2>
   <p>${st?L(`${st} ngày liên tiếp. `,`${st} day${st>1?'s':''} in a row. `,`${st} jour${st>1?'s':''} de suite. `):''}${all?L('Hẹn gặp lại ngày mai.','See you tomorrow.','À demain.'):L('Mỗi ngày một ít, tiến tới B2.','A little every day, all the way to B2.','Un peu chaque jour, jusqu’au B2.')}</p>
   <ul class="wk" aria-label="${L('7 ngày qua','Last 7 days','7 derniers jours')}">${week}</ul></div></section>
  <ol class="steps">${steps.map(s=>`<li class="card ${s.done?'done':''}"><span class="ic" aria-hidden="true">${s.done?'✓':s.ic}</span><div><h3 class="ttl">${s.t}</h3><p>${s.p}</p></div>${s.off?'':`<button type="button" class="${s===next?'btn':'ghost'}" data-s="${s.id}">${s.b}</button>`}</li>`).join('')}</ol>
  <div class="row" style="justify-content:center"><button type="button" class="ghost" data-go="map">${L('Đi tiếp trên bản đồ','Carry on along the map','Continuer sur la carte')}</button><button type="button" class="ghost" data-go="me">${L('Xem tiến độ','See my progress','Voir mes progrès')}</button></div></div>`;
 app.querySelectorAll('[data-s]').forEach(b=>b.addEventListener('click',()=>steps.find(s=>s.id===b.dataset.s).go()));
 app.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.go)));
}
