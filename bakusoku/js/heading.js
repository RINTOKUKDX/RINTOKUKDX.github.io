/* v1082: 部品分け 本体から切り出し — 見出しテロップ(組み立て式)(tools/extract-part.js で作った)。
   window.BKHeading(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKHeading=function(_M){
/* v846: 見出しテロップを自分で作る(組み立て式)。
   テンプレートは localStorage 'hdTpls' = {id:テンプレート}。
   見出しの項目は it.hd=テンプレートのid, it.hdT=[段ごとの文字], it.hdS=テンプレートの写し(テンプレートを消しても表示できるように)。
   テンプレートの形: {v:1,id,name,x,y,scale,align,layout('stack'|'side'),gap,pad,rows:[{t,f,sz,c,c2,sw,sc,sh,sp}],deco:{line,box,corner,band,bar,under},anim:{i,o,d}} */
const HD_FONTS=[['gothic','ゴシック'],['serif','明朝'],['shippori','しっぽり明朝'],['dela','極太ゴシック'],['mochiy','ポップ'],['reggae','レゲエ'],['kaisei','デコ明朝'],['mplus','丸ゴシック'],['klee','教科書体'],['yusei','マジック手書き'],['horror','ホラー'],['tsukkomi','ツッコミ'],['utage','しょかきうたげ'],['lanove','ラノベPOP']];
const HD_ROW=o=>({t:'見出し',f:'gothic',sz:64,c:'#ffffff',c2:'',sw:0,sc:'#000000',sh:50,sp:0,...(o||{})});
const HD_DECO={line:{on:0,c:'#ffffff',c2:'',w:3,ext:40,fade:1},box:{on:0,c:'#ffffff',w:3,r:0,fill:0,fc:'#000000',fop:50},corner:{on:0,c:'#ffffff',w:4,len:28,n:4},band:{on:0,c:'#000000',c2:'',op:70,full:0},bar:{on:0,c:'#e53935',w:10},under:{on:0,c:'#ffd400',w:4},ptr:{on:0,c:'#ffffff',w:4,tx:.3,ty:.75,ul:1,dot:1}};
const HD_DN={line:'区切り線',box:'□枠',corner:'L字コーナー',band:'帯（座布団）',bar:'縦線（左）',under:'下線',ptr:'指す線（引き出し線）'};
const HD_AN=[['none','なし'],['fade','フェード'],['slide','スライド'],['zoom','ズーム'],['line','線が伸びる']];
function hdFix(T){T=T||{};const o={v:1,id:T.id||'',name:T.name||'',x:T.x??.06,y:T.y??.66,scale:T.scale??1,align:T.align||'left',layout:T.layout||'stack',gap:T.gap??14,pad:T.pad??22,
  rows:(Array.isArray(T.rows)&&T.rows.length?T.rows:[{}]).slice(0,3).map(r=>HD_ROW(r)),deco:{},anim:{i:'fade',o:'fade',d:.8,...(T.anim||{})}};
  for(const k in HD_DECO)o.deco[k]={...HD_DECO[k],...((T.deco||{})[k]||{})};return o}
