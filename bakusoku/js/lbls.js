/* v1103: 部品分け 本体から切り出し — レーン名の列(renderLbls)・選ぶモードの暗幕(lselDim)・＋挿入(insAtLane・insBtnClick)(tools/extract-part.js で作った)。
   window.BKLbls(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKLbls=function(_M){
/* 選択中のブロックとレーンの表示 */
function renderLbls(){
  const t=_M.TPL[_M.tpl];if(!t)return;
  /* v475: 5=ナレーション(声)、9=ナレーション字幕 */const names=['動画','CH',t.tag,'字幕','(T)','ナレ','BGM','動画<br>音声','動画2','ナレ<br>字幕','速度<br>表記','FX'];/* v476: 9も「字幕」(ナレの下・紫の括りで区別) */
  _M.$('lbls').innerHTML='<div class="rl"></div>'+_M.ordNow().map(i=>'<div class="ln'+(_M.actLane===i?' act':'')+(_M.ldimOf(i)?' ldim':'')+(i===3?' g3':i===4?' g4':'')+'" style="height:'+_M.laneH(i)+'px">'+names[i]+'</div>').join('')+(!_M.chRow()?'':'<div class="ln" style="height:26px;font-size:11px">'+(_M.lowOpen?'▾':'▸')+'CH</div>');
  [..._M.$('lbls').children].forEach((el,k)=>{if(!k){const show=_M.lset==='sel'||_M.lSelMode;el.textContent=_M.adjLane?'↕':_M.lset==='sel'?'全体':'表示';if(_M.lset==='all'&&!_M.adjLane)el.style.color='var(--fg)';el.style.cssText+=';display:flex;align-items:center;justify-content:center;font-size:13px;color:var(--muted);cursor:pointer';el.onpointerdown=_M.rlDown;el.style.touchAction='none';if(!_M.adjLane&&_M.lsetName(_M.lset).length>3)el.style.fontSize='11px';if(_M.adjLane){el.style.background='var(--accent)';el.style.color='#fff'}else if(show){el.style.background='#ffb300';el.style.color='#111';el.style.fontWeight='700'}return}const i=_M.ordNow()[k-1];if(i===undefined){el.onclick=()=>{_M.lowOpen=!_M.lowOpen;_M.renderLanes()};return}
    if(_M.adjLane)el.style.touchAction='none';
    el.addEventListener('pointerdown',e=>{if(_M.adjLane){_M.lblAdj(e,i);return}if(_M.lSelMode||_M.insPick)return;clearTimeout(_M.lpT);_M.lpT=setTimeout(()=>{/* v620: 「動画」の長押し=新しい動画レーン(動画2)を追加 */if(i===0){_M.lpFlag=true;setTimeout(()=>{_M.lpFlag=false},700);_M.buzz();if(_M.v2On||_M.items.some(o=>o.lane===8)){_M.flashSel('動画2のレーンはもうあります');return}_M.cdlg('新しい動画レーンを追加します',[['はい',()=>{_M.v2On=true;try{localStorage.setItem('v2On','1')}catch(e){}_M.renderLanes();_M.flashSel('動画2のレーンを追加しました（ダブルタップで動画を重ねます）')}],['×']]);return}
      /* v542: 長押し=テンプレート一覧→タップで再生ヘッドの位置に挿入(レーンを小さくする長押しは廃止) */if(!_M.TPL_LIST(i))return;_M.lpFlag=true;setTimeout(()=>{_M.lpFlag=false},700);_M.buzz();_M.tplMenu(i)},500)});
    ['pointerup','pointercancel','pointerleave'].forEach(n=>el.addEventListener(n,()=>clearTimeout(_M.lpT)));
    {const g=_M.GCOL[_M.LGRP[i]];/* v440: グループの色はグループ全体をぐるっと囲む枠(上下は端の見出しだけ) */if(g){const o=_M.ordNow(),pv=o[k-2],nx=o[k],sh=['inset 2px 0 0 '+g,'inset -2px 0 0 '+g];if(pv==null||_M.LGRP[pv]!==_M.LGRP[i])sh.push('inset 0 2px 0 '+g);if(nx==null||_M.LGRP[nx]!==_M.LGRP[i])sh.push('inset 0 -2px 0 '+g);el.style.boxShadow=sh.join(',')}}
    if(_M.lblSel.has(i)&&(_M.lSelMode||_M.lset==='sel')){el.style.background='#ffb300';el.style.color='#111';el.style.fontWeight='700'}
    /* v620: ワンタップ=選ぶ/外す(複数可)。ダブルタップ=今までのワンタップ(このレーンを編集)。選んだレーンだけ表示中は 動画/動画音声/BGM のダブルタップ=インスペクタ */
    /* v627: タップとダブルタップを入れ替え。タップ=今までのダブルタップ(編集・インスペクタ)、ダブルタップ=レーンを選ぶ/外す */
    el.onclick=e=>{if(_M.lpFlag||_M.adjLane)return;if(_M.insPick){_M.insPick=false;lselDim();insAtLane(i);return}if(_M.lSelMode){if(_M.lblSel.has(i))_M.lblSel.delete(i);else _M.lblSel.add(i);_M.lblSelSave();renderLbls();return}
        if((i===0||i===7||i===6)&&_M.lset!=='all'){renderLbls();_M.lblIns(i);return}if(i===7||i===9){renderLbls();return}
        _M.smallL.delete(i);_M.actLane=_M.actLane===i?null:i;if(_M.selItem&&_M.selItem.lane!==_M.actLane){_M.selItem=null;_M.ed.hidden=true;_M.$('s2').style.paddingBottom=''}_M.renderLanes()}});
  /* v659: 動画と動画音声の見出しも1つに見せる */{const O=_M.ordNow(),q=O.indexOf(0);if(q>=0&&O[q+1]===7){const C=_M.$('lbls').children,a=C[q+1],b=C[q+2];if(a&&b){/* v855: 1つの箱にする(上下とも同じ色・押せる範囲・文字は真ん中) */a.style.height=(parseFloat(a.style.height)+parseFloat(b.style.height))+'px';a.style.borderBottom='';a.style.alignItems='center';a.style.justifyContent='center';a.style.textAlign='center';a.style.paddingBottom='';if(b.classList.contains('act')){a.classList.add('act')}if(b.classList.contains('ldim')&&!a.classList.contains('ldim')){a.classList.add('ldim')}b.style.display='none'}}}
  lselDim()
}
/* v769: 選ぶモード中はレーン名の列以外を暗くして触れなくする */
function lselDim(){let o=_M.$('lselDim');const on=_M.lSelMode||_M.insPick;if(!on){if(o)o.remove();return}const lb=_M.$('lbls'),w=lb&&lb.parentElement;if(!w||!w.offsetParent){if(o)o.remove();_M.insPick=false;return}
  const r=lb.getBoundingClientRect(),wr=w.getBoundingClientRect(),T=Math.max(r.top,wr.top),B=Math.min(r.bottom,wr.bottom),VW=innerWidth,VH=innerHeight;
  if(!o){o=document.createElement('div');o.id='lselDim';o.innerHTML='<i></i><i></i><i></i><i></i><i></i><b></b>';document.body.appendChild(o);
    o.addEventListener('click',()=>{if(_M.insPick){_M.insPick=false;lselDim();_M.flashSel('挿入をやめました')}})}
  /* v785: 挿入先を選ぶ時はレーン名と再生ヘッドの線以外を50%暗くする。選ぶモードは60% */
  let q=[[0,0,VW,T],[0,B,VW,VH-B],[0,T,r.left,B-T],[r.right,T,VW-r.right,B-T],[0,0,0,0]];
  if(_M.insPick){const pe=_M.ph&&_M.ph.isConnected?_M.ph.getBoundingClientRect():null;if(pe){const px=pe.left+pe.width/2,a=Math.max(r.right,px-4),b=Math.min(VW,px+4);q[3]=[r.right,T,Math.max(0,a-r.right),B-T];q[4]=[b,T,Math.max(0,VW-b),B-T]}}
  const al=_M.insPick?.5:.6;[...o.children].forEach((d,k)=>{if(k>4)return;d.style.cssText='left:'+q[k][0]+'px;top:'+q[k][1]+'px;width:'+Math.max(0,q[k][2])+'px;height:'+Math.max(0,q[k][3])+'px;background:rgba(0,0,0,'+al+')'});
  const t=o.lastChild;t.textContent=_M.insPick?'どこに挿入しますか？ レーン名をタップ':'';t.style.cssText='left:'+(r.right+10)+'px;top:'+(T+8)+'px'}

