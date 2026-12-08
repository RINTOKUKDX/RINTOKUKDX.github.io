/* v1077: 部品分け 本体から切り出し — BGM(レーン⑦)(tools/extract-part.js で作った)。
   window.BKBgm(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKBgm=function(_M){
/* ===== v639: BGM(レーン⑦)。ジャンル(フォルダ)→曲 の2段。IndexedDB: state 'bgm|list'={v:2,gen:[ジャンル名(並び順)],s:[{id,g,n}(並び順)]}, files 'bgm|<id>'。
   v638までの5ジャンル・登録曲・サンプル曲は、最初に1回だけ消す(オーナーの指示) ===== */
const bgmV=it=>it.vol==null?0.3:it.vol,bgmFi=it=>it.fi==null?1:it.fi,bgmFo=it=>it.fo==null?2:it.fo,bgmCut=it=>it.cut==null?2:it.cut;
let bgmL=null,bgmGen=[],bgmTapT=0,bgmAu=null,bgmP=null,bgmDragOn=false;const bgmOpen=new Set();
/* 読めなかった時は空で上書きしない(次に呼ばれた時に読み直す) */
function bgmList(){return bgmP||(bgmP=(async()=>{let d;try{d=await _M.idbGet('state','bgm|list')}catch(e){bgmP=null;return bgmL||[]}
  if(d&&d.v===2){bgmL=Array.isArray(d.s)?d.s:[];bgmGen=Array.isArray(d.gen)?d.gen:[]}
  else{bgmL=[];bgmGen=[];if(Array.isArray(d)){for(const x of d)_M.idbDel('files','bgm|'+x.id).catch(()=>{});await bgmSave()}}
  for(const x of bgmL)if(!bgmGen.includes(x.g))bgmGen.push(x.g);
  return bgmL})())}
const bgmSave=async()=>{try{await _M.idbPut('state','bgm|list',{v:2,gen:bgmGen,s:bgmL||[]})}catch(e){}};
const bgmG=()=>bgmGen.slice();
const bgmSongs=g=>(bgmL||[]).filter(x=>x.g===g);
const bgmName=n=>(n||'').replace(/\.[^.]+$/,'');
const bgmText=it=>{const s=(bgmL||[]).find(x=>'bgm|'+x.id===it.akey);return '♪ '+it.g+' '+(s?bgmName(s.n):'(曲なし)')};
const bgmId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const bgmIsAu=f=>/^audio\//.test(f.type)||/\.(mp3|wav|m4a|aac|ogg|oga|flac|opus|weba)$/i.test(f.name);
function bgmPickFiles(g,after){
  const inp=document.createElement('input');inp.type='file';inp.accept='audio/*';inp.multiple=true;
  inp.onchange=async()=>{const fs=[...inp.files].filter(bgmIsAu);if(!fs.length)return;await bgmList();let n=0;
    if(!bgmGen.includes(g))bgmGen.push(g);
    for(const f of fs){if(bgmL.some(x=>x.g===g&&x.n===f.name))continue;
      const id=bgmId();
      try{await _M.idbPut('files','bgm|'+id,{blob:f});bgmL.push({id,g,n:f.name});n++}catch(e){}}
    await bgmSave();_M.flashSel('「'+g+'」に'+n+'曲を登録しました');if(after)after()};
  inp.click();
}
/* v639: フォルダを読み込む。選んだフォルダ(例: BGM)の中のフォルダ=ジャンル。さらに奥の曲はそのジャンルに入れる。直下の曲は選んだフォルダの名前のジャンル。
   同じ名前の曲は足さない。アプリでは BakuApp.pickMode('dir') でフォルダを選ぶ画面を出し、パスは BakuApp.dirPaths で受け取る(SEと同じ) */
