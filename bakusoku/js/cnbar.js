/* v1135: 部品分け 本体から切り出し — コーナーのバー(Block1…のボタン・名前の変更・保存と呼び出し・分割・入れ替え・削除・約120行)(tools/extract-part.js で作った)。
   window.BKCnBar(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKCnBar=function(_M){
let s2ExBtn=null;
function renderCBar(){
  let bar=_M.$('cnBar'),act=_M.$('cnAct');
  if(!bar){bar=document.createElement('div');bar.id='cnBar';act=document.createElement('div');act.id='cnAct';
    const h=document.querySelector('#stk .tlhead');/* v678: コーナーの帯は字幕ページと同じ、再生画面の真上 */const pv=_M.$('pvSec');if(pv)pv.insertBefore(bar,pv.firstChild);else _M.stk.insertBefore(bar,_M.stk.firstChild);_M.stk.insertBefore(act,h)}
  const on=_M.corners.length>0&&!!_M.cR;bar.hidden=!on;act.hidden=!on;
  {const k=on&&_M.cview?_M.cIdx(_M.cview):-1;document.body.classList.toggle('cnTint',k>=0);if(k>=0)document.body.style.setProperty('--cx',_M.ccol(k))}
  if(!on)return;
  bar.innerHTML='';
  const tab=(id,html,i)=>{const b=document.createElement('button');b.innerHTML=html;b.setAttribute('aria-pressed',_M.cview===id);
    /* v652: 長押し(ブルッ)→そのまま左右に動かす=コーナーの順番を入れ替え(中の動画・字幕もまとめて動く)。動かさずに離す=名前を変える・削除 */
    let lp=0,lt=0,arm=0,drg=0;b.addEventListener('touchmove',ev=>{if(arm)ev.preventDefault()},{passive:false});
    b.onpointerdown=e=>{const x0=e.clientX,y0=e.clientY;lp=0;arm=0;drg=0;clearTimeout(lt);lt=setTimeout(()=>{lp=1;arm=1;try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}b.style.outline='2px solid var(--fg)'},500);
      const mv=ev=>{const dx=ev.clientX-x0;if(!arm){if(Math.abs(dx)>10||Math.abs(ev.clientY-y0)>10)end(1);return}if(i==null)return;if(Math.abs(dx)>8)drg=1;if(drg){b.style.transform='translateX('+dx+'px)';b.style.zIndex='9';b.style.position='relative'}},
        end=(c)=>{clearTimeout(lt);removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',cc);
          if(c!==1&&arm){const was=drg;arm=0;b.style.outline='';
            if(!was){if(c!==2&&i!=null)cornerEdit(i);return}
            const r0=b.getBoundingClientRect(),cx=r0.left+r0.width/2;let to=0;[...bar.children].forEach((o,k)=>{if(o===b||k>=_M.corners.length)return;const r=o.getBoundingClientRect();if(r.left+r.width/2<cx)to++});
            b.style.transform='';cornerMove(i,to)}},up=()=>end(0),cc=()=>end(2);
      addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',cc)};
    b.oncontextmenu=e=>e.preventDefault();
    b.onclick=()=>{if(lp){lp=0;return}_M.cornerPick(id)};bar.appendChild(b);
    if(_M.cview===id)requestAnimationFrame(()=>{try{b.scrollIntoView({inline:'nearest',block:'nearest'})}catch(e){}})};
  _M.corners.forEach((c,i)=>{tab(c.id,c.name.replace(/</g,'&lt;'),i);const b=bar.lastElementChild;/* v442: タイムラインと同じ色。選んでいない時は薄く */b.style.borderColor=_M.ccol(i);b.style.background=_M.cview===c.id?_M.ccol(i):'color-mix(in srgb,'+_M.ccol(i)+' 28%,var(--bg))';if(_M.cview===c.id)b.style.color='#fff'});
  {const ab=document.createElement('button');ab.id='cnAll';ab.textContent='全て';ab.setAttribute('aria-pressed',String(!_M.cview));ab.onclick=()=>_M.cornerPick(null);bar.appendChild(ab)}
  act.hidden=true;return;
  const nm=_M.$('cnName');if(nm&&document.activeElement===nm)return;
  act.innerHTML='';
  if(!_M.cview){
    if(_M.tpl==='travel'){const l=document.createElement('span');l.textContent='構成';act.appendChild(l);
      [['doc','ドキュメンタリー'],['tv','テレビ風']].forEach(([k,t])=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',_M.cPreset===k);
        b.onclick=()=>{if(_M.cPreset===k)return;_M.cPreset=k;_M.cornerInit();_M.renderLanes();_M.renderPreview()};act.appendChild(b)})}
    const l=document.createElement('span');l.textContent='線の位置から開始:';l.className='cnHint';act.prepend(l);
    _M.corners.forEach((c,k)=>{if(k<1)return;const b=document.createElement('button');b.textContent=(k+1)+' '+c.name;b.style.borderBottom='3px solid '+_M.ccol(k);
      b.onclick=()=>_M.cornerStartHere(k,true);l.after(...[...act.querySelectorAll('.cnSt')],b);b.className='cnSt'});
    return}
  const i=_M.cIdx(_M.cview),c=_M.corners[i];
  const inp=document.createElement('input');inp.id='cnName';inp.value=c.name;inp.setAttribute('aria-label','コーナー名(チャプター名)');inp.enterKeyHint='done';
  inp.oninput=()=>{c.name=inp.value||('コーナー'+(i+1));c.custom=true};
  inp.onchange=inp.onblur=()=>{inp.blur();renderCBar();_M.renderLanes()};
  inp.onkeydown=e=>{if(e.key==='Enter')inp.blur()};
  const ch=document.createElement('button');ch.textContent=c.ch?'CHロゴ あり':'CHロゴ なし';ch.setAttribute('aria-pressed',c.ch);
  ch.onclick=()=>{c.ch=!c.ch;_M.renderLanes();_M.renderPreview()};
  if(_M.cR[i].b-_M.cR[i].a<=0.01){const p=document.createElement('span');p.className='cnHint';p.textContent='まだ空です。線を開始位置へ動かして→';act.appendChild(p)}
  const st=document.createElement('button');st.textContent='線の位置から開始';st.disabled=i<1;
  st.onclick=()=>_M.cornerStartHere(i);
  act.append(inp,ch,st);
}
/* v444: 上のコーナータグを長押し=名前を変える・削除 */
/* v534: ブロック(Block1…)のボタンを長押し(0.5秒)で名前変更。タイムライン・カット・字幕・ナレーションのどれでも同じ(名前は全ページ共通なので連動する) */
function cnLP(b,i){const f=b.onclick;let lp=0,lt=0;
  b.onpointerdown=e=>{const x0=e.clientX,y0=e.clientY;lp=0;clearTimeout(lt);lt=setTimeout(()=>{lp=1;try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}cornerEdit(i)},500);
    const mv=ev=>{if(Math.abs(ev.clientX-x0)>10||Math.abs(ev.clientY-y0)>10)end()},end=()=>{clearTimeout(lt);removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end)};
    addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end)};
  b.oncontextmenu=e=>e.preventDefault();b.onclick=e=>{if(lp){lp=0;return}f&&f.call(b,e)}}
