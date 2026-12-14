/* v1101: 部品分け 本体から切り出し — クリップをつかんで動かす・長さを変える(bindDrag・隣に当たった時 nbHit・上下スライドで音量 tlVol)(tools/extract-part.js で作った)。
   window.BKDrag(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKDrag=function(_M){
/* v801: ←→でクリップの長さを変えて隣に当たった時。振動1回＋当たった隣のクリップを赤く(離すか離れたら戻す) */
let nbS=null;
function nbHit(it,side,hit){let nb=null;if(hit){const[lo,hi]=_M.bounds(it);nb=_M.items.find(o=>o!==it&&o.lane===it.lane&&(o.row||0)===(it.row||0)&&(side<0?Math.abs(o.end-lo)<1e-6:Math.abs(o.start-hi)<1e-6))||null}
  const key=hit?(nb?nb.id:'lim'):null;if(key===nbS)return;
  if(nbS&&nbS!=='lim'){const o=_M.items.find(x=>x.id===nbS),e=o&&_M.blkEl.get(o);if(e)e.classList.remove('hitnb')}
  if(key){try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}if(nb){const e=_M.blkEl.get(nb);if(e)e.classList.add('hitnb')}}
  nbS=key}
/* v1017: タイムラインの上下スライドで音量(BGM=0〜200%・動画=0〜500%。動画は◇があれば◇ごと上下) */
function tlVolStart(V){if(V.k==='b'){_M.pushHist();V.v0=_M.bgmV(V.it)}else{_M.segHist();V.bs=new Map(V.ss.map(q=>{const a=_M.segA(q);return[q,a.vk&&a.vk.length?{vk:a.vk.map(z=>z.slice())}:{vol:a.vol==null?1:a.vol}]}))}}
function tlVolSet(V,dv){const C=(v,mx)=>{v=Math.max(0,Math.min(mx,v));if(Math.abs(v-1)<0.03)v=1;return Math.round(v*100)/100};
  if(V.k==='b'){const v=C(V.v0+dv,2);V.it.vol=v;V.it.text=_M.bgmText(V.it);_M.flashSel('BGMの音量 '+Math.round(v*100)+'%');return v}
  let sh=null;V.ss.forEach(q=>{const b=V.bs.get(q);q.fx=_M.fxC(q.fx)||{};const a=q.fx.a=Object.assign({},q.fx.a||{});if(b.vk)a.vk=b.vk.map(([t,v])=>[t,C(v+dv,5)]);else{a.vol=C(b.vol+dv,5);if(sh==null)sh=a.vol;if(a.vol===1)delete a.vol}if(!Object.keys(a).length)delete q.fx.a;if(!Object.keys(q.fx).length)delete q.fx});
  _M.flashSel('動画の音量 '+(sh!=null?Math.round(sh*100)+'%':(dv>=0?'+':'')+Math.round(dv*100)+'%'));return sh}
