/* v1084: 部品分け 本体から切り出し — テンプレート編集ページ(画面3・文字の見た目の編集)(tools/extract-part.js で作った)。
   window.BKPtEdit(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKPtEdit=function(_M){
let tdb=null,ED=null,edDirty=false,ptBackArm=false,ptAnimTok=0,ptSample='';
const PT_DOC='templates/point';
function ptCache(){try{localStorage.setItem('ptTpl',JSON.stringify(_M.PT))}catch(e){}try{window.subTLDirty&&window.subTLDirty()}catch(e){}/* v231: タイムラインの字幕も描き直す */}
function ptApply(d){
  _M.PT=_M.ptMerge(d);ptCache();
  _M.fontFor(_M.items.map(o=>o.text).join('')).then(()=>{if(!_M.$('s2').hidden)_M.renderPreview()});
  if(!_M.$('s3').hidden&&!edDirty){ED=_M.ptClone(_M.PT);ptSync();ptDraw()}
}


const ptText=()=>{if(ptSample)return ptSample;
  if(ptTab==='sub'&&/^sub[sh]$/.test(subSel))return (ED&&ED[subSel].text)||'テキスト';
  if(ptTab==='sub')return (_M.selItem&&_M.selItem.lane===3&&_M.selItem.text)||((_M.items.find(o=>o.lane===3&&o.text)||{}).text)||'ここに字幕が出ます';
  if(ptTab==='big')return (_M.selItem&&_M.selItem.lane===4&&_M.selItem.style===bigSel&&_M.selItem.text)||((_M.items.find(o=>o.lane===4&&o.style===bigSel&&o.text)||{}).text)||'サンプル';
  return (_M.selItem&&_M.selItem.lane===2&&_M.selItem.text)||((_M.items.find(o=>o.lane===2&&o.text&&!o.sample)||{}).text)||'サンプルテキスト'};
