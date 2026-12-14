/* v1125: 部品分け 本体から切り出し — 画面の切り替え(見えない画面の動画を閉じる・タイムラインへ/戻る・🗑・拡大縮小・約30行)(tools/extract-part.js で作った)。
   window.BKNav(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKNav=function(_M){
/* 画面の切り替え */
/* v401: 見えていない画面の動画は閉じる(戻ったら同じ位置で開き直す) */
const vOff=v=>{try{v.pause();if(v.getAttribute('src')||v.src){v.removeAttribute('src');v.load()}}catch(e){}};
function cutVidOff(){if(window.cutChainOff)window.cutChainOff();_M.pv._t=_M.pv.currentTime;vOff(_M.pv)}
function cutVidOn(){if(!_M.cur||_M.pv.getAttribute('src'))return;const t=_M.pv._t||0;_M.pv.src=_M.cur.url;_M.pv.addEventListener('loadedmetadata',()=>{try{_M.pv.currentTime=Math.min(t,_M.cur.d)}catch(e){}},{once:true})}
function tlVidOff(){_M.svClip=null;_M.svNext=null;_M.svA._c=_M.svB._c=null;vOff(_M.svA);vOff(_M.svB);_M.ovV._c=_M.ovV._ld=null;vOff(_M.ovV)}

let tlFitNext=false;/* v904: 前回の続きで開いた最初の1回だけ、タイムライン全体が画面に入る大きさにする */


let tplOpen=false;

/* v780: クリップ削除は「消したいクリップをアクティブにして🗑」(長押し削除は廃止) */


/* v800: 一番小さくした時、再生ヘッドが真ん中にあっても、右半分に終わりまで全部入る大きさまで(再生ヘッドは真ん中固定なので、今までは半分しか見えなかった) */
function pinchMin(){const V=_M.viewR();return Math.max(0.3,((_M.szOf(_M.$('scr')).w||360)/2-20)/Math.max(0.5,V.b-V.a))}

/* 元の場所で動く文(本体が _nav.$run() で呼ぶ) */
function $run(){
setTimeout(()=>{new MutationObserver(()=>{if(_M.$('s1').hidden)cutVidOff();else cutVidOn()}).observe(_M.$('s1'),{attributes:true,attributeFilter:['hidden']});new MutationObserver(()=>{if(_M.$('s2').hidden)tlVidOff()}).observe(_M.$('s2'),{attributes:true,attributeFilter:['hidden']})
  /* v425: 字幕・ナレーション画面(#s4)の動画も、画面を離れたら閉じる(戻ったら同じ位置で開き直す) */
  {const s4=_M.$('s4'),tv=['t_pv','t_pv2'].map(i=>document.getElementById(i)).filter(Boolean);
   if(s4)new MutationObserver(()=>{if(s4.hidden)tv.forEach(v=>{if(!v.getAttribute('src'))return;v._ou=v._u||v.src;v._ot=v.currentTime;v._u=null;vOff(v)});
     else tv.forEach(v=>{if(!v._ou||v.getAttribute('src'))return;const u=v._ou,t=v._ot||0;v._ou=null;v._u=u;v.src=u;v.addEventListener('loadedmetadata',()=>{try{v.currentTime=t}catch(e){}},{once:true})})}).observe(s4,{attributes:true,attributeFilter:['hidden']})}
},0);
_M.$('toS2').onclick=()=>{_M.pv.pause();_M.$('s1').hidden=true;_M.$('s2').hidden=false;if(tlFitNext){tlFitNext=false;try{_M.ppsAll=null;const w=_M.$('scr').clientWidth||360;_M.pps=Math.max(pinchMin(),Math.min(120,(w-30)/Math.max(0.5,_M.total())))}catch(e){}}_M.renderTimeline();scrollTo(0,0)};
_M.$('back').onclick=()=>{_M.pausePreview();_M.closeEd();if(_M.multiMode)_M.setMulti(false);_M.$('s2').hidden=true;_M.$('s1').hidden=false;scrollTo(0,0)};
_M.$('tpls').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(_M.tpl&&!tplOpen&&b.dataset.t===_M.tpl){tplOpen=true;_M.renderTimeline();return}
  _M.tpl=b.dataset.t;tplOpen=false;_M.renderTimeline()});
_M.$('delB').onclick=()=>{_M.pausePreview();if(_M.multiMode&&_M.msel.size){_M.askDelete([..._M.msel]);return}
  if(_M.selItem&&_M.items.includes(_M.selItem)){_M.askDelete(_M.selItem);return}
  if(_M.selVid&&_M.segs.includes(_M.selVid)&&_M.selVid.clip&&_M.actLane===0){if(_M.roAll())return;const R=_M.segRun(_M.selVid),L=_M.segs.slice(R[0],R[1]+1);_M.cdlg('動画クリップを削除しますか?',[['削除',()=>_M.segDelClose(L),'warn'],['削除(空白挿入)',()=>_M.segDelGap(L),'warn'],['閉じる']]);return}
  _M.flashSel('消したいクリップをタップしてアクティブにしてから🗑を押してください')};
_M.$('zi').onclick=()=>{_M.pps=Math.min(120,Math.round(_M.pps*1.4));_M.renderLanes()};
_M.$('zo').onclick=()=>{_M.pps=Math.max(Math.min(8,pinchMin()),Math.round(_M.pps/1.4*100)/100);_M.renderLanes()};
}
return{pinchMin,$run,get tlFitNext(){return tlFitNext},set tlFitNext(v){tlFitNext=v},get tplOpen(){return tplOpen},set tplOpen(v){tplOpen=v}}};
