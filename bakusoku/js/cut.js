/* v1079: 部品分け 本体から切り出し — カット画面(音声波形と＞＜ボタン)(tools/extract-part.js で作った)。
   window.BKCut(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKCut=function(_M){
/* ===== カット画面: 音声波形と＞＜ボタン ===== */
/* v340: 取り込み時は全部残す。波形タップ=再生ヘッドの位置に中間点(黄色い線)を置く/そこにあれば消す。長押し→右へ動かす=再生ヘッドから左を削除、左へ=右を削除(v342で入れ替え)。
   左右に中間点があれば、そこまでを削除(中間点が無ければ動画の端まで)。
   旧: 
   2本指=拡大縮小、スワイプ=波形を動かす、タップ=再生ヘッド(赤い縦棒)をそこへ、長押しスワイプ=再生ヘッドを動かして離すとIN/OUT点。「微調整」で微調整モードへ(中身は保留: 今は前の操作のまま) */


/* v149: 自動文字起こしへ渡すデータ(元動画は触らない)。どの動画(key/name)の何秒〜何秒か、を撮影順に並べたもの。字幕ページとの連携は後で */
function trJob(){return _M.segs.filter(q=>q.clip).map(q=>({key:q.clip.key,name:q.clip.name,a:+q.start.toFixed(3),b:+q.end.toFixed(3),cn:q.cn}))}

/* v161: 字幕ページ(s4)へ渡す。元動画のファイルとURLも付ける */
/* v164: 今開いている動画(cur)の残す範囲だけを渡す(動画1本=字幕1まとまり) */
/* v793: 字幕ページと再生ヘッドを合わせる(開く時=タイムラインの位置から／閉じる時=タイムラインをその位置へ)。元動画のkeyと秒でやり取り */


/* v835: 字幕ページの⬅️➡️=タイムラインの前・次の動画クリップ(1つに見えるまとまり)を、字幕ページで開き直す */
/* v998: 元動画のkeyと秒→今のタイムラインの時間(near に一番近い所) */


/* v435: 選んだ範囲(全体の時間 {a,b})にかかる所だけ。nar=false(字幕)は一番多くかかる動画1本だけ。c=その動画 */


/* v246: 字幕ページの「空白縦/横」= その位置に黒い空白(時間)を挿入する。bk=空白の印、bo=どの動画の字幕か */

/* v275: 空白(bk)の中の a0〜a1 だけを残して短くする(後ろの物は詰める)。縮めた時はtrue */

/* v278: 空白(bk)の長さをL秒にする(長くも短くもできる。後ろの物はずらす) */

/* v279: 字幕ページで普通の字幕の端を動かした時に、動画も切る/伸ばす */
const segAtClip=(key,t)=>{let a=0;for(let i=0;i<_M.segs.length;i++){const q=_M.segs[i];if(q.clip&&q.clip.key===key&&t>=q.start-0.02&&t<=q.end+0.02)return {i,a};a+=_M.segD(q)}return null};
const segDone=()=>{if(_M.corners.length)_M.cornerSync();else _M.cornerRebase();_M.resetOut();_M.renderLanes();_M.renderSegs();try{saveState&&saveState()}catch(e){}};
/* 元動画の t1〜t2 を切り取って詰める */

/* 範囲の端(元動画の t)を tn まで伸ばす。伸ばした後の端を返す(できなければnull) */

/* v580: 字幕ページの「動画カット」用。元動画の t で範囲を2つに分ける／直前の分ける・切るを戻す */

/* v718: 字幕ページの「動画」の中間点=カット画面の中間点(cutMks)と同じ物。key の動画の印(元動画の秒)。mk=true で無ければ作る */

const segCl=q=>({clip:q.clip,start:q.start,end:q.end,cn:q.cn,bk:q.bk,bg:q.bg,bo:q.bo,fz:q.fz,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx),nf:q.nf});

/* v723: 字幕ページの↺⟳で動画(残す範囲)と中間点も戻すための目印と写し */





/* v265: 空白の印(bk)のうち、字幕の行から使われていないものを消して時間も詰める */

/* v749: 一時停止。再生ヘッドの位置(元の動画 key の t 秒)に静止画 u を sec 秒差し込み、後ろ(動画・字幕・SE・テロップ)を押し出す。空白挿入(blankIns)を使い、その空白に fz を付ける */
function fzImg(u){if(!u)return null;const FZC=window.__FZC||(window.__FZC=new Map());let i=FZC.get(u);if(!i){i=new Image();i.onload=()=>{try{if(!_M.playing)_M.renderPreview()}catch(e){}};i.src=u;FZC.set(u,i)}return i.complete&&i.naturalWidth?i:null}



/* v265: カットページの「自動字幕」= この動画の字幕をまっさらにしてから字幕ページへ(字幕があれば先に確認) */

/* v177: 書き出して字幕 = 残す範囲を1本の動画に書き出してから字幕ページで自動生成 */

