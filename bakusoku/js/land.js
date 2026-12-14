/* v1124: 部品分け 本体から切り出し — 横画面(再生画面だけを大きく・向きの切り替え・約45行)(tools/extract-part.js で作った)。
   window.BKLand(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKLand=function(_M){
/* v1058: 横画面=再生画面だけ。カット・字幕/ナレーション・タイムラインの間だけ画面の回転を許し、横になったら再生画面(16:9)を画面いっぱい+下にシークバー(▶・バー・時間)。
   字幕/ナレーション=バーに字幕の切れ目。タイムライン=コーナーごとの色と名前。再生画面の操作・ボタン・長押しは今のまま。⛶ボタンやブラウザの全画面は廃止 */
const lsPage=()=>!_M.$('s4').hidden?'s4':!_M.$('s2').hidden?'s2':!_M.$('s1').hidden?'s1':null;
const lsWant=()=>{const pg=lsPage();if(!pg||!_M.$('s3').hidden)return null;return pg};
const fsOrient=()=>{const on=!!lsWant();try{const A=window.BakuApp;if(A&&A.setOrient)A.setOrient(on?'free':'port');else if(screen.orientation&&screen.orientation.lock){const q=screen.orientation.lock(on?'any':'portrait');if(q&&q.catch)q.catch(()=>{})}}catch(e){}};
/* 戻るは普通の戻る(横のままなら次の画面も横の再生画面) */