const ptLine=(g,a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
function ptCenterNow(){const c=_M.$('ec'),g=c.getContext('2d');return _M.chCenter(g,c.width,c.height,Math.min(c.height,c.width*9/16),ED)}
function ptDraw(since,until,cv,clean,chT){
  chT=chT||0;
  const c=cv||_M.$('ec'),g=c.getContext('2d'),W=c.width,H=c.height;
  g.fillStyle='#000';g.fillRect(0,0,W,H);
  let ok=false;
  if(window.tsStudioEditing&&window.tsEditorFrame){try{g.drawImage(window.tsEditorFrame,0,0,W,H);ok=true}catch(e){}}
  try{if(!ok){const vw=_M.sv.videoWidth,vh=_M.sv.videoHeight;if(vw&&vh&&_M.sv.readyState>=2){const k=Math.min(W/vw,H/vh);g.drawImage(_M.sv,(W-vw*k)/2,(H-vh*k)/2,vw*k,vh*k);ok=true}}}catch(e){}
  if(!window.tsStudioEditing&&ptTab==='sub'&&/^sub[sh]$/.test(subSel)){g.fillStyle='#000';g.fillRect(0,0,W,H);ok=true}
  if(!ok){const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#33425c');gr.addColorStop(.62,'#b9805a');gr.addColorStop(1,'#231f1c');g.fillStyle=gr;g.fillRect(0,0,W,H)}
  /* v484: 英語字幕タブ = 日本語字幕(見本)と、その下に英語字幕を設定どおりに描く */
  if(ptTab==='en'){const fs=H*.07,jy=H*.72;g.save();g.font=_M.PFONT(fs,'gothic');g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=fs*.22;g.strokeStyle='#000';g.fillStyle='#fff';
    g.strokeText('今回は太平洋フェリーに乗ります',W/2,jy);g.fillText('今回は太平洋フェリーに乗ります',W/2,jy);g.restore();
    if(window.enDraw)window.enDraw(g,W,H,'This time, we\'re taking the Taiheiyo Ferry.',{cx:W/2,yb:jy+fs*.55});return}
  const u=Math.min(H,W*9/16);
  const chTab0=ptTab==='ch',ptab=ptTab==='point',stab=ptTab==='sub',btab=ptTab==='big',cS=chTab0?since:99,cU=chTab0?until:99,pS=ptab?since:99,pU=ptab?until:99,cT=chTab0?(since==null||since>=90?20:since):chT+20;
  const sTx=ptText(),pTx=ptab?sTx:((_M.items.find(o=>o.lane===2&&o.text&&!o.sample)||{}).text||'サンプルテキスト');
  const others=()=>{if(chTab0||!_M.noCH)_M.chDraw(g,W,H,u,_M.CHANNEL,cT,ED,cS,cU);
    if(ptab||!stab&&!btab)_M.telopPoint(g,W,H,u,pTx,ED,pS,pU);
    if(stab)_M.subtitle(g,W,H,u,sTx,since,until,ED[subSel]);
    if(btab)_M.styledText(g,W,H,u,sTx,ED.big[bigSel],!!_M.BIG[bigSel].v,since,until)};
  if(clean){others();return}
  // 目安の線(書き出しには入りません)
  g.save();g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=1;g.setLineDash([6,6]);
  [1/3,2/3].forEach(f=>{ptLine(g,W*f,0,W*f,H);ptLine(g,0,H*f,W,H*f)});
  g.strokeStyle='rgba(255,255,255,.16)';g.strokeRect(W*.05,H*.05,W*.9,H*.9);g.restore();
  // ほかのテロップ(薄く表示)
  const chTab=ptTab==='ch';
  if(!stab){g.save();g.globalAlpha=.45;_M.subtitle(g,W,H,u,'字幕はここに出ます',99,99,ED.sub);g.restore()}
  if(stab||btab){g.save();g.globalAlpha=.4;if(chTab0||!_M.noCH)_M.chDraw(g,W,H,u,_M.CHANNEL,cT,ED,99,99);g.restore();
    if(stab)_M.subtitle(g,W,H,u,sTx,since,until,ED[subSel]);else _M.styledText(g,W,H,u,sTx,ED.big[bigSel],!!_M.BIG[bigSel].v,since,until)}
  else others();
  {const so=stObj(),a=so?[so.x,so.y]:chTab&&_M.chSt(ED)!=='telop'?_M.chCenter(g,W,H,u,ED):[ED.x,ED.y];
   g.save();g.fillStyle='#ff8a4c';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(W*a[0],H*a[1],7,0,Math.PI*2);g.fill();g.stroke();g.restore();}
}

const COL_TX=[['#ffffff','白'],['#f3ead7','象牙'],['#e3c37a','金'],['#cfe3f5','水色']];
const PT_GROUPS=[
  {id:'text',t:'テキスト',rows:[
    {k:'_sample',t:'txt',l:'試し文字',ph:'プレビューだけに使う文字'},
    {k:'label',t:'txt',l:'英字',ph:'POINT'},
    {k:'font',t:'seg',l:'フォント',o:[['gothic','ゴシック'],['serif','明朝'],['shippori','しっぽり'],['lanove','ラノベPOP'],['yusei','マジック手書き'],['klee','教科書体'],['utage','しょかきうたげ'],['horror','ホラー'],['tsukkomi','ツッコミ']]},
    {k:'color',t:'seg',l:'文字色',sw:1,o:COL_TX},
    {t:'sub',l:'ストローク(フチ)'},
    {k:'stW',t:'rng',l:'太さ',min:0,max:20,st:.5,f:v=>v==0?'なし':v},
    {k:'stColor',t:'seg',l:'色',sw:1,o:[['#000000','黒'],['#ffffff','白'],['#1b2a4a','紺'],['#6b4420','茶']]},
    {t:'sub',l:'シャドウ'},
    {k:'shColor',t:'color',l:'シャドウの色'},
    {k:'shOp',t:'rng',l:'濃さ',min:0,max:100,st:1,f:v=>v+'%'},
    {k:'shBlur',t:'rng',l:'ぼかし',min:0,max:60,st:1,f:v=>v},
    {k:'shDist',t:'rng',l:'距離',min:0,max:30,st:.5,f:v=>v},
    {t:'sub',l:'枠'},
    {k:'frame',t:'seg',l:'種類',o:[['none','なし'],['box','四角'],['round','角丸'],['band','帯'],['grad','グラデ'],['outline','線枠'],['bracket','カギ']]},
    {k:'fColor',t:'seg',l:'色',sw:1,o:[['#000000','黒'],['#ffffff','白'],['#14213d','紺']]},
    {k:'fOp',t:'rng',l:'不透明度',min:0,max:100,st:1,f:v=>v+'%'},
    {k:'fPad',t:'rng',l:'余白',min:0,max:120,st:1,f:v=>v}
  ]},
  {id:'tf',t:'変形',rows:[
    {k:'scale',t:'rng',l:'全体の大きさ',min:.3,max:3,st:.01,f:v=>Math.round(v*100)+'%'},
    {k:'align',t:'seg',l:'揃え',o:[['left','左'],['center','中央'],['right','右']]},
    {k:'x',t:'rng',l:'横位置',min:0,max:1,st:.001,f:v=>(v*100).toFixed(1)+'%'},
    {k:'y',t:'rng',l:'縦位置',min:0,max:1,st:.001,f:v=>(v*100).toFixed(1)+'%'},
    {k:'size',t:'rng',l:'文字サイズ',min:16,max:160,st:1,f:v=>v},
    {k:'lsize',t:'rng',l:'英字サイズ',min:8,max:80,st:1,f:v=>v},
    {k:'line',t:'rng',l:'線の太さ',min:.5,max:10,st:.5,f:v=>v},
    {k:'ext',t:'rng',l:'線の長さ',min:0,max:600,st:2,f:v=>'+'+v}
  ]},
  {id:'anim',t:'アニメーション',rows:[
    {k:'anim',t:'seg',l:'出る動き',o:[['line','線が伸びる'],['fade','フェード'],['none','なし']]},
    {k:'dur',t:'rng',l:'出る時間',min:.2,max:3,st:.1,f:v=>(+v).toFixed(1)+'秒'},
    {k:'animOut',t:'seg',l:'消える動き',o:[['line','線が縮む'],['fade','フェード'],['none','なし']]},
    {k:'durOut',t:'rng',l:'消える時間',min:.2,max:3,st:.1,f:v=>(+v).toFixed(1)+'秒'}
  ]},
  {id:'chText',tab:'ch',t:'テキスト',rows:[
    {k:'chT1',t:'txt',l:'英字',ph:'JUNKRAFT'},
    {k:'chT3',t:'txt',l:'英字2(看板)',ph:"KINKIN'S"},
    {k:'chT2',t:'txt',l:'日本語',ph:'きんきんの我楽苦多部屋'},
    {k:'chInk',t:'seg',l:'文字色(バンダナ)',sw:1,o:[['#ffffff','白'],['#f3ead7','象牙'],['#e3c37a','金']]},
    {k:'chAccent',t:'seg',l:'英字2の色(看板)',sw:1,o:[['#8e2b17','赤'],['#151515','黒'],['#1e3a5f','紺'],['#2f4a2a','緑']]},
    {k:'chBand',t:'seg',l:'帯の色(バンダナ)',sw:1,o:[['#111111','黒'],['#8e2b17','赤'],['#1e3a5f','紺'],['#3a3a3a','灰']]},
    {k:'chPlate',t:'seg',l:'板の色(看板)',sw:1,o:[['#ece2c8','生成り'],['#d9d4c7','灰白'],['#c9a34a','真鍮'],['#f4f1ea','白']]},
    {t:'sub',l:'シャドウ'},
    {k:'chShOp',t:'rng',l:'濃さ',min:0,max:100,st:1,f:v=>v+'%'},
    {k:'chShBlur',t:'rng',l:'ぼかし',min:0,max:60,st:1,f:v=>v},
    {k:'chShDist',t:'rng',l:'距離',min:0,max:30,st:.5,f:v=>v}
  ]},
  /* v225: 我楽苦多ロゴの文字ごとの位置・大きさ・角度(4種共通) */
  {id:'gkTf',tab:'ch',gk:1,t:'我楽苦多の文字',rows:[
    {t:'sub',l:'きんきん'},
    {k:'gkKx',t:'rng',l:'横',min:-300,max:300,st:1,f:v=>v},
    {k:'gkKy',t:'rng',l:'縦',min:-200,max:200,st:1,f:v=>v},
    {k:'gkKs',t:'rng',l:'大きさ',min:.3,max:2.5,st:.01,f:v=>Math.round(v*100)+'%'},
    {k:'gkKr',t:'rng',l:'角度',min:-180,max:180,st:1,f:v=>v+'°'},
    {t:'sub',l:'の'},
    {k:'gkNx',t:'rng',l:'横',min:-300,max:300,st:1,f:v=>v},
    {k:'gkNy',t:'rng',l:'縦',min:-200,max:200,st:1,f:v=>v},
    {k:'gkNs',t:'rng',l:'大きさ',min:.3,max:2.5,st:.01,f:v=>Math.round(v*100)+'%'},
    {k:'gkNr',t:'rng',l:'角度',min:-180,max:180,st:1,f:v=>v+'°'},
    {t:'sub',l:'我楽苦多'},
    {k:'gkMx',t:'rng',l:'横',min:-300,max:300,st:1,f:v=>v},
    {k:'gkMy',t:'rng',l:'縦',min:-200,max:200,st:1,f:v=>v},
    {k:'gkMs',t:'rng',l:'大きさ',min:.3,max:2.5,st:.01,f:v=>Math.round(v*100)+'%'},
    {k:'gkMr',t:'rng',l:'角度',min:-180,max:180,st:1,f:v=>v+'°'},
    {t:'sub',l:'部屋'},
    {k:'gkBx',t:'rng',l:'横',min:-300,max:300,st:1,f:v=>v},
    {k:'gkBy',t:'rng',l:'縦',min:-200,max:200,st:1,f:v=>v},
    {k:'gkBs',t:'rng',l:'大きさ',min:.3,max:2.5,st:.01,f:v=>Math.round(v*100)+'%'},
    {k:'gkBr',t:'rng',l:'角度',min:-180,max:180,st:1,f:v=>v+'°'},
  ]},
  {id:'chTf',tab:'ch',t:'変形',rows:[
    {k:'chPos',t:'seg',l:'角に寄せる',o:[['tl','左上'],['tr','右上'],['bl','左下'],['br','右下']]},
    {k:'chX',t:'rng',l:'横位置',min:0,max:1,st:.001,f:v=>(v*100).toFixed(1)+'%'},
    {k:'chY',t:'rng',l:'縦位置',min:0,max:1,st:.001,f:v=>(v*100).toFixed(1)+'%'},
    {k:'chSize',t:'rng',l:'大きさ',min:.3,max:2.5,st:.01,f:v=>Math.round(v*100)+'%'},
    {k:'chOp',t:'rng',l:'不透明度',min:10,max:100,st:1,f:v=>v+'%'}
  ]},
  {id:'chAnim',tab:'ch',t:'アニメーション',rows:[
    {k:'chAnim',t:'seg',l:'出る動き',o:[['fade','フェード'],['pop','ポン'],['slide','スライド'],['none','なし']]},
    {k:'chDur',t:'rng',l:'出る時間',min:.2,max:3,st:.1,f:v=>(+v).toFixed(1)+'秒'},
    {k:'chAnimOut',t:'seg',l:'消える動き',o:[['fade','フェード'],['pop','ポン'],['slide','スライド'],['none','なし']]},
    {k:'chDurOut',t:'rng',l:'消える時間',min:.2,max:3,st:.1,f:v=>(+v).toFixed(1)+'秒'},
    {t:'sub',l:'瞬き(1回→2秒後に2回 で1セット)'},
    {k:'chBlink',t:'seg',l:'瞬き',o:[['1','あり'],['0','なし']]},
    {k:'chBlinkEvery',t:'rng',l:'セットの間隔',min:1,max:30,st:.5,f:v=>(+v).toFixed(1)+'秒'},
    {t:'sub',l:'目がキラッと光る'},
    {k:'chGlow',t:'seg',l:'光る',o:[['1','あり'],['0','なし']]},
    {k:'chGlowEvery',t:'rng',l:'光る間隔',min:2,max:60,st:1,f:v=>v+'秒'},
    {k:'chGlowColor',t:'seg',l:'光の色',sw:1,o:[['#ffcf6b','金'],['#ffffff','白'],['#ff5a2a','赤橙'],['#7fd4ff','水色']]}
  ]}
];
let ptTab='point',bigSel='setsumei_tate',subSel='sub';
function stObj(){return !ED?null:ptTab==='sub'?ED[subSel]:ptTab==='big'?ED.big[bigSel]:null}
function edGet(k){if(k.startsWith('S.')){const o=stObj();return o?o[k.slice(2)]:undefined}return ED[k]}
function edSet(k,v){if(k.startsWith('S.')){const o=stObj();if(o)o[k.slice(2)]=v;return}ED[k]=v}
const ST_GROUPS=tab=>[
  {id:tab+'Text',tab,t:'テキスト',rows:[
    {k:'_sample',t:'txt',l:'試し文字',ph:'プレビューだけに使う文字'},
    ...(tab==='sub'?[{k:'S.vert',t:'seg',l:'向き',o:[['0','横'],['1','縦']]}]:[]),
    {k:'S.font',t:'seg',l:'フォント',o:[['gothic','ゴシック'],['serif','明朝'],['shippori','しっぽり'],['lanove','ラノベPOP'],['yusei','マジック手書き'],['klee','教科書体'],['utage','しょかきうたげ'],['horror','ホラー'],['tsukkomi','ツッコミ']]},
    {k:'S.color',t:'seg',l:'文字色',sw:1,o:[['#ffffff','白'],['#ffe14a','黄'],['#f3ead7','象牙'],['#cfe3f5','水色']]},
    {t:'sub',l:'ストローク(フチ)'},
    {k:'S.stW',t:'rng',l:'太さ',min:0,max:30,st:.5,f:v=>v==0?'なし':v},
    {k:'S.stColor',t:'seg',l:'色',sw:1,o:[['#000000','黒'],['#ffffff','白'],['#1b2a6b','紺'],['#6b4420','茶']]},
    {t:'sub',l:'外側のフチ(ずらし)'},
    {k:'S.st2W',t:'rng',l:'太さ',min:0,max:40,st:.5,f:v=>v==0?'なし':v},
    {k:'S.st2Color',t:'seg',l:'色',sw:1,o:[['#ff4f9a','ピンク'],['#000000','黒'],['#ffffff','白'],['#2c5fd8','青']]},
    {t:'sub',l:'シャドウ'},
    {k:'S.shColor',t:'color',l:'シャドウの色'},
    {k:'S.shOp',t:'rng',l:'濃さ',min:0,max:100,st:1,f:v=>v+'%'},
    {k:'S.shBlur',t:'rng',l:'ぼかし',min:0,max:60,st:1,f:v=>v},
    {k:'S.shDist',t:'rng',l:'距離',min:0,max:30,st:.5,f:v=>v},
    {t:'sub',l:'枠'},
    {k:'S.frame',t:'seg',l:'種類',o:[['none','なし'],['panel','パネル'],['box','四角'],['round','角丸'],['band','帯']]},
    {k:'S.fColor',t:'seg',l:'色',sw:1,o:[['#0e162c','紺'],['#000000','黒'],['#ffffff','白'],['#8e2b17','赤']]},
    {k:'S.fOp',t:'rng',l:'不透明度',min:0,max:100,st:1,f:v=>v+'%'},
    {k:'S.fPad',t:'rng',l:'余白',min:0,max:120,st:1,f:v=>v}
  ]},
  {id:tab+'Tf',tab,t:'変形',rows:[
    {k:'S.size',t:'rng',l:'文字サイズ',min:16,max:240,st:1,f:v=>v},
    {k:'S.x',t:'rng',l:'横位置',min:0,max:1,st:.001,f:v=>(v*100).toFixed(1)+'%'},
    {k:'S.y',t:'rng',l:'縦位置',min:0,max:1,st:.001,f:v=>(v*100).toFixed(1)+'%'},
    {k:'S.rot',t:'rng',l:'傾き',min:-30,max:30,st:.5,f:v=>v+'°'}
  ]},
  {id:tab+'Anim',tab,t:'アニメーション',rows:[
    {k:'S.anim',t:'seg',l:'出る動き',o:[['fade','フェード'],['pop','ポン'],['slide','スライド'],['none','なし']]},
    {k:'S.dur',t:'rng',l:'出る時間',min:.1,max:3,st:.1,f:v=>(+v).toFixed(1)+'秒'},
    {k:'S.animOut',t:'seg',l:'消える動き',o:[['fade','フェード'],['pop','ポン'],['slide','スライド'],['none','なし']]},
    {k:'S.durOut',t:'rng',l:'消える時間',min:.1,max:3,st:.1,f:v=>(+v).toFixed(1)+'秒'}
  ]}];

// 特殊機能はチェック時だけ詳細設定を開く。既存の値は変更しない。

function ptTabApply(){
  document.querySelectorAll('#s3tpl button[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===ptTab)));
  _M.$('subSt').hidden=ptTab!=='sub';document.querySelectorAll('#ecCtl [data-bl]').forEach(x=>x.hidden=!/^sub[sh]$/.test(subSel));_M.$('subSt').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.u===subSel)));
  document.querySelectorAll('#ecCtl .grp').forEach(w=>{w.hidden=w.dataset.tab!==ptTab||(!!w.dataset.gk&&!(ED&&_M.isGK(_M.chSt(ED))))});
  {const sel=_M.$('ptDes'),op=ptTab==='ch'?[['bandana','バンダナ'],['plate','看板'],['garakuta','我楽苦多 黒'],['gk3d','我楽苦多 白立体']]:ptTab==='big'?Object.keys(_M.STN).map(k=>[k,_M.STN[k]]):ptTab==='sub'?[[subSel,{sub:'ナレーション',subm:'きんきん',subf:'マリ'}[subSel]||'字幕']]:[['point','ポイント']];
    const cur=ptTab==='ch'?(ED?_M.chSt(ED):'bandana'):ptTab==='big'?bigSel:op[0][0];
    sel.innerHTML='';op.forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;sel.appendChild(o)});sel.value=cur;sel.disabled=op.length<2}
  _M.$('bigSt').hidden=ptTab!=='big';_M.$('bigSt').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===bigSel)));
  /* v484: 英語タブは英語字幕の設定(すぐ反映・保存はいらない) */{const en=ptTab==='en',bar=_M.$('ecw').querySelector('.ecbar');if(bar)bar.hidden=en;_M.$('ptSave').parentNode.hidden=en;
    if(en&&!_M.$('enGrp')&&window.enBox){const w=document.createElement('div');w.className='grp';w.id='enGrp';w.dataset.tab='en';w.appendChild(window.enBox());_M.$('ecCtl').appendChild(w)}
    if(_M.$('enGrp'))_M.$('enGrp').hidden=!en}
  if(ED){ptSync();ptDraw()}}

