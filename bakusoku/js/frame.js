/* v1090: 部品分け 本体から切り出し — 棒人間と1コマの描き方(drawFrame)(tools/extract-part.js で作った)。
   window.BKFrame(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKFrame=function(_M){
const SBG=[0,0.7,1.4,2.6,4,6];/* 地面の速さ(棒人間の高さ/秒) 座る・歩く・ジョギング・全力・汗・チャリ */
const sbTier=K=>K<=1?0:K<=10?1:K<=50?2:K<=100?3:K<=500?4:5;
/* 絵のタッチ(10種): lw=線の太さ倍 jit=手描きのゆらぎ hose=手足を曲線に dbl=鉛筆の重ね線 brush=筆の強弱 dot=手足の先に丸 ol=黒いふち chalk=チョーク hd=頭の大きさ */
const SBT=[{n:'細線'},{n:'太め丸線',lw:1.8},{n:'手描きゆらぎ',lw:1.3,jit:1},{n:'ふにゃふにゃ',lw:1.6,hose:1},{n:'ちびキャラ',lw:1.6,hose:1,hd:1.6},{n:'鉛筆',lw:0.8,dbl:1,jit:0.6},{n:'筆ペン',lw:2.2,brush:1,hose:1},{n:'まる手足',lw:1.6,hose:1,dot:1},{n:'黒ふち',lw:1.7,hose:1,ol:1},{n:'チョーク',lw:1.5,chalk:1,jit:0.8}];
let SBS=SBT[0];
function sbFig(g,u,tier,t){const st=SBS,sd0=Math.floor(t*6);let nseg=0;
  const ln=(a,b,c,d,q)=>{if(st.brush){const dx=c-a,dy=d-b,l=Math.hypot(dx,dy)||1e-4,nx=-dy/l,ny=dx/l,w=g.lineWidth/u*0.9,mx=q?q[0]:(a+c)/2,my=q?q[1]:(b+d)/2;
      g.beginPath();g.moveTo(a*u,b*u);g.quadraticCurveTo((mx+nx*w)*u,(my+ny*w)*u,c*u,d*u);g.quadraticCurveTo((mx-nx*w*0.6)*u,(my-ny*w*0.6)*u,a*u,b*u);g.fill();return}
    const pass=k=>{const o=k?(k*0.01):0,jx=st.jit?Math.sin((nseg*7.1+sd0*1.3+k)*12.9898)*0.025*st.jit:0,jy=st.jit?Math.cos((nseg*3.7+sd0*0.7+k)*78.233)*0.025*st.jit:0;
      g.beginPath();g.moveTo((a+o)*u,(b-o)*u);const mx=(q?q[0]:(a+c)/2)+jx,my=(q?q[1]:(b+d)/2)+jy;if(q||st.jit)g.quadraticCurveTo(mx*u,my*u,(c+o)*u,(d-o)*u);else g.lineTo((c+o)*u,(d-o)*u);g.stroke()};
    nseg++;pass(0);if(st.dbl){const w=g.lineWidth,al=g.globalAlpha;g.lineWidth=w*0.7;g.globalAlpha=al*0.6;pass(1);pass(-1.3);g.lineWidth=w;g.globalAlpha=al}};
  const L=(a,b,c,d)=>ln(a,b,c,d,null);
  const C=(x,y,r)=>{g.beginPath();g.arc(x*u,y*u,r*u,0,Math.PI*2);g.stroke();if(st.dbl){const al=g.globalAlpha;g.globalAlpha=al*0.6;g.beginPath();g.arc((x+0.01)*u,(y-0.008)*u,r*u*1.04,0,Math.PI*2);g.stroke();g.globalAlpha=al}};
  /* 骨2本: hose=膝を通る曲線1本 */const two=(ax,ay,kx,ky,fx,fy)=>{if(st.hose){ln(ax,ay,fx,fy,[2*kx-(ax+fx)/2,2*ky-(ay+fy)/2])}else{L(ax,ay,kx,ky);L(kx,ky,fx,fy)}if(st.dot){g.beginPath();g.arc(fx*u,fy*u,g.lineWidth*0.9,0,Math.PI*2);g.fill()}};
  const P=(x,y,a,l)=>[x+Math.sin(a)*l,y+Math.cos(a)*l];/* 角度a=真下から前(右)へ回す */
  const limb=(x,y,a1,a2,l1,l2)=>{const k=P(x,y,a1,l1),f=P(k[0],k[1],a2,l2);two(x,y,k[0],k[1],f[0],f[1]);return f};
  /* 2本の骨で a→b を結ぶ(膝/肘は sd 側に曲がる: 1=前 -1=後ろ) */
  const ik=(ax,ay,bx,by,l1,l2,sd)=>{const dx=bx-ax,dy=by-ay,d=Math.max(1e-4,Math.min(l1+l2-1e-4,Math.hypot(dx,dy))),c=(l1*l1+d*d-l2*l2)/(2*l1*d),h=Math.sqrt(Math.max(0,1-c*c))*l1,ux=dx/Math.hypot(dx,dy),uy=dy/Math.hypot(dx,dy);
    let kx=ax+ux*c*l1-uy*h,ky=ay+uy*c*l1+ux*h;if((kx-(ax+bx)/2)*sd<0){kx=ax+ux*c*l1+uy*h;ky=ay+uy*c*l1-ux*h}two(ax,ay,kx,ky,bx,by)};
  const head=(x,y)=>C(x,y,0.13*(st.hd||1));
  if(tier===0){/* 座って後ろに手をつき、足を軽くパタパタ */const w=k=>Math.sin(t*2*Math.PI*1.2+k*Math.PI)*0.22;
    const hp=[-0.02,-0.06],sh=[-0.24,-0.5];L(hp[0],hp[1],sh[0],sh[1]);head(sh[0]-0.07,sh[1]-0.17);
    ik(sh[0],sh[1],-0.46,0,0.2,0.19,-1);ik(sh[0]+0.02,sh[1]+0.02,-0.4,0,0.2,0.19,-1);/* 腕は後ろの地面へ */
    for(const k of[0,1]){const th=2.05-k*0.12,kn=P(hp[0],hp[1],th,0.27);const f=P(kn[0],kn[1],0.75+w(k),0.27);two(hp[0],hp[1],kn[0],kn[1],f[0],f[1])}return}
  if(tier===5){/* チャリで全力疾走 */const sp=t*2*Math.PI*3.4,R=0.21,bx=-0.36,fx=0.4,wy=-R;
    [bx,fx].forEach(x=>{C(x,wy,R);for(let k=0;k<3;k++){const a=sp*1.4+k*Math.PI/3;L(x-Math.cos(a)*R,wy-Math.sin(a)*R,x+Math.cos(a)*R,wy+Math.sin(a)*R)}});
    const cr=[0,wy],seat=[-0.13,-0.52],hb=[0.3,-0.6];L(bx,wy,cr[0],cr[1]);L(cr[0],cr[1],seat[0],seat[1]);L(seat[0],seat[1],bx,wy);L(seat[0],seat[1],hb[0]-0.03,hb[1]+0.06);L(cr[0],cr[1],hb[0]-0.03,hb[1]+0.06);L(hb[0]-0.03,hb[1]+0.06,fx,wy);L(hb[0]-0.06,hb[1],hb[0]+0.06,hb[1]);L(seat[0]-0.06,seat[1],seat[0]+0.05,seat[1]);
    const hp=[seat[0],seat[1]-0.03],sh=[0.14,-0.88];L(hp[0],hp[1],sh[0],sh[1]);head(sh[0]+0.13,sh[1]-0.08);
    ik(sh[0],sh[1],hb[0],hb[1],0.19,0.17,-1);
    for(const o of[Math.PI,0]){const a=sp+o,pd=[cr[0]+Math.cos(a)*0.11,cr[1]+Math.sin(a)*0.11];ik(hp[0],hp[1],pd[0],pd[1],0.27,0.27,1);L(pd[0]-0.04,pd[1],pd[0]+0.04,pd[1])}
    for(let k=0;k<3;k++){const y=-0.3-k*0.22,o=(t*4+k*0.37)%1;L(-0.95-o*0.15,y,-0.68-o*0.15,y)}/* 風の線 */
    sbSweat(g,u,t,sh[0]+0.13,sh[1]-0.08);return}
  /* 歩く・ジョギング・全力疾走・汗だく */
  const f=[0,1.0,2.4,3.3,5.2][tier],A=[0,0.42,0.7,1.0,1.05][tier],lean=[0,0.04,0.14,0.3,0.34][tier],ph=t*2*Math.PI*f;
  const bob=Math.abs(Math.sin(ph))*(tier===1?0.015:0.05),air=tier>=2?0.03:0;
  const hp=[0,-0.55-bob-air],sh=[hp[0]+Math.sin(lean)*0.34,hp[1]-Math.cos(lean)*0.34];L(hp[0],hp[1],sh[0],sh[1]);head(sh[0]+Math.sin(lean)*0.16,sh[1]-Math.cos(lean)*0.16);
  for(const o of[0,Math.PI]){const s=Math.sin(ph+o),c=Math.cos(ph+o);
    const th=A*s,bend=tier===1?0.15+0.5*Math.max(0,c):0.3+1.6*A*Math.max(0,c);limb(hp[0],hp[1],th,th-bend,0.28,0.28);
    const ua=-A*s*1.0+lean*0.5,eb=tier===1?0.35:1.7;limb(sh[0],sh[1]+0.02,ua,ua+eb,0.19,0.18)}
  if(tier===4)sbSweat(g,u,t,sh[0]+Math.sin(lean)*0.16,sh[1]-Math.cos(lean)*0.16)}
