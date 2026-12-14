/* v1095: 部品分け 本体から切り出し — 引っ付く(スナップ)の先・縦線・振動(snapTargets・snapPt・snapLine・snapEdge・snapMove)(tools/extract-part.js で作った)。
   window.BKSnap(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKSnap=function(_M){
function snapTargets(except,noGt){const ex=Array.isArray(except)?except:[except];
  /* v999: 🧲無しなら引っ付かない。引っ付く先はタイムラインに見えているクリップの端だけ(カットページの切れ目・字幕ページの字幕には引っ付かない) */
  if(window.tlMag==='off')return [];
  const t=noGt?[0,_M.total()]:[0,_M.total(),_M.gt];
  try{_M.clipEdges().forEach(e=>t.push(e))}catch(e){}
  let L=null;try{L=_M.ordNow()}catch(e){}
  _M.items.forEach(o=>{if(ex.includes(o)||o.pk||o.end-o.start<0.01||(L&&!L.includes(o.lane))||(_M.cview&&_M.cIdx(o.cn)>=0&&o.cn!==_M.cview))return;t.push(o.start,o.end)});
  return t;
}
function snapPt(x,it){const th=10/_M.pps;let best=x,bd=th;
  snapTargets(it).forEach(t=>{const d=Math.abs(t-x);if(d<bd){bd=d;best=t}});return best}
/* v999: 引っ付いた所に縦線(全部のレーンを通す)。t=null で消す */
function snapLine(t){const cv=_M.$('cv');if(!cv)return;cv.querySelectorAll('.snl').forEach(e=>e.remove());if(t==null)return;
  cv.querySelectorAll('.lane').forEach(ln=>{const e=document.createElement('div');e.className='snl';e.style.cssText='position:absolute;top:0;bottom:0;left:'+(t*_M.pps-1)+'px;width:2px;background:#ffd23a;box-shadow:0 0 4px #ffd23a;z-index:10;pointer-events:none';ln.appendChild(e)})}
/* v986: 長さを変える(←→)時も、ほかのクリップ・切れ目・字幕の端・再生ヘッドに引っ付く(隣のクリップには食い込まないのは v801 のまま) */
function snapEdge(x,it,noGt){const th=14/_M.pps;let best=x,bd=th,hk=null;
  snapTargets(it,noGt).forEach(t=>{const d=Math.abs(t-x);if(d<bd){bd=d;best=t;hk='x'+t.toFixed(3)}});
  if(hk!==_M.snapHitK){_M.snapHitK=hk;if(hk)try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}snapLine(hk?best:null)}return best}
function snapMove(s,len,it){const th=14/_M.pps;let best=s,bd=th,hk=null;
  snapTargets(it).forEach(t=>{const d1=Math.abs(t-s),d2=Math.abs(t-(s+len));
    if(d1<bd){bd=d1;best=t;hk='s'+t.toFixed(3)}if(d2<bd){bd=d2;best=t-len;hk='e'+t.toFixed(3)}});
  if(hk!==_M.snapHitK){_M.snapHitK=hk;if(hk)try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}snapLine(hk?+hk.slice(1):null)}return best}
return{snapEdge,snapLine,snapMove}};