/* 名前を変えた後は、全ページの表示を更新 */
function cnRefresh(){try{renderCBar()}catch(e){}try{_M.renderLanes()}catch(e){}try{_M.renderCutCn()}catch(e){}try{window.subBlkDraw&&subBlkDraw()}catch(e){}try{_M.renderSegs()}catch(e){}try{const sel=_M.$('exRange');if(sel&&window.exPrep&&!_M.$('exSec').hidden)_M.exPrep()}catch(e){}}
function cornerEdit(i){const c=_M.corners[i];if(!c)return;
  const inp=document.createElement('input');inp.value=c.name;inp.id='cnEdIn';inp.setAttribute('aria-label','名前');inp.style.cssText='width:100%;box-sizing:border-box;font-size:16px;padding:10px;margin:4px 0 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--fg)';
  const ok=()=>{const v=inp.value.trim();if(v&&v!==c.name){c.name=v;c.custom=true;cnRefresh()}};
  _M.cdlg('名前を変える・削除',[['保存',ok],['再生位置で2つに分ける',()=>cornerSplit(i)],['このコーナーを保存',()=>cntSave(i)],['保存したコーナーを入れる',()=>cntMenu(i)],['このコーナーを削除',()=>{if(_M.corners.length<2){_M.cdlg('1つ以上必要です',[['閉じる']]);return}
    _M.cdlg('「'+c.name+'」を削除しますか?\n(中の動画は前のコーナーに入ります)',[['削除',()=>cornerDel(c.id),'warn'],['やめる']])},'warn'],['やめる']]);
  const d=document.querySelector('.cdlg p');d.after(inp);inp.onkeydown=e=>{if(e.key==='Enter'){document.querySelector('.cdlg').remove();ok()}};setTimeout(()=>{try{inp.focus();inp.select()}catch(e){}},50)}
