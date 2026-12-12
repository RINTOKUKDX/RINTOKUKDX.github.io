/* v1092: 部品分け 本体から切り出し — FX(エフェクト・レーン11)と画面のボタン配置(tools/extract-part.js で作った)。
   window.BKFx(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKFx=function(_M){
const FXL_D={tn:'',k:100,fi:0,fo:0,adj:{on:false,br:{on:false,v:0},ct:{on:false,v:0},hl:{on:false,v:0},sd:{on:false,v:0},sa:{on:false,v:0},vb:{on:false,v:0},hu:{on:false,v:0},wb:{on:false,t:0,g:0},sh:{on:false,v:50,r:50},bl:{on:false,v:20,m:0},nr:{on:false,v:50,d:50,c:false},vg:{on:false,v:50,r:50,f:50,c:0,s:0}},
  mos:{on:false,sz:30,sh:0},shk:{on:false,m:0,v:30,sp:50,rot:false,dec:false},bw:{on:false,v:100,m:0,red:false},/* v1021: 字幕のシネマ・動きのフィルムノイズ/ノイズと同じ仕組み */cine:{on:false,v:100},film:{on:false,v:60},nz:{on:false,v:50}};
const fxClone=o=>JSON.parse(JSON.stringify(o));
const fxDefOf=(f,d,o)=>{if(f===o)return d;for(const k in d)if(d[k]&&typeof d[k]==='object'&&f&&f[k]){const r=fxDefOf(f[k],d[k],o);if(r)return r}return null};
/* 初期値に足りない所を足す(古い保存・テンプレートも読める) */
function fxFill(o,d){o=o&&typeof o==='object'?o:{};for(const k in d){if(d[k]&&typeof d[k]==='object')o[k]=fxFill(o[k],d[k]);else if(o[k]==null)o[k]=d[k]}return o}
const fxTpls=()=>{try{return JSON.parse(localStorage.getItem('fxTpl')||'null')||{}}catch(e){return{}}};
/* v745: 字幕ページのショートカットから読む */const fxTplPut=T=>{try{localStorage.setItem('fxTpl',JSON.stringify(T));return true}catch(e){return false}};
const FXN={adj:'画像調整',mos:'モザイク',shk:'画面揺れ',bw:'白黒',cine:'シネマ',film:'フィルムノイズ',nz:'ノイズ'};
const fxName=it=>{const F=it.fxl||{},L=Object.keys(FXN).filter(k=>F[k]&&F[k].on).map(k=>FXN[k]);return (F.tn?F.tn+' ':'')+(L.length?L.join('・'):'FX')};
/* 再生ヘッドの位置にFXを入れる(tn=テンプレート名、''=何もなし) */
function fxAdd(t,tn){if(_M.roLane(11)){_M.flashSel('先に上のBlockを選んでください');return null}_M.pausePreview();
  const all=(_M.cview&&_M.cR&&_M.cIdx(_M.cview)>=0)?_M.cR[_M.cIdx(_M.cview)].b:_M.total();let start=Math.max(0,Math.min(t,all-0.5)),end=Math.min(start+_M.DUR,all);
  const L=_M.items.filter(o=>o.lane===11);if(L.some(o=>start>=o.start-1e-6&&start<o.end-1e-6)){_M.flashSel('ここには既にFXがあります');return null}
  L.forEach(o=>{if(o.start>start&&o.start<end)end=o.start});if(end-start<0.3){_M.flashSel('ここには入りません');return null}
  const T=tn?fxTpls()[tn]:null,fxl=fxFill(T?fxClone(T):{},FXL_D);fxl.tn=T?tn:'';
  _M.pushHist();const it={id:_M.itemId++,lane:11,start,end,cn:_M.cview||null,text:'',fxl};it.text=fxName(it);_M.items.push(it);_M.selItem=it;_M.actLane=11;_M.renderLanes();_M.seekGlobal(start+0.01);fxIns(it);return it}
function fxAddMenu(t){const N=Object.keys(fxTpls());if(!N.length){fxAdd(t,'');return}_M.pausePreview();
  _M.cdlg('FXを入れます（'+_M.fmt(t)+'）',[['なし（何もかかっていないFX）',()=>fxAdd(t,'')]].concat(N.map(n=>[n,()=>fxAdd(t,n)])).concat([['閉じる']]))}
