/* v1126: 部品分け 本体から切り出し — タイムラインを指で動かす・ピンチ(scr のタッチ・約60行)(tools/extract-part.js で作った)。
   window.BKTlPan(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKTlPan=function(_M){

/* 元の場所で動く文(本体が _tlPan.$run() で呼ぶ) */
function $run(){
{
  const scr=_M.$('scr'),ptr=new Map();let p0=null,panX=null,panMoved=0,raf=0,want=null,panRaw=0,panSn=null;
  /* v425: ピンチ中は毎コマ作り直さず、前に作った絵を横に伸び縮みさせる(0.25秒ごとと指を離した時だけ作り直す) */
  let rP=0,rT=0,lastW=null;const cvEl=_M.$('cv');
  const apply=()=>{raf=0;if(!want)return;const w=want;want=null;lastW=w;
    if(_M.pinching&&rP&&performance.now()-rT<250){const k=w.pps/rP;cvEl.style.transformOrigin=(_M.vA()*rP)+'px 0';cvEl.style.transform='scaleX('+k+')';scr.scrollLeft=(_M.gt-_M.vA())*w.pps;return}
    lastW=null;_M.pps=w.pps;_M.renderLanes();rP=_M.pps;rT=performance.now();scr.scrollLeft=(_M.gt-_M.vA())*_M.pps};
  scr.style.touchAction='pan-y';
  let dl=null;/* v785: ✂ON・レーンをアクティブにしている時、暗いレーンの上でも長押し→左右スワイプで削除(波形と同じ) */
  const inDim=e=>[...document.querySelectorAll('#cv .lane.ldim')].some(l=>{const r=l.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom});
  let vsl=null;/* v1017: 選んだBGM・選んだ動画の下半分(音声波形)を上下にスライド=そのクリップの音量(上=大きく) */
  scr.addEventListener('touchmove',e=>{if(((dl&&dl.lp)||(_M._tlMag.tlJG&&_M._tlMag.tlJG.lp)||vsl)&&e.cancelable)e.preventDefault()},{passive:false});
  scr.addEventListener('pointerdown',e=>{
    const r=scr.getBoundingClientRect();
    ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
    vsl=null;if(!_M.multiMode&&!_M.selMode&&ptr.size===1&&!e.target.closest('.hd')){const L=e.target.closest('.lane'),li=L?+L.dataset.ln:-1;
      if(li===6&&_M.selItem&&_M.selItem.lane===6&&_M.items.includes(_M.selItem)&&!_M.roLane(6)&&e.target.closest('.blk')===_M.blkEl.get(_M.selItem))vsl={k:'b',it:_M.selItem};
      else if(li===7&&_M.selVid&&_M.segs.includes(_M.selVid)&&(_M.actLane===0||_M.actLane===7)){const t=(e.clientX-_M.$('cv').getBoundingClientRect().left)/_M.pps,Lc=_M.locate(t);if(Lc&&_M.segs[Lc.i]&&_M.sameRun(_M.selVid,_M.segs[Lc.i])){const[a,b]=_M.visBlk(_M.segs.indexOf(_M.selVid));vsl={k:'v',ss:_M.segs.slice(a,b+1)}}}
      if(vsl){vsl.x0=e.clientX;vsl.y0=e.clientY;vsl.on=false}}
    /* v821: 🧲のつなぎ目の目印(│←││↔││→│)の上を長押し→左右スライドで長さを変える */
    _M._tlMag.tlJG=null;window.tlJB=false;if(!_M.selMode&&!_M.multiMode&&ptr.size===1){/* v829: 選んだクリップの端のつまみの上でも(つなぎ目と重なって長押しが効かなかった) */const m=_M.tlOnAct(e.target)?null:_M.tlJointAt(_M.gt)/* v850: アクティブなクリップの上は、クリップの移動だけ(誤爆防止)。長さを変えるのはその外 */;
      if(m){{/* v845: 目印(←↔→)が出ている間は、タイムラインのどこを長押ししても(別のレーン・クリップの外でも。字幕ページと同じ) */
        const J={...m,x0:e.clientX,y0:e.clientY,lp:false,moved:false,t:m.b,ch:false,P:m.p&&{s:m.p.start,e:m.p.end,off:m.p.off||0},N:m.n&&{s:m.n.start,e:m.n.end,off:m.n.off||0},lo:m.n&&!m.v?_M.bounds(m.n)[0]:0,hi:m.p&&!m.v?_M.bounds(m.p)[1]:0};
        J.tm=setTimeout(()=>{if(_M._tlMag.tlJG!==J||J.moved)return;J.lp=true;window.tlJB=true;panX=null;_M.pausePreview();try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}_M.tlMagDraw();
          _M.flashSel(J.k==='both'?'左右にスライド=両方の長さが変わります':J.k==='R'?'左右にスライド=右のクリップの長さが変わります（隣には食い込みません）':'左右にスライド=左のクリップの長さが変わります（隣には食い込みません）')},400);_M._tlMag.tlJG=J}}}
    dl=null;if(!_M._tlMag.tlJG&&_M.cutMode&&!_M.selMode&&!_M.multiMode&&_M.actLane!=null&&ptr.size===1&&inDim(e)){const d0={x0:e.clientX,y0:e.clientY,lp:false,dir:0,moved:false};d0.tm=setTimeout(()=>{if(dl!==d0||d0.moved)return;d0.lp=true;panX=null;_M.pausePreview();try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}_M._tw.twPv=0;_M.drawTW();_M.tlPvDraw();_M.flashSel('離す=クリップ削除／右へ=左側／左へ=右側を削除')},450);dl=d0}
    if(ptr.size===2){_M.pinching=true;_M.pinchUsed=true;const [a,b]=[...ptr.values()];
      const fx=(a.x+b.x)/2-r.left;p0={d:Math.hypot(a.x-b.x,a.y-b.y)||1,pps:_M.pps,t:(scr.scrollLeft+fx)/_M.pps+_M.vA()};panX=null}
    else if(!_M.multiMode&&ptr.size===1&&!e.target.closest('.blk.sel,.blk.edit,.gbar,.hd')){panX=e.clientX;panMoved=0;panRaw=scr.scrollLeft;panSn=null}
  },true);
  scr.addEventListener('pointermove',e=>{
    const o=ptr.get(e.pointerId);if(!o)return;
    const px=o.x;o.x=e.clientX;o.y=e.clientY;
    if(vsl&&ptr.size===1){const dx=e.clientX-vsl.x0,dy=e.clientY-vsl.y0;
      if(!vsl.on){if(Math.abs(dy)>=8&&Math.abs(dy)>Math.abs(dx)){vsl.on=true;window.tlVS=true;panX=null;_M.panGuard=true;_M.dragBusy=true;if(_M._tlMag.tlJG){clearTimeout(_M._tlMag.tlJG.tm);_M._tlMag.tlJG=null}if(dl){clearTimeout(dl.tm);dl=null}_M.pausePreview();_M.tlVolStart(vsl)}else if(Math.abs(dx)>8)vsl=null}
      if(vsl&&vsl.on){_M.tlVolSet(vsl,-dy/150);return}}else if(vsl&&ptr.size>1)vsl=null;
    if(_M._tlMag.tlJG&&e.pointerId!=null){const J=_M._tlMag.tlJG,dx=e.clientX-J.x0;if(J.lp){if(ptr.size===1)_M.tlJointMove(J,J.b-dx/_M.pps);return}if(Math.hypot(dx,e.clientY-J.y0)>8){clearTimeout(J.tm);J.moved=true;_M._tlMag.tlJG=null}else return}
    if(dl){const dx=e.clientX-dl.x0;if(dl.lp){const k=Math.abs(dx)>16?-Math.sign(dx):0;if(k!==dl.dir){dl.dir=k;_M._tw.twPv=k;_M.drawTW();_M.tlPvDraw()}return}if(Math.hypot(dx,e.clientY-dl.y0)>8){clearTimeout(dl.tm);dl.moved=true}else if(!dl.moved)return}/* v796: 長押しを待つ間は少しの指のぶれで横に送らない(コリコリ・再生ヘッドが動くのを防ぐ) */
    if(ptr.size>=2&&p0){const [a,b]=[...ptr.values()],r=scr.getBoundingClientRect();
      const d=Math.hypot(a.x-b.x,a.y-b.y),fx=(a.x+b.x)/2-r.left;
      /* v431: 一番小さくすると全体(コーナー表示ならそのコーナー全体)が1画面に入るまで */const V0=_M.viewR(),fit=_M.pinchMin();want={pps:Math.max(Math.min(6,fit),Math.min(240,p0.pps*d/p0.d)),t:p0.t,fx};if(!raf)raf=requestAnimationFrame(apply)}
    else if(_M.dragBusy){panX=null}
    else if(panX!=null&&ptr.size===1){panMoved+=Math.abs(e.clientX-px);if(panMoved>6){_M.panGuard=true;/* v661: 横に送った位置へ動画の再生位置を動かす */if(_M.playing)_M.pausePreview();const V=_M.viewR(),a=_M.cview?V.a:0,b=_M.cview?V.b:_M.total();
      /* v671→v758: マグネット(3段式)。v761: クリップの端に指14px分で引っ付く */panRaw-=e.clientX-px;let t=Math.max(a,Math.min(b,panRaw/_M.pps+_M.vA()));{const mk=_M.tlMagAt(t);if(mk&&mk.snap&&mk.b>=a-1e-6&&mk.b<=b+1e-6)t=mk.b;
      /* v829: 振動は目印(←↔→)の種類が変わった時(字幕ページと同じ。←→=コリ、↔=コリコリ)。🧲オフでも */const jm=_M.tlJointAt(t),kk=jm?jm.i+jm.k+'@'+jm.b.toFixed(3):null;if(kk!==panSn){if(jm)try{navigator.vibrate&&navigator.vibrate(jm.k==='both'?[12,70,12]:12)}catch(x){}panSn=kk}}
      scr.scrollLeft=(t-_M.vA())*_M.pps;_M.twSeek(t)}}
  },true);
  /* v783: ✂ON・レーンをアクティブにしている時、暗くなっている(触れない)レーンをタップしても再生ヘッドの位置で分割 */
  const dimTap=e=>{if(!_M.cutMode||_M.selMode||_M.multiMode||_M.actLane==null||panX==null||panMoved>6||_M.panGuard||_M.pinchUsed||ptr.size!==1||!ptr.has(e.pointerId))return false;
    return [...document.querySelectorAll('#cv .lane.ldim')].some(l=>{const r=l.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom})};
  const up=e=>{if(vsl&&ptr.has(e.pointerId)){const V=vsl;vsl=null;setTimeout(()=>{window.tlVS=false},0);if(V.on){const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderLanes();sc.scrollLeft=x;if(V.k==='v')_M.renderPreview()}}
    if(_M._tlMag.tlJG&&ptr.has(e.pointerId)){const J=_M._tlMag.tlJG;_M._tlMag.tlJG=null;clearTimeout(J.tm);if(J.lp){_M.snapHitK=null;_M.snapLine(null);if(!J.v)_M.nbHit(J.p||J.n,0,false);setTimeout(()=>{window.tlJB=false},0);
      if(J.ch&&e.type!=='pointerup'){[[J.p,J.P],[J.n,J.N]].forEach(([o,O])=>{if(o&&O){o.start=O.s;o.end=O.e;if(O.off||o.off)o.off=O.off}})}
      {const sc=_M.$('scr'),x=sc.scrollLeft;if(J.v&&J.ch)_M.resetOut();_M.renderLanes();if(J.v&&J.ch)_M.renderSegs();if(J.ch){_M.renderPreview();sc.scrollLeft=x;_M.seekGlobal(_M.gt)}else sc.scrollLeft=x}
      if(J.ch&&e.type==='pointerup')_M.flashSel('長さを変えました');}}
    const lpd=dl&&dl.lp?dl:null;if(dl){clearTimeout(dl.tm);dl=null}const dt=e.type==='pointerup'&&dimTap(e);ptr.delete(e.pointerId);if(ptr.size<2){p0=null;rP=0;if(lastW){want=lastW;if(!raf)raf=requestAnimationFrame(apply)}}if(!ptr.size){_M.pinching=false;panX=null;_M.dragBusy=false;setTimeout(()=>{_M.pinchUsed=false;_M.panGuard=false},300)}
    if(dt){_M.pausePreview();_M.doCut();try{navigator.vibrate&&navigator.vibrate(30)}catch(x){}}
    if(lpd){_M._tw.twPv=null;_M.drawTW();_M.tlPvDraw();if(e.type==='pointerup')_M.tlDelSide(lpd.dir)}};
  addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
  addEventListener('touchend',e=>{if(!e.touches.length){_M.dragBusy=false}},true);
}
}
return{$run}};
