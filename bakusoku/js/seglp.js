/* v1110: 部品分け 本体から切り出し — クリップの長押しメニュー(tools/extract-part.js で作った)。
   window.BKSegLP(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKSegLP=function(_M){
/* 動画・空白ブロック: 長タップ(ブルッ)→離すとダイアログ */
function bindSegLP(b,s){
  b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('pointerdown',e=>{
    if(_M.multiMode&&s.clip){/* v606: 複数選択中=タップで色が付く／もう一度で消える(同じ動画のまとまりは一緒) */const id=e.pointerId,sx=e.clientX,sy=e.clientY;let mv=false;
      const m=ev=>{if(ev.pointerId===id&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>8)mv=true};
      const u=ev=>{if(ev.pointerId!==id)return;removeEventListener('pointermove',m,true);removeEventListener('pointerup',u,true);removeEventListener('pointercancel',c,true);
        if(ev.type!=='pointerup'||mv||_M.pinchUsed)return;const R=_M.segRun(s),L=_M.segs.slice(R[0],R[1]+1),on=!_M.mselV.has(s);L.forEach(q=>{if(on)_M.mselV.add(q);else _M.mselV.delete(q)});
        /* v607: 動画クリップ・動画音声・字幕(3)・(T)(4)・ナレ(5)・ナレ字幕(9)をひとまとめに選ぶ(BGMは別) */{const ga=segAt(L[0]),gb=ga+L.reduce((x,y)=>x+_M.segD(y),0);
          _M.items.forEach(o=>{if(![3,4,5,9].includes(o.lane)||o.pk||o.start<ga-1e-3||o.start>=gb-1e-3)return;if(on)_M.msel.add(o);else _M.msel.delete(o)})}
        const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderLanes();sc.scrollLeft=x};
      const c=ev=>u(ev);addEventListener('pointermove',m,true);addEventListener('pointerup',u,true);addEventListener('pointercancel',c,true);return}
    if(_M.multiMode||(_M.roAll()&&!s.clip))return;const id=e.pointerId,sx=e.clientX,sy=e.clientY;let fired=false;
    const R=_M.segRun(s),RB=()=>_M.videoBlks.slice(R[0],R[1]+1).filter(Boolean).concat(_M.videoBlks.includes(b)?[]:[b]);const tm=setTimeout(()=>{if(window.tlJB)return;fired=true;_M.buzz();RB().forEach(e=>{e.style.opacity='.7'})},450);
    let mvd=false;const mv=ev=>{if(ev.pointerId===id&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>8){mvd=true;fin(false)}};
    const up=ev=>{if(ev.pointerId===id){/* v541: タップ=この動画ブロックをアクティブに(もう一度でやめる) */if(!fired&&!mvd&&!_M.pinchUsed&&s.clip&&!window.tlJB){const was=_M.sameRun(_M.selVid,s)&&_M.actLane===0;_M.selVid=was?null:s;_M.actLane=was?null:0;_M.selItem=null;setTimeout(()=>{const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderLanes();sc.scrollLeft=x},30)}fin(fired)}};
    const cc=ev=>{if(ev.pointerId===id)fin(fired)};
    function fin(ok){clearTimeout(tm);RB().forEach(e=>{e.style.opacity=''});removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',cc,true);
      if(ok&&!_M.pinchUsed){_M.pausePreview();segDlg(s)}}
    addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',cc,true);
  });
}
/* v288: タイムラインのブロック長押し→はい = その動画の字幕ページを開く */
async function fixOpen(c){_M.pausePreview();await _M.select(c);try{_M.pv.pause()}catch(e){}window.subOpen&&window.subOpen()}
/* v617: クリップの長押しメニュー →「ナレーションページに移動」(そのクリップの動画を開く) */
async function fixOpenN(c){_M.pausePreview();window.subRange=null;await _M.select(c);try{_M.pv.pause()}catch(e){}window.subOpen&&window.subOpen(false,false,false,'nar')}
/* v479: タイムラインのブロック → カット画面で下書きとして開く(タイムラインは「再挿入」まで変わらない) */
function cutEdit(s){const c=s.clip;if(!c||!_M.clips.includes(c)||_M.segs.indexOf(s)<0)return;const k=_M.segs.indexOf(s),L=_M.runOf(_M.segs,k);
  _M.reEd.set(c,{r:_M.rgOf(L.filter(q=>q.clip===c)),tgt:L});_M.pausePreview();_M.closeEd();if(_M.multiMode)_M.setMulti(false);_M.$('back').click();
  if(_M.cur!==c)_M.select(c);else{_M.reIn(c);_M.renderSegs();_M.renderCut();_M.insUpd()}
  const t0=(L.find(q=>q.clip===c)||{}).start||0;const sk=()=>{try{_M.pv.currentTime=t0+0.001}catch(e){}};if(_M.pv.readyState>=1)sk();else _M.pv.addEventListener('loadedmetadata',sk,{once:true});_M.cutMsg('カット編集中：直したら「更新」で入れ替わります')}
