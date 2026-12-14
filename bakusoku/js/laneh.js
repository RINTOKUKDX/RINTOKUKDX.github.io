/* v1130: 部品分け 本体から切り出し — レーンの高さ(指で変える・段の数・保存・約30行)(tools/extract-part.js で作った)。
   window.BKLaneH(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKLaneH=function(_M){
let lpT=0,lpFlag=false;const smallL=new Set();
let laneSc=1,adjLane=false,rlQ=0;
function rlDown(e){
  const id=e.pointerId;let lastY=e.clientY,y0=e.clientY,sc0=laneSc,moved=false,fired=false,t=0;
  if(!adjLane)t=setTimeout(()=>{adjLane=true;fired=true;y0=lastY;sc0=laneSc;_M.renderLanes()},500);
  const mv=ev=>{if(ev.pointerId!==id)return;lastY=ev.clientY;
    if(!adjLane){if(Math.abs(ev.clientY-y0)>10)clearTimeout(t);return}
    const dy=ev.clientY-y0;if(Math.abs(dy)>6)moved=true;
    if(moved||fired){laneSc=Math.max(0.4,Math.min(2.5,sc0+dy/120));if(!rlQ)rlQ=requestAnimationFrame(()=>{rlQ=0;_M.renderLanes()})}};
  const up=ev=>{if(ev.pointerId!==id)return;clearTimeout(t);
    removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
    if(adjLane&&!fired&&!moved){adjLane=false;_M.renderLanes();return}
    if(!adjLane&&!fired&&Math.abs(lastY-y0)<10){/* v620: 選んだレーンがあれば「表示」=そのレーンだけ／それ以外(「全体」)=全部 */if(_M.insPick){_M.insPick=false;_M.lselDim();_M.flashSel('挿入をやめました')}else if(_M.lset==='sel'){_M.lblSel.clear();_M.lblSelSave();_M.lSelMode=false;_M.setLset('all')}else if(_M.lSelMode){_M.lSelMode=false;if(_M.lblSel.size)_M.setLset('sel');else _M.renderLanes()}else{_M.lSelMode=true;_M.lblSel.clear();_M.lblSelSave();_M.actLane=null;_M.selItem=null;if(!_M.ed.hidden)_M.closeEd();_M.renderLanes()}}};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
}
const customH={};
/* v543: 同じ種類のクリップが重なる時の「レーンを追加」=同じ種類のレーンの下に1段足す(it.row=1,2…)。高さは段の数だけ増える */
const rowsOf=i=>{let m=0;for(const o of _M.items)if(o.lane===i&&(o.row||0)>m)m=o.row;return m+1};
const laneH0=i=>(i===7&&(i=0),_M.autoH)?(_M.autoA&&!_M.ldimOf(i)?_M.autoA:_M.autoO&&_M.ldimOf(i)?_M.autoO:_M.autoH):customH[i]!=null?customH[i]:Math.round((i===0?76:smallL.has(i)?40:_M.actLane===i?112:76)*laneSc);
const laneH=i=>_M.autoH&&_M.autoM[i]?_M.autoM[i]:laneH0(i)*_M.lnRows(i);
const LSK='cutapp-lanes';

const saveLanes=()=>{try{localStorage.setItem(LSK,JSON.stringify({sc:laneSc,h:customH,sm:[...smallL],lo:_M.lowOpen}))}catch(e){}};
function lblAdj(e,i){
  const id=e.pointerId,y0=e.clientY,h0=laneH(i);
  const mv=ev=>{if(ev.pointerId!==id)return;customH[i]=Math.max(28,Math.min(260,Math.round(h0+ev.clientY-y0)));if(!rlQ)rlQ=requestAnimationFrame(()=>{rlQ=0;_M.renderLanes()})};
  const up=ev=>{if(ev.pointerId!==id)return;removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
}
/* 元の場所で動く文(本体が _laneH.$run() で呼ぶ) */
function $run(){
try{const s=JSON.parse(localStorage.getItem(LSK)||'null');if(s){laneSc=s.sc||1;Object.assign(customH,s.h||{});_M.lowOpen=!!s.lo}}catch(e){}
}
return{laneH,lblAdj,rlDown,rowsOf,saveLanes,smallL,$run,get adjLane(){return adjLane},set adjLane(v){adjLane=v},get lpFlag(){return lpFlag},set lpFlag(v){lpFlag=v},get lpT(){return lpT},set lpT(v){lpT=v}}};
