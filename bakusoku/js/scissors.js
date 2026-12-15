/* v1098: 部品分け 本体から切り出し — ✂の切る・消す(splitIt・splitSegAt・tlDelSide・itDelSide・消える所を赤く・削除のお知らせ)(tools/extract-part.js で作った)。
   window.BKScissors(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKScissors=function(_M){
/* v1148: 動画と一緒に [a,b) を詰める。a,b は倍速を反映したタイムラインの秒数。 */
function cutLinkedItems(a,b,cn){
  const d=b-a,eps=1e-6,kept=[];
  if(_M.corners.length)_M.itemCn();
  for(const o of _M.items){
    const s=o.start,e=o.end;
    if(o.full||o.lane===6||(_M.corners.length&&o.cn!==cn)||e<=s||e<=a+eps){kept.push(o);continue}
    if(s>=b-eps){o.start=s-d;o.end=e-d;kept.push(o);continue}
    if(s>=a-eps&&e<=b+eps)continue;
    const media=o.lane===5||o.lane===8;
    if(media&&s<a-eps&&e>b+eps){
      /* 音声・動画2が切れ目をまたぐ場合、後半は削除分を飛ばした素材位置から再生する。 */
      const right={...o,id:_M.itemId++,start:a,end:e-d,off:(o.off||0)+b-s};
      if(o.fx)right.fx=_M.fxC(o.fx);
      /* 元の両端のフェードは残し、新しくできたつなぎ目には付けない。 */
      delete o.fo;delete o.foc;delete right.fi;delete right.fic;delete right.ixd;delete right.ixdc;
      o.end=a;kept.push(o,right);continue;
    }
    if(media&&s>=a-eps)o.off=(o.off||0)+b-s;
    o.start=Math.min(s,a);o.end=e>b?e-d:a;
    if(o.end>o.start+eps)kept.push(o);
  }
  _M.items=kept;
  if(_M.selItem&&!kept.includes(_M.selItem))_M.selItem=null;
}
/* v590: ✂の長押しスワイプ。dir<0=再生ヘッドの左側(そのクリップの頭まで)を消す／dir>0=右側(終わりまで)。消した所は詰める(後ろの字幕・ナレーションなども一緒に前へ) */
/* v782: ✂の対象。選んだクリップ／アクティブなレーン(動画以外)の再生ヘッドの所のクリップ。無ければ動画(全部のレーンが詰まる) */
function cutItTgt(){if(_M.selItem&&_M.items.includes(_M.selItem))return _M.selItem;if(_M.actLane==null||_M.actLane===0||_M.actLane===7)return null;return _M.items.find(o=>o.lane===_M.actLane&&_M.gt>o.start&&_M.gt<o.end)||false}
function twPvR(dir){if(dir==null)return null;{const it=cutItTgt();if(it===false)return null;if(it)return !dir?{a:it.start,b:it.end,lane:it.lane}:dir<0?(_M.gt>it.start?{a:it.start,b:_M.gt,lane:it.lane}:null):(_M.gt<it.end?{a:_M.gt,b:it.end,lane:it.lane}:null)}const L=_M.locate(_M.gt),q=L&&_M.segs[L.i];if(!q||!q.clip)return null;const[ia,ib]=_M.visBlk(L.i),A=_M.cumAt(ia),B=_M.cumAt(ib)+_M.segD(_M.segs[ib]);if(!dir)return{a:A,b:B};return dir<0?{a:A,b:_M.gt}:{a:_M.gt,b:B}}
function tlDelSide(dir){
  if(_M.roAll()){_M.flashSel('先に上のコーナーを選んでください');return}
  {const it=cutItTgt();if(it===false){_M.flashSel('再生ヘッドの所にクリップがありません');return}if(it){itDelSide(dir,it);return}}
  const L=_M.locate(_M.gt),q=L&&_M.segs[L.i];if(!q||!q.clip){_M.flashSel('ここでは削除できません');return}
  /* v796: 消せる範囲はタイムラインのクリップ(✂で分けた所まで)。カットページの細かい範囲(無音カット)ごとではない */
  const k=L.i,[ia,ib]=_M.visBlk(k),A=_M.cumAt(ia),B=_M.cumAt(ib)+_M.segD(_M.segs[ib]),cut=q.start+(_M.gt-L.off)*_M.spdOf(q);
  if(dir&&(dir<0?_M.gt-A:B-_M.gt)<0.2){_M.flashSel('ここでは削除できません');return}
  _M.segHist();_M.segU[_M.segU.length-1].rb=true;_M.segU[_M.segU.length-1].items=_M.cloneItems();
  const ra=dir>0?_M.gt:A,rb=dir<0?_M.gt:B,dl=rb-ra;
  const left=cut>q.start+1e-3?{clip:q.clip,start:q.start,end:cut,cn:q.cn,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx)}:null,right=cut<q.end-1e-3?{clip:q.clip,start:cut,end:q.end,cn:q.cn,sp:1,spd:q.spd,fx:_M.fxC(q.fx)}:null;
  let keep=!dir?[]:dir<0?[right,..._M.segs.slice(k+1,ib+1)].filter(Boolean):[..._M.segs.slice(ia,k),left].filter(Boolean);
  if(dir<0&&keep.length)keep[0].sp=1;
  /* v783: 動画のレーンをアクティブにしている時は動画だけ消して空白にする(他のレーンはそのまま) */
  if(_M.actLane===0||_M.actLane===7){const g={clip:null,start:0,end:dl,cn:q.cn};
    _M.segs.splice(ia,ib-ia+1,...(!dir?[g]:dir<0?[g,...keep]:[...keep,g]));_M.cornerSync();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(_M.gt);_M.flashSel(!dir?'動画を削除して空白にしました':(dir<0?'左側':'右側')+'を動画だけ削除して空白にしました');return}
  cutLinkedItems(ra,rb,q.cn);
  _M.segs.splice(ia,ib-ia+1,...keep);
  const ng=dir>0?_M.gt:ra;
  _M.cornerSync();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(ng);
  if(!dir)tlDelToast();else _M.flashSel((dir<0?'左側':'右側')+'を削除して詰めました')}