/* v837: コーナー単体の保存と呼び出し(お決まりのコーナーのテンプレ)。作品の保存場所(pPut)に 'cnt|id' で入れる。
   中身: c=コーナーの設定(名前・CHロゴなど) len=長さ segs=動画区間(コーナーの頭からの順) items=テロップ・BGM等(時刻はコーナーの頭から) f=ナレーションの音(akey→blob)。
   入れる時: 押したコーナーのすぐ後ろに新しいコーナーとして入れる。今の作品に無い動画は同じ長さの黒い空白にする。元に戻すで戻せる */
async function cntList(){try{const ks=(await _M.pKeys()).filter(k=>String(k).startsWith('cnt|'));const L=[];for(const k of ks){const r=await _M.pGet(k);if(r)L.push(r)}return L.sort((a,b)=>b.at-a.at)}catch(e){return[]}}
function cntSave(i){const c=_M.corners[i];if(!c)return;try{_M.cornerSync()}catch(e){}const r=_M.cR&&_M.cR[i];
  if(!r||r.b-r.a<=0.01){_M.cdlg('「'+c.name+'」は空なので保存できません',[['閉じる']]);return}
  const inp=document.createElement('input');inp.value=c.name;inp.id='cntNm';inp.setAttribute('aria-label','保存する名前');inp.style.cssText='width:100%;box-sizing:border-box;font-size:16px;padding:10px;margin:4px 0 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--fg)';
  const go=async()=>{const nm=inp.value.trim()||c.name;const L=await cntList(),same=L.find(z=>z.name===nm);
    const doit=async()=>{try{const rec=await cntMake(i,nm,same&&same.id);await _M.pPut('cnt|'+rec.id,rec);_M.flashSel('「'+nm+'」を保存しました')}catch(e){_M.cdlg('保存できませんでした: '+(e&&e.message||e),[['閉じる']])}};
    if(same)_M.cdlg('「'+nm+'」はもう保存されています。\n上書きしますか?',[['上書きする',doit,'warn'],['やめる']]);else doit()};
  _M.cdlg('このコーナーを保存します。\n（テロップ・BGM・ナレーションなども一緒に保存します）\n保存する名前',[['保存',go],['やめる']]);
  const d=document.querySelector('.cdlg p');d.after(inp);inp.onkeydown=e=>{if(e.key==='Enter'){document.querySelector('.cdlg').remove();go()}};setTimeout(()=>{try{inp.focus();inp.select()}catch(e){}},50)}
