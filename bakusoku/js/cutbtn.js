/* v1123: 部品分け 本体から切り出し — カット画面のボタン(波形の操作・次へ・挿入・再挿入・隙間に挿入・約75行)(tools/extract-part.js で作った)。
   window.BKCutBtn(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKCutBtn=function(_M){
/* v495: 閉じる操作を廃止し、爆速/詳細の表示を切り替える */
function setCutView(mode){const fast=mode!=='detail',sec=document.querySelector('#s1 section.b');sec.classList.remove('fold');sec.classList.toggle('fast',fast);_M.$('cutFast').setAttribute('aria-pressed',String(fast));_M.$('cutDetail').setAttribute('aria-pressed',String(!fast));_M.$('nxt').textContent=fast?'挿入':'TLに挿入';/* v652: 爆速カットの間は軽量化は通常 */window.silPr=fast?2:_M.SIL.pr;try{_M.insUpd()}catch(e){}try{localStorage.setItem('cutView',fast?'fast':'detail')}catch(e){}setTimeout(()=>{window.cwfDraw&&cwfDraw()},50)}
/* v532: 爆速カット/詳細カットのボタンは廃止。常に詳細カットの画面で開く。枠の名前は「爆速カット」 */
/* v462: 軽量化バー(音を優先〜映像を優先)はカット画面にいつも出す(▶▶の再生に効く) */
/* v472: 波形の操作は3つから1つ選ぶ。del=削除(赤いかたまりをタップで消す) / rng=範囲を削除(タップ=黄色い印、長押し→左右で消す。最初) / fix=修正(消した所を表示して、長押し→左右で戻す) */

function setCwMode(m){cwMode=m;rngMode=m==='del';[['rngDel','del'],['rngCut','rng'],['fixB','fix'],['kfB','kf']].forEach(([id,k])=>_M.$(id).setAttribute('aria-pressed',String(m===k)));
  _M.cutMsg(m==='del'?'再生ヘッドのある赤い部分を、波形をタップして削除します':m==='kf'?'波形の上半分タップ=ズーム・位置の◇(青)、下半分タップ=音量の◇。◇の上で動画を動かす/波形を上下=その◇の値を変える':m==='fix'?'消した所(グレー)に再生ヘッドを合わせて長押し→右へ=左側を戻す / 左へ=右側を戻す':'');window.cwfDraw&&cwfDraw();window.cutTfShow&&cutTfShow()}



/* 次へ:今の動画の範囲は決定済み。途中の開始位置は捨てて次の動画へ(範囲がなければそのまま飛ばす) */
/* v479: 同じ元動画がもうタイムラインにある時は聞く */
/* v496: 次へは表示だけを切り替える。挿入・削除はせず下書きも保持 */


function nxtGo(c){
  if(!_M.cur||_M.cur!==c)return;
  _M.inT=null;_M.cutMsg('');
  /* v479: タイムラインに入っている動画の下書き → 最後尾に足す(タイムラインにまだある時は、もう1本として) */
  if(!c.pend&&_M.reOn===c){const R=_M.curRg(c);_M.reOut(c);_M.reEd.delete(c);const w=_M.segs.some(q=>q.clip===c)?_M.mkInst(c):c;
    w.ord=Math.max(1e6,..._M.clips.map(x=>x.ord||0))+1;_M.segs.push(...R.map(r=>({clip:w,...r})));_M.sortSegs();_M.resetOut();_M.renderSegs()}
  /* v352: 次へ=今の動画をタイムラインに入れる */
  /* v466: 戻した後などで、今の動画が下書きにだけ残っていたら入れ直す */if(!_M.cur.pend&&_M.draft.has(_M.cur)&&!_M.segs.some(q=>q.clip===_M.cur))_M.cur.pend=true;
  if(_M.cur.pend){_M.injectPend(_M.cur);_M.cur.pend=false;_M.cur.ord=Math.max(1e6,..._M.clips.map(c=>c.ord||0))+1;_M.sortSegs();_M.resetOut();_M.renderSegs()}
  const nx=_M.clips.slice(_M.clips.indexOf(_M.cur)+1).find(c=>!c.ov);
  /* v388: 次の動画は今のコーナーのまま(一番左に戻さない) */
  if(nx&&nx.pend&&_M.cutCn!=null&&_M.cIdx(_M.cutCn)>=0){const d=_M.draft.get(nx);if(d)d.forEach(s=>s.cn=_M.cutCn);_M.segs.forEach(s=>{if(s.clip===nx)s.cn=_M.cutCn})}
  /* v466: 最後の動画を入れた後は「動画は以上です。」で何も選ばない */
  if(nx)_M.select(nx);else{if(_M.$('silP'))_M.silOpen();_M.clearPlayer();_M.renderChips();window.cwfDraw&&cwfDraw();_M.cutMsg('動画は以上です。')}
}
/* v479: 再挿入 = タイムラインのブロックを、今の下書きに入れ替える(後ろはずれる) */