const hdClone=T=>JSON.parse(JSON.stringify(T));
const hdAll=()=>{try{return JSON.parse(localStorage.getItem('hdTpls')||'{}')||{}}catch(e){return{}}};
const hdPut=A=>{try{localStorage.setItem('hdTpls',JSON.stringify(A));return true}catch(e){return false}};
const hdGet=id=>{const T=hdAll()[id];return T?hdFix(T):null};
/* 見出しの項目のテンプレート(今のテンプレート→無ければ写し) */
const hdOf=it=>it&&it.hd?(hdGet(it.hd)||(it.hdS?hdFix(it.hdS):null)):null;
/* 用意したテンプレート */
const HD_PRE=[
  ['2段＋区切り線',{rows:[{t:'小見出し',f:'serif',sz:34,c:'#ffd400'},{t:'大見出し',f:'serif',sz:64}],deco:{line:{on:1}}}],
  ['□枠囲み',{rows:[{t:'見出し',sz:60}],deco:{box:{on:1,w:4}}}],
  ['L字コーナー',{rows:[{t:'見出し',f:'serif',sz:60}],pad:26,deco:{corner:{on:1}}}],
  ['帯（座布団）',{rows:[{t:'見出し',sz:58}],deco:{band:{on:1}}}],
  ['左に縦線',{rows:[{t:'見出し',sz:60}],deco:{bar:{on:1}}}],
  ['ニュース風',{rows:[{t:'小見出し',sz:32,c:'#ffd400'},{t:'大見出し',sz:58}],gap:8,deco:{bar:{on:1},band:{on:1,op:80}}}],
  ['下線',{rows:[{t:'見出し',sz:60}],deco:{under:{on:1}}}],
  ['ラベル＋タイトル',{rows:[{t:'第1話',sz:30,c:'#ffd400'},{t:'タイトル',f:'dela',sz:70,sw:6}],gap:6}],
  ['横並び＋縦線',{layout:'side',rows:[{t:'STEP1',sz:44,c:'#ffd400'},{t:'見出し',sz:56}],deco:{line:{on:1,fade:0}}}],
  ['中央・枠＋コーナー',{align:'center',x:.5,rows:[{t:'見出し',f:'serif',sz:60}],pad:28,deco:{box:{on:1,w:2},corner:{on:1,w:5,len:22}}}],
  ['ゴールド',{rows:[{t:'小見出し',f:'serif',sz:34,c:'#ffe9a8',c2:'#b8862b'},{t:'大見出し',f:'serif',sz:66,c:'#fff3c4',c2:'#c9922e',sw:3,sc:'#3a2600'}],deco:{line:{on:1,c:'#f2d27a',c2:'#9c6b1e',fade:0}}}],
  ['手書き風',{rows:[{t:'見出し',f:'yusei',sz:64,sw:6}],deco:{under:{on:1,w:6}}}],
  ['ポップ',{rows:[{t:'見出し',f:'mochiy',sz:60,sw:8,sc:'#ff4f8b'}],deco:{box:{on:1,w:0,r:40,fill:1,fc:'#ffffff',fop:85}}}],
  ['3段',{rows:[{t:'小見出し',sz:30,c:'#9fe3ff'},{t:'大見出し',sz:62},{t:'補足',sz:30}],deco:{line:{on:1}}}],
  ['白抜き（フチ文字）',{rows:[{t:'見出し',f:'dela',sz:68,sw:8}],anim:{i:'zoom',o:'fade'}}],
  ['角丸ラベル',{rows:[{t:'見出し',sz:48,c:'#111111',sh:0}],pad:18,deco:{box:{on:1,w:0,r:999,fill:1,fc:'#ffffff',fop:100}}}],
  /* v847: 画面の一部を指すテロップ */
  ['指す',{x:.42,y:.22,rows:[{t:'ここに注目',sz:52}],anim:{i:'line',o:'fade'},deco:{ptr:{on:1,tx:.2,ty:.62}}}],
  ['指す：黄色＋輪',{x:.45,y:.2,rows:[{t:'ここ！',f:'mochiy',sz:56,c:'#ffd400',sw:6}],anim:{i:'line',o:'fade'},deco:{ptr:{on:1,c:'#ffd400',w:5,tx:.22,ty:.6,dot:2}}}],
  ['指す：枠つき',{x:.5,y:.2,rows:[{t:'ここに注目',sz:46}],anim:{i:'line',o:'fade'},deco:{box:{on:1,w:3},ptr:{on:1,ul:0,tx:.28,ty:.66}}}],
  ['指す：帯つき',{x:.46,y:.2,rows:[{t:'ここに注目',sz:46}],anim:{i:'line',o:'fade'},deco:{band:{on:1,op:75},ptr:{on:1,tx:.22,ty:.64}}}],
  ['指す：2段',{x:.44,y:.16,rows:[{t:'部品名',sz:30,c:'#9fe3ff'},{t:'ここに注目',sz:52}],gap:6,anim:{i:'line',o:'fade'},deco:{ptr:{on:1,tx:.2,ty:.66}}}],
  ['指す：2段＋線',{x:.08,y:.16,rows:[{t:'POINT',sz:30,c:'#ffd400'},{t:'ここに注目',sz:52}],anim:{i:'line',o:'fade'},deco:{line:{on:1},ptr:{on:1,tx:.66,ty:.66,c:'#ffd400'}}}],
  ['指す：赤',{x:.45,y:.22,rows:[{t:'注意',f:'dela',sz:58,c:'#ff3b3b',sw:6,sc:'#ffffff'}],anim:{i:'line',o:'fade'},deco:{ptr:{on:1,c:'#ff3b3b',w:6,tx:.24,ty:.62,dot:2}}}],
  ['指す：手書き',{x:.44,y:.2,rows:[{t:'ここ見て',f:'yusei',sz:58,sw:6}],anim:{i:'line',o:'fade'},deco:{ptr:{on:1,w:5,tx:.22,ty:.62}}}],
  ['指す：3段',{x:.08,y:.12,rows:[{t:'STEP1',sz:28,c:'#ffd400'},{t:'ここに注目',sz:50},{t:'くわしい説明',sz:28}],gap:6,anim:{i:'line',o:'fade'},deco:{bar:{on:1},ptr:{on:1,tx:.62,ty:.7}}}],
  /* v847: その他 */
  ['画面下の帯',{y:.8,rows:[{t:'見出し',sz:52}],deco:{band:{on:1,full:1,op:70}}}],
  ['グラデ帯',{rows:[{t:'見出し',sz:56}],deco:{band:{on:1,c:'#1e3c72',c2:'#7f53ac',op:90}}}],
  ['ピンク帯',{rows:[{t:'見出し',f:'mochiy',sz:54}],deco:{band:{on:1,c:'#ff4f8b',op:95}}}],
  ['吹き出し風',{rows:[{t:'見出し',sz:50,c:'#111111',sh:0}],pad:20,deco:{box:{on:1,w:4,c:'#111111',r:28,fill:1,fc:'#ffffff',fop:100}}}],
  ['警告（赤枠）',{align:'center',x:.5,rows:[{t:'注意',f:'dela',sz:64,c:'#ff3b3b',sw:5,sc:'#ffffff'}],deco:{box:{on:1,w:6,c:'#ff3b3b'}}}],
  ['コーナー対角',{rows:[{t:'見出し',f:'serif',sz:60}],pad:26,deco:{corner:{on:1,n:2,len:40}}}],
  ['シネマ',{align:'center',x:.5,y:.45,rows:[{t:'TITLE',f:'serif',sz:30,c:'#d9c79a',sp:14},{t:'タイトル',f:'shippori',sz:72}],gap:10,anim:{i:'fade',o:'fade',d:1.6}}],
  ['2段＋帯＋線',{rows:[{t:'小見出し',sz:30,c:'#ffd400'},{t:'大見出し',sz:58}],deco:{band:{on:1,op:65},line:{on:1,fade:0,c:'#ffd400'}}}],
  ['3段＋枠',{align:'center',x:.5,rows:[{t:'小見出し',sz:28,c:'#9fe3ff'},{t:'大見出し',sz:58},{t:'補足',sz:28}],pad:26,deco:{box:{on:1,w:2},line:{on:1}}}],
  ['3段＋縦線',{rows:[{t:'カテゴリ',sz:28,c:'#ffd400'},{t:'大見出し',sz:58},{t:'補足',sz:28,c:'#cccccc'}],gap:8,deco:{bar:{on:1,c:'#ffd400'}}}]
];
const hdPre=i=>{const p=HD_PRE[i]||HD_PRE[0];const T=hdFix(hdClone(p[1]));T.name=p[0];return T};
/* 使ったフォントを読み込んでから描き直す */
const hdFL=new Set();
function hdFonts(T,texts){if(!document.fonts)return;const ps=[];T.rows.forEach((r,i)=>{const s=(texts&&texts[i]!=null?texts[i]:r.t)||'',key=r.f+'|'+s;if(hdFL.has(key))return;hdFL.add(key);ps.push(document.fonts.load(_M.PFONT(40,r.f),s+'見出し').catch(()=>{}))});
  if(ps.length)Promise.all(ps).then(()=>{try{_M.renderPreview()}catch(e){}})}
