/* v1128: 部品分け 本体から切り出し — 字幕のグループ(ダブルタップ判定・bindGroup・migrateGroups・約65行)(tools/extract-part.js で作った)。
   window.BKGrp(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKGrp=function(_M){
const nextGrp=()=>_M.items.reduce((a,o)=>Math.max(a,o.grp||0),0)+1;
/* ダブルタップ判定(長タップと同じ動きにする) */
const _dbl=new Map();
/* ダブルタップで開いた直後は、2回目のタップで文字が選択されないようにする(全てのダブルタップ共通) */
function dblGuard(){const kill=e=>{e.preventDefault();e.stopPropagation()};
  ['selectstart','dblclick','contextmenu'].forEach(t=>addEventListener(t,kill,true));
  const fix=()=>{const el=document.activeElement;if(el&&(el.tagName==='TEXTAREA'||el.tagName==='INPUT')&&el.selectionStart!==el.selectionEnd){const n=el.value.length;try{el.setSelectionRange(n,n)}catch(x){}}};
  [30,150,350,600].forEach(ms=>setTimeout(fix,ms));
  setTimeout(()=>['selectstart','dblclick','contextmenu'].forEach(t=>removeEventListener(t,kill,true)),650)}
function dbl(key,x){const n=Date.now(),p=_dbl.get(key);_dbl.set(key,{t:n,x});if(p&&n-p.t<380&&Math.abs(x-p.x)<40){_dbl.delete(key);dblGuard();/* v1056: ダブルタップの1回目で外したアクティブを戻す */if(window.__deselT){clearTimeout(window.__deselT.t);const D=window.__deselT;window.__deselT=null;if(D.it&&_M.items.includes(D.it)){_M.selItem=D.it;_M.actLane=D.it.lane}}return true}return false}
function bindGroup(bar,mem){
  bar.addEventListener('pointerdown',e=>{
    if(_M.roLane(3))return;
    e.stopPropagation();
    const pid=e.pointerId,sx=e.clientX,sy=e.clientY;
    let armed=false,moved=false,o0=null,gs=0,dmin=0,dmax=0,timer=null;
    const mv=ev=>{
      if(ev.pointerId!==pid)return;
      if(!armed){if(Math.hypot(ev.clientX-sx,ev.clientY-sy)>8)cleanup();return}
      if(!moved){moved=true;_M.pushHist()}
      const d=Math.max(dmin,Math.min(dmax,(ev.clientX-sx)/_M.pps));
      o0.forEach(([o,s0,en])=>{o.start=s0+d;o.end=en+d;const b=_M.blkMap[o.id];if(b)b.style.left=(o.start*_M.pps)+'px'});
      bar.style.left=((gs+d)*_M.pps)+'px';
    };
    const up=ev=>{
      if(ev.pointerId!==pid)return;
      const was=armed&&moved,lpNo=armed&&!moved;cleanup();
      if(was){_M.renderLanes();_M.seekGlobal(Math.min(...mem.map(o=>o.start))+0.01);return}
      if(_M.pinchUsed)return;
      if(lpNo){bar.style.outline=''}
      else if(dbl('g'+(mem[0]&&mem[0].grp),ev.clientX)&&mem[0]){bar.style.outline='';_M.blkMenu(mem[0])}
    };
    function cleanup(){
      clearTimeout(timer);
      bar.removeEventListener('pointermove',mv);bar.removeEventListener('pointerup',up);bar.removeEventListener('pointercancel',up);
      bar.style.outline='';
      if(armed){try{bar.releasePointerCapture(pid)}catch(x){}}
      armed=false;
    }
    bar.addEventListener('pointermove',mv);bar.addEventListener('pointerup',up);bar.addEventListener('pointercancel',up);
    timer=setTimeout(()=>{
      armed=true;
      _M.buzz();
      bar.style.outline='3px solid var(--fg)';
      try{bar.setPointerCapture(pid)}catch(x){}
      _M.pausePreview();_M.actLane=3;
      gs=Math.min(...mem.map(o=>o.start));const ge=Math.max(...mem.map(o=>o.end));
      o0=mem.map(o=>[o,o.start,o.end]);
      dmin=-gs;dmax=_M.total()-ge;
      mem.forEach(o=>{const[a,b]=_M.cnLim(o);dmin=Math.max(dmin,a-o.start);dmax=Math.min(dmax,b-o.end)});
      _M.items.forEach(o=>{if(o.lane!==3||mem.includes(o))return;
        if(o.end<=gs+1e-6)dmin=Math.max(dmin,o.end-gs);
        if(o.start>=ge-1e-6)dmax=Math.min(dmax,o.start-ge)});
    },450);
  });
}
function migrateGroups(){
  const L=_M.items.filter(o=>o.lane===3&&!o.sample&&!o.grp).sort((a,b)=>a.start-b.start);
  let prev=null,g=0;
  L.forEach(o=>{
    if(prev&&Math.abs(o.start-prev.end)<0.06&&g){o.grp=g}
    else{g=nextGrp();o.grp=g}
    prev=o;
  });
}
return{bindGroup,dbl,migrateGroups,nextGrp}};