let PT_ROWS=PT_GROUPS.flatMap(g=>g.rows).filter(r=>r.k);
let ptOpenG={gkTf:true,text:true,tf:true,anim:false,chText:false,chTf:true,chAnim:true,subText:true,subTf:true,subAnim:false,bigText:true,bigTf:true,bigAnim:false};
/* v367: 大項目はアコーディオン(開くたびに全部閉じた状態・開くのは1つだけ) */const ptPaints=[];
function ptRow(r){
  const row=document.createElement('div');
  if(r.t==='sub'){row.className='csub';row.textContent=r.l;return row}if(r.bl)row.dataset.bl='1';
  row.className='crow'+(r.t==='txt'?' txt':r.t==='seg'?' sg':' rg');
  const lb=document.createElement('span');lb.textContent=r.l;row.appendChild(lb);
  if(r.t==='color'){const i=document.createElement('input');i.type='color';i.dataset.k=r.k;i.value='#000000';i.setAttribute('aria-label',r.l);i.oninput=()=>{edSet(r.k,i.value);ptDirty();ptDraw()};row.appendChild(i)}
  else if(r.t==='txt'){const i=document.createElement('input');i.type='text';i.placeholder=r.ph;i.maxLength=r.k==='label'?20:40;i.dataset.k=r.k;
    i.oninput=()=>{if(r.k==='_sample'){ptSample=i.value}else{edSet(r.k,i.value);ptDirty()}
      _M.fontFor(ptText()+(ED.chT2||'')+(ED.chT1||'')+(ED.chT3||'')).then(()=>ptDraw())};row.appendChild(i)}
  else if(r.t==='seg'){const sg=document.createElement('div');sg.className='segb';sg.style.gridTemplateColumns='repeat('+Math.min(4,r.o.length)+',1fr)';
    r.o.forEach(([v,t])=>{const b=document.createElement('button');b.dataset.k=r.k;b.dataset.v=v;
      if(r.sw){b.className='sw';const i=document.createElement('i');i.style.background=v;b.appendChild(i)}
      b.appendChild(document.createTextNode(t));if(/^(S\.)?font$/.test(r.k)&&_M.PFAM[v])b.style.fontFamily=_M.PFAM[v];
      b.onclick=()=>{edSet(r.k,v);if(r.k==='chPos'){ED.chX=null;ED.chY=null}if(r.k==='align')ED.x=v==='center'?.5:v==='right'?.94:.06;ptDirty();ptSync();if(/^(S\.)?font$/.test(r.k)){_M.fontFor(ptText()).then(()=>ptDraw());if(document.fonts)document.fonts.load(_M.PFONT(40,v),(ptText()||'')+'あア字').then(()=>ptDraw(),()=>{})}ptDraw();if(/^(S\.)?anim(Out)?$/.test(r.k))ptPlay()};sg.appendChild(b)});
    row.appendChild(sg)}
  else{const i=document.createElement('input');i.type='range';i.min=r.min;i.max=r.max;i.step=r.st;i.dataset.k=r.k;i.setAttribute('aria-label',r.l);
    const o=document.createElement('output');lb.appendChild(o);
    const set=v=>{if(r.k==='chX'||r.k==='chY'){const q=ptCenterNow();if(ED.chX==null)ED.chX=q[0];if(ED.chY==null)ED.chY=q[1]}v=Math.min(r.max,Math.max(r.min,Math.round(v/r.st)*r.st));v=+v.toFixed(4);edSet(r.k,v);i.value=v;o.textContent=r.f(v);ptDirty();ptDraw()};
    i.oninput=()=>set(+i.value);
    const mk=(t,d)=>{const b=document.createElement('button');b.type='button';b.className='nb';b.textContent=t;b.setAttribute('aria-label',r.l+(d<0?'を減らす':'を増やす'));
      let tm=null,iv=null;const stop=()=>{clearTimeout(tm);clearInterval(iv);tm=iv=null};
      b.addEventListener('pointerdown',e=>{e.preventDefault();stop();set(ptVal(r.k)+d*r.st);tm=setTimeout(()=>{iv=setInterval(()=>set(ptVal(r.k)+d*r.st),70)},400)});
      ['pointerup','pointerleave','pointercancel'].forEach(n=>b.addEventListener(n,stop));
      b.onclick=e=>{if(e.detail===0)set(ptVal(r.k)+d*r.st)};b.oncontextmenu=e=>e.preventDefault();return b};
    row.appendChild(mk('−',-1));row.appendChild(i);row.appendChild(mk('＋',1))}
  return row;
}
function ptBuild(){
  const box=_M.$('ecCtl');box.innerHTML='';
  PT_GROUPS.forEach(gp=>{
    const w=document.createElement('div');w.className='grp';w.dataset.tab=gp.tab||'point';if(gp.gk)w.dataset.gk='1';
    const h=document.createElement('button');h.className='gh';h.type='button';
    const body=document.createElement('div');body.className='gb';
    const paint=()=>{const o=!!ptOpenG[gp.id];h.innerHTML='';const a=document.createElement('span');a.textContent=gp.t;const b=document.createElement('span');b.className='gi';b.textContent=o?'▾':'▸';h.append(a,b);h.setAttribute('aria-expanded',String(o));body.hidden=!o};
    h.onclick=()=>{const o=!ptOpenG[gp.id];Object.keys(ptOpenG).forEach(k=>ptOpenG[k]=false);ptOpenG[gp.id]=o;ptPaints.forEach(f=>f())};ptPaints.push(paint);
    gp.rows.forEach(r=>body.appendChild(ptRow(r)));
    w.append(h,body);box.appendChild(w);paint()});
  ptSubNar(box);
  ptSpecial(box);
  ptTabApply();
}
/* v471: 字幕・ナレーションの設定(動画の種類ごと。保存先はタイムラインテンプレート TLT.ty[種類].sub/.nar)。字幕タブの一番下 */
let ptSnTy=null;
function ptSubNar(box){ptOpenG.subNar=ptOpenG.subNar||false;
  const w=document.createElement('div');w.className='grp';w.dataset.tab='sub';w.id='ptSubNar';
  const h=document.createElement('button');h.className='gh';h.type='button';const body=document.createElement('div');body.className='gb';
  const save=()=>{_M.tltStore(_M.TLT);fill()};
  const fill=()=>{body.innerHTML='';if(!_M.TLT)_M.tltLoad();if(!_M.TLT)return;if(!_M.TLT.order.includes(ptSnTy))ptSnTy=_M.tpl&&_M.TLT.order.includes(_M.tpl)?_M.tpl:_M.TLT.order[0];const t=_M.TLT.ty[ptSnTy];if(!t)return;
    const row=(l,...c)=>{const r=document.createElement('div');r.className='crow sg';const s=document.createElement('span');s.textContent=l;r.appendChild(s);c.forEach(x=>r.appendChild(x));body.appendChild(r);return r};
    const btn=(tx,f,on)=>{const b=document.createElement('button');b.type='button';b.textContent=tx;if(on!=null)b.setAttribute('aria-pressed',String(on));b.onclick=f;return b};
    {const g=document.createElement('div');g.className='segb';g.style.gridTemplateColumns='repeat('+Math.min(4,_M.TLT.order.length)+',1fr)';_M.TLT.order.forEach(k=>g.appendChild(btn(_M.TLT.ty[k].n,()=>{ptSnTy=k;fill()},k===ptSnTy)));row('動画の種類',g)}
    {const g=document.createElement('div');g.className='segb';g.style.gridTemplateColumns='repeat(2,1fr)';g.appendChild(btn('今の設定を覚える',()=>{t.sub.pt=JSON.parse(JSON.stringify(_M.PT));save()},!!t.sub.pt));g.appendChild(btn(t.sub.pt?'外す(いつもの)':'いつもの',()=>{t.sub.pt=null;save()},!t.sub.pt));row('字幕の見た目',g)}
    const rng=(l,o,k,mn,mx,st,f)=>{const r=document.createElement('div');r.className='crow rg';const lb=document.createElement('span');lb.textContent=l;const out=document.createElement('output');lb.appendChild(out);
      const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=o[k];i.setAttribute('aria-label',l);out.textContent=f(+o[k]);
      const set=v=>{v=+Math.min(mx,Math.max(mn,Math.round(v/st)*st)).toFixed(4);i.value=v;o[k]=v;out.textContent=f(v);_M.tltStore(_M.TLT)};
      const nb=(tx,d)=>{const b=document.createElement('button');b.type='button';b.className='nb';b.textContent=tx;b.setAttribute('aria-label',l+(d<0?'を減らす':'を増やす'));b.onclick=()=>set(+i.value+d*st);return b};
      i.oninput=()=>{out.textContent=f(+i.value)};i.onchange=()=>set(+i.value);r.append(lb,nb('−',-1),i,nb('＋',1));body.appendChild(r)};
    /* v747: 1行の最大文字数は字幕テンプレートの「文字数・改行」へ移した */rng('ナレーションの速さ',t.nar,'sp',0.10,0.30,0.01,v=>v.toFixed(2)+'秒/字');rng('ナレーション中のBGM',t.nar,'duck',0,90,5,v=>v?v+'%下げる':'下げない')

  };
  const paint=()=>{const o=!!ptOpenG.subNar;h.innerHTML='';const a=document.createElement('span');a.textContent='字幕・ナレーション(動画の種類ごと)';const b=document.createElement('span');b.className='gi';b.textContent=o?'▾':'▸';h.append(a,b);h.setAttribute('aria-expanded',String(o));body.hidden=!o;if(o)fill()};
  h.onclick=()=>{const o=!ptOpenG.subNar;Object.keys(ptOpenG).forEach(k=>ptOpenG[k]=false);ptOpenG.subNar=o;ptPaints.forEach(f=>f())};ptPaints.push(paint);
  w.append(h,body);box.appendChild(w);paint()}