/* 元の場所で動く文(本体が _cut.$run() で呼ぶ) */
function $run(){
{
  const wf=_M.$('cwf');let pk=null,pkClip=null,wsel=null,wmap=null,wdrag=null,pEnd=null,raf=0,lastH=0;
  let phT=null,lpT=null,delR=null,cmap=null;const GP=8;const mks=new Map();window.cutMks=mks;const mk=()=>{if(!mks.has(_M.cur))mks.set(_M.cur,[]);return mks.get(_M.cur)};window.cutMk=()=>_M.cur&&mks.get(_M.cur)||[];let fine=false,rIn=null,zv=null,zClip=null;const ptrs=new Map();let pinch=null;
  const mine=()=>_M.cur?_M.segs.filter(s=>s.clip===_M.cur):[];
  const okSel=()=>{if(wsel&&(wsel.clip!==_M.cur||!_M.segs.includes(wsel)))wsel=null;return wsel};
  const pickAt=t=>mine().find(s=>t>=s.start-0.01&&t<=s.end+0.01)||null;
  const pushH=()=>{_M.hist.push({segs:_M.segs.map(q=>({clip:q.clip,start:q.start,end:q.end,cn:q.cn,bk:q.bk,bg:q.bg,bo:q.bo,fz:q.fz,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx),nf:q.nf})),cur:_M.cur,clip:_M.cur,mk:(mks.get(_M.cur)||[]).slice()});if(_M.hist.length>30)_M.hist.shift()};
  function loadPk(){if(!_M.cur){pk=null;pkClip=null;return}if(pkClip===_M.cur)return;pkClip=_M.cur;pk=null;const c=_M.cur;
    _M.clipPeaks(c).then(p=>{if(c===_M.cur&&pkClip===c){pk=p;draw()}})}
  const edgePad=()=>Math.max(0.15,(_M.cur.d||1)*0.04);
  /* 波形の表示範囲: 再生ヘッドが常に真ん中(長押しスワイプ中だけ止める=frz)。zw=表示の幅(2本指で変える) */
  let zw=null,frz=null;
  const headT=()=>lpT!=null?lpT:phT!=null?phT:_M.pv.currentTime;
  const setW=w=>{const D=_M.cur.d||1;zw=Math.max(Math.min(D,0.5),Math.min(D+2*edgePad(),w))};
  function zoom(){const D=_M.cur.d||1;if(zClip!==_M.cur||zw==null){zClip=_M.cur;zw=D+2*edgePad();frz=null}if(frz)return frz;const c=cmap?cmap.t2u(headT()):headT();return{A:c-zw/2,B:c+zw/2}}
  function view(){if(wdrag&&wdrag.moved&&wdrag.map)return wdrag.map;if(!fine)return zoom();
    const s=okSel(),D=_M.cur.d||1;
    if(s){const pad=Math.max(1,(s.end-s.start)*0.25);return{A:Math.max(0,s.start-pad),B:Math.min(D,s.end+pad)}}
    return zoom()}
  function draw(){
    const W=wf.clientWidth,H=wf.clientHeight;if(!W)return;const dp=devicePixelRatio||1;
    if(wf.width!==Math.round(W*dp)||wf.height!==Math.round(H*dp)){wf.width=Math.round(W*dp);wf.height=Math.round(H*dp)}
    const x=wf.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);
    _M.$('cFine').setAttribute('aria-pressed',String(fine));_M.$('cFine').textContent=fine?'微調整中(タップでザックリ指定に戻る)':'微調整';
    if(!_M.cur){['caR','caL','czR','czL','cbP','cbA'].forEach(id=>_M.$(id).disabled=true);return}
    loadPk();
    /* v472: 消した所(グレー)は詰めて、細い縞のすき間(GP px)だけ見せる(修正モードでは全部見せる)。u=表示上の時間 */
    {const D=_M.cur.d||1;if(zClip!==_M.cur||zw==null){zClip=_M.cur;zw=D+2*edgePad();frz=null}
      const hide=!fine&&cwMode!=='fix',g=GP*zw/W,M=[];let t=0,u=0;
      if(hide)mine().slice().sort((a,b)=>a.start-b.start).forEach(q=>{const a=Math.max(t,q.start),b=Math.min(D,q.end);if(b<=a)return;if(a>t+1e-3){M.push({t0:t,t1:a,u0:u,u1:u+g,gap:1});u+=g}M.push({t0:a,t1:b,u0:u,u1:u+b-a});u+=b-a;t=b});
      if(t<D-1e-3){if(hide){M.push({t0:t,t1:D,u0:u,u1:u+g,gap:1});u+=g}else{M.push({t0:t,t1:D,u0:u,u1:u+D-t});u+=D-t}}
      const f=(k0,k1,j0,j1)=>v=>{if(!M.length)return v;let m=M.find(o=>v<=o[k1]);if(!m)m=M[M.length-1];if(v<m[k0])return m[j0];const d=m[k1]-m[k0];return d>0?m[j0]+(Math.min(v,m[k1])-m[k0])/d*(m[j1]-m[j0]):m[j0]};
      cmap={M,t2u:f('t0','t1','u0','u1'),u2t:f('u0','u1','t0','t1'),U:u,hide}}
    const v=view(),A=v.A,B=Math.max(v.A+0.05,v.B),t2u=cmap.t2u;wmap={A,B,W,u2t:cmap.u2t,t2u};const sx=t=>(t2u(t)-A)/(B-A)*W;
    const cs=getComputedStyle(document.documentElement),g=k=>cs.getPropertyValue(k).trim(),acc=g('--accent'),mut=g('--line'),warn=g('--warn'),ok=g('--ok'),fg=g('--fg');
    const rs=mine(),s=okSel(),kept=t=>rs.find(q=>t>=q.start&&t<=q.end),sm=window.silMarks&&silMarks.get(_M.cur);
    /* 残す範囲(薄い背景) */
    rs.forEach(q=>{if(t2u(q.end)<A||t2u(q.start)>B)return;x.globalAlpha=.12;x.fillStyle=acc;x.fillRect(sx(q.start),0,sx(q.end)-sx(q.start),H);x.globalAlpha=1});
    /* v472: 詰めた所は灰色の斜めの縞 */if(cmap.hide)cmap.M.forEach(o=>{if(!o.gap)return;const X0=(o.u0-A)/(B-A)*W,X1=(o.u1-A)/(B-A)*W;if(X1<0||X0>W)return;
      x.save();x.beginPath();x.rect(X0+1,4,Math.max(2,X1-X0-2),H-8);x.clip();x.fillStyle='rgba(128,128,128,.25)';x.fillRect(X0,0,X1-X0,H);x.strokeStyle='rgba(160,160,160,.75)';x.lineWidth=1.5;x.beginPath();for(let y=-12;y<H+12;y+=6){x.moveTo(X0-2,y+6);x.lineTo(X1+2,y-6)}x.stroke();x.restore()});
    for(let px=0;px<W;px+=3){const u0=A+(B-A)*px/W,u1=A+(B-A)*(px+3)/W,t0=cmap.u2t(u0),t1=cmap.u2t(u1);if(u0>cmap.U)break;if(u1<0)continue;let m=0;if(cmap.hide&&!kept((t0+t1)/2))continue;
      if(pk){for(let i=Math.max(0,Math.floor(t0*50));i<=Math.ceil(t1*50)&&i<pk.length;i++)if(pk[i]>m)m=pk[i];m/=255}else m=.04;
      const tm=(t0+t1)/2,h=Math.max(1,Math.min(H-8,m*(H-8)*volAt(tm))),r=kept(tm);
      /* v451: 無音削除で切る所は薄く(元の波形は見える) */const sl=r&&sm&&sm.some(([a,b])=>tm>=a&&tm<=b);if(sl)/* v464: 切った後(残す範囲の外)は薄くしない */x.globalAlpha=.22;
      const hi=window.cwHi&&cwHi.c===_M.cur&&cwHi.r.some(([a,b])=>tm>=a&&tm<=b);
      x.fillStyle=hi?'#f5c400':r?(s?(r===s?acc:ok):acc):mut;x.fillRect(px,(H-h)/2,2,h);if(sl)x.globalAlpha=1}
    if(sm){/* 「無音とする音」の高さに点線 */const h=Math.max(1,(window.silLv||0)/100*(H-8));x.strokeStyle='rgba(255,255,255,.7)';x.setLineDash([4,4]);x.lineWidth=1;x.beginPath();x.moveTo(0,(H-h)/2);x.lineTo(W,(H-h)/2);x.moveTo(0,(H+h)/2);x.lineTo(W,(H+h)/2);x.stroke();x.setLineDash([])}
    if(s){x.fillStyle=acc;x.fillRect(sx(s.start)-1,0,2,H);x.fillRect(sx(s.end)-1,0,2,H)}
    if(!fine)mk().forEach(t=>{if(t2u(t)<A||t2u(t)>B)return;x.fillStyle='#f5c400';x.fillRect(sx(t)-1.5,0,3,H);x.beginPath();x.moveTo(sx(t)-6,0);x.lineTo(sx(t)+6,0);x.lineTo(sx(t),8);x.fill()});
    if(delR){x.globalAlpha=.45;x.fillStyle=delR.fix?'#2fbf6b':'#d33';x.fillRect(sx(delR.a),0,sx(delR.b)-sx(delR.a),H);x.globalAlpha=1;x.fillStyle='#fff';x.font='700 12px sans-serif';x.fillText((delR.fix?'戻す ':'削除 ')+(delR.b-delR.a).toFixed(1)+'秒',Math.max(4,Math.min(W-80,sx(delR.a)+4)),16)}
    /* v678: 音量の横棒(真ん中=100%、上=200%、下=0%)。100%以外は色が変わる。◇=音量のキーフレーム(波形の下) */
    {const vk=vkOf(),ch=vk.length||mine().some(q=>_M.segA(q).vol!=null&&_M.segA(q).vol!==1),Y=v=>H/2-(Math.min(v,2)-1)*(H/2-4);/* v703: 線は200%で一番上。それを越えると一番上のまま黄色 */
      x.strokeStyle=ch?'#ff9f1a':'rgba(255,255,255,.8)';x.lineWidth=ch?2:1.2;x.beginPath();let st=false;
      for(let px=0;px<=W;px+=3){const u=A+(B-A)*px/W;if(u<0||u>cmap.U){st=false;continue}const t=cmap.u2t(u);if(cmap.hide&&!kept(t)){st=false;continue}const y=Y(volAt(t));if(st)x.lineTo(px,y);else{x.moveTo(px,y);st=true}}
      x.stroke();
      {x.strokeStyle='#f5c400';x.lineWidth=3;x.beginPath();let on=false;for(let px=0;px<=W;px+=3){const u=A+(B-A)*px/W;if(u<0||u>cmap.U){on=false;continue}const t=cmap.u2t(u);if(cmap.hide&&!kept(t)){on=false;continue}if(volAt(t)>2.001){if(on)x.lineTo(px,Y(2));else{x.moveTo(px,Y(2));on=true}}else on=false}x.stroke()}
      const kf=cwMode==='kf';/* v683: ズーム・位置の◇は波形の上(青) */vtOf().forEach(([t])=>{if(t2u(t)<A||t2u(t)>B)return;const X=sx(t),y=9;x.beginPath();x.moveTo(X,y-6);x.lineTo(X+6,y);x.lineTo(X,y+6);x.lineTo(X-6,y);x.closePath();x.fillStyle=kf?'#2f6bff':'rgba(47,107,255,.6)';x.fill();x.strokeStyle='#fff';x.lineWidth=1;x.stroke()});vk.forEach(([t])=>{if(t2u(t)<A||t2u(t)>B)return;const X=sx(t),y=H-8;x.beginPath();x.moveTo(X,y-6);x.lineTo(X+6,y);x.lineTo(X,y+6);x.lineTo(X-6,y);x.closePath();x.fillStyle=kf?'#ff9f1a':'rgba(255,159,26,.55)';x.fill();x.strokeStyle='#fff';x.lineWidth=1;x.stroke()})}
    x.fillStyle=warn;x.fillRect(sx(lpT!=null?lpT:phT!=null?phT:_M.pv.currentTime)-1,0,2.5,H)
    if(!fine&&B-A<cmap.U+2*edgePad()-0.01){x.fillStyle=g('--muted');const U=Math.max(0.1,cmap.U),bw=Math.max(16,W*(B-A)/U);x.globalAlpha=.6;x.fillRect(Math.max(0,Math.min(W-bw,W*A/U)),H-3,bw,3);x.globalAlpha=1}
    ['caR','caL','czR','czL'].forEach(id=>_M.$(id).disabled=!s);['cbP','cbA'].forEach(id=>_M.$(id).disabled=false);
    drawMini();
  }
  /* v457: 波形の下に、今の動画の残す範囲だけをつなげたタイムライン(切った所は出ない。無音削除のパネル中は無音も抜く)
     v459: 字幕ページの文字のタイムラインと同じ形。角の丸い箱=残す範囲1つ。再生ヘッドは真ん中、幅は波形と同じ秒数(波形の拡大・スワイプと連動)。
     タップ=その範囲を選んで頭へ。箱の端をなぞる=その範囲の長さを変える(後ろの箱も一緒にずれる)。2本指=拡大(波形も一緒) */
  let mMap=null;
  function miniList(){if(!_M.cur)return[];const rs=mine().slice().sort((a,b)=>a.start-b.start);const sm=window.silMarks&&silMarks.get(_M.cur);const L=[];let o=0;
    rs.forEach(q=>{let parts=[[q.start,q.end]];if(sm&&sm.length){parts=[];let a=q.start;sm.forEach(([p,r])=>{if(r<=a||p>=q.end)return;if(p-a>0.1)parts.push([a,p]);a=Math.max(a,r)});if(q.end-a>0.1)parts.push([a,q.end])}
      parts.forEach(([a,b])=>{L.push({s:q,a,b,o0:o,o1:o+b-a,whole:!(sm&&sm.length)});o+=b-a})});return L}
  const miniT=(L,ht)=>{for(const m of L){if(ht<m.a)return m.o0;if(ht<=m.b)return m.o0+ht-m.a}return L.length?L[L.length-1].o1:0};
  function drawMini(){const c=_M.$('cmt');if(!c)return;const W=c.clientWidth,H=c.clientHeight;if(!W)return;const dp=devicePixelRatio||1;
    if(c.width!==Math.round(W*dp)||c.height!==Math.round(H*dp)){c.width=Math.round(W*dp);c.height=Math.round(H*dp)}
    const x=c.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);mMap=null;if(!_M.cur)return;
    const L=miniList(),cs=getComputedStyle(document.documentElement),acc=cs.getPropertyValue('--accent').trim(),fg=cs.getPropertyValue('--fg').trim()||'#fff',warn=cs.getPropertyValue('--warn').trim()||'#d33';
    const ht=lpT!=null?lpT:phT!=null?phT:_M.pv.currentTime,hit=miniT(L,ht),Tw=wmap?Math.max(0.2,wmap.B-wmap.A):(_M.cur.d||1),A=hit-Tw/2,sx=t=>(t-A)/Tw*W,sel=okSel();
    mMap={A,Tw,W,L};c.dataset.z=((_M.cur.d||1)/Tw).toFixed(2);
    L.forEach(m=>{const X0=sx(m.o0)+1,X1=sx(m.o1)-1;if(X1<0||X0>W)return;const w=Math.max(4,X1-X0);
      x.fillStyle=acc;x.globalAlpha=.85;x.beginPath();x.roundRect?x.roundRect(X0,4,w,H-8,6):x.rect(X0,4,w,H-8);x.fill();x.globalAlpha=1;
      if(pk){x.save();x.beginPath();x.rect(X0,4,w,H-8);x.clip();x.fillStyle='rgba(255,255,255,.55)';for(let px=Math.floor(Math.max(X0,0));px<Math.min(X1,W);px+=2){const ta=m.a+(px-X0)/(X1-X0)*(m.b-m.a),tb=m.a+(px+2-X0)/(X1-X0)*(m.b-m.a);let v=0;for(let i=Math.floor(ta*50);i<=Math.ceil(tb*50)&&i<pk.length;i++)if(pk[i]>v)v=pk[i];const h=Math.max(1,v/255*(H-14));x.fillRect(px,(H-h)/2,1.2,h)}x.restore()}
      if(sel&&m.s===sel){x.strokeStyle=fg;x.lineWidth=2.5;x.beginPath();x.roundRect?x.roundRect(X0,4,w,H-8,6):x.rect(X0,4,w,H-8);x.stroke()}});
    c.dataset.n=L.filter(m=>sx(m.o1)>0&&sx(m.o0)<W).length;c.dataset.e=JSON.stringify(L.map(m=>[Math.round(sx(m.o0)),Math.round(sx(m.o1))]));
    x.fillStyle=warn;x.fillRect(W/2-1,0,2.5,H)}
  {const c=_M.$('cmt');let D=null,pz=null;c.style.touchAction='pan-y';
    c.addEventListener('touchmove',e=>{if(pz||(D&&D.mv))e.preventDefault()},{passive:false});
    c.addEventListener('touchstart',e=>{if(e.touches.length===2){D=null;zoom();pz={d0:Math.max(10,Math.abs(e.touches[0].clientX-e.touches[1].clientX)),w0:zw}}},{passive:true});
    c.addEventListener('touchmove',e=>{if(pz&&e.touches.length===2){setW(pz.w0*pz.d0/Math.max(10,Math.abs(e.touches[0].clientX-e.touches[1].clientX)));draw()}},{passive:true});
    c.addEventListener('touchend',e=>{if(e.touches.length<2)pz=null});
    c.addEventListener('pointerdown',e=>{D=null;if(!mMap||pz)return;const r=c.getBoundingClientRect(),X=e.clientX-r.left,m=mMap,sx=t=>(t-m.A)/m.Tw*m.W;
      let best=null,bd=17;m.L.forEach(q=>{if(!q.whole)return;[['a',q.o0],['b',q.o1]].forEach(([k,o])=>{const d=Math.abs(sx(o)-X);if(d<bd){bd=d;best={q,k}}})});
      D={x0:e.clientX,X,mv:false,best,sc:m.Tw/m.W};if(best)try{c.setPointerCapture(e.pointerId)}catch(_){}});
    c.addEventListener('pointermove',e=>{const d=D;if(!d||!d.best||pz)return;const dx=e.clientX-d.x0;if(!d.mv){if(Math.abs(dx)<5)return;d.mv=true;pushH();_M.pv.pause();d.a0=d.best.q.s.start;d.b0=d.best.q.s.end}
      const s=d.best.q.s,o=mine().filter(q=>q!==s),dt=dx*d.sc;
      if(d.best.k==='b'){const nx=o.filter(q=>q.start>=d.b0-1e-3).reduce((m,q)=>Math.min(m,q.start),_M.cur.d||1e9);s.end=Math.max(s.start+0.2,Math.min(nx,d.b0+dt));try{_M.pv.currentTime=Math.max(s.start,s.end-0.04)}catch(_){}}
      else{const pv0=o.filter(q=>q.end<=d.a0+1e-3).reduce((m,q)=>Math.max(m,q.end),0);s.start=Math.min(s.end-0.2,Math.max(pv0,d.a0+dt));try{_M.pv.currentTime=s.start+0.001}catch(_){}}
      wsel=s;_M.renderTL();draw()});
    const up=()=>{const d=D;D=null;if(!d)return;if(d.mv){_M.resetOut();_M.renderSegs();_M.renderTL();draw();return}
      if(!mMap)return;const m=mMap,t=m.A+d.X/m.W*m.Tw,h=m.L.find(q=>t>=q.o0&&t<=q.o1);if(h){wsel=h.s;_M.pv.pause();try{_M.pv.currentTime=h.a+0.001}catch(_){}phT=null;_M.renderTL();draw()}};
    c.addEventListener('pointerup',up);c.addEventListener('pointercancel',()=>{D=null})}
  window.cwfDraw=draw;
  /* 再生中は再生ヘッドが真ん中まで来たら波形が流れる */
  /* ▶▶: 残す範囲だけを続けて再生(間は飛ばす)。動画を2つ使い、次の範囲の頭を先に用意しておいて切り替える(止まらないように) */
  let chain=null;
  const cvs=[0,1].map(()=>{const v=document.createElement('video');v.playsInline=true;v.preload='auto';v.className='cpv';document.querySelector('#s1 .stage').appendChild(v);return v});
  /* v149: 次の範囲は少し手前(LEAD秒)から音なし・非表示で先に再生しておき、切替の瞬間に表示+音ありにする(再生開始の待ちで止まらないように)。つながっている範囲は切り替えずそのまま流す */
  /* v151: 切替の瞬間に muted を外すとスマホで一瞬止まるので、音は音量(0/1)で切り替える(音量が効かない端末は muted) */
  const LEAD=0.8;
  /* v158: スマホは音の切替が少し遅れてグレーの声が入るので、範囲の終わりのEM秒手前で切り替える(▶‖と同じ) */
  const EM=0.12;
  const snd=(v,on)=>{/* v455: 映像だけ(無音削除の軽量化)の時は音を出さない */if(on&&window.silPr===3)on=false;v._on=on;try{v.volume=on?1:0}catch(_){}if(v.volume===(on?1:0)){v.muted=false}else v.muted=!on};
  const prep=(v,t)=>{if(v.src!==_M.cur.url)v.src=_M.cur.url;snd(v,false);try{v.currentTime=Math.max(0,t)}catch(_){}};
  const leadOf=(c,j)=>{const n=c.rs[j];return n?Math.min(LEAD,n.start):0};
  window.cutChainOff=()=>{try{stopChain()}catch(e){}cvs.forEach(v=>{try{v.pause();v.removeAttribute('src');v.load()}catch(e){}})};
