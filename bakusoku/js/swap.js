/* v1097: 部品分け 本体から切り出し — 入れ替え(クリップをサムネで並べて順番を変える・⇄ボタン)(tools/extract-part.js で作った)。
   window.BKSwap(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKSwap=function(_M){
function swRuns(){const R=[];let k=0,a=0;while(k<_M.segs.length){const e=Math.max(k,_M.segRun(_M.segs[k])[1]),L=_M.segs.slice(k,e+1),d=L.reduce((s,q)=>s+_M.segD(q),0);R.push({L,a,d,cn:_M.segs[k].cn});a+=d;k=e+1}return R}
/* from=動かすクリップの番号 / to=入れる所(0〜個数。その番号のクリップの前) / cn=入れた先のコーナー */
function swMove(from,to,cn){
  const R=swRuns();if(from<0||from>=R.length||to<0||to>R.length)return false;
  const m=R[from],sameCn=!_M.corners.length||cn==null||cn===m.cn;if((to===from||to===from+1)&&sameCn)return false;
  _M.segHist();const h=_M.segU[_M.segU.length-1];h.rb=true;h.items=_M.cloneItems();
  if(_M.corners.length)_M.itemCn();
  const pl=_M.locate(_M.gt),pr=pl?R.findIndex(r=>r.L.includes(_M.segs[pl.i])):-1,poff=pr>=0?_M.gt-R[pr].a:0;
  const cs0=_M.corners.length?_M.cTimes().map(r=>r.a):null;
  /* 動画以外(字幕・ナレーションなど)は、始まりが入っているクリップと一緒に動く */
  const own=new Map();_M.items.forEach(o=>{if(o.full||o.lane===6||o.lane===10||o.cfid)return;/* v623: 速度表記はコーナーの場所のまま */const j=R.findIndex(r=>o.start>=r.a-1e-6&&o.start<r.a+r.d-1e-6&&(!_M.corners.length||o.cn==null||r.cn===o.cn));if(j>=0)own.set(o,j)});
  const O=R.slice();O.splice(from,1);O.splice(to>from?to-1:to,0,m);
  if(_M.corners.length&&cn!=null)m.L.forEach(q=>{q.cn=cn});
  _M.segs=[];O.forEach((r,i)=>{if(i){const p=O[i-1].L[O[i-1].L.length-1],k=_M.segKey(r.L[0]);if(k!=null&&_M.segKey(p)===k)r.L[0].sp=1}_M.segs.push(...r.L)});
  const na=new Map();{let a=0;O.forEach(r=>{na.set(r,a);a+=r.d})}
  own.forEach((j,o)=>{const r=R[j],len=o.end-o.start;o.start=na.get(r)+(o.start-r.a);o.end=o.start+len;if(_M.corners.length)o.cn=r.L[0].cn});
  if(_M.corners.length){_M.cAssign();const T=_M.cTimes();_M.items.forEach(o=>{if(!o.cfid)return;const k=_M.cIdx(o.cn);if(k<0)return;const d=T[k].a-cs0[k];o.start+=d;o.end+=d});_M.corners.forEach((c,i)=>{c.t=T[i].a});_M.cR=T;_M.cornerSync()}
  _M.resetOut();_M.renderLanes();_M.renderSegs();
  _M.seekGlobal(pr>=0?na.get(R[pr])+poff:Math.min(_M.gt,Math.max(0,_M.total()-0.001)));return true}