/* 汗(ダクダク): 頭から後ろへ飛ぶ雫 */
function sbSweat(g,u,t,x,y){for(let k=0;k<6;k++){const p=(t*1.8+k/6)%1,dx=-0.15-p*(0.35+k%3*0.08),dy=-0.12+(k%2)*0.08+p*p*0.45;
  const X=(x+dx)*u,Y=(y+dy)*u,r=0.035*u*(1-p*0.4);g.beginPath();g.moveTo(X,Y-r*1.8);g.quadraticCurveTo(X+r,Y,X,Y+r);g.quadraticCurveTo(X-r,Y,X,Y-r*1.8);g.stroke()}}
let sbOC=null;
function sbDraw(g,W,H,K,t,o){o=o||{};/* v623: 不透明度は別のキャンバスに描いてから重ねる(線の重なりが濃くならない) */const op=o.op==null?100:o.op;if(op<=0)return;
  if(op<100){if(!sbOC)sbOC=document.createElement('canvas');if(sbOC.width!==W||sbOC.height!==H){sbOC.width=W;sbOC.height=H}const c=sbOC.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);sbDraw(c,W,H,K,t,Object.assign({},o,{op:100}));g.save();g.globalAlpha=op/100;g.drawImage(sbOC,0,0);g.restore();return}
  const col=o.col||'#fff',sw=+o.sw||0,scol=o.scol||'#000';
  const sz=o.sz||1,sh=o.sh==null?50:o.sh,tier=sbTier(K),u=Math.min(W,H)*0.2*sz,m=Math.min(W,H)*0.04;
  const gx=W-m-u*1.0+W*(+o.px||0)/100,gy=H-m+H*(+o.py||0)/100;g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle=col;g.fillStyle=col;g.lineWidth=Math.max(1.5,u*0.035);
  if(sh>0){g.shadowColor='rgba(0,0,0,'+Math.min(1,sh/100)+')';g.shadowBlur=u*0.08;g.shadowOffsetX=u*0.02;g.shadowOffsetY=u*0.02}
  /* 地面: 線と流れる小石 */g.translate(gx,gy);const ground=()=>{g.beginPath();g.moveTo(-u*0.95,0);g.lineTo(u*0.95,0);g.stroke();
  const off=(t*SBG[tier])%0.5;for(let k=-1;k<5;k++){const x=0.95-(k*0.5+off+0.5)%2.0;if(x<-0.95||x>0.95)continue;g.beginPath();g.moveTo(x*u,u*0.07);g.lineTo((x+0.12)*u,u*0.07);g.stroke();g.beginPath();g.arc((x+0.3)*u,u*0.04,u*0.012+(g.strokeStyle===col?0:u*0.006*sw),0,Math.PI*2);g.fill()}};
  /* v623: ストローク(ふち)は先に太く描く */const SW=u*0.012*sw;if(sw>0){g.save();g.strokeStyle=scol;g.fillStyle=scol;g.lineWidth+=SW;ground();g.restore()}ground();
  SBS=SBT[o.ts==null?9:o.ts|0]||SBT[9];/* 初期=チョーク */g.lineWidth=Math.max(1.5,u*0.035*(SBS.lw||1));if(SBS.chalk){g.setLineDash([u*0.05,u*0.018]);g.globalAlpha=0.92}
  if(sw>0){g.save();g.shadowColor='transparent';g.setLineDash([]);g.globalAlpha=1;g.strokeStyle=scol;g.fillStyle=scol;g.lineWidth+=SW;sbFig(g,u,tier,t);g.restore()}
  if(SBS.ol){g.save();g.shadowColor='transparent';g.strokeStyle='#000';g.fillStyle='#000';g.lineWidth*=2.3;sbFig(g,u,tier,t);g.restore()}
  sbFig(g,u,tier,t);g.restore();
  if(K!==1){const tx=(Number.isInteger(K)?K:+K.toFixed(2))+'倍速',fs=Math.round(u*0.3);g.save();g.font='900 '+fs+'px sans-serif';g.textAlign='right';g.textBaseline='alphabetic';g.lineJoin='round';
    /* v600: 縁どりなし(白い文字だけ。シャドウは設定どおり) */if(sh>0){g.shadowColor='rgba(0,0,0,'+Math.min(1,sh/100)+')';g.shadowBlur=u*0.08;g.shadowOffsetX=u*0.02;g.shadowOffsetY=u*0.02}if(sw>0){g.save();g.shadowColor='transparent';g.strokeStyle=scol;g.lineWidth=SW*1.6;g.strokeText(tx,gx-u*1.05,gy-u*0.08);g.restore()}g.fillStyle=col;g.fillText(tx,gx-u*1.05,gy-u*0.08);g.restore()}}