function stopChain(noSeek){if(!chain)return;const A=cvs[chain.act],t=A.currentTime;chain=null;cvs.forEach(v=>{v.pause();snd(v,false);v.style.opacity=0});
    /* v701: 別の動画に切り替えて止めた時は、前の動画の位置を新しい動画に持ち込まない */if(!noSeek){try{_M.pv.currentTime=t}catch(_){}}phT=null;draw()}
  function chainTick(){const c=chain;if(!c)return;const A=cvs[c.act],B=cvs[1-c.act],r=c.rs[c.i],n=c.rs[c.i+1];phT=A.currentTime;
    /* v691: 続けて再生(▶)にもズーム・位置(◇)と音量を反映 */if(window.cutTfAt){A.style.transform=cutTfAt(A.currentTime);B.style.transform=cutTfAt(B.currentTime)}if(A._on&&!A.muted){try{A.volume=Math.max(0,Math.min(1,volAt(A.currentTime)))}catch(_){}}
    /* つながっている範囲(間が0.05秒未満)は切り替えずに次へ */
    if(n&&n.start-r.end<0.05&&A.currentTime>=r.end-0.03){B.pause();c.pend=null;clearTimeout(c.pt);c.i++;if(c.rs[c.i+1])prep(B,c.rs[c.i+1].start-leadOf(c,c.i+1));c.pre=false;draw();requestAnimationFrame(chainTick);return}
    /* 次の範囲を手前から音なしで先に回す */
    if(n&&!c.pre&&n.start-r.end>=0.05&&A.currentTime>=r.end-EM-leadOf(c,c.i+1)){if(c.pend)c.pend();c.pre=true;snd(B,false);B.play().catch(()=>{})}
    if(A.currentTime>=r.end-EM||A.ended){
      /* v159: 待機中の動画を透明にするとスマホが映像を用意せず切替直後に固まるので、両方表示したまま重なり順だけ入れ替える */
      if(n){B.style.zIndex=1;A.style.zIndex=0;snd(B,true);if(B.paused)B.play().catch(()=>{});snd(A,false);/* v227: 切替の瞬間に止めるとスマホで一瞬固まるので、音を消したまま少し後で止める */{const k0=c.i+1;setTimeout(()=>{if(chain===c&&c.i===k0&&!c.pre)A.pause()},300)}c.act=1-c.act;c.i++;c.pre=false;
        /* v160: 切替直後に裏の動画を頭出しすると再生中の動画が固まるので、少し待ってから(次の先読みまでには必ず)頭出しする */
        if(c.rs[c.i+1]){const k=c.i,V=A;c.pend=()=>{c.pend=null;clearTimeout(c.pt);prep(V,c.rs[k+1].start-leadOf(c,k+1))};c.pt=setTimeout(()=>{if(chain===c&&c.pend)c.pend()},700)}
        phT=B.currentTime}
      else{stopChain();return}}
    _M.seek.value=phT;_M.$('tNow').textContent=_M.fmt(phT);
    draw();requestAnimationFrame(chainTick)}
  /* v454: 軽量化(無音削除のパネル)。1=音を優先して映像はときどき更新、2=音だけ。音は残す範囲だけを読んで、すき間なくつないで鳴らす */
  let ap=null;
  function apStop(){if(!ap)return;const m=ap;ap=null;m.stop=true;m.nodes.forEach(n=>{try{n.stop()}catch(e){}});clearInterval(m.iv);if(phT!=null){try{_M.pv.currentTime=phT}catch(e){}}phT=null;draw()}
  window.silApStop=apStop;window.silApT=()=>ap?phT:null;
  async function apStart(rs,lvl){apStop();const c=_M.cur,t=_M.pv.currentTime;let i=rs.findIndex(q=>t>=q.start&&t<q.end-0.05),st=t;if(i<0){i=rs.findIndex(q=>q.start>=t);if(i<0)i=0;st=rs[i].start}
    const pieces=rs.slice(i).map((q,k)=>[k?q.start:Math.max(q.start,st),q.end]);_M.pv.pause();
    const ctx=_M.dctx();try{if(ctx.state!=='running')await ctx.resume()}catch(e){}
    const me=ap={stop:false,nodes:[],map:[],done:false,end:0};let when=ctx.currentTime+0.3,lastSeek=0;phT=pieces.length?pieces[0][0]:t;draw();
    me.iv=setInterval(()=>{if(me.stop)return;const now=ctx.currentTime,m=me.map.find(o=>now>=o.w&&now<o.w+o.d);
      if(m){phT=m.a+(now-m.w);if(lvl<2&&!_M.pv.seeking&&performance.now()-lastSeek>350){lastSeek=performance.now();try{_M.pv.currentTime=phT}catch(e){}}draw()}
      else if(me.done&&now>me.end)apStop()},100);
    for(const [a,b] of pieces)for(let x=a;x<b-0.01;x+=5){if(me.stop)return;const y=Math.min(b,x+5);
      while(when-ctx.currentTime>10&&!me.stop)await new Promise(r=>setTimeout(r,200));if(me.stop)return;
      let d=null;try{d=await _M.xAudR(c,x,y,{st:true})}catch(e){}if(me.stop)return;if(!d||!d.L||!d.L.length)continue;
      const buf=ctx.createBuffer(2,d.L.length,d.sr);buf.copyToChannel(d.L,0);buf.copyToChannel(d.R,1);const n=ctx.createBufferSource();n.buffer=buf;n.connect(ctx.destination);
      if(when<ctx.currentTime+0.05)when=ctx.currentTime+0.05;n.start(when);me.nodes.push(n);me.map.push({w:when,d:buf.duration,a:x});when+=buf.duration}
    me.done=true;me.end=when}
  document.querySelector('#s1 section.b').addEventListener('pointerdown',e=>{if(ap&&!e.target.closest('#cbA,#silP'))apStop()},true);
  function startChain(source){let rs=source?source.slice():mine().slice().sort((a,b)=>a.start-b.start);
    /* v453: 無音削除のパネルを開いている時は、切った後の状態で再生 */{const sm=window.silMarks&&silMarks.get(_M.cur);if(sm&&sm.length){const o=[];rs.forEach(q=>{let a=q.start;sm.forEach(([x,y])=>{if(y<=a||x>=q.end)return;if(x-a>0.1)o.push({...q,start:a,end:x});a=Math.max(a,y)});if(q.end-a>0.1)o.push({...q,start:a,end:q.end})});rs=o}if(window.silPr<2){if(!rs.length){_M.cutMsg('残す範囲がありません');return}apStart(rs,2-window.silPr);return}}if(!rs.length){_M.cutMsg('残す範囲がありません');return}
    const t=_M.pv.currentTime;let i=rs.findIndex(q=>t>=q.start&&t<q.end-0.05),st=t;if(i<0){i=rs.findIndex(q=>q.start>=t);if(i<0)i=0;st=rs[i].start}
    _M.pv.pause();pEnd=null;const A=cvs[0];chain={rs,i,act:0,pre:false};prep(A,st);snd(A,true);if(rs[i+1])prep(cvs[1],rs[i+1].start-leadOf(chain,i+1));
    /* v701: 動画を切り替えた直後(まだ読み込み中)に押すと、先頭(0秒)からの再生では「seeked」が来ず、▶を押しても動かなかった。
       読み込み完了(canplay)・頭出し完了(seeked)のどちらか早い方で始め、念のため1.5秒で必ず始める。同じ再生(me)の時だけ1回 */
    const me=chain;let started=false;const go=force=>{if(started||chain!==me)return;if(force!==true&&A.seeking&&A.readyState<2)return;started=true;if(Math.abs(A.currentTime-st)>0.05){try{A.currentTime=st}catch(_){}}
      A.style.zIndex=1;cvs[1].style.zIndex=0;cvs.forEach(v=>v.style.opacity=1);A.play().catch(()=>{});requestAnimationFrame(chainTick)};
    phT=st;if(A.readyState>=2&&!A.seeking)go();else{A.addEventListener('seeked',go,{once:true});A.addEventListener('canplay',go,{once:true});setTimeout(()=>go(true),1500)}}
  /* v498: 元動画一覧のサムネから、その元動画に残る範囲だけを続けて再生する */
  window.cutPreviewSource=ranges=>{if(!_M.cur)return;const c=_M.cur,rs=[];ranges.slice().sort((a,b)=>a.start-b.start).forEach(q=>{const last=rs[rs.length-1];if(last&&q.start<=last.end+.001)last.end=Math.max(last.end,q.end);else rs.push({...q})});if(!rs.length)return;apStop();stopChain();_M.pv.pause();const go=()=>{if(_M.cur!==c)return;try{_M.pv.currentTime=rs[0].start+.001}catch(e){}startChain(rs)};if(_M.pv.readyState>=1)go();else _M.pv.addEventListener('loadedmetadata',go,{once:true})};
  document.querySelector('#s1 section.b').addEventListener('pointerdown',e=>{if(chain&&!e.target.closest('#cbA,#cwPlay,.stage'))stopChain()},true);
  /* ▶‖の終わり: pEndで止めて、pRet(範囲の先頭)に戻す */
  let pRet=null;
  /* v156: スマホは止めるのが少し遅れて範囲外の声が入るので、約0.06秒手前で音を消して止める(v157: まだ入ったので0.12秒に) */
  _M.pv.addEventListener('play',()=>{try{_M.pv.volume=1}catch(_){}});
  const chkEnd=()=>{if(pEnd!=null&&_M.pv.currentTime>=pEnd-0.12){try{_M.pv.volume=0}catch(_){}_M.pv.pause();pEnd=null;if(pRet!=null){try{_M.pv.currentTime=pRet}catch(_){}}pRet=null}};
  const loop=()=>{chkEnd();/* v678: カット画面の再生にも音量(100%まで)を反映 */if(_M.cur&&!_M.pv.paused&&pEnd==null){try{_M.pv.volume=Math.max(0,Math.min(1,volAt(_M.pv.currentTime)))}catch(_){}/* v681 */if(window.cutTfShow&&vtOf().length)cutTfShow()}draw();if(!_M.pv.paused)raf=requestAnimationFrame(loop);else raf=0};
  _M.pv.addEventListener('play',()=>{if(!raf)raf=requestAnimationFrame(loop)});
  ['pause','seeked','loadedmetadata','timeupdate'].forEach(ev=>_M.pv.addEventListener(ev,()=>{if(!raf)draw()}));
  _M.pv.addEventListener('timeupdate',chkEnd);
  addEventListener('resize',()=>draw());
  /* 微調整ボタン */
  {const _u=_M.$('undo').onclick;_M.$('undo').onclick=()=>{if(!fine&&rIn!=null){rIn=null;draw();return}_u()}}
  _M.$('cUndo').onclick=()=>_M.$('undo').onclick();
  /* シークバー: どこをスワイプしても動かした分だけ動く(タップでは動かない) */
  {const tl=document.querySelector('#s1 .tl');let sd=null;
   tl.addEventListener('pointerdown',e=>{if(!_M.cur||_M.seek.disabled)return;sd={x0:e.clientX,y0:e.clientY,t0:+_M.seek.value,w:tl.clientWidth,mv:false,id:e.pointerId}});
   tl.addEventListener('pointermove',e=>{if(!sd||e.pointerId!==sd.id)return;const dx=e.clientX-sd.x0;
     if(!sd.mv){if(Math.abs(dx)<6)return;if(Math.abs(e.clientY-sd.y0)>Math.abs(dx)){sd=null;return}sd.mv=true;_M.dragBusy=true;try{tl.setPointerCapture(e.pointerId)}catch(_){}}
     _M.seek.value=Math.max(0,Math.min(_M.cur.d,sd.t0+dx/sd.w*_M.cur.d));_M.seek.dispatchEvent(new Event('input'));draw()});
   const se=e=>{if(!sd||e.pointerId!==sd.id)return;const m=sd.mv;sd=null;_M.dragBusy=false;if(m)_M.seek.dispatchEvent(new Event('change'))};
   tl.addEventListener('pointerup',se);tl.addEventListener('pointercancel',se);
   tl.addEventListener('touchmove',e=>{if(sd&&sd.mv)e.preventDefault()},{passive:false})}
  _M.$('cFine').onclick=()=>{fine=!fine;rIn=null;if(fine&&!okSel())wsel=pickAt(_M.pv.currentTime)||mine()[0]||null;draw()};
  /* 範囲を残す範囲に足す(重なったらつなげる) */
  function include(a,b){if(b-a<1/_M.FPS)return;pushH();_M.mergeIn(a,b,0.001);_M.resetOut();_M.renderSegs();_M.renderTL()}
  /* 範囲を残す範囲から外す */
  function exclude(a,b){if(b-a<1/_M.FPS)return;pushH();const out=[];
    _M.segs.forEach(q=>{if(q.clip!==_M.cur||q.end<=a||q.start>=b){out.push(q);return}
      /* v1020: 残った前後に回転・ズーム・色・音量などの設定をそのまま持たせる */if(q.start<a-0.001)out.push({...q,end:a,fx:_M.fxC(q.fx)});if(q.end>b+0.001)out.push({...q,start:b,fx:_M.fxC(q.fx)})});
    _M.segs=out.filter(q=>!q.clip||q.end-q.start>=1/_M.FPS);_M.sortSegs();_M.resetOut();_M.renderSegs();_M.renderTL()}
  /* 微調整用(今は前の操作) */
  function snap(t){return Math.round(t*_M.FPS)/_M.FPS}
  /* v678: 音量の横棒とキーフレーム(◇)。この動画の全部の範囲に同じ設定を入れる */
  function volAt(t){const L=mine();const q=L.find(o=>t>=o.start-1e-3&&t<=o.end+1e-3)||L[0];if(!q)return 1;const u=_M.segA(q);return u.vk&&u.vk.length?_M.vkAt(u.vk,t):u.vol==null?1:u.vol}
  window.cutVolAt=volAt;
  function vkOf(){const q=mine().find(o=>_M.segA(o).vk&&_M.segA(o).vk.length);return q?_M.segA(q).vk.map(x=>x.slice()):[]}
  window.cutVk=vkOf;
  function vtOf(){const q=mine().find(o=>_M.segV(o)&&_M.segV(o).k&&_M.segV(o).k.length);return q?_M.segV(q).k.map(x=>x.slice()):[]}
  window.cutVt=vtOf;
  function volSet(fn){mine().forEach(q=>{q.fx=_M.fxC(q.fx)||{};const a=q.fx.a=q.fx.a||{};fn(a,q);if(a.vol!=null&&Math.abs(a.vol-1)<0.005)delete a.vol;if(a.vk&&!a.vk.length)delete a.vk;if(!Object.keys(a).length)delete q.fx.a;if(!Object.keys(q.fx).length)delete q.fx})}
  /* v703: 音量は500%まで */const vClamp=v=>{v=Math.max(0,Math.min(5,v));if(Math.abs(v-1)<0.03)v=1;return Math.round(v*100)/100};
  function edge(s,side,v){const o=mine().filter(q=>q!==s),D=_M.cur.d,MIN=3/_M.FPS;
    if(side<0){v=Math.max(0,Math.min(v,s.end-MIN));o.forEach(q=>{if(q.end<=s.start+0.001)v=Math.max(v,q.end)});s.start=v}
    else{v=Math.min(D,Math.max(v,s.start+MIN));o.forEach(q=>{if(q.start>=s.end-0.001)v=Math.min(v,q.start)});s.end=v}}
  function histOnce(){const now=Date.now();if(now-lastH>1500)pushH();lastH=now}
  function commit(side){const k=_M.segs.indexOf(wsel);_M.resetOut();_M.renderSegs();wsel=_M.segs[k]||null;_M.renderTL();seekEdge(side);draw()}
  function seekEdge(side){const s=okSel();if(!s)return;_M.pv.pause();pEnd=null;try{_M.pv.currentTime=side<0?s.start+0.001:Math.max(s.start,s.end-1/_M.FPS)}catch(e){}}
  function trim(side,grow){const s=okSel();if(!s)return;histOnce();edge(s,side,side<0?s.start+(grow?-1:1)/_M.FPS:s.end+(grow?1:-1)/_M.FPS);commit(side)}
  _M.$('caR').onclick=()=>trim(-1,false);_M.$('caL').onclick=()=>trim(-1,true);_M.$('czR').onclick=()=>trim(1,true);_M.$('czL').onclick=()=>trim(1,false);
  /* v473: 修正中は消した所(グレー)も飛ばさず、今の位置からそのまま再生 */const fixPlay=()=>{if(ap)apStop();if(chain)stopChain();if(!_M.pv.paused){_M.pv.pause();return}pEnd=null;_M.pv.play().catch(()=>{})};
  /* v682 */{const q=_M.$('cwPlay'),sh=()=>{const on=!_M.pv.paused||!!chain||!!ap;q.textContent=on?'⏸':'▶'};/* 残す範囲を続けて最後まで再生(▶▶と同じ)。範囲の終わりで止まって戻ることはない */q.onclick=()=>_M.$('cbA').click();['play','pause','ended','emptied'].forEach(ev=>_M.pv.addEventListener(ev,sh));setInterval(()=>{if(!_M.$('s1').hidden)sh()},250);sh()}
  _M.$('cbP').onclick=()=>{if(!_M.cur)return;if(cwMode==='fix'){fixPlay();return}if(!_M.pv.paused){_M.pv.pause();pEnd=null;return}const s=okSel();
    /* v155: 再生ヘッドのあるオレンジ範囲をそこから最後まで再生→止めて範囲の先頭へ。グレーにいる時は次のオレンジ範囲の先頭から */
    const rs=mine().slice().sort((a,b)=>a.start-b.start),t=_M.pv.currentTime;
    let r=rs.find(q=>t>=q.start&&t<q.end-0.05),st=t;if(!r){r=rs.find(q=>q.start>=t);if(!r){_M.cutMsg('この先に残す範囲がありません');return}st=r.start}
    try{_M.pv.currentTime=st}catch(_){}pEnd=r.end;pRet=r.start;_M.pv.play().catch(()=>{})};
  _M.$('cbA').onclick=()=>{if(!_M.cur)return;if(cwMode==='fix'){fixPlay();return}if(ap){apStop();return}if(chain){stopChain();return}if(!_M.pv.paused){_M.pv.pause();return}startChain()};
  /* 波形の指操作 */
  function wfToast(t){let e=_M.$('wfT');if(!e){e=document.createElement('div');e.id='wfT';e.style.cssText='position:fixed;z-index:100002;transform:translate(-50%,-50%);background:rgba(0,0,0,.8);color:#fff;font:700 15px/1.3 sans-serif;padding:8px 16px;border-radius:10px;pointer-events:none';document.body.appendChild(e)}
    const r=wf.getBoundingClientRect();e.textContent=t;e.style.left=(r.left+r.width/2)+'px';e.style.top=(r.top+r.height/2)+'px';e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>{e.hidden=true},2000)}
  const tAt=(map,cx,r)=>{const u=map.A+(map.B-map.A)*(cx-r.left)/r.width;return Math.max(0,Math.min(_M.cur.d,map.u2t?map.u2t(u):u))};
  wf.addEventListener('contextmenu',e=>e.preventDefault());
  wf.addEventListener('touchmove',e=>{if(pinch||(wdrag&&(wdrag.moved||wdrag.vol)))e.preventDefault()},{passive:false});
  wf.addEventListener('pointerdown',e=>{if(!_M.cur||!wmap)return;try{wf.setPointerCapture(e.pointerId)}catch(_){}
    ptrs.set(e.pointerId,e.clientX);const r=wf.getBoundingClientRect();
    if(ptrs.size===2){const [x1,x2]=[...ptrs.values()];const z=zoom();
      if(wdrag&&wdrag.moved&&wdrag.s&&wdrag.a!=null){wdrag.s.start=wdrag.a;wdrag.s.end=wdrag.b}
      wdrag=null;zoom();pinch={d0:Math.max(20,Math.abs(x2-x1)),w0:zw,r};_M.dragBusy=true;draw();return}
    if(ptrs.size>2)return;
    wdrag={x0:e.clientX,y0:e.clientY,side:(e.clientX-r.left)<r.width/2?-1:1,map:{...wmap},moved:false,r,s:fine?okSel():null};
    if(wdrag.s){wdrag.a=wdrag.s.start;wdrag.b=wdrag.s.end}
    /* v678: ◇(波形の下)をタップ=そこへ移動、長押し=削除 */{const Y=e.clientY-r.top,X=e.clientX-r.left,W=r.width,H=r.height;const top=Y<22;if(Y>H-22||top){const m=wmap,sx=t=>(m.t2u(t)-m.A)/(m.B-m.A)*W;let best=null,bd=14;(top?vtOf():vkOf()).forEach(([t])=>{const dd=Math.abs(sx(t)-X);if(dd<bd){bd=dd;best=t}});
      if(best!=null){const d=wdrag;d.kd=best;d.lt=setTimeout(()=>{if(wdrag!==d||d.moved)return;d.kdDel=true;_M.buzz();pushH();if(top)mine().forEach(q=>{const v=_M.segV(q);if(!v||!v.k)return;q.fx=_M.fxC(q.fx);const o=q.fx.v;o.k=o.k.filter(([t])=>Math.abs(t-best)>1e-4);if(!o.k.length)delete o.k;if(!Object.keys(o).length)delete q.fx.v;if(!Object.keys(q.fx).length)delete q.fx});else volSet(a=>{if(a.vk)a.vk=a.vk.filter(([t])=>Math.abs(t-best)>1e-4)});_M.resetOut();_M.renderSegs();draw();window.cutTfShow&&cutTfShow();wfToast('◇を削除しました')},450);return}}}
    if(!fine){const d=wdrag;d.lt=setTimeout(()=>{if(wdrag!==d||d.moved)return;d.long=true;_M.buzz();_M.pv.pause();pEnd=null;frz={...zoom()};lpT=phT!=null?phT:_M.pv.currentTime;d.lp0=lpT;d.lx0=d.lx!=null?d.lx:d.x0;delR=null;_M.cutMsg(cwMode==='fix'?'右へ動かす=左を戻す / 左へ=右を戻す':'右へ動かす=左を削除 / 左へ=右を削除');draw()},450)}});
  wf.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,e.clientX);
    if(pinch){if(ptrs.size<2)return;const [x1,x2]=[...ptrs.values()],d=Math.max(20,Math.abs(x2-x1));setW(pinch.w0*pinch.d0/d);draw();return}
    const d=wdrag;if(!d)return;const dx=e.clientX-d.x0;
    d.lx=e.clientX;
    if(d.kd!=null||d.noop)return;
    if(d.vol){e.preventDefault();const o=d.vol,dv=-(e.clientY-o.y0)/o.sc;
      if(o.k!=null){const v=vClamp(o.v0+dv),vk=o.vk.map(q=>q.slice());vk[o.k][1]=v;volSet(a=>{a.vk=vk.map(q=>q.slice())});_M.cutMsg('◇ 音量 '+Math.round(v*100)+'%')}
      else{const bs=o.bs;volSet((a,q)=>{const b=bs.get(q);if(!b)return;if(b.vk)a.vk=b.vk.map(([t,v])=>[t,vClamp(v+dv)]);else a.vol=vClamp(b.vol+dv)});_M.cutMsg('音量 '+Math.round(volAt(headT())*100)+'%')}
      draw();return}
    if(!d.long&&!d.moved&&Math.abs(e.clientY-d.y0)>=8&&Math.abs(e.clientY-d.y0)>Math.abs(dx)){/* v678: 上下になぞる=音量。◇がオンなら再生ヘッドの所にキーフレーム */
      clearTimeout(d.lt);
      /* v691: ◇オンの時は自動で◇を打たない。再生ヘッドが音量の◇の上の時だけ、その◇の音量を変える */
      if(cwMode==='kf'){const h=headT(),vk=vkOf(),m=d.map,px=(m.B-m.A)*6/d.r.width;const k=vk.findIndex(([t])=>Math.abs(m.t2u(t)-m.t2u(h))<px);if(k<0){d.noop=true;_M.cutMsg('音量の◇の上で上下になぞってください（◇は波形の下半分をタップで打てます）');return}
        pushH();_M.pv.pause();pEnd=null;_M.dragBusy=true;const o=d.vol={y0:e.clientY,sc:Math.max(10,d.r.height/2-4)};o.vk=vk;o.k=k;o.v0=vk[k][1];draw();return}
      pushH();_M.pv.pause();pEnd=null;_M.dragBusy=true;const sc=Math.max(10,d.r.height/2-4),o=d.vol={y0:e.clientY,sc};
      {
      o.bs=new Map(mine().map(q=>{const a=_M.segA(q);return[q,a.vk&&a.vk.length?{vk:a.vk.map(z=>z.slice())}:{vol:a.vol==null?1:a.vol}]}))}
      draw();return}
    if(d.long){/* v340: 長押し→左右: 再生ヘッドからその向きの中間点(無ければ端)までを削除する予定(赤) */
      const dx2=e.clientX-d.lx0,h=d.lp0,ms=mk();
      if(Math.abs(dx2)<12)delR=null;
      /* v472: 修正モード=再生ヘッドのある消した所(グレー)を、印かグレーの端まで戻す */else if(cwMode==='fix'){const rs=mine(),inK=rs.some(q=>h>q.start+1e-3&&h<q.end-1e-3);
        if(inK)delR=null;else if(dx2>0){const m=ms.filter(t=>t<h-0.01),pe=rs.filter(q=>q.end<=h+1e-3).reduce((a,q)=>Math.max(a,q.end),0);delR={a:Math.max(m.length?Math.max(...m):0,pe),b:h,fix:1}}
        else{const m=ms.filter(t=>t>h+0.01),ns=rs.filter(q=>q.start>=h-1e-3).reduce((a,q)=>Math.min(a,q.start),_M.cur.d);delR={a:h,b:Math.min(m.length?Math.min(...m):_M.cur.d,ns),fix:1}}}
      /* v460: 消すのはタップした赤い部分(残す範囲)の端まで(動画の先頭・最後までは消さない) */else if(dx2>0){/* v342: 右へ動かす=左を削除 */const m=ms.filter(t=>t<h-0.01),rg=mine().find(q=>h>=q.start-1e-3&&h<=q.end+1e-3);delR={a:Math.max(m.length?Math.max(...m):0,rg?rg.start:0),b:h}}
      else{const m=ms.filter(t=>t>h+0.01),rg=mine().find(q=>h>=q.start-1e-3&&h<=q.end+1e-3);delR={a:h,b:Math.min(m.length?Math.min(...m):_M.cur.d,rg?rg.end:_M.cur.d)}}
      if(delR&&delR.b-delR.a<1/_M.FPS)delR=null;
      draw();return}
    if(!d.moved){if(Math.abs(dx)>=8||Math.abs(e.clientY-d.y0)>=8)clearTimeout(d.lt);if(Math.abs(dx)<8)return;if(Math.abs(e.clientY-d.y0)>Math.abs(dx)){wdrag=null;return}d.moved=true;_M.dragBusy=true;_M.pv.pause();pEnd=null;if(d.s)histOnce();
      if(!fine||!d.s)d.map=null}
    const span=d.map?(d.map.B-d.map.A):(zoom().B-zoom().A),dt=dx*span/d.r.width;
    if(fine&&d.s){d.s.start=d.a;d.s.end=d.b;edge(d.s,d.side,snap((d.side<0?d.a:d.b)+dt));try{_M.pv.currentTime=d.side<0?d.s.start+0.001:Math.max(d.s.start,d.s.end-1/_M.FPS)}catch(_){}_M.renderTL()}
    else{/* スワイプ: 波形を動かす(真ん中の再生ヘッドの位置が変わる)。v472: 詰めた表示のまま動かす */if(d.u0==null){d.cm=cmap;d.u0=cmap?cmap.t2u(headT()):headT()}let t=Math.max(0,Math.min(_M.cur.d,d.cm?d.cm.u2t(d.u0-dt):d.u0-dt));/* v691: ◇オンの間は◇にピタッと止まる */if(cwMode==='kf'){const u=d.cm?d.cm.t2u:(x=>x),th=10*span/d.r.width;let bd=th;vkOf().concat(vtOf()).forEach(([k])=>{const dd=Math.abs(u(k)-u(t));if(dd<bd){bd=dd;t=k}})}phT=t;_M.want=t;_M.scrub=true;_M.pump();_M.scrub=false}
    draw()});
  const up=e=>{ptrs.delete(e.pointerId);
    if(pinch){if(ptrs.size===0){pinch=null;_M.dragBusy=false}return}
    const d=wdrag;if(!d)return;wdrag=null;_M.dragBusy=false;clearTimeout(d.lt);
    if(d.noop)return;
    if(d.vol){_M.cutMsg('');_M.resetOut();_M.renderSegs();_M.renderTL();draw();return}
    if(d.kd!=null){if(!d.kdDel){_M.pv.pause();phT=null;try{_M.pv.currentTime=d.kd}catch(_){}draw()}return}
    if(d.long){lpT=null;frz=null;const r=delR;delR=null;_M.cutMsg('');
      if(r&&r.fix){const a=snap(r.a),b=snap(r.b);include(a,b);try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}_M.cutMsg('戻しました（端からスワイプで取り消せます）')}
      else if(r){const a=snap(r.a),b=snap(r.b),ms=mk();exclude(a,b);for(let i=ms.length-1;i>=0;i--)if(ms[i]>a+0.01&&ms[i]<b-0.01)ms.splice(i,1);
        try{_M.pv.currentTime=Math.min(_M.cur.d,a<=0.001?b:a)}catch(_){}try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}}
      draw();return}
    if(d.moved){if(phT!=null){const t=phT;phT=null;try{_M.pv.currentTime=t}catch(_){}}if(fine&&d.s)commit(d.side);else draw();return}
    const t=tAt(d.map,d.x0,d.r);
    /* v152: タップ=その範囲を選ぶ(再生位置は動かさない)。範囲の外なら選択を外す。選んだ範囲は左の＞＜でイン、右の＞＜でアウトを1フレーム調整 */
    if(fine){wsel=pickAt(t);draw();return}
    /* v461: 範囲を削除モード=タップした赤いひとかたまり(残す範囲)を消す(グレーになる) */if(window.rngMode){const s2=pickAt(headT());if(s2){pushH();_M.segs.splice(_M.segs.indexOf(s2),1);wsel=null;_M.resetOut();_M.renderSegs();_M.renderTL();draw();_M.cutMsg('');/* v473: 波形の上に「削除しました」を2秒 */wfToast('削除しました')}return}
    /* v683: ◇オンの時は中間点を置かない。波形の下半分をタップ=再生ヘッドの所に音量の◇(今の音量のまま) */
    if(cwMode==='kf'){if(d.y0-d.r.top>d.r.height/2){const h=snap(headT()),vk=vkOf(),px=(d.map.B-d.map.A)*6/d.r.width;if(!vk.some(([t])=>Math.abs(t-h)<px)){pushH();vk.push([h,volAt(h)]);vk.sort((a,b)=>a[0]-b[0]);volSet(a=>{a.vk=vk.map(q=>q.slice())});_M.resetOut();_M.renderSegs();wfToast('音量の◇を置きました')}draw()}else if(window.cutKfAdd&&cutKfAdd())wfToast('ズーム・位置の◇を置きました');return}
    /* v341: タップ=再生ヘッドの位置に中間点を置く。そこに既にあれば消す */
    const ms=mk(),h=headT(),px=(d.map.B-d.map.A)*6/d.r.width,k=ms.findIndex(q=>Math.abs(q-h)<px);
    /* v1080: ↺で戻せるように、置く・消す前に記録 */pushH();if(k>=0)ms.splice(k,1);else ms.push(snap(h));draw()};
  wf.addEventListener('pointerup',up);
  wf.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);lpT=null;delR=null;phT=null;frz=null;if(wdrag)clearTimeout(wdrag.lt);if(!ptrs.size){pinch=null;_M.dragBusy=false}const d=wdrag;wdrag=null;if(d&&d.moved&&fine&&d.s)commit(d.side)});
  /* 動画: タップ=再生/停止、長タップ=選んだ範囲を削除(確認) */
  {const st=document.querySelector('#s1 .stage');let tm=null,lp=false,x0=0,y0=0;
   st.addEventListener('contextmenu',e=>e.preventDefault());
   st.addEventListener('pointerdown',e=>{if(!_M.cur)return;lp=false;x0=e.clientX;y0=e.clientY;clearTimeout(tm);tm=setTimeout(()=>{tm=null;lp=true;_M.buzz()},450)});
   st.addEventListener('pointermove',e=>{if(tm&&Math.hypot(e.clientX-x0,e.clientY-y0)>10){clearTimeout(tm);tm=null}});
   st.addEventListener('pointercancel',()=>{clearTimeout(tm);tm=null;lp=false});
   st.addEventListener('pointerup',()=>{if(lp&&window.cwMode==='kf'){lp=false;return}/* v687: ◇オンの時は長押し削除なし */if(lp){lp=false;_M.dragBusy=false;stopChain();_M.pv.pause();
       if(!fine){if(rIn!=null){_M.cdlg('IN点を消しますか?',[['削除',()=>{rIn=null;draw()},'warn'],['閉じる']])}return}
       const s=okSel();
       if(!s){_M.cdlg('範囲を選んでいません\n波形の色の付いた所をタップすると選べます',[['閉じる']]);return}
       _M.cdlg('選んだ範囲('+(s.end-s.start).toFixed(1)+'秒)を削除しますか?',[['削除する',()=>{pushH();
         _M.segs.splice(_M.segs.indexOf(s),1);wsel=null;_M.resetOut();_M.renderSegs();_M.renderTL();draw()},'warn'],['閉じる']]);return}
     if(!tm)return;clearTimeout(tm);tm=null;if(!_M.cur)return;if(Date.now()-(window.cutDragT||0)<400)return;/* v687: 画面の下2割はタップで再生・停止しない */{const r=st.getBoundingClientRect();if(y0-r.top>r.height*0.8)return}
     /* v155: タップ=カットしていない所も含めて全部再生/停止 */
     if(chain){stopChain();return}if(_M.pv.paused){pEnd=null;_M.pv.play().catch(()=>{})}else{_M.pv.pause();pEnd=null}})}
  /* 範囲を作った・選び直した時に追従 */
  let lastClip=null;
  const _rs=_M.renderSegs;_M.renderSegs=function(){_rs.apply(this,arguments);if(fine&&!okSel()&&_M.cur)wsel=pickAt(_M.pv.currentTime)||mine()[0]||null;draw()};
  const _rc=_M.renderCut;_M.renderCut=function(){if(chain&&_M.cur!==lastClip)stopChain(true);_rc.apply(this,arguments);if(_M.cur!==lastClip){lastClip=_M.cur;rIn=null}if(fine&&!okSel()&&_M.cur)wsel=pickAt(_M.pv.currentTime);draw()};
  draw();
}
window.trJob=trJob;
window.tlSrcAt=()=>{const L=_M.locate(_M.gt),q=L&&_M.segs[L.i];if(!q||!q.clip)return null;return{key:_M.bkey(q.clip.key),raw:q.clip.key,t:q.start+(_M.gt-L.off)*_M.spdOf(q)}};
window.tlSetSrc=(key,t)=>{let best=null,bd=1e9,x=0;for(const q of _M.segs){const d=_M.segD(q);if(q.clip&&(_M.bkey(q.clip.key)===key||q.clip.key===key)&&t>=q.start-1e-3&&t<=q.end+1e-3){const g=x+Math.max(0,Math.min(d,(t-q.start)/_M.spdOf(q))),dd=Math.abs(g-_M.gt);if(dd<bd){bd=dd;best=g}}x+=d}if(best!=null){try{_M.seekGlobal(Math.min(best,Math.max(0,_M.total()-0.001)))}catch(e){}}};
window.tlSrcG=(key,t,near)=>{let best=null,bd=1e9,x=0;for(const q of _M.segs){const d=_M.segD(q);if(q.clip&&(_M.bkey(q.clip.key)===key||q.clip.key===key)&&t>=q.start-1e-3&&t<=q.end+1e-3){const g=x+Math.max(0,Math.min(d,(t-q.start)/_M.spdOf(q))),dd=Math.abs(g-near);if(dd<bd){bd=dd;best=g}}x+=d}return best};
window.tlNavSub=(dir,g)=>{const B=[];let x=0,i=0;while(i<_M.segs.length){const q=_M.segs[i];if(!q.clip){x+=_M.segD(q);i++;continue}const R=_M.segRun(q);let d=0;for(let k=Math.max(i,R[0]);k<=R[1];k++)d+=_M.segD(_M.segs[k]);const a0=x;B.push({a:a0,b:a0+d,c:q.clip});x+=d;i=R[1]+1}
  if(!B.length)return false;const SR=window.subRange;let ci=-1;
  /* v998: 字幕ページの再生ヘッドが今のタイムラインのどのクリップにあるかで決める(開いた時の範囲や最初の並びに頼らない) */if(g!=null)ci=B.findIndex(o=>g>=o.a-1e-3&&g<o.b-1e-3);
  if(ci>=0){}else if(SR){ci=B.findIndex(o=>SR.a<o.b-0.02&&SR.b>o.a+0.02)}else{ci=B.findIndex(o=>o.c===_M.cur)}
  if(ci<0)ci=dir>0?-1:B.length;const ni=ci+(dir>0?1:-1);
  if(ni<0||ni>=B.length)return dir>0?'これが最後のクリップです':'これが最初のクリップです'
  const nb=B[ni],sa=_M.selA,sb=_M.selB;_M.selA=_M.selB=null;try{if(!_M.$('s4').hidden&&window.subClose)window.subClose();window.subRange=null;window.goPage&&window.goPage('字幕',null,{a:nb.a,b:nb.b})}finally{_M.selA=sa;_M.selB=sb}return true};
