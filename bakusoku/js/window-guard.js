/* v897: 窓ガード。アプリの基本理念「何かを開いたら、操作に関係ない所は暗くして触れなくする・後ろを動かさない・操作が詰まない」の共通の仕組み。
   A: 暗い幕の窓・全画面のページが出ている間は、後ろのページをスクロールさせない(html.gdL)。窓は AW の一覧で見つける(新しい幕の窓は class="cdlg" か "gdW" を付ける)。
   B: 幕の無い窓は gdHole(窓,{holes:()=>[要素…],close,self,noLock}) で「穴あきの幕」を出す。穴=操作に関係する所(再生画面など)だけ触れる。幕をタップ=close(無ければ何もしない)。
      窓が消える・隠れると幕も自動で消える。幕の窓(.cdlg・#t_sheet など)は、穴あきの幕より上に出す。
   ⚙設定「窓の外を暗くして触れなくする」で切れる(localStorage gdOff=1) */
(()=>{
const D=document,H=D.documentElement,Z=2147470000;
const en=()=>{try{return localStorage.getItem('gdOff')!=='1'}catch(e){return true}};
const st=D.createElement('style');st.textContent=
 'html.gdL,html.gdL body{overflow:hidden!important;overscroll-behavior:none!important}'+
 '.gdDim{position:fixed;inset:0;background:rgba(0,0,0,.45);touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}'+
 'html.gdB .cdlg,html.gdB #t_sheet,html.gdB #delDlg,html.gdB #bgmDlg,html.gdB #bgmEd,html.gdB #subAdd{z-index:2147481000!important}'+
 'html.gdB #toast,html.gdB #tlDelT,html.gdB #t_cutT,html.gdB #wfT{z-index:2147481500!important}'+
 '.cdlg,#t_sheet,#delDlg,#bgmDlg,#bgmEd,#subAdd,#aiP,.gdW{overscroll-behavior:contain}#t_sheet>div,#aiP .in,.tpg .bd{overscroll-behavior:contain}';
D.head.appendChild(st);
const AW='.cdlg,#t_sheet:not([hidden]),#aiP:not([hidden]),#ldO,#xLock,#subAdd,#delDlg,#bgmDlg,#bgmEd,.gdW,#homeSc,.tpg,#exSec.open,#swOv,#swPv,#pvOv:not([hidden])';
const vis=e=>{if(!e||!e.isConnected||!e.getClientRects().length)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&+s.opacity>0.05};
const G=[];
function clip(g){const W=innerWidth,V=innerHeight,R=[];
  (g.o.holes?g.o.holes():[]).concat(g.o.self?[g.p]:[]).forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();let a=[Math.max(0,r.left),Math.max(0,r.top),Math.min(W,r.right),Math.min(V,r.bottom)];if(a[2]-a[0]<2||a[3]-a[1]<2)return;
    /* 重なる穴は1つにまとめる(重なった所が暗くならないように) */for(let i=R.length-1;i>=0;i--){const b=R[i];if(a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]){a=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];R.splice(i,1)}}R.push(a)});
  let d='M0 0H'+W+'V'+V+'H0Z';R.forEach(a=>{d+='M'+a[0].toFixed(1)+' '+a[1].toFixed(1)+'H'+a[2].toFixed(1)+'V'+a[3].toFixed(1)+'H'+a[0].toFixed(1)+'Z'});
  const s="path(evenodd,'"+d+"')";if(g.cs!==s){g.cs=s;g.ov.style.clipPath=s}}
function rel(g){const i=G.indexOf(g);if(i<0)return;G.splice(i,1);g.mo.disconnect();g.ov.remove();if(g.lift)g.p.style.zIndex=g.z0;chk()}
function chk(){
  const on=en();G.slice().forEach(g=>{if(!on||!vis(g.p))rel(g)});
  let a=false;if(on)for(const e of D.querySelectorAll(AW)){if(vis(e)){a=true;break}}
  H.classList.toggle('gdL',on&&(a||G.some(g=>!g.o.noLock)));H.classList.toggle('gdB',G.length>0);G.forEach(clip)}
let qd=0;const sched=()=>{if(qd)return;qd=1;Promise.resolve().then(()=>{qd=0;chk()})};
window.gdHole=(p,o)=>{if(!p||!en())return()=>{};o=o||{};let g=G.find(x=>x.p===p);if(g){g.o=o;sched();return g.rel}
  const ov=D.createElement('div');ov.className='gdDim';g={p,o,ov,t0:Date.now(),z0:p.style.zIndex,lift:false};g.rel=()=>rel(g);
  const pz=parseInt(getComputedStyle(p).zIndex)||0;
  if(p.parentNode===D.body&&!o.self){ov.style.zIndex=String(Math.max(Z,pz));if(pz<Z){p.style.zIndex=String(Z+1);g.lift=true}D.body.insertBefore(ov,p)}
  else{ov.style.zIndex=String(Z);D.body.appendChild(ov)}
  ['pointerdown','touchstart','mousedown','contextmenu','dblclick'].forEach(t=>ov.addEventListener(t,e=>{if(e.cancelable)e.preventDefault();e.stopPropagation()},{passive:false}));
  ov.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(Date.now()-g.t0<450)return;if(g.o.close){try{g.o.close()}catch(x){}}sched()});
  g.mo=new MutationObserver(sched);g.mo.observe(p,{attributes:true,attributeFilter:['hidden','class','style']});
  G.push(g);clip(g);chk();return g.rel};
/* 再生画面(今のページの): 穴に使う */
window.gdVid=()=>[...D.querySelectorAll('#s1:not([hidden]) .stage,#s2:not([hidden]) #pvSec,#s4:not([hidden]) #t_pl')];
window.gdGet=en;window.gdSet=v=>{try{localStorage.setItem('gdOff',v?'0':'1')}catch(e){}chk()};
addEventListener('DOMContentLoaded',()=>{new MutationObserver(sched).observe(D.body,{childList:true});chk()});
addEventListener('resize',sched);addEventListener('scroll',()=>{if(G.length)sched()},{capture:true,passive:true});
setInterval(chk,300);
})();
