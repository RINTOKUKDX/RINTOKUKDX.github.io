/* v1108: 部品分け 本体から切り出し — 編集スコア(tools/extract-part.js で作った)。
   window.BKScore(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKScore=function(_M){
/* v863: 編集スコア。書き出し画面の「書き出す」の上に出す。
   時間(1秒ごと): 手を動かした(最後の操作から10秒未満・再生中も含む)/10秒以上止まっていた(止まった最初の10秒も含める)/アプリの処理待ち(読み込み表示・波形・字幕生成・書き出し中)。ページごとにも数える。画面が消えている間は数えない。
   変更の数: ワンカット(区間が増えた数)・縮める(区間の長さが減った/区間が消えた回数。動かし続けている間は1回)は操作を見て数える。字幕・飾り(外の線・アニメーション・エフェクト)は今ある字幕から数える。
   保存: localStorage 'bkScore'={プロジェクトid:{p:{ページ:{a,i}},w,cut,shr}}、'bkScoreH'=[{pid,at,pts,dens,koi}](本番の書き出しを押した時に記録。最後の50件) */

/* 元の場所で動く文(本体が _score.$run() で呼ぶ) */
function $run(){
(()=>{const LS='bkScore',LH='bkScoreH',IDLE=10;
  const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')||d}catch(e){return d}},sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const pid=()=>_M.curProj&&_M.curProj.id||'_';let A=ld(LS,{});
  const S=()=>{const k=pid();return A[k]=A[k]||{p:{},w:0,cut:0,shr:0}};
  let lastIn=performance.now(),pend=[],dirty=0;
  ['pointerdown','pointermove','keydown','input','wheel','touchstart'].forEach(t=>addEventListener(t,()=>{lastIn=performance.now();pend=[]},{passive:true,capture:true}));
  const waiting=()=>{try{return !!document.getElementById('ldO')||!!window.__wfLoading||_M.busy||!!(document.getElementById('t_go')||{dataset:{}}).dataset.busy}catch(e){return false}};
  const pg=()=>{try{return _M.curPage()}catch(e){return'カット'}};
  /* 区間の長さ(速さを含む) */const segL=()=>{try{return _M.tlSegs().map(s=>(s.end-s.start)/(s.spd>0?s.spd:1))}catch(e){return null}};
  let prevL=null,prevP=null,shrOn=new Set(),skip=3;
  setInterval(()=>{if(document.hidden||!_M.restored)return;const s=S(),p=pg(),gap=(performance.now()-lastIn)/1000;
    if(waiting()){s.w++;pend=[]}
    else{const P=s.p[p]=s.p[p]||{a:0,i:0};
      if(_M.playing||gap<IDLE){P.a++;pend.push(p)}
      else{P.i++;/* 止まった最初の10秒も止まっていた時間へ */pend.forEach(q=>{const Q=s.p[q];if(Q&&Q.a>0){Q.a--;Q.i++}});pend=[]}}
    /* 変更の数(プロジェクトが変わった直後・読み込み中は数えない) */const L=segL(),k=pid();
    if(!L||k!==prevP||waiting()){prevL=L;prevP=k;shrOn=new Set();skip=3}
    else if(skip>0){skip--;prevL=L}
    else{if(gap<3){if(L.length>prevL.length)s.cut+=L.length-prevL.length;else if(L.length<prevL.length)s.shr+=1;
        else{const now=new Set();L.forEach((v,i)=>{if(v<prevL[i]-0.04){now.add(i);if(!shrOn.has(i))s.shr++}});shrOn=now}}
      prevL=L}
    if(++dirty>=5){dirty=0;sv(LS,A)}},1000);
  addEventListener('pagehide',()=>sv(LS,A));document.addEventListener('visibilitychange',()=>{if(document.hidden)sv(LS,A)});
  /* 字幕と飾り */const subs=()=>{const R={n:0,ol:0,an:0,fx:0};
    const f=g=>{R.n++;if(g.co||g.cw>0)R.ol++;if(g.an)R.an++;if(g.fx)R.fx++};
    try{(typeof TL!=='undefined'&&TL.list||[]).forEach(g=>{if(!g.nar&&!g.gap&&(g.t||'').trim())f(g)})}catch(e){}
    try{_M.items.forEach(o=>{if(o.lane===3&&!o.sample&&(o.text||'').trim())f(o)})}catch(e){}return R};
  const calc=()=>{const s=S(),c=subs();let a=0,i=0;Object.values(s.p).forEach(P=>{a+=P.a;i+=P.i});
    const pts=s.cut+s.shr+c.n+c.ol+c.an+c.fx,vd=(()=>{try{return _M.total()}catch(e){return 0}})(),ed=a+i+s.w;
    return{s,c,a,i,w:s.w,pts,vd,ed,dens:vd>1?pts/(vd/60):0,koi:ed>30?pts/(ed/60):0,per:vd>1?ed/(vd/60):0}};
  const mmss=x=>{x=Math.round(x);const h=Math.floor(x/3600),m=Math.floor(x%3600/60),q=x%60;return h?h+'時間'+m+'分':m?m+'分'+(q?q+'秒':''):q+'秒'};
  const title=r=>{const c=r.c,dec=c.ol+c.an+c.fx;if(r.pts<5)return'🌱 はじめの一歩';const H=ld(LH,[]);if(H.length&&r.koi>Math.max(...H.map(h=>h.koi||0)))return'👑 自己ベスト更新中';
    const m=Math.max(r.s.cut,r.s.shr,c.n,dec);if(r.koi>=20)return'⚡ 爆速編集者';if(r.dens>=30)return'🔥 濃縮マスター';
    return m===r.s.cut?'✂ カット職人':m===c.n?'💬 字幕マシーン':m===dec?'✨ 飾りの達人':'📐 詰めの名人'};
  const cmp=(v,o,u)=>o==null?'':' <small style="opacity:.75">(前回'+(v>=o?'+':'')+(Math.round((v-o)*10)/10)+u+')</small>';
  function draw(){const ex=_M.$('exSec');if(!ex)return;let b=_M.$('scBox');if(!b){b=document.createElement('div');b.id='scBox';b.style.cssText='border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:0 0 10px;font-size:13px;line-height:1.6';_M.$('export').before(b)}
    const r=calc(),H=ld(LH,[]),last=H.slice(-1)[0],best=H.length?Math.max(...H.map(h=>h.koi||0)):null,f1=x=>Math.round(x*10)/10;
    const row=(l,v)=>'<div style="display:flex;justify-content:space-between;gap:8px"><span>'+l+'</span><b>'+v+'</b></div>',hd=t=>'<div style="margin-top:8px;font-weight:700;color:var(--accent)">'+t+'</div>';
    const pages=Object.entries(r.s.p).filter(([,P])=>P.a+P.i>0).map(([k,P])=>row('　'+k,mmss(P.a)+' / 止まる '+mmss(P.i))).join('');
    b.innerHTML='<div style="font-size:15px;font-weight:700;text-align:center">'+title(r)+'</div>'
      +'<div style="text-align:center;font-size:28px;font-weight:800;line-height:1.2">'+r.pts+'<small style="font-size:14px"> 点</small></div>'
      +'<div style="text-align:center;font-size:12px;opacity:.75">動画に加えた変更の数</div>'
      +hd('🎬 変更の数')+row('ワンカット',r.s.cut)+row('縮める',r.s.shr)+row('字幕',r.c.n)+row('　外の線',r.c.ol)+row('　アニメーション',r.c.an)+row('　エフェクト',r.c.fx)
      +hd('📏 動画')+row('完成した動画の長さ',mmss(r.vd))+row('動画の密度',f1(r.dens)+' 点/分'+cmp(r.dens,last&&last.dens,''))
      +hd('⏱ 時間')+row('編集にかかった時間',mmss(r.ed))+row('手を動かしていた',mmss(r.a))+row('10秒以上止まっていた',mmss(r.i))+row('アプリの処理待ち',mmss(r.w))+row('動画1分あたり',mmss(r.per))+pages
      +hd('🔥 濃さスコア')+row('1分あたりの変更',f1(r.koi)+' 点/分'+cmp(r.koi,last&&last.koi,''))+(best!=null?row('過去最高',f1(best)+' 点/分'):'')
      +'<button id="scRst" type="button" style="width:100%;margin-top:8px;min-height:36px;font-size:12px" class="no">この作品のスコアを0に戻す（長押し）</button>';
    {const x=_M.$('scRst');let t=0;x.onpointerdown=()=>{t=setTimeout(()=>{A[pid()]={p:{},w:0,cut:0,shr:0};sv(LS,A);try{_M.buzz()}catch(e){}draw()},800)};x.onpointerup=x.onpointerleave=x.onpointercancel=()=>clearTimeout(t)}}
  window.scoreDraw=draw;window.scoreCalc=calc;
  setInterval(()=>{const ex=_M.$('exSec');if(ex&&ex.classList.contains('open')&&!_M.$('s2').hidden&&!document.hidden)draw()},3000);
  /* 書き出し画面を開いた時 */new MutationObserver(()=>{const ex=_M.$('exSec');if(ex&&ex.classList.contains('open'))draw()}).observe(_M.$('exSec'),{attributes:true,attributeFilter:['class']});
  /* 本番の書き出しを押した時に記録(前回・過去最高の比べる相手) */_M.$('export').addEventListener('click',()=>{if(_M.busy)return;const r=calc();sv(LS,A);const H=ld(LH,[]);H.push({pid:pid(),at:Date.now(),pts:r.pts,dens:r.dens,koi:r.koi});sv(LH,H.slice(-50))},true);
})();
}
return{$run}};
