/* v1119: 部品分け 本体から切り出し — サムネイル作り(makeThumb・順番待ち thumb・操作中/再生中は待つ idleWait)(tools/extract-part.js で作った)。
   window.BKThumb(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKThumb=function(_M){
/* サムネイル(1枚ずつ順番に作る) */
const thumbCache=new Map(); let thumbQ=Promise.resolve();
function makeThumb(clip,t){
  /* v416: 時間切れ・失敗の時も動画を閉じる(開きっぱなしで残らないように) */let v=null;const shut=()=>{try{if(v){v.onseeked=v.onerror=v.onloadedmetadata=null;v.removeAttribute('src');v.load()}}catch(e){}};
  return Promise.race([new Promise((res,rej)=>{
    v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
    v.onerror=()=>{shut();rej()};
    v.onloadedmetadata=()=>{v.currentTime=Math.min(Math.max(0,t),Math.max(0,v.duration-0.1))};
    v.onseeked=()=>{const c=document.createElement('canvas');c.width=160;c.height=90;
      const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,160,90);
      const k=Math.min(160/v.videoWidth,90/v.videoHeight);
      g.drawImage(v,(160-v.videoWidth*k)/2,(90-v.videoHeight*k)/2,v.videoWidth*k,v.videoHeight*k);
      res(c.toDataURL('image/jpeg',.7));v.removeAttribute('src');v.load()};
    v.src=clip.url;
  }),new Promise((_,rej)=>setTimeout(()=>{shut();rej()},6000))]);
}
/* v408: 再生中は、裏でサムネや波形を作らない(動画の読み込みがぶつかって映像が止まるため) */
/* v425: 指でスクロール・ピンチ・ドラッグしている間も作らない(v427: タイムライン画面の時だけ。カット画面の動画一覧のサムネは待たない。動画を開いて描く処理で引っかかるため。指を離して0.6秒後に作る) */
let uiBusyT=0;
/* v612: 書き出し中(busy)・字幕の生成中(t_go が処理中)も待つ */const idleWait=()=>new Promise(r=>{const f=()=>_M.playing||_M.busy||window.__wfLoading||(document.getElementById('t_go')||{dataset:{}}).dataset.busy?setTimeout(f,700):performance.now()-uiBusyT<600&&!_M.$('s2').hidden?setTimeout(f,250):r();f()});
/* v428: サムネ作りの順番待ち。pri(カット画面の動画一覧)は先に作る */
const thJobs=[];let thRun=false;
function thPump(){if(thRun)return;const j=thJobs.find(x=>x.pri)||thJobs[0];if(!j)return;thJobs.splice(thJobs.indexOf(j),1);thRun=true;j.go().finally(()=>{thRun=false;thPump()})}
function thumb(clip,t,pri){
  const key=clip.id+'@'+t.toFixed(1);
  /* v402: 作ったサムネは覚えておく(開き直した時に動画を何本も開かないように) */
  if(!thumbCache.has(key)){const ik='th|'+clip.key+'@'+t.toFixed(1);const p=new Promise(res=>{thJobs.push({k:key,pri,go:async()=>{try{let v=null;try{v=await _M.idbGet('state',ik)}catch(e){}if(!v){if(!pri)await idleWait();v=await makeThumb(clip,t);if(v)_M.idbPut('state',ik,v).catch(()=>{})}res(v)}catch(e){res(null)}}});thPump()});thumbCache.set(key,p)}
  else if(pri){const j=thJobs.find(x=>x.k===key);if(j)j.pri=true}
  return thumbCache.get(key);
}
/* 元の場所で動く文(本体が _thumb.$run() で呼ぶ) */
function $run(){
{const bz=()=>{uiBusyT=performance.now()};['pointermove','touchmove','scroll','wheel'].forEach(t=>addEventListener(t,bz,{passive:true,capture:true}))}
}
return{idleWait,thumb,$run}};
