/* v1107: 部品分け 本体から切り出し — タイムラインテンプレート(tools/extract-part.js で作った)。
   window.BKTlt(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKTlt=function(_M){
/* ===== v377: タイムラインテンプレート(動画の種類ごと)。保存先 localStorage 'tlt'。OP/ED動画は files 'tlt|op|…' 'tlt|ed|…' ===== */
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
async function tltApply(){_M.tltDone=true;const T=tltNow();if(!T||!_M.segs.length)return;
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
/* 元の場所で動く文(本体が _tlt.$run() で呼ぶ) */
function $run(){
window.tltNowG=()=>tltNow();
window.tltSeList=()=>{if(!_M.corners.length)return[];const R=_M.cR||_M.cTimes();return _M.corners.map((c,i)=>c.se&&R[i]&&R[i].b-R[i].a>0.01?{a:R[i].a+0.001,se:c.se}:null).filter(Boolean)};
}
return{CHS,TCOL,TLT_B,narSpans,tltApply,tltB,tltCol,tltDef,tltDefC,tltFix,tltK,tltLoad,tltNow,tltOver,tltStore,tltV,$run}};