/* 元の場所で動く文(本体が _land.$run() で呼ぶ) */
function $run(){
window.fsOrient=fsOrient;
window.fsExit=()=>false;
{const land=()=>matchMedia('(orientation:landscape)').matches&&innerWidth>innerHeight;let bar=null,cur=null,drag=false;
 const host=pg=>pg==='s1'?document.querySelector('#s1 .stage'):pg==='s4'?_M.$('t_pl'):null;
 const fmt=t=>{t=Math.max(0,t||0);return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')};
 /* 各ページの再生位置・長さ・再生/停止・移動・目印 */
 const API={
  s1:{t:()=>+_M.$('seek').value||0,d:()=>+_M.$('seek').max||0,on:()=>_M.$('cwPlay').textContent==='⏸',play:()=>_M.$('cwPlay').click(),go:t=>{const k=_M.$('seek');k.value=t;k.dispatchEvent(new Event('input'));k.dispatchEvent(new Event('change'))},mk:()=>null},
  s4:{t:()=>window.__lsSub?__lsSub.t():0,d:()=>window.__lsSub?__lsSub.d():0,on:()=>!!(window.__lsSub&&__lsSub.on()),play:()=>window.__lsSub&&__lsSub.play(),go:t=>window.__lsSub&&__lsSub.go(t),mk:()=>window.__lsSub?{cut:__lsSub.marks()}:null},
  s2:{t:()=>_M.gt,d:()=>_M.total(),on:()=>!!_M.playing,play:()=>_M.togglePlay(),go:t=>{_M.pausePreview();_M.seekGlobal(t)},mk:()=>{const R=_M.cLive();if(!R)return null;return{cn:R.map((q,i)=>({a:q.a,b:q.b,n:_M.corners[i]&&_M.corners[i].name||'',c:_M.ccol(i)})).filter(q=>q.b-q.a>0.01)}}}};
 const mkBar=()=>{bar=document.createElement('div');bar.id='lsBar';bar.innerHTML='<button type="button" class="lsP" aria-label="再生・停止">▶</button><div class="lsT"><div class="lsK"></div><i class="lsF"></i><b class="lsH"></b></div><span class="lsTm">0:00 / 0:00</span>';
   ['pointerdown','pointerup','touchstart','touchend','click','dblclick'].forEach(ev=>bar.addEventListener(ev,e=>e.stopPropagation()));
   bar.querySelector('.lsP').addEventListener('click',()=>{if(bar._eat){bar._eat=0;return}const A=API[cur];if(A)A.play();setTimeout(paint,60)});
   /* v1062: 隠れている時の最初のタッチはバーを出すだけ(止めたり飛ばしたりしない) */bar.addEventListener('pointerdown',e=>{if(bar.classList.contains('hid')){bar._eat=1;e.stopImmediatePropagation();lsWake()}else bar._eat=0},true);
   const tr=bar.querySelector('.lsT'),at=e=>{const r=tr.getBoundingClientRect(),A=API[cur];return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*(A?A.d():0)};
   tr.addEventListener('pointerdown',e=>{if(bar._eat)return;drag=true;try{tr.setPointerCapture(e.pointerId)}catch(x){}const A=API[cur];if(A)A.go(at(e));paint()});
   tr.addEventListener('pointermove',e=>{if(!drag||bar._eat)return;const A=API[cur];if(A)A.go(at(e));paint()});
   ['pointerup','pointercancel'].forEach(ev=>tr.addEventListener(ev,()=>{drag=false}));
   document.body.appendChild(bar);const bk=document.createElement('div');bk.id='lsBk';bk.hidden=true;document.body.appendChild(bk)};
 let mkKey='';
 const marks=()=>{const A=API[cur],k=bar.querySelector('.lsK'),M=A&&A.mk(),d=A?A.d():0,key=cur+'|'+d.toFixed(2)+'|'+JSON.stringify(M);if(key===mkKey)return;mkKey=key;k.innerHTML='';bar.classList.toggle('cn',!!(M&&M.cn));if(!M||!(d>0))return;
   if(M.cut)M.cut.forEach(t=>{if(t<=0.05||t>=d-0.05)return;const e=document.createElement('span');e.className='lsC';e.style.left=(t/d*100)+'%';k.appendChild(e)});
   if(M.cn)M.cn.forEach((q,i)=>{const e=document.createElement('span');e.className='lsN';e.dataset.i=i;e.style.left=(q.a/d*100)+'%';e.style.width=((q.b-q.a)/d*100)+'%';e.style.background=q.c;const l=document.createElement('em');l.textContent=q.n;l.style.background=q.c;e.appendChild(l);k.appendChild(e)})};
 /* v1062: 再生中に3秒触らなければバーを隠す。どこかを触ると出る。止まっている時・バーを動かしている時は出したまま */
 let lastT=performance.now();const lsWake=()=>{lastT=performance.now();if(bar)bar.classList.remove('hid')};window.lsWake=lsWake;
 addEventListener('pointerdown',e=>{if(cur&&!(e.target&&e.target.closest&&e.target.closest('#lsBar')))lsWake()},true);
 const autoHide=A=>{const h=A.on()&&!drag&&performance.now()-lastT>3000;if(h!==bar.classList.contains('hid'))bar.classList.toggle('hid',h)};
 const paint=()=>{if(!bar||!cur)return;const A=API[cur];autoHide(A);const d=A.d(),t=Math.min(d,A.t()),f=d>0?t/d*100:0;marks();
   bar.querySelector('.lsF').style.width=f+'%';bar.querySelector('.lsH').style.left=f+'%';bar.querySelector('.lsTm').textContent=fmt(t)+' / '+fmt(d);
   const pb=bar.querySelector('.lsP'),pt=A.on()?'⏸':'▶';if(pb.textContent!==pt)pb.textContent=pt;
   if(cur==='s2'){const M=A.mk(),k=M&&M.cn?M.cn.findIndex(q=>t>=q.a-1e-4&&t<q.b):-1;bar.querySelectorAll('.lsN').forEach(e=>e.classList.toggle('on',+e.dataset.i===k))}};
 const sync=()=>{const pg=land()?lsWant():null;if(pg===cur)return;
   document.querySelectorAll('.pfs').forEach(e=>e.classList.remove('pfs'));_M.$('pvSec').classList.remove('full');
   cur=pg;document.documentElement.classList.toggle('lsOn',!!pg);mkKey='';/* v1060: アプリ=横の間は下のナビゲーションバー(白い帯)を隠す */try{const A=window.BakuApp;if(A&&A.setImmersive)A.setImmersive(!!pg)}catch(e){}
   if(pg){if(pg==='s2')_M.$('pvSec').classList.add('full');else{const h=host(pg);if(h)h.classList.add('pfs')}if(!bar)mkBar();bar.hidden=false;lsWake();_M.$('lsBk').hidden=false;paint()}else if(bar){bar.hidden=true;_M.$('lsBk').hidden=true}
   setTimeout(()=>{try{window.dispatchEvent(new Event('resize'))}catch(e){}},50)};
 window.lsSync=sync;window.lsPaint=()=>paint();
 addEventListener('resize',()=>{sync();fsOrient()});try{matchMedia('(orientation:landscape)').addEventListener('change',()=>{sync();fsOrient()})}catch(e){}
 try{const mo=new MutationObserver(()=>{fsOrient();sync()});['s1','s2','s3','s4'].forEach(k=>{const e=_M.$(k);if(e)mo.observe(e,{attributes:true,attributeFilter:['hidden']})})}catch(e){}
 setInterval(()=>{if(cur)paint()},200);setTimeout(()=>{fsOrient();sync()},1500)}
}
return{$run}};