function bindDrag(b,it,menu,rl){
  const openMenu=()=>menu?menu():_M.blkMenu(it),longMenu=()=>_M.blkLong(it);
  b.addEventListener('pointerdown',e=>{
    if(_M.roLane(rl!=null?rl:it.lane)){/* v1056: 「全て」表示の1回目のタップはBlockを選ぶだけで並びが変わる。続けての2回目=このクリップのダブルタップ */if(it.lane!==5&&it.lane!==6&&!_M.multiMode)window.__lnOpen={it,t:Date.now()};return}
    if(_M.multiMode){_M.multiBlockDown(e,it,b);return}
    e.stopPropagation();const lnC=_M.rowsOf(it.lane)>1&&_M.lnRows(it.lane)===1;/* v1056: 閉じている(1段に重ねた)レーンでは端のつまみを使わない */const hd=lnC?null:e.target.closest('.hd'),mode=hd?(hd.classList.contains('l')?'l':'r'):'m';
    const viaHd=!!hd&&_M.selItem!==it;
    if(viaHd){_M.selItem=it;_M.actLane=it.lane;b.classList.add('sel')}
    const wasSel=_M.selItem===it;let panned=false;if(wasSel)_M.actLane=it.lane;
    const sx=e.clientX,sy=e.clientY,o0={s:it.start,e:it.end,off:it.off||0};let moved=false,lp=false,lpT2=0;
    if(!hd)lpT2=setTimeout(()=>{if(window.tlJB)return;/* v821: 🧲つなぎ目スライド中 */lp=true;_M.buzz();},450);
    if(hd)_M.dragBusy=true;
    try{b.setPointerCapture(e.pointerId)}catch(x){}
    const mv=ev=>{
      if(_M.pinching||window.tlJB||window.tlVS)return;
      const far=Math.abs(ev.clientX-sx)>10||Math.abs(ev.clientY-sy)>10;
      if(!lp&&far)clearTimeout(lpT2);
      if(lp){if(!moved){if(Math.abs(ev.clientX-sx)<8)return;moved=true;_M.pushHist();it.full=false;b.classList.add('dragging')}}
      else{
      if(!wasSel){if(Math.abs(ev.clientX-sx)>6)panned=true;return}
      if(!moved){if(Math.abs(ev.clientX-sx)<6)return;moved=true;_M.dragBusy=true;_M.pushHist();it.full=false;b.classList.add('dragging')}}
      const dx=(ev.clientX-sx)/_M.pps,[lo,hi]=_M.bounds(it);let s=o0.s,en=o0.e;
      if(mode==='m'){const len=o0.e-o0.s;s=_M.snapMove(o0.s+dx,len,it);s=Math.max(lo,Math.min(s,hi-len));en=s+len}
      else if(mode==='l'){/* v801: ←は引っ付かない。隣のクリップに当たったら止めて、コリっと振動＋当たった隣を赤く */const raw=o0.s+dx;s=Math.max(lo,Math.min(_M.snapEdge(raw,it),o0.e-_M.MINLEN));nbHit(it,-1,raw<lo-1e-6);if(it.lane===5||it.lane===6||it.lane===8){s=Math.max(s,o0.s-o0.off);it.off=o0.off+(s-o0.s)}}
      else{const raw=o0.e+dx;en=Math.min(hi,Math.max(_M.snapEdge(raw,it),o0.s+_M.MINLEN));nbHit(it,1,raw>hi+1e-6);if(it.lane===5&&it.dur)en=Math.min(en,o0.s+it.dur-o0.off);if(it.lane===8){const c=_M.ovClip(it);if(c)en=Math.min(en,o0.s+c.d-o0.off)}}
      it.start=s;it.end=en;
      [b,_M.blkEl.get(it),_M.mirEl.get(it)].forEach(el=>{if(el){el.style.left=(s*_M.pps)+'px';_M.bW(el,(en-s)*_M.pps)}});
    };
    const end=()=>{clearTimeout(lpT2);nbHit(it,0,false);_M.snapHitK=null;_M.snapLine(null);b.removeEventListener('pointermove',mv);b.removeEventListener('pointerup',up);b.removeEventListener('pointercancel',cancel)};
    const after=()=>{if(mode==='m')_M.seekGlobal(it.start+0.01);else{const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderPreview();sc.scrollLeft=x}};
    const up=()=>{if(window.tlJB||window.tlVS){end();return}const wasLp=lp;end();
      if(moved){b.classList.remove('dragging');_M.selItem=it;_M.actLane=it.lane;{const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderLanes();sc.scrollLeft=x}after();return}
      if(wasLp&&!_M.pinchUsed){/* v848: 見出しの長押し=テンプレート一覧(変更・編集・削除・新規作成) */if(it.lane===2&&!moved)_M.hdLaneMenu(it);return}
      /* タップでは何もしない(ダブルタップは長タップと同じ) */
      if(viaHd){_M.selItem=null;b.classList.remove('sel')}
      /* v541: タップ=アクティブにする(再生画面のスワイプ・ピンチの相手)。もう一度タップでやめる */
      if(it.lane!==5&&!panned&&!_M.panGuard&&!_M.pinchUsed&&!viaHd){/* v793: BGMもタップ=アクティブ(□が出る) */const was=_M.selItem===it;_M.selVid=null;
        /* v1056: アクティブなクリップをもう一度タップ=少し待ってから外す(ダブルタップの1回目で外してレーンが閉じ、2回目が別のレーンに当たっていた) */if(was){if(window.__deselT)clearTimeout(window.__deselT.t);window.__deselT={it,t:setTimeout(()=>{const D=window.__deselT;window.__deselT=null;if(D&&_M.selItem===D.it){_M.selItem=null;_M.actLane=null;const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderLanes();sc.scrollLeft=x}},400)}}
        else{_M.selItem=it;_M.actLane=it.lane;if(lnC)window.__lnOpen={it,t:Date.now()};/* v1056: 閉じていたレーンが開いて並びが変わるので、続けてのタップ(2回目)はどこに当たってもこのクリップのダブルタップにする */const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderLanes();sc.scrollLeft=x}}
      /* v247: BGM タップ=次の曲 / ダブルタップ=設定 */
      if(it.lane===6){if(panned||_M.panGuard||_M.pinchUsed)return;clearTimeout(_M.bgmTapT);if(_M.dbl(it,sx))_M.bgmDlg(it);return}/* v787: タップで次の曲に変わる動きはやめた(ダブルタップ=設定) */
      /* v361: ナレーション ダブルタップ=インスペクタ */if(it.lane===5){if(!panned&&!_M.panGuard&&!_M.pinchUsed&&_M.dbl(it,sx))_M.itemIns(it);return}
      /* v623 */if(it.lane===10){if(!panned&&!_M.panGuard&&!_M.pinchUsed&&_M.dbl(it,sx))_M.sbItemIns(it);return}
      /* v637 */if(it.lane===11){if(!panned&&!_M.panGuard&&!_M.pinchUsed&&_M.dbl(it,sx))_M.fxIns(it);return}
      if(!panned&&!_M.panGuard&&!_M.pinchUsed&&_M.dbl(it,sx))openMenu()};
    const cancel=()=>{end();if(moved){_M.renderLanes()}};
    b.addEventListener('pointermove',mv);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',cancel);
  });
}
return{bindDrag,nbHit,tlVolSet,tlVolStart}};