/* ---- 描画 ---- */
let fxC1=null,fxC2=null,fxC3=null;
const fxCv=(c,W,H)=>{if(!c)c=document.createElement('canvas');if(c.width!==W||c.height!==H){c.width=W;c.height=H}return c};
const fxCp=(c,src)=>{const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.filter='none';x.globalCompositeOperation='copy';x.drawImage(src,0,0);x.globalCompositeOperation='source-over';return x};
const fxOn=x=>!!(x&&x.on);
const fxNz=x=>(Math.sin(x)+0.6*Math.sin(x*2.31+1.3)+0.3*Math.sin(x*4.73+2.1))/1.9;
/* v746: 字幕ページのボタンの配置(localStorage 'btnLay'={o:{t_fold:[キー],t_scR:[キー]},sz:{キー:'s'|'l'},op:{キー:30〜100}})。キー=id か sc:ショートカットid */
const blKey=b=>b.classList.contains('scB')?'sc:'+b.dataset.id:b.id;
const blGet=()=>{try{const o=JSON.parse(localStorage.getItem('btnLay')||'null');return o&&typeof o==='object'?Object.assign({o:{},sz:{},op:{}},o):{o:{},sz:{},op:{}}}catch(_){return{o:{},sz:{},op:{}}}};
const blPut=o=>{try{localStorage.setItem('btnLay',JSON.stringify(o))}catch(_){}};
const BLR=['t_fold','t_scR'],BLS={s:.8,m:1,l:1.3};
/* v824: 下の2段のルール。押すと切り替わるボタン(トグル)=上の段だけ・押すと機能するボタン(実行)=下の段だけ。↺↻は右端に固定のまま上の段 */
const BLT=new Set(['t_mode','t_cut','t_grp','t_mag','t_bulk','t_hideB','t_bU','t_bY']);
const blRow=b=>BLT.has(b.id)?'t_fold':'t_scR';
function btnLayApply(){const L=blGet(),rows=BLR.map(id=>document.getElementById(id));if(rows.some(r=>!r))return;
  const all=rows.flatMap(r=>[...r.children].filter(b=>b.tagName==='BUTTON'&&b.id!=='t_scAdd'));const by={};all.forEach(b=>by[blKey(b)]=b);const used=new Set();
  BLR.forEach((id,i)=>{const r=rows[i];(L.o[id]||[]).forEach(k=>{const b=by[k];if(b&&!used.has(k)){used.add(k);const ad=r.querySelector('#t_scAdd');r.insertBefore(b,ad||null)}})});
  all.forEach(b=>{const w=blRow(b);if(b.parentElement.id!==w){const r=document.getElementById(w);r.insertBefore(b,w==='t_fold'?r.querySelector('#t_bU'):null)}});
  const ad=document.getElementById('t_scAdd');if(ad)rows[1].appendChild(ad);
  all.concat(ad?[ad]:[]).forEach(b=>{const k=blKey(b),z=BLS[L.sz[k]]||1,op=L.op[k];b.style.fontSize=z===1?'':(z*100)+'%';b.style.minHeight=z===1?'':Math.round(36*z)+'px';b.style.minWidth=z===1?'':Math.round(44*z)+'px';b.style.opacity=op!=null&&op<100?String(op/100):''});
  if(window.scFade)window.scFade()}

/* v772: 字幕ページのボタンを長押し(0.45秒)でドラッグ移動。移動先=2段(t_fold/t_scR)の中だけ。＋登録は動かせず、常に最後 */


