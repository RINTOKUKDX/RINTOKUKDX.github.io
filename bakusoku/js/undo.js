/* v1117: 部品分け 本体から切り出し — 戻る(端からスワイプ)とひとつ戻す・やり直し(fineUndo/fineRedo)(tools/extract-part.js で作った)。
   window.BKUndo(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKUndo=function(_M){

/* v463: ひとつ戻す(端からスワイプ)を細かく。カット画面とタイムラインで、指を離すたび・設定を変えるたびに中身(動画・範囲・字幕など・コーナー)を覚え、1操作ずつ戻す。右端からはやり直し */

/* 元の場所で動く文(本体が _undo.$run() で呼ぶ) */
function $run(){
{
  let side=0,ts=0;
  const rec=x=>{if(x<40){side=-1;ts=Date.now()}else if(x>innerWidth-40){side=1;ts=Date.now()}window.bkSide=side;window.bkTs=ts};
  addEventListener('pointerdown',e=>rec(e.clientX),true);
  addEventListener('touchstart',e=>{const t=e.touches[0];if(t)rec(t.clientX)},true);
  try{history.scrollRestoration='manual'}catch(e){}
  let keepY=0;addEventListener('scroll',()=>{keepY=scrollY},{passive:true});
  try{for(let n=0;n<4;n++)history.pushState({k:n},'')}catch(e){}
  addEventListener('popstate',()=>{
    try{history.pushState({k:9},'')}catch(e){}
    window.bkBack()});
  /* v433: 戻る(端からスワイプ)の中身。アプリ(箱 ver6〜)は戻るでこれを直接呼ぶ(履歴を使うとアプリが閉じることがあったため) */
  window.bkBack=()=>{
    if(window.fsExit&&fsExit())return;/* v545: フルサイズ中の戻る=フルサイズを閉じる */
    {const y=keepY;requestAnimationFrame(()=>{scrollTo(0,y);requestAnimationFrame(()=>scrollTo(0,y))})}
    if(!_M.$('s4').hidden){{const sh=document.getElementById('t_sheet');if(sh&&!sh.hidden){sh.hidden=true;document.getElementById('t_shIn').innerHTML='';return}}window.subUndo&&window.subUndo();return}
    if(!_M.$('s1').hidden&&!document.body.classList.contains('editing')){if(document.querySelector('.cdlg'))return;_M.$('undo').click();_M.cutMsg('元に戻した');clearTimeout(window._cmT);window._cmT=setTimeout(()=>{if(_M.$('cutMsg').textContent==='元に戻した')_M.cutMsg('')},1500);return}
    if(_M.$('s2').hidden)return;
    if(Date.now()-ts<1500&&side>0){_M.$('ir').click();_M.flashSel('やり直し')}
    else{_M.$('iu').click();_M.flashSel('元に戻した')}
  };
}
{
  const FU=[],FR=[];let last=null,lastSig='',down=0;
  const cp=()=>({clips:_M.clips.slice(),segs:_M.segs.map(q=>({...q,fx:_M.fxC(q.fx)})),draft:[..._M.draft].map(([c,v])=>[c,v.map(q=>({...q}))]),
    items:_M.items.map(o=>({...o})),itemId:_M.itemId,corners:JSON.parse(JSON.stringify(_M.corners)),tailPad:_M.tailPad,cur:_M.cur,pend:_M.clips.map(c=>c.pend),re:{on:_M.reOn,bak:_M.reBak&&_M.reBak.map(q=>({...q,fx:_M.fxC(q.fx)})),ed:[..._M.reEd].map(([c,e])=>[c,{r:e.r.map(q=>({...q})),tgt:e.tgt}])},mks:[...(window.cutMks||[])].map(([c,v])=>[c,v.slice()])});
  const sig=()=>{try{return JSON.stringify([_M.clips.map(c=>c.key),_M.segs.map(q=>[q.clip?q.clip.key:0,q.start,q.end,q.cn,q.bk,q.bo,q.sp,q.spd||1,q.fx]),_M.items,_M.corners,_M.tailPad,[...(window.cutMks||[])].map(([c,v])=>[c.key,v]),_M.clips.map(c=>!!c.pend)])}catch(e){return ''}};
  const on=()=>(!_M.$('s1').hidden||!_M.$('s2').hidden)&&!document.body.classList.contains('editing');
  window.fineReset=()=>{FU.length=0;FR.length=0;last=null;lastSig=''};
  /* v479: 下書きへの入れ替えそのものは1操作として覚えない */window.fineMark=f=>{chk();f();if(lastSig){last=cp();lastSig=sig()}};
  /* v465: 開き直し・プロジェクトを開く前の中身は覚えない(戻しすぎてコーナー等が消えていた) */
  const chk=()=>{if(!_M.restored||_M.pBusy){window.fineReset();return}if(down||_M.playing)return;const s=sig();if(s===lastSig)return;
    if(last&&on()&&lastSig){FU.push(last);if(FU.length>100)FU.shift();FR.length=0}
    last=cp();lastSig=s};
  const later=()=>setTimeout(chk,150);
  addEventListener('pointerdown',()=>{down++;setTimeout(()=>{down=0},8000)},true);
  addEventListener('pointerup',()=>{down=0;later()},true);addEventListener('pointercancel',()=>{down=0;later()},true);
  addEventListener('change',later,true);addEventListener('click',later,true);
  setInterval(chk,800);
  /* v473: カット画面で戻した時、戻った(残す範囲に戻った)所を覚えて黄色で出し、再生ヘッドをその頭へ */
  const gain=(c,A,B)=>{const out=[];B.filter(q=>q.clip===c).forEach(q=>{let a=q.start;A.filter(o=>o.clip===c&&o.end>q.start&&o.start<q.end).sort((x,y)=>x.start-y.start).forEach(o=>{if(o.start>a+0.02)out.push([a,o.start]);a=Math.max(a,o.end)});if(q.end>a+0.02)out.push([a,q.end])});return out.sort((x,y)=>x[0]-y[0])};
  const put=st=>{const s1=!_M.$('s1').hidden,c0=_M.cur,old=_M.segs.slice();_M.clips.splice(0,_M.clips.length,...st.clips);st.clips.forEach((c,i)=>{c.pend=st.pend[i]});_M.segs=st.segs.map(q=>({...q,fx:_M.fxC(q.fx)}));_M.draft.clear();st.draft.forEach(([c,v])=>_M.draft.set(c,v.map(q=>({...q}))));
    if(st.re){_M.reOn=st.re.on;_M.reBak=st.re.bak&&st.re.bak.map(q=>({...q,fx:_M.fxC(q.fx)}));_M.reEd.clear();st.re.ed.forEach(([c,e])=>_M.reEd.set(c,{r:e.r.map(q=>({...q})),tgt:e.tgt}))}
    if(_M.reOn&&(!_M.$('s1').hidden?_M.reOn!==(_M.clips.includes(st.cur)?st.cur:_M.cur):true)){const c=_M.reOn;_M.reOn=null;_M.segs=_M.reBak.filter(q=>!q.clip||_M.clips.includes(q.clip));_M.reBak=null;_M.reEd.delete(c)}
    _M.items=st.items.map(o=>({...o}));_M.itemId=st.itemId;_M.corners=JSON.parse(JSON.stringify(st.corners));_M.tailPad=st.tailPad;if(window.cutMks){cutMks.clear();(st.mks||[]).forEach(([c,v])=>cutMks.set(c,v.slice()))}
    _M.cornerRebase();_M.resetOut();_M.renderSegs();_M.renderChips();
    if(!_M.$('s1').hidden){const c=_M.clips.includes(st.cur)?st.cur:_M.clips.includes(_M.cur)?_M.cur:_M.clips[0];if(c&&c!==_M.cur)_M.select(c);else{_M.renderCut()}}
    else{_M.msel.clear();_M.selItem=null;_M.ed.hidden=true;_M.$('s2').style.paddingBottom='';_M.renderLanes();_M.renderPreview();_M.seekGlobal(Math.min(_M.gt,Math.max(0,_M.total()-0.001)))}
    if(s1&&_M.cur&&_M.cur===c0){const g=gain(_M.cur,old,_M.segs);window.cwHi=g.length?{c:_M.cur,r:g}:null;if(g.length){try{_M.pv.pause();_M.pv.currentTime=g[0][0]+0.001}catch(e){}}}else window.cwHi=null;
    try{_M.renderCBar()}catch(e){}window.cwfDraw&&cwfDraw();
    /* v1065: カット画面のまま、カット画面に来る前(タイムライン)の所まで戻した時は、開いている動画を下書きに戻す。前は下書きでない(タイムラインそのもの)のまま「更新」でき、同じ動画の別の部分(前半)が複製されてEdなどに入っていた */
    if(!_M.$('s1').hidden&&_M.cur&&!_M.cur.pend&&_M.reOn!==_M.cur&&_M.segs.some(q=>q.clip===_M.cur)){if(_M.reOn){const c=_M.reOn;_M.segs=_M.reBak.filter(q=>!q.clip||_M.clips.includes(q.clip));_M.reOn=null;_M.reBak=null;_M.reEd.delete(c)}_M.reIn(_M.cur,null,true);_M.renderSegs();_M.renderCut()}
    last=cp();lastSig=sig()};
  /* 黄色は次の操作(指を置く)まで */addEventListener('pointerdown',()=>{if(window.cwHi){window.cwHi=null;window.cwfDraw&&cwfDraw()}},true);
  window.fineUndo=()=>{chk();if(!FU.length)return false;FR.push(cp());put(FU.pop());return true};
  /* v1150: 次の定期記録より先にやり直しても、間に入った新しい編集を上書きしない。 */
  window.fineRedo=()=>{
    if(!FR.length)return false;
    if(sig()!==lastSig){chk();return false}
    if(!_M.restored||_M.pBusy)return false;
    FU.push(cp());put(FR.pop());return true};
  window.fineN=()=>[FU.length,FR.length];
  const ob=window.bkBack;
  window.bkBack=()=>{
    if(window.fsExit&&fsExit())return;/* v545 */
    if(on()&&!document.querySelector('.cdlg')&&!(!_M.$('s1').hidden&&_M.inT!=null)){
      const redo=!_M.$('s2').hidden&&Date.now()-window.bkTs<1500&&window.bkSide>0;
      const ok=redo?window.fineRedo():window.fineUndo();
      const m=redo?(ok?'やり直し':'これ以上やり直せません'):(ok?'元に戻した':'これ以上戻せません');
      if(!_M.$('s1').hidden){_M.cutMsg(m);clearTimeout(window._cmT);window._cmT=setTimeout(()=>{if(_M.$('cutMsg').textContent===m)_M.cutMsg('')},1500)}else _M.flashSel(m);
      return}
    ob()};
}
}
return{$run}};