async function cntMake(i,nm,id){const c=_M.corners[i],r=_M.cR[i],a=r.a;
  const cc={...c};delete cc.id;delete cc.t;
  const sg=_M.segs.filter(q=>q.cn===c.id).map(q=>{const o={k:q.clip?q.clip.key:'gap',d:_M.segD(q),start:q.start,end:q.end,spd:q.spd,fx:q.fx?JSON.parse(JSON.stringify(q.fx)):undefined,sp:q.sp};
    if(!q.clip){o.bk=q.bk;o.bg=q.bg;o.bo=q.bo;o.fz=q.fz}return o});
  const it=_M.items.filter(o=>(o.cn===c.id||o.cfid===c.id)&&!(o.full&&!o.cfid)&&!o.xd).map(o=>{const x=JSON.parse(JSON.stringify(o));x.start=o.start-a;x.end=o.end-a;delete x.pk;return x});
  const f={};for(const o of it){const k=o.akey;if(o.lane===5&&k&&!f[k]){try{const rec=await _M.idbGet('files',k);if(rec&&rec.blob)f[k]=rec.blob}catch(e){}}}
  return{id:id||('k'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)),name:nm,at:Date.now(),c:cc,len:r.b-r.a,segs:sg,items:it,f}}
async function cntMenu(i){const L=await cntList();
  if(!L.length){_M.cdlg('保存したコーナーはまだありません。\nコーナー名を長押し→「このコーナーを保存」で保存できます',[['閉じる']]);return}
  const nm=(_M.corners[i]||{}).name||'';
  _M.cdlg('入れるコーナーを選んでください\n（「'+nm+'」のすぐ後ろに入ります）',L.map(z=>[z.name+'（'+_M.fmt(z.len||0)+'）',()=>cntIns(i,z)]).concat([['保存したコーナーを削除',()=>cntDelMenu(i),'warn'],['閉じる']]))}
async function cntDelMenu(i){const L=await cntList();if(!L.length){_M.cdlg('保存したコーナーはありません',[['閉じる']]);return}
  _M.cdlg('削除するコーナーを選んでください',L.map(z=>[z.name,()=>_M.cdlg('「'+z.name+'」を削除しますか?\n(元に戻せません)',[['削除する',async()=>{try{await _M.pDel('cnt|'+z.id)}catch(e){}_M.flashSel('削除しました');cntDelMenu(i)},'warn'],['やめる',()=>cntDelMenu(i)]])]).concat([['閉じる']]))}
async function cntIns(i,rec){if(!rec||!_M.corners[i])return;try{_M.cornerSync()}catch(e){}if(!_M.cR)_M.cornerRebase();
  /* ナレーションの音を戻す(無い時だけ) */for(const[k,b]of Object.entries(rec.f||{})){try{const r0=await _M.idbGet('files',k);if(!(r0&&r0.blob))await _M.idbPut('files',k,{blob:b})}catch(e){}}
  _M.segHist();const h=_M.segU[_M.segU.length-1];h.rb=true;h.items=_M.cloneItems();h.co=_M.corners.slice();
  const a=_M.cR[i].b,id='c'+Math.random().toString(36).slice(2,8);let nm=rec.name||rec.c&&rec.c.name||'コーナー';{let n=2;const b0=nm;while(_M.corners.some(z=>z.name===nm))nm=b0+n++}
  const nc={...(rec.c||{}),id,name:nm,custom:true,t:a};_M.corners.splice(i+1,0,nc);
  const by={};_M.clips.forEach(c=>{if(!c.pend)by[c.key]=c});let miss=0;
  const ns=(rec.segs||[]).map(q=>{if(q.k!=='gap'){const c=by[q.k];if(c)return{clip:c,start:q.start,end:q.end,cn:id,spd:q.spd,fx:_M.fxC(q.fx),sp:q.sp};miss++;return{clip:null,start:0,end:Math.max(0.1,q.d||0),cn:id}}
    if(q.fz)try{_M.fzImg(q.fz.u)}catch(e){}const o={clip:null,start:q.start,end:q.end,cn:id,bg:q.bg,bo:q.bo,fz:q.fz,sp:q.sp,spd:q.spd,fx:_M.fxC(q.fx)};if(q.bk)o.bk='b'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);return o});
  if(!ns.length)ns.push({clip:null,start:0,end:Math.max(0.5,rec.len||1),cn:id});
  let at=0;_M.segs.forEach((q,k)=>{if(_M.cIdx(q.cn)<=i)at=k+1});_M.segs.splice(at,0,...ns);
  for(const o of rec.items||[]){const x=JSON.parse(JSON.stringify(o));x.id=_M.itemId++;x.cn=id;if(x.cfid)x.cfid=id;x.start=a+o.start;x.end=a+o.end;_M.items.push(x)}
  _M.cornerSync();_M.resetOut();_M.renderSegs();renderCBar();_M.renderLanes();try{_M.renderCutCn()}catch(e){}
  try{_M.items.filter(o=>o.cn===id&&(o.lane===5||o.lane===6)&&o.akey).forEach(o=>_M.ensureNar(o.akey).then(b=>{if(b)_M.renderLanes()}))}catch(e){}
  try{_M.seekGlobal(a+0.01)}catch(e){}try{saveState&&saveState()}catch(e){}
  _M.flashSel('「'+nm+'」を入れました'+(miss?'（今の作品に無い動画'+miss+'本は黒い空白にしました）':''))}
