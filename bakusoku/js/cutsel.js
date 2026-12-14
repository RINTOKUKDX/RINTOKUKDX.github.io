/* v1134: 部品分け 本体から切り出し — ✂カットモードと範囲選択(setCutMode・setSelMode・selTap・selDraw・doCut・selClear・selClip・約45行)(tools/extract-part.js で作った)。
   window.BKCutSel(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKCutSel=function(_M){
/* v432: ✂=カットモードの切り替え。カットモード中は再生画面の下の波形を左右にスワイプして位置を合わせ、波形をタップでカット */
/* v434: cutMode/selMode/selA/selB は先頭で宣言(drawTW が先に呼ばれても止まらないように) */
function setCutMode(on){_M.cutMode=!!on;const b=_M.$('sp2');b.setAttribute('aria-pressed',String(_M.cutMode));b.style.background=_M.cutMode?'#e0453a':'';b.style.color=_M.cutMode?'#fff':'';b.style.borderColor=_M.cutMode?'#e0453a':'';
  _M.tw.style.outline=_M.cutMode?'2px solid #e0453a':'';_M.tw.style.outlineOffset='-2px';if(_M.cutMode)_M.flashSel('カットモード: 波形をスワイプして合わせ、タップで分割(アクティブなレーンだけ／無ければ全体)／長押し→左右スワイプで削除')}

/* v603: 「入れ替え」= タイムラインに見えているクリップ(無音カットで分かれた同じ動画は1つ)をサムネで並べ、長押しスワイプで順番を変える。空白は作らない(詰めて並べ直す) */
/* v609: 「選択▾」→「選択解除」=複数選択・範囲選択・クリップ選択をすべて外す */
function selClear(){_M.msel.clear();_M.mselV.clear();_M.selA=null;_M.selB=null;if(_M.selMode)setSelMode(false);if(_M.multiMode)_M.setMulti(false);selDraw();_M.renderLanes();_M.flashSel('選択を解除しました')}

/* v605: 「選択▾」→「クリップ」=再生ヘッドのクリップ(同じ動画のまとまりは全部)を範囲選択にする */
function selClip(){const L=_M.locate(_M.gt),q=L&&_M.segs[L.i];if(!q||!q.clip){_M.flashSel('ここにはクリップがありません');return}
  const R=_M.segRun(q),a=_M.segAt(_M.segs[R[0]]),d=_M.segs.slice(R[0],R[1]+1).reduce((x,y)=>x+_M.segD(y),0);_M.selA=a;_M.selB=a+d;selDraw();_M.flashSel('クリップを選択 '+_M.fmt(_M.selA)+' 〜 '+_M.fmt(_M.selB))}

/* v1099: ここにあった速度を入れる(setSpd)と速度の操作部品(spdUI)は js/spd.js へ */
/* v522: 「速度」ボタン。押す→動画ブロックをタップで選ぶ(複数可・もう一度タップで外す)→右下の「決定」で速度の画面。ダブルタップ=選んだ全部のインスペクタ */
/* v434: 選択モード。波形をスワイプで位置を合わせ、タップ1回目=イン点、2回目=アウト点(3回目は選び直し)。範囲は selA..selB(全体の時間) */
function setSelMode(on){if(on&&_M.cutMode)setCutMode(false);_M.selMode=!!on;const b=_M.$('selB');if(b){b.setAttribute('aria-pressed',String(_M.selMode));b.style.background=_M.selMode?'#2f7cf0':'';b.style.color=_M.selMode?'#fff':'';b.style.borderColor=_M.selMode?'#2f7cf0':''}
  _M.tw.style.outline=_M.selMode?'2px solid #2f7cf0':_M.cutMode?'2px solid #e0453a':'';_M.tw.style.outlineOffset='-2px';
  if(_M.selMode){_M.selA=_M.selB=null;_M.flashSel('選択モード: 波形をスワイプして合わせ、タップでイン点→もう一度でアウト点')}selDraw()}
