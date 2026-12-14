/* v1114: 部品分け 本体から切り出し — 種類の選択・テンプレートの保存(cuttpl)・ZIP(tools/extract-part.js で作った)。
   window.BKType(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKType=function(_M){
/* ===== v95: 種類の選択・下部ボタン・削除/空白・字幕入力 ===== */
/* cdlg(確認の窓)は js/ui.js(v1074) */
function syncTypeRow(){document.querySelectorAll('#typeRow button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ty===_M.tpl)))}
function setType(ty){if(!_M.TPL[ty])return;if(_M.tpl&&_M.tpl!==ty){_M.cdlg('動画の種類は最初に選んだら変えられません。\n作り直すときは「新規」を押してください',[['閉じる']]);return}const ch=_M.tpl!==ty;_M.tpl=ty;try{localStorage.setItem('lastTy',ty)}catch(e){}_M.tplOpen=false;_M.cornerInit();_M.renderSegs();syncTypeRow();if(ch&&!_M.$('s2').hidden)_M.renderTimeline()}
/* v320: テンプレート(種類ごと)。種類は最初に1回だけ選ぶ(変更は「新規」から)。種類ボタン長押し→デフォルト/新規作成で今のタイムラインと動画をアプリ内(別DB cuttpl)に保存 */
const TDB=(()=>{try{return new Promise((res,rej)=>{const r=indexedDB.open('cuttpl',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}catch(e){return Promise.reject(e)}})();
const tTx=(mode,fn)=>TDB.then(db=>new Promise((res,rej)=>{const tx=db.transaction('f',mode);const rq=fn(tx.objectStore('f'));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)}));
const tPut=(k,v)=>tTx('readwrite',o=>o.put(v,k)),tGet=k=>tTx('readonly',o=>o.get(k)),tDel=k=>tTx('readwrite',o=>o.delete(k));
const tKeys=()=>tTx('readonly',o=>o.getAllKeys());
async function tList(ty){try{const ks=(await tKeys()).filter(k=>String(k).startsWith('m|'+ty+'|'));const out=[];for(const k of ks){const m=await tGet(k);if(m)out.push(m)}return out.sort((a,b)=>(a.id==='default'?-1:b.id==='default'?1:a.at-b.at))}catch(e){return[]}}
async function tSave(ty,name,id){
  const st=_M.snapshot();st.screen='s1';st.page='カット';id=id||(Date.now().toString(36));
  const old=(await tKeys()).filter(k=>String(k).startsWith('b|'+id+'|'));for(const k of old)await tDel(k);
  for(const c of _M.clips){if(c.file)await tPut('b|'+id+'|'+c.key,c.file)}
  /* v321: ナレーション・BGMなどの音声も一緒に保存 */
  for(const k of new Set((st.items||[]).filter(o=>o.akey).map(o=>o.akey))){try{const r=await _M.idbGet('files',k);if(r&&r.blob)await tPut('b|'+id+'|'+k,r.blob)}catch(e){}}
  const m={id,ty,name,st,at:Date.now()};await tPut('m|'+ty+'|'+id,m);
  tKeep();tRemoteAdd(m);return m;
}
/* v325: 登録した名前の一覧だけサーバー(db)にも覚えておき、アプリ内のデータが消えた時に気づけるようにする */
const TL_DOC='cuttpl/list';let tRemote=null;

async function tRemoteSet(fn){if(!_M._ptEdit.tdb)return;try{const L=fn((tRemote||[]).slice());tRemote=L;await _M._ptEdit.tdb.doc(TL_DOC).set({list:L,updatedAt:new Date().toISOString()})}catch(e){}}
const tRemoteAdd=m=>tRemoteSet(L=>L.filter(x=>!(x.ty===m.ty&&x.id===m.id)).concat([{id:m.id,ty:m.ty,name:m.name,at:m.at}]));
const tRemoteDel=(ty,id)=>tRemoteSet(L=>L.filter(x=>!(x.ty===ty&&x.id===id)));
/* v324: 登録・上書きの後にスマホ(ダウンロード)へ保存するか聞く */
function tAsk(m,msg){_M.cdlg(msg+'\n\nテンプレートに使ったファイルをスマホに保存しますか?\n(ダウンロードに保存されます)',[['保存する',async()=>{_M.flashSel('ファイルを作っています…');try{await tExport(m)}catch(e){_M.cdlg('保存できませんでした: '+(e&&e.message||e),[['閉じる']])}}],['保存しない']])}
/* v321: ブラウザに「消さないで」と頼む */
async function tKeep(){try{if(navigator.storage&&navigator.storage.persist&&!(await navigator.storage.persisted()))await navigator.storage.persist()}catch(e){}}

/* v321: テンプレートを1つのファイルにまとめて保存 / 読み込み。形式: "BKTPL1\n"+JSONの長さ(10桁)+JSON+データ */
/* v328: テンプレートを ZIP(無圧縮)で保存。中身: template.json と d/0, d/1 …(動画・音声)。4GB超は ZIP64 */
const ZCRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
async function zCrc(b,prog){let c=0xFFFFFFFF;const CH=8<<20;for(let p=0;p<b.size;p+=CH){const u=new Uint8Array(await b.slice(p,p+CH).arrayBuffer());for(let i=0;i<u.length;i++)c=ZCRC[(c^u[i])&255]^(c>>>8);if(prog)prog(Math.min(b.size,p+CH))}return(c^0xFFFFFFFF)>>>0}
async function zMake(ents,prog){
  const tot=ents.reduce((a,e)=>a+e.data.size,0);const z64=tot+ents.length*200>=0xFFFFFFF0;const enc=new TextEncoder();
  const parts=[],cen=[];let off=0,done=0;
  for(const e of ents){const nm=enc.encode(e.name),sz=e.data.size;
    const crc=await zCrc(e.data,d=>prog&&prog(done+d,tot));done+=sz;
    const lh=new DataView(new ArrayBuffer(30+nm.length+(z64?20:0)));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,45,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,0,true);lh.setUint16(12,0x21,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,z64?0xFFFFFFFF:sz,true);lh.setUint32(22,z64?0xFFFFFFFF:sz,true);lh.setUint16(26,nm.length,true);lh.setUint16(28,z64?20:0,true);
    new Uint8Array(lh.buffer).set(nm,30);
    if(z64){const x=30+nm.length;lh.setUint16(x,1,true);lh.setUint16(x+2,16,true);lh.setBigUint64(x+4,BigInt(sz),true);lh.setBigUint64(x+12,BigInt(sz),true)}
    parts.push(lh.buffer,e.data);
    const ch=new DataView(new ArrayBuffer(46+nm.length+(z64?28:0)));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,45,true);ch.setUint16(6,45,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,0,true);ch.setUint16(14,0x21,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,z64?0xFFFFFFFF:sz,true);ch.setUint32(24,z64?0xFFFFFFFF:sz,true);ch.setUint16(28,nm.length,true);ch.setUint16(30,z64?28:0,true);
    ch.setUint32(42,z64?0xFFFFFFFF:off,true);new Uint8Array(ch.buffer).set(nm,46);
    if(z64){const x=46+nm.length;ch.setUint16(x,1,true);ch.setUint16(x+2,24,true);ch.setBigUint64(x+4,BigInt(sz),true);ch.setBigUint64(x+12,BigInt(sz),true);ch.setBigUint64(x+20,BigInt(off),true)}
    cen.push(ch.buffer);off+=lh.byteLength+sz}
  const cdSize=cen.reduce((a,b)=>a+b.byteLength,0),n=ents.length;const tail=[];
  if(z64){const r=new DataView(new ArrayBuffer(56+20));r.setUint32(0,0x06064b50,true);r.setBigUint64(4,44n,true);r.setUint16(12,45,true);r.setUint16(14,45,true);
    r.setBigUint64(24,BigInt(n),true);r.setBigUint64(32,BigInt(n),true);r.setBigUint64(40,BigInt(cdSize),true);r.setBigUint64(48,BigInt(off),true);
    r.setUint32(56,0x07064b50,true);r.setBigUint64(64,BigInt(off+cdSize),true);r.setUint32(72,1,true);tail.push(r.buffer)}
  const ed=new DataView(new ArrayBuffer(22));ed.setUint32(0,0x06054b50,true);ed.setUint16(8,z64?0xFFFF:n,true);ed.setUint16(10,z64?0xFFFF:n,true);ed.setUint32(12,z64?0xFFFFFFFF:cdSize,true);ed.setUint32(16,z64?0xFFFFFFFF:off,true);tail.push(ed.buffer);
  return new Blob([...parts,...cen,...tail],{type:'application/zip'})}
async function zRead(f){
  const out={};let p=0;const dec=new TextDecoder();
  while(p+30<=f.size){const h=new DataView(await f.slice(p,p+30).arrayBuffer());if(h.getUint32(0,true)!==0x04034b50)break;
    const nl=h.getUint16(26,true),el=h.getUint16(28,true);let sz=h.getUint32(18,true);
    const ne=new Uint8Array(await f.slice(p+30,p+30+nl+el).arrayBuffer());const name=dec.decode(ne.subarray(0,nl));
    if(sz===0xFFFFFFFF){const x=new DataView(ne.buffer,nl,el);for(let i=0;i+4<=el;){const id=x.getUint16(i,true),l=x.getUint16(i+2,true);if(id===1){sz=Number(x.getBigUint64(i+4+8,true));break}i+=4+l}}
    const s=p+30+nl+el;out[name]=f.slice(s,s+sz);p=s+sz}
  return out}
async function tExport(m){
  const ks=(await tKeys()).filter(k=>String(k).startsWith('b|'+m.id+'|'));const ents=[],bl=[];
  for(const k of ks){const b=await tGet(k);if(!b)continue;bl.push({k:String(k).slice(('b|'+m.id+'|').length),t:b.type||'',n:b.size});ents.push({name:'d/'+(ents.length),data:b})}
  ents.unshift({name:'template.json',data:new Blob([JSON.stringify({bktpl:2,m,bl})])});
  const out=await zMake(ents,(d,t)=>_M.flashSel('ファイルを作っています… '+Math.round(d/Math.max(1,t)*100)+'%'));
  const tn=(_M.TPL[m.ty]&&_M.TPL[m.ty].n)||m.ty;const name='爆速テンプレ('+(m.id==='default'?tn+'のデフォルト':m.name).replace(/[\\/:*?"<>|]+/g,'_').trim()+').zip';
  if(!_M._export.dl){_M.cdlg('この画面ではファイルを保存できません。\nChromeでアプリを開いてください',[['閉じる']]);return}
  try{await _M._export.dl.save({filename:name,data:out});_M.flashSel('ダウンロードに保存しました: '+name)}
  catch(e){const c=e&&e.code;if(c==='declined'){_M.flashSel('やめました');return}
    _M.cdlg(c==='too_large'?'ファイルが大きすぎて保存できませんでした。\n(Claudeアプリでは200MBまで。Chromeで開くと保存できます)':'保存できませんでした: '+(c||'')+' '+(e&&e.message||''),[['閉じる']])}
}
function tImport(after){
  const i=document.createElement('input');i.type='file';i.style.display='none';document.body.appendChild(i);
  i.onchange=async()=>{const f=i.files[0];i.remove();if(!f)return;
    try{const h=await f.slice(0,17).text();let m,bl,get;
      if(h.startsWith('BKTPL1\n')){const n=parseInt(h.slice(7,17),10);({m,bl}=JSON.parse(await f.slice(17,17+n).text()));let p=17+n;const at=bl.map(b=>{const q=p;p+=b.n;return q});get=(b,j)=>f.slice(at[j],at[j]+b.n)}
      else if(h.startsWith('PK')){const zf=await zRead(f);if(!zf['template.json'])throw new Error('テンプレートのファイルではありません');({m,bl}=JSON.parse(await zf['template.json'].text()));get=(b,j)=>zf['d/'+j]}
      else throw new Error('テンプレートのファイルではありません');
      const old=(await tKeys()).filter(k=>String(k).startsWith('b|'+m.id+'|'));for(const k of old)await tDel(k);
      for(let j=0;j<bl.length;j++){const b=bl[j],d=get(b,j);if(d)await tPut('b|'+m.id+'|'+b.k,new Blob([d],{type:b.t}))}
      await tPut('m|'+m.ty+'|'+m.id,m);tKeep();tRemoteAdd(m);
      const tn=(_M.TPL[m.ty]&&_M.TPL[m.ty].n)||m.ty;_M.flashSel('「'+tn+'」の「'+m.name+'」を読み込みました');if(after)after(m)}
    catch(e){_M.cdlg('読み込めませんでした: '+(e&&e.message||e),[['閉じる']])}};
  i.click();
}
async function tLoad(m){
  const st=m.st;
  {const miss=[];for(const c of st.clips){if(!(await tGet('b|'+m.id+'|'+c.key)))miss.push(c.key)}
   if(st.clips.length&&miss.length)throw Object.assign(new Error('lost'),{lost:true})}
  _M.pausePreview();_M.pv.pause();
  _M.clips.forEach(c=>URL.revokeObjectURL(c.url));_M.clips.length=0;_M.delStack.length=0;const by={};
  for(const c of st.clips){const blob=await tGet('b|'+m.id+'|'+c.key);if(!blob)continue;
    const o={id:_M.nextId++,key:c.key,name:c.name,file:blob,url:URL.createObjectURL(blob),d:c.d,w:c.w,h:c.h,meta:c.meta||{},au:c.au,ord:c.ord,ov:c.ov};
    _M.clips.push(o);by[c.key]=o;_M.idbPut('files',c.key,{blob}).catch(()=>{})}
  for(const k of new Set((st.items||[]).filter(o=>o.akey).map(o=>o.akey))){try{const r=await _M.idbGet('files',k);if(!r||!r.blob){const b=await tGet('b|'+m.id+'|'+k);if(b){await _M.idbPut('files',k,{blob:b});delete _M.narBuf[k]}}}catch(e){}}
  _M.segs=_M.nfSegs(st,by);_M.auMig();
  _M.corners=st.corners||[];_M.cview=st.cview||null;_M.cPreset=st.cPreset||'doc';_M.cKey=st.cKey||'';
  _M.items=JSON.parse(JSON.stringify(st.items||[]));_M.itemId=st.itemId||1;_M.tailPad=st.tailPad||0;_M.tpl=st.tpl||_M.tpl;_M.workMade=!!st.workMade;_M.noCH=!!st.noCH;_M.segMan=!!st.segMan;_M.tltDone=true;
  _M.pps=st.pps||28;if(st.thr){_M.thr=st.thr;_M.$('thr').value=String(_M.thr)}
  _M.sortSegs();_M.cornerInit();_M.renderSegs();syncTypeRow();if(_M.clips.length)_M.select(by[st.cur]||_M.clips[0]);
}
function tName(ty,after){
  const w=document.createElement('div');w.className='cdlg';const c=document.createElement('div');
  const p=document.createElement('p');p.textContent='テンプレートの名前';c.appendChild(p);
  const i=document.createElement('input');i.type='text';i.placeholder='例: 北海道2026';i.style.cssText='font-size:16px;padding:12px;width:100%;box-sizing:border-box;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg)';c.appendChild(i);
  const t0=Date.now();
  const ok=document.createElement('button');ok.className='primary';ok.textContent='保存';ok.onclick=()=>{const n=i.value.trim();if(!n||Date.now()-t0<300)return;w.remove();after(n)};
  const cl=document.createElement('button');cl.textContent='やめる';cl.onclick=()=>w.remove();c.append(ok,cl);w.appendChild(c);document.body.appendChild(w);setTimeout(()=>i.focus(),50)}
function tMenu(){
  const ty=_M.tpl;if(!ty)return;const tn=(_M.TPL[ty]&&_M.TPL[ty].n)||ty;
  const imp=['ファイルから読み込む',()=>tImport(m=>{if(!_M.clips.length&&m.ty===ty)tLoad(m).catch(e=>_M.cdlg('読み込めませんでした: '+(e&&e.message||e),[['閉じる']]))})];
  if(!_M.segs.length){_M.cdlg('先に動画をカットして、タイムラインを作ってください\n(テンプレートのファイルを読み込むこともできます)',[imp,['閉じる']]);return}
  _M.cdlg('「'+tn+'」のテンプレートに登録します',[
    ['新規作成',()=>tName(ty,n=>_M.cdlg('「'+n+'」として保存します。\n本当にいいですか?',[['保存する',async()=>{try{tAsk(await tSave(ty,n),'「'+n+'」を登録しました')}catch(e){_M.cdlg('保存できませんでした: '+(e&&e.message||e),[['閉じる']])}}],['いいえ']]))],
    ['上書き保存',async()=>{const L=(await tList(ty)).filter(m=>m.id!=='default');const D={id:'default',name:'デフォルト'};
      _M.cdlg('上書きするテンプレートを選んでください',[D].concat(L).map(m=>[m.name,()=>_M.cdlg('「'+m.name+'」に上書き保存します。\n前の中身は消えます。本当にいいですか?',[['保存する',async()=>{try{tAsk(await tSave(ty,m.name,m.id),'「'+m.name+'」に保存しました')}catch(e){_M.cdlg('保存できませんでした: '+(e&&e.message||e),[['閉じる']])}},'warn'],['いいえ']])]).concat([['閉じる']]))}],
    ['テンプレートを消す',async()=>{const L=await tList(ty);if(!L.length){_M.cdlg('登録はありません',[['閉じる']]);return}
      _M.cdlg('消すテンプレートを選んでください',L.map(m=>[m.name,()=>_M.cdlg('「'+m.name+'」を消しますか?',[['削除',async()=>{for(const k of (await tKeys()).filter(k=>String(k).startsWith('b|'+m.id+'|')||k==='m|'+ty+'|'+m.id))await tDel(k);tRemoteDel(ty,m.id);_M.flashSel('消しました')},'warn'],['いいえ']])]).concat([['閉じる']]))}],
    imp,
    ['閉じる']])}
async function tPick(ty,after){
  if(_M.clips.length){if(after)after();return}
  const L=await tList(ty);
  const tn=(_M.TPL[ty]&&_M.TPL[ty].n)||ty;const go=()=>{if(after)after()};
  const fromFile=()=>tImport(m=>{if(m.ty!==ty){_M.cdlg('このファイルは「'+((_M.TPL[m.ty]&&_M.TPL[m.ty].n)||m.ty)+'」用です。登録だけしました',[['閉じる',go]]);return}ld(m)()});
  const lost=names=>_M.cdlg('データが無くなっています。ファイルから読み込みますか?\n('+names+')',[['ファイルから読み込む',fromFile],['読み込まない',go]]);
  const ld=m=>async()=>{try{await tLoad(m)}catch(e){if(e&&e.lost){lost('「'+m.name+'」');return}_M.cdlg('読み込めませんでした: '+(e&&e.message||e),[['閉じる']])}go()};
  const gone=(tRemote||[]).filter(x=>x.ty===ty&&!L.some(m=>m.id===x.id));
  const list=()=>{if(!L.length){go();return}
    const hasD=L.some(m=>m.id==='default');
    _M.cdlg('「'+tn+'」のテンプレートを選んでください',[['デフォルト',hasD?ld(L.find(m=>m.id==='default')):go]].concat(L.filter(m=>m.id!=='default').map(m=>[m.name,ld(m)])))};
  if(gone.length){_M.cdlg('データが無くなっています。ファイルから読み込みますか?\n(消えたテンプレート: '+gone.map(x=>'「'+x.name+'」').join('')+')',[['ファイルから読み込む',fromFile],['読み込まない',list],['もう聞かない',()=>{tRemoteSet(R=>R.filter(x=>!gone.some(g=>g.ty===x.ty&&g.id===x.id)));list()}]]);return}
  list()}
/* v377: 種類ボタンはタイムラインテンプレートから作る(長押し=テンプレートの登録) */
let tyLp=null,tyFired=false;
function tyBind(b){
  b.addEventListener('pointerdown',()=>{tyFired=false;clearTimeout(tyLp);tyLp=setTimeout(()=>{tyFired=true;try{navigator.vibrate&&navigator.vibrate(20)}catch(e){}tMenu()},600)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>clearTimeout(tyLp)));
  b.addEventListener('click',e=>{if(tyFired){e.stopImmediatePropagation();e.preventDefault();tyFired=false}},true)}
function askType(after){
  const old=_M.$('typeDlg');if(old)old.remove();
  const w=document.createElement('div');w.id='typeDlg';w.className='cdlg';const c=document.createElement('div');
  const p=document.createElement('p');p.textContent='何の動画を作りますか?';c.appendChild(p);
  (_M.TLT?_M.TLT.order.map(k=>[k,_M.TLT.ty[k].n,_M.TLT.ty[k].d]):[]).forEach(([k,t,d])=>{
    const b=document.createElement('button');b.className='tyb';b.innerHTML='';b.append(t);{const sm=document.createElement('small');sm.textContent=d||'';b.appendChild(sm)}
    b.onclick=()=>{w.remove();setType(k);tPick(k,after)};c.appendChild(b)});
  /* v338: 保存した作品を開く・引っ越しもここから */{const b=document.createElement('button');b.className='tyb';b.innerHTML='作品<small>保存した作品を開く・保存・引っ越し</small>';b.onclick=()=>{w.remove();_M.pMenu()};c.appendChild(b)}
  w.appendChild(c);document.body.appendChild(w);
}
/* v586: 「何の動画を作りますか?」は出さない(作り直す予定)。種類が決まっていない時は、前に使った種類(無ければ「旅」)を黙って入れる。askType は残す */
function autoType(){if(_M.tpl)return;let k=null;try{k=localStorage.getItem('lastTy')}catch(e){}if(!k||!_M.TPL[k])k=_M.TPL.tv?'tv':Object.keys(_M.TPL)[0];if(k)setType(k)}


/* 元の場所で動く文(本体が _type.$run() で呼ぶ) */
function $run(){
TDB.catch(()=>{});
(function tWatch(n){if(!_M._ptEdit.tdb){if(n<40)setTimeout(()=>tWatch(n+1),500);return}
  try{_M._ptEdit.tdb.doc(TL_DOC).onSnapshot(sn=>{tRemote=sn.exists&&sn.data()&&Array.isArray(sn.data().list)?sn.data().list:[]},()=>{})}catch(e){}})(0);
tKeep();
{const go=_M.$('toS2').onclick;_M.$('toS2').onclick=()=>{autoType();go()}}
_M.$('newp').addEventListener('click',()=>setTimeout(()=>{if(window.__newGo&&_M.$('newp').textContent==='新規'&&!_M.tpl){autoType();syncTypeRow()}},60));
}
return{autoType,setType,syncTypeRow,tKeep,tyBind,zMake,zRead,$run}};
