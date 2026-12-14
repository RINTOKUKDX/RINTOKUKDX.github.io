/* v1127: 部品分け 本体から切り出し — 再生画面のタッチ(見出し・ロゴ・字幕・動画を指で動かす・ピンチ・回す・約70行)(tools/extract-part.js で作った)。
   window.BKPvTouch(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKPvTouch=function(_M){

/* 元の場所で動く文(本体が _pvTouch.$run() で呼ぶ) */
function $run(){
{
  const pcw=document.querySelector('#pvSec .pcw');pcw.style.position='relative';_M.pvGear(pcw);
  const ov=document.createElement('div');
  ov.style.cssText='position:absolute;left:0;right:0;bottom:0;padding:18px 12px 8px;background:linear-gradient(transparent,rgba(0,0,0,.7));color:#fff;opacity:0;transition:opacity .2s;pointer-events:none';
  const tr=document.createElement('div');tr.style.cssText='height:5px;background:rgba(255,255,255,.35);border-radius:3px;overflow:hidden';
  _M.pvFill=document.createElement('div');_M.pvFill.style.cssText='height:100%;background:var(--accent);width:0';tr.appendChild(_M.pvFill);
  const gtm=_M.$('gtime');gtm.style.cssText='color:#fff;margin:0 0 6px;text-align:right;font-size:13px';
  ov.append(gtm,tr);pcw.appendChild(ov);
  _M.pc.style.touchAction='pan-y';_M.pc.onclick=null;
  let st=null,scrub=false,hideT=0,tapT=0,lastTap=0;
  const show=()=>{ov.style.opacity='1';clearTimeout(hideT);hideT=setTimeout(()=>{ov.style.opacity='0'},1400)};
  /* v540: 再生画面はタップで再生しない。今アクティブな物(見出し・ロゴ・字幕・動画)を、スワイプで動かし、ピンチで拡大縮小する。アクティブな物が無い時だけ、左右スワイプで再生位置を動かす(従来) */
  const XT=()=>{const it=_M.selItem;
    if(it&&(it.lane===1||it.lane===2||it.lane===3||it.lane===4))return{k:'item',o:it};
    if(it&&it.lane===8)return{k:'ov',o:it};
    if(_M.actLane===3&&window.subXfAt){const X=subXfAt(_M.gt);if(X)return{k:'sub',o:X}}
    if(_M.actLane===0||_M.actLane===7){const q=_M.selVid&&_M.segs.includes(_M.selVid)?_M.selVid:_M.segs[_M.locate(_M.gt).i];if(q&&q.clip)return{k:'vid',o:q}}
    return null};
  const XG=T=>{const o=T.k==='ov'?(T.o.fx&&T.o.fx.v)||{}:T.k==='vid'?_M.segV(T.o)||{}:T.o;return{px:o.px||0,py:o.py||0,zm:o.zm||1}};
  const XS=(T,v)=>{const q=x=>({px:+x.px.toFixed(4),py:+x.py.toFixed(4),zm:+x.zm.toFixed(3)});v=q(v);
    const put=o=>{['px','py','zm'].forEach(k=>{if(k==='zm'?v[k]===1:!v[k])delete o[k];else o[k]=v[k]})};
    if(T.k==='item')put(T.o);
    else if(T.k==='sub')window.subXfSet(T.o,v);
    else if(T.k==='ov'){T.o.fx=_M.fxC(T.o.fx)||{};const o=T.o.fx.v=T.o.fx.v||{};put(o);if(!Object.keys(o).length)delete T.o.fx.v;if(!Object.keys(T.o.fx).length)delete T.o.fx}
    else{const i=_M.segs.indexOf(T.o),[a,b]=_M.visBlk(i);_M.segs.slice(a,b+1).forEach(z=>{z.fx=_M.fxC(z.fx)||{};const o=z.fx.v=z.fx.v||{};put(o);if(!Object.keys(o).length)delete z.fx.v;if(!Object.keys(z.fx).length)delete z.fx})}};
  const PTR=new Map();let xs=null,tipD=null,hg=null;
  /* v853: テロップ作成中は、再生画面で作っているテロップの位置(1本指)・大きさ(ピンチ)・指す線の先っぽだけを動かす。他の操作(再生位置・全画面など)はしない */
  const hgBase=()=>{const T=window.__hdEd&&window.__hdEd.T;if(!T)return null;const c=ctr();return{T,c0:c,x0:T.x,y0:T.y,s0:T.scale||1,tip:hg&&hg.tip}};
  const hgTip=e=>{const T=window.__hdEd.T;if(!T.deco||!T.deco.ptr||!T.deco.ptr.on)return false;const r=_M.pc.getBoundingClientRect();return Math.hypot(e.clientX-(r.left+T.deco.ptr.tx*r.width),e.clientY-(r.top+T.deco.ptr.ty*r.height))<36};
  /* v851: アクティブな見出しの「指す線」の先っぽを指でつかんだら、先っぽだけ動かす */
  const tipHit=e=>{const it=_M.selItem;if(!it||it.lane!==2||!it.hd||!_M.itOn(it,_M.gt))return null;const T=_M.hdOf(it);if(!T||!T.deco.ptr.on)return null;const p=_M.hdPt(T.deco.ptr,it),z=it.zm||1,r=_M.pc.getBoundingClientRect();
    const sx=r.left+(.5+(it.px||0)+z*(p.x-.5))*r.width,sy=r.top+(.5+(it.py||0)+z*(p.y-.5))*r.height;return Math.hypot(e.clientX-sx,e.clientY-sy)<36?{it,r,z,pushed:false}:null};
  const ctr=()=>{const r=_M.pc.getBoundingClientRect(),P=[...PTR.values()],n=P.length||1;let x=0,y=0;P.forEach(p=>{x+=p.x;y+=p.y});x/=n;y/=n;let d=0,a=0;if(P.length>1){d=Math.hypot(P[0].x-P[1].x,P[0].y-P[1].y);a=Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x)}return{x:(x-r.left)/r.width,y:(y-r.top)/r.height,d,a,r}};
  /* 指の数が変わるたびに、その時の状態を基準にし直す(ピンチ→指1本に戻した時にずれないように) */
  const xBase=()=>{const T=xs?xs.T:XT();if(!T){xs=null;return}const c=ctr();xs={T,v0:XG(T),c0:c,moved:xs?xs.moved:false,pushed:xs?xs.pushed:false,r0:T.k==='sub'?+T.o.ort||0:0,rOn:false}};
  const xTA=()=>{const want=(XT()||_M.hdEdOn())?'none':'pan-y';if(_M.pc.style.touchAction!==want)_M.pc.style.touchAction=want};window.xfTA=xTA;
  _M.pc.addEventListener('pointerdown',e=>{if(_M.hdEdOn()){e.preventDefault();PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});try{_M.pc.setPointerCapture(e.pointerId)}catch(x){}const tip=PTR.size===1&&hgTip(e);hg=hgBase();if(hg)hg.tip=tip;return}hg=null;
    if(PTR.size===0){tipD=tipHit(e);if(tipD){PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});try{_M.pc.setPointerCapture(e.pointerId)}catch(x){}_M.pausePreview();return}}else if(tipD)return;
    PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});try{_M.pc.setPointerCapture(e.pointerId)}catch(x){}
    if(PTR.size===1){st={x:e.clientX,y:e.clientY,g:_M.gt};scrub=false;xs=null}
    xBase()});
  _M.pc.addEventListener('pointermove',e=>{if(!PTR.has(e.pointerId))return;PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(hg){if(!_M.hdEdOn()){hg=null;return}const c=ctr(),T=hg.T;if(!hg.mv){if(Math.hypot((c.x-hg.c0.x)*c.r.width,(c.y-hg.c0.y)*c.r.height)<6&&(PTR.size<2||Math.abs(c.d-hg.c0.d)<6))return;hg.mv=true}
      if(hg.tip&&PTR.size===1){T.deco.ptr.tx=+_M.clamp01(c.x).toFixed(4);T.deco.ptr.ty=+_M.clamp01(c.y).toFixed(4)}
      else{T.x=+Math.max(-.5,Math.min(1.5,hg.x0+c.x-hg.c0.x)).toFixed(4);T.y=+Math.max(-.5,Math.min(1.5,hg.y0+c.y-hg.c0.y)).toFixed(4);if(PTR.size>1&&hg.c0.d>0)T.scale=+Math.max(.3,Math.min(3,hg.s0*c.d/hg.c0.d)).toFixed(3)}
      _M.renderPreview();try{window.__hdEd.refr&&window.__hdEd.refr()}catch(x){}return}
    if(tipD){const d=tipD,r=d.r;if(!d.pushed){d.pushed=true;_M.pushHist()}const cx=(e.clientX-r.left)/r.width,cy=(e.clientY-r.top)/r.height;
      d.it.ptx=+Math.max(0,Math.min(1,(cx-.5-(d.it.px||0))/d.z+.5)).toFixed(4);d.it.pty=+Math.max(0,Math.min(1,(cy-.5-(d.it.py||0))/d.z+.5)).toFixed(4);_M.renderPreview();return}
    if(xs){const c=ctr(),z0=xs.v0.zm;
      if(!xs.moved){if(Math.hypot((c.x-xs.c0.x)*c.r.width,(c.y-xs.c0.y)*c.r.height)<6&&(PTR.size<2||Math.abs(c.d-xs.c0.d)<6))return;xs.moved=true;
        if(!xs.pushed){xs.pushed=true;_M.pausePreview();if(xs.T.k==='item'||xs.T.k==='ov')_M.pushHist();else if(xs.T.k==='vid')_M.segHist()}}
      const z1=Math.max(0.2,Math.min(6,z0*(PTR.size>1&&xs.c0.d>0?c.d/xs.c0.d:1)));
      /* 指の下にあった点が、指の動きについてくるようにする */
      const qx=(xs.c0.x-(1-z0)*.5-xs.v0.px)/z0,qy=(xs.c0.y-(1-z0)*.5-xs.v0.py)/z0;
      XS(xs.T,{px:c.x-z1*qx-(1-z1)*.5,py:c.y-z1*qy-(1-z1)*.5,zm:z1});
      /* v920: 字幕は2本指をひねると回る(8°ひねってから。0°・90°・180°に吸い付く) */if(xs.T.k==='sub'&&PTR.size>1&&window.ortSnap){let d=((c.a-xs.c0.a)*180/Math.PI%360+540)%360-180;if(!xs.rOn&&Math.abs(d)>=8){xs.rOn=true;xs.c0={...xs.c0,a:c.a};d=0}if(xs.rOn){const r=window.ortSnap(xs.r0+d);window.subXfSet(xs.T.o,{ort:r});_M.cutMsg('回転 '+Math.round(r)+'°')}}
      _M.renderPreview();show();return}
    if(!st||PTR.size!==1)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;
    if(!scrub){if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy))return;scrub=true;_M.pausePreview()}
    const w=_M.pc.getBoundingClientRect().width||1;show();{const r=_M.twR(),L=r.b-r.a;_M.seekGlobal(Math.max(r.a,Math.min(r.b-0.001,st.g+dx/w*L)))}});
  const xUp=e=>{const had=PTR.delete(e.pointerId);if(!had)return;
    if(tipD){tipD=null;PTR.clear();_M.renderPreview();return}
    if(hg||_M.hdEdOn()){if(PTR.size>0){const m=hg&&hg.mv;hg=hgBase();if(hg){hg.tip=false;hg.mv=m}}else{/* v857: 動かさずにタップ=アニメーションを再生 */if(hg&&!hg.mv&&_M.hdEdOn())_M.hdAnimPlay();hg=null}return}
    if(PTR.size>0){xBase();return}
    const was=scrub,mv=xs&&xs.moved;xs=null;st=null;scrub=false;
    if(mv){_M.resetOut();try{_M.renderLanes()}catch(x){}_M.renderPreview();return}
    if(was){show();return}
    /* v864: ダブルタップの全画面は無くした(誤爆するため。⛶ボタンで) */
    show()};
  _M.pc.addEventListener('pointerup',xUp);
  _M.pc.addEventListener('pointercancel',e=>{PTR.delete(e.pointerId);if(!PTR.size){st=null;xs=null;tipD=null;hg=null}});
}
}
return{$run}};
