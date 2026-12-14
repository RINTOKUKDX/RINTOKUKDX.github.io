/* v1131: 部品分け 本体から切り出し — タイムラインの上のボタン(選択・空白のドロップダウン・＋挿入・書き出し・約20行)(tools/extract-part.js で作った)。
   window.BKTlHead(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKTlHead=function(_M){

/* 元の場所で動く文(本体が _tlHead.$run() で呼ぶ) */
function $run(){
{
  {const z=document.querySelector('#s2 .tlhead .z');
    /* v434: ◁◁ ◁ ▷ ▷▷ は廃止(きんきんさん)。代わりに「選択」(範囲選択モード) */
    {const b=document.createElement('button');b.id='selB';b.textContent='選択';b.setAttribute('aria-pressed','false');b.style.cssText='min-height:36px;min-width:52px;padding:0 6px';b.onclick=()=>_M.setSelMode(!_M.selMode);z.insertBefore(b,_M.$('sp2'));
      /* v448: 全選択=今見ているタイムライン(コーナーを選んでいればその範囲)を全部選ぶ */const a2=document.createElement('button');a2.id='selAll';a2.textContent='全選択';a2.style.cssText=b.style.cssText+';min-width:60px';a2.onclick=()=>{const V=_M.viewR();_M.selA=V.a;_M.selB=V.b;_M.selDraw();_M.flashSel('全選択 '+_M.fmt(_M.selA)+' 〜 '+_M.fmt(_M.selB))};z.insertBefore(a2,_M.$('sp2'))}
    {const gb=document.createElement('button');gb.id='gapB';gb.textContent='空白';gb.style.cssText='min-height:36px;min-width:44px;padding:0 6px';gb.onclick=()=>{const n0=_M.segs.length;_M.insertGap(1);/* v448: 入った事が分かるように */if(_M.segs.length>n0)_M.flashSel('再生ヘッドの位置に空白を1秒入れました（端からスワイプで戻せます）')};z.insertBefore(gb,_M.$('sp2'));const tb=document.createElement('button');tb.id='txtGapB';tb.textContent='文字挿入';tb.style.cssText='min-height:36px;min-width:64px;padding:0 6px';tb.onclick=()=>_M.insertTextGap(1);z.insertBefore(tb,_M.$('sp2'));
    /* v526: ボタンを減らす。「選択▾」「空白▾」のドロップダウン(元のボタンは隠して、そのまま押す) */
    const mk=(label,items)=>{const w=document.createElement('div');w.className='dd';const bt=document.createElement('button');bt.textContent=label+' ▾';bt.style.cssText='min-height:36px;min-width:52px;padding:0 6px';const m=document.createElement('div');m.className='ddm';
      items.forEach(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=e=>{e.stopPropagation();m.classList.remove('on');f()};m.appendChild(b)});
      bt.onclick=e=>{e.stopPropagation();const o=m.classList.contains('on');document.querySelectorAll('.ddm.on').forEach(x=>x.classList.remove('on'));if(!o){m.classList.add('on');/* v897: 外をタップ=閉じるだけ(後ろのブロックは押さない) */window.gdHole&&gdHole(m,{self:true,holes:()=>[bt],close:()=>m.classList.remove('on')})}};w.append(bt,m);return w};
    z.insertBefore(mk('☑',[['複数選択',()=>_M.$('msel').click()],['範囲選択',()=>_M.$('selB').click()],['全選択',()=>_M.$('selAll').click()],['クリップ',()=>_M.selClip()],['選択解除',()=>_M.selClear()]]),_M.$('sp2'));
    z.insertBefore(mk('⬚',[['空白を挿入',()=>_M.$('gapB').click()],['文字入り空白',()=>_M.$('txtGapB').click()]]),_M.$('sp2'));
    {const ib=document.createElement('button');ib.id='insB';ib.textContent='⊕';ib.setAttribute('aria-label','アクティブなレーンの再生ヘッドの位置に挿入');ib.style.cssText='min-height:36px;min-width:52px;padding:0 6px';ib.onclick=e=>{e.stopPropagation();_M.insBtnClick()};z.insertBefore(ib,_M.$('sp2'))}
    document.addEventListener('click',()=>document.querySelectorAll('.ddm.on').forEach(x=>x.classList.remove('on')))}
    /* v525: ↺↻は✂の列の一番右に出す(以前の隠すやり方は廃止) */}
  const ex=_M.$('exSec');
  
  const t2=document.querySelector('#s2>.topbar');
  const eb=document.createElement('button');eb.textContent='書き出し';eb.className='primary';eb.style.minHeight='40px';eb.onclick=()=>{_M.exPrep();ex.classList.add('open')};_M.$('chapCp').onclick=_M.chapCopy;
  t2.insertBefore(eb,t2.lastElementChild);t2.style.gridTemplateColumns='auto 1fr auto auto';
}
}
return{$run}};
