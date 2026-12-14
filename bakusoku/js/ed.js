/* v1102: 部品分け 本体から切り出し — 入力シート(字幕の文字を入れる所・入力済み欄・スタイル選び・OK/削除)(tools/extract-part.js で作った)。
   window.BKEd(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKEd=function(_M){

const edList=document.createElement('div');
const rateBox=()=>{let r=_M.$('rateBox');if(!r){r=document.createElement('div');r.id='rateBox';r.style.cssText='display:none;align-items:center;gap:4px;flex:1;min-width:0;justify-content:flex-end';_M.$('edT').after(r)}return r};
function drawEdList(){
  _M.cleanEmptySubs();
  edList.innerHTML='';const rb=rateBox();rb.innerHTML='';
  const isSub=!_M.ed.hidden&&(_M.subNew||(_M.selItem&&(_M.selItem.lane===3||_M.selItem.fromSub)));
  {const bb=_M.$('subBold');if(bb){const a=subActive();bb.textContent=a&&a.bold?'字幕に戻す':'太字にする';bb.disabled=!a}}document.body.classList.toggle('subedit',isSub);
  {const sb=_M.$('subBtns');if(sb)sb.style.display=isSub?'flex':'none';_M.$('edOk').style.display=isSub?'none':''}
  if(!isSub){edList.style.display='none';rb.style.display='none';_M.tx.rows=2;return}
  edList.style.display='block';rb.style.display='flex';_M.tx.rows=1;
  const lab=document.createElement('span');lab.textContent='秒/字';lab.style.cssText='font-size:11px;color:var(--muted)';
  const m=document.createElement('button'),val=document.createElement('b'),p=document.createElement('button');
  m.textContent='−';p.textContent='＋';val.textContent=_M.subRate.toFixed(2);val.style.cssText='min-width:38px;text-align:center;font-size:14px';
  [m,p].forEach(b=>b.style.cssText='min-width:40px;min-height:36px;padding:0');
  m.onclick=()=>{_M.subRate=Math.max(0.05,Math.round((_M.subRate-0.01)*100)/100);drawEdList()};
  p.onclick=()=>{_M.subRate=Math.min(1,Math.round((_M.subRate+0.01)*100)/100);drawEdList()};
  [m,p].forEach(b=>b.addEventListener('mousedown',e=>e.preventDefault()));
  rb.append(lab,m,val,p);
  const box=document.createElement('div');box.style.cssText='display:flex;flex-direction:column;gap:4px';
  const gid=_M.subNew?_M.curGrp:(_M.selItem&&_M.selItem.grp)||0;
  _M.items.filter(o=>(o.lane===3||o.fromSub)&&(!_M.boldView||o.bold)&&(gid?o.grp===gid:o===_M.selItem)).sort((a,b)=>a.start-b.start).forEach(o=>{
    const r=document.createElement('div');r.textContent=o.text||'　';
    r.style.cssText='flex:none;padding:4px 10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'+(o.bold?';background:#e0a80d;color:#111;border-color:#b38300;font-weight:700':'')+((o===_M.selItem||(_M.subNew&&o===_M.subAct))?';border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)':'');
    bindEntry(r,o);box.appendChild(r);
  });
  edList.appendChild(box);
  fitEdScr();
  {const sw=_M.$('edScr');if(sw){if(_M.subNew)requestAnimationFrame(()=>{sw.scrollTop=sw.scrollHeight});
    else{const cr=box.querySelector('[style*="box-shadow"]');if(cr)sw.scrollTop=Math.max(0,cr.offsetTop-sw.offsetTop-(sw.clientHeight-cr.offsetHeight)/2)}}}
  placeEd();
}
function fitEdScr(){const sw=_M.$('edScr');if(!sw)return;
  sw.style.maxHeight='';return;
  const vh=(window.visualViewport&&visualViewport.height)||innerHeight,top=sw.getBoundingClientRect().top-((window.visualViewport&&visualViewport.offsetTop)||0);
  sw.style.maxHeight=Math.max(120,Math.floor(vh-top-10))+'px'}

/* 入力済み欄: タップ=アクティブにするだけ / ダブルタップ=編集 / 長タップ=削除 */
function bindEntry(r,o){
  r.style.touchAction='pan-y';r.style.webkitUserSelect='none';r.style.userSelect='none';r.oncontextmenu=e=>e.preventDefault();
  r.addEventListener('pointerdown',e=>{const id=e.pointerId,sx=e.clientX,sy=e.clientY;let fired=false,dead=false;
    const tm=setTimeout(()=>{fired=true;_M.buzz();r.style.opacity='.6'},450);
    const fin=()=>{clearTimeout(tm);r.style.opacity='';removeEventListener('pointermove',mv,true);removeEventListener('pointerup',up,true);removeEventListener('pointercancel',cc,true)};
    const mv=ev=>{if(ev.pointerId===id&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>8){dead=true;fin()}};
    const cc=ev=>{if(ev.pointerId===id){dead=true;fin()}};
    const up=ev=>{if(ev.pointerId!==id)return;fin();if(dead)return;ev.preventDefault();
      if(fired)return;
      if(_M.dbl(o,sx)){openEd(o);return}
      if(_M.boldView){openEd(o);return}
      if(!_M.subNew)openSubNew();_M.subAct=o;drawEdList()};
    addEventListener('pointermove',mv,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',cc,true)});
}
function subActive(){
  if(_M.selItem&&(_M.selItem.lane===3||_M.selItem.fromSub))return _M.selItem;
  if(_M.subNew&&_M.subAct&&_M.items.includes(_M.subAct))return _M.subAct;
  if(!_M.subNew||!_M.curGrp)return null;
  const g=_M.items.filter(o=>(o.lane===3||o.fromSub)&&o.grp===_M.curGrp).sort((a,b)=>a.start-b.start);return g[g.length-1]||null}
function openSubNew(fresh){
  if(fresh){_M.curGrp=_M.nextGrp();_M.subWarn=null;_M.subAct=null}
  _M.boldView=false;
  _M.pausePreview();_M.subNew=true;_M.selItem=null;_M.actLane=3;
  _M.$('edT').textContent=_M.laneName(3);_M.$('edT').hidden=false;_M.$('edStBtn').hidden=true;_M.$('edSt').hidden=true;_M.$('edDel').hidden=true;_M.$('edSp').hidden=true;
  _M.tx.removeAttribute('maxlength');_M.tx.value='';
  _M.ed.hidden=false;drawEdList();placeEd();_M.renderLanes();_M.tx.focus();
}
function confirmNew(){
  let v=_M.tx.value.replace(/\n/g,'').trim();
  if(!v){closeEd();return}
  const ch=[...v];let rest='';if(ch.length>18){rest=ch.slice(18).join('');v=ch.slice(0,18).join('')}
  const all=_M.total(),len=Math.max(1,[...v].length*_M.subRate);
  const same=_M.items.filter(o=>(o.lane===3||o.fromSub)).sort((a,b)=>a.start-b.start);
  const gaps=[];let cur=0;same.forEach(o=>{if(o.start>cur+1e-6)gaps.push([cur,o.start]);cur=Math.max(cur,o.end)});if(all>cur+1e-6)gaps.push([cur,all]);
  let t=-1,e=0;const tp0=_M.tailPad;
  {const gm=same.filter(o=>o.grp&&o.grp===_M.curGrp);
    if(gm.length){const ge=Math.max(...gm.map(o=>o.end)),nx=same.find(o=>o.start>=ge-1e-6),lim=nx?nx.start:all;
      if(lim-ge>=len-1e-6){t=ge;e=ge+len}
      else if(!nx){t=ge;e=ge+len}
      else _M.curGrp=_M.nextGrp()}}
  if(t<0)for(const [a,b] of gaps){const s=Math.max(a,_M.gt);if(b-s>=len-1e-6){t=s;e=s+len;break}}
  if(t<0){t=Math.max(cur,_M.gt>cur?_M.gt:cur);e=t+len}
  let kk=-1;
  if(_M.corners.length&&_M.cR){const k0=_M.cview&&_M.cIdx(_M.cview)>=0?_M.cIdx(_M.cview):_M.cAt(_M.gt);kk=_M.cAt(t);
    if(k0>=0&&kk!==k0){kk=k0;const r0=_M.cR[k0];_M.tailPad=tp0;
      t=same.reduce((m,o)=>o.start<r0.b-1e-6&&o.end>m?Math.max(m,o.end):m,Math.max(_M.gt,r0.a));e=t+len;
      if(_M.curGrp&&same.some(o=>o.grp===_M.curGrp&&_M.cAt(o.start)!==k0))_M.curGrp=_M.nextGrp()}}
  /* v544: 字幕が動画の終わり(コーナーの終わり)をはみ出す時、勝手に空白を足して長くするのはやめた。入る所までで切る。入る所が無ければ入れない */
  {const r=_M.corners.length&&_M.cR&&kk>=0?_M.cR[kk]:null,lim=r?r.b:all;
    if(e>lim+0.01){e=lim;if(e-t<0.3){_M.flashSel('ここには入りません（動画の最後です）');return}}}
  _M.pushHist();
  if(!_M.curGrp)_M.curGrp=_M.nextGrp();
  _M.items.push({id:_M.itemId++,lane:3,start:t,end:e,text:v,sample:false,style:'',tag:'',auto:true,grp:_M.curGrp,cn:kk>=0?_M.corners[kk].id:null});
  _M.actLane=3;_M.tx.value=rest;_M.renderLanes();drawEdList();
  _M.seekGlobal(Math.max(0,Math.min(e,_M.total())-0.01));_M.tx.focus();
}
function okAct(){
  if(_M.subNew){confirmNew();return}
  if(_M.selItem&&_M.selItem.fromSub){const v=_M.tx.value.replace(/\n/g,'').trim();if(!v){closeEd();return}
    _M.selItem.text=v;if(_M.selItem.grp)_M.curGrp=_M.selItem.grp;_M.renderLanes();_M.renderPreview();openSubNew();return}
  if(_M.boldView&&_M.selItem&&_M.selItem.lane===3){const v=_M.tx.value.replace(/\n/g,'').trim();if(v)_M.selItem.text=v;_M.renderLanes();_M.renderPreview();closeEd();return}
  if(_M.selItem&&_M.selItem.lane===3){
    const it=_M.selItem,v=_M.tx.value.replace(/\n/g,'').trim();
    if(!v){closeEd();return}
    if(it.auto){let want=it.start+Math.max(1,[...v].length*_M.subRate);
      /* v544: コーナー(動画)の終わりをはみ出す時も、勝手に空白は足さない。入る所までで切る */
      if(_M.corners.length&&_M.cR){const k=_M.cAt(it.start),r=k>=0?_M.cR[k]:null;if(r&&want>r.b+0.01)want=Math.max(it.start+0.3,r.b)}
      const[,hi]=_M.bounds(it);it.end=Math.min(hi,want)}
    it.text=v;it.full=false;if(it.grp)_M.curGrp=it.grp;_M.renderLanes();_M.renderPreview();openSubNew();return;
  }
  closeEd();
}
function placeEd(){}



function openEd(it){
  if(it.lane===2&&it.hd&&_M.hdOf(it)){_M.hdItemIns(it);return}/* v846 */
  if(it.lane===10){_M.sbItemIns(it);return}
  if(it.lane===11){_M.fxIns(it);return}
  if(it.lane===6){_M.bgmDlg(it);return}
  if(it.lane===5){_M.pausePreview();_M.selItem=it;_M.actLane=5;_M.ed.hidden=true;_M.$('s2').style.paddingBottom='';_M.renderLanes();_M.seekGlobal(_M.gt>=it.start&&_M.gt<it.end?_M.gt:it.start+0.01);return}
  _M.pausePreview();_M.selItem=it;_M.actLane=it.lane;_M.editSnap=_M.cloneItems();_M.editPushed=false;
  
  if(it.sample){it.text='';it.sample=false}
  _M.$('edT').textContent=_M.laneName(it.lane);
  {const sty=it.lane===4||(_M.boldView&&it.bold);_M.$('edStBtn').hidden=!sty;_M.$('edT').hidden=sty}_M.$('edSt').hidden=true;syncStyleUI();
  _M.subNew=false;_M.$('edDel').hidden=false;_M.$('edSp').hidden=false;
  if(it.lane===3)_M.curGrp=it.grp||0;
  _M.tx.removeAttribute('maxlength');
  _M.tx.value=it.text;
  _M.ed.hidden=false;drawEdList();placeEd();_M.renderLanes();
  _M.seekGlobal(_M.gt>=it.start&&_M.gt<it.end?_M.gt:it.start+0.01);
  _M.tx.focus();
}
function closeEd(){_M.subNew=false;_M.subAct=null;_M.boldView=false;_M.$('edSt').hidden=true;edList.style.display='none';_M.$('edDel').hidden=false;_M.$('edSp').hidden=false;_M.ed.hidden=true;_M.$('s2').style.paddingBottom='';_M.tx.blur();if(!_M.$('s2').hidden)_M.renderLanes()}

const dbg=()=>{};



const STN={setsumei_tate:'説明 縦',setsumei_yoko:'説明 横',dai_tate:'大縦',dai_yoko:'大横',pop_tate:'ラノベポップ縦',pop_yoko:'ラノベポップ横'};
const stKey=it=>it&&it.lane===3&&it.bold?'bstyle':'style';
function syncStyleUI(){
  const st=(_M.selItem&&_M.selItem[stKey(_M.selItem)])||'setsumei_yoko';
  _M.$('edStBtn').textContent=(STN[st]||'')+((_M.$('edSt').hidden)?' ▾':' ▴');
  [..._M.$('edSt').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===st));
}


/* 1回タップ=アクティブ(プレビューに反映)、アクティブな項目をもう一度タップ=確定して閉じる */



/* 元の場所で動く文(本体が _ed.$run() で呼ぶ) */
function $run(){
_M.$('sM').parentNode.style.display='none';
edList.style.cssText='display:none;padding:0 0 6px';
_M.tx.before(edList);
if(window.visualViewport)visualViewport.addEventListener('resize',()=>{fitEdScr();const sw=_M.$('edScr');if(sw&&_M.subNew)sw.scrollTop=sw.scrollHeight});
{
  let sx=0,sy=0;
  const sync=()=>{
    const on=!_M.ed.hidden,was=document.body.classList.contains('editing');
    if(on===was)return;
    if(on){sx=_M.$('scr').scrollLeft;sy=window.scrollY;_M.$('pvSec').classList.remove('full');
      document.body.classList.add('editing');window.scrollTo(0,0);/* v897: 入力シートの間は再生画面だけ触れる(外のタップでは閉じない=入力を消さない) */window.gdHole&&gdHole(_M.ed,{holes:()=>[_M.$('pvSec')]})}
    else{document.body.classList.remove('editing');_M.$('scr').scrollLeft=sx;window.scrollTo(0,sy);_M.followPlayhead()}
  };
  new MutationObserver(sync).observe(_M.ed,{attributes:true,attributeFilter:['hidden']});
}
if(_M.vv){_M.vv.addEventListener('resize',placeEd);_M.vv.addEventListener('scroll',placeEd)}
_M.tx.addEventListener('focus',()=>{[80,250,500,900].forEach(t=>setTimeout(()=>{placeEd()},t))});
_M.tx.addEventListener('input',()=>{
  if(_M.subNew){if(_M.tx.value.includes('\n')){const v=_M.tx.value,q=v.indexOf('\n');_M.subEnter(v.replace(/\n/g,''),q)}return}
  const it=_M.selItem;if(!it)return;
  if(it.lane===3&&_M.tx.value.includes('\n')){const v=_M.tx.value,q=v.indexOf('\n');_M.subEnter(v.replace(/\n/g,''),q);return}
  let v=_M.tx.value;
  if(it.lane!==4)v=v.replace(/\n/g,'');
  if(v!==_M.tx.value)_M.tx.value=v;
  _M.markEdit();it.text=v;_M.renderLanes();_M.renderPreview();
  _M.fontFor(v).then(_M.renderPreview);
});
_M.tx.addEventListener('beforeinput',e=>{dbg('bi:'+e.inputType);
  if((e.inputType==='insertLineBreak'||e.inputType==='insertParagraph')&&(_M.subNew||(_M.selItem&&_M.selItem.lane===3))){e.preventDefault();_M.subEnter(_M.tx.value,_M.tx.selectionStart)}});
_M.tx.addEventListener('keyup',e=>{dbg('ku:'+e.key+'/'+e.keyCode)});
_M.tx.addEventListener('keydown',e=>{dbg('kd:'+e.key+'/'+e.keyCode+(e.isComposing?'/c':''));if(e.keyCode===13&&e.key!=='Enter'&&(_M.subNew||(_M.selItem&&_M.selItem.lane===3))){e.preventDefault();_M.subEnter(_M.tx.value,_M.tx.selectionStart);return}
  if(e.key==='Enter'&&!e.isComposing&&(_M.subNew||(_M.selItem&&_M.selItem.lane===3))){e.preventDefault();_M.subEnter(_M.tx.value,_M.tx.selectionStart);return}
  if(e.key==='Enter'&&_M.selItem&&_M.selItem.lane!==4){e.preventDefault();_M.tx.blur()}});
['edStBtn','edSt'].forEach(id=>_M.$(id).addEventListener('mousedown',e=>e.preventDefault()));
_M.$('edStBtn').addEventListener('click',()=>{
  if(!_M.selItem||!(_M.selItem.lane===4||(_M.selItem.lane===3&&_M.selItem.bold)))return;
  const open=_M.$('edSt').hidden;
  if(open)_M.$('edSt').style.top=(_M.tx.offsetTop-6)+'px';
  _M.$('edSt').hidden=!open;syncStyleUI();
  try{_M.tx.focus({preventScroll:true})}catch(e){}
});
_M.$('edSt').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!_M.selItem)return;
  const st=b.dataset.s;
  const k=stKey(_M.selItem);
  if(_M.selItem[k]===st){_M.$('edSt').hidden=true}
  else{_M.markEdit();_M.selItem[k]=st;_M.renderPreview()}
  syncStyleUI();
  try{_M.tx.focus({preventScroll:true})}catch(x){}
});
_M.$('edOk').onclick=okAct;
_M.$('edDel').onclick=()=>{if(!_M.selItem)return;_M.pushHist();_M.items=_M.items.filter(o=>o!==_M.selItem);_M.selItem=null;closeEd();_M.renderLanes();_M.renderPreview()};
}
return{STN,closeEd,confirmNew,drawEdList,edList,okAct,openEd,openSubNew,subActive,$run}};
