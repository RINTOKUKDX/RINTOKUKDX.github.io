/* v1104: 部品分け 本体から切り出し — ナレーションと波形(tools/extract-part.js で作った)。
   window.BKNarr(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKNarr=function(_M){
/* ===== ナレーション(録音した音声を置く)と波形 ===== */
const narBuf={},narPeaks={};
/* v793: BGMの波形用に曲を読み込んだら描き直す(1曲1回) */const bgmPkQ=new Set();function bgmPk(k){if(bgmPkQ.has(k))return;bgmPkQ.add(k);ensureNar(k).then(b=>{if(b&&!_M.$('s2').hidden){const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderLanes();sc.scrollLeft=x}})}
const dctx=()=>_M._dctx||(_M._dctx=new AudioContext());
function peaksFromBuffer(buf){
  const n=Math.max(1,Math.ceil(buf.duration*50)),ch=buf.getChannelData(0),spb=Math.max(1,Math.floor(buf.sampleRate/50)),p=new Uint8Array(n);
  for(let i=0;i<n;i++){let m=0;const a=i*spb,e=Math.min(ch.length,a+spb);
    for(let j=a;j<e;j+=4){const v=Math.abs(ch[j]);if(v>m)m=v}
    p[i]=Math.min(255,Math.round(Math.sqrt(m)*255))}
  return p;
}
async function ensureNar(key){
  if(narBuf[key])return narBuf[key];
  try{const rec=await _M.idbGet('files',key);if(!rec||!rec.blob)return null;
    const buf=await dctx().decodeAudioData(await rec.blob.arrayBuffer());
    narBuf[key]=buf;narPeaks[key]=peaksFromBuffer(buf);return buf}catch(e){return null}
}

/* v613: 1本ずつ順に(一度に全部並べると、字幕ページで今要る動画の波形が後回しになるため) */let wfPreRun=false;
async function wfPrefetch(){if(!_M.wfPre||wfPreRun)return;wfPreRun=true;try{/* v619: タイムラインで使っている範囲だけ */const done=new Set();for(let c;_M.wfPre&&(c=_M.clips.find(q=>!done.has(q)&&_M.segs.some(z=>z.clip===q)));){done.add(c);await _M.idleWait();await clipPeaksR(c,_M.segs.filter(z=>z.clip===c).map(z=>[z.start,z.end]))}}finally{wfPreRun=false}}

/* v615: 保存済みの波形だけ見る(無ければ作らない)・今の細かさ */
/* v619: 使っている範囲だけの波形(動画の長さ分の入れ物に、読んだ範囲だけ入れる)。⚙の細かさ(wfQ)で間引き。保存 pkr{q}|key={p,cov}。字幕ページ・タイムラインで共有。まるごとの波形が保存済みならそれを使う */
const pkR=new Map();let prQ=Promise.resolve();
const covMerge=L=>{L=L.slice().sort((x,y)=>x[0]-y[0]);const o=[];L.forEach(r=>{const l=o[o.length-1];if(l&&r[0]<=l[1]+0.05)l[1]=Math.max(l[1],r[1]);else o.push(r.slice())});return o};
const covMiss=(cov,a,b)=>{let res=[[a,b]];for(const[x,y]of cov)res=res.flatMap(([s0,e0])=>y<=s0||x>=e0?[[s0,e0]]:[...(x>s0?[[s0,x]]:[]),...(y<e0?[[y,e0]]:[])]);return res.filter(([s0,e0])=>e0-s0>0.05)};
async function clipPeaksR(c,R,prog){if(!c||!_M.clips.includes(c))return null;
  const full=await window.pkCached(c);if(full)return full;
  const q=_M.wfQ,k='pkr'+q+'|'+c.key,D=c.d||0;let o=pkR.get(k);
  if(!o){const sv=await _M.idbGet('state',k).catch(()=>null);o=sv&&sv.p&&sv.p.length>=Math.ceil(D*50)?sv:{p:new Uint8Array(Math.ceil(D*50)+2),cov:[]};pkR.set(k,o)}
  const job=prQ.then(async()=>{let miss=[];R.forEach(([a,b])=>miss.push(...covMiss(o.cov,Math.max(0,a-0.1),Math.min(D,b+0.1))));miss=covMerge(miss.map(r=>[r[0],r[1]+0.9])).map(r=>[r[0],Math.min(D,r[1]-0.9)]).filter(r=>r[1]-r[0]>0.05);
    if(!miss.length)return o.p;window.__wfRead=true;const tot=miss.reduce((x,r)=>x+r[1]-r[0],0);let dn=0;
    for(const[a,b]of miss){let r=null;try{r=await _M.xAudR(c,a,b,{peaks:true,skip:q,prog:prog?f=>prog((dn+f*(b-a))/tot):null})}catch(e){r=null}
      if(!r){const f=await clipPeaks(c);return f}const i0=Math.floor(a*50);for(let j=0;j<r.length&&i0+j<o.p.length;j++)o.p[i0+j]=r[j];o.cov=covMerge(o.cov.concat([[a,b]]));dn+=b-a}
    _M.idbPut('state',k,{p:o.p,cov:o.cov}).catch(()=>{});return o.p});
  prQ=job.catch(()=>{});return job}

