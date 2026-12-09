/* v1085: 部品分け 本体から切り出し — コーナーの設定(種類ごとのコーナー・初期設定・OP/ED)(tools/extract-part.js で作った)。
   window.BKCorner(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKCorner=function(_M){
const TCOL=['#2c5fd8','#d9731a','#12867a','#7a3fd0','#c2395f'];
const TLT_B={diy:{n:'DIY',d:'冒頭 / 説明 / 作業 / ED'},tv:{n:'旅',d:'企画説明 / OP / 本編 / まとめ / ED',ch:'garakuta'},doc:{n:'ドキュメンタリー',d:'冒頭 / 出発 / 走行中 / 宿・まとめ / ED'}};
const CHS=[['','いつもの'],['bandana','バンダナ'],['plate','看板'],['garakuta','我楽苦多 黒'],['gk3d','我楽苦多 白立体']];
function tltDefC(name,ch){return{name:name||'コーナー',col:'',ch:ch!==false,head:{on:false,text:name||'',dur:4},bgm:{g:'',vol:30,fi:0,fo:0},se:'',tr:{k:'none',d:1}}}
function tltDef(ty){const b=TLT_B[ty]||{n:'新しい種類',d:''},cd=_M.CDEF[ty]||[['冒頭',1],['本編',1],['ED',1]];
  return{n:b.n,d:b.d,ch:b.ch||'',corners:cd.map(([nm,ch])=>tltDefC(nm,!!ch)),op:null,ed:null,wm:null,
    sub:{maxc:18,pt:null},nar:{sp:0.2,duck:0},init:{vvol:100,bvol:30,br:0,ct:0,sa:0,tail:0},ex:{on:false,h:1080,br:8,fps:30},post:{title:'',desc:'',tags:''},thumb:{text:''}}}
function tltFix(ty,t){const d=tltDef(ty);t=t||{};const o={...d,...t};['sub','nar','init','ex','post','thumb'].forEach(k=>o[k]={...d[k],...(t[k]||{})});
  o.corners=(Array.isArray(t.corners)&&t.corners.length?t.corners:d.corners).map(c=>{const z=tltDefC(c.name);return{...z,...c,head:{...z.head,...(c.head||{})},bgm:{...z.bgm,...(c.bgm||{})},tr:{...z.tr,...(c.tr||{})}}});return o}
function tltLoad(){let s=null;try{s=JSON.parse(localStorage.getItem('tlt')||'null')}catch(e){}
  if(!s||!Array.isArray(s.order)||!s.order.length)s={order:['diy','tv','doc'],ty:{}};
  s.order=s.order.filter((k,i,a)=>a.indexOf(k)===i);const ty={};s.order.forEach(k=>ty[k]=tltFix(k,(s.ty||{})[k]));s.ty=ty;_M.TLT=s;tltSync()}
function tltStore(S){try{localStorage.setItem('tlt',JSON.stringify(S))}catch(e){_M.cdlg('保存できませんでした（容量がいっぱいの可能性があります。透かし画像を小さくしてください）',[['閉じる']]);return false}_M.TLT=JSON.parse(JSON.stringify(S));tltSync();return true}
function tltNow(){return _M.TLT&&_M.tpl&&_M.TLT.ty[_M.tpl]||null}

function tltSync(){if(!_M.TLT)return;_M.TLT.order.forEach(k=>{if(!_M.TPL[k])_M.TPL[k]={l3:'見出1',tag:'見出1'};_M.TPL[k].n=_M.TLT.ty[k].n});
  const row=_M.$('typeRow');if(!row)return;row.querySelectorAll('button').forEach(b=>b.remove());
  _M.TLT.order.forEach(k=>{const b=document.createElement('button');b.dataset.ty=k;b.textContent=_M.TLT.ty[k].n;b.onclick=()=>_M.setType(k);_M.tyBind(b);row.appendChild(b)});
  if(_M.tpl&&!_M.TLT.order.includes(_M.tpl)&&_M.TPL[_M.tpl]){const b=document.createElement('button');b.dataset.ty=_M.tpl;b.textContent=_M.TPL[_M.tpl].n||_M.tpl;row.appendChild(b)}
  _M.syncTypeRow()}
/* 動画の音量・BGMの音量・色の初期値 */
const tltV=()=>{const T=tltNow();return T?(+T.init.vvol||0)/100:1};
const tltB=()=>{const T=tltNow();return T?(+T.init.bvol||0)/100:0.3};
const tltCol=()=>{const T=tltNow();if(!T)return null;const i=T.init;return(i.br||i.ct||i.sa)?{br:+i.br||0,ct:+i.ct||0,sa:+i.sa||0}:null};
/* 透かし画像 */
let wmIm=null,wmSrc='';
function wmGet(src){if(wmSrc!==src){wmSrc=src;wmIm=new Image();wmIm.onload=()=>{try{window._tlRedraw&&window._tlRedraw()}catch(e){}};wmIm.src=src}return wmIm&&wmIm.complete&&wmIm.naturalWidth?wmIm:null}
function tltOver(g,W,H,t,inBk){
  const T=tltNow();const m=T&&T.wm;
  if(m&&m.img&&!inBk){const im=wmGet(m.img);if(im){const w=W*(+m.size||15)/100,h=w*im.naturalHeight/im.naturalWidth,p=W*0.025,P=m.pos||'tr';
    g.save();g.globalAlpha=Math.max(0,Math.min(1,(+m.op||60)/100));g.drawImage(im,P[1]==='l'?p:W-p-w,P[0]==='t'?p:H-p-h,w,h);g.restore()}}
  /* コーナーの頭のトランジション(黒・白で溶ける) */
  if(_M.corners.length){const R=_M.cR||_M.cTimes();_M.corners.forEach((c,i)=>{if(!c.tr||!R[i]||R[i].b-R[i].a<=0.01)return;const h=Math.max(0.1,+c.tr.d||1)/2,x=R[i].a,dt=t-x;
    if(dt>h||dt<(x<0.01?0:-h))return;const al=1-Math.abs(dt)/h;if(al<=0)return;g.save();g.globalAlpha=Math.min(1,al);g.fillStyle=c.tr.k==='white'?'#fff':'#000';g.fillRect(0,0,W,H);g.restore()})}}