/* 今の時間のクリップに速度表記が入っていれば描く(プレビュー・書き出し共通) */
function sbOver(g,W,H,t){if(t>=_M.segSum()-0.001)return;const it=_M.items.find(o=>o.lane===10&&t>=o.start&&t<o.end);if(!it)return;const L=_M.locate(t),s=L&&_M.segs[L.i];if(!s||!s.clip)return;sbDraw(g,W,H,_M.spdOf(s),t,it.sb||{})}
/* インスペクタ「速度」の中: □アニメーション ▼(大きさ・シャドウ) */
function sbUI(box,tg,M,only){let pushed=false;const g0=()=>{const l=tg();return(l[0]&&l[0].fx&&l[0].fx.sb)||{}};
  const put=(k,v)=>{if(!pushed){pushed=true;_M.segHist()}tg().forEach(o=>{o.fx=_M.fxC(o.fx)||{};const x=Object.assign({sz:1,sh:50},o.fx.sb||{});x[k]=v;o.fx.sb=x;if(!x.on&&x.sz===1&&x.sh===50)delete o.fx.sb;if(!Object.keys(o.fx).length)delete o.fx});draw();_M.renderPreview();M.upd&&M.upd()};
  const r=document.createElement('div');r.className='r';const lb=document.createElement('span');lb.textContent='速度表記';
  const tg0=tg,corn=()=>{const l=tg0(),c=l[0]&&l[0].cn;return c==null||!_M.corners.length?l:_M.segs.filter(q=>q.clip&&q.cn===c)};
  const onT=v=>{const keep=tg;tg=corn;put('on',v);tg=keep;_M.renderLanes()};
  const cb=M.btn('',()=>{const v=!g0().on;if(v&&!_M.segs.some(_M.sbOnS))_M.cdlg('レーンを追加します',[['はい',()=>onT(true)],['×']]);else onT(v)},'flex:1');const ar=M.btn('▼',()=>{pn.hidden=!pn.hidden;ar.textContent=pn.hidden?'▼':'▲'},'flex:none;min-width:44px');ar.setAttribute('aria-label','速度表記の大きさ・シャドウ');
  r.append(lb,cb,ar);if(!only)box.appendChild(r);
  const pn=document.createElement('div');pn.hidden=!only;pn.style.cssText='border:1px solid var(--line);border-radius:8px;padding:4px 6px;margin:2px 0 4px';box.appendChild(pn);
  const sl=(t,k,mn,mx,st,fm)=>{const q=document.createElement('div');q.className='r';const l=document.createElement('span');l.textContent=t;const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;const v=document.createElement('div');v.className='v';
    i.oninput=()=>put(k,+i.value);q.append(l,i,v);pn.appendChild(q);return()=>{const x=g0()[k];const y=x==null?(k==='sz'?1:50):x;if(document.activeElement!==i)i.value=y;v.textContent=fm(y)}};
  const ds=[sl('大きさ','sz',0.1,2,0.05,x=>Math.round(x*100)+'%'),sl('シャドウ','sh',0,100,1,x=>x?Math.round(x)+'%':'オフ')];
  function draw(){const on=!!g0().on;cb.textContent=(on?'☑':'☐')+' アニメーション';cb.setAttribute('aria-pressed',String(on));ds.forEach(f=>f())}draw()}