function btnLayOpen(){if(document.getElementById('t_blay'))return;document.body.classList.add('blay');let cur=null;
  const p=document.createElement('div');p.id='t_blay';document.body.appendChild(p);/* v897: 並べ替えるボタンの段だけ触れる */window.gdHole&&gdHole(p,{holes:()=>BLR.map(id=>document.getElementById(id)),close:()=>{const b=document.getElementById('t_blOk');if(b)b.click()},noLock:true});
  const save=()=>{const L=blGet();BLR.forEach(id=>{const r=document.getElementById(id);L.o[id]=[...r.children].filter(b=>b.tagName==='BUTTON'&&b.id!=='t_scAdd').map(blKey)});blPut(L)};
  const pick=e=>{const b=e.target.closest('#t_fold button,#t_scR button');if(!b||!document.body.classList.contains('blay'))return;e.preventDefault();e.stopImmediatePropagation();if(cur)cur.classList.remove('blSel');cur=b;b.classList.add('blSel');draw()};
  document.addEventListener('click',pick,true);
  const mv=d=>{if(!cur||cur.id==='t_scAdd')return;const r=cur.parentElement,sib=d<0?cur.previousElementSibling:cur.nextElementSibling;if(!sib||sib.id==='t_scAdd'||sib.tagName!=='BUTTON')return;if(d<0)r.insertBefore(cur,sib);else r.insertBefore(sib,cur);save();btnLayApply();cur.scrollIntoView({block:'nearest',inline:'nearest'})};
  const row=()=>{if(!cur||cur.id==='t_scAdd')return;const r=cur.parentElement.id==='t_fold'?document.getElementById('t_scR'):document.getElementById('t_fold');const ad=r.querySelector('#t_scAdd');r.insertBefore(cur,ad||null);save();btnLayApply()};
  const B=(t,f,on)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=f;if(on)b.classList.add('on');return b};
  const R=(lb,...els)=>{const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent=lb;r.append(l,...els);return r};
  const draw=()=>{p.innerHTML='';const h=document.createElement('div');h.style.cssText='display:flex;align-items:center;gap:8px';const t=document.createElement('b');t.style.cssText='flex:1;font-size:15px';
    t.textContent=cur?'選択中：'+(cur.getAttribute('aria-label')||cur.textContent.trim()||'ボタン').replace(/。.*$/,'').replace(/(オン|オフ)$/,'').slice(0,16):'動かしたいボタンをタップ';const ok=B('完了',close);ok.id='t_blOk';ok.style.flex='none';ok.style.padding='0 18px';ok.classList.add('on');h.append(t,ok);p.appendChild(h);
    if(cur){const k=blKey(cur),L=blGet(),fixed=cur.id==='t_scAdd';
      if(!fixed)p.appendChild(R('並び',B('◀ 左へ',()=>mv(-1)),B('右へ ▶',()=>mv(1))));
      if(cur.classList.contains('tzI'))p.appendChild(R('',B('画面のボタンに戻す',()=>{const q=cur.dataset.id.slice(3);close();window.tzBack&&window.tzBack(q)}),B('下の段から外す',()=>{const q=cur.dataset.id.slice(3);close();window.tzBotDel&&window.tzBotDel(q)})));
      p.appendChild(R('大きさ',...[['s','小'],['m','中'],['l','大']].map(([v,n])=>B(n,()=>{const q=blGet();if(v==='m')delete q.sz[k];else q.sz[k]=v;blPut(q);btnLayApply();draw()},(L.sz[k]||'m')===v))));
      const op=document.createElement('input');op.type='range';op.min=30;op.max=100;op.step=5;op.value=L.op[k]??100;op.style.flex='1';op.id='t_blOp';const ov=document.createElement('span');ov.style.cssText='width:44px;text-align:right;font-size:13px';ov.textContent=op.value+'%';
      op.oninput=()=>{const q=blGet();if(+op.value>=100)delete q.op[k];else q.op[k]=+op.value;blPut(q);ov.textContent=op.value+'%';btnLayApply()};p.appendChild(R('不透明度',op,ov))}
    p.appendChild(R('',B('ショートカット（エフェクト・SE）',()=>{close();window.scMenu&&window.scMenu()}),B('きれいに並べ直す',()=>{blPut({o:{},sz:{},op:{}});const f=document.getElementById('t_fold'),sr=document.getElementById('t_scR');['t_mode','t_grp','t_mag','t_hideB','t_bU','t_bY'].forEach(id=>{const b=document.getElementById(id);if(b)f.appendChild(b)});const bl=document.getElementById('t_blank');if(bl)sr.insertBefore(bl,sr.firstChild);{const pz=document.getElementById('t_pause');if(pz)sr.insertBefore(pz,bl?bl.nextSibling:sr.firstChild)}/* v749 */[...f.querySelectorAll('.scB')].forEach(b=>sr.insertBefore(b,sr.querySelector('#t_scAdd')));btnLayApply();draw();try{showFn('並びを最初に戻しました')}catch(_){}})));requestAnimationFrame(()=>{const sr=document.getElementById('t_scR');if(!sr)return;const r=sr.getBoundingClientRect(),pt=p.getBoundingClientRect().top;if(r.bottom>pt-8)scrollBy(0,r.bottom-pt+8)})};
  const close=()=>{document.removeEventListener('click',pick,true);if(cur)cur.classList.remove('blSel');document.body.classList.remove('blay');p.remove()};draw()}
function fxApply(g,W,H,t){for(const it of _M.items)if(it.lane===11&&it.fxl&&t>=it.start&&t<it.end)fxOne(g,W,H,t,it);
  /* v745: 字幕ページのショートカットで字幕に付けたエフェクト(g.fx=FXテンプレート名)。その字幕の間だけかける */if(window.subFxAt){const T=fxTpls();for(const x of window.subFxAt(t)){const F=T[x.fx];if(F)fxOne(g,W,H,t,{lane:11,start:x.a,end:x.b,fxl:fxFill(fxClone(F),FXL_D)})}}}