/* コーナーの頭の効果音(字幕ページのSEと同じ鳴らし方) */

/* ナレーションの間(BGMを下げる所) */
function narSpans(){const L=_M.items.filter(o=>o.lane===5&&!o.m).map(o=>[o.start,o.end]).concat((window.subTLNar?window.subTLNar():[]).map(n=>[n.a,n.a+n.dur])).sort((a,b)=>a[0]-b[0]);
  const out=[];L.forEach(s=>{const l=out[out.length-1];if(l&&s[0]<=l[1]+0.6)l[1]=Math.max(l[1],s[1]);else out.push([s[0],s[1]])});return out}
/* OP・ED動画をクリップにする */
const tltK=c=>{const m=/^tlt\|(op|ed)\|/.exec(c&&c.key||'');return m?m[1]:null};
function tltClip(blob,m){return{id:_M.nextId++,key:m.key,name:m.name,file:blob,url:URL.createObjectURL(blob),d:m.d,w:m.w,h:m.h,meta:{}}}
/* 初めてタイムラインを開いた時に1回だけ、その種類のテンプレートを入れる */
let tltDone=false;
async function tltApply(){tltDone=true;const T=tltNow();if(!T||!_M.segs.length)return;
  try{
  if(T.sub.pt)try{_M.ptApply(T.sub.pt)}catch(e){}
  _M.tailPad=+T.init.tail||0;
  if(T.ex.on){try{localStorage.setItem('xset_main',JSON.stringify({h:+T.ex.h,br:+T.ex.br,fps:+T.ex.fps}))}catch(e){}try{_M.$('export').innerHTML='書き出す<br><small style="font-size:11px;opacity:.8">'+_M.xLab('main')+'（長押しで設定）</small>'}catch(e){}}
  for(const k of ['op','ed']){const m=T[k];if(!m||!m.key||_M.clips.some(c=>tltK(c)===k))continue;
    let rec=null;try{rec=await _M.idbGet('files',m.key)}catch(e){}if(!rec||!rec.blob)continue;
    const c=tltClip(rec.blob,m);
    if(k==='op'){_M.clips.unshift(c);_M.segs.unshift({clip:c,start:0,end:c.d,cn:_M.corners[0]&&_M.corners[0].id})}
    else{_M.clips.push(c);_M.segs.push({clip:c,start:0,end:c.d,cn:_M.corners.length?_M.corners[_M.corners.length-1].id:undefined})}}
  try{await _M.bgmList()}catch(e){}
  _M.cornerSync();const R=_M.cR||[];
  _M.corners.forEach((c,i)=>{const t=T.corners[i];if(!t)return;c.ch=!!t.ch;c.se=t.se||'';c.tr=t.tr&&t.tr.k!=='none'?{k:t.tr.k,d:+t.tr.d||1}:null;const r=R[i]||{a:0,b:0};
    if(t.head&&t.head.on&&t.head.text)_M.items.push({id:_M.itemId++,lane:2,start:r.a,end:r.a+Math.max(0.5,+t.head.dur||4),text:t.head.text,sample:false,style:'',tag:_M.TPL[_M.tpl].tag,cn:c.id});
    if(t.bgm&&t.bgm.g&&r.b-r.a>0.5){const songs=_M.bgmSongs(t.bgm.g);if(songs.length){const it={id:_M.itemId++,lane:6,start:r.a,end:r.b,g:t.bgm.g,akey:'bgm|'+songs[0].id,off:0,vol:(+t.bgm.vol||0)/100,fi:+t.bgm.fi||0,fo:+t.bgm.fo||0,cut:2,cn:c.id};it.text=_M.bgmText(it);_M.items.push(it);_M.ensureNar(it.akey).then(()=>{try{_M.renderLanes()}catch(e){}})}}});
  }catch(e){console.warn('tltApply',e)}
  _M.sortSegs();_M.resetOut();_M.cornerSync();_M.normalize();_M.renderSegs();_M.renderLanes();_M.renderPreview();
}
/* ===== 編集ページ ===== */
function tltAsk(title,val,after){const w=document.createElement('div');w.className='cdlg';const c=document.createElement('div');
  const p=document.createElement('p');p.textContent=title;c.appendChild(p);
  const i=document.createElement('input');i.type='text';i.value=val||'';i.style.cssText='font-size:16px;padding:12px;width:100%;box-sizing:border-box;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg)';c.appendChild(i);
  const t0=Date.now();const ok=document.createElement('button');ok.className='primary';ok.textContent='保存';ok.onclick=()=>{const n=i.value.trim();if(!n||Date.now()-t0<300)return;w.remove();after(n)};
  const cl=document.createElement('button');cl.textContent='やめる';cl.onclick=()=>w.remove();c.append(ok,cl);w.appendChild(c);document.body.appendChild(w);setTimeout(()=>i.focus(),50)}
