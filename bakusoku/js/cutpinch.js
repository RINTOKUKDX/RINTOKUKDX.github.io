/* v1122: 部品分け 本体から切り出し — カット画面の再生画面の2本指ピンチ(ズーム・回転・移動)(tools/extract-part.js で作った)。
   window.BKCutPinch(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKCutPinch=function(_M){
/* v395: カットの再生画面を2本指でピンチ=ズーム・回転・移動。今の位置の残す範囲だけ(中間点があればその間だけに分ける)。s.fx.v の zm/rt/px/py */

/* 元の場所で動く文(本体が _cutPinch.$run() で呼ぶ) */
function $run(){
{const st=_M.pv.parentElement,P=new Map();let G=null,D=null,dragged=false;
 const segAt=()=>{if(!_M.cur)return null;const t=_M.pv.currentTime;return _M.segs.find(s=>s.clip===_M.cur&&t>=s.start-1e-3&&t<s.end)||null};
 const tf=v=>v&&(v.zm||v.rt||v.px||v.py)?'translate('+((v.px||0)*100)+'%,'+((v.py||0)*100)+'%) rotate('+(v.rt||0)+'deg) scale('+(v.zm||1)+')':'';
 /* v1020: 消した所(グレーの斜線)では動画を出さない(黒)。✎修正の時だけ、一番近い残す範囲と同じ向きで暗く出す(戻す所を探せるように) */
 const show=()=>{try{const t=_M.pv.currentTime,s=segAt();let v=s&&_M.segVt(s,t),op='';if(!s&&_M.cur){const L=_M.segs.filter(q=>q.clip===_M.cur);if(L.length){const n=L.reduce((x,y)=>Math.min(Math.abs(y.start-t),Math.abs(y.end-t))<Math.min(Math.abs(x.start-t),Math.abs(x.end-t))?y:x);v=_M.segVt(n,Math.max(n.start,Math.min(n.end-1e-3,t)));op=window.cwMode==='fix'?'.4':'0'}}_M.pv.style.transform=tf(v);_M.pv.style.opacity=op}catch(e){}};window.cutTfShow=show;
 window.cutTfAt=t=>{try{const s=_M.cur&&_M.segs.find(q=>q.clip===_M.cur&&t>=q.start-1e-3&&t<q.end);return tf(_M.segVt(s,t))}catch(e){return''}};
 ['timeupdate','seeked','loadedmetadata','emptied'].forEach(ev=>_M.pv.addEventListener(ev,()=>{if(!G)show()}));
 const ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 st.addEventListener('pointerdown',e=>{if(e.isPrimary){P.clear();G=null}/* v396: 前の指が残らないように */if(e.pointerType==='mouse')return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});/* v655: 1本指ドラッグ=今の位置の残す範囲を動かす(少し動いてから始まる) */if(P.size===1&&_M.cur&&!G){const s1=segAt();if(s1){const v1=_M.segVt(s1,_M.pv.currentTime)||{},rc1=st.getBoundingClientRect();D={s:s1,x:e.clientX,y:e.clientY,x0:v1.px||0,y0:v1.py||0,W:rc1.width,H:rc1.height,on:false,lp:false,v:{zm:v1.zm||1,rt:v1.rt||0,px:v1.px||0,py:v1.py||0}};/* v685: 長押し(0.4秒)してからスライド=位置変更。すぐ動かす=ページの上下スクロール(誤爆しない) */const dd=D;dd.tm=setTimeout(()=>{if(D===dd&&!dd.on&&!dd.scr){dd.lp=true;try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}_M.cutMsg('そのまま動かすと位置を変えられます')}},200)}}else D=null;if(P.size!==2||!_M.cur)return;const s=segAt();if(!s){_M.cutMsg('残す範囲の上で使えます');return}
   const [a,b]=[...P.values()],v=_M.segVt(s,_M.pv.currentTime)||{},rc=st.getBoundingClientRect();
   G={s,d0:Math.hypot(b.x-a.x,b.y-a.y)||1,a0:ang(a,b),m0:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},z0:v.zm||1,r0:v.rt||0,x0:v.px||0,y0:v.py||0,W:rc.width,H:rc.height,v:{zm:v.zm||1,rt:v.rt||0,px:v.px||0,py:v.py||0}};_M.pv.pause()},true);
 st.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(D&&P.size===1&&!G){const dx=e.clientX-D.x,dy=e.clientY-D.y;if(!D.on&&!D.scr&&Math.hypot(dx,dy)<8)return;if(!D.on&&!D.lp){clearTimeout(D.tm);D.scr=true;e.preventDefault();window.scrollBy(0,(D.ly==null?D.y:D.ly)-e.clientY);D.ly=e.clientY;return}if(!D.on){D.on=true;_M.pv.pause()}e.preventDefault();e.stopPropagation();let px=D.x0+dx/D.W,py=D.y0+dy/D.H;if(Math.abs(px)<0.015)px=0;if(Math.abs(py)<0.015)py=0;D.v={...D.v,px,py};_M.pv.style.transform=tf(D.v);_M.cutMsg('位置 '+Math.round(px*100)+'%, '+Math.round(py*100)+'%');return}
   if(!G||P.size<2)return;e.preventDefault();e.stopPropagation();
   const [a,b]=[...P.values()],d=Math.hypot(b.x-a.x,b.y-a.y)||1,m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   let zm=Math.max(0.3,Math.min(6,G.z0*d/G.d0)),rt=G.r0+ang(a,b)-G.a0;rt=((rt+540)%360)-180;if(Math.abs(zm-1)<0.04)zm=1;if(Math.abs(rt)<3)rt=0;
   let px=G.x0+(m.x-G.m0.x)/G.W,py=G.y0+(m.y-G.m0.y)/G.H;if(Math.abs(px)<0.015)px=0;if(Math.abs(py)<0.015)py=0;
   G.v={zm,rt,px,py};_M.pv.style.transform=tf(G.v);_M.cutMsg('ズーム '+zm.toFixed(2)+'倍・回転 '+Math.round(rt)+'°')},true);
 const up=e=>{P.delete(e.pointerId);/* v681: 動かした後の指離しを「タップ=再生」にしない */if((D&&D.on)||G)window.cutDragT=Date.now();if(D&&D.on&&!G&&!P.size){const d=D;D=null;dragged=true;setTimeout(()=>dragged=false,350);apply(d.s,d.v);show();return}if(!P.size)D=null;if(!G||P.size)return;const g=G;G=null;apply(g.s,g.v);show()};
 st.addEventListener('pointerup',up,true);st.addEventListener('pointercancel',up,true);
 st.addEventListener('touchmove',e=>{if(e.touches.length>1||(D&&(D.on||D.lp)))e.preventDefault()},{passive:false});st.addEventListener('click',e=>{if(dragged){e.stopPropagation();e.preventDefault()}},true);
 /* v689: 波形の上半分をタップ=今のズーム・位置のまま、再生ヘッドの所にズーム・位置の◇を置く *//* v1017: 🔄=今の位置の残す範囲を90度回転(ピンチ回転と同じ rt・apply を使う) */window.cutRot90=()=>{const s=segAt();if(!s){_M.cutMsg('残す範囲の上で使えます');return}_M.pv.pause();const v=_M.segVt(s,_M.pv.currentTime)||{},r0=v.rt||0,r1=((r0+90+540)%360)-180;/* v1019: 回した後も画面いっぱい(縦動画を横に向けたら16:9に広がる)。今のズームの倍率は保つ */const W=st.clientWidth||16,H=st.clientHeight||9,vw=_M.pv.videoWidth||W,vh=_M.pv.videoHeight||H,c=Math.min(W/vw,H/vh),dw=vw*c,dh=vh*c,fit=r=>{const a=r*Math.PI/180,C=Math.abs(Math.cos(a)),S=Math.abs(Math.sin(a));return Math.min(W/(dw*C+dh*S),H/(dw*S+dh*C))};let zm=(v.zm||1)*fit(r1)/fit(r0);zm=Math.max(0.3,Math.min(6,zm));if(Math.abs(zm-1)<0.01)zm=1;apply(s,{zm,rt:r1,px:v.px||0,py:v.py||0});show()};window.cutKfAdd=()=>{const s=segAt();if(!s)return false;const v=_M.segVt(s,_M.pv.currentTime)||{};apply(s,{zm:v.zm||1,rt:v.rt||0,px:v.px||0,py:v.py||0},true);return true};
 function apply(s,v,add){if(!_M.segs.includes(s))return;
   _M.hist.push({segs:_M.segs.map(q=>({...q,fx:_M.fxC(q.fx)})),cur:_M.cur,clip:_M.cur});if(_M.hist.length>30)_M.hist.shift();
   /* v681: ◇オン=再生ヘッドの所にズーム・位置のキーフレーム(この動画の全部の範囲に同じものを入れる)。◇オフでキーフレームがあれば全体をずらす */
   let SK=null;/* v1022: ◇がある時、回転・ズームでずらすのは今の残す範囲だけ(前は同じ動画の全部の範囲が一緒に回って合わせられなかった)。◇の基準も今の範囲 */
   {const L0=_M.segs.filter(q=>q.clip===_M.cur),k0=(_M.segV(s)&&_M.segV(s).k?s:L0.find(q=>_M.segV(q)&&_M.segV(q).k)||{}),K=k0.fx?_M.segV(k0).k.map(r=>r.slice()):[],KJ=JSON.stringify(K),L=K.length?L0.filter(q=>JSON.stringify((_M.segV(q)||{}).k||[])===KJ):L0,t=Math.round(_M.pv.currentTime*_M.FPS)/_M.FPS,r=x=>[+x.zm.toFixed(3),+x.rt.toFixed(1),+x.px.toFixed(4),+x.py.toFixed(4)];
    const put=nk=>{L.forEach(q=>{q.fx=_M.fxC(q.fx)||{};const o=q.fx.v=q.fx.v||{};if(nk.length)o.k=nk.map(z=>z.slice());else delete o.k;if(!Object.keys(o).length)delete q.fx.v;if(!Object.keys(q.fx).length)delete q.fx});_M.resetOut();_M.renderSegs();_M.renderCut()};
    if(window.cwMode==='kf'){const i=K.findIndex(z=>Math.abs(z[0]-t)<1.5/_M.FPS),row=[t,...r(v)];/* v691: 自動では打たない。◇の上の時だけ値を変える(打つのは波形の上半分タップ=add) */if(i<0&&!add){_M.hist.pop();show();_M.cutMsg('青い◇の上で動かしてください（◇は波形の上半分をタップで打てます）');return}if(i>=0)K[i]=add?K[i]:[K[i][0],...r(v)];else{K.push(row);K.sort((a,b)=>a[0]-b[0])}put(K);_M.cutMsg('◇ ズーム '+v.zm.toFixed(2)+'倍・位置 '+Math.round(v.px*100)+'%, '+Math.round(v.py*100)+'%');window.cwfDraw&&cwfDraw();return}
    if(K.length){const b=_M.vtAt(K,_M.pv.currentTime),dz=v.zm/(b.zm||1);SK=K.map(z=>[z[0],+(z[1]*dz).toFixed(3),+(z[2]+v.rt-b.rt).toFixed(1),+(z[3]+v.px-b.px).toFixed(4),+(z[4]+v.py-b.py).toFixed(4)])}}
   const t=_M.pv.currentTime,M=window.cutMk().filter(x=>x>s.start+0.05&&x<s.end-0.05).sort((x,y)=>x-y);let a=s.start,b=s.end;M.forEach(x=>{if(x<=t)a=x;else if(x<b)b=x});
   let tg=s;if(a>s.start||b<s.end){const i=_M.segs.indexOf(s),ps=[];if(a>s.start)ps.push({...s,end:a,fx:_M.fxC(s.fx)});tg={...s,start:a,end:b,fx:_M.fxC(s.fx)};ps.push(tg);if(b<s.end)ps.push({...s,start:b,fx:_M.fxC(s.fx)});_M.segs.splice(i,1,...ps)}
   if(SK){tg.fx=_M.fxC(tg.fx)||{};tg.fx.v=Object.assign({},tg.fx.v||{},{k:SK});_M.resetOut();_M.renderSegs();_M.renderCut();_M.cutMsg('この範囲（'+_M.fmt(a)+'〜'+_M.fmt(b)+'）の◇をずらしました（↺で戻せます）');window.cwfDraw&&cwfDraw();return}
   const o=_M.fxC(_M.segV(tg))||{};o.zm=+v.zm.toFixed(3);o.rt=+v.rt.toFixed(1);o.px=+v.px.toFixed(4);o.py=+v.py.toFixed(4);_M.VTF.forEach(k=>{if(k==='zm'?o[k]===1:!o[k])delete o[k]});
   tg.fx=_M.fxC(tg.fx)||{};if(Object.keys(o).length)tg.fx.v=o;else delete tg.fx.v;if(!Object.keys(tg.fx).length)delete tg.fx;
   _M.resetOut();_M.renderSegs();_M.renderCut();_M.cutMsg(o.zm||o.rt||o.px||o.py?'この範囲（'+_M.fmt(a)+'〜'+_M.fmt(b)+'）にズーム・回転を付けました（↺で戻せます）':'ズーム・回転を外しました')}}
}
return{$run}};
