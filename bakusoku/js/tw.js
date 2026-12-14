/* v1116: 部品分け 本体から切り出し — 再生画面の下の音声波形(tw・なぞって頭出し・ピンチ)(tools/extract-part.js で作った)。
   window.BKTw(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKTw=function(_M){
/* v251: BGM表示の時だけ、プレビューの真下に音声波形(字幕ページと同じ: 赤い線=再生位置は真ん中、スワイプ=動かす、2本指=拡大縮小、タップ=その位置へ) */
const tw=document.createElement('canvas');
let twZ=6,twMap=null,twSig='',twPk=null,twMx=1,twDrag=null,twPinch=null,twPv=null;const twP=new Map();
const twR=()=>_M.cview&&_M.cR&&_M.cIdx(_M.cview)>=0?_M.viewR():{a:0,b:_M.total()},twC=t=>{const r=twR();return Math.max(r.a,Math.min(r.b-0.001,t))};
/* v358: 波形はどの表示でも出す */const twOn=()=>!_M.$('s2').hidden&&_M.segs.length>0;
function twData(){const sig=_M.segs.map(s=>(s.clip?s.clip.key:'-')+':'+s.start.toFixed(3)+':'+s.end.toFixed(3)+':'+_M.spdOf(s)).join('|');
  if(sig===twSig)return twPk;twSig=sig;const n=Math.ceil(_M.total()*50)+1,a=new Uint8Array(n);let x=0,wait=false;
  /* v619: その動画の使っている範囲だけ読む(範囲が変わったら読み足す) */const rsOf=c=>_M.segs.filter(q=>q.clip===c).map(q=>[q.start,q.end]),rsig=c=>rsOf(c).map(r=>r[0].toFixed(2)+'-'+r[1].toFixed(2)).join(',')+'|'+_M.wfQ;
  _M.segs.forEach(s=>{const d=_M.segD(s),K=_M.spdOf(s);if(s.clip){const P=s.clip._pk,sg=rsig(s.clip);
    if(P&&s.clip._pkS!==sg&&!s.clip._pkW){wait=true;s.clip._pkW=1;_M.clipPeaksR(s.clip,rsOf(s.clip)).then(q=>{s.clip._pkW=0;if(q){s.clip._pk=q;s.clip._pkS=sg;twSig='';drawTW()}})}
    if(P){const o=Math.round(x*50);for(let i=0;i<d*50&&o+i<n;i++)a[o+i]=P[Math.floor(s.start*50+i*K)]||0}
    else{wait=true;/* v423: 待ちの登録は動画ごとに1回だけ(描くたびに増えて、波形ができた瞬間に何千回も描き直して固まっていた) */if(!s.clip._pkW){s.clip._pkW=1;_M.clipPeaksR(s.clip,rsOf(s.clip)).then(q=>{s.clip._pkW=0;if(q){s.clip._pk=q;s.clip._pkS=sg;twSig='';drawTW()}})}}}x+=d});
  if(wait)twSig='';twMx=1;for(const v of a)if(v>twMx)twMx=v;twPk=a;return a}
/* v421: 波形を素早くスワイプした時、頭出しを指の動きごとに頼むと詰まって固まるので、線と波形はすぐ動かし、頭出しは前のが終わってから最後の位置だけ */
let twBusy=false,twWant=null;
function twSeek(t){twWant=t;_M.gt=t;_M.updatePlayhead();if(twBusy)return;twBusy=true;
  (async()=>{try{while(twWant!=null){const x=twWant;twWant=null;await Promise.race([_M.seekGlobal(x),new Promise(r=>setTimeout(r,1500))])}}finally{twBusy=false}})()}
function drawTW(t){
  const show=twOn();if(tw.style.display!==(show?'block':'none'))tw.style.display=show?'block':'none';if(!show)return;
  const{w:W,h:H}=_M.szOf(tw);if(!W){_M.szC.delete(tw);return}const dp=devicePixelRatio||1;
  if(tw.width!==W*dp){tw.width=W*dp;tw.height=H*dp}const x=tw.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);
  const pk=twData(),cs=_M.cssV(),ct=t!=null?t:_M.gt,A=ct-twZ/2,B=ct+twZ/2,sx=v=>(v-A)/(B-A)*W,VR=twR(),T=VR.b;twMap={A,B,W};
  /* v446: 波形が暗くて見にくい → 明るく */x.fillStyle='rgba(225,232,245,.9)';
  for(let px=0;px<W;px+=2){const t0=A+(B-A)*px/W,t1=A+(B-A)*(px+2)/W;if(t1<VR.a||t0>T)continue;let m=0;
    for(let i=Math.max(Math.ceil(VR.a*50),Math.floor(t0*50));i<Math.ceil(t1*50)&&i<pk.length&&i<T*50;i++)if(pk[i]>m)m=pk[i];
    const h=Math.max(1,(m/twMx)*(H-6));x.fillRect(px,(H-h)/2,1.5,h)}
  x.fillStyle=cs.muted||'#999';let o=0;_M.segs.forEach((s,k)=>{if(k&&o>A&&o<B&&o>VR.a+1e-3&&o<T-1e-3)x.fillRect(sx(o),0,1,H);o+=_M.segD(s)});
  if(_M.selA!=null){const b=_M.selB!=null?_M.selB:_M.selA;x.fillStyle='rgba(70,150,255,.28)';x.fillRect(sx(Math.min(_M.selA,b)),0,Math.max(2,Math.abs(sx(b)-sx(_M.selA))),H);x.fillStyle='#4a96ff';x.fillRect(sx(_M.selA)-1,0,2,H);if(_M.selB!=null)x.fillRect(sx(_M.selB)-1,0,2,H)}
  /* v590: ✂の長押しスワイプで消える所を赤く */if(twPv!=null){const q=_M.twPvR(twPv);if(q){x.fillStyle='rgba(224,69,58,.45)';x.fillRect(sx(q.a),0,Math.max(2,sx(q.b)-sx(q.a)),H)}}
  x.fillStyle=cs.warn||'#d33';x.fillRect(W/2-1,0,2.5,H)}

