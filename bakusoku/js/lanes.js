/* v1093: 部品分け 本体から切り出し — タイムラインのレーン描画(renderLanes0・bindSeg・まとまり segRun・見えた所だけサムネ lz)(tools/extract-part.js で作った)。
   window.BKLanes(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKLanes=function(_M){
/* v470: 無音カットなどで分かれた同じ動画の続き(v288で1つに見せている所)を1つのまとまりとして扱う。[最初,最後]の番号 */
/* v886: コーナー(グループ)が違えば別のまとまり(タイムラインで別のクリップ)。前はコーナーをまたいで1本につながって見え、字幕ページも前のコーナーまで開いていた */const segKey=q=>{const k=q.clip?q.clip.key:q.bk?q.bo:null;return k==null?null:k+'|'+(q.cn==null?'':q.cn)};
function segRun(s){let k=_M.segs.indexOf(s);if(k<0)return[k,k];const kk=segKey(s);if(kk==null)return[k,k];let e=k;
  while(k>0&&!_M.segs[k].sp&&segKey(_M.segs[k-1])===kk)k--;while(e+1<_M.segs.length&&!_M.segs[e+1].sp&&segKey(_M.segs[e+1])===kk)e++;return[k,e]}

/* v610: 同じまとまり(タイムラインで1つに見えるクリップ)か */const sameRun=(a,b)=>{if(!a||!b)return false;if(a===b)return true;const R=segRun(b),k=_M.segs.indexOf(a);return k>=R[0]&&k<=R[1]};
function bindSeg(b,s){
  const grab=(h,side)=>h.addEventListener('pointerdown',e=>{
    e.stopPropagation();e.preventDefault();
    const pid=e.pointerId,sx=e.clientX,o={s:s.start,e:s.end},B=_M.segBounds(s);let moved=false;_M.dragBusy=true;
    try{h.setPointerCapture(pid)}catch(x){}
    const mv=ev=>{if(ev.pointerId!==pid||window.tlJB)return;
      const dx=(ev.clientX-sx)/_M.pps*_M.spdOf(s);
      if(!moved){moved=true;_M.segHist()}
      if(side==='l')s.start=Math.max(B.lo,Math.min(o.e-0.2,o.s+dx));
      else s.end=Math.min(B.hi,Math.max(o.s+0.2,o.e+dx));
      _M.layoutVideo();
    };
    const up=ev=>{if(ev.pointerId!==pid)return;
      h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);
      if(moved){const sc=_M.$('scr'),x=sc.scrollLeft;_M.resetOut();renderLanes();_M.renderSegs();sc.scrollLeft=x;_M.renderPreview()}
    };
    h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
  });
  grab(b.querySelector('.hd.l'),'l');grab(b.querySelector('.hd.r'),'r');
  b.addEventListener('contextmenu',e=>e.preventDefault());
  // 本体を長押し(振動)→ドラッグで順番を入れ替え(タッチ操作で取る)
  b.addEventListener('touchstart',e=>{
    if(e.target.classList.contains('hd')||_M.roAll())return;
    const t0=e.touches[0];if(!t0)return;
    const sx=t0.clientX,sy=t0.clientY;
    let armed=false,moved=false,timer=null,x0=0,dur=0,others=[],target=0,R=[0,0],RB=[];
    const cancel=()=>{clearTimeout(timer);b.removeEventListener('touchmove',mv);b.removeEventListener('touchend',end);b.removeEventListener('touchcancel',end);RB.forEach(e=>{e.style.opacity=''});armed=false};
    const mv=ev=>{
      const t=ev.touches[0];if(!t)return;
      if(!armed){if(Math.hypot(t.clientX-sx,t.clientY-sy)>8)cancel();return}
      ev.preventDefault();moved=true;
      const dxs=(t.clientX-sx)/_M.pps;
      {let x=x0+dxs;RB.forEach((e,j)=>{e.style.left=(x*_M.pps)+'px';const q=_M.segs[R[0]+j];x+=_M.segD(q)})}
      const center=x0+dxs+dur/2;
      target=others.filter(q=>q.mid<center).length;
    };
    const end=()=>{
      const was=armed&&moved,lp=armed&&!moved,idx=target;cancel();if(lp){_M.segDlg(s);return}
      if(was){/* v470: まとまりごと動かす。idx=残りの中で何番目のまとまりの前に入れるか */const n=R[1]-R[0]+1,rest=_M.segs.slice(0,R[0]).concat(_M.segs.slice(R[1]+1));
        let at=rest.length,c=0;for(let j=0;j<rest.length;){if(c===idx){at=j;break}const kk=segKey(rest[j]);j++;if(kk!=null)while(j<rest.length&&!rest[j].sp&&segKey(rest[j])===kk)j++;c++}
        if(at!==R[0]){_M.segHist();const mvd=_M.segs.slice(R[0],R[1]+1);_M.segs=rest.slice(0,at).concat(mvd,rest.slice(at))}
        _M.resetOut();renderLanes();_M.renderSegs();_M.seekGlobal(_M.gt)}
    };
    b.addEventListener('touchmove',mv,{passive:false});
    b.addEventListener('touchend',end);b.addEventListener('touchcancel',end);
    timer=setTimeout(()=>{if(window.tlJB){cancel();return}/* v823: 🧲つなぎ目スライド中 */
      armed=true;
      _M.buzz();
      R=segRun(s);RB=_M.videoBlks.slice(R[0],R[1]+1).filter(Boolean);RB.forEach(e=>{e.style.opacity='.7'});_M.pausePreview();
      /* v470: まとまり単位で並べ替える */let t=0,k=0,ri=0;dur=0;
      while(k<_M.segs.length){let e=k;if(k!==R[0]){const kk=segKey(_M.segs[k]);if(kk!=null)while(e+1<_M.segs.length&&!_M.segs[e+1].sp&&segKey(_M.segs[e+1])===kk)e++}else e=R[1];
        let d=0;for(let j=k;j<=e;j++)d+=_M.segD(_M.segs[j]);
        if(k===R[0]){x0=t;dur=d;target=ri}else{others.push({mid:t+d/2});ri++}t+=d;k=e+1}
    },450);
  },{passive:true});
}
/* 空の字幕は消して、同じグループの後ろを詰める */
function cleanEmptySubs(){
  const em=_M.items.filter(o=>o.lane===3&&!o.sample&&o!==_M.selItem&&!(o.text||'').trim());if(!em.length)return;
  em.sort((a,b)=>b.start-a.start).forEach(o=>{const d=o.end-o.start;
    if(o.grp)_M.items.forEach(q=>{if(q!==o&&q.lane===3&&q.grp===o.grp&&q.start>=o.end-1e-4){q.start-=d;q.end-=d}});
    _M.items=_M.items.filter(q=>q!==o)});
  try{if(_M.subAct&&!_M.items.includes(_M.subAct))_M.subAct=null}catch(e){}
}
/* v419: タイムラインのサムネ・波形は、見えている所(前後1画面分)だけ作る。スクロール・再生で見えたら作る */
let lzL=[],lzQ=0;
function lzAdd(b,x,d,f){lzL.push({b,a:x,e:x+d,f})}
function lzRun(){if(!lzL.length)return;const sc=_M.$('scr'),w=_M.szOf(sc).w||innerWidth,V=_M.viewR(),a=(sc.scrollLeft-w)/_M.pps+V.a,e=(sc.scrollLeft+2*w)/_M.pps+V.a;
  lzL=lzL.filter(o=>{if(o.e<a||o.a>e)return true;if(o.b.isConnected)try{o.f()}catch(x){}return false})}