window.trAll=()=>_M.segs.map(q=>q.clip?({key:_M.bkey(q.clip.key),name:q.clip.name,url:q.clip.url,file:q.clip.file,a:q.start,b:q.end,cn:q.cn}):({key:q.bk,blank:true,fz:q.fz?q.fz.u:null,name:'',a:0,b:q.end-q.start,cn:q.cn}));
window.trRange=(S,nar)=>{const out=[];let x=0;_M.segs.forEach(q=>{const d=_M.segD(q),K=_M.spdOf(q),lo=Math.max(S.a,x),hi=Math.min(S.b,x+d);
    if(hi-lo>1e-6){const o=lo-x,e=hi-x;out.push(q.clip?{key:_M.bkey(q.clip.key),name:q.clip.name,url:q.clip.url,file:q.clip.file,a:q.start+o*K,b:q.start+e*K,cn:q.cn,sp:q.sp,clip:q.clip,seg:q}:{key:q.bk,blank:true,fz:q.fz?q.fz.u:null,name:'',a:o,b:e,cn:q.cn,bo:q.bo})}x+=d});
  if(nar)return Object.assign(out,{c:null});const L=new Map();out.forEach(r=>{if(r.clip)L.set(r.clip,(L.get(r.clip)||0)+r.b-r.a)});let c=null,m=0;L.forEach((v,k)=>{if(v>m){m=v;c=k}});
  return Object.assign(out.filter(r=>r.clip?r.clip===c:c&&r.bo===c.key),{c})};