function fxOne(g,W,H,t,it){const F=fxFill(it.fxl,FXL_D),a=F.adj,A=fxOn(a)?a:{};
  const pix=fxOn(A.hl)&&A.hl.v||fxOn(A.sd)&&A.sd.v||fxOn(A.vb)&&A.vb.v||fxOn(A.wb)&&(A.wb.t||A.wb.g)||fxOn(F.bw)&&F.bw.red;
  const fl=[];if(fxOn(A.br)&&A.br.v)fl.push('brightness('+(1+A.br.v/100)+')');if(fxOn(A.ct)&&A.ct.v)fl.push('contrast('+(1+A.ct.v/100)+')');if(fxOn(A.sa)&&A.sa.v)fl.push('saturate('+Math.max(0,1+A.sa.v/100)+')');if(fxOn(A.hu)&&A.hu.v)fl.push('hue-rotate('+A.hu.v+'deg)');
  if(fxOn(A.bl)&&!A.bl.m&&A.bl.v)fl.push('blur('+(A.bl.v/100*W*0.02).toFixed(2)+'px)');
  if(fxOn(F.bw)){if(!F.bw.red&&F.bw.v)fl.push('grayscale('+F.bw.v/100+')');if(F.bw.m===1)fl.push('contrast(1.4)');else if(F.bw.m===2)fl.push('contrast(0.8) brightness(1.05)')}
  /* v1021: シネマ=字幕のエフェクトと同じ色(efCss('cine'))＋上下の黒帯(高さ12%×強さ) */const cin=fxOn(F.cine)&&F.cine.v>0?F.cine.v/100:0;if(cin){const c=window.efCine?efCine(cin):'';if(c)fl.push(c)}
  /* v1021: フィルムノイズ・ノイズ=動きのテンプレートと同じ mvNoise */const fm=fxOn(F.film)&&F.film.v>0?F.film.v/100:0,nzv=fxOn(F.nz)&&F.nz.v>0?F.nz.v/100:0;
  const blM=fxOn(A.bl)&&A.bl.m&&A.bl.v,vg=fxOn(A.vg)&&A.vg.v,mos=fxOn(F.mos),shk=fxOn(F.shk)&&F.shk.v;
  if(!fl.length&&!pix&&!blM&&!vg&&!mos&&!shk&&!cin&&!fm&&!nzv)return;
  let k=(F.k==null?100:F.k)/100;const el=t-it.start,rm=it.end-t;if(F.fi>0&&el<F.fi)k*=_M.fcv(it.fic)(_M.clamp01(el/F.fi));if(F.fo>0&&rm<F.fo)k*=_M.fcv(it.foc)(_M.clamp01(rm/F.fo));/* v759: 曲線 */if(k<=0.001)return;
  fxC1=fxCv(fxC1,W,H);fxCp(fxC1,g.canvas);/* 元の絵(強さ・フェードで混ぜる用) */fxC2=fxCv(fxC2,W,H);
  g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none';
  try{
  /* 画面揺れ */if(shk){const S=F.shk,amp=S.v/100*0.04,f=0.5+S.sp/100*11,x=el*f*2;let ax=fxNz(x),ay=fxNz(x+17.3),ar=fxNz(x+41.7);
    if(S.m===1)ax=0;else if(S.m===2)ay=0;else if(S.m===3){const e=Math.exp(-el*5);ay=Math.sin(el*f*6.283)*e;ax=ax*0.3*e;ar*=e}
    let m=1;if(S.dec)m=Math.max(0,1-el/Math.max(0.1,it.end-it.start));const dx=ax*amp*W*m,dy=ay*amp*H*m,r=S.rot?ar*S.v/100*0.035*m:0,sc=1+amp*2.2*m+Math.abs(r)*0.6;
    fxCp(fxC2,g.canvas);g.fillStyle='#000';g.fillRect(0,0,W,H);g.translate(W/2+dx,H/2+dy);g.rotate(r);g.scale(sc,sc);g.drawImage(fxC2,-W/2,-H/2);g.setTransform(1,0,0,1,0,0)}
  /* 色(ブラウザのフィルター) */if(fl.length){fxCp(fxC2,g.canvas);g.filter=fl.join(' ');g.drawImage(fxC2,0,0);g.filter='none'}
  /* ぼかし: 横に流れる / 放射状 */if(blM){fxCp(fxC2,g.canvas);const n=10,v=A.bl.v/100;for(let i=0;i<n;i++){g.globalAlpha=1/(i+1);const u=i/(n-1)-0.5;
      if(A.bl.m===1)g.drawImage(fxC2,u*v*W*0.08,0);else{const s=1+(i/(n-1))*v*0.12;g.drawImage(fxC2,W/2-W*s/2,H/2-H*s/2,W*s,H*s)}}g.globalAlpha=1}
  /* 1点ずつ: ハイライト・シャドウ・自然な彩度・ホワイトバランス・赤だけ残す */if(pix){const im=g.getImageData(0,0,W,H),d=im.data;
    const hl=fxOn(A.hl)?A.hl.v/100:0,sd=fxOn(A.sd)?A.sd.v/100:0,wt=fxOn(A.wb)?A.wb.t/100:0,wg=fxOn(A.wb)?A.wb.g/100:0,vb=fxOn(A.vb)?A.vb.v/100:0,red=fxOn(F.bw)&&F.bw.red,bwv=red?F.bw.v/100:0;
    const lut=gain=>{const L=new Uint8ClampedArray(256);for(let i=0;i<256;i++){const x=i/255;let y=x+sd*1.6*x*(1-x)*(1-x)+hl*1.6*x*x*(1-x);L[i]=y*gain*255}return L};
    const LR=lut(1+0.2*wt),LG=lut(1-0.15*wg),LB=lut(1-0.2*wt);
    for(let i=0;i<d.length;i+=4){let r=LR[d[i]],gg=LG[d[i+1]],b=LB[d[i+2]];
      if(vb){const mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),av=(r+gg+b)/3,q=vb*(1-(mx-mn)/255);r+=(r-av)*q;gg+=(gg-av)*q;b+=(b-av)*q}
      if(red){const y=0.299*r+0.587*gg+0.114*b,w=Math.max(0,Math.min(1,(r-Math.max(gg,b))/(r+1)*3)),m=bwv*(1-w);r+=(y-r)*m;gg+=(y-gg)*m;b+=(y-b)*m}
      d[i]=r;d[i+1]=gg;d[i+2]=b}g.putImageData(im,0,0)}
  /* モザイク */if(mos){const M=F.mos,bs=Math.max(2,Math.round((0.004+M.sz/100*0.07)*W)),sw=Math.ceil(W/bs),sh=Math.ceil(H/bs);fxC3=fxCv(fxC3,sw,sh);const x3=fxC3.getContext('2d');x3.imageSmoothingEnabled=true;x3.clearRect(0,0,sw,sh);x3.drawImage(g.canvas,0,0,sw*bs,sh*bs,0,0,sw,sh);
    if(!M.sh){g.imageSmoothingEnabled=false;g.drawImage(fxC3,0,0,sw,sh,0,0,sw*bs,sh*bs);g.imageSmoothingEnabled=true}
    else{const D=x3.getImageData(0,0,sw,sh).data;g.fillStyle='#000';g.fillRect(0,0,W,H);for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const j=(y*sw+x)*4;g.fillStyle='rgb('+D[j]+','+D[j+1]+','+D[j+2]+')';g.beginPath();g.arc(x*bs+bs/2,y*bs+bs/2,bs*0.47,0,6.2832);g.fill()}}}
  /* ビネット */if(vg){const V=A.vg,R=V.s?Math.hypot(W,H)/2:H/2*Math.SQRT2,inn=R*(0.15+0.75*V.r/100),out=Math.min(R*1.25,inn+R*(0.05+0.95*V.f/100)),c=V.c?'255,255,255':'0,0,0';
    g.translate(W/2,H/2);if(!V.s)g.scale(W/H,1);const gr=g.createRadialGradient(0,0,inn,0,0,out);gr.addColorStop(0,'rgba('+c+',0)');gr.addColorStop(1,'rgba('+c+','+(V.v/100)+')');g.fillStyle=gr;g.fillRect(-W*2,-H*2,W*4,H*4);g.setTransform(1,0,0,1,0,0)}
  if((fm||nzv)&&window.mvNoise)window.mvNoise(g,0,0,W,H,{film:fm,nz:nzv},t,H);
  if(cin){const hb=Math.round(H*0.12*cin);if(hb>0){g.fillStyle='#000';g.fillRect(0,0,W,hb);g.fillRect(0,H-hb,W,hb)}}
  /* 全体の強さ・フェード: 元の絵を上に重ねて薄める */if(k<0.999){g.globalAlpha=1-k;g.drawImage(fxC1,0,0);g.globalAlpha=1}
  }finally{g.restore()}}