/* v785: 「＋挿入」=アクティブなレーンの再生ヘッドの位置に入れる(BGM・FX・動画2・字幕・太字・CH・見出し)。レーンが無ければどこに入れるか聞く */
function insAtLane(i){if(i===7)i=0;
  if(i===6){_M.bgmAddDlg(_M.gt);return}if(i===11){_M.fxAddMenu(_M.gt);return}if(i===8){if(_M.roAll()){_M.flashSel('先に上のコーナーを選んでください');return}_M.ovPick(_M.gt,null);return}
  if(_M.TPL_LIST(i)&&_M.TPL_LIST(i).length){_M.tplMenu(i);return}
  _M.flashSel(i===5||i===9?'ナレーションはナレーションページで作ります':i===10?'速度表記は動画の設定で入れます':'このレーンには入れられません')}
function insBtnClick(){if(_M.roAll()){_M.flashSel('先に上のコーナーを選んでください');return}_M.pausePreview();
  if(_M.actLane!=null){insAtLane(_M.actLane);return}
  if(_M.lSelMode)return;_M.insPick=true;lselDim();_M.flashSel('どこに挿入しますか？ レーン名をタップ')}
/* 元の場所で動く文(本体が _lbls.$run() で呼ぶ) */
function $run(){
setInterval(()=>{if(_M.lSelMode||_M.insPick)lselDim()},300);
addEventListener('resize',()=>{if(_M.lSelMode||_M.insPick)lselDim()});
}
return{insBtnClick,lselDim,renderLbls,$run}};
