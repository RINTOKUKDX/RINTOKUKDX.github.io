/* v1111: 部品分け 本体から切り出し — 字幕のエンターと入力欄のボタン(tools/extract-part.js で作った)。
   window.BKSubEnt(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKSubEnt=function(_M){
/* 字幕のエンター: カーソルより後ろは次の欄の先頭へ。18文字を超えた分も次へ送る */
const SUBMAX=18;
function setCaret(n){try{_M.tx.focus();_M.tx.setSelectionRange(n,n)}catch(e){}}
function subRefit(o){if(o.auto){const[,hi]=_M.bounds(o);o.end=Math.min(hi,o.start+Math.max(1,[...o.text].length*_M.subRate))}}
function subEnter(v,p){
  v=(v||'').replace(/\n/g,'');p=Math.max(0,Math.min(p==null?v.length:p,v.length));
  let before=v.slice(0,p);const after=v.slice(p);
  if(_M.subNew){
    if(!before.trim()){_M.tx.value=after.trim()?after:'';if(!after.trim()){_M.closeEd();return}setCaret(0);return}
    _M.tx.value=before;_M.confirmNew();const rest=_M.tx.value;_M.tx.value=rest+after;setCaret(rest.length);return;
  }
  const it=_M.selItem;if(!it||it.lane!==3||_M.boldView){_M.tx.value=v;_M.okAct();return}
  const B=[...before];
  if(!after&&B.length<=SUBMAX){_M.tx.value=before;_M.okAct();return}
  _M.markEdit();
  let carry=after;if(B.length>SUBMAX){carry=B.slice(SUBMAX).join('')+after;before=B.slice(0,SUBMAX).join('')}
  it.text=before;it.full=false;subRefit(it);
  const grp=_M.items.filter(o=>o.lane===3&&(it.grp?o.grp===it.grp:o===it)).sort((a,b)=>a.start-b.start);
  let k=grp.indexOf(it)+1,target=null;
  while(carry&&k<grp.length){const nx=grp[k++];if(!target)target=nx;const T=[...(carry+(nx.sample?'':nx.text||''))];nx.sample=false;
    if(T.length>SUBMAX){nx.text=T.slice(0,SUBMAX).join('');carry=T.slice(SUBMAX).join('')}else{nx.text=T.join('');carry=''}subRefit(nx)}
  if(!target&&k<grp.length)target=grp[k];
  if(carry){const n0=_M.items.length;_M.curGrp=it.grp||_M.curGrp;_M.subNew=true;_M.selItem=null;_M.tx.value=carry;
    let guard=20;while(_M.tx.value.trim()&&guard--)_M.confirmNew();_M.subNew=false;
    if(!target)target=_M.items[n0]||null}
  _M.renderLanes();_M.renderPreview();
  if(target){_M.openEd(target);setCaret(0)}else _M.openSubNew();
}

/* 元の場所で動く文(本体が _subEnt.$run() で呼ぶ) */
function $run(){
{
  const row=document.createElement('div');row.className='subRow';_M.tx.before(row);row.appendChild(_M.tx);
  const cb=document.createElement('button');cb.id='subClose';cb.textContent='閉じる';cb.hidden=true;row.appendChild(cb);
  const bb=document.createElement('button');bb.id='subBold';bb.textContent='太字にする';bb.hidden=true;bb.style.display='none';row.appendChild(bb);
  bb.addEventListener('mousedown',e=>e.preventDefault());
  bb.onclick=()=>{const a=_M.subActive();if(!a)return;_M.pushHist();
    a.bold=!a.bold;if(a.bold&&!a.bstyle)a.bstyle='setsumei_yoko';
    _M.renderLanes();_M.renderPreview();_M.drawEdList();try{_M.tx.blur()}catch(e){}};
  const ok=document.createElement('button');ok.id='subOk';ok.textContent='決定';ok.className='primary';
  ok.addEventListener('mousedown',e=>e.preventDefault());ok.onclick=()=>{_M.okAct();try{if(!_M.ed.hidden)_M.tx.focus()}catch(e){}};
  const sw=document.createElement('div');sw.id='edScr';_M.edList.before(sw);sw.append(_M.edList,row);
  const btns=document.createElement('div');btns.id='subBtns';btns.style.display='none';sw.after(btns);btns.append(cb,bb);cb.hidden=false;bb.hidden=false;
  cb.addEventListener('mousedown',e=>e.preventDefault());
  cb.onclick=()=>{if(_M.subNew&&_M.tx.value.trim()){let guard=20;while(_M.tx.value.trim()&&guard--)_M.confirmNew()}_M.closeEd()};
}
}
return{subEnter,$run}};