/* v782: アクティブなレーンのクリップを✂の長押しで消す(そのレーンだけ・詰めない) */
function itDelSide(dir,it){if(dir&&(dir<0?_M.gt-it.start:it.end-_M.gt)<_M.MINLEN){_M.flashSel('ここでは削除できません');return}
  _M.pushHist();if(!dir){_M.items=_M.items.filter(o=>o!==it);if(_M.selItem===it)_M.selItem=null;_M.flashSel('クリップを削除しました')}
  else if(dir<0){if(it.lane===5||it.lane===6||it.lane===8)it.off=(it.off||0)+(_M.gt-it.start);it.start=_M.gt;it.full=false;_M.flashSel('左側を削除しました')}
  else{it.end=_M.gt;it.full=false;_M.flashSel('右側を削除しました')}
  _M.renderLanes();_M.renderPreview()}
/* v782: ✂の長押し中、消える所をタイムラインのクリップにも赤く出す(動画の時は全部のレーン) */
function tlPvDraw(){const cv=_M.$('cv');if(!cv)return;const r=_M.twPv!=null?twPvR(_M.twPv):null;const k=r?r.a.toFixed(3)+'|'+r.b.toFixed(3)+'|'+(r.lane==null?(_M.actLane===0||_M.actLane===7?'v':'all'):r.lane)+'|'+_M.pps:'';
  if(cv._pvk===k&&(!k||cv.querySelector('.tlpvr')))return;cv._pvk=k;cv.querySelectorAll('.tlpvr').forEach(e=>e.remove());if(!r)return;
  cv.querySelectorAll('.lane').forEach(ln=>{if(r.lane!=null&&+ln.dataset.ln!==r.lane)return;if(r.lane==null&&(_M.actLane===0||_M.actLane===7)&&+ln.dataset.ln!==0&&+ln.dataset.ln!==7)return;const d=document.createElement('div');d.className='tlpvr';d.style.left=(r.a*_M.pps)+'px';d.style.width=Math.max(2,(r.b-r.a)*_M.pps)+'px';ln.appendChild(d)})}