function hdEff(m,p,sg){const e=v=>1-Math.pow(1-v,3);p=e(_M.clamp01(p));
  return m==='fade'?{a:p,t:p,g:1,dx:0,s:1}:m==='slide'?{a:p,t:p,g:1,dx:sg*(1-p)*80,s:1}:m==='zoom'?{a:p,t:p,g:1,dx:0,s:.7+.3*p}:m==='line'?{a:1,t:_M.clamp01((p-.45)/.55),g:p,dx:0,s:1}:{a:1,t:1,g:1,dx:0,s:1}}
/* 見出しを描く。texts=段ごとの文字(無ければテンプレートの文字) */
/* v851: 指す場所(クリップごとに動かした場所があればそれ) */
const hdPt=(o,it)=>({x:it&&it.ptx!=null?it.ptx:o.tx,y:it&&it.pty!=null?it.pty:o.ty});
function hdDraw(g,W,H,u,T,texts,since,until,it0){
  T=hdFix(T);since=since==null?99:since;until=until==null?99:until;hdFonts(T,texts);
  const k=u/1080*Math.max(.05,T.scale||1),R=T.rows.map((r,i)=>({...r,s:String((texts&&texts[i]!=null)?texts[i]:r.t).replace(/[\r\n]/g,' ')}));
  if(!R.some(r=>r.s.trim()))return;
  const A=T.anim,d=Math.max(.05,+A.d||.8),di=it0&&it0.adi>0?it0.adi:d,dO=it0&&it0.ado>0?it0.ado:d,EI=hdEff(A.i,since/di,-1),EO=hdEff(A.o,until/dO,1);/* v859: クリップごとの長さ */
  const ea=EI.a*EO.a,et=EI.t*EO.t,eg=Math.min(EI.g,EO.g),dx=(EI.dx+EO.dx)*k,es=EI.s*EO.s;if(ea<=0.001)return;
  const D=T.deco,al=T.align,side=T.layout==='side'&&R.length>1,gap=Math.max(0,T.gap)*k,pad=Math.max(0,T.pad)*k;
  g.save();g.textBaseline='alphabetic';g.lineJoin='round';g.lineCap='butt';
  R.forEach(r=>{r.fs=Math.max(4,r.sz*k);g.font=_M.PFONT(r.fs,r.f);r.ls=(r.sp||0)*k;const n=[...r.s].length;r.w=r.s?g.measureText(r.s).width+r.ls*Math.max(0,n-1):0;r.h=r.fs*1.15});
  const L=D.line,lw=L.on?Math.max(1,L.w*k):0;
  let cw,ch;
  if(side){cw=R.reduce((a,r)=>a+r.w,0)+gap*(R.length-1)+(L.on?lw+gap:0);ch=Math.max(...R.map(r=>r.h))}
  else{cw=Math.max(...R.map(r=>r.w));ch=R.reduce((a,r)=>a+r.h,0)+gap*(R.length-1)+(L.on?lw+gap:0)}
  const ax=W*T.x,y0=H*T.y,x0=al==='center'?ax-cw/2:al==='right'?ax-cw:ax;
  if(dx||es!==1){const cx=x0+cw/2,cy=y0+ch/2;g.translate(cx+dx,cy);g.scale(es,es);g.translate(-cx,-cy)}
  const bx=x0-pad,by=y0-pad*.7,bw=cw+pad*2,bh=ch+pad*1.4;
  const grow=(a,b)=>al==='center'?[(a+b)/2-(b-a)/2*eg,(a+b)/2+(b-a)/2*eg]:al==='right'?[b-(b-a)*eg,b]:[a,a+(b-a)*eg];
  const lin=(c,c2,x1,x2,fade)=>{if(c2){const gr=g.createLinearGradient(x1,0,x2,0);gr.addColorStop(0,c);gr.addColorStop(1,c2);return gr}if(!fade)return c;const gr=g.createLinearGradient(x1,0,x2,0);
    if(al==='left'){gr.addColorStop(0,_M.hexA(c,1));gr.addColorStop(.7,_M.hexA(c,1));gr.addColorStop(1,_M.hexA(c,0))}else if(al==='right'){gr.addColorStop(0,_M.hexA(c,0));gr.addColorStop(.3,_M.hexA(c,1));gr.addColorStop(1,_M.hexA(c,1))}else{gr.addColorStop(0,_M.hexA(c,0));gr.addColorStop(.2,_M.hexA(c,1));gr.addColorStop(.8,_M.hexA(c,1));gr.addColorStop(1,_M.hexA(c,0))}return gr};
  g.globalAlpha=ea;
  /* 帯 */
  if(D.band.on){const o=D.band;let [a,b]=o.full?[0,W]:[bx,bx+bw];[a,b]=grow(a,b);if(b-a>.5){g.save();g.globalAlpha=ea*_M.clamp01(o.op/100);g.fillStyle=o.c2?lin(o.c,o.c2,a,b):o.c;g.fillRect(a,by,b-a,bh);g.restore()}}
  /* □枠 */
  if(D.box.on){const o=D.box,r=Math.min(bh/2,bw/2,Math.max(0,o.r)*k);
    if(o.fill){g.save();g.globalAlpha=ea*_M.clamp01(o.fop/100)*eg;g.fillStyle=o.fc;_M.rr(g,bx,by,bw,bh,r);g.fill();g.restore()}
    if(o.w>0){const w=Math.max(1,o.w*k);g.save();g.strokeStyle=o.c;g.lineWidth=w;const P=(bw+bh)*2;if(eg<.999)g.setLineDash([P*eg,P*2]);_M.rr(g,bx,by,bw,bh,r);g.stroke();g.restore()}}
  /* L字コーナー */
  if(D.corner.on){const o=D.corner,c=Math.min(Math.max(2,o.len*k),bw/2,bh/2)*eg,w=Math.max(1,o.w*k);g.fillStyle=o.c;
    const cs=[[bx,by,1,1],[bx+bw,by+bh,-1,-1]];if(+o.n!==2)cs.push([bx+bw,by,-1,1],[bx,by+bh,1,-1]);
    cs.forEach(([x,y,sx,sy])=>{g.fillRect(sx>0?x:x-c,sy>0?y:y-w,c,w);g.fillRect(sx>0?x:x-w,sy>0?y:y-c,w,c)})}
  /* 縦線(左) */
  if(D.bar.on){const o=D.bar,w=Math.max(1,o.w*k),h=ch*eg;g.fillStyle=o.c;g.fillRect(x0-Math.max(w,pad*.5)-w*.5,y0+(ch-h)/2,w,h)}
  /* 区切り線の位置と文字 */
  const drawRow=(r,x,yb)=>{if(!r.s)return;g.save();g.globalAlpha=ea*et;g.font=_M.PFONT(r.fs,r.f);
    const put=(fn)=>{if(!r.ls){fn(r.s,x);return}let cx=x;for(const ch1 of r.s){fn(ch1,cx);cx+=g.measureText(ch1).width+r.ls}};
    if(r.sw>0){g.strokeStyle=r.sc;g.lineWidth=r.sw*k*2;put((s,x1)=>g.strokeText(s,x1,yb))}
    if(r.sh>0){g.shadowColor='rgba(0,0,0,'+_M.clamp01(r.sh/100)+')';g.shadowBlur=10*k;g.shadowOffsetY=2*k}
    if(r.c2){const gr=g.createLinearGradient(0,yb-r.fs*.85,0,yb+r.fs*.1);gr.addColorStop(0,r.c);gr.addColorStop(1,r.c2);g.fillStyle=gr}else g.fillStyle=r.c;
    put((s,x1)=>g.fillText(s,x1,yb));g.restore()};
  const hLine=(y,x1,x2)=>{const [a,b]=grow(x1,x2);if(b-a>.5){g.fillStyle=lin(L.c,L.c2,x1,x2,L.fade);g.fillRect(a,y-lw/2,b-a,lw)}};
  let last=null;
  if(side){let x=x0;R.forEach((r,i)=>{const yb=y0+(ch-r.h)/2+r.fs*.95;drawRow(r,x,yb);last={r,x,yb};x+=r.w+gap;
      if(i===0&&L.on){const h=ch*eg;g.fillStyle=L.c2?(()=>{const gr=g.createLinearGradient(0,y0,0,y0+ch);gr.addColorStop(0,L.c);gr.addColorStop(1,L.c2);return gr})():L.c;g.fillRect(x,y0+(ch-h)/2,lw,h);x+=lw+gap}})}
  else{let y=y0;const ext=L.on?Math.max(0,L.ext)*k:0,lx1=al==='center'?x0-ext/2:al==='right'?x0-ext:x0,lx2=lx1+cw+ext;
    R.forEach((r,i)=>{const x=al==='center'?x0+(cw-r.w)/2:al==='right'?x0+cw-r.w:x0;drawRow(r,x,y+r.fs*.95);last={r,x,yb:y+r.fs*.95};y+=r.h+gap;
      if(L.on&&i===0){hLine(y+lw/2-gap*.3,lx1,lx2);y+=lw+gap}})}
  /* 下線(最後の段) */
  if(D.under.on&&last){const o=D.under,w=Math.max(1,o.w*k),[a,b]=grow(last.x,last.x+last.r.w);if(b-a>.5){g.fillStyle=o.c;g.fillRect(a,last.yb+last.r.fs*.18,b-a,w)}}
  /* v847: 指す線(文字の下の線→斜めに指す場所へ) */
  if(D.ptr.on){const o=D.ptr,w=Math.max(1,o.w*k),pt=hdPt(o,it0),tx=W*pt.x,ty=H*pt.y;
    /* v851: 線の付け根は一番近い所。□枠(帯)=四隅と上下左右の真ん中、それ以外=文字の下(上)の線の両端と真ん中 */
    const rect=D.box.on||(D.band.on&&!D.band.full),C=[];let ul=null;
    if(rect){const X=[bx,bx+bw/2,bx+bw],Y=[by,by+bh/2,by+bh];X.forEach((x,a)=>Y.forEach((y,b)=>{if(a!==1||b!==1)C.push([x,y])}))}
    else{const up=ty<y0,yb=up?y0-Math.max(pad*.5,6*k):y0+ch+Math.max(pad*.5,8*k),l=x0-pad*.3,r=x0+cw+pad*.3;C.push([l,yb],[(l+r)/2,yb],[r,yb]);if(o.ul)ul=[l,r,yb]}
    let A=C[0],dm=1e18;C.forEach(c=>{const d=Math.hypot(c[0]-tx,c[1]-ty);if(d<dm){dm=d;A=c}});
    g.save();g.strokeStyle=o.c;g.fillStyle=o.c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=6*k;
    if(ul){const [a,b]=grow(ul[0],ul[1]);g.beginPath();g.moveTo(a,ul[2]);g.lineTo(b,ul[2]);g.stroke()}
    g.beginPath();g.moveTo(A[0],A[1]);g.lineTo(A[0]+(tx-A[0])*eg,A[1]+(ty-A[1])*eg);g.stroke();
    if(o.dot&&eg>.97){g.beginPath();g.arc(tx,ty,w*1.8,0,7);g.fill();if(+o.dot===2){g.beginPath();g.arc(tx,ty,w*5,0,7);g.stroke()}}g.restore()}
  g.restore()}