function tltPickFile(acc,fn){const i=document.createElement('input');i.type='file';i.accept=acc;i.style.display='none';document.body.appendChild(i);i.onchange=()=>{const f=i.files[0];i.remove();if(f)fn(f)};i.click()}
let tltOpenSec=-1;
function tltOpen(){if(!_M.TLT)tltLoad();
  let E=JSON.parse(JSON.stringify(_M.TLT)),U=[],dirty=false,cty=E.order.includes(_M.tpl)?_M.tpl:E.order[0],cc=0;
  let sc=_M.$('tltSc');if(sc)sc.remove();sc=document.createElement('div');sc.id='tltSc';sc.className='tpg';
  sc.innerHTML='<div class="hd"><b>タイムラインテンプレート編集</b><button id="tltX" aria-label="閉じる">✕</button></div><div class="tys" id="tltTys"></div><div class="bd" id="tltBd"></div>'+
    '<div class="ft"><button id="tltUndo">元に戻す</button><button id="tltRst">初期状態に戻す</button><button id="tltSave" class="sv">保存</button></div>';
  document.body.appendChild(sc);
  const T=()=>E.ty[cty];
  const ch=fn=>{U.push(JSON.stringify(E));if(U.length>60)U.shift();fn();dirty=true;draw()};
  const el=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.className=css;if(txt!=null)e.textContent=txt;return e};
  const close=()=>{sc.remove();try{if(!_M.$('s2').hidden)_M.renderLanes()}catch(e){}};
  _M.$('tltX').onclick=()=>{if(dirty)_M.cdlg('保存していない変更があります',[['保存して閉じる',()=>{if(tltStore(E))close()}],['保存しないで閉じる',close,'warn'],['戻る']]);else close()};
  _M.$('tltUndo').onclick=()=>{if(!U.length){_M.flashSel('これ以上戻せません');return}E=JSON.parse(U.pop());if(!E.order.includes(cty))cty=E.order[0];dirty=true;draw()};
  _M.$('tltRst').onclick=()=>_M.cdlg('「'+T().n+'」を初期状態に戻しますか?',[['戻す',()=>ch(()=>{const n=TLT_B[cty]?null:T().n;E.ty[cty]=tltDef(cty);if(n)E.ty[cty].n=n}),'warn'],['やめる']]);
  _M.$('tltSave').onclick=()=>{if(tltStore(E)){dirty=false;_M.flashSel('保存しました（次に作る動画から使われます）');draw()}};
  /* 行: ラベル | 中身 */
  const row=(box,lb,...els)=>{const r=el('div','r');r.appendChild(el('span','lb',lb));els.forEach(e=>r.appendChild(e));box.appendChild(r);return r};
  const inp=(v,set,ph)=>{const i=el('input');i.type='text';i.value=v||'';if(ph)i.placeholder=ph;i.onchange=()=>ch(()=>set(i.value));return i};
  const sel=(opts,v,set)=>{const s=el('select');opts.forEach(([k,t])=>{const o=el('option',null,t);o.value=String(k);s.appendChild(o)});s.value=String(v);s.onchange=()=>ch(()=>set(s.value));return s};
  const tog=(on,set,a,b)=>{const t=el('button','tg'+(on?' on':''),on?(a||'あり'):(b||'なし'));t.onclick=()=>ch(()=>set(!on));return t};
  /* スライダー行: ラベル | スライダー | 値 | ↺ */
  const sld=(box,lb,v,mn,mx,st,def,set,fmt)=>{const r=el('div','r s');r.appendChild(el('span','lb',lb));const i=el('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=v;
    const o=el('span','v',fmt?fmt(+v):String(v));i.oninput=()=>{o.textContent=fmt?fmt(+i.value):i.value};i.onchange=()=>ch(()=>set(+i.value));
    const z=el('button','rs','↺');z.onclick=()=>ch(()=>set(def));r.append(i,o,z);box.appendChild(r);return r};
  const btn=(t,f,cls)=>{const b=el('button',cls||null,t);b.onclick=f;return b};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function draw(){
    const tys=_M.$('tltTys');tys.innerHTML='';
    E.order.forEach(k=>{const b=btn(E.ty[k].n,()=>{cty=k;cc=0;draw()},k===cty?'on':'');tys.appendChild(b)});
    tys.appendChild(btn('＋種類を追加',()=>tltAsk('新しい種類の名前','',n=>ch(()=>{const k='u'+Date.now().toString(36);E.ty[k]=tltFix(k,{n});E.order.push(k);cty=k;cc=0}))));
    const bd=_M.$('tltBd'),st=bd.scrollTop;bd.innerHTML='';const t=T(),D=tltDef(cty);if(cc>=t.corners.length)cc=0;
    const secs=[];const sec=(name,chg,fill)=>secs.push([name,chg,fill]);
    sec('種類',t.n!==D.n||t.d!==D.d,b=>{
      row(b,'名前',inp(t.n,v=>{t.n=v.trim()||t.n}));
      row(b,'説明',inp(t.d,v=>{t.d=v},'例: 冒頭 / 本編 / ED'));
      const i=E.order.indexOf(cty);
      row(b,'並び順',btn('◀ 前へ',()=>ch(()=>{if(i>0){E.order.splice(i,1);E.order.splice(i-1,0,cty)}})),btn('後ろへ ▶',()=>ch(()=>{if(i<E.order.length-1){E.order.splice(i,1);E.order.splice(i+1,0,cty)}})));
      row(b,'',btn('複製',()=>ch(()=>{const k='u'+Date.now().toString(36);E.ty[k]=JSON.parse(JSON.stringify(t));E.ty[k].n=t.n+'のコピー';E.order.splice(i+1,0,k);cty=k})),
        btn('この種類を削除',()=>{if(E.order.length<2){_M.cdlg('種類は1つ以上必要です',[['閉じる']]);return}_M.cdlg('「'+t.n+'」を削除しますか?',[['削除',()=>ch(()=>{E.order.splice(i,1);delete E.ty[cty];cty=E.order[Math.max(0,i-1)]}),'warn'],['やめる']])},'warn'))});
    sec('コーナー',!same(t.corners.map(c=>[c.name,c.col]),D.corners.map(c=>[c.name,c.col])),b=>{
      t.corners.forEach((c,i)=>{const r=el('div','r cn');
        const up=btn('▲',()=>ch(()=>{if(i>0)t.corners.splice(i-1,0,t.corners.splice(i,1)[0])}),'sm'),dn=btn('▼',()=>ch(()=>{if(i<t.corners.length-1)t.corners.splice(i+1,0,t.corners.splice(i,1)[0])}),'sm');
        const nm=inp(c.name,v=>{const o=c.name;c.name=v.trim()||o;if(c.head.text===o)c.head.text=c.name});
        const co=el('input');co.type='color';co.value=c.col||TCOL[i%5];co.onchange=()=>ch(()=>{c.col=co.value});
        const x=btn('🗑',()=>{if(t.corners.length<2){_M.cdlg('コーナーは1つ以上必要です',[['閉じる']]);return}ch(()=>t.corners.splice(i,1))},'sm');
        r.append(up,dn,nm,co,x);b.appendChild(r)});
      b.appendChild(btn('＋コーナーを追加',()=>ch(()=>t.corners.push(tltDefC('コーナー'+(t.corners.length+1)))),'wide'))});
    sec('自動で入るもの',!!(t.op||t.ed||t.wm||t.ch!==D.ch||!same(t.corners.map(c=>[c.head,c.bgm,c.se,c.tr,c.ch]),D.corners.map(c=>[c.head,c.bgm,c.se,c.tr,c.ch]))),b=>{
      ['op','ed'].forEach(k=>{const m=t[k];row(b,k==='op'?'オープニング動画':'エンディング動画',el('span','nm',m?m.name:'なし'),btn(m?'変える':'選ぶ',()=>tltPickFile('video/*',f=>{const u=URL.createObjectURL(f),v=document.createElement('video');v.preload='metadata';
        v.onloadedmetadata=async()=>{const key='tlt|'+k+'|'+cty+'|'+Date.now().toString(36);try{await _M.idbPut('files',key,{blob:f})}catch(e){_M.cdlg('保存できませんでした',[['閉じる']]);return}URL.revokeObjectURL(u);ch(()=>{t[k]={key,name:f.name,d:v.duration,w:v.videoWidth,h:v.videoHeight}})};
        v.onerror=()=>_M.cdlg('この動画は読み込めません',[['閉じる']]);v.src=u})),m?btn('外す',()=>ch(()=>{t[k]=null})):el('span'))});
      row(b,'CHロゴの種類',sel(CHS,t.ch||'',v=>{t.ch=v}));
      const w=t.wm;row(b,'透かし画像',el('span','nm',w?'あり':'なし'),btn(w?'変える':'選ぶ',()=>tltPickFile('image/*',f=>{const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const k=Math.min(1,512/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(u);const img=cv.toDataURL('image/png');ch(()=>{t.wm={img,pos:(w&&w.pos)||'tr',size:(w&&w.size)||15,op:(w&&w.op)||60}})};im.src=u})),w?btn('外す',()=>ch(()=>{t.wm=null})):el('span'));
      if(w){row(b,'透かしの位置',sel([['tr','右上'],['tl','左上'],['br','右下'],['bl','左下']],w.pos,v=>{w.pos=v}));
        sld(b,'透かしの大きさ',w.size,5,40,1,15,v=>{w.size=v},v=>v+'%');sld(b,'透かしの濃さ',w.op,10,100,5,60,v=>{w.op=v},v=>v+'%')}
      b.appendChild(el('div','sub','コーナーごと'));
      const cs=el('div','cc');t.corners.forEach((c,i)=>cs.appendChild(btn(c.name,()=>{cc=i;draw()},i===cc?'on':'')));b.appendChild(cs);
      const c=t.corners[cc];
      row(b,'見出し',tog(c.head.on,v=>{c.head.on=v},'置く','置かない'));
      if(c.head.on){row(b,'見出しの文言',inp(c.head.text,v=>{c.head.text=v}));sld(b,'見出しの長さ',c.head.dur,1,15,0.5,4,v=>{c.head.dur=v},v=>v+'秒')}
      row(b,'BGM',sel([['','なし']].concat(_M.bgmG().concat(c.bgm.g&&!_M.bgmG().includes(c.bgm.g)?[c.bgm.g]:[]).map(g=>[g,g])),c.bgm.g,v=>{c.bgm.g=v}));
      if(c.bgm.g){sld(b,'BGMの音量',c.bgm.vol,0,100,1,30,v=>{c.bgm.vol=v},v=>v+'%');sld(b,'フェードイン',c.bgm.fi,0,10,0.5,0,v=>{c.bgm.fi=v},v=>v+'秒');sld(b,'フェードアウト',c.bgm.fo,0,10,0.5,0,v=>{c.bgm.fo=v},v=>v+'秒')}
      const SEs=(window.seAll?window.seAll():[]);row(b,'効果音（頭で鳴らす）',sel([['','なし']].concat(SEs.map(s=>[s.id,s.n])),c.se||'',v=>{c.se=v}));
      row(b,'トランジション',sel([['none','なし'],['black','黒でつなぐ'],['white','白でつなぐ']],c.tr.k,v=>{c.tr.k=v}));
      if(c.tr.k!=='none')sld(b,'トランジションの長さ',c.tr.d,0.2,3,0.1,1,v=>{c.tr.d=v},v=>v.toFixed(1)+'秒');
      row(b,'CHロゴ',tog(c.ch,v=>{c.ch=v},'出す','出さない'))});
    /* v471: 「字幕・ナレーション」はテキストテンプレート編集の字幕タブへ移動(ptSubNar) */
    sec('映像・音の初期値',!same(t.init,D.init),b=>{const I=t.init;
      sld(b,'動画の音量',I.vvol,0,200,5,100,v=>{I.vvol=v},v=>v+'%');sld(b,'BGMの音量',I.bvol,0,100,1,30,v=>{I.bvol=v},v=>v+'%');
      sld(b,'明るさ',I.br,-100,100,1,0,v=>{I.br=v});sld(b,'コントラスト',I.ct,-100,100,1,0,v=>{I.ct=v});sld(b,'彩度',I.sa,-100,100,1,0,v=>{I.sa=v});
      sld(b,'最後の余白',I.tail,0,10,0.5,0,v=>{I.tail=v},v=>v+'秒')});
    sec('書き出し・投稿',!same([t.ex,t.post,t.thumb],[D.ex,D.post,D.thumb]),b=>{const X=t.ex,P=t.post;
      row(b,'画質を決める',tog(X.on,v=>{X.on=v},'決める','いつもの'));
      if(X.on){row(b,'解像度',sel(_M.XRES.map(r=>[r[0],r[0]+'p']),X.h,v=>{X.h=+v}));row(b,'ビットレート',sel(_M.XBR.map(r=>[r,r+' Mbps']),X.br,v=>{X.br=+v}));row(b,'フレームレート',sel(_M.XFP.map(r=>[r,r+' fps']),X.fps,v=>{X.fps=+v}))}
      row(b,'タイトルのお手本',inp(P.title,v=>{P.title=v},'例: 【北海道】〇〇してみた｜〇〇編'));
      const ta=el('textarea');ta.rows=5;ta.value=P.desc;ta.placeholder='概要欄テンプレート（空なら投稿ページの設定）';ta.onchange=()=>ch(()=>{P.desc=ta.value});row(b,'概要欄テンプレート',ta);
      const tg=el('textarea');tg.rows=2;tg.value=P.tags;tg.placeholder='毎回入れるハッシュタグ（空なら投稿ページの設定）';tg.onchange=()=>ch(()=>{P.tags=tg.value});row(b,'毎回入れるタグ',tg);
      row(b,'サムネの文字',inp(t.thumb.text,v=>{t.thumb.text=v},'サムネ作成ができたら使います'))});
    sec('ファイル（引っ越し用）',false,b=>{row(b,'',btn('ファイルに書き出す',()=>tltExport(cty,t)),btn('ファイルから読み込む',()=>tltImport(m=>ch(()=>{const k=E.ty[m.ty]?'u'+Date.now().toString(36):m.ty;E.ty[k]=tltFix(k,m.t);if(!E.order.includes(k))E.order.push(k);cty=k}))))});
    secs.forEach(([name,chg,fill],k)=>{const h=el('button','sh'+(k===tltOpenSec?' op':''));h.innerHTML='<i class="dot'+(chg?' ch':'')+'"></i><span></span><i class="ar">'+(k===tltOpenSec?'▾':'▸')+'</i>';h.children[1].textContent=name;
      h.onclick=()=>{tltOpenSec=tltOpenSec===k?-1:k;draw()};bd.appendChild(h);if(k===tltOpenSec){const box=el('div','sb');fill(box);bd.appendChild(box)}});
    bd.scrollTop=st;_M.$('tltUndo').disabled=!U.length;_M.$('tltSave').classList.toggle('dirty',dirty)}
  draw()}