window.trSrc=()=>_M.segs.filter(q=>q.clip?q.clip===_M.cur:_M.cur&&q.bk&&q.bo===_M.cur.key).map(q=>q.clip?({key:q.clip.key,name:q.clip.name,url:q.clip.url,file:q.clip.file,a:q.start,b:q.end,cn:q.cn,sp:q.sp,seg:q}):({key:q.bk,blank:true,fz:q.fz?q.fz.u:null,name:'',a:0,b:q.end-q.start,cn:q.cn}));
window.blankIns=(key,t,sec)=>{let G=0,k=-1;for(let i=0;i<_M.segs.length;i++){const q=_M.segs[i];if(q.clip&&q.clip.key===key&&t>=q.start-1e-3&&t<=q.end+1e-3){k=i;G+=Math.max(0,Math.min(q.end,t)-q.start)/_M.spdOf(q);break}G+=_M.segD(q)}
  /* v261: 少しずれていても一番近い範囲の端に入れる */if(k<0){let best=null,a=0;_M.segs.forEach((q,i)=>{if(q.clip&&q.clip.key===key){const d=Math.min(Math.abs(t-q.start),Math.abs(t-q.end));if(d<0.3&&(!best||d<best.d))best={d,i,G:a+(Math.abs(t-q.start)<Math.abs(t-q.end)?0:_M.segD(q))}}a+=_M.segD(q)});if(best){k=best.i;G=best.G}}
  if(k<0)return null;const cv0=_M.cview;if(_M.roAll())_M.cview=_M.segs[k].cn||null;const g0=_M.gt;_M.gt=G;_M.insertGap(sec,_M.segs[k].cn,true);
  let a=0,bk=null;for(const q of _M.segs){if(!q.clip&&!q.bk&&Math.abs(a-G)<1e-3&&Math.abs(_M.segD(q)-sec)<1e-3){bk='b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);q.bk=bk;q.bo=key;break}a+=_M.segD(q)}
  if(_M.cview!==cv0){_M.cview=cv0;_M.renderLanes();_M.renderSegs()}_M.gt=g0;try{saveState&&saveState()}catch(e){}return bk};
window.blankFit=(bk,a0,a1)=>{let a=0,k=-1;for(let i=0;i<_M.segs.length;i++){if(_M.segs[i].bk===bk){k=i;break}a+=_M.segD(_M.segs[i])}if(k<0)return false;
  const d=_M.segD(_M.segs[k]),L=Math.max(0.1,Math.min(d,a1-a0)),cut=d-L;if(cut<0.05)return false;const cn=_M.segs[k].cn;
  _M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();_M.segs[k].start=0;_M.segs[k].end=L;const e0=a+L;
  _M.items.forEach(o=>{if(_M.corners.length&&o.cn!==cn)return;if(o.start>=a+d-1e-6){o.start-=cut;o.end-=cut}else if(o.end>e0+1e-6&&o.start<a+d){o.end=Math.max(o.start+0.05,o.end-Math.min(cut,o.end-e0))}});
  if(_M.corners.length)_M.cornerSync();else _M.cornerRebase();_M.resetOut();_M.renderLanes();_M.renderSegs();try{saveState&&saveState()}catch(e){}return true};
window.blankSet=(bk,L)=>{let a=0,k=-1;for(let i=0;i<_M.segs.length;i++){if(_M.segs[i].bk===bk){k=i;break}a+=_M.segD(_M.segs[i])}if(k<0)return false;
  const d=_M.segD(_M.segs[k]);L=Math.max(0.2,L);if(Math.abs(L-d)<0.02)return false;if(L<d)return window.blankFit(bk,0,L);
  const add=L-d,cn=_M.segs[k].cn;_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();_M.segs[k].start=0;_M.segs[k].end=L;
  _M.items.forEach(o=>{if(_M.corners.length&&o.cn!==cn)return;if(o.start>=a+d-1e-6){o.start+=add;o.end+=add}else if(o.lane===6&&o.end>a+d-1e-6){o.end+=add}});
  if(_M.corners.length)_M.cornerSync();else _M.cornerRebase();_M.resetOut();_M.renderLanes();_M.renderSegs();try{saveState&&saveState()}catch(e){}return true};
window.clipCut=(key,t1,t2,exact)=>{const i=exact?_M.segs.indexOf(exact):-1;
  const f=exact?(i<0?null:{i,a:_M.segs.slice(0,i).reduce((a,q)=>a+_M.segD(q),0)}):segAtClip(key,(t1+t2)/2);
  if(!f)return false;const q=_M.segs[f.i],min=exact?1e-6:0.02;t1=Math.max(q.start,t1);t2=Math.min(q.end,t2);const cut=t2-t1;if(cut<min)return false;
  const K=_M.spdOf(q),G1=f.a+(t1-q.start)/K,G2=G1+cut/K,cn=q.cn;_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();
  /* v717: 頭の切れ目(sp)は残す。後ろ側は同じクリップの続き */const ps=[];if(t1-q.start>min)ps.push({clip:q.clip,start:q.start,end:t1,cn,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx)});if(q.end-t2>min)ps.push({clip:q.clip,start:t2,end:q.end,cn,sp:ps.length?undefined:q.sp,spd:q.spd,fx:_M.fxC(q.fx)});_M.segs.splice(f.i,1,...ps);
  _M.items.forEach(o=>{if(_M.corners.length&&o.cn!==cn)return;if(o.start>=G2-1e-6){o.start-=G2-G1;o.end-=G2-G1}else if(o.end>G1+1e-6&&o.start<G2){const s0=Math.max(o.start,G1),e0=Math.min(o.end,G2);o.end=Math.max(o.start+0.05,o.end-(e0-s0))}});
  segDone();return true};
window.clipExt=(key,t,tn)=>{let a=0,k=-1,end=tn>t;for(let i=0;i<_M.segs.length;i++){const q=_M.segs[i];if(q.clip&&q.clip.key===key&&Math.abs((end?q.end:q.start)-t)<0.05){k=i;break}a+=_M.segD(q)}if(k<0)return null;
  const q=_M.segs[k];tn=end?Math.min(q.clip.d||tn,tn):Math.max(0,tn);
  /* 同じ動画の他の範囲と重ならない所まで */_M.segs.forEach(o=>{if(o===q||!o.clip||o.clip.key!==key)return;if(end&&o.start>=q.end-1e-3)tn=Math.min(tn,o.start);if(!end&&o.end<=q.start+1e-3)tn=Math.max(tn,o.end)});const add=Math.abs(tn-(end?q.end:q.start));if(add<0.02)return null;const G=end?a+_M.segD(q):a,cn=q.cn,addG=add/_M.spdOf(q);
  _M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();if(end)q.end=tn;else q.start=tn;
  _M.items.forEach(o=>{if(_M.corners.length&&o.cn!==cn)return;if(o.start>=G-1e-6){o.start+=addG;o.end+=addG}else if(o.lane===6&&o.end>G-1e-6){o.end+=addG}});
  segDone();return tn};
window.clipSplit=(key,t)=>{const f=segAtClip(key,t);if(!f)return false;const q=_M.segs[f.i];if(t<q.start+0.05||t>q.end-0.05)return false;_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();
  /* v717: 分けてもタイムラインでは1つのクリップのまま(カット画面の✂と同じ。sp を付けない) */_M.segs.splice(f.i,1,{clip:q.clip,start:q.start,end:t,cn:q.cn,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx)},{clip:q.clip,start:t,end:q.end,cn:q.cn,spd:q.spd,fx:_M.fxC(q.fx)});segDone();return true};