/* 見出しの項目に文字を入れる/テンプレートを付ける */
function hdApply(it,T){it.hd=T.id;const old=Array.isArray(it.hdT)?it.hdT:[];it.hdT=T.rows.map((r,i)=>old[i]!=null&&old[i]!==''?old[i]:r.t);it.hdS=hdClone(T);it.text=it.hdT.join(' ／ ');it.sample=false}
/* 見出しの項目をタップ: 段ごとの文字を変える */
function hdItemIns(it){_M.selItem=it;_M.actLane=it.lane;_M.renderLanes();const T=hdOf(it);if(!T){it.hd=null;_M.openEd(it);return}let pushed=false;
  _M.insDlg('見出し「'+(T.name||'テロップ')+'」',M=>({secs:[{t:'文字',on:()=>true,build:bx=>{T.rows.forEach((r,i)=>{const row=document.createElement('div');row.className='r';const l=document.createElement('span');l.textContent='テキスト'+'①②③'[i];
      const inp=document.createElement('input');inp.type='text';inp.value=(it.hdT&&it.hdT[i]!=null)?it.hdT[i]:r.t;inp.style.cssText='flex:1;min-width:0;height:32px;font-size:16px;background:var(--bg);color:var(--fg);border:1px solid var(--btnl);border-radius:6px;padding:0 6px';
      inp.oninput=()=>{if(!pushed){pushed=true;_M.pushHist()}const a=(it.hdT||T.rows.map(q=>q.t)).slice();a[i]=inp.value;it.hdT=a;it.text=a.join(' ／ ');_M.renderLanes();_M.renderPreview()};row.append(l,inp);bx.appendChild(row)})}}],
    foot:[]}),{tab:0,open:0});
  hdPlace(_M.$('insP'));
  _M.seekGlobal(_M.gt>=it.start&&_M.gt<it.end?_M.gt:it.start+0.01)}