function drawFrame(g,W,H,vid,t){
  /* v987: ムーブのズームアウト中は、中身(動画＋字幕だけ)を裏に描いて小さくする。見出し・CHロゴ・タイムラインのエフェクトなどは出さない */if(!drawFrame._in&&!drawFrame._ov&&window.subMvOut){const MO=window.subMvOut(t);if(MO){let C=drawFrame._oc;if(!C)C=drawFrame._oc=document.createElement('canvas');if(C.width!==W||C.height!==H){C.width=W;C.height=H}const cg=C.getContext('2d');cg.setTransform(1,0,0,1,0,0);cg.globalAlpha=1;cg.filter='none';cg.globalCompositeOperation='source-over';drawFrame._in=1;try{drawFrame(cg,W,H,vid,t)}finally{drawFrame._in=0}window.mvOutPaint(g,C,W,H,MO,t);return}}
  const OUT=!!drawFrame._in,OV=!!drawFrame._ov;/* v1059: OV=字幕ページ用。CH・見出し(レーン1・2)だけを透明なキャンバスに描く */
  if(!OV){g.fillStyle='#000';g.fillRect(0,0,W,H);
  try{const vw=vid.videoWidth,vh=vid.videoHeight;
    if(vw&&vh&&t<_M.segSum()-0.001&&_M.isVidAt(t)){const L0=_M.locate(t),s0=_M.segs[L0.i],sv=_M.segVt(s0,s0.start+(t-L0.off)*_M.spdOf(s0)),tc=_M.tltCol(),fa=_M.vFadeAt(t);/* v664: 動画のフェード(黒から/黒へ) */g.globalAlpha=fa;/* v980: 字幕ページのムーブ(元の動画だけを拡大・移動) */const mz=window.subMvAt&&window.subMvAt(t);if(mz){g.save();g.translate(mz.px*W,mz.py*H);g.scale(mz.s,mz.s);g.translate(-mz.px*W,-mz.py*H)}try{/* v395: ズーム・回転だけの時は、テンプレートの色も使う */_M.vDraw(g,W,H,vid,vw,vh,sv&&tc&&Object.keys(sv).every(k=>_M.VTF.includes(k))?{...tc,...sv}:sv||tc)}finally{if(mz)g.restore()}g.globalAlpha=1}}catch(e){g.globalAlpha=1}
  /* v652: NOT FOUND の所は赤い✕ */try{const L=_M.locate(t),q=L&&_M.segs[L.i];if(q&&q.nf){g.save();g.strokeStyle='#ff2d3d';g.lineWidth=Math.max(6,W*0.012);const m=Math.min(W,H)*0.28;g.beginPath();g.moveTo(W/2-m,H/2-m);g.lineTo(W/2+m,H/2+m);g.moveTo(W/2+m,H/2-m);g.lineTo(W/2-m,H/2+m);g.stroke();g.fillStyle='#ff2d3d';g.font='bold '+Math.round(H*0.08)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('NOT FOUND',W/2,H/2+m+H*0.08);g.font=Math.round(H*0.04)+'px sans-serif';g.fillText(String(q.nf.c&&q.nf.c.name||''),W/2,H/2+m+H*0.15);g.restore()}}catch(e){}
  /* v412: 上の動画レーン(8)。下の動画の上に重ねる */if(!OUT)try{_M.ovDraw(g,W,H,t)}catch(e){}
  /* v749: 一時停止(空白 q.fz={u:静止画,t:元の時刻,k:元の動画})。前の動画と同じ見た目(切り抜き・色)で静止画を描く */try{const L=_M.locate(t),q=L&&_M.segs[L.i];if(q&&!q.clip&&q.fz){const im=_M.fzImg(q.fz.u);if(im){const p0=_M.segs[L.i-1],p=p0&&p0.clip&&p0.clip.key===q.fz.k?p0:_M.segs.find(z=>z.clip&&z.clip.key===q.fz.k&&Math.abs(z.end-q.fz.t)<0.05),sv=p?_M.segVt(p,p.end):null,tc=_M.tltCol();_M.vDraw(g,W,H,im,im.naturalWidth,im.naturalHeight,sv&&tc&&Object.keys(sv).every(k=>_M.VTF.includes(k))?{...tc,...sv}:sv||tc)}}}catch(e){}}
  let blankBg=null,blankAt=0;for(const q of _M.segs){const d=_M.segD(q);if(t<blankAt+d){if(q.bg)blankBg=q.bg;break}blankAt+=d}
  if(blankBg&&!OV){g.fillStyle=/^#[0-9a-f]{6}$/i.test(blankBg)?blankBg:'#000000';g.fillRect(0,0,W,H)}
  const u=Math.min(H,W*9/16);
  /* v276: 空白(字幕ページの空白縦/横)の間は、ロゴや他のテロップを出さない */
  const inBk=(()=>{let a=0;for(const q of _M.segs){const d=_M.segD(q);if(t<a+d)return !!q.bk&&!q.fz;a+=d}return false})();/* v749: 一時停止の間はロゴ・テロップを出したまま */
  for(let lane=1;lane<=(OUT?0:OV?2:4);lane++){/* v637: FXは CH・見出しの後、字幕の前にかける */if(lane===3)try{_M.fxApply(g,W,H,t)}catch(e){}for(const it of _M.items){
    if(inBk||(blankBg&&lane!==3))continue;
    if(it.lane!==lane||!_M.itOn(it,t))continue;
    if(lane===2&&(_M.hdEdOn()||_M.hdPvOn()))continue;/* v846: テロップ作成中は作っている物だけ出す */
    /* v759: 四隅のフェード・ディゾルブ。薄い時は裏に描いてから重ねる */const fk=_M.itK(it,t);if(fk<=0.001)continue;const gq=fk<0.999?_M.itLay(W,H):g,tq=Math.max(it.start,Math.min(it.end-1e-4,t));
    try{const g=gq,t=tq;
    /* v540: 再生画面のスワイプ・ピンチで動かした位置と大きさ(画面の中心を基準に拡大して、ずらす。動画のピンチと同じ式) */const xf=it.zm||it.px||it.py;if(xf){g.save();g.translate(W/2+(it.px||0)*W,H/2+(it.py||0)*H);g.scale(it.zm||1,it.zm||1);g.translate(-W/2,-H/2)}
    try{
    if(lane===1){const R=_M.chRun(t);if(R===false)continue;const CS=_M.chFor(_M.PT,_M.chSt(it.chStyle?it:_M.PT));if(!R){_M.chDraw(g,W,H,u,it.text,t-it.start,CS,_M.aIn(it)?t-it.start:99,_M.aOut(it)?it.end-t:99);continue}
      const a=Math.max(it.start,R.a),b=Math.min(it.end,R.b);_M.chDraw(g,W,H,u,it.text,t-a,CS,(_M.aIn(it)||R.a>it.start+1e-3)?t-a:99,(_M.aOut(it)||R.b<it.end-1e-3)?b-t:99)}
    else if(lane===2){/* v846: 自分で作ったテロップ */const HT=_M.hdOf(it);if(HT)_M.hdDraw(g,W,H,u,HT,it.hdT,t-it.start,it.end-t,it);/* v1057: 自分で作ったテロップはどのクリップも出る時・消える時の動きを付ける(1つ目のクリップの出る時だけだった) */else _M.telopPoint(g,W,H,u,it.text,_M.PT,_M.aIn(it)?t-it.start:99,_M.aOut(it)?it.end-t:99)}
    else if(lane===3){if(it.bold)_M.bigText(g,W,H,u,{...it,style:it.bstyle||'setsumei_yoko'},t-it.start,it.end-t);else _M.subtitle(g,W,H,u,it.text,t-it.start,it.end-t,it.sk&&_M.PT[it.sk]?_M.PT[it.sk]:undefined)}
    else _M.bigText(g,W,H,u,it,t-it.start,it.end-t);
    }finally{if(xf)g.restore()}
    }finally{if(gq!==g)_M.itLayOut(g,gq,fk,W,H)}
  }}
  if(OV)return;
  /* v860: 一覧で選んだテロップの見本 */if(!OUT&&_M.hdPvOn())try{_M.hdDraw(g,W,H,u,window.__hdPv.T,null,99,99)}catch(e){}
  /* v846: 作成中のテロップ */if(!OUT&&_M.hdEdOn())try{const q=_M.hdAnimAt();_M.hdDraw(g,W,H,u,window.__hdEd.T,null,q[0],q[1])}catch(e){}
  /* v227: 字幕ページで作った字幕(き・奥・太・枠)を一番上に */
  if(window.subTLDraw)try{window.subTLDraw(g,W,H,t,_M.segs)}catch(e){}
  /* v597: 速度表記(アニメーション) */if(!OUT&&!inBk&&!blankBg)try{/* v759: フェード */const s10=_M.items.find(o=>o.lane===10&&t>=o.start&&t<o.end),k10=s10?_M.itK(s10,t):1;if(k10<0.999){if(k10>0.001){const c=_M.itLay(W,H);sbOver(c,W,H,t);_M.itLayOut(g,c,k10,W,H)}}else sbOver(g,W,H,t)}catch(e){}
  /* v377: 透かし画像・コーナーのトランジション */if(!OUT)try{_M.tltOver(g,W,H,t,inBk)}catch(e){}
  
}
return{drawFrame}};
