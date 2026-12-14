/* v1115: 部品分け 本体から切り出し — タイムラインの🧲(引っ付く)とつなぎ目のスライド(clipEdges・tlMag・tlJoint・magnetSnap)(tools/extract-part.js で作った)。
   window.BKTlMag(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKTlMag=function(_M){
/* v671: クリップの端(同じ動画の続きは1つのクリップ。空白も1つ)の時刻の一覧 */function clipEdges(){const E=[0];let x=0;for(let k=0;k<_M.segs.length;){const R=_M.segRun(_M.segs[k]),e=R[1]>=k?R[1]:k;let d=0;for(let j=k;j<=e;j++)d+=_M.segD(_M.segs[j]);x+=d;E.push(x);k=e+1}return E}
/* v758: タイムラインの🧲は3段式(window.tlMag: 'act'=アクティブなレーンのみ / 'all'=全てのレーン / 'off'=無し)。字幕ページの🧲と同じ動き:
   つなぎ目の±8px=│↔│(引っ付く)、少し左(8〜20px)=│←│(右のクリップの頭)、少し右=│→│(左のクリップのお尻)。くっついた時に振動(←→=コリ、↔=コリコリ) */
const TMG1=8,TMG2=20;
/* v1000: 再生ヘッドの🧲と目印(←↔→)はアクティブなレーンだけ(無ければ動画)。v999で全レーンにした時、CHを選んでいても動画の目印をつかんで動画が動いていた。
   ほかのレーンのクリップの端に引っ付くのは、伸ばす・縮める・動かす途中(snapEdge/snapMove)だけ */
function tlMagLanes(){if(window.tlMag==='off')return [];return [_M.actLane==null||_M.actLane===7?0:_M.actLane]}
function tlLaneIv(i){if(i===0){const E=clipEdges(),R=[];for(let k=1;k<E.length;k++)if(E[k]-E[k-1]>1e-4)R.push({a:E[k-1],b:E[k]});return R}
  return _M.items.filter(o=>o.lane===i&&!o.pk&&o.end-o.start>=0.01&&(!_M.cview||_M.cIdx(o.cn)<0||o.cn===_M.cview)).map(o=>({a:o.start,b:o.end})).sort((x,y)=>x.a-y.a)}
/* v761: ←↔→は一旦やめ。元の動き(クリップの端に指14px分で引っ付く)を、選んだレーンの端で */
function tlMagAt(t){let best=null,bd=14/_M.pps;for(const i of tlMagLanes())for(const g of tlLaneIv(i))for(const E of [g.a,g.b]){const d=Math.abs(E-t);if(d<=bd){bd=d;best=E}}return best==null?null:{b:best,snap:true}}

/* 各レーンの目印 │↔│ │←│ │→│ を再生ヘッドの近くに出す(再生中は出さない) */
/* v821: 字幕ページと同じ🧲のつなぎ目スライド(動画・動画音声のレーン以外)。再生ヘッドがつなぎ目の±8px=│↔│(両方)、左=│→│(左のクリップのお尻)、右=│←│(右のクリップの頭)。
   目印を長押し→左右スライドで長さを変える(向きは字幕ページと同じ)。←→は隣に食い込まず、当たったら振動＋隣を赤く */
