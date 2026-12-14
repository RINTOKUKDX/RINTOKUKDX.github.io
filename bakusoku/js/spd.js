/* v1099: 部品分け 本体から切り出し — 速度を入れる(setSpd)と速度の操作部品(spdUI)(tools/extract-part.js で作った)。
   window.BKSpd(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKSpd=function(_M){
/* v522: 速度を入れる(0.25〜4倍)。後ろの字幕・ナレーションなどは一緒に動かす。そのクリップの中の字幕は伸び縮み、他は長さそのままで位置だけ */
function setSpd(L,v){v=Math.max(0.25,Math.min(1000,v>=100?Math.round(v):v>=10?Math.round(v*10)/10:Math.round(v*100)/100));
  const S=L.filter(q=>q&&q.clip&&_M.segs.includes(q)&&_M.spdOf(q)!==v).sort((a,b)=>_M.segs.indexOf(b)-_M.segs.indexOf(a));if(!S.length)return false;
  if(_M.corners.length)_M.itemCn();
  /* v596: 再生ヘッドは同じコマに付いていく(速度で長さが変わっても今見ているコマのまま) */const pl=_M.locate(_M.gt),pq=pl&&_M.segs[pl.i],psrc=pq&&pq.clip?pq.start+(_M.gt-pl.off)*_M.spdOf(pq):null,pdt=_M.gt-(pl?pl.off:0);
  S.forEach(q=>{const a=_M.cumAt(_M.segs.indexOf(q)),d0=_M.segD(q),e0=a+d0;if(v===1)delete q.spd;else q.spd=v;const d1=_M.segD(q),dl=d1-d0,r=d1/d0;
    _M.items.forEach(o=>{if(o.full||o.lane===6)return;if(_M.corners.length&&o.cn!==q.cn)return;
      if(o.start>=e0-1e-6){o.start=Math.max(0,o.start+dl);o.end=o.end+dl;return}
      if(o.start>=a-1e-6){const n=a+(o.start-a)*r;if(o.lane===3&&o.end<=e0+1e-6)o.end=a+(o.end-a)*r;else o.end=n+(o.end-o.start);o.start=n;o.end=Math.max(o.start+0.05,o.end);return}
      if(o.end>e0-1e-6&&(o.lane===1||o.lane===2))o.end=Math.max(o.start+0.05,o.end+dl)})});
  if(_M.corners.length)_M.cornerSync();else _M.cornerRebase();_M.resetOut();_M.renderLanes();_M.renderSegs();_M.renderPreview();
  {const k=pq?_M.segs.indexOf(pq):-1;if(k>=0){const ng=_M.cumAt(k)+(psrc!=null?Math.max(0,Math.min(_M.segD(pq),(psrc-pq.start)/_M.spdOf(pq))):pdt);if(Math.abs(ng-_M.gt)>1e-6)_M.seekGlobal(ng)}}
  return true}
/* v522: 速度の操作部品(バーと よく使う倍率)。L()=変える物の一覧 */
function spdUI(box,L,done){const r=document.createElement('div');r.className='r';const lb=document.createElement('span');lb.textContent='速度';
  const sl=document.createElement('input');sl.type='range';sl.min=-2;sl.max=Math.log2(1000);sl.step=0.02;/* v523: 0.25〜100倍(対数) → v594: 1000倍まで */const v=document.createElement('div');v.className='v';r.append(lb,sl,v);box.appendChild(r);
  const ps=document.createElement('div');ps.className='seg';ps.style.cssText+=';margin:4px 0;flex-wrap:nowrap;gap:2px;overflow-x:auto';/* v602: 12個を1列に */const P=[0.5,1,2,4,10,30,100,300,500,700,900,1000].map(x=>{const b=document.createElement('button');b.textContent=x+'倍';b.style.cssText='flex:1 1 0;min-width:0;padding:0;font-size:9.5px;letter-spacing:-.3px';b.onclick=()=>put(x);ps.appendChild(b);return[b,x]});box.appendChild(ps);
  const nt=document.createElement('div');nt.style.cssText='font-size:12px;color:var(--muted);margin:4px 2px';nt.textContent='音の高さはそのまま。0.5〜2倍がきれいです。4倍以上は声が崩れやすく、16倍を超えるとプレビューは倍率どおりに動きません（書き出しは倍率どおり）';box.appendChild(nt);
  let pushed=false;const cur=()=>{const l=L();return l.length?_M.spdOf(l[0]):1};
  const draw=()=>{const k=cur();if(document.activeElement!==sl)sl.value=Math.log2(k);v.textContent=(k>=100?Math.round(k):k>=10?k.toFixed(1):k.toFixed(2))+'倍';P.forEach(([b,x])=>b.setAttribute('aria-pressed',String(Math.abs(x-k)<1e-3)));done&&done()};
  function put(x){if(!pushed){pushed=true;_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems()}setSpd(L(),x);draw();if(x>=101){_M.flashSel('(音が無くなります)');clearTimeout(_M.flashSel.h);_M.flashSel.h=setTimeout(()=>{const d=_M.$('toast');if(d)d.style.display='none'},5000)}}
  sl.oninput=()=>{const x=Math.pow(2,+sl.value);v.textContent=(x>=100?Math.round(x):x>=10?x.toFixed(1):x.toFixed(2))+'倍'};sl.onchange=()=>put(Math.pow(2,+sl.value));draw();return draw}
return{setSpd,spdUI}};