/* 作ったテロップの一覧から選んで、見出しの項目に付ける */
function hdPick(it){const A=hdAll(),ids=Object.keys(A);if(!ids.length){_M.flashSel('まだテロップがありません');return}
  _M.cdlg('どのテロップにしますか？',ids.map(id=>[A[id].name||'テロップ',()=>{_M.pushHist();hdApply(it,hdFix(A[id]));_M.renderLanes();_M.renderPreview();hdItemIns(it)}]).concat([['閉じる']]))}
/* 「テロップを作る」: 一覧(編集)と新しく作る */
function hdHome(){const A=hdAll(),ids=Object.keys(A);
  _M.cdlg('テロップを作る・編集',[['＋ かんたんに作る（テンプレートから）',()=>hdBuild(null,{easy:1})],['＋ しっかり作る（組み立て式）',()=>hdBuild(null,{full:1})]].concat(ids.map(id=>['✎ '+(A[id].name||'テロップ')+' を編集',()=>hdBuild(id)])).concat([['閉じる']]))}
/* 作成画面。id=編集するテンプレート(無ければ新しく作る)。o.easy/o.full=モード, o.item=この項目から開いた */
function hdBuild(id,o){o=o||{};_M.pausePreview();const isNew=!id;let E=id?hdGet(id):o.from?hdFix(hdClone(o.from)):o.full?hdFix({rows:[]}):hdPre(0);if(!E){_M.flashSel('テロップが見つかりません');return}
  if(isNew){E.id='h'+Date.now().toString(36);if(!o.from)E.name=o.full?'':E.name}
  let flt=0,easy=!!o.easy,step=isNew&&o.full&&!o.from?1:9,pre=0,keep={tab:0,open:isNew&&easy?0:-1};
  window.__hdEd={T:E};flt=E.rows.length;
  const fld='flex:1;min-width:0;height:30px;font-size:14px;background:var(--bg);color:var(--fg);border:1px solid var(--btnl);border-radius:6px;padding:0 6px';
  const draw=()=>{_M.renderPreview()};
  function open(){/* v852: 作り直しても同じ所までスクロールしたまま */const ob=document.querySelector('#insP .ib'),oy=ob&&_M.$('insP').dataset.hd?ob.scrollTop:0;const M=_M.insDlg(isNew?'テロップを作る（'+(easy?'かんたん':'しっかり')+'）':'テロップを編集',M=>{
      const ds=[],refr=()=>{ds.forEach(f=>f());M.upd&&M.upd()},ch=()=>{refr();draw()},again=()=>{keep={tab:0,open:M.open?M.open():-1};open()};
      const row=(bx,lb,...els)=>{const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent=lb;r.append(l,...els);bx.appendChild(r);return r};
      const sl=(bx,lb,ob,k,mn,mx,st,fm)=>{const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;const v=document.createElement('div');v.className='v';i.oninput=()=>{ob[k]=+i.value;ch()};row(bx,lb,i,v);ds.push(()=>{if(document.activeElement!==i)i.value=ob[k];v.textContent=fm(+ob[k])})};
      const seg=(bx,lb,ob,k,opts,re)=>{const s=document.createElement('div');s.className='seg';s.style.flexWrap='wrap';const bs=opts.map(([val,t])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{ob[k]=val;if(re)re();else ch()};s.appendChild(b);return b});row(bx,lb,s);ds.push(()=>bs.forEach((b,j)=>b.setAttribute('aria-pressed',String(ob[k]===opts[j][0]))))};
      const col=(bx,lb,ob,k,opt)=>{const i=document.createElement('input');i.type='color';i.style.cssText='width:44px;height:30px;padding:0;border:1px solid var(--btnl);border-radius:6px;background:none';i.oninput=()=>{ob[k]=i.value;ch()};const els=[i];
        if(opt){const b=document.createElement('button');b.style.cssText='flex:1';b.onclick=()=>{ob[k]=ob[k]?'':'#ffffff';ch()};els.push(b);ds.push(()=>{b.textContent=ob[k]?'☑ グラデーション':'☐ グラデーション';i.style.opacity=ob[k]?1:.35})}
        row(bx,lb,...els);ds.push(()=>{if(ob[k])i.value=ob[k]})};
      const tg=(bx,lb,ob,k,re)=>{const b=document.createElement('button');b.style.cssText='flex:1;text-align:left';b.onclick=()=>{ob[k]=ob[k]?0:1;if(re)re();else ch()};row(bx,'',b);ds.push(()=>{b.textContent=(ob[k]?'☑ ':'☐ ')+lb;b.setAttribute('aria-pressed',String(!!ob[k]))})};
      const txt=(bx,lb,ob,k,ph)=>{const i=document.createElement('input');i.type='text';i.value=ob[k]||'';i.placeholder=ph||'';i.style.cssText=fld+';font-size:16px';i.oninput=()=>{ob[k]=i.value;draw()};row(bx,lb,i);return i};
      const fsel=(bx,lb,ob,k)=>{const s=document.createElement('select');s.style.cssText=fld;HD_FONTS.forEach(([v,t])=>{const op=document.createElement('option');op.value=v;op.textContent=t;s.appendChild(op)});s.value=ob[k];s.onchange=()=>{ob[k]=s.value;ch()};row(bx,lb,s)};
      const px=x=>Math.round(x)+'',pc=x=>Math.round(x)+'%',sc=x=>x.toFixed(2)+'倍';
      const rowSec=(r,i)=>({t:'テキスト'+'①②③'[i]+'　'+(r.t||''),on:()=>true,build:bx=>{txt(bx,'見本の文字',r,'t','例：大見出し');fsel(bx,'フォント',r,'f');sl(bx,'大きさ',r,'sz',12,200,1,px);col(bx,'文字の色',r,'c');col(bx,'下の色',r,'c2',1);
        sl(bx,'フチの太さ',r,'sw',0,20,1,px);col(bx,'フチの色',r,'sc');sl(bx,'影の濃さ',r,'sh',0,100,1,pc);sl(bx,'文字の間隔',r,'sp',0,40,1,px)}});
      const posSec={t:'大きさ・位置',on:()=>true,build:bx=>{sl(bx,'全体の大きさ',E,'scale',.3,3,.05,sc);sl(bx,'横の位置',E,'x',0,1,.01,x=>Math.round(x*100)+'%');sl(bx,'縦の位置',E,'y',0,1,.01,x=>Math.round(x*100)+'%');
        seg(bx,'揃え',E,'align',[['left','左'],['center','中央'],['right','右']],()=>{E.x=E.align==='center'?.5:E.align==='right'?.94:.06;ch()})}};
      const ptrUI=b=>{const P=E.deco.ptr;const r=document.createElement('div');r.className='r';const t=document.createElement('button');t.textContent='画面をタップして指す場所を決める';t.style.cssText='flex:1';t.onclick=()=>hdTapPt(P,ch);r.appendChild(t);b.appendChild(r);
        sl(b,'指す場所 横',P,'tx',0,1,.01,x=>Math.round(x*100)+'%');sl(b,'指す場所 縦',P,'ty',0,1,.01,x=>Math.round(x*100)+'%');col(b,'線の色',P,'c');sl(b,'線の太さ',P,'w',1,20,1,px);tg(b,'文字の下にも線',P,'ul');seg(b,'先端',P,'dot',[[0,'なし'],[1,'点'],[2,'点＋輪']])};
      const secs=[];
      if(easy){
        secs.push({t:'テンプレートを選ぶ',on:()=>true,build:bx=>{/* v847: 1段/2段/3段で絞り込み */const fs=document.createElement('div');fs.className='seg';[1,2,3].forEach(n=>{const b=document.createElement('button');b.textContent=n+'段';b.onclick=()=>{flt=n;keep={tab:0,open:0};open()};b.setAttribute('aria-pressed',String(flt===n));fs.appendChild(b)});row(bx,'段の数',fs);
          const w=document.createElement('div');w.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';HD_PRE.forEach(([n,q],i)=>{if((q.rows||[]).length!==flt)return;const b=document.createElement('button');b.textContent=n;b.style.cssText='flex:1 1 44%;min-height:36px';
          b.onclick=()=>{const keepT=E.rows.map(r=>r.t),nm=E.name,eid=E.id,P=hdPre(i);P.rows.forEach((r,j)=>{if(keepT[j]&&!HD_PRE.some(([,q])=>(q.rows[j]||{}).t===keepT[j]))r.t=keepT[j]});P.id=eid;P.name=(!nm||HD_PRE.some(([q])=>q===nm))?P.name:nm;pre=i;E=P;window.__hdEd.T=E;keep={tab:0,open:0};open();draw()};
          ds.push(()=>b.setAttribute('aria-pressed',String(pre===i&&E.name===n)));w.appendChild(b)});bx.appendChild(w)}});
        secs.push({t:'文字',on:()=>true,build:bx=>{E.rows.forEach((r,i)=>{txt(bx,'テキスト'+'①②③'[i],r,'t');fsel(bx,'　フォント',r,'f');col(bx,'　色',r,'c');sl(bx,'　大きさ',r,'sz',12,200,1,px)})}});
        if(E.deco.ptr.on)secs.push({t:'指す場所',on:()=>true,build:bx=>ptrUI(bx)});
        secs.push(posSec);
      }else{
        secs.push({t:'① テキスト欄の数',on:()=>step>1,build:bx=>{const s=document.createElement('div');s.className='seg';[1,2,3].forEach(n=>{const b=document.createElement('button');b.textContent=n+'段';b.onclick=()=>{
            const names=n===1?['見出し']:n===2?['小見出し','大見出し']:['小見出し','大見出し','補足'];const sz=n===1?[64]:n===2?[34,64]:[30,62,30];
            const old=E.rows;E.rows=names.map((t,j)=>old[j]&&step>1?old[j]:HD_ROW({t,sz:sz[j],c:j===0&&n>1?'#ffd400':'#ffffff'}));if(step<2){step=2;keep={tab:0,open:1}}else keep={tab:0,open:0};open();draw()};
            s.appendChild(b);ds.push(()=>b.setAttribute('aria-pressed',String(step>1&&E.rows.length===n)))});row(bx,'段の数',s);
          const p=document.createElement('p');p.style.cssText='margin:4px 0;color:var(--muted);font-size:12px';p.textContent='例：2段＝小見出し＋大見出し';bx.appendChild(p)}});
        if(step>1){
          secs.push({t:'② 配置',on:()=>true,build:bx=>{if(E.rows.length>1)seg(bx,'並べ方',E,'layout',[['stack','縦に積む'],['side','横に並べる']]);
            seg(bx,'揃え',E,'align',[['left','左'],['center','中央'],['right','右']],()=>{E.x=E.align==='center'?.5:E.align==='right'?.94:.06;ch()});
            sl(bx,'段の間隔',E,'gap',0,80,1,px);sl(bx,'枠と文字の余白',E,'pad',0,80,1,px);sl(bx,'全体の大きさ',E,'scale',.3,3,.05,sc);sl(bx,'横の位置',E,'x',0,1,.01,x=>Math.round(x*100)+'%');sl(bx,'縦の位置',E,'y',0,1,.01,x=>Math.round(x*100)+'%')}});
          secs.push({t:'③ 装飾',on:()=>Object.keys(HD_DECO).some(k=>E.deco[k].on),build:bx=>{const D=E.deco;
            const hd=(k)=>{const r=document.createElement('div');r.style.cssText='margin-top:6px;border-top:1px solid var(--line);padding-top:4px';bx.appendChild(r);tg(r,HD_DN[k],D[k],'on',again);return D[k].on?r:null};
            let b;
            if(b=hd('line')){col(b,'色',D.line,'c');col(b,'右の色',D.line,'c2',1);sl(b,'太さ',D.line,'w',1,30,1,px);sl(b,'文字より長く',D.line,'ext',0,300,2,px);tg(b,'端をぼかす',D.line,'fade')}
            if(b=hd('box')){col(b,'線の色',D.box,'c');sl(b,'線の太さ',D.box,'w',0,30,1,px);sl(b,'角の丸み',D.box,'r',0,120,1,px);tg(b,'中を塗る',D.box,'fill',again);if(D.box.fill){col(b,'塗りの色',D.box,'fc');sl(b,'塗りの濃さ',D.box,'fop',0,100,1,pc)}}
            if(b=hd('corner')){col(b,'色',D.corner,'c');sl(b,'太さ',D.corner,'w',1,30,1,px);sl(b,'長さ',D.corner,'len',4,200,1,px);seg(b,'数',D.corner,'n',[[4,'四隅'],[2,'対角2つ']])}
            if(b=hd('band')){col(b,'色',D.band,'c');col(b,'右の色',D.band,'c2',1);sl(b,'濃さ',D.band,'op',0,100,1,pc);tg(b,'画面の端まで',D.band,'full')}
            if(b=hd('bar')){col(b,'色',D.bar,'c');sl(b,'太さ',D.bar,'w',1,40,1,px)}
            if(b=hd('under')){col(b,'色',D.under,'c');sl(b,'太さ',D.under,'w',1,30,1,px)}
            if(b=hd('ptr'))ptrUI(b);
            const p=document.createElement('p');p.style.cssText='margin:6px 0 0;color:var(--muted);font-size:12px';p.textContent='枠・線・帯は文字の長さに合わせて自動で伸びます';bx.appendChild(p)}});
          secs.push({t:'④ アニメーション',on:()=>E.anim.i!=='none'||E.anim.o!=='none',build:bx=>{seg(bx,'出る時',E.anim,'i',HD_AN);seg(bx,'消える時',E.anim,'o',HD_AN);sl(bx,'時間',E.anim,'d',.1,3,.1,x=>x.toFixed(1)+'秒');
            const p=document.createElement('p');p.style.cssText='margin:4px 0 0;color:var(--muted);font-size:12px';p.textContent='動きはタイムラインで再生すると確認できます';bx.appendChild(p)}});
          E.rows.forEach((r,i)=>secs.push(rowSec(r,i)));
        }
      }
      /* 一番上: 名前と保存 */
      const D2={secs,foot:[[easy?'しっかりモードで細かく':'かんたんモードへ',()=>{easy=!easy;step=9;keep={tab:0,open:-1};open()}]].concat(isNew?[]:[['削除',()=>_M.cdlg('テロップ「'+(E.name||'')+'」を削除しますか？\n（もう入れた見出しは、そのまま残ります）',[['削除する',()=>{const A=hdAll();delete A[E.id];hdPut(A);hdEnd();_M.flashSel('削除しました')}],['やめる']])]])};
      D2.K={draw:refr};if(window.__hdEd)window.__hdEd.refr=refr;return D2},keep);
    M.w.dataset.hd='1';hdPlace(M.w);try{window.xfTA&&xfTA()}catch(e){}
    if(oy){const nb=M.w.querySelector('.ib');if(nb){nb.scrollTop=oy;requestAnimationFrame(()=>{nb.scrollTop=oy})}}
    {const top=document.createElement('div');top.style.cssText='padding:6px 8px 0;display:flex;gap:6px';const nm=document.createElement('input');nm.type='text';nm.placeholder='テロップの名前（例：番組タイトル）';nm.value=E.name||'';nm.style.cssText=fld+';font-size:16px';nm.oninput=()=>{E.name=nm.value};
      const sv=document.createElement('button');sv.textContent='保存';sv.style.cssText='min-width:64px;font-weight:700';sv.onclick=()=>{const n=(E.name||'').trim();if(!n){_M.flashSel('名前を入れてください');nm.focus();return}if(step<2){_M.flashSel('先に①で段の数を選んでください');return}
        E.name=n;const A=hdAll();A[E.id]=hdClone(E);if(!hdPut(A)){_M.flashSel('保存できませんでした');return}
        /* 同じテロップを使っている見出しの写しも新しくする */if(_M.items.some(q=>q.lane===2&&q.hd===E.id&&(q.px||q.py||q.zm)))_M.pushHist();_M.items.forEach(q=>{if(q.lane===2&&q.hd===E.id){q.hdS=hdClone(E);/* v858: 作成画面で決めた位置・大きさに合わせる(クリップを画面で動かした分が足されて画面の外に出ていた) */delete q.px;delete q.py;delete q.zm;const a=Array.isArray(q.hdT)?q.hdT.slice(0,E.rows.length):[];while(a.length<E.rows.length)a.push(E.rows[a.length].t);q.hdT=a;q.text=a.join(' ／ ')}});
        if(o.item&&_M.items.includes(o.item)){_M.pushHist();hdApply(o.item,E);delete o.item.px;delete o.item.py;delete o.item.zm}
        const it=o.item;hdEnd();_M.renderLanes();
        if(it)hdItemIns(it);else _M.cdlg('テロップ「'+n+'」を保存しました',[['再生ヘッドの位置に入れる',()=>_M.tplInsert(2,'hd:'+E.id)],['閉じる']])};
      top.append(nm,sv);M.w.insertBefore(top,M.w.children[1])}
    const x=M.w.querySelector('.ih button');if(x)x.addEventListener('click',()=>{window.__hdEd=null;_M.renderPreview()});
    draw();return M}
  open()}
