/* v1118: 部品分け 本体から切り出し — 無音削除(silFind・silApply・silOpen)(tools/extract-part.js で作った)。
   window.BKSil(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKSil=function(_M){
/* v450: 無音削除。波形(1秒に50個、0〜255)で、バーより小さい音が続く所を「残す範囲」から外す。前後に余白を残す */

const SIL={pr:Number(localStorage.getItem('silPr')||2),lv:Number(localStorage.getItem('silLv')||30),mn:Number(localStorage.getItem('silMn')||0.5),pad:Number(localStorage.getItem('silPad')||0.15)};
function silFind(p,d){const out=[],th=SIL.lv*2.55,n=Math.min(p.length,Math.ceil(d*50));let i=0;
  while(i<n){if(p[i]>=th){i++;continue}let j=i;while(j<n&&p[j]<th)j++;
    const a=i/50,b=Math.min(d,j/50),a2=i===0?0:a+SIL.pad,b2=j>=n?d:b-SIL.pad;if(b-a>=SIL.mn&&b2-a2>0.05)out.push([a2,b2]);i=j}
  return out}
function silApply(c,iv){const m=[];_M.segs.filter(q=>q.clip===c).sort((x,y)=>x.start-y.start).forEach(q=>{let a=q.start;
    iv.forEach(([x,y])=>{if(y<=a||x>=q.end)return;if(x-a>0.1)m.push({...q,start:a,end:x,fx:_M.fxC(q.fx)});a=Math.max(a,y)});
    if(q.end-a>0.1)m.push({...q,start:a,end:q.end,fx:_M.fxC(q.fx)})});
  const before=_M.segs.filter(q=>q.clip===c).reduce((t,q)=>t+_M.segD(q),0);_M.putClip(c,m);return before-m.reduce((t,q)=>t+_M.segD(q),0)}
function silOpen(){if(!_M.cur)return;let P=_M.$('silP');if(P){window.silApStop&&silApStop();P.remove();silMarks.clear();_M.renderTL();window.cwfDraw&&cwfDraw();return}
  P=document.createElement('div');P.id='silP';
  const row=(lb,mn,mx,st,k,f)=>{const r=document.createElement('div');r.className='r';r.innerHTML='<span>'+lb+'</span><input type="range" min="'+mn+'" max="'+mx+'" step="'+st+'"><span class="v"></span>';
    const i=r.querySelector('input'),v=r.querySelector('.v');i.value=SIL[k];v.textContent=f(SIL[k]);i.setAttribute('aria-label',lb);
    i.oninput=()=>{SIL[k]=+i.value;v.textContent=f(SIL[k]);try{localStorage.setItem('sil'+k[0].toUpperCase()+k.slice(1),i.value)}catch(e){}if(k==='pr')window.silPr=SIL.pr;else calc()};P.appendChild(r)};
  const h=document.createElement('b');h.textContent='無音削除';P.appendChild(h);
  row('無音とする音',1,80,1,'lv',v=>v+'%');row('何秒以上の無音',0.1,3,0.1,'mn',v=>v.toFixed(1)+'秒');row('前後に残す余白',0,0.5,0.05,'pad',v=>v.toFixed(2)+'秒');
  const info=document.createElement('div');info.className='info';P.appendChild(info);
  const bt=document.createElement('div');bt.className='bt';P.appendChild(bt);
  const mk=(t,f,cls)=>{const b=document.createElement('button');b.textContent=t;if(cls)b.className=cls;b.onclick=f;bt.appendChild(b);return b};
  const PK=new Map();let busy=false;
  const calc=async()=>{const c=_M.cur;if(!c)return;let p=PK.get(c);if(!p){info.textContent='音声を読み込み中…';const lid=_M.ldO.show('波形を読み込み中…',{delay:300});try{p=await _M.clipPeaks(c)}finally{_M.ldO.hide(lid)}if(!p){info.textContent='この動画の音声が読めません';return}PK.set(c,p)}
    if(!_M.$('silP')||c!==_M.cur)return;const iv=silFind(p,c.d);
    const keep=_M.segs.filter(q=>q.clip===c);const cut=iv.reduce((t,[a,b])=>t+keep.reduce((u,q)=>u+Math.max(0,Math.min(b,q.end)-Math.max(a,q.start)),0),0);
    window.silLv=SIL.lv;silMarks.clear();silMarks.set(c,iv);_M.renderTL();window.cwfDraw&&cwfDraw();
    info.textContent='波形の薄い所が切る所です。▶▶で切った後の状態を再生できます（'+iv.length+'か所・残す範囲から '+cut.toFixed(1)+'秒 減ります）'};
  mk('今の動画を切る',()=>{if(busy)return;const iv=silMarks.get(_M.cur);if(!iv||!iv.length){_M.flashSel('切る所がありません');return}
    _M.hist.push({segs:_M.segs.map(q=>({clip:q.clip,start:q.start,end:q.end,cn:q.cn,bk:q.bk,bg:q.bg,bo:q.bo,fz:q.fz,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx),nf:q.nf})),cur:_M.cur,clip:_M.cur});if(_M.hist.length>30)_M.hist.shift();
    const g=silApply(_M.cur,iv);_M.sortSegs();_M.resetOut();_M.renderSegs();close();_M.cutMsg('無音を '+g.toFixed(1)+'秒 切りました（端からスワイプで戻せます）')},'primary');
  const close=()=>{window.silApStop&&silApStop();P.remove();silMarks.clear();_M.renderTL();_M.renderChips();_M.renderCut();window.cwfDraw&&cwfDraw()};
  {const x=document.createElement('button');x.textContent='閉じる';x.onclick=close;bt.appendChild(x)}
  /* 波形が見えるように、再生バーのすぐ下に出す */_M.$('tlTrack').closest('.tl').after(P);try{P.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}calc();silOpen.calc=calc}

/* 元の場所で動く文(本体が _sil.$run() で呼ぶ) */
function $run(){
window.silMarks=new Map();
_M.$('silB').onclick=silOpen;
}
return{SIL,silOpen,$run}};