async function tltExport(ty,t){
  const ents=[],bl=[];for(const k of ['op','ed']){const m=t[k];if(!m)continue;try{const r=await _M.idbGet('files',m.key);if(r&&r.blob){bl.push({k,n:'d/'+ents.length});ents.push({name:'d/'+ents.length,data:r.blob})}}catch(e){}}
  ents.unshift({name:'tlt.json',data:new Blob([JSON.stringify({bktlt:1,ty,t,bl})])});
  const out=await _M.zMake(ents,(d,T)=>_M.flashSel('ファイルを作っています… '+Math.round(d/Math.max(1,T)*100)+'%'));
  const name='爆速タイムラインテンプレ('+t.n.replace(/[\\/:*?"<>|]+/g,'_')+').zip';
  if(!_M._export.dl){_M.cdlg('この画面ではファイルを保存できません。\nChromeでアプリを開いてください',[['閉じる']]);return}
  try{await _M._export.dl.save({filename:name,data:out});_M.flashSel('ダウンロードに保存しました: '+name)}catch(e){const c=e&&e.code;if(c==='declined'){_M.flashSel('やめました');return}_M.cdlg('保存できませんでした: '+(c||'')+' '+(e&&e.message||''),[['閉じる']])}}
function tltImport(after){tltPickFile('.zip,application/zip',async f=>{try{const z=await _M.zRead(f);if(!z['tlt.json'])throw new Error('タイムラインテンプレートのファイルではありません');
  const m=JSON.parse(await z['tlt.json'].text());for(const b of (m.bl||[])){const d=z[b.n];if(!d||!m.t[b.k])continue;const key='tlt|'+b.k+'|'+m.ty+'|'+Date.now().toString(36);await _M.idbPut('files',key,{blob:new Blob([d],{type:'video/mp4'})});m.t[b.k].key=key}
  after(m);_M.flashSel('「'+m.t.n+'」を読み込みました（保存を押すと使えます）')}catch(e){_M.cdlg('読み込めませんでした: '+(e&&e.message||e),[['閉じる']])}})}


/* 元の場所で動く文(本体が _corner.$run() で呼ぶ) */
function $run(){
window.tltNowG=()=>tltNow();
window.tltSeList=()=>{if(!_M.corners.length)return[];const R=_M.cR||_M.cTimes();return _M.corners.map((c,i)=>c.se&&R[i]&&R[i].b-R[i].a>0.01?{a:R[i].a+0.001,se:c.se}:null).filter(Boolean)};
window.tltOpen=tltOpen;
tltLoad();
}
return{narSpans,tltApply,tltB,tltCol,tltK,tltLoad,tltNow,tltOver,tltStore,tltV,$run,get tltDone(){return tltDone},set tltDone(v){tltDone=v}}};