let tlJG=null;
/* v854: アクティブなクリップ(選んだクリップ・選んだ動画のまとまり)の上か */function tlOnAct(t){const b=t&&t.closest&&t.closest('.blk');if(!b)return false;if(b.classList.contains('sel'))return true;const L=b._ss||(b._sg?[b._sg]:null);return !!(_M.selVid&&L&&L.some(q=>_M.sameRun(_M.selVid,q)))}
function tlJointAt(t){if(_M.playing||_M.roAll())return null;/* v829: 🧲オフでも目印とスライドは使える(くっつかないだけ) */let best=null;
  const pick=(i,c,v)=>{const d=(t-c.b)*_M.pps,ad=Math.abs(d);if(ad>TMG2+1e-6||(best&&ad>=best.ad))return;const snap=ad<=TMG1;
    const k=c.p&&c.n?(snap?'both':d<0?'L':'R'):c.n?'R':'L';best={i,k,b:c.b,p:c.p,n:c.n,snap,ad,v}};
  for(const i of (window.tlMag==='off'?[_M.actLane==null||_M.actLane===7?0:_M.actLane]:tlMagLanes())){if(i===7)continue;
    /* v823: 動画のレーンも同じ。まとまり(同じ動画の続き)の境目がつなぎ目。動画は詰まって並ぶので、長さを変えると後ろが前後に動く */
    if(i===0){let x=0,k=0;const V=_M.cview?_M.viewR():null;while(k<_M.segs.length){const R=_M.segRun(_M.segs[k]),e=R[1]>=k?R[1]:k;const a=x;for(let j=k;j<=e;j++)x+=_M.segD(_M.segs[j]);
        if(!V||(x>V.a-1e-3&&a<V.b+1e-3)){if(k===0)pick(0,{b:0,p:null,n:_M.segs[0]},true);pick(0,{b:x,p:_M.segs[e],n:_M.segs[e+1]||null},true)}k=e+1}continue}
    const rows=new Map();
    _M.items.forEach(o=>{if(o.lane!==i||o.end-o.start<0.01||(_M.cview&&_M.cIdx(o.cn)>=0&&o.cn!==_M.cview))return;const r=o.row||0;if(!rows.has(r))rows.set(r,[]);rows.get(r).push(o)});
    rows.forEach(R=>{R.sort((a,b)=>a.start-b.start);const C=[];
      R.forEach((g,k)=>{const n=R[k+1];if(n&&Math.abs(n.start-g.end)<0.05)C.push({b:g.end,p:g,n});else{C.push({b:g.end,p:g,n:null});if(n)C.push({b:n.start,p:null,n})}});
      if(R[0])C.push({b:R[0].start,p:null,n:R[0]});
      C.forEach(c=>pick(i,c,false))})}
  return best}

/* 音のクリップは元の長さより外へ伸ばせない(頭=off、お尻=元の長さ) */
function tlSrcLo(o,s0,off0){return o.lane===5||o.lane===6||o.lane===8?s0-off0:-1e9}
function tlSrcHi(o,s0,e0,off0){if(o.lane===5&&o.dur)return s0+o.dur-off0;if(o.lane===8){const c=_M.ovClip(o);if(c)return s0+c.d-off0}return 1e9}
/* v823: 動画のつなぎ目。↔=左のお尻と右の頭を同じだけ(全体の長さは同じ)、→=左のお尻、←=右の頭(後ろが前後に動く)。元の動画の外・同じ動画の別の所には食い込まない(当たったら振動) */
function tlJointMoveV(J,raw){const p=J.p,n=J.n,P=J.P,N=J.N,sp=_M.spdOf(p),sn=_M.spdOf(n);let D=raw-J.b,hit=0;
  const Bp=p&&_M.segBounds(p),Bn=n&&_M.segBounds(n);
  let lo=-1e9,hi=1e9;
  if(p&&(J.k==='both'||J.k==='L')){lo=Math.max(lo,(p.start+_M.MINLEN*sp-P.e)/sp);if(p.clip)hi=Math.min(hi,(Bp.hi-P.e)/sp)}
  if(n&&(J.k==='both'||J.k==='R')){hi=Math.min(hi,(n.end-_M.MINLEN*sn-N.s)/sn);if(n.clip)lo=Math.max(lo,(Bn.lo-N.s)/sn)}
  if(J.k==='L'&&D>hi+1e-6)hit=1;if(J.k==='R'&&D<lo-1e-6)hit=1;D=Math.max(lo,Math.min(hi,D));
  if(Math.abs(D-(J.D||0))>1e-6&&!J.ch){J.ch=true;_M.segHist()}J.D=D;
  if(p&&(J.k==='both'||J.k==='L'))p.end=P.e+D*sp;
  if(n&&(J.k==='both'||J.k==='R'))n.start=N.s+D*sn;
  J.t=J.k==='R'?J.b:J.b+D;_M.layoutVideo();
  if(hit&&!J.hit){try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}}J.hit=!!hit;tlMagDraw()}