// 字幕・ナレーションの次に独立した「特殊機能」タブを表示する。
function ptSpecial(box){
  const w=document.createElement('div');w.className='grp';w.dataset.tab='sub';w.id='ptSpecial';
  const h=document.createElement('button');h.type='button';h.className='gh';
  const body=document.createElement('div');body.className='gb';
  const fill=()=>{body.innerHTML='';
    // 字幕・ナレーションの直下に表示。チェック時のみ詳細を開く。
    {const section=document.createElement('div');section.style.cssText='padding:12px 0;border-top:1px solid #41444d;margin-top:12px';
      const head=document.createElement('label');head.style.cssText='display:flex;align-items:center;gap:10px;font-weight:600';
      const check=document.createElement('input');check.type='checkbox';check.checked=!!window.tsBlankPanelOn;
      head.append(check,document.createTextNode('空白入りのクリップを追加'));section.appendChild(head);
      const detail=document.createElement('div');detail.style.cssText='display:flex;flex-direction:column;gap:12px;margin-top:12px';detail.hidden=!check.checked;
      check.onchange=()=>{window.tsBlankPanelOn=check.checked;detail.hidden=!check.checked};
      const durLabel=document.createElement('label');durLabel.textContent='クリップの時間 ';const dur=document.createElement('input');dur.type='number';dur.min='0.2';dur.max='60';dur.step='0.1';dur.value='2';dur.style.cssText='width:85px;margin-left:8px';durLabel.append(dur,document.createTextNode(' 秒'));detail.appendChild(durLabel);
      const colorLabel=document.createElement('label');colorLabel.textContent='空白の色 ';const color=document.createElement('input');color.type='color';color.value='#000000';color.style.marginLeft='8px';colorLabel.appendChild(color);detail.appendChild(colorLabel);
      const textLabel=document.createElement('label');textLabel.textContent='表示する文字';const tx=document.createElement('textarea');tx.rows=2;tx.placeholder='空白クリップに表示する文字';tx.style.width='100%';textLabel.appendChild(tx);detail.appendChild(textLabel);
      /* v520: 追加ボタンは置かず、この欄の中だけで見た目を確認する(プロジェクトや保存データには触れない。tsAddBlankClipは残す) */
      const dr=window.tsBlankDraft=window.tsBlankDraft||{dur:'2',bg:'#000000',text:''};dur.value=dr.dur;color.value=dr.bg;tx.value=dr.text;
      const pv=document.createElement('div');pv.id='tsBlankPv';pv.setAttribute('aria-label','空白クリップのプレビュー');pv.style.cssText='aspect-ratio:16/9;width:100%;max-width:360px;display:flex;align-items:center;justify-content:center;text-align:center;padding:8px;box-sizing:border-box;border:1px solid #41444d;border-radius:6px;color:#fff;font-weight:700;font-size:18px;white-space:pre-wrap;overflow:hidden;text-shadow:0 0 3px #000,0 0 3px #000';
      const upd=()=>{dr.dur=dur.value;dr.bg=/^#[0-9a-f]{6}$/i.test(color.value)?color.value:'#000000';dr.text=tx.value;pv.style.background=dr.bg;pv.textContent=dr.text.trim()?dr.text:'サンプルテキスト'};
      dur.oninput=upd;color.oninput=upd;color.onchange=upd;tx.oninput=upd;upd();
      detail.append(pv);section.appendChild(detail);body.appendChild(section)}
  };
  const paint=()=>{const o=!!ptOpenG.special;h.innerHTML='';const a=document.createElement('span');a.textContent='特殊機能';const b=document.createElement('span');b.className='gi';b.textContent=o?'▾':'▸';h.append(a,b);h.setAttribute('aria-expanded',String(o));body.hidden=!o;if(o)fill()};
  h.onclick=()=>{const o=!ptOpenG.special;Object.keys(ptOpenG).forEach(k=>ptOpenG[k]=false);ptOpenG.special=o;ptPaints.forEach(f=>f())};
  ptPaints.push(paint);w.append(h,body);box.appendChild(w);paint();
}
function ptVal(k){if((k==='chX'||k==='chY')&&ED[k]==null){const q=ptCenterNow();return k==='chX'?q[0]:q[1]}return +edGet(k)||0}
function ptSync(){
  _M.$('ecCtl').querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k,r=PT_ROWS.find(x=>x.k===k);
    if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',String(edGet(k)===el.dataset.v));
    else if(el.type==='color'){el.value=/^#[0-9a-f]{6}$/i.test(edGet(k)||'')?edGet(k):'#000000'}
    else if(el.type==='range'){const v=ptVal(k);el.value=v;el.closest('.crow').querySelector('output').textContent=r.f(v)}
    else if(k==='_sample')el.value=ptSample;
    else el.value=edGet(k)||''});
}
function ptDirty(){edDirty=true;_M.$('ptSave').textContent='保存';_M.$('ptMsg').textContent='';_M.$('ptMsg').className='msg'}
function chSwitch(st){if(!ED||st===ED.chStyle)return;ED.chs=ED.chs||{};ED.chs[ED.chStyle]=_M.chPick(ED);Object.assign(ED,ED.chs[st]||{});ED.chStyle=st;ptDirty();ptTabApply()}