/* v782: ✂ON・レーンを選んでいない時のタップ=タイムライン全体(全部のレーン)を再生ヘッドで縦に分割 */
function splitIt(it,t){const n={...it,id:_M.itemId++,start:t,sample:false,full:false};if(it.sb)n.sb={...it.sb};if(it.fxl)n.fxl=_M.fxClone(it.fxl);if(it.lane===5||it.lane===6||it.lane===8)n.off=(it.off||0)+(t-it.start);it.end=t;it.full=false;_M.items.push(n)}
/* v945: カットページで分かれた所(タイムラインでは1つのクリップに見える所)の±0.2秒なら、そこをタイムラインのクリップの切れ目にする(sp=1)。番号を返す */
function segJoinAt(t){let a=0;for(let k=0;k<_M.segs.length;k++){if(k>0&&Math.abs(t-a)<=0.2){const q=_M.segs[k],p=_M.segs[k-1];if(!q.sp&&_M.segKey(q)!=null&&_M.segKey(q)===_M.segKey(p))return k}a+=_M.segD(_M.segs[k])}return -1}
function splitAllAt(t){let a=0,k0=-1,cut=0;for(let k=0;k<_M.segs.length;k++){const q=_M.segs[k],d=_M.segD(q);if(t>a+0.2&&t<a+d-0.2){k0=k;cut=q.start+(t-a)*_M.spdOf(q);break}a+=d}
  const ok=_M.items.filter(o=>!o.full&&t>o.start+_M.MINLEN&&t<o.end-_M.MINLEN),kj=k0<0?segJoinAt(t):-1;if(k0<0&&kj<0&&!ok.length){_M.flashSel('ここでは分けられません');return}
  _M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();if(kj>=0)_M.segs[kj].sp=1;
  if(k0>=0){const q=_M.segs[k0];_M.segs.splice(k0,1,{clip:q.clip,start:q.start,end:cut,cn:q.cn,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx)},{clip:q.clip,start:cut,end:q.end,cn:q.cn,sp:1,spd:q.spd,fx:_M.fxC(q.fx)})}
  ok.forEach(it=>splitIt(it,t));_M.resetOut();_M.renderLanes();_M.renderSegs();_M.renderPreview();_M.seekGlobal(_M.gt);_M.flashSel('タイムライン全体を分割しました')}
/* v594: 「クリップを削除しました［戻す］」(3秒) */
function tlDelToast(){let e=_M.$('tlDelT');if(!e){e=document.createElement('div');e.id='tlDelT';e.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:90px;z-index:300;background:var(--fg);color:var(--bg);padding:6px 8px 6px 16px;border-radius:20px;font-size:14px;max-width:92vw;display:flex;align-items:center;gap:10px';
    const m=document.createElement('span');m.textContent='クリップを削除しました';const b=document.createElement('button');b.textContent='戻す';b.style.cssText='min-height:36px;padding:0 14px;border-radius:16px';b.onclick=()=>{clearTimeout(e._h);e.style.display='none';_M.tlUndo()};e.append(m,b);document.body.appendChild(e)}
  e.style.display='flex';clearTimeout(e._h);e._h=setTimeout(()=>{e.style.display='none'},3000)}
function splitSegAt(t){
  let a=0;
  for(let k=0;k<_M.segs.length;k++){const q=_M.segs[k],d=_M.segD(q);
    if(t>a+0.2&&t<a+d-0.2){const cut=q.start+(t-a)*_M.spdOf(q);_M.segHist();
      /* v425: 分けた所は sp=1(インスペクタ・ブロック表示で別のクリップとして扱う) */_M.segs.splice(k,1,{clip:q.clip,start:q.start,end:cut,cn:q.cn,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx)},{clip:q.clip,start:cut,end:q.end,cn:q.cn,sp:1,spd:q.spd,fx:_M.fxC(q.fx)});
      _M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(_M.gt);return}
    a+=d;}
  {const kj=segJoinAt(t);if(kj>=0){_M.segHist();_M.segs[kj].sp=1;_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(_M.gt);return}}
  _M.flashSel('ここでは分けられません');
}
return{cutLinkedItems,splitAllAt,splitIt,splitSegAt,tlDelSide,tlDelToast,tlPvDraw,twPvR}};