function segAt(s){let a=0;for(const q of _M.segs){if(q===s)return a;a+=_M.segD(q)}return -1}
/* v601: クリップを消して後ろ(動画・字幕・ナレーション等)を詰める / 空白を残す */
function segDelClose(L){const ga=segAt(L[0]),D=L.reduce((a,q)=>a+_M.segD(q),0),gb=ga+D,cn=L[0].cn;_M.segHist();_M.segU[_M.segU.length-1].rb=true;_M.segU[_M.segU.length-1].items=_M.cloneItems();
  _M.segs.splice(_M.segs.indexOf(L[0]),L.length);if(_M.corners.length)_M.itemCn();
  _M.items=_M.items.filter(o=>{if(o.full||o.lane===6)return true;if(_M.corners.length&&o.cn!==cn)return true;const s0=o.start,e0=o.end;
    if(s0>=ga-1e-6&&e0<=gb+1e-6&&e0>s0)return false;const f=t=>t<=ga?t:t>=gb?t-D:ga;
    o.start=f(s0);o.end=Math.max(o.start+0.05,f(e0));if((o.lane===5||o.lane===8)&&s0>ga&&s0<gb)o.off=(o.off||0)+(gb-s0);return true});
  if(_M.selItem&&!_M.items.includes(_M.selItem))_M.selItem=null;
  _M.cornerSync();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(_M.gt>=gb?_M.gt-D:Math.min(_M.gt,ga));_M.tlDelToast()}
function segDelGap(L){const D=L.reduce((a,q)=>a+_M.segD(q),0);_M.segHist();_M.segU[_M.segU.length-1].rb=true;_M.segU[_M.segU.length-1].items=_M.cloneItems();_M.segs.splice(_M.segs.indexOf(L[0]),L.length,{clip:null,start:0,end:D,cn:L[0].cn});
  _M.cornerSync();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(_M.gt)}