function ptOpen(){
  _M.pausePreview();_M.closeEd();_M.$('pvSec').classList.remove('full');
  ED=_M.ptClone(_M.PT);edDirty=false;ptBackArm=false;ptSample='';if(_M.selItem&&_M.selItem.lane===4&&_M.BIG[_M.selItem.style])bigSel=_M.selItem.style;
  if(_M.selItem&&_M.selItem.lane===3&&_M.selItem.bold&&_M.BIG[_M.selItem.bstyle])bigSel=_M.selItem.bstyle;
  const c=_M.$('ec');c.width=_M.pc.width||960;c.height=_M.pc.height||540;
  /* v367: テンプレート編集は独立したページ。開いていた画面(カット/タイムライン/字幕)を全部隠し、戻る時にそこへ戻る */
  ptFrom=['s1','s2','s4'].find(k=>!_M.$(k).hidden)||'s2';['s1','s2','s4'].forEach(k=>_M.$(k).hidden=true);_M.$('s3').hidden=false;scrollTo(0,0);
  Object.keys(ptOpenG).forEach(k=>ptOpenG[k]=false);ptPaints.forEach(f=>f());
  _M.$('s3back').textContent='← 戻る';_M.$('ptSave').textContent='保存';_M.$('ptMsg').textContent='';
  ptSync();_M.fontFor(ptText()).then(()=>ptDraw());ptDraw();
}
let ptFrom='s2';
function ptClose(){ptAnimTok++;_M.$('s3').hidden=true;if(window.tsStudioReturn){window.tsStudioReturn=false;window.tsStudioExit&&window.tsStudioExit();scrollTo(0,0);return}if(ptFrom==='s4'||ptFrom==='s1'){_M.$(ptFrom).hidden=false;scrollTo(0,0);/* v487: 戻った時に今の設定で描き直す */try{window.enRedraw&&enRedraw()}catch(e){}return}_M.$('s2').hidden=false;_M.renderTimeline();scrollTo(0,0)}