function bgmPickDir(after){
  const inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.setAttribute('webkitdirectory','');
  inp.onchange=async()=>{let AP=[];try{AP=window.BakuApp&&BakuApp.dirPaths?JSON.parse(BakuApp.dirPaths()):[]}catch(_){}
    const all=[...inp.files],rp=(f,i)=>f.webkitRelativePath||(AP[i]&&AP[i].split('/').pop()===f.name?AP[i]:(AP.find(x=>x.split('/').pop()===f.name)||''));
    const fs=all.map((f,i)=>({f,p:rp(f,i)})).filter(({f})=>bgmIsAu(f));
    if(!fs.length){_M.flashSel('音のファイルが見つかりません');return}
    fs.sort((a,b)=>a.p.localeCompare(b.p,'ja',{numeric:true}));
    await bgmList();_M.flashSel('読み込み中…');let n=0,ng=0;
    for(const{f,p}of fs){const q=(p||f.name).split('/').filter(Boolean),g=q.length>=3?q[1]:q.length===2?q[0]:'BGM';
      if(!bgmGen.includes(g)){bgmGen.push(g);ng++}
      if(bgmL.some(x=>x.g===g&&x.n===f.name))continue;
      const id=bgmId();try{await _M.idbPut('files','bgm|'+id,{blob:f});bgmL.push({id,g,n:f.name});n++}catch(e){}}
    await bgmSave();_M.flashSel('ジャンル'+ng+'個・'+n+'曲を読み込みました');if(after)after()};
  try{window.BakuApp&&BakuApp.pickMode&&BakuApp.pickMode('dir')}catch(_){}
  inp.click();
}
function bgmModal(title){
  let w=_M.$('bgmDlg');if(w)w.remove();
  w=document.createElement('div');w.id='bgmDlg';{const t0=Date.now();w.addEventListener('click',e=>{if(Date.now()-t0<450){e.stopPropagation();e.preventDefault();return}if(e.target===w)close()},true)}
  w.style.cssText='position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px';
  const c=document.createElement('div');c.style.cssText='width:100%;max-width:360px;max-height:86vh;overflow:auto;background:var(--panel);color:var(--fg);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:10px;box-shadow:0 8px 30px rgba(0,0,0,.4)';
  const h=document.createElement('b');h.textContent=title;h.style.cssText='font-size:16px;text-align:center';c.appendChild(h);
  w.appendChild(c);document.body.appendChild(w);
  function close(){w.remove();if(bgmAu){bgmAu.pause();bgmAu=null}}
  const btn=(t,f,css)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='min-height:48px;font-size:15px;'+(css||'');b.onclick=f;return b};
  const row=(...els)=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:8px;align-items:center';els.forEach(e=>r.appendChild(e));c.appendChild(r);return r};
  return{c,close,btn,row};
}
/* v639: 長押ししてそのまま上下に動かす=並べ替え。h=押す所、u=動かす塊、box=並んでいる親(class bgR の子どうしで並べ替え)。drop(元の番号,新しい番号) */
/* v760: mv(g2)を渡すと、曲を別のジャンル(閉じている見出し)の上で離した時にそのジャンルへ移す。端に近づくと窓をスクロール */
function bgmDrag(h,u,box,drop,mv2,g0,hold){/* v836: hold=長押しして動かさずに離した時(フォルダのメニュー) */
  h.addEventListener('pointerdown',e=>{if(e.button>0)return;const id=e.pointerId,sx=e.clientX,sy=e.clientY;let on=false,dy=0,tg=null,lastY=sy,raf=0;const css=u.style.cssText;
    const tree=_M.$('bgmTree'),sc=tree&&tree.parentElement,st0=sc?sc.scrollTop:0;
    const pos=()=>{dy=lastY-sy+(sc?sc.scrollTop-st0:0);u.style.transform='translateY('+dy+'px)';if(!mv2||!tree)return;let n=null;
      [...tree.children].forEach(x=>{if(!x.dataset.g||x.dataset.g===g0)return;const b=x.getBoundingClientRect();if(lastY>=b.top&&lastY<=b.bottom)n=x});
      if(n!==tg){if(tg)tg.style.outline='';tg=n;if(tg)tg.style.outline='2px solid var(--accent,#4a9)'}};
    const auto=()=>{raf=0;if(!on||!sc)return;const r=sc.getBoundingClientRect();let v=0;if(lastY<r.top+50)v=-8;else if(lastY>r.bottom-50)v=8;if(v){sc.scrollTop+=v;pos();raf=requestAnimationFrame(auto)}};
    const tm=setTimeout(()=>{on=true;bgmDragOn=true;_M.buzz();u.style.position='relative';u.style.zIndex='5';u.style.opacity='.8';u.style.boxShadow='0 6px 16px rgba(0,0,0,.5)'},450);
    const mv=ev=>{if(ev.pointerId!==id)return;if(!on){if(Math.hypot(ev.clientX-sx,ev.clientY-sy)>8)fin();return}lastY=ev.clientY;pos();if(mv2&&!raf)raf=requestAnimationFrame(auto)};
    const up=ev=>{if(ev.pointerId===id)fin()};
    function fin(){clearTimeout(tm);removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);
      if(raf)cancelAnimationFrame(raf);if(!on)return;bgmDragOn=false;
      if(tg){tg.style.outline='';const g2=tg.dataset.g;u.style.cssText=css;{const kill=k=>{k.stopPropagation();k.preventDefault()};addEventListener('click',kill,true);setTimeout(()=>removeEventListener('click',kill,true),400)}mv2(g2);return}
      {const kill=k=>{k.stopPropagation();k.preventDefault()};addEventListener('click',kill,true);setTimeout(()=>removeEventListener('click',kill,true),400)}
      if(hold&&Math.abs(dy)<8){u.style.cssText=css;hold();return}
      const L=[...box.children].filter(x=>x.classList.contains('bgR')),from=L.indexOf(u),r=u.getBoundingClientRect(),cy=r.top+r.height/2;
      u.style.cssText=css;let to=0;L.forEach(x=>{if(x===u)return;const b=x.getBoundingClientRect();if(cy>b.top+b.height/2)to++});
      if(from>=0&&to!==from)drop(from,to)}
    addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true)});
}
/* v836: ジャンル(フォルダ)の名前を変える。曲・置いてあるBGM・タイムラインテンプレートのBGMも新しい名前に */
function bgmRenameG(o,nm){const i=bgmGen.indexOf(o);if(i<0)return;bgmGen[i]=nm;(bgmL||[]).forEach(x=>{if(x.g===o)x.g=nm});if(bgmOpen.delete(o))bgmOpen.add(nm);
  let ch=false;_M.items.forEach(it=>{if(it.lane===6&&it.g===o){it.g=nm;try{it.text=bgmText(it)}catch(e){}ch=true}});
  try{if(_M.TLT&&_M.TLT.ty){let tc=false;Object.values(_M.TLT.ty).forEach(T=>(T&&T.corners||[]).forEach(c=>{if(c&&c.bgm&&c.bgm.g===o){c.bgm.g=nm;tc=true}}));if(tc)_M.tltStore(_M.TLT)}}catch(e){}
  bgmSave();if(ch){try{_M.renderLanes()}catch(e){}}}
