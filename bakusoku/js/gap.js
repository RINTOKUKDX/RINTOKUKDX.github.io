/* v1129: 部品分け 本体から切り出し — 空白を入れる(insertGap・tsAddBlankClip・insertTextGap・約55行)(tools/extract-part.js で作った)。
   window.BKGap(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKGap=function(_M){
function insertGap(sec,cnF,force){
  if(_M.roAll()&&!force){_M.flashSel('先に上のコーナーを選んでください');return}
  const t=_M.gt;let a=0,idx=_M.segs.length,split=null;
  for(let k=0;k<_M.segs.length;k++){const q=_M.segs[k],d=_M.segD(q);
    if(t<=a+1e-6){idx=k;break}
    if(t<a+d-1e-6){split={k,off:t-a};break}
    a+=d;}
  _M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();
  if(split){const q=_M.segs[split.k],cut=q.start+split.off*_M.spdOf(q);
    _M.segs.splice(split.k,1,{clip:q.clip,start:q.start,end:cut,cn:q.cn,spd:q.spd,fx:_M.fxC(q.fx)},{clip:q.clip,start:cut,end:q.end,cn:q.cn,spd:q.spd,fx:_M.fxC(q.fx)});idx=split.k+1}
  const gcn=split?_M.segs[idx-1].cn:(cnF||(_M.cview&&_M.segs.some(q=>q.cn===_M.cview)?_M.cview:null)||(_M.segs[idx-1]||_M.segs[idx]||{}).cn);
  _M.segs.splice(idx,0,{clip:null,start:0,end:sec,cn:gcn});
  const extra=[];
  if(_M.corners.length){_M.itemCn();
    _M.items.forEach(o=>{if(o.cn!==gcn||(o.full&&!o.cfid))return;
      if(o.start>=t-1e-6){o.start+=sec;o.end+=sec;return}
      if(o.lane===6&&o.end>t+1e-6){o.end+=sec;return}
      if(o.end>t+1e-6&&!o.cfid){if(o.lane===5)extra.push({...o,id:_M.itemId++,start:t+sec,end:o.end+sec,off:(o.off||0)+(t-o.start)});/* v229: ナレーションは後ろを消さずにずらす */o.end=t}});
    _M.items.push(...extra);
    _M.cornerSync();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(t);return gcn}
  _M.items.slice().forEach(o=>{
    if(o.start>=t-1e-6){o.start+=sec;o.end+=sec;return}
    if(o.end<=t+1e-6)return;
    if(o.lane===6){o.end+=sec;return}/* v247: BGMは空白の分のばす */
    // 全レーン: 空白の位置で切って、後ろをずらす
    const r={...o,id:_M.itemId++,start:t+sec,end:o.end+sec,full:false};
    if(o.lane===5)r.off=(o.off||0)+(t-o.start);
    o.end=t;o.full=false;extra.push(r);
  });
  // 右側の切れた部分は作らない(削除)。v229: ナレーションだけは残す
  _M.items.push(...extra.filter(r=>r.lane===5));
  _M.cornerRebase();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(t);
}

function insertTextGap(sec){
  const t=_M.gt;if(_M.roAll()){_M.flashSel('先に上のコーナーを選んでください');return}
  const gcn=insertGap(sec);
  const it={id:_M.itemId++,lane:3,start:t,end:t+sec,text:'',sample:false,cn:gcn};
  _M.items.push(it);_M.selItem=it;_M.actLane=4;
  _M.renderLanes();_M.openEd(it);
}
/* 元の場所で動く文(本体が _gap.$run() で呼ぶ) */
function $run(){
window.tsAddBlankClip=(text,bg,sec)=>{
  if(!String(text||'').trim())return '文字を入力してください';
  if(!/^#[0-9a-f]{6}$/i.test(bg))return '背景色が不正です';
  sec=Number(sec);if(!Number.isFinite(sec)||sec<.2||sec>60)return '表示時間は0.2～60秒にしてください';
  if(_M.roAll())return '先にコーナーを選択してください';
  const t=_M.gt,gcn=insertGap(sec);
  let a=0,found=false;for(const q of _M.segs){if(!q.clip&&!q.bk&&Math.abs(a-t)<.01&&Math.abs(_M.segD(q)-sec)<.01){q.bg=bg;found=true;break}a+=_M.segD(q)}
  if(!found)return '空白クリップを作成できませんでした';
  const it={id:_M.itemId++,lane:3,start:t,end:t+sec,text:String(text),cn:gcn};
  _M.items.push(it);_M.selItem=it;_M.actLane=3;
  _M.renderLanes();_M.renderSegs();_M.seekGlobal(t);
  try{saveState&&saveState()}catch(e){}
  return '';
};
}
return{insertGap,insertTextGap,$run}};