/* ---- インスペクタ ---- */
function fxIns(it){_M.selItem=it;_M.actLane=11;_M.renderLanes();it.fxl=fxFill(it.fxl,FXL_D);const F=it.fxl;let pushed=false;
  const ch=()=>{if(!_M.items.includes(it))return;if(!pushed){pushed=true;_M.pushHist()}it.text=fxName(it);const b=_M.blkEl.get(it);if(b&&b.firstChild&&b.firstChild.nodeType===3)b.firstChild.nodeValue=it.text;_M.renderPreview();M.upd&&M.upd();refr()};
  const ds=[],refr=()=>ds.forEach(f=>f());
  const cbx=(o,grp,css)=>{const b=document.createElement('button');b.className='fxck';b.style.cssText='width:30px;padding:0;flex:none;font-size:16px'+(css||'');b.onclick=e=>{e.stopPropagation();o.on=!o.on;if(o.on&&grp)grp.on=true;ch()};ds.push(()=>{b.textContent=o.on?'☑':'☐';b.setAttribute('aria-pressed',String(!!o.on))});return b};
  const row=(bx,lb,...els)=>{const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent=lb;r.append(l,...els);bx.appendChild(r);return r};
  /* sl: o[k] のスライダー。動かすと o と grp にチェックが入る */
  const sl=(bx,lb,o,k,mn,mx,st,fm,grp,ck)=>{const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.dataset.k=k;const v=document.createElement('div');v.className='v';
    i.oninput=()=>{o[k]=+i.value;if(ck)ck.on=true;if(grp)grp.on=true;ch()};const rs=document.createElement('button');rs.className='rs';rs.textContent='↺';rs.onclick=()=>{const d=fxDefOf(F,FXL_D,o);o[k]=d&&d[k]!=null?d[k]:0;ch()};
    row(bx,lb,i,v,rs);ds.push(()=>{if(document.activeElement!==i)i.value=o[k];v.textContent=fm(+o[k])});return i};
  const seg=(bx,lb,o,k,opts,grp,ck)=>{const s=document.createElement('div');s.className='seg';const bs=opts.map((t,j)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{o[k]=j;if(ck)ck.on=true;if(grp)grp.on=true;ch()};s.appendChild(b);return b});row(bx,lb,s);ds.push(()=>bs.forEach((b,j)=>b.setAttribute('aria-pressed',String((o[k]||0)===j))))};
  const tgl=(bx,lb,o,k,grp,ck)=>{const b=document.createElement('button');b.style.cssText='flex:1';b.onclick=()=>{o[k]=!o[k];if(o[k]){if(ck)ck.on=true;if(grp)grp.on=true}ch()};row(bx,lb,b);ds.push(()=>{b.textContent=(o[k]?'☑ ':'☐ ')+lb;b.setAttribute('aria-pressed',String(!!o[k]))})};
  /* 項目の見出し(チェック+名前)。中のスライダーは下に並べる */
  const item=(bx,lb,o,grp,note)=>{const r=document.createElement('div');r.className='r fxh';r.style.cssText='margin-top:4px;border-top:1px solid var(--line);padding-top:4px';const c=cbx(o,grp);const l=document.createElement('b');l.textContent=lb;l.style.cssText='font-size:13px;flex:1';r.append(c,l);if(note){const n=document.createElement('span');n.textContent=note;n.style.cssText='width:auto;color:var(--muted);font-size:11px';r.appendChild(n)}bx.appendChild(r);return r};
  const pc=x=>Math.round(x)+'%',sg=x=>(x>0?'+':'')+Math.round(x);
  const D=FXL_D;
  const M=_M.insDlg('FX',M=>({secs:[
    {t:'クリップ全体',on:()=>F.k!==100||F.fi>0||F.fo>0,build:bx=>{sl(bx,'全体の強さ',F,'k',0,100,1,pc);sl(bx,'フェードイン',F,'fi',0,5,0.1,x=>x?x.toFixed(1)+'秒':'なし');sl(bx,'フェードアウト',F,'fo',0,5,0.1,x=>x?x.toFixed(1)+'秒':'なし')}},
    {t:'画像調整',on:()=>F.adj.on,build:bx=>{const a=F.adj;
      const rr=document.createElement('div');rr.className='r';const all=document.createElement('button');all.textContent='全部リセット';all.style.cssText='flex:1';all.onclick=()=>{const on=a.on;_M.pushHist();F.adj=fxClone(D.adj);F.adj.on=on;_M.renderPreview();fxIns(it)};rr.appendChild(all);bx.appendChild(rr);
      item(bx,'明るさ',a.br,a);sl(bx,'明るさ',a.br,'v',-100,100,1,sg,a,a.br);
      item(bx,'コントラスト',a.ct,a);sl(bx,'コントラスト',a.ct,'v',-100,100,1,sg,a,a.ct);
      item(bx,'ハイライト',a.hl,a,'明るい所だけ');sl(bx,'ハイライト',a.hl,'v',-100,100,1,sg,a,a.hl);
      item(bx,'シャドウ',a.sd,a,'暗い所だけ');sl(bx,'シャドウ',a.sd,'v',-100,100,1,sg,a,a.sd);
      item(bx,'彩度',a.sa,a);sl(bx,'彩度',a.sa,'v',-100,100,1,sg,a,a.sa);
      item(bx,'自然な彩度',a.vb,a,'薄い色だけ濃く');sl(bx,'自然な彩度',a.vb,'v',-100,100,1,sg,a,a.vb);
      item(bx,'色相',a.hu,a,'色味をずらす');sl(bx,'色相',a.hu,'v',-180,180,1,x=>sg(x)+'°',a,a.hu);
      item(bx,'ホワイトバランス',a.wb,a);sl(bx,'色温度 青↔橙',a.wb,'t',-100,100,1,sg,a,a.wb);sl(bx,'色かぶり 緑↔桃',a.wb,'g',-100,100,1,sg,a,a.wb);
      {const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent='';const b=document.createElement('button');b.textContent='スポイト（画面の白い所をタップ）';b.style.cssText='flex:1';b.onclick=()=>fxPick(it,a,ch);r.append(l,b);bx.appendChild(r)}
      item(bx,'ぼかし',a.bl,a);sl(bx,'強さ',a.bl,'v',0,100,1,pc,a,a.bl);seg(bx,'種類',a.bl,'m',['普通','横に流れる','放射状'],a,a.bl);
      item(bx,'ビネット',a.vg,a,'周辺減光');sl(bx,'強さ',a.vg,'v',0,100,1,pc,a,a.vg);sl(bx,'広さ',a.vg,'r',0,100,1,pc,a,a.vg);sl(bx,'境界のぼかし',a.vg,'f',0,100,1,pc,a,a.vg);seg(bx,'色',a.vg,'c',['黒','白'],a,a.vg);seg(bx,'形',a.vg,'s',['楕円','真円'],a,a.vg);
      {const r=item(bx,'シャープ',a.sh,a,'次の版で使えます');r.style.opacity='.45';r.querySelector('.fxck').disabled=true}
      {const r=item(bx,'ノイズ除去',a.nr,a,'次の版で使えます');r.style.opacity='.45';r.querySelector('.fxck').disabled=true}}},
    {t:'モザイク',on:()=>F.mos.on,build:bx=>{const o=F.mos;item(bx,'モザイクを使う',o);sl(bx,'マスの大きさ',o,'sz',1,100,1,pc,o);seg(bx,'形',o,'sh',['四角','丸ドット'],o)}},
    {t:'画面揺れ',on:()=>F.shk.on,build:bx=>{const o=F.shk;item(bx,'画面揺れを使う',o);seg(bx,'揺れ方',o,'m',['ランダム','縦','横','ドン'],o);sl(bx,'強さ',o,'v',0,100,1,pc,o);sl(bx,'速さ',o,'sp',0,100,1,pc,o);tgl(bx,'回転も揺らす',o,'rot',o);tgl(bx,'だんだん収まる',o,'dec',o)}},
    {t:'白黒',on:()=>F.bw.on,build:bx=>{const o=F.bw;item(bx,'白黒を使う',o);sl(bx,'強さ',o,'v',0,100,1,pc,o);seg(bx,'仕上がり',o,'m',['ノーマル','ハイコン','やわらか'],o);tgl(bx,'赤だけ残す',o,'red',o)}},
    {t:'シネマ',on:()=>F.cine.on,build:bx=>{const o=F.cine;item(bx,'シネマを使う',o,null,'上下の黒帯・映画っぽい色');sl(bx,'強さ',o,'v',0,100,1,pc,o)}},
    {t:'フィルムノイズ',on:()=>F.film.on,build:bx=>{const o=F.film;item(bx,'フィルムノイズを使う',o,null,'ざらつき・傷・ちらつき');sl(bx,'強さ',o,'v',0,100,1,pc,o)}},
    {t:'ノイズ',on:()=>F.nz.on,build:bx=>{const o=F.nz;item(bx,'ノイズを使う',o,null,'細かい砂嵐');sl(bx,'強さ',o,'v',0,100,1,pc,o)}}
  ]}),{tab:0,open:-1});
  /* 見出しにチェックボックス(押すと適用する/しない。開閉はそのまま) */
  const G=[null,F.adj,F.mos,F.shk,F.bw,F.cine,F.film,F.nz];M.w.querySelectorAll('.sh').forEach((h,k)=>{const o=G[k];if(!o)return;const c=cbx(o,null,';height:24px;margin-left:-2px');h.insertBefore(c,h.firstChild)});
  /* 一番上: テンプレート */
  {const top=document.createElement('div');top.style.cssText='padding:6px 8px 0;display:flex;flex-direction:column;gap:6px';
    const r1=document.createElement('div');r1.className='r';const l1=document.createElement('span');l1.textContent='テンプレート';l1.style.width='auto';const se=document.createElement('select');se.id='fxTplSel';se.style.cssText='flex:1;min-width:0;height:30px;font-size:13px;background:var(--btn);color:var(--fg);border:1px solid var(--btnl);border-radius:6px';
    const T=fxTpls();[['','なし'],...Object.keys(T).map(n=>[n,n])].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;se.appendChild(o)});se.value=F.tn&&T[F.tn]?F.tn:'';
    se.onchange=()=>{if(!_M.items.includes(it))return;_M.pushHist();const n=se.value,T2=fxTpls();it.fxl=fxFill(n&&T2[n]?fxClone(T2[n]):{},FXL_D);it.fxl.tn=n&&T2[n]?n:'';it.text=fxName(it);_M.renderLanes();_M.renderPreview();fxIns(it)};
    const del=document.createElement('button');del.textContent='削除';del.hidden=!se.value;del.onclick=()=>{const n=se.value;if(!n)return;_M.cdlg('テンプレート「'+n+'」を削除しますか?',[['削除する',()=>{const T2=fxTpls();delete T2[n];fxTplPut(T2);if(F.tn===n)F.tn='';fxIns(it)}],['×']])};
    r1.append(l1,se,del);
    const r2=document.createElement('div');r2.className='r';const nm=document.createElement('input');nm.type='text';nm.id='fxTplName';nm.placeholder='テンプレート名';nm.value=F.tn||'';nm.style.cssText='flex:1;min-width:0;height:30px;font-size:16px;background:var(--bg);color:var(--fg);border:1px solid var(--btnl);border-radius:6px;padding:0 6px';
    const sv=document.createElement('button');sv.textContent='テンプレート保存';sv.onclick=()=>{const n=nm.value.trim();if(!n){_M.flashSel('テンプレート名を入れてください');nm.focus();return}const T2=fxTpls(),o=fxClone(F);o.tn=n;T2[n]=o;if(!fxTplPut(T2)){_M.flashSel('保存できませんでした');return}F.tn=n;it.text=fxName(it);_M.renderLanes();_M.flashSel('テンプレート「'+n+'」を保存しました');fxIns(it)};
    r2.append(nm,sv);top.append(r1,r2);M.w.insertBefore(top,M.w.children[1])}
  refr();M.upd&&M.upd();return M}