let swCols=3;
/* v604: ダブルタップ=プレビュー(再生ボタンとシークバーだけ) */
function swPrev(r){
  const q0=r.L[0];if(!q0.clip){_M.flashSel('空白です');return}
  const L=r.L,offs=[];let a=0;L.forEach(q=>{offs.push(a);a+=_M.segD(q)});const D=a;
  const o=document.createElement('div');o.id='swPv';o.style.cssText='position:fixed;inset:0;z-index:260;background:#000;color:#fff;display:flex;flex-direction:column';
  const v=document.createElement('video');v.playsInline=true;v.preload='auto';v.src=q0.clip.url;v.style.cssText='flex:1;min-height:0;width:100%;object-fit:contain;background:#000';
  const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;gap:10px;padding:10px 12px calc(10px + env(safe-area-inset-bottom))';
  const pb=document.createElement('button');pb.id='swPvP';pb.textContent='▶';pb.style.cssText='min-height:44px;min-width:56px;font-size:20px';
  const sk=document.createElement('input');sk.type='range';sk.min=0;sk.max=D;sk.step=0.01;sk.value=0;sk.style.cssText='flex:1';
  const cl=document.createElement('button');cl.textContent='閉じる';cl.style.cssText='min-height:44px;padding:0 12px';
  bar.append(pb,sk,cl);o.append(v,bar);document.body.appendChild(o);
  let k=0,play=false,raf=0;
  const rate=()=>{try{v.playbackRate=Math.max(0.0625,Math.min(16,_M.spdOf(L[k])))}catch(e){}};
  const seekT=t=>{k=0;for(let i=0;i<L.length;i++)if(t>=offs[i])k=i;const q=L[k];try{v.currentTime=q.start+Math.max(0,t-offs[k])*_M.spdOf(q)}catch(e){}rate()};
  const stop=()=>{play=false;cancelAnimationFrame(raf);v.pause();pb.textContent='▶'};
  const tick=()=>{if(!play)return;const q=L[k];
    if(v.currentTime>=q.end-0.03){if(k+1<L.length){k++;try{v.currentTime=L[k].start}catch(e){}rate()}else{sk.value=D;stop();return}}
    sk.value=offs[k]+Math.max(0,v.currentTime-L[k].start)/_M.spdOf(L[k]);raf=requestAnimationFrame(tick)};
  pb.onclick=()=>{if(play){stop();return}if(+sk.value>=D-0.05)seekT(0),sk.value=0;rate();v.play().catch(()=>{});play=true;pb.textContent='⏸';tick()};
  sk.oninput=()=>seekT(+sk.value);
  const close=()=>{stop();try{v.removeAttribute('src');v.load()}catch(e){}o.remove()};
  cl.onclick=close;v.onloadedmetadata=()=>seekT(0);
}