/* v652: コーナーを再生位置で2つに分ける(「作業」→「作業1」「作業2」、「Block1」→「Block1-1」「Block1-2」)。後ろ半分は新しいコーナーになる。元に戻すで戻せる */
function cornerSplit(i){const c=_M.corners[i];if(!c)return;try{_M.cornerSync()}catch(e){}const r=_M.cR&&_M.cR[i],t=_M.gt;
  if(!r||t<=r.a+0.05||t>=r.b-0.05){_M.cdlg('再生位置(線)を「'+c.name+'」の途中に合わせてから分けてください',[['閉じる']]);return}
  /* 名前の最後が数字(Block1など)なら「-1」「-2」を付ける */const nm=c.name,sf=/\d$/.test(nm)?'-':'',co=_M.corners.slice(),n={id:'c'+Math.random().toString(36).slice(2,8),name:nm+sf+'2',custom:true,ch:c.ch,col:'',t:null};
  c.name=nm+sf+'1';c.custom=true;
  _M.corners.splice(i+1,0,n);_M.cornerStartHere(i+1);const h=_M.segU[_M.segU.length-1];if(h){h.co=co;h.nm=[c,nm]}renderCBar();try{_M.renderCutCn()}catch(e){}try{saveState&&saveState()}catch(e){}
  _M.flashSel('「'+nm+'」を '+_M.fmt(t)+' で2つに分けました')}
/* v652: コーナーの順番を入れ替える(i 番目を to 番目へ)。中の動画は並びを変えずにまとめて動く。元に戻すで戻せる */
function cornerMove(i,to){if(i===to||i<0||i>=_M.corners.length){renderCBar();return}
  try{_M.cornerSync()}catch(e){}_M.segHist();const h=_M.segU[_M.segU.length-1];h.rb=true;h.items=_M.cloneItems();h.co=_M.corners.slice();
  const c=_M.corners.splice(i,1)[0];_M.corners.splice(to,0,c);
  _M.cornerSync();_M.resetOut();_M.renderSegs();renderCBar();_M.renderLanes();try{_M.renderCutCn()}catch(e){}try{_M.seekGlobal(_M.gt)}catch(e){}try{saveState&&saveState()}catch(e){}
  _M.flashSel('「'+c.name+'」を '+(to+1)+'番目にしました')}
function cornerDel(id){const i=_M.cIdx(id);if(i<0||_M.corners.length<2)return;
  const to=_M.corners[i>0?i-1:1].id;_M.segs.forEach(s=>{if(s.cn===id)s.cn=to});_M.draft.forEach(L=>L.forEach(s=>{if(s.cn===id)s.cn=to}));_M.items.forEach(o=>{if(o.cn===id)o.cn=to});
  _M.corners.splice(i,1);if(_M.cview===id)_M.cview=null;if(_M.cutCn===id)_M.cutCn=to;
  _M.sortSegs();_M.cornerRebase();_M.itemCn(true);_M.resetOut();_M.renderSegs();renderCBar();_M.renderLanes();try{_M.renderCutCn()}catch(e){}}
return{cnLP,renderCBar,get s2ExBtn(){return s2ExBtn},set s2ExBtn(v){s2ExBtn=v}}};