/* v847: 再生画面をタップした所を「指す場所」にする */
function hdTapPt(P,ch){const pcv=_M.$('pc');if(!pcv){_M.flashSel('再生画面が見つかりません');return}_M.flashSel('再生画面の指したい所をタップしてください');const f=e=>{e.preventDefault();e.stopPropagation();pcv.removeEventListener('pointerdown',f,true);
  const r=pcv.getBoundingClientRect();P.tx=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));P.ty=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));ch();_M.flashSel('指す場所を決めました')};pcv.addEventListener('pointerdown',f,true)}
/* v847: テロップの窓は上端を音声波形レーンの一番上に合わせる(再生画面だけ見えればよい) */
function hdPlace(w){if(!w)return;/* v849: 音声波形=再生画面のすぐ下(▶の列)。窓の上端を再生画面の下端に合わせる */const f=()=>{try{const pc=_M.$('pc');if(!pc||!pc.offsetParent)return;const t=pc.getBoundingClientRect().bottom+2;w.style.top=Math.max(40,Math.min(innerHeight-200,t))+'px'}catch(e){}};f();setTimeout(f,0);addEventListener('resize',f);new MutationObserver((m,o)=>{if(!w.isConnected){removeEventListener('resize',f);o.disconnect()}}).observe(document.body,{childList:true})}
const hdTop=()=>{try{const pc=_M.$('pc');return pc&&pc.offsetParent?pc.getBoundingClientRect().bottom+2:0}catch(e){return 0}};
/* v848: 見出しのテンプレート一覧。it=null:再生ヘッドの位置に挿入 / it=見出しクリップ:そのクリップを変更 */
function hdLaneMenu(it){_M.pausePreview();const old=document.querySelector('.cdlg');if(old)old.remove();
  const w=document.createElement('div');w.className='cdlg';w.dataset.hdm='1';const c=document.createElement('div');const t0=Date.now(),early=()=>Date.now()-t0<450,close=()=>{w.remove();if(window.__hdPv){window.__hdPv=null;_M.renderPreview()}};let pvId=null;
  const p=document.createElement('p');p.textContent=it?'見出しのテンプレートを変更':_M.laneName(2)+'に入れるテンプレート\n（再生ヘッドの位置 '+_M.fmt(_M.gt)+' に入ります）';c.appendChild(p);
  const mk=(t,fn,css)=>{const b=document.createElement('button');b.textContent=t;if(css)b.style.cssText=css;b.onclick=()=>{if(early())return;fn()};return b};
  const line=(...bs)=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:6px;margin-top:6px';bs.forEach(b=>r.appendChild(b));c.appendChild(r)};
  const pick=key=>{close();if(!it){_M.tplInsert(2,key);return}_M.pushHist();if(key==='tag'){it.hd=null;it.hdS=null;it.hdT=null;it.tag=_M.TPL[_M.tpl].tag}else{const HT=hdGet(key.slice(3));if(HT)hdApply(it,HT)}_M.renderLanes();_M.renderPreview()};
  const cur=it&&it.hd||'';
  /* v860: 名前を1回押す=再生画面に出して見る(▶)、もう1回=入れる/変える */
  const nb=[],nmT=id=>(pvId===id?'▶ ':cur===id?'✓ ':'')+(A[id].name||'テロップ'),tap=id=>{if(pvId===id){pick('hd:'+id);return}pvId=id;window.__hdPv={T:hdFix(A[id])};nb.forEach(([i,b])=>{b.textContent=nmT(i);b.style.borderColor=i===pvId?'#ffd400':''});_M.renderPreview();_M.flashSel('もう一度押すと'+(it?'変更':'挿入')+'します')};
  const A=hdAll();if(!Object.keys(A).length){const q=document.createElement('p');q.style.cssText='color:var(--muted);font-size:13px;margin:4px 0';q.textContent='まだテロップがありません。「新規作成」で作れます';c.appendChild(q)}
  Object.keys(A).forEach(id=>line((b=>(nb.push([id,b]),b))(mk(nmT(id),()=>tap(id),'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap')),
    mk('編集',()=>{close();hdBuild(id,it?{item:it}:{})},'width:64px;flex:none'),
    mk('削除',()=>{close();_M.cdlg('テンプレート「'+(A[id].name||'')+'」を削除しますか？\n（もう入れた見出しは、そのまま残ります）',[['削除する',()=>{const B=hdAll();delete B[id];hdPut(B);_M.flashSel('削除しました');hdLaneMenu(it)},'warn'],['やめる',()=>hdLaneMenu(it)]])},'width:64px;flex:none')));
  line(mk('新規作成',()=>{close();_M.cdlg('どちらで作りますか？',[['かんたん（テンプレートから）',()=>hdBuild(null,{easy:1,item:it||undefined})],['しっかり（組み立て式）',()=>hdBuild(null,{full:1,item:it||undefined})],['やめる']])},'flex:1;font-weight:700;border:2px solid #ffd400'),mk('閉じる',close,'flex:1'));
  /* v1031: 配置済みの見出しはテンプレートの有無に関係なく削除できる */
  if(it)line(mk('見出しクリップを削除',()=>{close();_M.askDelete(it)},'flex:1;color:var(--warn)'));
  w.addEventListener('click',e=>{if(e.target===w&&!early())close()});w.appendChild(c);/* v849: 再生画面を隠さない */{const t=hdTop();if(t>0&&t<innerHeight-240){w.style.alignItems='flex-start';w.style.paddingTop=t+'px';w.style.paddingBottom='8px';c.style.maxHeight='calc(100vh - '+(t+8)+'px)'}}document.body.appendChild(w)}