function bgmAskName(title,cb,v0){
  const w=document.createElement('div');w.className='gdW';w.style.cssText='position:fixed;inset:0;z-index:450;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px';
  const c=document.createElement('div');c.style.cssText='width:100%;max-width:340px;background:var(--panel);color:var(--fg);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:10px';
  const h=document.createElement('b');h.textContent=title;h.style.cssText='text-align:center';
  const ip=document.createElement('input');ip.type='text';ip.style.cssText='min-height:48px;font-size:16px';if(v0)ip.value=v0;
  const ok=document.createElement('button');ok.textContent='保存';ok.style.minHeight='48px';ok.onclick=()=>{const v=ip.value.trim();if(!v){ip.focus();return}w.remove();cb(v)};
  const no=document.createElement('button');no.textContent='やめる';no.style.cssText='min-height:48px;background:transparent';no.onclick=()=>w.remove();
  c.append(h,ip,ok,no);w.appendChild(c);document.body.appendChild(w);setTimeout(()=>ip.focus(),50);
}
function bgmPlay(s,after){if(bgmAu&&bgmAu._id===s.id){bgmAu.pause();bgmAu=null;if(after)after();return}if(bgmAu)bgmAu.pause();
  _M.idbGet('files','bgm|'+s.id).then(r=>{if(!r)return;const au=new Audio(URL.createObjectURL(r.blob));au._id=s.id;bgmAu=au;const fin=()=>{if(bgmAu===au){au.pause();bgmAu=null;if(after)after()}};au.onended=fin;
    /* v843: 編集した曲は試し聞きもその状態(トリム・フェード・音量)で */
    const e=s.ed;if(e){au._a=e.a;au._b=e.b;const g=t=>Math.max(0,Math.min(1,e.vol*Math.min(1,e.fi>0?(t-e.a)/e.fi:1,e.fo>0?(e.b-t)/e.fo:1)));au.volume=g(e.a);
      au.addEventListener('loadedmetadata',()=>{try{au.currentTime=e.a}catch(_){}},{once:true});
      const tk=()=>{if(bgmAu!==au)return;const t=au.currentTime;if(t>=e.b-0.02){fin();return}if(t>=e.a-0.05)au.volume=g(Math.max(e.a,t));requestAnimationFrame(tk)};requestAnimationFrame(tk)}
    au.play().catch(()=>{});if(after)after()}).catch(()=>{})}
/* v842: 曲の編集(曲を長押し)。波形・左右の端=トリム(外はグレー)・左下右下の□=フェードイン・アウト・音量・▶。
   保存すると s.ed={a,b,fi,fo,vol}(元のファイルはそのまま)。置く時・曲を変える時にその状態にする(bgmEdIt)。元に戻す=s.ed を消す */