/* v651: 挿入ボタン=すでにタイムラインに入っている動画なら更新(再挿入)、まだなら今まで通りTLに挿入 */

/* v479: 隙間に挿入 = タイムラインでクリップとクリップの間をタップして入れる */
let gapC=null;

/* 元の場所で動く文(本体が _cutBtn.$run() で呼ぶ) */
function $run(){
{let m0='fast';try{m0=localStorage.getItem('cutView')==='detail'?'detail':'fast'}catch(e){}setCutView(m0);_M.$('cutFast').onclick=()=>setCutView('fast');_M.$('cutDetail').onclick=()=>setCutView('detail')}
{const r=document.createElement('div');r.className='r lt';r.innerHTML='<span>軽量化</span><input type="range" min="0" max="3" step="1" aria-label="軽量化"><span class="v"></span>';
  /* v471: 左=軽量化 → 右=通常。バーの位置と silPr(0音だけ/1音優先/2なし/3映像だけ)の対応 PM(行き帰り同じ) */const PM=[0,1,3,2];
  const i=r.querySelector('input'),v=r.querySelector('.v'),nm=['音だけ','音優先','通常','映像だけ'],put=()=>{v.textContent=nm[_M.SIL.pr];window.silPr=_M.SIL.pr};i.value=PM[_M.SIL.pr];put();
  i.oninput=()=>{_M.SIL.pr=PM[+i.value];put();try{localStorage.setItem('silPr',String(_M.SIL.pr))}catch(e){}};
  const w=document.createElement('div');w.id='prW';w.append(r);_M.$('cctl').after(w)}
window.cwMode='rng';
window.rngMode=false;
window.setCwMode=setCwMode;
_M.$('rot90B').onclick=()=>window.cutRot90&&window.cutRot90();
_M.$('rngDel').onclick=()=>setCwMode('del');
_M.$('rngCut').onclick=()=>setCwMode('rng');
_M.$('fixB').onclick=()=>setCwMode('fix');
_M.$('kfB').onclick=()=>setCwMode('kf');
_M.$('auto').onclick=e=>{_M.auto=!_M.auto;e.currentTarget.setAttribute('aria-pressed',_M.auto);
  e.currentTarget.textContent='自動送 '+(_M.auto?'ON':'OFF')};
_M.$('skipClip').onclick=()=>{const c=_M.cur;if(!c)return;const next=_M.clips.slice(_M.clips.indexOf(c)+1).find(q=>!q.ov);if(next)_M.select(next);else{_M.stashPend(c);_M.reOut(c);_M.hist=[];_M.clearPlayer();_M.renderChips();_M.cutMsg('動画は以上です。')}_M.renderSegs();window.cwfDraw&&cwfDraw()};
_M.$('nxt').onclick=()=>{if(!_M.cur)return;const c=_M.cur;
  if(!_M.curRg(c).length){_M.cutMsg('残す範囲がありません');return}
  if(_M.sameTL(c)){_M.cdlg('同じ元動画が有りますが最後尾に追加しますか？',[['追加する',()=>nxtGo(c)],['やめる']]);return}
  nxtGo(c)};
_M.$('reIns').onclick=()=>{const c=_M.cur;if(!c)return;/* v1065: 下書きになっていない時は先に下書きにする(タイムラインの同じ動画の全部の範囲で入れ替えて複製しない) */if(!c.pend&&_M.reOn!==c)_M.reIn(c);const T=_M.reTarget();if(!T)return;const R=_M.curRg(c);if(!R.length){_M.cutMsg('残す範囲がありません');return}
  if(_M.reOn===c)_M.reOut(c);if(c.pend)_M.stashPend(c);
  const k=_M.segs.indexOf(T[0]),n=_M.segs.indexOf(T[T.length-1])-k+1;if(k<0||n<1)return;
  let t0=0;for(let j=0;j<k;j++)t0+=_M.segD(_M.segs[j]);/* v522: 入れ替える前の速度を引き継ぐ */const K0=T.find(q=>q.clip)?_M.spdOf(T.find(q=>q.clip)):1,D0=T.reduce((a,q)=>a+_M.segD(q),0),D1=R.reduce((a,q)=>a+(q.end-q.start)/K0,0),gcn=T[0].cn;
  _M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();
  const N=R.map(r=>({clip:c,start:r.start,end:r.end,cn:_M.corners.length?gcn:r.cn,spd:K0!==1?K0:undefined,fx:_M.fxC(r.fx)}));_M.segs.splice(k,n,...N);
  if(c.pend){_M.draft.delete(c);c.pend=false;const o=T.find(q=>q.clip);c.ord=o?_M.sOrd(o.clip):c.ord}else _M.reEd.delete(c);
  _M.tlShift(t0+D0,D1-D0,gcn);if(_M.corners.length)_M.cornerSync();else _M.cornerRebase();_M.resetOut();
  _M.reIn(c,N[0]);_M.renderSegs();_M.renderChips();_M.renderCut();window.cwfDraw&&cwfDraw();_M.cutMsg('更新しました')};
{const nx0=_M.$('nxt').onclick;_M.$('nxt').onclick=function(e){const c=_M.cur;if(c&&!c.pend&&_M.reTarget())return _M.$('reIns').onclick(e);return nx0.call(this,e)}}
{const bar=document.createElement('div');bar.id='gapBar';bar.hidden=true;
 bar.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:9000;background:#222;color:#fff;border-radius:12px;padding:10px;box-shadow:0 2px 12px #0009;font-size:14px';
 bar.innerHTML='<div style="margin-bottom:8px">入れたいクリップとクリップの間（白い線）をタップしてください</div><button class="no" id="gapNo" style="width:100%">やめる</button>';
 document.body.appendChild(bar);
 window.gapEnd=q=>{if(!gapC&&bar.hidden)return;gapC=null;bar.hidden=true;if(!q&&!_M.$('s2').hidden)_M.renderLanes()};
 _M.$('gapNo').onclick=()=>gapEnd();
 _M.$('gapIns').onclick=()=>{const c=_M.cur;if(!c)return;if(!_M.curRg(c).length){_M.cutMsg('残す範囲がありません');return}
   gapC=c;try{_M.pv.pause()}catch(e){}_M.$('toS2').click();if(_M.$('s2').hidden){gapC=null;return}bar.hidden=false;_M.renderLanes();/* v897: タイムラインと再生画面だけ触れる */window.gdHole&&gdHole(bar,{holes:()=>window.gdVid().concat([_M.$('tlSec')]),close:()=>gapEnd()})};
 window.gapMarks=ln=>{if(!gapC)return;let x=0;for(let k=0;k<=_M.segs.length;k++){
   if((k===0||k===_M.segs.length||_M.runOf(_M.segs,k)[0]===_M.segs[k])&&(_M.videoBlks[k]||_M.videoBlks[k-1])){const m=document.createElement('div');m.className='gpk';m.style.left=Math.max(0,x*_M.pps-14)+'px';
     m.addEventListener('pointerdown',e=>e.stopPropagation());const K=k;
     m.onclick=e=>{e.stopPropagation();ln.querySelectorAll('.gpk.on').forEach(q=>q.classList.remove('on'));m.classList.add('on');_M.cdlg('ここに挿入しますか',[['はい',()=>gapGo(K)],['閉じる',()=>m.classList.remove('on')]])};ln.appendChild(m)}
   if(k<_M.segs.length)x+=_M.segD(_M.segs[k])}};
 function gapGo(k){const c=gapC;if(!c||!_M.clips.includes(c)){gapEnd();return}
   const R=c.pend?(_M.draft.get(c)||[]).map(r=>({...r})):((_M.reEd.get(c)||{}).r||[]);if(!R.length){gapEnd();_M.flashSel('残す範囲がありません');return}
   const w=c.pend?c:_M.segs.some(q=>q.clip===c)?_M.mkInst(c):c;
   let t=0;for(let j=0;j<k;j++)t+=_M.segD(_M.segs[j]);const D=R.reduce((a,q)=>a+_M.segD(q),0),gcn=(_M.segs[k-1]||_M.segs[k]||{}).cn;
   _M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();
   _M.segs.splice(k,0,...R.map(r=>({clip:w,start:r.start,end:r.end,cn:_M.corners.length?gcn:r.cn,fx:_M.fxC(r.fx)})));_M.segMan=true;
   if(c.pend){_M.draft.delete(c);c.pend=false}else _M.reEd.delete(c);
   _M.tlShift(t,D,gcn);gapC=null;bar.hidden=true;if(_M.corners.length)_M.cornerSync();else _M.cornerRebase();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.renderChips();_M.seekGlobal(t);_M.flashSel('挿入しました')}
}
}
return{$run,get gapC(){return gapC},set gapC(v){gapC=v}}};