/* 元の場所で動く文(本体が _tw.$run() で呼ぶ) */
function $run(){
tw.id='tw';
tw.style.cssText='display:none;width:100%;height:64px;background:var(--panel);touch-action:pan-y';
{
  const pv=_M.$('pvSec');pv.parentNode.insertBefore(tw,pv.nextSibling);
  /* v705: 波形の左に再生ボタン(カット画面と同じ)。押すと⏯と同じ(続けて再生・再生中に押すと止まる) */{const q=document.createElement('button');q.id='twPlay';q.type='button';q.setAttribute('aria-label','再生・停止');q.textContent='▶';tw.parentNode.insertBefore(q,tw.nextSibling);const sh=()=>{const d=tw.style.display==='block'?'':'none';if(q.style.display!==d)q.style.display=d;const t=_M.playing?'⏸':'▶';if(q.textContent!==t)q.textContent=t};q.onclick=()=>{_M.togglePlay();sh()};setInterval(()=>{if(!_M.$('s2').hidden)sh()},250);sh()}
  tw.addEventListener('contextmenu',e=>e.preventDefault());
  tw.addEventListener('touchmove',e=>{if(twPinch||(twDrag&&(twDrag.moved||twDrag.lp)))e.preventDefault()},{passive:false});
  tw.addEventListener('pointerdown',e=>{if(!twMap)return;try{tw.setPointerCapture(e.pointerId)}catch(_){}twP.set(e.pointerId,e.clientX);
    if(twP.size===2){const[a,b]=[...twP.values()];twDrag=null;twPinch={d0:Math.max(20,Math.abs(b-a)),z0:twZ};return}
    if(twP.size>2)return;const d0={x0:e.clientX,y0:e.clientY,t0:_M.gt,map:{...twMap},moved:false,lp:false,dir:0,r:tw.getBoundingClientRect()};twDrag=d0;
    /* v590: ✂ON中は長押し→左右スワイプで、再生ヘッドからそのクリップの端までを消す(字幕と同じ動き) */
    if(_M.cutMode&&!_M.selMode)d0.tm=setTimeout(()=>{if(twDrag!==d0||d0.moved)return;d0.lp=true;_M.pausePreview();try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}twPv=0;drawTW();_M.tlPvDraw();_M.flashSel('離す=クリップ削除／右へ=左側／左へ=右側を削除')},450)});
  tw.addEventListener('pointermove',e=>{if(!twP.has(e.pointerId))return;twP.set(e.pointerId,e.clientX);
    if(twPinch){if(twP.size<2)return;const[a,b]=[...twP.values()],d=Math.max(20,Math.abs(b-a));twZ=Math.max(0.5,Math.min(Math.max(2,_M.total()+2),twPinch.z0*twPinch.d0/d));drawTW();return}
    const d=twDrag;if(!d)return;const dx=e.clientX-d.x0;
    if(d.lp){const k=Math.abs(dx)>16?-Math.sign(dx):0;if(k!==d.dir){d.dir=k;twPv=k;drawTW();_M.tlPvDraw()}return}
    if(!d.moved){if(Math.abs(dx)<8)return;if(Math.abs(e.clientY-d.y0)>Math.abs(dx)){twDrag=null;return}d.moved=true;clearTimeout(d.tm);_M.pausePreview()}
    twSeek(twC(d.t0-dx*twZ/d.r.width))/* v678: 波形にはマグネットを付けない */});
  const up=e=>{twP.delete(e.pointerId);if(twPinch){if(!twP.size)twPinch=null;return}const d=twDrag;twDrag=null;if(d)clearTimeout(d.tm);if(d&&d.lp){twPv=null;drawTW();_M.tlPvDraw();_M.tlDelSide(d.dir);return}if(!d||d.moved)return;
    if(_M.selMode){_M.pausePreview();_M.selTap();return}
    if(_M.cutMode){_M.pausePreview();_M.doCut();try{navigator.vibrate&&navigator.vibrate(30)}catch(x){}return}
    _M.pausePreview();_M.seekGlobal(twC(d.map.A+(d.map.B-d.map.A)*(d.x0-d.r.left)/d.r.width))};
  tw.addEventListener('pointerup',up);tw.addEventListener('pointercancel',e=>{twP.delete(e.pointerId);if(!twP.size)twPinch=null;if(twDrag)clearTimeout(twDrag.tm);if(twDrag&&twDrag.lp){twPv=null;drawTW();_M.tlPvDraw()}twDrag=null});
  addEventListener('resize',()=>drawTW());
}
}
return{drawTW,tw,twR,twSeek,$run,get twPv(){return twPv},set twPv(v){twPv=v}}};