window.mkOf=(key,mk)=>{const c=_M.clips.find(c=>c.key===key);if(!c||!window.cutMks)return null;if(!cutMks.has(c)){if(!mk)return null;cutMks.set(c,[])}return cutMks.get(c)};
window.segSnap=()=>({s:_M.segs.map(segCl),i:_M.cloneItems()});
window.segSig=()=>{try{return JSON.stringify([_M.segs.map(q=>[q.clip?q.clip.key:'gap',q.start,q.end,q.cn,q.bk,q.bo,q.sp,q.spd,q.fx||null,q.nf,q.bg,q.fz?q.fz.t:0]),window.cutMks?[...cutMks].filter(([c,a])=>a&&a.length).map(([c,a])=>[c.key,a]):[]])}catch(e){return ''}};
window.mkSnap=()=>window.cutMks?[...cutMks].map(([c,a])=>[c,a.slice()]):[];
window.mkRest=L=>{if(!window.cutMks||!L)return;cutMks.clear();L.forEach(([c,a])=>{if(_M.clips.includes(c))cutMks.set(c,a.slice())})};
window.segRest=S=>{if(!S)return;_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();_M.segs=S.s.map(segCl);_M.items=S.i.map(o=>({...o}));segDone()};
window.blankDel=bk=>{let a=0,k=-1;for(let i=0;i<_M.segs.length;i++){if(_M.segs[i].bk===bk){k=i;break}a+=_M.segD(_M.segs[i])}if(k<0)return;
  const d=_M.segD(_M.segs[k]),cn=_M.segs[k].cn;_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();_M.segs.splice(k,1);
  _M.items.forEach(o=>{if(_M.corners.length&&o.cn!==cn)return;if(o.start>=a+d-1e-6){o.start-=d;o.end-=d}else if(o.end>a+1e-6&&o.start<a+d){o.end=Math.max(o.start+0.05,o.end-Math.min(d,o.end-a))}});
  if(_M.corners.length)_M.cornerSync();else _M.cornerRebase();_M.resetOut();_M.renderLanes();_M.renderSegs();try{saveState&&saveState()}catch(e){}};