/* ホワイトバランスのスポイト: 次に再生画面をタップした所を白にする */
function fxPick(it,a,ch){const pcv=_M.$('pc');_M.flashSel('再生画面の白いはずの所をタップしてください');const f=e=>{e.preventDefault();e.stopPropagation();pcv.removeEventListener('pointerdown',f,true);
  const r=pcv.getBoundingClientRect(),x=Math.round((e.clientX-r.left)/r.width*pcv.width),y=Math.round((e.clientY-r.top)/r.height*pcv.height);
  const old=a.wb.on;a.wb.on=false;_M.renderPreview();const d=pcv.getContext('2d').getImageData(Math.max(0,x-2),Math.max(0,y-2),5,5).data;let R=0,G=0,B=0;for(let i=0;i<d.length;i+=4){R+=d[i];G+=d[i+1];B+=d[i+2]}
  const av=(R+G+B)/3||1;a.wb.on=true;a.on=true;a.wb.t=Math.max(-100,Math.min(100,Math.round((B-R)/av*250)));a.wb.g=Math.max(-100,Math.min(100,Math.round((G-(R+B)/2)/av*330)));ch();_M.flashSel('ホワイトバランスを合わせました')};
  pcv.addEventListener('pointerdown',f,true)}
/* 元の場所で動く文(本体が _fx.$run() で呼ぶ) */
function $run(){
window.fxTpls=fxTpls;
window.btnLayApply=btnLayApply;
(()=>{let tm=0,btn=null,sx=0,sy=0,drag=false,eat=false,mvd=false;
  const rowsEl=()=>BLR.map(id=>document.getElementById(id)).filter(Boolean);
  const save=()=>{const L=blGet();BLR.forEach(id=>{const r=document.getElementById(id);if(r)L.o[id]=[...r.children].filter(b=>b.tagName==='BUTTON'&&b.id!=='t_scAdd').map(blKey)});blPut(L)};
  const end=()=>{clearTimeout(tm);if(drag){drag=false;eat=true;setTimeout(()=>{eat=false},400);if(btn)btn.classList.remove('blDrag');document.body.classList.remove('bldrag');save();btnLayApply();/* v970: 下の段のアイコンを長押しして動かさずに離す=戻す・外すの窓 */if(btn&&!mvd&&btn.classList.contains('tzI')&&window.tzBotMenu){const q=btn.dataset.id.slice(3);setTimeout(()=>window.tzBotMenu(q),0)}}btn=null};
  const move=(x,y)=>{const rs=rowsEl();if(!rs.length)return;/* v824: 入れるのは決まった段だけ */let best=document.getElementById(blRow(btn));if(!best)return;
    const q=best.getBoundingClientRect();if(best.scrollWidth>best.clientWidth){if(x<q.left+28)best.scrollLeft-=8;else if(x>q.right-28)best.scrollLeft+=8}
    const sib=[...best.children].filter(b=>b.tagName==='BUTTON'&&b!==btn&&b.id!=='t_scAdd');let ref=null;for(const b of sib){const c=b.getBoundingClientRect();if(x<c.left+c.width/2&&(Math.abs(y-(c.top+c.height/2))<c.height||best.id==='t_scR'||true)){ref=b;break}}
    if(!ref)ref=best.querySelector('#t_scAdd');
    if(btn.parentElement!==best||btn.nextElementSibling!==ref)best.insertBefore(btn,ref||null)};
  document.addEventListener('pointerdown',e=>{if(document.body.classList.contains('blay'))return;const b=e.target.closest&&e.target.closest('#t_fold button,#t_scR button');if(!b||b.id==='t_scAdd'||b.disabled)return;
    btn=b;sx=e.clientX;sy=e.clientY;drag=false;mvd=false;clearTimeout(tm);if(b.classList.contains('scB'))e.stopImmediatePropagation();
    tm=setTimeout(()=>{drag=true;b.classList.add('blDrag');document.body.classList.add('bldrag');try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}},450)},true);
  document.addEventListener('pointermove',e=>{if(!btn)return;if(drag){e.preventDefault();if(Math.hypot(e.clientX-sx,e.clientY-sy)>10)mvd=true;move(e.clientX,e.clientY)}else if(Math.hypot(e.clientX-sx,e.clientY-sy)>10){clearTimeout(tm);btn=null}},true);
  document.addEventListener('touchmove',e=>{if(drag)e.preventDefault()},{passive:false,capture:true});
  ['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,end,true));
  document.addEventListener('contextmenu',e=>{if(btn||drag)e.preventDefault()},true);
  document.addEventListener('click',e=>{if(eat){e.preventDefault();e.stopImmediatePropagation()}},true);
})();
}
return{btnLayApply,btnLayOpen,fxAddMenu,fxApply,fxClone,fxIns,$run}};