// 出る→表示→消える を再生(loop=trueで繰り返し)
function ptRun(c,clean,loop){
  const tok=++ptAnimTok,t0=performance.now();
  const tick=()=>{if(tok!==ptAnimTok||_M.$('s3').hidden)return;
    const L=10,gap=.7,el=(performance.now()-t0)/1000;let s=el;
    if(loop)s=s%(L+gap);
    if(!loop&&el>L+.3){ptDraw(undefined,undefined,c,clean);return}
    ptDraw(s,L-s,c,clean,el);requestAnimationFrame(tick)};tick()}
function ptPlay(){ptRun(_M.$('ec'),false,false)}


// プレビューを指でなぞって位置を動かす。v255: 2本指=大きさ(スマホでも受け付けるよう touch-action:none)

/* 元の場所で動く文(本体が _ptEdit.$run() で呼ぶ) */
function $run(){
(async()=>{
  try{tdb=window.claude&&await window.claude.use('db')}catch(e){tdb=null}
  if(!tdb)return;
  try{tdb.doc(PT_DOC).onSnapshot(sn=>{if(sn.exists){const d=sn.data();if(d&&d.settings)ptApply(d.settings)}},()=>{})}catch(e){}
})();
PT_GROUPS.push(...ST_GROUPS('sub'),...ST_GROUPS('big'));
/* v1084: 元は上の push の後に PT_ROWS を作っていた。宣言は部品の先頭で先に作られるので、push の後にもう一度作る(元と同じ中身にする) */PT_ROWS=PT_GROUPS.flatMap(g=>g.rows).filter(r=>r.k);
window.ptDrawEn=()=>{if(ptTab==='en'&&!_M.$('s3').hidden)ptDraw()};
Object.keys(ptOpenG).forEach(k=>ptOpenG[k]=false);
_M.$('ptDes').addEventListener('change',e=>{const v=e.target.value;ptAnimTok++;ptSample='';
  if(ptTab==='ch')chSwitch(v);else if(ptTab==='big'){bigSel=v;ptTabApply();_M.fontFor(ptText()).then(()=>ptDraw())}});
window.tsStudioPaint=()=>ptDraw();
window.tsStudioSavedLogo=()=>_M.chSt(_M.PT);
window.ptOpen=()=>ptOpen();
ptBuild();
_M.$('s3tpl').addEventListener('click',e=>{const su=e.target.closest('#subSt button');if(su){ptTab='sub';subSel=su.dataset.u;ptSample='';ptAnimTok++;ptTabApply();_M.fontFor(ptText()).then(()=>ptDraw());return}const sb=e.target.closest('#bigSt button');if(sb){bigSel=sb.dataset.s;ptSample='';ptAnimTok++;ptTabApply();_M.fontFor(ptText()).then(()=>ptDraw());return}const b=e.target.closest('button[data-tab]');if(!b)return;ptTab=b.dataset.tab;ptSample='';ptAnimTok++;ptTabApply();_M.fontFor(ptText()).then(()=>ptDraw())});
_M.$('tplEdBtn').onclick=ptOpen;
_M.$('s3back').onclick=()=>{
  if(edDirty&&!ptBackArm){ptBackArm=true;_M.$('s3back').textContent='保存せず戻る?';setTimeout(()=>{ptBackArm=false;if(!_M.$('s3').hidden)_M.$('s3back').textContent='← 戻る'},4000);return}
  ptClose()};
_M.$('ptReset').onclick=()=>{const m=_M.$('ptMsg');m.textContent='今は機能しません';m.className='msg err'};
_M.$('ptPlay').onclick=ptPlay;
_M.$('ptSave').onclick=async()=>{
  const b=_M.$('ptSave'),m=_M.$('ptMsg');
  _M.PT=_M.ptMerge(ED);ptCache();edDirty=false;
  if(_M.PT.chStyle&&_M.PT.chStyle!=='telop'&&_M.noCH){_M.noCH=false}
  /* v368: アプリ版は共有データベースが無いのが普通なので、エラー表示にしない */if(!tdb){m.textContent='保存しました';m.className='msg ok';b.textContent='保存済み';return}
  b.disabled=true;b.textContent='保存中…';
  try{await tdb.doc(PT_DOC).set({settings:Object.assign({},_M.PT),updatedAt:new Date().toISOString()});
    m.textContent='保存しました(ほかの端末にも反映されます)';m.className='msg ok';b.textContent='保存済み'}
  catch(e){m.textContent='データベースに保存できませんでした。この端末には保存済みです';m.className='msg err';b.textContent='保存'}
  finally{b.disabled=false}
};
{
  const c=_M.$('ec');let st=null,pz=null;const P=new Map();c.style.touchAction='none';
  const szK=()=>{const so=stObj();return so?{o:so,k:'size',mn:16,mx:240,r:1}:ptTab==='ch'?{o:ED,k:'chSize',mn:.3,mx:2.5,r:100}:{o:ED,k:'scale',mn:.3,mx:3,r:100}};
  const dist=()=>{const[a,b]=[...P.values()];return Math.max(20,Math.hypot(a.x-b.x,a.y-b.y))};
  c.addEventListener('pointerdown',e=>{if(!ED)return;try{c.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,{x:e.clientX,y:e.clientY});ptAnimTok++;
    if(P.size===2){st=null;const z=szK(),v=+z.o[z.k];pz={z,v0:isFinite(v)&&v>0?v:(z.k==='size'?60:1),d0:dist()};return}
    if(P.size>2)return;
    const r=c.getBoundingClientRect(),ch=ptTab==='ch',so=stObj(),q=so?[so.x,so.y]:ch?ptCenterNow():[ED.x,ED.y];st={ch,so,px:e.clientX,py:e.clientY,x:q[0],y:q[1],w:r.width,h:r.height}});
  c.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pz){if(P.size<2)return;const z=pz.z;let v=pz.v0*dist()/pz.d0;v=Math.max(z.mn,Math.min(z.mx,v));z.o[z.k]=Math.round(v*z.r)/z.r;ptDirty();ptSync();ptDraw();return}
    if(!st)return;
    let x=_M.clamp01(st.x+(e.clientX-st.px)/st.w),y=_M.clamp01(st.y+(e.clientY-st.py)/st.h);
    if(Math.abs(x-.5)<.012)x=.5;
    if(st.so){st.so.x=Math.round(x*1000)/1000;st.so.y=Math.round(y*1000)/1000}else if(st.ch){ED.chX=Math.round(x*1000)/1000;ED.chY=Math.round(y*1000)/1000}else{ED.x=Math.round(x*200)/200;ED.y=Math.round(y*200)/200}ptDirty();ptSync();ptDraw()});
  const end=e=>{P.delete(e.pointerId);if(pz){if(!P.size)pz=null;return}st=null};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
}
}
return{ptApply,ptOpen,$run,get tdb(){return tdb},set tdb(v){tdb=v}}};