function selTap(){const t=_M.gt;if(_M.selA==null||_M.selB!=null){_M.selA=t;_M.selB=null;_M.flashSel('イン点 '+_M.fmt(t))}
  else{if(Math.abs(t-_M.selA)<0.05){_M.flashSel('イン点と同じ位置です');return}_M.selB=t;if(_M.selB<_M.selA)[_M.selA,_M.selB]=[_M.selB,_M.selA];_M.flashSel('範囲 '+_M.fmt(_M.selA)+' 〜 '+_M.fmt(_M.selB))}selDraw()}
function selDraw(){_M.drawTW();const cv=_M.$('cv');let d=_M.$('selBand');if(_M.selA==null){if(d)d.remove();return}if(!d||!cv.contains(d)){d=document.createElement('div');d.id='selBand';d.style.cssText='position:absolute;top:0;bottom:0;background:rgba(70,150,255,.18);border-left:2px solid #4a96ff;border-right:2px solid #4a96ff;pointer-events:none;z-index:4';cv.appendChild(d)}
  const b=_M.selB!=null?_M.selB:_M.selA;d.style.left=(Math.min(_M.selA,b)*_M.pps)+'px';d.style.width=Math.max(0,Math.abs(b-_M.selA)*_M.pps)+'px';d.style.borderRightWidth=_M.selB!=null?'2px':'0'}


function doCut(){
  if(_M.roAll()){_M.flashSel('先に上のコーナーを選んでください');return}
  const t=_M.gt;
  /* v782: 何も選んでいない時=全部のレーンを縦に分割(確認)。動画レーンを選んでいる時は動画クリップを切る */if(!_M.selItem&&_M.actLane==null){_M.cdlg('タイムライン全体を再生ヘッドの位置で縦に分割しますか?\n(全部のレーンのクリップが分かれます)',[['分割する',()=>_M.splitAllAt(t),'warn'],['やめる']]);return}
  if(!_M.selItem&&(_M.actLane===0||_M.actLane===7)){_M.splitSegAt(t);return}
  const base=_M.selItem?[_M.selItem]:_M.actLane!=null?_M.items.filter(o=>o.lane===_M.actLane):_M.items.filter(o=>!o.full);
  const ok=base.filter(o=>t>o.start+_M.MINLEN&&t<o.end-_M.MINLEN);
  if(!ok.length){_M.flashSel(_M.selItem?'線が選択中のクリップの中にありません':'線が通るクリップがありません');return}
  _M.pushHist();
  ok.forEach(it=>_M.splitIt(it,t));
  _M.renderLanes();_M.renderPreview();
}

/* 元の場所で動く文(本体が _cutSel.$run() で呼ぶ) */
function $run(){
_M.$('sp2').onclick=()=>{if(!_M.cutMode&&_M.selMode)setSelMode(false);setCutMode(!_M.cutMode)};
window.selClear=selClear;
window.selClip=selClip;
window.tlSel=()=>_M.selA!=null&&_M.selB!=null?{a:_M.selA,b:_M.selB}:null;
setTimeout(()=>new MutationObserver(()=>{if(_M.$('s2').hidden&&_M.cutMode)setCutMode(false);if(_M.$('s2').hidden&&_M.selMode)setSelMode(false)}).observe(_M.$('s2'),{attributes:true,attributeFilter:['hidden']}),0);
_M.$('edSp').onclick=()=>{
  const it=_M.selItem;if(!it)return;const t=_M.gt;
  if(t<=it.start+_M.MINLEN||t>=it.end-_M.MINLEN)return;
  _M.pushHist();
  const n={...it,id:_M.itemId++,start:t,sample:false,full:false};if(it.sb)n.sb={...it.sb};
  if(it.lane===5||it.lane===6||it.lane===8)n.off=(it.off||0)+(t-it.start);
  it.end=t;it.full=false;_M.items.push(n);
  _M.renderLanes();_M.renderPreview();
};
}
return{doCut,selClear,selClip,selDraw,selTap,setCutMode,setSelMode,$run}};