function swOpen(){
  _M.pausePreview();if(_M.cutMode)_M.setCutMode(false);let ov=_M.$('swOv');if(ov)ov.remove();
  ov=document.createElement('div');ov.id='swOv';ov.style.cssText='position:fixed;inset:0;z-index:250;background:var(--bg);color:var(--fg);display:flex;flex-direction:column';
  const hd=document.createElement('div');hd.style.cssText='display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--line,#8884);flex-wrap:wrap';
  const tt=document.createElement('b');tt.textContent='クリップの入れ替え';tt.style.cssText='font-size:16px;margin-right:auto';hd.appendChild(tt);
  const cw=document.createElement('span');cw.style.cssText='display:flex;gap:4px;align-items:center';cw.append('列');
  [2,3,4,5].forEach(n=>{const b=document.createElement('button');b.textContent=n;b.className='swC';b.style.cssText='min-height:36px;min-width:36px;padding:0 6px';b.onclick=()=>{swCols=n;try{localStorage.setItem('swCols',n)}catch(e){}draw()};cw.appendChild(b)});hd.appendChild(cw);
  const ub=document.createElement('button');ub.textContent='↺ 戻す';ub.style.cssText='min-height:36px;padding:0 10px';ub.onclick=()=>{if(!_M.ustack.length)return;_M.tlUndo();draw()};hd.appendChild(ub);
  const cl=document.createElement('button');cl.textContent='閉じる';cl.style.cssText='min-height:36px;padding:0 12px';cl.onclick=()=>ov.remove();hd.appendChild(cl);
  const hint=document.createElement('div');hint.textContent='長押ししてスワイプで移動（コーナーの枠にも入れられます）／ダブルタップでプレビュー';hint.style.cssText='font-size:12px;opacity:.7;padding:4px 10px';
  const gw=document.createElement('div');gw.style.cssText='flex:1;overflow-y:auto;padding:8px 10px 40px;-webkit-overflow-scrolling:touch';
  const gr=document.createElement('div');gr.style.cssText='display:flex;flex-direction:column;gap:10px';gw.appendChild(gr);ov.append(hd,hint,gw);document.body.appendChild(ov);
  const bar=document.createElement('div');bar.style.cssText='position:fixed;width:4px;border-radius:2px;background:#e0453a;z-index:252;pointer-events:none;display:none';ov.appendChild(bar);
  let R=[],tiles=[],frames=[],drag=null,lastTap=null;
  function draw(){const st=gw.scrollTop;R=swRuns();const pl=_M.locate(_M.gt),pq=pl&&_M.segs[pl.i];
    hd.querySelectorAll('.swC').forEach(b=>{const on=+b.textContent===swCols;b.setAttribute('aria-pressed',String(on));b.style.background=on?'var(--fg)':'';b.style.color=on?'var(--bg)':''});
    gr.innerHTML='';tiles=[];frames=[];
    const groups=_M.corners.length?_M.corners.map((c,i)=>({i,cn:c.id,name:c.name,col:_M.ccol(i),idx:[]})):[{i:-1,cn:null,name:'',col:'#888',idx:[]}];
    R.forEach((r,j)=>{const g=_M.corners.length?(groups[_M.cIdx(r.cn)]||groups[0]):groups[0];g.idx.push(j)});
    groups.forEach(g=>{
      const f=document.createElement('div');f.className='swF';f.style.cssText='border:3px solid '+g.col+';border-radius:10px;padding:0 6px 6px;min-height:40px';
      if(_M.corners.length){const h=document.createElement('div');h.textContent=g.name+(g.idx.length?'':'（空）');h.style.cssText='display:inline-block;background:'+g.col+';color:#fff;font-size:12px;padding:2px 10px;border-radius:0 0 8px 8px;margin-bottom:6px;pointer-events:none';f.appendChild(h)}
      const grid=document.createElement('div');grid.style.cssText='display:grid;gap:8px;grid-template-columns:repeat('+swCols+',minmax(0,1fr))';f.appendChild(grid);
      g.idx.forEach(j=>{const r=R[j],q=r.L[0],now=!!pq&&r.L.includes(pq);
        const t=document.createElement('div');t.className='swT';t.dataset.i=j;t.style.cssText='position:relative;border:2px solid '+(now?'#ffd54a':'#8886')+';border-radius:6px;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:pan-y;background:'+(now?'#ffd54a':'var(--bg)')+(now?';box-shadow:0 0 0 2px #ffd54a':'');
        const im=document.createElement('div');im.style.cssText='aspect-ratio:16/9;background:#222 center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:#ccc;font-size:12px;pointer-events:none';
        if(q.clip){const tm=Math.max(q.start,Math.min(q.end-0.05,Math.ceil(q.start)));_M.thumb(q.clip,tm,true).then(u=>{if(u)im.style.backgroundImage='url('+u+')'})}else im.textContent='空白';
        const lb=document.createElement('div');lb.style.cssText='font-size:11px;padding:2px 4px;display:flex;gap:4px;pointer-events:none;white-space:nowrap;overflow:hidden;'+(now?'color:#000;font-weight:bold':'');
        const nm=document.createElement('span');nm.textContent=(j+1)+(now?' ▶今':'');const du=document.createElement('span');du.textContent=(r.d<10?r.d.toFixed(1):Math.round(r.d))+'秒';du.style.marginLeft='auto';lb.append(nm,du);
        t.append(im,lb);grid.appendChild(t);tiles[j]=t;bind(t,j)});
      gr.appendChild(f);frames.push({f,g})});
    gw.scrollTop=st}
  function target(x,y){
    let fr=frames.find(o=>{const b=o.f.getBoundingClientRect();return y>=b.top&&y<=b.bottom});
    if(!fr){let bd=1e9;frames.forEach(o=>{const b=o.f.getBoundingClientRect(),d=y<b.top?b.top-y:y-b.bottom;if(d<bd){bd=d;fr=o}})}
    if(!fr)return null;const g=fr.g,fb=fr.f.getBoundingClientRect();
    const cn=g.cn!=null?g.cn:(R[0]&&R[0].cn);
    if(!g.idx.length){const ins=_M.corners.length?R.filter(r=>_M.cIdx(r.cn)<=g.i).length:0;return{ins,cn,x:fb.left+12,b:{top:fb.top+6,height:Math.max(20,fb.height-12)}}}
    let best=null,bd=1e9;g.idx.forEach(j=>{const b=tiles[j].getBoundingClientRect(),dx=x<b.left?b.left-x:x>b.right?x-b.right:0,dy=y<b.top?b.top-y:y>b.bottom?y-b.bottom:0,d=dx*dx+dy*dy;if(d<bd){bd=d;best={j,b}}});
    const before=x<best.b.left+best.b.width/2;return{ins:before?best.j:best.j+1,cn,x:before?best.b.left-6:best.b.right+2,b:best.b}}
  function bind(t,i){
    t.addEventListener('contextmenu',e=>e.preventDefault());
    t.addEventListener('pointerdown',e=>{if(drag)return;const id=e.pointerId,sx=e.clientX,sy=e.clientY;let fired=false,gh=null,tg=null,raf=0,lx=sx,ly=sy;
      const tm=setTimeout(()=>{fired=true;_M.buzz();drag=true;const b=t.getBoundingClientRect();gh=t.cloneNode(true);gh.style.cssText+=';position:fixed;z-index:253;pointer-events:none;opacity:.85;width:'+b.width+'px;left:'+(lx-b.width/2)+'px;top:'+(ly-b.height/2)+'px;transform:scale(1.06)';ov.appendChild(gh);t.style.opacity='.3';scroll()},450);
      const scroll=()=>{if(!fired)return;const g=gw.getBoundingClientRect();if(ly<g.top+50)gw.scrollTop-=8;else if(ly>g.bottom-50)gw.scrollTop+=8;place();raf=requestAnimationFrame(scroll)};
      const place=()=>{tg=target(lx,ly);if(tg){bar.style.display='block';bar.style.left=tg.x+'px';bar.style.top=tg.b.top+'px';bar.style.height=tg.b.height+'px'}else bar.style.display='none'};
      const mv=ev=>{if(ev.pointerId!==id)return;lx=ev.clientX;ly=ev.clientY;if(!fired){if(Math.hypot(lx-sx,ly-sy)>8)fin(false);return}
        ev.preventDefault();const w=gh.offsetWidth,hh=gh.offsetHeight;gh.style.left=(lx-w/2)+'px';gh.style.top=(ly-hh/2)+'px';place()};
      const tmv=ev=>{if(fired)ev.preventDefault()};
      const up=ev=>{if(ev.pointerId!==id)return;if(!fired){const n=performance.now();if(lastTap&&lastTap.i===i&&n-lastTap.t<400){lastTap=null;fin(false);swPrev(R[i]);return}lastTap={i,t:n}}fin(fired)};const cc=ev=>{if(ev.pointerId===id)fin(false)};
      function fin(ok){clearTimeout(tm);cancelAnimationFrame(raf);removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',cc,true);removeEventListener('touchmove',tmv,{capture:true});
        if(gh)gh.remove();bar.style.display='none';t.style.opacity='';const was=fired;drag=null;_M.dragBusy=false;
        if(ok&&was&&tg){if(swMove(i,tg.ins,tg.cn)){draw();_M.flashSel('移動しました')}}}
      addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',cc,true);addEventListener('touchmove',tmv,{passive:false,capture:true})});
  }
  draw();
}


/* 元の場所で動く文(本体が _swap.$run() で呼ぶ) */
function $run(){
window.swMove=swMove;
window.swRuns=swRuns;
try{swCols=+localStorage.getItem('swCols')||3}catch(e){}
window.swPrev=swPrev;
window.swOpen=swOpen;
{const b=document.createElement('button');b.id='swB';b.textContent='⇄';b.setAttribute('aria-label','クリップの入れ替え');b.style.cssText='min-height:36px;min-width:52px;padding:0 6px';b.onclick=()=>{if(!_M.segs.some(q=>q.clip)){_M.flashSel('クリップがありません');return}swOpen()};_M.$('sp2').after(b);
  /* v678→v758: 🧲 = タイムラインのマグネット(入替の右)。押す度に アクティブなレーンのみ → 全て → 無し。字幕ページの🧲(magOn)とは別に覚える */
  const mg=document.createElement('button');mg.id='magB';mg.setAttribute('aria-label','マグネット');mg.style.cssText='min-height:36px;min-width:40px;padding:0 6px;white-space:nowrap';
  {let v=null;try{v=localStorage.getItem('tlMag');if(!v)v=localStorage.getItem('magOn')==='0'?'off':'all'}catch(e){}/* v999: 「選(アクティブなレーンだけ)」は無くした。オン(全てのレーン)/オフの2つ */window.tlMag=v==='off'?'off':'all'}
  const sh=()=>{const m=window.tlMag;mg.innerHTML='🧲';mg.setAttribute('aria-pressed',String(m!=='off'));mg.classList.toggle('primary',m!=='off');mg.style.opacity=m==='off'?'.6':''};sh();
  mg.onclick=()=>{const m=window.tlMag;window.tlMag=m==='off'?'all':'off';try{localStorage.setItem('tlMag',window.tlMag)}catch(e){}sh();try{_M.tlMagDraw()}catch(e){}_M.flashSel(window.tlMag==='all'?'🧲 オン':'🧲 オフ')};b.after(mg)}
}
return{$run}};