function clipPeaks(c){
  if(c.peaksP)return c.peaksP;if(!_M.clips.includes(c))return Promise.resolve(null);
  c.peaksP=_M.peakQ=_M.peakQ.then(async()=>{
    try{
      const cached=await _M.idbGet('state','pk|'+c.key)||(_M.wfQ>1?await _M.idbGet('state','pk'+_M.wfQ+'|'+c.key):null);if(cached)return cached;await _M.idleWait();
      /* v612: 外した動画は作らない(間違えて沢山選んだ時など) */if(!_M.clips.includes(c)){c.peaksP=null;return null}
      if(_M.wfQ>1){let q=null;try{q=await _M.xAudR(c,0,c.d,{peaks:true,skip:_M.wfQ})}catch(e){}if(q){_M.idbPut('state','pk'+_M.wfQ+'|'+c.key,q).catch(()=>{});return q}}
      /* v346: 大きい動画は少しずつ読んで波形を作る */
      let p;if(c.file.size>15e6)p=await _M.xAudR(c,0,c.d,{peaks:true});/* v423: 60MB→15MB(丸ごと読むと一瞬メモリを大きく使い、再生中に固まるため) *//* v402: 150MB→60MB(丸ごと読むとスマホのメモリが足りず固まるため) */
      else{const buf=await dctx().decodeAudioData(await c.file.arrayBuffer());p=peaksFromBuffer(buf)}_M.idbPut('state','pk|'+c.key,p).catch(()=>{});return p;
    }catch(e){return null}
  });
  return c.peaksP;
}
/* v418: 波形の絵は軽く(横は3pxに1本・高さ40、CSSで引きのばす)。同じ絵は作り直さず使い回す(タップのたびに全部描き直すと重かった) */
const wvCache=new WeakMap();
function addWave(b,p,a,e){
  if(!p)return;
  const W=Math.max(8,Math.ceil(parseFloat(b.style.width)||100)),w=Math.max(4,Math.min(Math.ceil(W/3),2000)),h=40;
  let M=wvCache.get(p);if(!M){M=new Map();wvCache.set(p,M)}
  const key=a.toFixed(3)+'|'+e.toFixed(3)+'|'+w;let c=M.get(key);
  if(!c||(c.isConnected&&c.parentNode!==b)){
    c=document.createElement('canvas');c.className='wv';c.width=w;c.height=h;
    const g=c.getContext('2d');g.fillStyle='#ffffff';
    const i0=Math.floor(a*50),i1=Math.max(i0+1,Math.floor(e*50));
    let mx=1;for(let i=i0;i<i1&&i<p.length;i++)if(p[i]>mx)mx=p[i];
    for(let x=0;x<w;x++){const j0=Math.floor((a+(x/w)*(e-a))*50),j1=Math.max(j0+1,Math.floor((a+((x+1)/w)*(e-a))*50));let v=0;for(let i=j0;i<j1&&i<p.length;i++)if(p[i]>v)v=p[i];v=Math.min(1,v/mx);const bh=Math.max(1,v*h);g.fillRect(x,(h-bh)/2,1,bh)}
    if(M.size>400)M.clear();M.set(key,c)}
  b.insertBefore(c,b.querySelector('span')||b.firstChild);
}
function scheduleNarr(ctx,out,from,xf,noSe){
  const nodes=[];if(!ctx)return nodes;
  /* v233: SEも同じ位置から鳴らし直す */if(!noSe&&window.subTLSeAt)try{window.subTLSeAt(ctx,out,from)}catch(e){}
  const now=ctx.currentTime;
  /* v308: 字幕ページ(ナレーションモード)で録音した行の声も一緒に鳴らす */
  _M.items.filter(o=>o.lane===5).concat((window.subTLNar?window.subTLNar():[]).map(n=>({akey:n.akey,start:n.a,end:n.a+n.dur,off:n.off||0,vol:1}))).forEach(it=>{
    try{const buf=narBuf[it.akey];if(!buf||it.end<=from)return;
    const when=now+Math.max(0,it.start-from),off=(it.off||0)+Math.max(0,from-it.start),dur=it.end-Math.max(it.start,from);
    if(dur<=0.01)return;
    const src=ctx.createBufferSource();src.buffer=buf;
    if(it.m)return;const g=ctx.createGain(),v=(it.vol==null?1:it.vol)*_M.audNm(it);g.gain.value=v;
    /* v361: フェードイン・アウト。v759: 四隅の□の曲線 */const fi=Math.min(it.fi||0,it.end-it.start),fo=Math.min(it.fo||0,it.end-it.start),st0=Math.max(it.start,from),lv=t=>v*_M.itEnv(it,t,fi,fo);
    if(fi||fo){const P=g.gain,at=t=>now+(t-from);P.setValueAtTime(lv(st0),at(st0));for(const x of _M.itEnvT(it,fi,fo))if(x>st0+1e-4)P.linearRampToValueAtTime(lv(x),at(x))}
    /* v234: 途中から鳴らし直す時は少しずつ大きくする(前の音は stopNodes(n,1) で少しずつ小さくする) */
    else if(xf&&it.start<=from){g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(v,now+0.015)}
    _M.audFx(ctx,it,src).connect(g);g.connect(out);src.start(when,off,dur);src._g=g;nodes.push(src);
    }catch(e){console.warn('nar',e)}/* v1012: ナレーションのエラーでBGMまで鳴らなくならないように */
  });
  /* v247: BGM(ループ・フェード・声の音域カット) */
  _M.items.filter(o=>o.lane===6&&o.akey).forEach(it=>{try{/* v1012: 1つのBGMでエラーが出ても止めずに、何が起きたか出す */
    const buf=narBuf[it.akey];if(!buf){if(it.end>from)ensureNar(it.akey).then(b=>{if(!b)_M.flashSel('BGMの曲が見つかりません(曲を選び直してください)')});return}if(it.end<=from)return;
    const st=Math.max(it.start,from),dur=it.end-st;if(dur<=0.01)return;
    /* v842: トリムした曲は ta〜tb の中で繰り返す */const A0=Math.max(0,Math.min(it.ta||0,buf.duration-0.05)),B0=it.tb>A0+0.05?Math.min(it.tb,buf.duration):buf.duration;
    const when=now+(st-from),L=B0-A0,off=A0+(((it.off||0)+(st-it.start))%L+L)%L;
    if(it.m)return;const v=_M.bgmV(it)*_M.audNm(it),fi=_M.bgmFi(it),fo=_M.bgmFo(it);
    const lv=t=>v*_M.itEnv(it,t,fi,fo);/* v759: 曲線 */
    const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;if(A0>0||B0<buf.duration){src.loopStart=A0;src.loopEnd=B0}
    const g=ctx.createGain(),P=g.gain,at=t=>now+(t-from);let last=st;
    P.setValueAtTime(xf&&it.start<from?0:lv(st),when);
    const to=t=>{if(t>last+0.002&&t<=it.end+1e-6){P.linearRampToValueAtTime(lv(t),at(t));last=t}};
    if(xf&&it.start<from)to(st+0.015);
    for(const x of _M.itEnvT(it,fi,fo))to(x);to(it.end);
    const cut=_M.bgmCut(it);let head=g;
    let sn=src;if(cut){const f=ctx.createBiquadFilter();f.type='peaking';f.frequency.value=2000;f.Q.value=0.6;f.gain.value=-[0,6,10,15][cut];src.connect(f);sn=f}_M.audFx(ctx,it,sn).connect(g);
    /* v377: ナレーション中はBGMを下げる(タイムラインテンプレートの設定) */
    {const T=_M.tltNow(),dk=T?Math.min(0.95,(+T.nar.duck||0)/100):0;if(dk>0){const dg=ctx.createGain(),Q=dg.gain;let lt=st;Q.setValueAtTime(1,at(st));
      _M.narSpans().forEach(([a,b])=>{if(b<=st||a>=it.end)return;const A0=Math.max(lt,st,a-0.3),A1=Math.max(A0,a),B0=Math.max(A1,b),B1=Math.min(it.end,b+0.3);Q.setValueAtTime(1,at(A0));Q.linearRampToValueAtTime(1-dk,at(A1));Q.setValueAtTime(1-dk,at(B0));if(B1>B0)Q.linearRampToValueAtTime(1,at(B1));lt=Math.max(B0,B1)});
      g.connect(dg);dg.connect(out)}else g.connect(out)}
    src.start(when,off);src.stop(when+dur+0.01);src._g=g;nodes.push(src);
  }catch(e){console.warn('bgm',e);try{_M.flashSel('BGMの再生でエラー: '+String(e&&e.message||e).slice(0,60))}catch(_){}}});
  return nodes;
}
const stopNodes=(n,f)=>{(n||[]).forEach(x=>{try{if(f&&x._g){const t=x.context.currentTime,p=x._g.gain;p.cancelScheduledValues(0);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(0,t+0.015);x.stop(t+0.02)}else x.stop()}catch(e){}})};
/* v1077: ここにあったBGM(レーン⑦)は js/bgm.js へ */
async function addNarration(file){
  let buf;
  try{buf=await dctx().decodeAudioData(await file.arrayBuffer())}catch(e){_M.flashSel('この音声は読み込めません');return}
  const akey='nar|'+Date.now()+'|'+Math.random().toString(36).slice(2,6),dur=buf.duration,all=_M.total();
  if(_M.selItem&&_M.selItem.lane===5){
    const it=_M.selItem,[,hi]=_M.bounds(it);
    _M.pushHist();narBuf[akey]=buf;narPeaks[akey]=peaksFromBuffer(buf);
    it.akey=akey;it.dur=dur;it.off=0;it.end=Math.min(hi,it.start+dur);
  }else{
    let start=Math.max(0,Math.min(_M.gt,all-0.5));
    const same=_M.items.filter(o=>o.lane===5).sort((a,b)=>a.start-b.start);
    for(const o of same){if(start>=o.start-1e-6&&start<o.end-1e-6)start=o.end}
    let end=Math.min(start+dur,all);
    for(const o of same){if(o.start>=start-1e-6&&o.start<end)end=o.start}
    if(end-start<0.3){_M.flashSel('ここには置けません');return}
    _M.pushHist();narBuf[akey]=buf;narPeaks[akey]=peaksFromBuffer(buf);
    const it={id:_M.itemId++,lane:5,start,end,akey,dur,off:0,vol:1,text:'ナレーション'};
    _M.items.push(it);_M.selItem=it;_M.actLane=5;
  }
  _M.idbPut('files',akey,{blob:file}).catch(()=>{});
  _M.renderLanes();_M.seekGlobal(_M.selItem.start+0.01);
}
/* 元の場所で動く文(本体が _narr.$run() で呼ぶ) */
function $run(){
window.narApi={ensure:ensureNar,buf:k=>narBuf[k],pk:k=>narPeaks[k],get micOK(){return _M.micOK},
  put:async blob=>{let buf;try{buf=await dctx().decodeAudioData(await blob.arrayBuffer())}catch(e){return null}
    const akey='nar|'+Date.now()+'|'+Math.random().toString(36).slice(2,6);narBuf[akey]=buf;narPeaks[akey]=peaksFromBuffer(buf);_M.idbPut('files',akey,{blob}).catch(()=>{});return{akey,dur:buf.duration}}};
window.wfPrefetch=wfPrefetch;
window.clipByKey=k=>_M.clips.find(c=>c.key===k);
window.pkCached=async c=>(await _M.idbGet('state','pk|'+c.key).catch(()=>null))||(_M.wfQ>1?await _M.idbGet('state','pk'+_M.wfQ+'|'+c.key).catch(()=>null):null);
window.wfQget=()=>_M.wfQ;
window.clipPeaks=c=>clipPeaks(c);
window.clipPeaksR=(c,R,prog)=>clipPeaksR(c,R,prog);
}
return{addNarration,addWave,bgmPk,clipPeaks,clipPeaksR,dctx,ensureNar,narBuf,narPeaks,scheduleNarr,stopNodes,wfPrefetch,$run}};
