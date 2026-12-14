/* v1120: 部品分け 本体から切り出し — カット画面の動画一覧(長押しポップアップ・renderChips・clipSt・setFname)(tools/extract-part.js で作った)。
   window.BKChips(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKChips=function(_M){
/* 長押しポップアップ(離したら消える) */
let pressT=null,longed=false;
const pop=_M.$('pop');
function showPop(c,el){
  const m=c.meta||{};
  const date=m.date?new Date(m.date).toLocaleString('ja-JP'):'情報なし(更新日時 '+new Date(c.file.lastModified).toLocaleString('ja-JP')+')';
  pop.innerHTML='<b>撮影日時</b>'+date+'<b>撮影場所</b>'+(m.loc||'情報なし');
  pop.hidden=false;
  const r=el.getBoundingClientRect(),ph2=pop.offsetHeight;
  pop.style.left=Math.max(8,Math.min(r.left,innerWidth-pop.offsetWidth-8))+'px';
  pop.style.top=(r.top>ph2+20?r.top-ph2-8:r.bottom+8)+'px';
}
const hidePop=()=>{clearTimeout(pressT);pop.hidden=true};

/* クリップ一覧 */
/* v702: 「挿入した動画を非表示」にチェックが入っている時は、タイムラインに入った動画のサムネを一覧から隠す(今開いている動画は隠さない) */
let hideIns=false;
const chipShown=c=>!c.ov&&!(hideIns&&c!==_M.cur&&clipSt(c).ins);
function renderChips(){
  const box=_M.$('chips');box.innerHTML='';
  const sl=new Set(_M.shortList());
  _M.clips.forEach(c=>{if(!chipShown(c))return;/* v412: 上の動画専用はカット画面に出さない */
    const mine=_M.segs.filter(s=>s.clip===c);
    const b=document.createElement('button');
    b.className='chip'+(sl.has(c)?' short':mine.length?' cut':'')+(c.meta&&c.meta.i360?' i360':'')+(c===_M.cur?' sel':'');
    const im=document.createElement('img');im.alt='';b.appendChild(im);
    _M.thumb(c,mine.length?mine[0].start:Math.min(1,c.d/2),true).then(u=>{if(u)im.src=u});
    b.insertAdjacentHTML('beforeend','<span class="n">'+_M.num(c)+'</span><span class="d">'+_M.fmtS(c.d)+'</span>'+(mine.length>1?'<span class="c">×'+mine.length+'</span>':''));
    b.addEventListener('pointerdown',()=>{longed=false;clearTimeout(pressT);pressT=setTimeout(()=>{longed=true;showPop(c,b)},450)});
    ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,hidePop));
    b.addEventListener('contextmenu',e=>e.preventDefault());
    b.onclick=()=>{if(longed){longed=false;return}_M.select(c)};
    const w=document.createElement('div');w.className='cw';w.appendChild(b);{const S=clipSt(c);if(S.cut||S.ins){const r=document.createElement('div');r.className='stbar'+(S.cut?' ct':'')+(S.ins?' in':'');w.appendChild(r)}}
    box.appendChild(w);
  });
  /* v399: 選んでいる動画が変わったら、一覧の真ん中に来るようにスクロール */
  {const b=box.querySelector('.chip.sel');if(b&&_M.cur!==renderChips._c){renderChips._c=_M.cur;requestAnimationFrame(()=>{const R=box.getBoundingClientRect(),q=b.getBoundingClientRect();
    if(box.scrollWidth>box.clientWidth+2)box.scrollTo({left:box.scrollLeft+q.left-R.left-(R.width-q.width)/2,behavior:'smooth'});
    if(box.scrollHeight>box.clientHeight+2)box.scrollTo({top:box.scrollTop+q.top-R.top-(R.height-q.height)/2,behavior:'smooth'})})}}
  if(window.thrDraw&&!_M.$('thrS').classList.contains('on'))thrDraw(_M.thr);
  const n=sl.size;const d=_M.$('delShort');
  _M.$('delCur2').disabled=!_M.cur;_M.mvUpd();d.disabled=!n;d.classList.toggle('arm',_M.delArm&&n>0);
  d.textContent=_M.delArm&&n>0?'もう一度押すと'+n+'本を削除':'短い動画を削除('+n+'本)';
  setFname();_M.insUpd();
}
/* v697: カット済み=残す範囲が動画全体ではない / 挿入済み=タイムラインに入っている */

function clipSt(c){const mine=_M.segs.filter(q=>q.clip===c),R=mine.length?mine:(_M.draft.get(c)||[]);
  return{cut:R.length>1||(R.length===1&&(R[0].start>0.05||R[0].end<c.d-0.05)),ins:!c.pend&&_M.tlSegs().some(q=>q.clip===c)}}
function setFname(){
  const f=_M.$('fname');f.innerHTML='';
  if(!_M.cur)return;
  f.innerHTML='<b></b><span></span><em class="st"></em>';f.querySelector('b').textContent=_M.num(_M.cur);f.querySelector('span').textContent=_M.cur.name;
  /* v696: カット済み=範囲が動画全体ではない / 挿入済み=タイムラインに入っている */
  {const {cut,ins}=clipSt(_M.cur),st=f.querySelector('.st');
   if(cut)st.insertAdjacentHTML('beforeend','<i class="ct">カット済み</i>');if(ins)st.insertAdjacentHTML('beforeend','<i class="in">挿入済み</i>')}
}
/* 元の場所で動く文(本体が _chips.$run() で呼ぶ) */
function $run(){
try{hideIns=localStorage.getItem('hideIns')==='1'}catch(e){}
{const hi=_M.$('hideIns');if(hi){hi.checked=hideIns;hi.onchange=()=>{hideIns=hi.checked;try{localStorage.setItem('hideIns',hideIns?'1':'0')}catch(e){}renderChips()}}}
}
return{chipShown,renderChips,setFname,$run}};