const bgmEdDef=()=>({fi:0,fo:0,vol:_M.tltB()});
function bgmEdIt(it,s){const e=s&&s.ed;if(e){it.ta=e.a;it.tb=e.b;it.fi=e.fi;it.fo=e.fo;it.vol=e.vol}else{delete it.ta;delete it.tb}}
async function bgmEdit(s,after){
  if(bgmAu){bgmAu.pause();bgmAu=null}
  const buf=await _M.ensureNar('bgm|'+s.id);if(!buf){_M.flashSel('曲を読み込めませんでした');return}
  const D=buf.duration,d0=bgmEdDef(),E=s.ed?{...s.ed}:{a:0,b:D,fi:d0.fi,fo:d0.fo,vol:d0.vol};
  const w=document.createElement('div');w.id='bgmEd';w.style.cssText='position:fixed;inset:0;z-index:460;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px';
  const c=document.createElement('div');c.style.cssText='width:100%;max-width:420px;background:var(--panel);color:var(--fg);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 8px 30px rgba(0,0,0,.5)';
  const h=document.createElement('b');h.textContent='✂ '+bgmName(s.n);h.style.cssText='text-align:center;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  const info=document.createElement('div');info.style.cssText='font-size:12px;color:var(--muted);text-align:center';
  const cv=document.createElement('canvas');cv.style.cssText='width:100%;height:110px;touch-action:none;border-radius:8px;background:#111';
  const tip=document.createElement('div');tip.textContent='端を左右に動かす=トリム・下の□を横に引っぱる=フェード・波形をタップ=そこから再生';tip.style.cssText='font-size:11px;color:var(--muted);text-align:center';
  const vr=document.createElement('div');vr.style.cssText='display:flex;align-items:center;gap:8px';const vl=document.createElement('span');vl.style.cssText='font-size:13px;min-width:6.5em';
  const vs=document.createElement('input');vs.type='range';vs.min=0;vs.max=100;vs.step=1;vs.style.cssText='flex:1;min-height:36px';vr.append(vl,vs);
  const B=(t,f,css)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='min-height:48px;font-size:15px;'+(css||'');b.onclick=f;return b};
  const pb=B('▶',()=>{if(src)stop();else play(pos)},'width:56px;padding:0;font-size:20px');
  const r1=document.createElement('div');r1.style.cssText='display:flex;gap:8px';
  const rv=B('元に戻す',()=>{stop();E.a=0;E.b=D;E.fi=d0.fi;E.fo=d0.fo;E.vol=d0.vol;pos=0;sync();draw()},'flex:1');
  const sv=B('保存',()=>{stop();const full=E.a<0.01&&E.b>D-0.01&&Math.abs(E.fi-d0.fi)<1e-3&&Math.abs(E.fo-d0.fo)<1e-3&&Math.abs(E.vol-d0.vol)<1e-3;
    if(full)delete s.ed;else s.ed={a:+E.a.toFixed(3),b:+E.b.toFixed(3),fi:+E.fi.toFixed(2),fo:+E.fo.toFixed(2),vol:+E.vol.toFixed(2)};bgmSave();close();_M.flashSel('保存しました');if(after)after()},'flex:1;background:var(--accent,#2a8);color:#fff');
  r1.append(pb,rv,sv);
  const no=B('やめる',()=>close(),'background:transparent');
  c.append(h,info,cv,tip,vr,r1,no);w.appendChild(c);document.body.appendChild(w);
  /* 波形(最大値) */
  const N=600,pk=new Float32Array(N);{const ch=buf.getChannelData(0),st=Math.max(1,Math.floor(ch.length/N));for(let i=0;i<N;i++){let m=0;const o=i*st;for(let j=0;j<st;j+=4){const v=Math.abs(ch[o+j]||0);if(v>m)m=v}pk[i]=m}let mx=0;for(const v of pk)if(v>mx)mx=v;if(mx>0)for(let i=0;i<N;i++)pk[i]/=mx}
  let pos=E.a,ac=null,src=null,gn=null,t0=0,p0=0,raf=0;
  const fmtS=v=>{const m=Math.floor(v/60),x=v-m*60;return m+':'+(x<10?'0':'')+x.toFixed(1)};
  const sync=()=>{vs.value=Math.round(E.vol*100);vl.textContent='音量 '+Math.round(E.vol*100)+'%';info.textContent=fmtS(E.a)+' 〜 '+fmtS(E.b)+'（'+fmtS(E.b-E.a)+'）・フェード '+E.fi.toFixed(1)+'秒 / '+E.fo.toFixed(1)+'秒'};
  const MIN=0.5;
  function draw(){const W=cv.clientWidth||320,H=cv.clientHeight||110,dpr=window.devicePixelRatio||1;if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
    const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const X=t=>t/D*W,top=6,bot=H-14,mid=(top+bot)/2;
    for(let i=0;i<W;i++){const t=i/W*D,v=pk[Math.min(N-1,Math.floor(i/W*N))],hh=Math.max(1,v*(bot-top)/2);g.fillStyle=t>=E.a&&t<=E.b?'#e8e8e8':'#555';g.fillRect(i,mid-hh,1,hh*2)}
    g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,X(E.a),H);g.fillRect(X(E.b),0,W-X(E.b),H);
    /* フェード(三角形) */g.fillStyle='rgba(0,0,0,.45)';g.strokeStyle='#fff';g.lineWidth=2;
    if(E.fi>0){g.beginPath();g.moveTo(X(E.a),bot);g.lineTo(X(E.a+E.fi),top);g.lineTo(X(E.a),top);g.closePath();g.fill();g.beginPath();g.moveTo(X(E.a),bot);g.lineTo(X(E.a+E.fi),top);g.stroke()}
    if(E.fo>0){g.beginPath();g.moveTo(X(E.b),bot);g.lineTo(X(E.b-E.fo),top);g.lineTo(X(E.b),top);g.closePath();g.fill();g.beginPath();g.moveTo(X(E.b),bot);g.lineTo(X(E.b-E.fo),top);g.stroke()}
    /* トリムの端 */g.fillStyle='#ffd23a';g.fillRect(X(E.a)-2,0,4,H);g.fillRect(X(E.b)-2,0,4,H);
    /* フェードの□(左下・右下) */const box=x=>{g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-9,H-20,18,18);g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(x-9,H-20,18,18)};box(X(E.a+E.fi));box(X(E.b-E.fo));
    /* 再生位置 */g.fillStyle='#ff4d4d';g.fillRect(X(pos)-1,0,2,H)}
  const env=t=>{let k=1;if(E.fi>0&&t<E.a+E.fi)k=Math.min(k,Math.max(0,(t-E.a)/E.fi));if(E.fo>0&&t>E.b-E.fo)k=Math.min(k,Math.max(0,(E.b-t)/E.fo));return k};
  function stop(){if(src){try{src.stop()}catch(e){}src=null}cancelAnimationFrame(raf);pb.textContent='▶'}
  function play(from){stop();if(from<E.a||from>=E.b-0.05)from=E.a;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume&&ac.resume()}catch(e){return}
    src=ac.createBufferSource();src.buffer=buf;gn=ac.createGain();src.connect(gn);gn.connect(ac.destination);const now=ac.currentTime,P=gn.gain;
    P.setValueAtTime(E.vol*env(from),now);const n=24;for(let j=1;j<=n;j++){const t=from+(E.b-from)*j/n;P.linearRampToValueAtTime(E.vol*env(t),now+(t-from))}
    src.start(now,from,E.b-from);t0=now;p0=from;pb.textContent='■';const me=src;src.onended=()=>{if(src===me){src=null;pb.textContent='▶';pos=E.a;draw()}};
    const tick=()=>{if(!src)return;pos=Math.min(E.b,p0+(ac.currentTime-t0));draw();raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)}
  function close(){stop();try{ac&&ac.close()}catch(e){}w.remove()}
  vs.oninput=()=>{E.vol=vs.value/100;sync();if(src)play(pos)};
  /* 指の操作: 端=トリム、□=フェード、それ以外=そこから再生 */
  let G=null;
  cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,W=r.width,H=r.height,X=t=>t/D*W,T=x=>Math.max(0,Math.min(D,x/W*D));
    const cand=[];if(y>H-34){cand.push(['fi',Math.abs(x-X(E.a+E.fi))],['fo',Math.abs(x-X(E.b-E.fo))])}cand.push(['a',Math.abs(x-X(E.a))],['b',Math.abs(x-X(E.b))]);
    const best=cand.filter(q=>q[1]<=22).sort((p,q)=>p[1]-q[1])[0];G={k:best?best[0]:'seek',T,id:e.pointerId};try{cv.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault();
    if(G.k==='seek'){pos=T(x);if(pos<E.a||pos>E.b)pos=Math.max(E.a,Math.min(E.b,pos));play(pos)}else stop();draw()});
  cv.addEventListener('pointermove',e=>{if(!G||e.pointerId!==G.id)return;const r=cv.getBoundingClientRect(),t=G.T(e.clientX-r.left);
    if(G.k==='a'){E.a=Math.max(0,Math.min(t,E.b-MIN));E.fi=Math.min(E.fi,E.b-E.a-E.fo)}
    else if(G.k==='b'){E.b=Math.min(D,Math.max(t,E.a+MIN));E.fo=Math.min(E.fo,E.b-E.a-E.fi)}
    else if(G.k==='fi')E.fi=Math.max(0,Math.min(t-E.a,E.b-E.a-E.fo));
    else if(G.k==='fo')E.fo=Math.max(0,Math.min(E.b-t,E.b-E.a-E.fi));
    else{pos=Math.max(E.a,Math.min(E.b,t));if(src)play(pos)}
    if(G.k!=='seek'){pos=Math.max(E.a,Math.min(E.b,pos));sync()}draw()});
  const up=e=>{if(G&&e.pointerId===G.id)G=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  sync();requestAnimationFrame(draw);
}
/* v639: BGMレーン長押し=ジャンルのアコーディオン。開くと曲。曲タップ=ここに置く(t が null の時=試し聞き)。▶=試し聞き 🗑=削除。ジャンル・曲は長押しで並べ替え */
window.seGlowCss=()=>seGlowCss();/* v1032: 字幕ページ(別のscript)からも使う。無いとSEの長押しの窓が空になっていた */function seGlowCss(){if(document.getElementById('t_glowCss'))return;const st=document.createElement('style');st.id='t_glowCss';st.textContent='@keyframes seGl{0%,100%{box-shadow:0 0 6px 1px var(--accent)}50%{box-shadow:0 0 18px 5px var(--accent)}}.stRow.seGlow{animation:seGl 1.2s ease-in-out infinite}.stRow.seRow{min-height:50px;margin:7px 0!important;padding:4px 12px!important;border:1px solid var(--btnl)!important;border-radius:10px!important;background:var(--btn)!important;color:var(--fg)}.stRow.seRow.on{border:2px solid var(--accent)!important;background:color-mix(in srgb,var(--accent) 16%,var(--btn))!important;color:var(--accent)}';document.head.appendChild(st)}
/* v1015: rep=入れ替えるBGMクリップ(設定窓の「曲」から)。見た目はSE一覧と同じ(使用中が光る・試し聞き中は枠が色付き) */
async function bgmAddDlg(t,rep){
  const put=t!=null||!!rep;if(put)_M.pausePreview();await bgmList();seGlowCss();
  if(rep){const c0=bgmL.find(x=>'bgm|'+x.id===rep.akey);if(c0){bgmOpen.clear();bgmOpen.add(c0.g)}}
  const M=bgmModal(rep?'BGMの曲を入れ替え':put?_M.fmt(t)+' にBGMを追加':'BGMの登録・削除');
  M.c.addEventListener('touchmove',e=>{if(bgmDragOn)e.preventDefault()},{passive:false});
  M.row(M.btn('フォルダを読み込む',()=>bgmPickDir(draw),'flex:1;font-size:14px'),M.btn('＋ ジャンル',()=>bgmAskName('新しいジャンルの名前',nm=>{if(bgmGen.includes(nm)){_M.flashSel('同じ名前のジャンルがあります');return}bgmGen.push(nm);bgmOpen.clear();bgmOpen.add(nm);bgmSave();draw()}),'flex:1;font-size:14px'));
  const tip=document.createElement('div');tip.textContent='ジャンルをタップ=開く・長押し=名前の変更・削除・曲をタップ=試し聞き'+(put?'(もう一度タップで決定)':'')+'・曲を長押し=編集(トリム・フェード・音量)・長押しして動かす=並べ替え(別のジャンルの上で離す=移す)';tip.style.cssText='font-size:12px;color:var(--muted);text-align:center';M.c.appendChild(tip);
  const box=document.createElement('div');box.id='bgmTree';box.style.cssText='display:flex;flex-direction:column;gap:6px';M.c.appendChild(box);
  function draw(){box.innerHTML='';const G=bgmG();
    if(!G.length){const p=document.createElement('div');p.textContent='まだ曲がありません。「フォルダを読み込む」でBGMフォルダを選ぶと、中のフォルダがジャンルになります。';p.style.cssText='font-size:13px;color:var(--muted);padding:8px 0';box.appendChild(p)}
    G.forEach(g=>{const S=bgmSongs(g),op=bgmOpen.has(g);
      const u=document.createElement('div');u.className='bgR';u.dataset.g=g;u.style.cssText='border:1px solid rgba(128,128,128,.4);border-radius:10px;background:var(--panel);display:flex;flex-direction:column';
      const h=M.btn((op?'▾ ':'▸ ')+g+'（'+S.length+'曲）',()=>{const o=!op;bgmOpen.clear();if(o)bgmOpen.add(g);draw()},'width:100%;text-align:left;font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap');
      u.appendChild(h);
      const gDel=()=>_M.cdlg('「'+g+'」と中の'+S.length+'曲を消しますか?',[['削除',()=>{for(const s of S)_M.idbDel('files','bgm|'+s.id).catch(()=>{});bgmL=bgmL.filter(y=>y.g!==g);bgmGen=bgmGen.filter(y=>y!==g);bgmOpen.delete(g);bgmSave();draw()}],['やめる']]);
      /* v836: フォルダを長押し(動かさずに離す)=名前の変更・削除 */
      const gMenu=()=>_M.cdlg(g,[['名前を変える',()=>bgmAskName('「'+g+'」の新しい名前',nm=>{if(nm===g)return;if(bgmGen.includes(nm)){_M.flashSel('同じ名前のジャンルがあります');return}bgmRenameG(g,nm);draw();_M.flashSel('「'+nm+'」に変えました')},g)],['削除',gDel],['やめる']]);
      bgmDrag(h,u,box,(a,b)=>{const x=bgmGen.splice(a,1)[0];bgmGen.splice(b,0,x);bgmSave();draw()},null,null,gMenu);
      if(op){const sb=document.createElement('div');sb.style.cssText='display:flex;flex-direction:column;gap:4px;padding:4px 6px 8px 14px';
        S.forEach(s=>{const r=document.createElement('div');r.className='bgR';r.style.cssText='display:flex;gap:6px;align-items:center;background:var(--panel)';
          /* v839: タイトルをタップ=ボタンの色が変わって曲が流れる・下にシークバーと「もう一度タップで決定」。もう一度タップ=決定(置く)。▶は無し */
          const on=!!(bgmAu&&bgmAu._id===s.id);
          const nm=M.btn(bgmName(s.n)+(s.ed?' ✂':''),()=>{if(on){if(rep){M.close();bgmRep(rep,s)}else if(put){M.close();bgmAdd(g,t,s.id)}else{bgmPlay(s,draw)}}else bgmPlay(s,draw)},'width:100%;min-width:0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0!important');
          nm.classList.add('stRow','seRow');if(on)nm.classList.add('on');if(rep&&'bgm|'+s.id===rep.akey)nm.classList.add('seGlow');
          const col=document.createElement('div');col.style.cssText='flex:1;min-width:0;display:flex;flex-direction:column;gap:3px';col.appendChild(nm);
          if(on){if(put){const nt=document.createElement('div');nt.textContent='※もう一度タップで決定';nt.style.cssText='font-size:11px;color:var(--muted);padding-left:4px';col.appendChild(nt)}
            const rg=document.createElement('input');rg.type='range';rg.min=0;rg.max=1000;rg.value=0;rg.style.cssText='width:100%;min-height:28px;margin:0';rg.setAttribute('aria-label','再生位置');
            const au=bgmAu,sync=()=>{if(!rg.isConnected||bgmAu!==au)return;const A=au._a||0,B=au._b||au.duration;if(!rg._d&&B>A)rg.value=Math.round(Math.max(0,Math.min(1,(au.currentTime-A)/(B-A)))*1000)};
            au.ontimeupdate=sync;au.onloadedmetadata=sync;sync();
            rg.addEventListener('pointerdown',()=>{rg._d=1});['pointerup','pointercancel'].forEach(k=>rg.addEventListener(k,()=>{rg._d=0}));
            rg.oninput=()=>{const A=au._a||0,B=au._b||au.duration;if(B>A)au.currentTime=A+rg.value/1000*(B-A)};col.appendChild(rg)}
          const del=M.btn('🗑',()=>_M.cdlg('「'+bgmName(s.n)+'」を消しますか?',[['削除',()=>{bgmL=bgmL.filter(y=>y!==s);bgmSave();_M.idbDel('files','bgm|'+s.id).catch(()=>{});draw()}],['やめる']]),'width:44px;min-height:44px;padding:0;color:var(--warn)');
          r.append(col,del);sb.appendChild(r);
          bgmDrag(nm,r,sb,(a,b)=>{const L=bgmSongs(g),x=L.splice(a,1)[0];L.splice(b,0,x);bgmL=bgmL.filter(y=>y.g!==g).concat(L);bgmSave();draw()},g2=>{bgmL=bgmL.filter(y=>y!==s);s.g=g2;bgmL.push(s);bgmSave();draw();_M.flashSel('「'+bgmName(s.n)+'」を「'+g2+'」に移しました')},g,()=>bgmEdit(s,draw))});
        const ft=document.createElement('div');ft.style.cssText='display:flex;gap:6px';
        ft.append(M.btn('＋ 曲を追加',()=>bgmPickFiles(g,draw),'flex:1;font-size:13px;min-height:44px'),
          M.btn('ジャンルを消す',gDel,'flex:1;font-size:13px;min-height:44px;color:var(--warn);background:transparent'));
        sb.appendChild(ft);u.appendChild(sb)}
      box.appendChild(u)})}
  draw();setTimeout(()=>{try{const e=box.querySelector('.seGlow');e&&e.scrollIntoView({block:'center'})}catch(_){}},60);
  M.c.appendChild(M.btn('閉じる',M.close,'background:transparent'));
}
/* v1015: BGMクリップの曲を入れ替える(位置・長さ・音の設定はそのまま) */
async function bgmRep(it,s){
  if('bgm|'+s.id===it.akey){_M.itemIns(it);return}
  _M.pushHist();it.g=s.g;it.akey='bgm|'+s.id;it.off=0;bgmEdIt(it,s);delete it.nmG;it.nm=false;it.text=bgmText(it);_M.selItem=it;_M.actLane=6;
  await _M.ensureNar(it.akey);_M.renderLanes();_M.flashSel('♪ '+bgmName(s.n));_M.itemIns(it)}