/* v857: 作成中のアニメーション確認。入り → 2秒そのまま → OUT → 全部表示に戻る */
function hdAnimAt(){const E=window.__hdEd,P=E&&E.pv;if(!P)return[99,99];const d=Math.max(.05,+(E.T.anim&&E.T.anim.d)||.8),hold=2,t=(performance.now()-P)/1000;
  if(t<d)return[t,99];if(t<d+hold)return[99,99];if(t<d*2+hold)return[99,d*2+hold-t];if(t<d*2+hold+.35)return[99,0];E.pv=null;return[99,99]}
function hdAnimPlay(){const E=window.__hdEd;if(!E)return;_M.pausePreview();E.pv=performance.now();_M.flashSel('アニメーションを再生');const loop=()=>{if(!window.__hdEd||!window.__hdEd.pv){_M.renderPreview();return}_M.renderPreview();requestAnimationFrame(loop)};requestAnimationFrame(loop)}
const hdPvOn=()=>{if(!window.__hdPv)return false;if(document.querySelector('.cdlg[data-hdm]'))return true;window.__hdPv=null;return false};
function hdEnd(){window.__hdEd=null;const p=_M.$('insP');if(p)p.remove();try{_M.insMark()}catch(e){}_M.renderPreview()}
/* 作成中のテロップを再生画面に出す(作成画面が開いている間だけ) */
const hdEdOn=()=>{const p=window.__hdEd&&document.getElementById('insP');if(p&&p.dataset.hd)return true;if(window.__hdEd&&!p)window.__hdEd=null;return false};

return{hdAll,hdAnimAt,hdAnimPlay,hdApply,hdDraw,hdEdOn,hdGet,hdHome,hdItemIns,hdLaneMenu,hdOf,hdPt,hdPvOn}};