function segDlg(s){
  if(_M.segs.indexOf(s)<0)return;const d=_M.segD(s);
  if(s.clip&&_M.roAll()){return}
  if(s.clip){const R=_M.segRun(s),L=_M.segs.slice(R[0],R[1]+1);/* v601: 3つのボタン。まとまり(無音カットで分かれた同じ動画)は全部まとめて */
    _M.cdlg('動画クリップ('+_M.num(s.clip)+(L.length>1?'・'+L.length+'つの部分':'')+')',[['カット編集に移動',()=>cutEdit(s)],['字幕ページに移動',()=>{/* v830: 分割したクリップは、長押ししたクリップの範囲だけで開く */const a0=segAt(L[0]);let d0=0;L.forEach(q=>d0+=_M.segD(q));/* v833: まとまり全体 */if(a0>=0&&d0>0.05&&window.goPage){window.goPage('字幕',typeof _M.cview!=='undefined'?_M.cview:null,{a:a0,b:a0+d0});return}window.subRange=null;fixOpen(s.clip)}],['ナレーションページに移動',()=>fixOpenN(s.clip)],['閉じる']]);return}
  _M.cdlg('空白('+d.toFixed(1)+'秒)',[
    ['詰める',()=>{_M.segHist();_M.segU[_M.segU.length-1].rb=true;_M.segU[_M.segU.length-1].items=_M.cloneItems();_M.segs.splice(_M.segs.indexOf(s),1);
      _M.cornerSync();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(Math.min(_M.gt,Math.max(0,_M.total()-0.001)));_M.flashSel('動画のレーンだけ詰めました')}],
    ['全てのタイムラインを詰める',()=>{const ga=segAt(s),gb=ga+d;_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();
      _M.segs.splice(_M.segs.indexOf(s),1);
      if(_M.corners.length)_M.itemCn();
      _M.items=_M.items.filter(o=>{if(o.full)return true;if(_M.corners.length&&o.cn!==s.cn)return true;const s0=o.start,e0=o.end;
        const ns=s0<=ga?s0:s0<gb?ga:s0-d,ne=e0<=ga?e0:e0<gb?ga:e0-d;
        if((o.lane===5||o.lane===6)&&s0>ga&&s0<gb)o.off=(o.off||0)+(gb-s0);
        o.start=ns;o.end=ne;return ne-ns>0.05});
      if(_M.selItem&&!_M.items.includes(_M.selItem))_M.selItem=null;
      if(_M.corners.length){const k=_M.cIdx(s.cn);if(k>=0&&_M.corners[k].t!=null){/* 同じコーナーは上で詰めた。他のコーナーは自動でずれる */}_M.cornerSync()}else _M.cornerRebase();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.seekGlobal(_M.gt>gb?_M.gt-d:Math.min(_M.gt,ga));_M.flashSel('全てのタイムラインを詰めました')}],
    ['閉じる']]);
}
/* 字幕・太字レーンの何もないところ: 長タップ(ブルッ)→新規ブロック */
function bindLaneLP(ln,i){
  ln.addEventListener('pointerdown',e=>{
    if(i===4||e.target!==ln||_M.multiMode||_M.roLane(i))return;const id=e.pointerId,sx=e.clientX,sy=e.clientY;let fired=false;
    const t=Math.max(0,(e.clientX-_M.$('cv').getBoundingClientRect().left)/_M.pps);
    const tm=setTimeout(()=>{fired=true;_M.buzz();ln.style.background='rgba(201,70,13,.15)'},450);
    const mv=ev=>{if(ev.pointerId===id&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>8)fin(false)};
    const up=ev=>{if(ev.pointerId===id)fin(!fired&&!_M.panGuard&&_M.dbl('lane'+i,sx))};
    const cc=ev=>{if(ev.pointerId===id)fin(false)};
    function fin(ok){clearTimeout(tm);ln.style.background='';removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',cc,true);
      if(!ok||_M.pinchUsed)return;_M.pausePreview();
      {const kill=ev=>{ev.stopPropagation();ev.preventDefault()};addEventListener('click',kill,true);setTimeout(()=>removeEventListener('click',kill,true),500)}
      setTimeout(()=>_M.cdlg(_M.fmt(t)+' に新しい'+(i===3?'字幕':i===4?'太字':_M.laneName(2))+'クリップを挿入しますか?',[['挿入する',()=>{
        if(i===3){_M.gt=t;_M.seekGlobal(t);_M.openSubNew(true);return}
        const it=_M.addItem(i,t);if(!it){_M.flashSel('ここには入りません');return}
        _M.selItem=it;_M.actLane=i;_M.renderLanes();_M.openEd(it)}],['閉じる']]),60)}
    addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',cc,true);
  });
}
return{bindLaneLP,bindSegLP,fixOpen,segAt,segDelClose,segDelGap,segDlg}};