function bgmAdd(g,t,sid){
  const songs=bgmSongs(g);if(!songs.length)return;const s0=songs.find(x=>x.id===sid)||songs[0];
  const all=(_M.cview&&_M.cR&&_M.cIdx(_M.cview)>=0)?_M.cR[_M.cIdx(_M.cview)].b:_M.total();let start=Math.max(0,Math.min(t,all-0.5));
  const same=_M.items.filter(o=>o.lane===6).sort((a,b)=>a.start-b.start);
  for(const o of same){if(start>=o.start-1e-6&&start<o.end-1e-6)start=o.end}
  let end=all;for(const o of same){if(o.start>=start-1e-6&&o.start<end)end=o.start}
  if(end-start<0.5){_M.flashSel('ここには置けません');return}
  _M.pushHist();
  const it={id:_M.itemId++,lane:6,start,end,g,akey:'bgm|'+s0.id,off:0,vol:_M.tltB(),fi:0,fo:0,cut:2,cn:_M.cview||null};bgmEdIt(it,s0)/* v842: 編集した曲はその状態で */;it.text=bgmText(it);
  _M.items.push(it);_M.selItem=it;_M.actLane=6;
  _M.ensureNar(it.akey).then(()=>_M.renderLanes());_M.renderLanes();_M.seekGlobal(start+0.01);
  _M.flashSel('タップ=次の曲 / ダブルタップ=音量など');
}
async function bgmNext(it){
  await bgmList();const songs=bgmSongs(it.g);
  if(!songs.length){_M.flashSel('「'+it.g+'」に曲が登録されていません');return}
  const k=(songs.findIndex(x=>'bgm|'+x.id===it.akey)+1)%songs.length;
  const was=_M.playing;if(was)_M.pausePreview();
  _M.pushHist();it.akey='bgm|'+songs[k].id;it.off=0;bgmEdIt(it,songs[k]);it.text=bgmText(it);_M.selItem=it;_M.actLane=6;
  await _M.ensureNar(it.akey);_M.renderLanes();
  _M.flashSel('♪ '+bgmName(songs[k].n)+'（'+(k+1)+'/'+songs.length+'）');
  if(was)_M.togglePlay();
}
/* v639: 登録・削除は長押しと同じ画面(曲タップ=試し聞き) */
function bgmManage(){bgmAddDlg(null)}
function bgmLaneLP(ln){
  ln.addEventListener('pointerdown',e=>{
    if(e.target!==ln||_M.multiMode||_M.roLane(6))return;/* v1001: 🧲の目印(←↔→)が出ている時の長押しは長さを変えるスライド。曲の窓は出さない */if(_M.tlJG||window.tlJB)return;const id=e.pointerId,sx=e.clientX,sy=e.clientY;let fired=false;
    const t=Math.max(0,(e.clientX-_M.$('cv').getBoundingClientRect().left)/_M.pps);
    const tm=setTimeout(()=>{fired=true;_M.buzz();ln.style.background='rgba(61,125,46,.2)'},450);
    const mv=ev=>{if(ev.pointerId===id&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>8){fired=false;fin()}};/* v1001: 長押しの後に指を動かしたら窓は出さない */
    const up=ev=>{if(ev.pointerId===id)fin()};
    function fin(){clearTimeout(tm);ln.style.background='';removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',up,true);
      if(!fired||_M.pinchUsed||window.tlJB)return;
      {const kill=ev=>{ev.stopPropagation();ev.preventDefault()};addEventListener('click',kill,true);setTimeout(()=>removeEventListener('click',kill,true),500)}
      setTimeout(()=>bgmAddDlg(t),60)}
    addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
  });
}
/* v639: idbGet などが出来上がってから読む(前は起動直後に読めず、登録した曲が出なかった) */
setTimeout(()=>bgmList(),0);
return{bgmAddDlg,bgmCut,bgmFi,bgmFo,bgmG,bgmLaneLP,bgmList,bgmNext,bgmSongs,bgmTapT,bgmText,bgmV}};