function tlJointMove(J,raw){if(J.v){tlJointMoveV(J,raw);return}const p=J.p,n=J.n,P=J.P,N=J.N;let t=_M.snapEdge(raw,[p,n].filter(Boolean),true)/* v998: 目印(←↔→)で長さを変える時も🧲で引っ付く */,hit=0;
  if(J.k==='both'){t=Math.max(p.start+_M.MINLEN,N?tlSrcLo(n,N.s,N.off):-1e9,Math.min(n.end-_M.MINLEN,P?tlSrcHi(p,P.s,P.e,P.off):1e9,t))}
  else if(J.k==='R'){const lo=Math.max(J.lo,tlSrcLo(n,N.s,N.off));if(t<lo-1e-6){t=lo;hit=1}t=Math.min(n.end-_M.MINLEN,t)}
  else{const hi=Math.min(J.hi,tlSrcHi(p,P.s,P.e,P.off));if(t>hi+1e-6){t=hi;hit=1}t=Math.max(p.start+_M.MINLEN,t)}
  if(Math.abs(t-J.t)>1e-6&&!J.ch){J.ch=true;_M.pushHist()}J.t=t;
  if(p&&(J.k==='both'||J.k==='L')){p.end=t}
  if(n&&(J.k==='both'||J.k==='R')){n.start=t;if(n.lane===5||n.lane===6||n.lane===8)n.off=N.off+(t-N.s)}
  [p,n].forEach(o=>{if(!o)return;o.full=false;[_M.blkEl.get(o),_M.mirEl.get(o)].forEach(el=>{if(el){el.style.left=(o.start*_M.pps)+'px';_M.bW(el,(o.end-o.start)*_M.pps)}})});
  if(J.k==='R')_M.nbHit(n,-1,!!hit);else if(J.k==='L')_M.nbHit(p,1,!!hit);
  tlMagDraw()}
function tlMagDraw(){const cv=_M.$('cv');if(!cv)return;cv.querySelectorAll('.tmk').forEach(e=>e.remove());
  const m=tlJG&&tlJG.lp?{i:tlJG.i,k:tlJG.k,b:tlJG.t}:tlJointAt(_M.gt);if(!m)return;const ln=cv.querySelector('.lane[data-ln="'+m.i+'"]');if(!ln)return;
  const c=m.k==='both'?'#ffd23a':'#fff',e=document.createElement('div');e.className='tmk';
  e.style.cssText='position:absolute;top:0;bottom:0;left:'+(m.b*_M.pps-9)+'px;width:18px;z-index:9;pointer-events:none;border-left:2.5px solid '+c+';border-right:2.5px solid '+c+';box-sizing:border-box';
  const s=document.createElement('span');s.textContent=m.k==='both'?'↔':m.k==='R'?'←':'→';s.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.78);color:'+c+';font:bold 14px/20px sans-serif;width:30px;text-align:center;border-radius:6px';
  e.appendChild(s);ln.appendChild(e)}

/* v672: マグネット。t を、クリップの端に近ければ端へ吸い付かせる(thr=秒、st.sn=今吸い付いている端。吸い付いた瞬間に軽く振動) */function magnetSnap(t,thr,st){let best=null,bd=thr;for(const E of clipEdges()){const d=Math.abs(E-t);if(d<=bd){bd=d;best=E}}if(best!=null)t=best;if(best!==st.sn){if(best!=null)try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}st.sn=best}return t}
/* 元の場所で動く文(本体が _tlMag.$run() で呼ぶ) */
function $run(){
window.tlMagAt=tlMagAt;
window.tlJointAt=tlJointAt;
window.tlMagDraw=tlMagDraw;
}
return{clipEdges,tlMagLanes,tlJointAt,tlJointMove,tlMagAt,tlMagDraw,tlOnAct,$run,get tlJG(){return tlJG},set tlJG(v){tlJG=v}}};
