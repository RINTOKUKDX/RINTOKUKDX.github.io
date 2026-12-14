/* v1096: 部品分け 本体から切り出し — 複数選択(setMulti・multiBlockDown・複数選択のボタン)(tools/extract-part.js で作った)。
   window.BKMulti(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKMulti=function(_M){
function setMulti(on){
  if(on&&_M.roAll()){_M.flashSel('先に上のコーナーを選んでください');return}
  _M.multiMode=on;_M.msel.clear();_M.mselV.clear();
  const bt=_M.$('msel');if(bt)bt.classList.toggle('primary',on);
  _M.$('scr').style.touchAction=on?'none':'pan-y';
  if(on){_M.selItem=null;if(!_M.ed.hidden)_M.closeEd();_M.actLane=null;_M.flashSel('囲んで選択。長押しで移動、離すと削除')}
  _M.renderLanes();
}
function multiBlockDown(e,it,b){
  e.stopPropagation();
  const pid=e.pointerId,sx=e.clientX,sy=e.clientY,isSel=_M.msel.has(it);
  let armed=false,moved=false,o0=null,dmin=0,dmax=0;
  const t=setTimeout(()=>{
    if(!isSel)return;
    armed=true;_M.buzz();
    const all=_M.total();
    o0=[..._M.msel].map(o=>[o,o.start,o.end]);
    dmin=-Math.min(...o0.map(x=>x[1]));dmax=all-Math.max(...o0.map(x=>x[2]));
    o0.forEach(([o])=>{const[a,b2]=_M.cnLim(o);dmin=Math.max(dmin,a-o.start);dmax=Math.min(dmax,b2-o.end)});
    _M.items.forEach(q=>{if(_M.msel.has(q))return;
      o0.forEach(([o,s0,e0])=>{if(o.lane!==q.lane)return;
        if(q.end<=s0+1e-6)dmin=Math.max(dmin,q.end-s0);
        if(q.start>=e0-1e-6)dmax=Math.min(dmax,q.start-e0)})});
  },450);
  try{b.setPointerCapture(pid)}catch(x){}
  const cleanup=()=>{clearTimeout(t);b.removeEventListener('pointermove',mv);b.removeEventListener('pointerup',up);b.removeEventListener('pointercancel',up)};
  const mv=ev=>{
    if(ev.pointerId!==pid)return;
    const far=Math.abs(ev.clientX-sx)>6||Math.abs(ev.clientY-sy)>6;
    if(!armed){if(far)cleanup();return}
    if(!moved){if(!far)return;moved=true;_M.pushHist();o0.forEach(([o])=>{o.full=false})}
    const d=Math.max(dmin,Math.min(dmax,(ev.clientX-sx)/_M.pps));
    o0.forEach(([o,s0,e0])=>{o.start=s0+d;o.end=e0+d;[_M.blkEl.get(o),_M.mirEl.get(o)].forEach(el=>{if(el)el.style.left=(o.start*_M.pps)+'px'})});
  };
  const up=ev=>{
    if(ev.pointerId!==pid)return;
    const wa=armed,wm=moved;cleanup();
    if(wa&&wm){_M.renderLanes();_M.renderPreview();return}
    if(wa)return;
    if(ev.type==='pointercancel')return;
    if(_M.msel.has(it))_M.msel.delete(it);else _M.msel.add(it);
    _M.renderLanes();
  };
  b.addEventListener('pointermove',mv);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);
}

/* 元の場所で動く文(本体が _multi.$run() で呼ぶ) */
function $run(){
{
  const scr=_M.$('scr');let mq=null,box=null;
  scr.addEventListener('pointerdown',e=>{
    if(!_M.multiMode||mq||e.target.closest('.ruler')||e.target.closest('.gbar'))return;
    mq={id:e.pointerId,x0:e.clientX,y0:e.clientY,moved:false,keep:!!e.target.closest('.blk.v')};
    try{scr.setPointerCapture(e.pointerId)}catch(x){}
  });
  scr.addEventListener('pointermove',e=>{
    if(!mq||e.pointerId!==mq.id)return;
    const dx=e.clientX-mq.x0,dy=e.clientY-mq.y0;
    if(!mq.moved){if(Math.hypot(dx,dy)<8)return;mq.moved=true;
      box=document.createElement('div');box.style.cssText='position:fixed;z-index:60;pointer-events:none;border:2px dashed var(--accent);background:rgba(255,138,76,.18)';document.body.appendChild(box)}
    box.style.left=Math.min(e.clientX,mq.x0)+'px';box.style.top=Math.min(e.clientY,mq.y0)+'px';
    box.style.width=Math.abs(dx)+'px';box.style.height=Math.abs(dy)+'px';
  });
  const fin=e=>{
    if(!mq||e.pointerId!==mq.id)return;
    const m=mq;mq=null;if(box){box.remove();box=null}
    if(!_M.multiMode)return;
    if(m.keep&&!m.moved)return;/* v607: クリップのタップは bindSegLP 側で選ぶ */
    _M.msel.clear();_M.mselV.clear();
    if(m.moved&&e.type!=='pointercancel'){
      const l=Math.min(e.clientX,m.x0),r=Math.max(e.clientX,m.x0),tp=Math.min(e.clientY,m.y0),bt=Math.max(e.clientY,m.y0);
      _M.blkEl.forEach((el,o)=>{const q=el.getBoundingClientRect();if(q.right>l&&q.left<r&&q.bottom>tp&&q.top<bt)_M.msel.add(o)});
    }
    _M.renderLanes();
  };
  scr.addEventListener('pointerup',fin);scr.addEventListener('pointercancel',fin);
  const bt=document.createElement('button');bt.id='msel';bt.textContent='複数選択';bt.setAttribute('aria-label','複数選択');
  bt.style.cssText='min-height:36px;min-width:44px;padding:0 6px';
  bt.onclick=()=>setMulti(!_M.multiMode);
  _M.$('sp2').after(bt);
}
}
return{multiBlockDown,setMulti,$run}};