window.blankKeep=(key,keep)=>{const del=_M.segs.filter(q=>q.bk&&q.bo===key&&!q.fz&&!keep.has(q.bk))/* v749: 一時停止は空白文字が無くても消さない */.map(q=>q.bk);del.forEach(b=>window.blankDel(b));return del.length};
window.fzImg=fzImg;
window.fzIns=(key,t,sec,u)=>{fzImg(u);const bk=window.blankIns(key,t,sec);if(!bk)return null;const q=_M.segs.find(z=>z.bk===bk);if(!q)return null;q.fz={u,t,k:key};try{_M.renderSegs();saveState&&saveState()}catch(e){}return bk};
window.fzAt=bk=>{const q=_M.segs.find(z=>z.bk===bk&&z.fz);return q?{bk,sec:_M.segD(q),u:q.fz.u}:null};
_M.$('cTr').onclick=async()=>{if(!window.trSrc().length){_M.cdlg('先に残す範囲を作ってください',[['閉じる']]);return}_M.pv.pause();if(!window.subOpen)return;
  const go=()=>{window.blankKeep(_M.cur.key,new Set());window.subOpen(true,false,true)};
  if(window.subHas&&await window.subHas(_M.cur.key))_M.cdlg('字幕ページをまっさらにしてから始めます。\nこの動画の今の字幕は消えます。',[['まっさらにする',go],['やめる']]);else go()};
_M.$('cTrR').onclick=()=>{if(!window.trSrc().length){_M.cdlg('先に残す範囲を作ってください',[['閉じる']]);return}_M.pv.pause();window.subOpen&&window.subOpen(true,true)};
}
return{fzImg,$run}};