function renderLanes(){const r=renderLanes0();try{_M.focusDim()}catch(e){}try{_M.tlMagDraw()}catch(e){}return r}
function renderLanes0(){try{_M.sbMigrate()}catch(e){}
  _M.calcAutoH();cleanEmptySubs();
  _M.items.forEach(o=>{if(o.fromSub){o.lane=3;o.bold=true;o.bstyle=o.style||'setsumei_yoko';o.style='';o.auto=true;delete o.fromSub}});
  _M.cornerSync();if(!document.querySelector('.blk.dragging'))_M.cornerCutCH(_M.total());_M.migrateGroups();_M.saveLanes();_M.blkMap={};_M.blkEl=new Map();_M.mirEl=new Map();
  const cv=_M.$('cv'),all=_M.total();cv.innerHTML='';cv.style.transform='';lzL=[];
  const V=_M.viewR();cv.style.width=Math.max(V.b*_M.pps+(_M.cview?40:60),200)+'px';cv.style.marginLeft=(-V.a*_M.pps)+'px';cv.style.overflow=_M.cview?'hidden':'';
  const ru=document.createElement('div');ru.className='ruler';
  /* v431: 縮小した時も目盛りの文字が重ならないように(40px以上あける) */const tick=[1,2,5,10,15,30,60,120,300,600,1800].find(k=>k*_M.pps>=40)||3600;
  if(_M.cview){for(let s=0;V.a+s<=V.b+1e-6;s+=tick){const sp=document.createElement('span');sp.style.left=((V.a+s)*_M.pps)+'px';sp.textContent=_M.fmtS(s);ru.appendChild(sp)}}
  else for(let s=0;s<=all;s+=tick){const sp=document.createElement('span');sp.style.left=(s*_M.pps)+'px';sp.textContent=_M.fmtS(s);ru.appendChild(sp)}
  ru.style.touchAction='none';
  {/* v425: 目盛りのドラッグも波形と同じく、頭出しは前のが終わってから最新の位置だけ */const sx=e=>_M.twSeek(Math.max(0,Math.min(_M.total(),(e.clientX-cv.getBoundingClientRect().left)/_M.pps))),fin=()=>{ru._d=0};
   /* v661: 目盛りも横に送るだけ(再生ヘッドは真ん中に固定) */void sx;void fin}
  cv.appendChild(ru);
  for(const i of _M.ordNow()){
    const ln=document.createElement('div');ln.className='lane'+(i===3?' g3':i===4?' g4':'')+(i?' empty':'')+(i===0?' vlane':'')+(_M.actLane===i?' act':'')+(_M.ldimOf(i)?' ldim':'');
    ln.onclick=e=>_M.laneTap(i,e);ln.oncontextmenu=e=>e.preventDefault();if(i>=2&&i<=4)_M.bindLaneLP(ln,i);if(i===6)_M.bgmLaneLP(ln);ln.style.position='relative';ln.style.height=_M.laneH(i)+'px';ln.dataset.ln=i;/* v659: 動画と動画音声は見た目を1つのクリップにする(上半分=サムネ、下半分=波形) */{const O=_M.ordNow(),q=O.indexOf(i);if(i===0&&O[q+1]===7)ln.classList.add('mg0');if(i===7&&O[q-1]===0)ln.classList.add('mg7')}
    
    if(i===0){let x=0;_M.videoBlks=[];/* v474: まとまり(同じ動画の続き)の中の部分はサムネを作らず、まとまり全体で1本のサムネ帯にする(細かい無音カットでサムネを何百枚も作っていた) */const inRun=_M.segs.map(q=>{const R=segRun(q);return R[1]>R[0]});/* v610: タップで選んだ動画は、まとまり(同じ動画の続き)全体を選んだ表示にする */const XR=_M.selVid&&_M.actLane===0&&_M.segs.includes(_M.selVid)?segRun(_M.selVid):null;
      _M.segs.forEach((s,k)=>{
      const d=_M.segD(s);if(_M.cview&&(x+d<=V.a+1e-3||x>=V.b-1e-3)){_M.videoBlks.push(null);x+=d;return}
      const b=document.createElement('div');b.className='blk v'+(_M.actLane===0?' edit':'')+(XR&&k>=XR[0]&&k<=XR[1]?' xsel':'')+(_M.multiMode&&_M.mselV.has(s)?' vmsel':'');
      b._sg=s;b.style.left=(x*_M.pps)+'px';_M.bW(b,d*_M.pps);
      if(s.clip&&inRun[k]){b.style.background='transparent';b.style.zIndex='1';const sp=document.createElement('span');sp.textContent=_M.num(s.clip)+_M.spdTx(s);_M.i360Tag(sp,s);b.appendChild(sp)}
      else if(s.clip){/* v367: 動画レーンは波形ではなくサムネイルを並べる(フィルムストリップ) */
        const fs=document.createElement('div');fs.className='fstrip';const bw=d*_M.pps,th=_M.laneH(0)-6,tw=Math.max(24,th*16/9),n=Math.max(1,Math.min(16,Math.ceil(bw/tw)));
        /* v419: サムネは画面に見えた時に作る(lzAdd) */lzAdd(b,x,d,()=>{if(!_M.tlThumb)return;for(let k=0;k<n;k++){const im=document.createElement('img');im.style.left=(k*tw)+'px';im.style.width=tw+'px';fs.appendChild(im);
          /* v425: サムネの時刻は1秒単位に丸める(ズームのたびに別の時刻のサムネを作り直していたため) */const tt=Math.min(s.end-0.05,Math.round(s.start+(k*tw+tw/2)/_M.pps*_M.spdOf(s)));_M.thumb(s.clip,Math.max(s.start,tt)).then(u=>{if(u)im.src=u})}});
        b.appendChild(fs);const sp=document.createElement('span');sp.textContent=_M.num(s.clip)+_M.spdTx(s);_M.i360Tag(sp,s);b.appendChild(sp)}
      else{b.classList.add('gap');if(s.nf)b.classList.add('nf');const sp=document.createElement('span');sp.textContent=s.nf?'✕ NOT FOUND '+(s.nf.c&&s.nf.c.name||''):s.fz?'フリーズ':'空白';if(s.fz){b.classList.add('fz');b.style.backgroundImage='linear-gradient(rgba(110,210,255,.55),rgba(110,210,255,.55)),url('+s.fz.u+')';b.style.backgroundSize='cover';b.style.backgroundPosition='center';b.style.borderColor='#6ed2ff';sp.style.cssText='position:absolute;left:4px;top:2px;color:#bff0ff;font-weight:700;font-size:11px;text-shadow:0 0 3px #036'}/* v749→v750: 水色・左上に「フリーズ」 */b.appendChild(sp)}
      if(_M.actLane===0){['l','r'].forEach(c=>{const h=document.createElement('i');h.className='hd '+c;b.appendChild(h)});bindSeg(b,s);
        /* v541: 動画レーンがアクティブな間も、ブロックのタップで 選び直し/解除 できる */{let sx=null,sy=0,mvd=false;b.addEventListener('pointerdown',e=>{if(e.target.closest('.hd'))return;sx=e.clientX;sy=e.clientY;mvd=false});b.addEventListener('pointermove',e=>{if(sx!=null&&Math.hypot(e.clientX-sx,e.clientY-sy)>8)mvd=true});
          b.addEventListener('pointerup',e=>{if(sx==null||mvd||_M.pinchUsed||!s.clip||window.tlJB){sx=null;return}sx=null;const was=sameRun(_M.selVid,s);_M.selVid=was?null:s;_M.actLane=was?null:0;_M.selItem=null;setTimeout(()=>{const sc=_M.$('scr'),x=sc.scrollLeft;renderLanes();sc.scrollLeft=x},30)})}}else _M.bindSegLP(b,s);
      _M.videoBlks.push(b);ln.appendChild(b);x+=d});if(_M.gapC)gapMarks(ln);
      /* v288: 同じ動画(とその動画の字幕ページで入れた空白)が続く所は1つのブロックに見せる */
      {const key=segKey;let k=0;while(k<_M.segs.length){let e=k;const kk=key(_M.segs[k]);if(kk!=null)while(e+1<_M.segs.length&&key(_M.segs[e+1])===kk&&!_M.segs[e+1].sp)e++;
        if(e>k){/* v474: まとまり全体のサムネ帯(指は下のブロックが受ける) */let x0=0;for(let j=0;j<k;j++)x0+=_M.segD(_M.segs[j]);const L=_M.segs.slice(k,e+1),D=L.reduce((a,q)=>a+_M.segD(q),0);
          if(!(_M.cview&&(x0+D<=V.a+1e-3||x0>=V.b-1e-3))){const fs=document.createElement('div');fs.className='fstrip vrun';fs.style.cssText='position:absolute;top:4px;bottom:4px;border-radius:6px;overflow:hidden;pointer-events:none;z-index:0;background:var(--ok);left:'+(x0*_M.pps)+'px;width:'+(D*_M.pps)+'px';
            const bw=D*_M.pps,th=_M.laneH(0)-6,tw=Math.max(24,th*16/9),n=Math.max(1,Math.min(Math.ceil(bw/tw),200));
            lzAdd(fs,x0,D,()=>{if(!_M.tlThumb)return;for(let j=0;j<n;j++){const im=document.createElement('img');im.style.left=(j*tw)+'px';im.style.width=tw+'px';fs.appendChild(im);
              let o=(j*tw+tw/2)/_M.pps,q=L[L.length-1];for(const z of L){const d=_M.segD(z);if(o<=d){q=z;break}o-=d}if(!q.clip){im.remove();continue}const c=q.clip;
              const tt=Math.min(q.end-0.05,Math.round(q.start+Math.min(o*_M.spdOf(q),q.end-q.start)));_M.thumb(c,Math.max(q.start,tt)).then(u=>{if(u)im.src=u})}});ln.appendChild(fs)}}
        if(e>k)for(let m=k;m<=e;m++){const b=_M.videoBlks[m];if(!b)continue;b.style.borderColor='var(--ok)';if(b.classList.contains('xsel')){const A='var(--accent)',sh=['inset 0 3px 0 '+A,'inset 0 -3px 0 '+A];if(m===k)sh.push('inset 3px 0 0 '+A);if(m===e)sh.push('inset -3px 0 0 '+A);b.style.outline='none';b.style.boxShadow=sh.join(',')}
          /* v470: 中の切れ目には端のつまみを出さない(まとまりの外側だけ) */if(m>k){const h=b.querySelector(':scope>.hd.l');if(h)h.remove()}if(m<e){const h=b.querySelector(':scope>.hd.r');if(h)h.remove()}
          /* v757: 中の切れ目に v649 の暗い境目線(::before)を出さない(1本のクリップの中に黒い縦線が出ていた) */if(m>k)b.classList.add('rnl');if(m<e)b.classList.add('rnr');if(m>k){b.style.borderLeftWidth='0';b.style.borderTopLeftRadius=b.style.borderBottomLeftRadius='0';const sp=b.querySelector(':scope>span');if(sp)sp.style.display='none'}
          if(m<e){b.style.borderRightWidth='0';b.style.borderTopRightRadius=b.style.borderBottomRightRadius='0'}}
        k=e+1}}}
    else if(i===7){/* v249: 動画の音声波形だけのレーン(BGM表示用) */let x=0;let rb=null,rx=0;/* v478: まとまり(同じ動画の続き)は1つの箱にして、中に部分ごとの波形を並べる */_M.segs.forEach((s,k)=>{const d=_M.segD(s);
      const R=s.clip?segRun(s):[k,k];if(s.clip&&R[1]>R[0]){if(k===R[0]){let D=0;for(let j=R[0];j<=R[1];j++)D+=_M.segD(_M.segs[j]);rb=null;rx=x;
          if(!(_M.cview&&(x+D<=V.a+1e-3||x>=V.b-1e-3))){rb=document.createElement('div');rb.className='blk wvb wvrun';rb._ss=_M.segs.slice(R[0],R[1]+1);if(_M.multiMode&&rb._ss.some(q=>_M.mselV.has(q)))rb.classList.add('vmsel');rb.style.left=(x*_M.pps)+'px';rb.style.width=(D*_M.pps)+'px';rb.style.pointerEvents='none';ln.appendChild(rb)}}
        if(rb){const pc=document.createElement('div');pc.style.cssText='position:absolute;top:0;bottom:0;left:'+((x-rx)*_M.pps)+'px;width:'+(d*_M.pps)+'px';rb.appendChild(pc);{const x0=x;lzAdd(pc,x0,d,()=>_M.clipPeaksR(s.clip,[[s.start,s.end]]).then(p=>{if(p&&pc.isConnected)_M.addWave(pc,p,s.start,s.end)}))}}
        x+=d;return}
      if(s.clip&&!(_M.cview&&(x+d<=V.a+1e-3||x>=V.b-1e-3))){const b=document.createElement('div');b.className='blk wvb'+(_M.multiMode&&_M.mselV.has(s)?' vmsel':'');b._ss=[s];b.style.left=(x*_M.pps)+'px';b.style.width=(d*_M.pps)+'px';b.style.pointerEvents='none';
        {const x0=x;lzAdd(b,x0,d,()=>_M.clipPeaksR(s.clip,[[s.start,s.end]]).then(p=>{if(p&&b.isConnected)_M.addWave(b,p,s.start,s.end)}))}ln.appendChild(b)}
      /* v448: 空白は動画音声レーンにも黒く出す(動画レーンと揃える) */else if(!s.clip&&!(_M.cview&&(x+d<=V.a+1e-3||x>=V.b-1e-3))){const b=document.createElement('div');b.className='blk v gap';b.style.left=(x*_M.pps)+'px';_M.bW(b,d*_M.pps);b.style.pointerEvents='none';ln.appendChild(b)}x+=d})}
    else if(i===9){/* v437: ナレーションページの文章(見るだけ)。v475: 動画のまとまりごとに1つの箱 */_M.subBoxes(ln,9,V)}
    else _M.items.filter(o=>o.lane===i&&!o.pk&&(o.end-o.start>=0.01||!o.cfid)&&(!_M.cview||(o.end>V.a-1e-3&&o.start<V.b+1e-3&&(_M.cIdx(o.cn)<0||o.cn===_M.cview)))).forEach(it=>{
      const b=document.createElement('div');b.className='blk it l'+i+(it.bold?' fsub':'')+(it===_M.selItem?' sel':'')+(_M.msel.has(it)?' msel':'');_M.blkEl.set(it,b);
      b.style.left=(it.start*_M.pps)+'px';_M.bW(b,(it.end-it.start)*_M.pps);
      {const R0=_M.lnRows(i);if(R0>1){const base=_M.laneH(i)/R0,rr=it.row||0;b.style.top=(rr*base+4)+'px';b.style.bottom='auto';b.style.height=(base-8)+'px'}}/* v543 */
      b.textContent=(it.text||'').replace(/\n/g,' ');if(i===8)_M.ovBlk(b,it);
      if(i===5)_M.addWave(b,_M.narPeaks[it.akey],it.off||0,(it.off||0)+(it.end-it.start));
      /* v793: BGMにも音声波形 */if(i===6&&it.akey){if(_M.narPeaks[it.akey]){const a0=(it.ta||0)+(it.off||0);_M.addWave(b,_M.narPeaks[it.akey],a0,a0+(it.end-it.start))}else _M.bgmPk(it.akey)}
      ['l','r'].forEach(c=>{const h=document.createElement('i');h.className='hd '+c;b.appendChild(h)});
      if(i===1||(i===2&&!(it.hd&&_M.hdOf(it)))){/* v1057: 自分で作ったテロップはオレンジの三角で出す */if(_M.aIn(it)){const m=document.createElement('b');m.className='amk l';b.appendChild(m)}if(_M.aOut(it)){const m=document.createElement('b');m.className='amk r';b.appendChild(m)}}
      b.addEventListener('click',e=>{e.stopPropagation();if(_M.roAll()&&!_M.panGuard&&!_M.pinchUsed&&_M.cIdx(it.cn)>=0)_M.cornerPick(it.cn)});
      if(it.grp){b.style.boxShadow='inset 0 -6px 0 '+_M.gcol(it.grp);_M.blkMap[it.id]=b}
      b.addEventListener('contextmenu',e=>e.preventDefault());_M.bindDrag(b,it);
      ln.appendChild(b)});
    if(i===4)_M.items.filter(o=>o.lane===3&&o.bold&&o.end-o.start>=0.01&&(!_M.cview||(o.end>V.a+1e-3&&o.start<V.b-1e-3))).forEach(o=>{
      const m=document.createElement('div');m.className='blk it l4 fsub mirror'+(o===_M.selItem?' sel':'')+(_M.msel.has(o)?' msel':'');m.style.left=(o.start*_M.pps)+'px';_M.bW(m,(o.end-o.start)*_M.pps);m.textContent=(o.text||'').replace(/\n/g,' ');
      m.oncontextmenu=e=>e.preventDefault();m.addEventListener('click',e=>e.stopPropagation());_M.mirEl.set(o,m);
      ['l','r'].forEach(c=>{const h=document.createElement('i');h.className='hd '+c;m.appendChild(h)});
      _M.bindDrag(m,o,()=>_M.blkMenu(o,true),4);
      ln.appendChild(m)});
    if(i===3||i===5)_M.subBoxes(ln,i,V);
    /* v854: 閉じている(1段に重ねている)時、2つ以上重なっている所を濃くする */if(_M.rowsOf(i)>1&&_M.lnRows(i)===1){const E=[];_M.items.forEach(o=>{if(o.lane!==i||o.pk||o.end-o.start<0.01||(_M.cview&&(o.end<=V.a||o.start>=V.b||(_M.cIdx(o.cn)>=0&&o.cn!==_M.cview))))return;E.push([o.start,1],[o.end,-1])});
      E.sort((x,y)=>x[0]-y[0]||x[1]-y[1]);let c=0,a0=0;for(const [t,d] of E){const c2=c+d;if(c<2&&c2>=2)a0=t;else if(c>=2&&c2<2&&t-a0>1e-3){const k=document.createElement('div');k.className='ovk';k.style.cssText='position:absolute;top:2px;bottom:2px;left:'+(a0*_M.pps)+'px;width:'+((t-a0)*_M.pps)+'px;background:rgba(0,0,0,.5);border-top:2px solid rgba(255,255,255,.55);border-bottom:2px solid rgba(255,255,255,.55);box-sizing:border-box;z-index:7;pointer-events:none;border-radius:4px';ln.appendChild(k)}c=c2}}
    if(i===3){const G={};_M.items.forEach(o=>{if(o.lane===3&&o.grp)(G[o.grp]=G[o.grp]||[]).push(o)});
      Object.keys(G).forEach(g=>{const all0=G[g].sort((a,b)=>a.start-b.start),runs=[];
        all0.forEach(o=>{const r=runs[runs.length-1];if(r&&o.start-r[r.length-1].end<0.06)r.push(o);else runs.push([o])});
        runs.forEach(m=>{
        const s=Math.min(...m.map(o=>o.start)),e=Math.max(...m.map(o=>o.end));
        const bar=document.createElement('div');bar.className='gbar';bar.textContent='⇔';
        const bh=Math.min(28,Math.round(_M.laneH(3)/2));bar.style.cssText='position:absolute;top:0;height:'+bh+'px;line-height:'+bh+'px;font-size:12px;color:#fff;text-align:left;padding-left:4px;box-sizing:border-box;border-radius:4px 4px 0 0;z-index:5;touch-action:none;cursor:grab;left:'+(s*_M.pps)+'px;width:'+((e-s)*_M.pps)+'px;background:'+_M.gcol(+g);
        bar.addEventListener('click',ev=>ev.stopPropagation());
        _M.bindGroup(bar,m);ln.appendChild(bar)})})}
    cv.appendChild(ln);
  }
  if(_M.chRow()){const tg=document.createElement('div');tg.style.cssText='height:26px;line-height:26px;font-size:11px;color:var(--muted);padding-left:8px;cursor:pointer';
    tg.textContent=(_M.lowOpen?'▾ ':'▸ ')+'CH・見出1';tg.style.marginLeft=(V.a*_M.pps)+'px';tg.onclick=()=>{_M.lowOpen=!_M.lowOpen;renderLanes()};cv.appendChild(tg)}
  _M.cornerDeco(cv,V);_M.renderCBar();
  if(_M.cview){const m=document.createElement('div');m.style.cssText='position:absolute;top:0;bottom:0;left:'+(V.b*_M.pps)+'px;right:0;background:var(--bg);border-left:1px solid var(--line);z-index:3;pointer-events:none';cv.appendChild(m)}
  if(_M.cview&&V.empty){const w0=Math.max(200,_M.szOf(_M.$('scr')).w);cv.style.width=(V.a*_M.pps+w0)+'px';const m=document.createElement('div');m.textContent='このコーナーには まだ動画がありません';m.style.cssText='position:absolute;top:0;bottom:0;left:'+(V.a*_M.pps)+'px;width:'+w0+'px;z-index:7;display:flex;align-items:center;justify-content:center;background:var(--panel);color:var(--muted);font-size:13px';cv.appendChild(m)}
  try{_M.fdHandles(cv)}catch(e){}/* v664 */try{_M.itHandles(cv)}catch(e){}/* v759 */
  _M.ph=document.createElement('div');_M.ph.className='ph';cv.appendChild(_M.ph);_M.updatePlayhead();_M.renderLbls();_M.renderSelBar();lzRun();try{_M.insMark()}catch(e){}try{if(_M.selA!=null)_M.selDraw()}catch(e){}
  try{window.xfTA&&xfTA()}catch(e){}/* v540 */
}
/* 元の場所で動く文(本体が _lanes.$run() で呼ぶ) */
function $run(){
window.segRun=segRun;
setTimeout(()=>{_M.$('scr').addEventListener('scroll',()=>{if(!lzQ)lzQ=requestAnimationFrame(()=>{lzQ=0;lzRun()})},{passive:true})},0);
}
return{cleanEmptySubs,renderLanes,sameRun,segKey,segRun,$run}};
