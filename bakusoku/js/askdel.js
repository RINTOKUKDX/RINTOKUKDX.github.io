/* v1133: 部品分け 本体から切り出し — クリップを消す確認(askDelete・約40行)(tools/extract-part.js で作った)。
   window.BKAskDel(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKAskDel=function(_M){
function askDelete(it){
  const many=Array.isArray(it),list=many?it:[it];
  let w=_M.$('delDlg');if(w)w.remove();
  w=document.createElement('div');w.id='delDlg';{const t0=Date.now();w.addEventListener('click',e=>{if(Date.now()-t0<450){e.stopPropagation();e.preventDefault()}},true)}
  w.style.cssText='position:fixed;inset:0;z-index:400;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:24px';
  const card=document.createElement('div');
  card.style.cssText='width:100%;max-width:320px;background:var(--panel);color:var(--fg);border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:14px;box-shadow:0 8px 30px rgba(0,0,0,.4)';
  const msg=document.createElement('div');msg.style.cssText='font-size:15px;line-height:1.5;text-align:center';
  if(many)msg.textContent='選択した'+list.length+'個のクリップを削除しますか?';
  else{const nm=[...(it.text||'').replace(/\n/g,' ')].slice(0,12).join('');
    msg.textContent=(nm?'「'+nm+'」':_M.laneName(it.lane))+'のクリップを削除しますか?'}
  const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:10px';
  const del=document.createElement('button');del.textContent='削除';del.style.cssText='min-height:52px;background:var(--warn);color:#fff;border-color:var(--warn);font-size:16px';
  const ca=document.createElement('button');ca.textContent='やめる';ca.style.cssText='min-height:52px;font-size:16px';
  let aio=null;
  /* v841: 🗑の窓のイン・アウトは無くした(削除の確認だけ) */
  if(false){
    aio=document.createElement('div');aio.className='aio';
    [['イン','ain',_M.aIn],['アウト','aout',_M.aOut]].forEach(([lb,key,fn])=>{const b=document.createElement('button');b.textContent=lb;
      const paint=()=>b.setAttribute('aria-pressed',String(fn(it)));paint();
      b.onclick=()=>{_M.pushHist();it[key]=!fn(it);paint();_M.renderLanes();_M.renderPreview();_M.seekGlobal(_M.gt)};aio.appendChild(b)});
    const lab=document.createElement('div');lab.style.cssText='font-size:12px;color:var(--muted);text-align:center;margin-top:-6px';lab.textContent='登場(イン)・退場(アウト)の動きを使う';
    aio=[aio,lab];
  }
  const close=()=>w.remove();
  ca.onclick=close;
  del.onclick=()=>{
    close();_M.pushHist();
    if(list.some(o=>o.lane===1))_M.noCH=true;
    _M.items=_M.items.filter(o=>!list.includes(o));if(list.includes(_M.selItem))_M.selItem=null;
    _M.msel.clear();
    const keepSub=!_M.ed.hidden&&document.body.classList.contains('subedit')&&!list.includes(_M.selItem)&&list.every(o=>o.lane===3);
    if(list.includes(_M.subAct))_M.subAct=null;
    if(!_M.ed.hidden&&!keepSub)_M.closeEd();
    _M.renderLanes();_M.renderPreview();_M.seekGlobal(_M.gt);if(keepSub)_M.drawEdList();
  };
  w.addEventListener('click',e=>{if(e.target===w)close()});
  row.append(del,ca);card.append(msg);if(aio)card.append(...aio);card.append(row);w.appendChild(card);document.body.appendChild(w);
}
return{askDelete}};
