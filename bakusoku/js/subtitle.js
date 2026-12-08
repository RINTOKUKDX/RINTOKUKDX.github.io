/* 爆速動画: 字幕ページ(v1076 で index.html から分けた部品。type="module" で読む)。
   中身は v1075 までの index.html の <script type="module"> と同じ。ここだけの名前はこのファイルの中だけで使える(モジュール)。
   外とのやりとりは window.〇〇 だけ。 */
/* ===== 字幕ページ(v161: 字幕変換テスト v30 を合体) =====
   カットページで残した範囲(window.trSrc)をつなげた「仮想の1本」として扱う。動画は触らない。
   行の時間は画面上は仮想の時間(つなげた後の秒)、保存は元動画の時間(ka/oa〜kb/ob = どの動画の何秒)で持つ */
const $=id=>document.getElementById('t_'+id);
/* v175: 進み具合は動画の下(いつも見える所)とボタンにも出す */
const st=t=>{$('st').textContent=t;if($('go').dataset.busy){const l=(t||'').split('\n')[0];$('go').textContent=l||'処理中…';$('rSt').textContent=l}};
/* v585: アプリに戻った時(画面が見えた時)に描き直す(処理中に戻ると真っ黒のままになることがあった) */
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const b=document.body;requestAnimationFrame(()=>{b.style.opacity='0.999';try{drawWf()}catch(e){}requestAnimationFrame(()=>{b.style.opacity=''})})});
/* v584: 自動生成・再生成・英語字幕など、字幕ページが処理中(working)の間はバイクの読み込みアニメ。文字は状態の1行目、棒は進み具合 */
{let wid=0;setInterval(()=>{const on=working&&!document.getElementById('s4').hidden;if(!on){if(wid){ldO.hide(wid);wid=0}return}
  const t=(($('st').textContent||'').split('\n')[0]||'処理中…'),b=$('bar'),w=b&&!b.hidden?parseFloat($('barI').style.width):NaN,pp=isFinite(w)?w/100:null;
  if(!wid||!ldO.set(wid,t,pp))wid=ldO.show(t,{p:pp})},300)}
const SR=16000;
let lastMode='sub',MODE='sub',nrMute=false,vMute=false;try{vMute=localStorage.getItem('narVM')==='1'}catch(e){}
const isN=()=>MODE==='nar';
const MODELS={
  base:{n:'軽い版',repo:'onnx-community/whisper-base',dtype:'q8',sfx:'quantized',dm:512,mel:80,v3:false,mb:'約80MB'},
  bts:{n:'時間付き(軽い)',repo:'onnx-community/whisper-base_timestamped',dtype:'q8',sfx:'quantized',dm:512,mel:80,v3:false,mb:'約80MB'},
  small:{n:'高精度版',repo:'onnx-community/whisper-small',dtype:'q8',sfx:'quantized',dm:768,mel:80,v3:false,mb:'約250MB'},
  sgpu:{n:'高精度GPU',repo:'onnx-community/whisper-small',dtype:{encoder_model:'fp32',decoder_model_merged:'q8'},enc:'encoder_model.onnx',dec:'decoder_model_merged_quantized.onnx',gpu:{encoder_model:'webgpu',decoder_model_merged:'wasm'},dm:768,mel:80,v3:false,mb:'約350MB'},
  turbo:{n:'turbo',repo:'onnx-community/whisper-large-v3-turbo',dtype:'q4',sfx:'q4',dm:1280,mel:128,v3:true,mb:'約600MB'},
  nar:{n:'ナレーション'}
};
const SUBM=()=>Object.keys(MODELS).filter(k=>k!=='nar');
const JSONS=['config.json','generation_config.json','preprocessor_config.json','tokenizer.json','tokenizer_config.json'];
const onnx=m=>{const M=MODELS[m];return M.enc?[M.enc,M.dec]:['encoder_model_'+M.sfx+'.onnx','decoder_model_merged_'+M.sfx+'.onnx']};
let devPref='encgpu';try{devPref=localStorage.getItem('asrDev')||'encgpu'}catch(e){}
let model='sgpu',picked=[],files=new Map(),T=null,inited=false,loadedFor=false;
const TURL='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/';
let WASM='ort-wasm-simd-threaded.jsep.wasm',wasmUrl=TURL+WASM;
const NEED=(m=model)=>[...JSONS,...onnx(m),WASM];
const KNOWN=()=>[...JSONS,...onnx('base'),...onnx('turbo'),'encoder_model.onnx',WASM];

/* ===== 覚えておく(IndexedDB) ===== */
const idb=()=>new Promise((res,rej)=>{const q=indexedDB.open('asrtest',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
async function kv(k,v){try{const d=await idb();return await new Promise((res,rej)=>{const t=d.transaction('f',v===undefined?'readonly':'readwrite'),o=t.objectStore('f');const q=v===undefined?o.get(k):o.put(v,k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}catch(e){return undefined}}

/* ===== カットした範囲(仮想の1本) ===== */
let JOB=[],VD=0,jobSig='';
/* v177: 書き出した1本(REND)。カットが同じ間はこれで再生・音声を取る(つなぎ目の切替なし) */
/* v178: 書き出してもズレは同じだったので廃止(使わない) */
let REND=null;const rendOK=()=>false;
function buildJob(){const SR=window.subRange&&window.trRange?window.subRange:null;const src=(SR?window.trRange(SR,isN()):(isN()&&window.trAll?window.trAll():(window.trSrc&&window.trSrc())))||[];let v=0;
  JOB=src.filter(s=>s.b-s.a>1e-6).map(s=>{const r={seg:s.seg,blank:!!s.blank,fz:s.fz||null,key:s.key,name:s.name,url:s.url,file:s.file,a:s.a,b:s.b,cn:s.cn,sp:s.sp,v0:v,v1:v+(s.b-s.a)};v=r.v1;return r});VD=v;
  const sig=JSON.stringify(JOB.map(r=>[r.key,+r.a.toFixed(3),+r.b.toFixed(3)]));if(sig!==jobSig){jobSig=sig;/* v573: 前の音を取っておき、同じ範囲はそこから切り出す(全部読み直さない) */if(audio&&audio.parts)audPrev=audio;audio=null;wfPk=null}
  const n=new Set(JOB.filter(r=>!r.blank).map(r=>r.key)).size;$('job').textContent=JOB.length?'カットした動画: '+n+'本・'+JOB.length+'範囲・合計 '+fm(VD)+(SR?' ・タイムラインで選んだ範囲だけ':''):'カットページで残す範囲を作ってください'}
const fromV=v=>{if(!JOB.length)return null;let r=JOB.find(q=>v>=q.v0&&v<q.v1);if(!r)r=v<JOB[0].v0?JOB[0]:JOB[JOB.length-1];return {r,t:r.a+Math.max(0,Math.min(r.b-r.a,v-r.v0))}};
/* v260: 同じ動画が空白などで分かれている所では、行の頭は後ろの範囲、行の終わりは前の範囲で探す(空白の直後の行が空白の前に来ていた) */
const toV=(k,t,end)=>{const r=JOB.find(q=>q.key===k&&(end?t>q.a+1e-3&&t<=q.b+0.002:t>=q.a-0.002&&t<q.b-1e-3))||JOB.find(q=>q.key===k&&t>=q.a-0.002&&t<=q.b+0.002);return r?r.v0+Math.max(0,Math.min(r.b-r.a,t-r.a)):null};
/* 保存用に元動画の時間を書き込む */
/* v231: 残す範囲の端で切れている行(ca/cb)は、端を動かしていなければ元の時間を残す(範囲を広げ直したら元に戻る) */
function ann(list){(list||[]).forEach(g=>{if(g.va!=null){const q=fromV(g.va);if(q){g.vka=q.r.key;g.voa=q.t}}const s=fromV(g.a),e=fromV(Math.max(g.a,g.b-1e-4));if(!s||!e)return;
  if(!(g.ca!=null&&Math.abs(g.a-g.ca)<1e-6)){g.ka=s.r.key;g.oa=s.t;delete g.ca}
  if(!(g.cb!=null&&Math.abs(g.b-g.cb)<1e-6)){g.kb=e.r.key;g.ob=e.t+1e-4;delete g.cb}})}
/* v766: 変更済みの印(g.ed)と⧉一括変更。保存のたびに字幕ごとの見た目を前回と比べる。
   変わった字幕: 一括変更オフ=変更済みにする(クリップの色が変わる)。オン=見た目の変更を、この字幕ページの変更済みでない同じ種類の字幕全部に入れる(変更済みにはしない)。
   文字の変更はいつもその字幕だけ・変更済み。時間(クリップの位置・長さ)・タップ・再生ヘッドは対象外 */
const ED_NV=new Set(['o0','a','b','w','ka','oa','kb','ob','ca','cb','spv','spm','id','grp','gall','ed','en','ens','edy','eol','man','sec','gap','bl','cn','f0','an','sp0']),ED_TX=new Set(['t','br','cs']);
const edB=new WeakMap(),edOk=g=>g&&!g.gap&&!g.bl&&typeof g.t==='string';
const edSig=g=>{const o={};Object.keys(g).sort().forEach(k=>{if(!ED_NV.has(k)&&g[k]!==undefined)o[k]=g[k]});return JSON.stringify(o)};
function edBase(list){(list||[]).forEach(g=>{if(!edOk(g))return;if(!edB.has(g))edB.set(g,edSig(g));if(g.o0==null&&!g.ed)g.o0=edSig(g)/* v767: 生成した時の状態 */})}
/* v767: ⏮ 選んだ字幕を生成した時(一括変更で変わった後ならその時)の状態に戻す。変更済みの印も消す */
/* v780: お知らせは再生画面にも出す(下の文字だけだと見えず「効かない」ように見えた)。
   生成した時の記録(o0)が無い字幕(v767より前に変更した字幕)は、文字と時間以外の見た目を外して、テンプレートのデフォルトを入れ直す */
window.subReset0=()=>{const say=m=>{st(m);try{showFn(m)}catch(_){}};if(!cur||!sel||!edOk(sel)){say('戻す字幕を選んでください');return}const g=sel;
  if(g.o0!=null&&!g.ed&&edSig(g)===g.o0){say('⎌ もう生成した時の状態です');return}
  if(g.o0!=null){const o=JSON.parse(g.o0);Object.keys(g).forEach(k=>{if(!ED_NV.has(k))delete g[k]});Object.assign(g,o)}
  else{const KP=new Set(['sp','an','anU']);Object.keys(g).forEach(k=>{if(!ED_NV.has(k)&&!ED_TX.has(k)&&!KP.has(k))delete g[k]});stDefOn(g);g.o0=edSig(g)}
  delete g.ed;edB.set(g,edSig(g));saveR(view.m,cur.r);drawResults();showOv(pos);say('⎌ 生成した時の状態に戻しました')};
/* v779: 字幕テンプレート(g.sp)が変わった字幕は、位置(pz/ox/oy/osc)を新しいテンプレートに合わせる。
   以前は前のテンプレートの位置(ox/oy/osc)が残り、新しいテンプレートに位置が無いと前の位置のまま出ていた(シネマ→YouTubeで位置が変わらない等) */
/* v793: テンプレートが変わった時は、改行(行数・1行の文字数)も新しいテンプレートの「文字数・改行」に合わせる。
   2行まで=1行の文字数を超えたら中で改行し直す。前のテンプレートが2行までで、新しいのが改行しないなら改行を外す。
   ここで変えた改行は「文字の変更」扱いにしない(RBF)。一括変更では、変わった字幕それぞれで合わせ直す */
const RBF=new WeakSet();
function tplSync(g,oldSp){if((oldSp||'')===(g.sp||''))return;const A=stAll(),T=A[STK(g)];if(!T)return;
  if(Array.isArray(T.pos)){const p=(g.pz&&T.pos.find(z=>z.id===g.pz))||(T.dpz&&T.pos.find(z=>z.id===T.dpz));if(p)stPz(g,p);else if(T.svo){stPosClr(g);svoOn(g,T)}else if(g.pz)stPosClr(g)}sroOn(g,T);
  /* v926: 文字数・改行はテンプレートごとには持たない(字幕生成の時に決める)ので、テンプレートを変えても改行は変えない */}
function edReT(g,prev){let o=null;try{o=JSON.parse(prev)}catch(_){return}tplSync(g,o.sp)}
function edScan(list){if(!list||isN())return;const ch=[];list.forEach(g=>{if(!edOk(g))return;{const p0=edB.get(g);if(p0!=null)edReT(g,p0)}const s=edSig(g),p=edB.get(g);if(p!=null&&p!==s)ch.push([g,JSON.parse(p),JSON.parse(s)])});
  let src=null,vk=null,rv=0;const RM=!!window.subRng,RS=window.subRngSel||new Set();
  ch.forEach(([g,o,n])=>{/* v776: 範囲オンの時、選んでいない字幕の変更は元に戻す */if(RM&&!RS.has(g)){Object.keys(g).forEach(k=>{if(!ED_NV.has(k))delete g[k]});Object.assign(g,o);rv++;return}
    const ks=new Set([...Object.keys(o),...Object.keys(n)]),v=[];let tx=false;ks.forEach(k=>{if(JSON.stringify(o[k])===JSON.stringify(n[k]))return;if(k==='br'&&RBF.has(g))return;if(ED_TX.has(k))tx=true;else v.push(k)});
    if(tx||!(window.bulkMode||RM)||g.ed){if(tx||v.length)g.ed=1;if(RM&&g.ed)RS.delete(g);return}
    if(v.length&&!src){src=n;vk=v}});
  if(src){const n=src,K=gKd(ch.find(c=>c[2]===n)[0]),own=new Set(ch.map(c=>c[0]));list.forEach(x=>{if(own.has(x)||!edOk(x)||x.ed||(RM?!RS.has(x):gKd(x)!==K))return;const os=x.sp;vk.forEach(k=>{if(n[k]===undefined)delete x[k];else x[k]=JSON.parse(JSON.stringify(n[k]))});if(vk.includes('sp'))tplSync(x,os);x.o0=edSig(x)});own.forEach(x=>{if(!x.ed)x.o0=edSig(x)})}
  list.forEach(g=>{RBF.delete(g);if(edOk(g))edB.set(g,edSig(g))});if(rv){st('範囲で選んだ字幕だけ変更できます');try{showOv()}catch(_){}}if(ch.length)try{drawWf()}catch(_){}}
/* 字幕の結果は動画ごとに保存(res_モデル|動画key) */
const rk=k=>'res_'+k+'|'+(k==='nar'?'ALL':((JOB.find(r=>!r.blank)||{}).key||''));
/* v259: 字幕ページの「ひとつ戻る」(スマホの戻る操作)。保存のたびに全結果の写しを積む */
const UH=[],UR=[];let uhLock=false;
const uhSnap=()=>JSON.stringify(Object.keys(R).map(k=>[k,{raw:R[k].raw,fix:R[k].fix,rawOut:R[k].rawOut,fixOut:R[k].fixOut,sem:R[k].sem}]));/* v1053: SE(再生ヘッドに入れたSE)も↺で戻る */
/* v723: 履歴=字幕の写し(r)+動画の目印(vs)・写し(v)・中間点(m)。字幕ページで動画を削除・分割・伸ばした時も↺で戻る */
const vSig=()=>window.segSig?window.segSig():'';
const uhFull=()=>({r:uhSnap(),vs:vSig(),v:window.segSnap?window.segSnap():null,m:window.mkSnap?window.mkSnap():null});
const uhSame=(e,r,vs)=>!!e&&e.r===r&&e.vs===vs;
const uhPush=()=>{if(uhLock)return;const r=uhSnap(),vs=vSig();if(uhSame(UH[UH.length-1],r,vs))return;UR.length=0;UH.push({r,vs,v:window.segSnap?window.segSnap():null,m:window.mkSnap?window.mkSnap():null});if(UH.length>40)UH.splice(1,1)};
const uhInit=()=>{UH.length=0;UR.length=0;UH.push(uhFull())};
/* v723: 「戻す」(削除のお知らせ)で戻した後、履歴の一番上を今の状態に合わせる(合わないと次の↺が効かなかった) */
const uhFix=()=>{const r=uhSnap(),vs=vSig();if(uhSame(UH[UH.length-1],r,vs))return;if(UH.length>1&&uhSame(UH[UH.length-2],r,vs)){UR.length=0;UR.push(UH.pop());return}uhPush()};
const applySnap=(v,msg)=>{const S=new Map(JSON.parse(v));
  const bl=new Set();S.forEach(v=>[...(v.raw||[]),...(v.fix||[])].forEach(g=>{if(g.bl)bl.add(g.ka)}));
  const cur0=new Set();Object.values(R).forEach(r=>[...(r.raw||[]),...(r.fix||[])].forEach(g=>{if(g.bl)cur0.add(g.ka)}));
  cur0.forEach(ka=>{if(!bl.has(ka)&&window.blankDel)window.blankDel(ka)});
  S.forEach((v,k)=>{if(!R[k])return;['raw','fix','rawOut','fixOut','sem'].forEach(q=>{if(v[q]===undefined)delete R[k][q];else R[k][q]=v[q]})});
  uhLock=true;reJob();Object.keys(R).forEach(k=>saveR(k,R[k]));uhLock=false;
  /* v715: ↺⟳で再生ヘッドが字幕の頭へ飛ばない */sel=null;rKeep=true;drawResults();st(msg);setTimeout(()=>{if($('st').textContent===msg)st('')},1500)};
const applyFull=(e,msg)=>{if(e.vs!==vSig()){uhLock=true;try{if(e.v&&window.segRest)window.segRest(e.v);if(e.m&&window.mkRest)window.mkRest(e.m)}catch(_){}uhLock=false}applySnap(e.r,msg)};
/* v749: ⏸一時停止。再生ヘッドの位置の映像を静止画にして1秒止める(後ろは全部押し出す・縮めない)。止めている所で押すと長さの窓を開く */
async function fzGrab(r,t){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';let ou=null;
  try{v.src=r.url||(r.file?(ou=URL.createObjectURL(r.file)):'');if(!v.src)return null;
    await new Promise((ok,ng)=>{const to=setTimeout(()=>ng(new Error('timeout')),10000);v.addEventListener('loadeddata',()=>{clearTimeout(to);ok()},{once:true});v.addEventListener('error',()=>{clearTimeout(to);ng(new Error('load'))},{once:true})});
    const T=Math.max(0,Math.min(t,(v.duration||t+1)-0.05));await new Promise((ok,ng)=>{const to=setTimeout(()=>ng(new Error('seek')),10000);v.addEventListener('seeked',()=>{clearTimeout(to);ok()},{once:true});v.currentTime=T});
    const w=v.videoWidth,h=v.videoHeight;if(!w||!h)return null;const k=Math.min(1,1920/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(v,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.9)}
  catch(e){return null}finally{try{v.removeAttribute('src');v.load()}catch(_){}if(ou)URL.revokeObjectURL(ou)}}
let fzBusy=false;
/* v750: フリーズを入れた所にかかっている字幕は、そこで2つに分ける(どちらも同じ文字。2つ目はSE・枠の設定なし) */
function fzSplit(key,t){let n=0;Object.values(R).forEach(r=>['raw','fix'].forEach(q=>{const L=r[q];if(!Array.isArray(L))return;for(let i=L.length-1;i>=0;i--){const g=L[i];if(!g||g.gap||g.bl||g.ka!==key||g.kb!==key)continue;
  if(g.oa<t-0.05&&g.ob>t+0.05){const g2={...g,oa:t};delete g2.se;GHK.forEach(f=>delete g2[f]);g.ob=t;L.splice(i+1,0,g2);n++}}}));return n}
window.subPause=async()=>{if(!cur||fzBusy)return;stopV&&stopV();const v=pos;
  const on=JOB.find(r=>r.blank&&r.fz&&v>=r.v0-1e-3&&v<r.v1-1e-3);if(on){fzSheet(on.key,false);return}
  const r=JOB.find(q=>!q.blank&&v>=q.v0-1e-3&&v<q.v1-1e-3)||JOB.find(q=>!q.blank&&v>=q.v0-1e-3&&v<=q.v1+1e-3);if(!r||!window.fzIns){st('ここにはフリーズを入れられません');return}
  const t=r.a+Math.max(0,Math.min(r.b-r.a,v-r.v0));fzBusy=true;st('静止画を作っています…');
  try{const u=await fzGrab(r,t);if(!u){st('静止画を作れませんでした');return}const h0=UH.length;const bk=window.fzIns(r.key,t,1,u);if(!bk){st('フリーズを入れられませんでした');return}
    fzSplit(r.key,t);reJob();save();drawResults();{const B=JOB.find(q=>q.key===bk);showAt(B?B.v0+0.01:pos)}/* v750: 静止画が見えるように少し中へ */st('🧊 フリーズを1秒入れました');fzSheet(bk,true,h0)}finally{fzBusy=false}};
/* 長さの窓(0.5〜5秒・すぐ反映)。v750: ×=変えずに戻る(新しく入れた時はフリーズごと消す)・🗑削除・決定=このまま閉じる。窓の中の変更は↺1回で戻るよう1つにまとめる */
function fzSheet(bk,fresh,h0){const I=window.fzAt&&window.fzAt(bk);if(!I)return;const L0=I.sec;if(h0==null)h0=UH.length;
  const apply=L=>{if(window.blankSet&&window.blankSet(bk,L)){reJob();save();drawResults();showAt(pos)}};
  const back=()=>{if(UH.length>h0){UH.length=Math.max(1,h0);UR.length=0;applyFull(UH[UH.length-1],'')}};
  const one=()=>{if(UH.length>h0+1){const last=UH[UH.length-1];UH.splice(h0,UH.length-h0,last);UR.length=0}};
  sheet((b0,close0)=>{const close=()=>{one();close0()};const b=document.createElement('div');b.id='t_fzS';b.style.cssText='display:flex;flex-direction:column;gap:10px';b0.appendChild(b);const h=document.createElement('h2');h.textContent='🧊 フリーズの長さ';b.appendChild(h);
    const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin:8px 0';const i=document.createElement('input');i.type='range';i.min=0.5;i.max=5;i.step=0.1;i.value=Math.round(L0*10)/10;i.id='t_fzL';i.style.cssText='flex:1;min-width:0';i.setAttribute('aria-label','フリーズの長さ');
    const o=document.createElement('span');o.style.cssText='min-width:52px;text-align:right;font-weight:700';const sh=()=>{o.textContent=(+i.value).toFixed(1)+'秒'};sh();
    const nb=(t,d)=>{const x=document.createElement('button');x.type='button';x.textContent=t;x.className='no';x.style.cssText='flex:none;width:52px;min-width:52px;padding:0;font-size:22px';x.onclick=()=>{i.value=Math.max(0.5,Math.min(5,Math.round((+i.value+d)*10)/10));sh();apply(+i.value)};return x};
    i.oninput=sh;i.onchange=()=>apply(+i.value);r.append(nb('−',-0.1),i,nb('＋',0.1),o);b.appendChild(r);
    const p=document.createElement('p');p.style.cssText='font-size:12px;color:var(--muted);margin:2px 0 8px';p.textContent='止めている間は動画の音が消えます。後ろの動画・字幕・SEは、止めた分だけ後ろへずれます';b.appendChild(p);
    const w=document.createElement('div');w.style.cssText='display:grid;grid-template-columns:1fr 1fr 2fr;gap:6px';
    const cx=document.createElement('button');cx.type='button';cx.id='t_fzX';cx.textContent='×';cx.setAttribute('aria-label','変えずに戻る');cx.className='no';cx.style.fontSize='22px';cx.onclick=()=>{back();reJob();drawResults();showAt(pos);close0()};
    const dx=document.createElement('button');dx.type='button';dx.id='t_fzDel';dx.textContent='🗑 削除';dx.className='no';dx.style.color='var(--ng,#ff6b6b)';dx.onclick=()=>{if(window.blankDel)window.blankDel(bk);reJob();save();drawResults();showAt(pos);close()};
    const ok=document.createElement('button');ok.type='button';ok.id='t_fzOk';ok.textContent='決定';ok.onclick=close;w.append(cx,dx,ok);b.appendChild(w)})}
/* v734: 空白挿入ボタン(🧲の右)から呼ぶ。再生ヘッドの位置に空白を入れる。文字は最初から「サンプル」 */window.subAddBlank=()=>{if(!cur)return;addBlank({b:posSet?pos:(sel?sel.a:pos)},'s','サンプル')};
/* v879: ＋ = 再生ヘッドの位置に3秒の字幕クリップ「サンプルテキスト」を入れる。入れる列=今選んでいる字幕の列(選んでいなければ下=自分で追加する列)。テンプレートは画面の左上のボタン(フォルダ1)のテンプレート */
window.subAddSample=()=>{if(!cur||!cur.list)return;const v=posSet?pos:(sel&&!sel.gap?sel.a:pos),ln=sel&&!sel.gap?(sel.ln===1?1:0):window.txAR!=null?window.txAR:1,ng={a:v,b:v+3,t:'サンプルテキスト',sp:'m',spv:3,man:true};if(ln)ng.ln=1;
  /* v947: 同じ列の字幕に重ねない。再生ヘッドの所に既に字幕があれば警告して入れない。3秒入らなければ次の字幕の手前まで */
  {const same=cur.list.filter(x=>x&&!x.gap&&(x.ln===1?1:0)===(ln?1:0)&&x.b>x.a),E=0.05;
   if(same.some(x=>x.a<=v+E&&x.b>v+E)){try{showFn('ここには既に字幕があります')}catch(_){}try{st('ここには既に字幕があります（＋は字幕の無い所で押してください）')}catch(_){}try{navigator.vibrate&&navigator.vibrate([40,60,40])}catch(_){}return}
   const nx=same.filter(x=>x.a>v+E).reduce((m,x)=>Math.min(m,x.a),Infinity);
   if(nx-v<0.3){try{showFn('次の字幕までの隙間が短すぎます')}catch(_){}try{st('次の字幕までの隙間が短すぎて入れられません')}catch(_){}return}
   if(nx<ng.b)ng.b=nx;
   /* v1044: 動画の終わり(再生ヘッドが行ける所)より後ろへはみ出さない */if(isFinite(VD)&&VD>0&&ng.b>VD){if(VD-v<0.3){try{showFn('動画の終わりまでが短すぎます')}catch(_){}try{st('動画の終わりまでが短すぎて入れられません')}catch(_){}return}ng.b=VD}}
  try{const o=stAll(),f=tzFd('n',0),k=f!=null?stOrd().find(z=>o[z].fd===f):null;if(k)ng.sp=k;else ng.sp=STK({})}catch(_){}ng.spm=true;try{stDefOn(ng)}catch(_){}
  cur.list.push(ng);cur.list.sort((x,z)=>x.a-z.a);sel=ng;save();drawResults();try{showOv(v+.01)}catch(_){}try{st('字幕を入れました（'+(Math.round((ng.b-ng.a)*10)/10)+'秒・'+(ln?'下の列':'上の列')+'）')}catch(_){}};
window.subUndo=()=>{if(UH.length<2){st('これ以上戻せません');setTimeout(()=>{if($('st').textContent==='これ以上戻せません')st('')},1500);return}
  UR.push(UH.pop());applyFull(UH[UH.length-1],'元に戻した')};
/* v536: やり直し(⟳)。戻した状態をURに積み、新しい変更が入ったら捨てる */
window.subRedo=()=>{if(!UR.length){st('これ以上やり直せません');setTimeout(()=>{if($('st').textContent==='これ以上やり直せません')st('')},1500);return}
  const v=UR.pop();UH.push(v);applyFull(v,'やり直した')};
window.subForget=()=>{loadedFor=false;Object.keys(R).forEach(k=>delete R[k])};
const saveR=(k,r)=>{ann(r.raw);ann(r.fix);try{semMig(r);semPurge(r)}catch(e){console.warn('sem',e)}try{if(cur&&cur.r===r)edScan(cur.list)}catch(_){}blSync();uhPush();return kv(rk(k),r).then(x=>{try{window.subTLDirty&&window.subTLDirty()}catch(_){}return x})};
/* カットが変わっていたら仮想の時間を付け直す(残す範囲から外れた行は消える) */
/* v231: 範囲から外れた行は消さずに r.rawOut / r.fixOut にしまっておき、範囲を広げ直したら戻す */
function remap(list,r,k){if(!list)return list;const out=[],gone=[];list.concat(((r&&r[k+'Out'])||[]).filter(g=>!list.some(n=>subDup(n,g)))/* v904: しまっていた字幕が今の字幕の作り直し前なら戻さない */).forEach(g=>{if(g.ka==null){out.push(g);return}
  /* v1049: 空白字幕なのにお尻の印(kb)が無い(前の版で分割→つなげた字幕)は、空白の印を付け直す */if(g.bl&&g.kb==null&&!g.fz&&JOB.some(q=>q.blank&&q.key===g.ka)){g.kb=g.ka;g.ob=(g.oa||0)+Math.max(0.2,g.b-g.a)}
  /* v900: 空白字幕は、いつも空白の長さに合わせる(タイムラインで空白の長さを変えても連動)。v1045: 1つの空白を分割して複数の字幕がある時はそれぞれの位置のまま */if(g.bl&&g.ka&&g.ka===g.kb&&!g.fz&&blSolo(g,list)){const bq=JOB.find(q=>q.blank&&q.key===g.ka);if(bq&&bq.b-bq.a>0.05){g.oa=bq.a;g.ob=bq.b}}
  let a=toV(g.ka,g.oa),b=toV(g.kb,g.ob,true);delete g.ca;delete g.cb;
  if(a==null&&b==null){gone.push(g);return}
  /* v1035: 片方の端が範囲の外の時は、もう片方の端が入っている範囲の端まで。境目ちょうどの時は、その端が属する側の範囲を使う(前は前の範囲を選んで長さ0になり、字幕が消えていた) */
  if(a==null){const q=JOB.find(q=>b>q.v0+1e-6&&b<=q.v1+1e-6)||JOB.find(q=>b>=q.v0&&b<=q.v1);a=q?q.v0:b;g.ca=a}
  if(b==null){const q=JOB.find(q=>a>=q.v0-1e-6&&a<q.v1-1e-6)||JOB.find(q=>a>=q.v0&&a<=q.v1);b=q?q.v1:a;g.cb=b}
  if(b-a<0.05){delete g.ca;delete g.cb;gone.push(g);return}g.a=a;g.b=b;if(g.vka!=null){const v=toV(g.vka,g.voa);g.va=v!=null?v:a}out.push(g)});
  out.sort((x,y)=>x.a-y.a);list.splice(0,list.length,...out);ovFix(list);if(r){if(gone.length)r[k+'Out']=gone;else delete r[k+'Out']}return list}
/* v873: 字幕クリップが重ならないようにする。前のクリップのお尻が次の頭より後ろなら、次の頭まで縮める(v885: グループの中も対象) */
/* v904: 自動で作った字幕の「同じ所の作り直し」(元の時間がほぼ同じ・文字も似ている)を見分ける。2回目の自動生成で、範囲の外にしまっていた前の字幕が戻ってきて重なっていた */
const subAu=g=>g&&!g.gap&&typeof g.t==='string'&&!g.man&&!g.bl&&g.ka!=null&&g.ka===g.kb&&g.ob>g.oa;
const subSim=(x,y)=>{const A=[...String(x.t||'').replace(/\s/g,'')],B=[...String(y.t||'').replace(/\s/g,'')];if(!A.length||!B.length)return false;const m=new Map();A.forEach(c=>m.set(c,(m.get(c)||0)+1));let n=0;B.forEach(c=>{const k=m.get(c)||0;if(k>0){n++;m.set(c,k-1)}});return n/Math.max(A.length,B.length)>=0.6};
const subDup=(x,y)=>subAu(x)&&subAu(y)&&x.ka===y.ka&&(Math.min(x.ob,y.ob)-Math.max(x.oa,y.oa))>0.8*Math.min(x.ob-x.oa,y.ob-y.oa)&&subSim(x,y);
function ovFix(list){/* v904: 作り直しで重なった前の字幕(下の列に移っていた物も)は消す */if(list&&list.length){const del=new Set(),L=list.filter(subAu).sort((x,y)=>(x.ln===1?1:0)-(y.ln===1?1:0)||x.a-y.a);for(let i=0;i<L.length;i++){if(del.has(L[i]))continue;for(let j=i+1;j<L.length;j++){if(!del.has(L[j])&&subDup(L[i],L[j]))del.add(L[j])}}if(del.size){const keep=list.filter(g=>!del.has(g));list.splice(0,list.length,...keep)}}
  /* v879: 上の列と下の列は別々に重なりを直す */[0,1].forEach(r=>{const L=(list||[]).filter(g=>g&&!g.gap&&typeof g.t==='string'&&g.b>g.a&&(g.ln===1?1:0)===r).sort((x,y)=>x.a-y.a);for(let i=0;i+1<L.length;i++){const p=L[i],n=L[i+1];if(p.b>n.a+0.02&&n.a>p.a+0.05){p.b=n.a;delete p.cb}
  /* v901: 頭がほぼ同じ時間の2枚(2人が同時に喋った所)は、後ろの1枚を字幕2(下の列)へ移す。下の列も埋まっている時だけ、その時間を文字数の割合で前後に分ける */
  else if(p.b>n.a+0.02&&Math.abs(n.a-p.a)<=0.3){const lo=r===0?(list||[]).filter(g=>g&&!g.gap&&typeof g.t==='string'&&g.ln===1&&g.b>n.a+0.02&&g.a<n.b-0.02):[];
    if(r===0&&!lo.length){n.ln=1;delete n.cb}
    else{const s0=Math.min(p.a,n.a),e=Math.max(p.b,n.b),lp=[...String(p.t||'')].length||1,lq=[...String(n.t||'')].length||1,m=s0+(e-s0)*lp/(lp+lq);if(m-s0>=0.2&&e-m>=0.2){p.a=s0;p.b=m;n.a=m;n.b=e;delete p.ca;delete p.cb;delete n.ca;delete n.cb}}}
  }});return list}

/* ===== 1. ダウンロードリンク ===== */
function drawModelBtns(){const w=$('mdl');w.innerHTML='';SUBM().forEach(k=>{const b=document.createElement('button');b.textContent=MODELS[k].n;b.setAttribute('aria-pressed',String(k===model));
  b.onclick=()=>{model=k;try{localStorage.setItem('asrModel',k)}catch(e){}drawModelBtns();drawLinks();resolve()};w.appendChild(b)})}
function drawLinks(){const L=$('links');L.innerHTML='';const M=MODELS[model];
  $('dlNote').textContent=model==='sgpu'?'高精度版を速く動かす版です。高精度版を保存済みなら「encoder_model.onnx」(約350MB)だけ保存すればOKです。':model==='turbo'?'リンクを順にタップして保存(合計 約600MB・初回だけ)。turboは他の版と設定ファイルが違うので、全部保存してください。':model==='bts'?'言葉ごとの時間が取れる軽い版です。リンクを順にタップして全部保存してください(合計 約80MB)。軽い版と同じ名前ですが、新しく保存した方を使います。':model==='small'?'リンクを順にタップして保存(合計 約250MB)。軽い版を保存済みなら「共通」は不要です。':'リンクを順にタップして保存(合計 約80MB)。';
  [...JSONS,...onnx(model)].map(n=>[n,'https://huggingface.co/'+M.repo+'/resolve/main/'+(n.endsWith('.onnx')?'onnx/':'')+n+'?download=true']).concat([[WASM,wasmUrl]]).forEach(([n,u])=>{
    const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.dataset.n=n;a.textContent=n;
    const shared=n===WASM||(model==='sgpu'?n!=='encoder_model.onnx':!M.v3&&['preprocessor_config.json','tokenizer.json','tokenizer_config.json'].includes(n));
    if(shared){const sm=document.createElement('small');sm.textContent=n===WASM?'共通(全部の版で同じ)':model==='sgpu'?'共通(高精度版と同じ)':'共通(軽い版・高精度版で同じ)';a.appendChild(sm)}
    L.appendChild(a)});got()}

/* ===== 2. ファイルの振り分け ===== */
const norm=n=>n.toLowerCase().replace(/\s*[\(（]\d+[\)）]/g,'').replace(/(\.(txt|bin|download|crdownload))+$/,'');
const stem=n=>n.replace(/\.[^.]+$/,'');
function which(fn){const m=norm(fn),K=KNOWN();return K.find(n=>m===n)||K.find(n=>stem(m)===stem(n))||K.slice().sort((a,b)=>b.length-a.length).find(n=>m.includes(stem(n)))}
async function okFor(n,f,m=model){const M=MODELS[m];
  try{if(n==='config.json')return JSON.parse(await f.text()).d_model===M.dm;
    if(n==='preprocessor_config.json')return (JSON.parse(await f.text()).feature_size||80)===M.mel;
    if(n==='tokenizer.json'||n==='tokenizer_config.json')return (await f.text()).includes('<|yue|>')===M.v3;}catch(e){return false}
  return true}
/* v576: 版ごとのファイルの組を作る(時間付き(軽い)を、他の版と一緒に使うため) */
async function pickFiles(mk){const files=new Map(),model=mk;const g={};picked.forEach(f=>{const n=which(f.name);if(n)(g[n]=g[n]||[]).push(f)});
  for(const n of NEED(mk)){let c=(g[n]||[]).slice().sort((a,b)=>b.lastModified-a.lastModified);
    const ok=[];for(const f of c)if(await okFor(n,f,mk))ok.push(f);c=ok;
    /* v180: 軽い版・時間付きは部品が70MB未満(高精度版の同名ファイルを使わない) */
    if(n.endsWith('.onnx')&&(model==='base'||model==='bts'))c=c.filter(f=>f.size<70e6);
    if(n.endsWith('.onnx')&&c.length>1&&!MODELS[model].v3){c.sort((a,b)=>b.size-a.size);if(model==='base'||model==='bts')c.reverse();
      /* v179: 時間付きは軽い版と同じ名前なので、同じくらいの大きさの中で一番新しく保存した物 */
      if(model==='bts'){const s0=c[0].size;c=c.filter(f=>f.size<s0*1.15).sort((a,b)=>b.lastModified-a.lastModified)}}
    if(n==='generation_config.json')continue;
    if(c[0])files.set(n,c[0])}
  const cf=files.get('config.json'),gs=(g['generation_config.json']||[]).slice();
  if(gs.length){gs.sort((a,b)=>cf?Math.abs(a.lastModified-cf.lastModified)-Math.abs(b.lastModified-cf.lastModified):b.lastModified-a.lastModified);files.set('generation_config.json',gs[0])}
  return files}
async function resolve(){files=await pickFiles(model);
  const miss=got();$('mLbl').textContent=!picked.length?'ファイルを選ぶ(まとめて)':miss.length?'足りない: '+miss.join(', '):'全部そろいました ✓';ready()}
const got=()=>{const miss=NEED().filter(n=>!files.has(n));[...$('links').children].forEach(a=>a.classList.toggle('got',files.has(a.dataset.n)));return miss};
$('mIn').onchange=async e=>{const k=f=>f.name+'|'+f.size+'|'+f.lastModified,have=new Set(picked.map(k));[...e.target.files].forEach(f=>{if(!have.has(k(f)))picked.push(f)});e.target.value='';
  picked=picked.filter(f=>which(f.name));await resolve();kv('models2',picked)};
function ready(){const miss=got();const ok=T&&JOB.length&&!miss.length;$('go').disabled=!ok;
  if(!$('go').dataset.busy)st(ok?'':!T?'部品の読み込み中、または失敗しました。ページを開き直してください':!JOB.length?'':miss.length?'⚙設定の「音声認識の準備」で'+MODELS[model].n+'のファイルを選んでください(足りない: '+miss.length+'個)':'');
  if(miss.length&&!$('go').dataset.busy)$('setup').open=true;return ok}

/* ===== 音声(つなげた後の1本。再生と認識で共用) ===== */
let audio=null,audPrev=null;const clipPcm=new Map();
/* v611: 波形の読み込みを止める(audStop=今の読み込みを途中でやめる／wfOff=ページを開き直すまで波形を読み込まない) */let audStop=false,wfOff=false;const wfStop=()=>{audStop=true;wfOff=true;try{drawWf()}catch(e){}};
/* v573: 前に作った音(audPrev)に、同じ動画のこの範囲が丸ごと入っていれば、そこから切り出す */
const audReuse=r=>{const P=audPrev;if(!P||!P.parts)return null;const q=P.parts.find(q=>q.key===r.key&&q.a<=r.a+1e-3&&q.b>=r.b-1e-3);if(!q)return null;
  const s=q.o+Math.max(0,Math.round((r.a-q.a)*SR)),e=Math.min(q.o+q.n,s+Math.round((r.b-r.a)*SR));return e>s?P.pcm.subarray(s,e):null};
async function pcmOf(r){if(clipPcm.has(r.key))return clipPcm.get(r.key);
  const ac=new AudioContext({sampleRate:SR});const buf=await ac.decodeAudioData(await r.file.arrayBuffer());ac.close();
  let src=buf.getChannelData(0);
  if(buf.numberOfChannels>1){const b=buf.getChannelData(1),m=new Float32Array(src.length);for(let i=0;i<m.length;i++)m[i]=(src[i]+b[i])/2;src=m}
  clipPcm.set(r.key,src);return src}
async function getAudio(){if(audio)return audio;
  if(rendOK()){const ac=new AudioContext({sampleRate:SR});const buf=await ac.decodeAudioData(await REND.blob.arrayBuffer());ac.close();
    let src=buf.getChannelData(0);if(buf.numberOfChannels>1){const b=buf.getChannelData(1),m=new Float32Array(src.length);for(let i=0;i<m.length;i++)m[i]=(src[i]+b[i])/2;src=m}
    const N=src.length,pcm=new Float32Array(N+2*SR);pcm.set(src);let pk=0;for(let i=0;i<N;i++){const v=Math.abs(pcm[i]);if(v>pk)pk=v}audio={pcm,dur:N/SR,pk};return audio}
  const parts=[],pi=[];let N=0;
  /* v574: 音の長さを必ず「残す範囲の長さ」にそろえる(動画より音が短い時など、後ろの字幕が全部ずれるのを防ぐ) */
  const fit=(r,x)=>{const L=Math.max(0,Math.round((r.b-r.a)*SR));if(x.length===L)return x;if(x.length>L)return x.subarray(0,L);const y=new Float32Array(L);y.set(x);return y};
  for(const r of JOB){if(audStop)throw new Error('stopped');if(r.blank){const x=new Float32Array(Math.round((r.b-r.a)*SR));parts.push(x);N+=x.length;continue}
    {let x=audReuse(r);if(x){x=fit(r,x);pi.push({key:r.key,a:r.a,b:r.b,o:N,n:x.length});parts.push(x);N+=x.length;continue}}
    pi.push({key:r.key,a:r.a,b:r.b,o:N,n:0});
    /* v346: 大きい動画は使う所だけ読む */
    if(r.file&&r.file.size>150e6){const x=fit(r,await window.xAudR(r,r.a,r.b,{sr:SR}));pi[pi.length-1].n=x.length;parts.push(x);N+=x.length;continue}
    const p=await pcmOf(r),s=Math.max(0,Math.round(r.a*SR)),e=Math.min(p.length,s+Math.round((r.b-r.a)*SR));const x=fit(r,p.subarray(s,e));pi[pi.length-1].n=x.length;parts.push(x);N+=x.length}
  if(audStop)throw new Error('stopped');
  const pcm=new Float32Array(N+2*SR);let o=0;parts.forEach(x=>{pcm.set(x,o);o+=x.length});audPrev=null;
  let pk=0;for(let i=0;i<N;i++){const v=Math.abs(pcm[i]);if(v>pk)pk=v}
  audio={pcm,dur:N/SR,pk,parts:pi};return audio}

/* 処理中は画面をスリープさせない */
let wake=null,working=false;window.subBusy=()=>working;/* v648: 字幕ページが処理中の間は裏の準備をしない */
/* v469: アプリ(箱 ver6〜)なら閉じても続くので、そう案内する */const BGTIP=window.BakuApp&&window.BakuApp.bgStart?'\n画面を消したり閉じたりしても大丈夫です(通知の間は続きます)':'\n終わるまで画面を消さないでください';
/* v467: 時間がかかる作業(書き出し・文字起こし)の間は、アプリ(箱 ver6〜)に「処理中」の通知を出してもらい、画面を消しても・ホームに戻っても続ける */
/* v469: フリーズしていないか分かるように、作業中は右上に毎秒進む時計と経過時間を出す(止まったら固まっている)。通知にも進み具合と更新時刻を出す */
{let hb=null,t0=0,lastN='',lastS=0;
setInterval(()=>{const A=window.BakuApp,on=!!(window.isBusy&&isBusy()||working||window._tBusy),now=new Date(),hm=now.toTimeString().slice(0,8);
  if(on&&!hb){t0=Date.now();hb=document.createElement('div');hb.id='hbeat';hb.style.cssText='position:fixed;right:8px;top:8px;z-index:100001;background:rgba(0,0,0,.75);color:#7f7;font:600 13px/1.3 var(--mono,monospace);padding:4px 8px;border-radius:8px;pointer-events:none';document.body.appendChild(hb)}
  if(!on&&hb){hb.remove();hb=null}
  const el=Math.floor((Date.now()-t0)/1000),es=Math.floor(el/60)+':'+String(el%60).padStart(2,'0');
  if(hb)hb.textContent=(now.getSeconds()%2?'●':'○')+' 動作中 '+hm+'（経過 '+es+'）';
  if(!A||!A.bgStart)return;
  /* v650: 書き出しの準備を裏で続けている間(画面を消した時・他のアプリの間)も通知を出す */const bp=on?'':(window.xbgFgMsg&&window.xbgFgMsg())||'';
  if(!on&&!bp){if(window._bgOn){window._bgOn=false;try{A.bgStop()}catch(e){}}return}
  const msg=bp||((working?($('rSt')&&$('rSt').textContent):(($('pvMsg')&&$('pvMsg').textContent)||($('msg')&&$('msg').textContent)))||(working?'文字起こし中…':'書き出し中…')).split('\n')[0];
  const n=bp?bp+'　更新 '+hm:msg+'　更新 '+hm+'（経過 '+es+'）';
  if(!window._bgOn||Date.now()-lastS>=5000&&n!==lastN){window._bgOn=true;lastN=n;lastS=Date.now();try{A.bgStart(n)}catch(e){}}},1000)}
async function wakeOn(){try{if(working&&navigator.wakeLock&&document.visibilityState==='visible')wake=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',wakeOn);

/* ===== 文字起こし ===== */
let asr=null,asrKey='',wordOK=null,wordErr='';
const fms=x=>{x=Math.max(0,Math.round(x));return Math.floor(x/60)+'分'+String(x%60).padStart(2,'0')+'秒'};
const fm=x=>{x=Math.max(0,Math.round(x));return x>=60?Math.floor(x/60)+'分'+String(x%60).padStart(2,'0')+'秒':x+'秒'};
/* v374: 字幕ページの範囲と「自動生成」 */
/* v480: 「ここから・全体・ここまで」はやめて「再生成」(字幕が無い時は押せない) */
function rgDraw(){const b=$('regen');if(b)b.disabled=working||!(cur&&cur.list&&cur.list.length);drawWf()}
$('regen').onclick=()=>{if(working||!(cur&&cur.list&&cur.list.length))return;if(!JOB.length){st('先にカットページで残す範囲を作ってください');return}
  if(!ready()){ask('先に⚙設定の「音声認識の準備」でファイルを選んでください','設定を開く',()=>{const b=document.getElementById('setBtn');b&&b.click()});return}
  ask('合っている字幕はそのまま残し、字幕が入っていない所と、文字数が'+MAXL()+'文字より多い行だけ作り直します。','再生成',()=>{REGEN={m:view.m,list:cur.list};$('go').click()})};
/* v482: 英語字幕 = 今の字幕の文字を Claude(APIキー)で英語にして g.en に入れる */
$('enB').onclick=()=>{if(working||!cur)return;const L=cur.list.filter(x=>!x.gap&&!x.bl&&typeof x.t==='string'&&x.t.trim()).sort((u,v)=>u.a-v.a);if(!L.length)return;
  const key=window.apiKey&&apiKey();if(!key){ask('先に⚙設定の「AI」でAPIキーを入れてください','設定を開く',()=>{const b=document.getElementById('setBtn');b&&b.click()});return}
  const has=L.some(x=>x.en);ask((has?'英語字幕を作り直します。\n':'')+L.length+'行の字幕を英語にします。\n(Claude '+(window.apiModelName?apiModelName():'')+'・少し料金がかかります)','英語字幕',async()=>{
    working=true;$('enB').disabled=true;$('regen').disabled=true;const r=cur.r,m=view.m;
    try{const N=120;for(let i=0;i<L.length;i+=N){st('英語に翻訳中… '+i+' / '+L.length);const part=L.slice(i,i+N),ctx=L.slice(Math.max(0,i-8),i).map(x=>x.t);
        const out=await window.claudeTr(part.map(x=>x.t),ctx);assignEnglish(part,out)}
      await saveR(m,r);st('英語字幕を入れました ✓ '+L.length+'行');drawResults();showOv()}
    catch(e){st('英語字幕を作れませんでした: '+(e&&e.message||e))}
    working=false;drawResults()})};
/* v485: 英語調整 = 選んだ行の英語の大きさ(ens)・上下(edy)・縁取り(eol)。適用=この行だけ、全てに適用=英語のある行全部 */
$('enA').onclick=()=>{if(working||!cur)return;const g=sel&&!sel.gap&&sel.en?sel:cur.list.find(x=>x.en);if(!g)return;if(g!==sel)pick(g);const S=window.enSt(),k0={ens:g.ens,edy:g.edy,eol:g.eol};
  sheet((b,close)=>{b.parentNode.style.background='transparent';const h=document.createElement('h2');h.textContent='英語調整: '+g.en.slice(0,40);b.appendChild(h);
    const rows=[['大きさ','ens',.5,2,.05,1,v=>Math.round(v*100)+'%'],['上下','edy',-15,15,.5,0,v=>(v>0?'+':'')+v],['ストローク','eol',0,.5,.02,S.ol,v=>v.toFixed(2)]];
    rows.forEach(([lb,k,mn,mx,st0,df,fmt])=>{const r=document.createElement('label');r.style.cssText='display:flex;align-items:center;gap:8px;font-size:14px;color:var(--fg)';
      r.innerHTML='<span style="flex:none;width:5.5em"></span><input type="range" style="flex:1"><span style="flex:none;width:3.5em;text-align:right"></span>';r.firstChild.textContent=lb;const i=r.children[1],v=r.children[2];
      i.min=mn;i.max=mx;i.step=st0;i.value=g[k]!=null?g[k]:df;const sh=()=>v.textContent=fmt(+i.value);sh();i.oninput=()=>{sh();g[k]=+i.value;showOv()};b.appendChild(r)});
    const w=document.createElement('div');w.className='three';const n=document.createElement('button');n.className='no';n.textContent='やめる';n.onclick=()=>{Object.entries(k0).forEach(([k,v])=>{if(v==null)delete g[k];else g[k]=v});close();showOv()};
    const one=document.createElement('button');one.className='no';one.textContent='適用';one.onclick=()=>{close();saveR(view.m,cur.r);showOv();st('この行の英語を調整しました')};
    const all=document.createElement('button');all.textContent='全てに適用';all.onclick=()=>{let c=0;cur.list.forEach(x=>{if(!x.en||x===g)return;['ens','edy','eol'].forEach(k=>{if(g[k]==null)delete x[k];else x[k]=g[k]});c++});close();saveR(view.m,cur.r);showOv();st('英語のある'+(c+1)+'行に適用しました')};
    w.append(n,one,all);b.appendChild(w)})};
/* v926: ドラム(縦にスクロールして真ん中の数字を選ぶ)。lab=見出し、vals=選べる数字、cur=今の数字、fmt=表示、on=変わった時 */
function drum(lab,id,vals,cur,fmt,on){const H=40,w=document.createElement('div');w.style.cssText='display:flex;flex-direction:column;gap:2px';const t=document.createElement('div');t.textContent=lab;t.style.cssText='font-size:13px;color:var(--muted);text-align:center';
  const box=document.createElement('div');box.style.cssText='position:relative;height:'+H*3+'px;border:1px solid var(--line,#555);border-radius:10px;overflow:hidden';const band=document.createElement('div');band.style.cssText='position:absolute;left:0;right:0;top:'+H+'px;height:'+H+'px;background:rgba(255,255,255,.08);border-top:1px solid var(--accent);border-bottom:1px solid var(--accent);pointer-events:none';
  const sc=document.createElement('div');sc.id=id;sc.style.cssText='position:absolute;inset:0;overflow-y:auto;scroll-snap-type:y mandatory;scrollbar-width:none;overscroll-behavior:contain;touch-action:pan-y;padding:'+H+'px 0';
  const its=vals.map(v=>{const d=document.createElement('div');d.textContent=fmt(v);d.dataset.v=v;d.style.cssText='height:'+H+'px;line-height:'+H+'px;text-align:center;font-size:18px;font-weight:700;scroll-snap-align:center;color:var(--fg,#fff);opacity:.45';sc.appendChild(d);return d});
  let ix=Math.max(0,vals.indexOf(cur));const paint=()=>its.forEach((d,i)=>d.style.opacity=i===ix?'1':'.45');paint();
  sc.addEventListener('scroll',()=>{const i=Math.max(0,Math.min(vals.length-1,Math.round(sc.scrollTop/H)));if(i!==ix){ix=i;paint();on(vals[ix])}});
  its.forEach((d,i)=>d.addEventListener('click',()=>sc.scrollTo({top:i*H,behavior:'smooth'})));
  box.append(sc,band);w.append(t,box);requestAnimationFrame(()=>{sc.scrollTop=ix*H});return w}
$('auto').onclick=()=>{if(working)return;if(!JOB.length){st('先にカットページで残す範囲を作ってください');return}
  if(!ready()){ask('先に⚙設定の「音声認識の準備」でファイルを選んでください','設定を開く',()=>{const b=document.getElementById('setBtn');b&&b.click()});return}
  const on=RG&&(RG.a!=null||RG.b!=null),has=SUBM().some(k=>R[k]&&R[k].raw&&R[k].raw.length);
  /* v762: 自動生成の前に、どの字幕テンプレートで作るか聞く(1つしか無ければ聞かない)。選んだものが「デフォルト」になり、新しい字幕に入る */
  /* v823: 自動生成のテンプレートは基本字幕のフォルダのものから選ぶ。画面は隠さず、下に小さく出す。1回タップ=選ぶ(サンプルを画面に出す)。選んでいないボタンは枠だけ */
  const run=()=>{const o=stAll(),L0=stOrd(false),L=(()=>{const f=L0.filter(k=>o[k].fd==='基本字幕');return f.length?f:L0})();/* v926: テンプレートが1つでも、文字数・行数を決めるために欄を出す */
    let cu=o.dsp&&L.includes(o.dsp)?o.dsp:L[0];const sel0=sel;const old=document.getElementById('t_gpick');if(old)old.remove();
    const back=()=>{sel=sel0;try{showOv(pos)}catch(_){}};
    const P=document.createElement('div');P.id='t_gpick';P.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:9400;background:rgba(18,20,28,.94);border:1px solid var(--line);border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:8px';
    const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px';P.appendChild(row);const bs=[];
    const paint=()=>bs.forEach(([k,x])=>{const on=k===cu;x.style.cssText='flex:1 1 auto;min-height:44px;padding:0 14px;border-radius:10px;font-size:15px;font-weight:700;color:'+(on?'var(--accent-fg,#fff)':'var(--fg,#fff)')+';background:'+(on?'var(--accent)':'transparent')+';border:2px solid '+(on?'var(--accent)':'var(--line,#666)')});
    const smp=()=>{try{sel={t:'サンプル字幕',a:0,b:2,sp:cu};sel.t=smpTxt(MAXC);stDefOn(sel)/* v832: サンプルにもテンプレートの位置・大きさを入れる(前は元の位置の大きさで見えていた) */;showOv0()}catch(_){}};
    if(L.length>1)L.forEach(k=>{const x=document.createElement('button');x.type='button';x.textContent=o[k].n||STN[k]||'字幕';bs.push([k,x]);x.onclick=()=>{cu=k;paint();smp()};row.appendChild(x)});else row.remove();paint();
    /* v926: 文字数・行数のドラム(前に生成した数字が入る)。回すと画面のサンプルも変わる */const GV=genGet();let gMc=GV.mc,gLn=GV.ln;{const dr=document.createElement('div');dr.id='t_gDr';dr.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
      dr.append(drum('文字数','t_gMc',Array.from({length:26},(_,i)=>i+5),gMc,v=>v+'文字',v=>{gMc=v;MAXC=v;smp()}),drum('行数','t_gLn',[1,2,3],gLn,v=>v+'行',v=>{gLn=v}));P.appendChild(dr)}
    const ft=document.createElement('div');ft.style.cssText='display:grid;grid-template-columns:1fr 2fr;gap:8px';
    const no=document.createElement('button');no.type='button';no.textContent='閉じる';no.style.cssText='min-height:44px;border-radius:10px;font-weight:700;color:var(--fg,#fff);background:transparent;border:2px solid var(--line,#666)';no.onclick=()=>{P.remove();SELGEN=null;mcSync();back()};
    const go=document.createElement('button');go.type='button';go.textContent='字幕生成を開始する';go.style.cssText='min-height:44px;border-radius:10px;font-weight:700;color:var(--accent);background:transparent;border:2px solid var(--accent)';go.onclick=()=>{const q=stAll();q.dsp=cu;stSave(q);genPut(gMc,gLn);P.remove();back();$('go').click()};
    ft.append(no,go);P.appendChild(ft);document.body.appendChild(P);/* v897: 再生画面だけ見える・触れる。外をタップ=やめる */window.gdHole&&gdHole(P,{holes:window.gdVid,close:()=>no.click()});smp()};
  /* v808: 一括変更(範囲指定)がオンの時は、選んだ字幕の範囲だけ作り直す */
  if(window.subRng&&!isN()){const S=[...window.subRngSel].filter(g=>cur&&cur.list.includes(g)).sort((x,y)=>x.a-y.a);if(!S.length){st('作り直す字幕を選んでください');return}
    const M=[];S.forEach(g=>{const l=M[M.length-1];if(l&&g.a<=l[1]+0.05)l[1]=Math.max(l[1],g.b);else M.push([g.a,g.b])});
    ask('選んだ '+S.length+' 個の字幕（'+M.length+'か所）だけ作り直します。\nそれ以外の字幕はそのまま残ります。','自動生成',()=>{SELGEN=M;window.subRngSet&&window.subRngSet(false);run()});return}
  if(on)ask(fmtT(RG.a||0)+'〜'+fmtT(RG.b==null?VD:RG.b)+' の字幕を作り直します。\n範囲の外の字幕はそのまま残ります。','自動生成',run);
  else if(has)ask('全体の字幕を作り直します。\n今の字幕は置き換わります。','自動生成',run);else run()};
$('go').onclick=async()=>{if(!JOB.length)return;const SG=SELGEN;SELGEN=null;
  working=true;wakeOn();$('go').disabled=true;$('go').dataset.busy='1';$('setup').open=false;stopPlay();const t0=performance.now(),M=MODELS[model],mk=model;
  try{
    const env=T.env;
    env.allowLocalModels=false;env.useBrowserCache=false;env.useCustomCache=true;
    env.customCache={match:async r=>{const u=typeof r==='string'?r:r.url;const n=u.split('?')[0].split('/').pop();const f=files.get(n);return f?new Response(f):undefined},put:async()=>{}};
    env.backends.onnx.wasm.wasmBinary=await files.get(WASM).arrayBuffer();
    env.backends.onnx.wasm.numThreads=1;
    st('音声を取り出し中…');
    const {pcm,dur,pk}=await getAudio();
    const key=mk+files.get(onnx(mk)[0]).size+(M.v3?devPref:'');let dev='wasm';
    if(!asr||asrKey!==key){asr=null;wordOK=null;wordErr='';
      if(M.v3&&navigator.gpu&&devPref!=='wasm'){st('音声認識を準備中…(グラフィック機能で起動中。1〜2分かかることがあります)');
        const D=devPref==='webgpu'?'webgpu':devPref==='encgpu'?{encoder_model:'webgpu',decoder_model_merged:'wasm'}:{encoder_model:'wasm',decoder_model_merged:'webgpu'};
        asr=await T.pipeline('automatic-speech-recognition',M.repo,{dtype:M.dtype,device:D});dev=devPref}
      if(!asr&&M.gpu&&navigator.gpu){st('音声認識を準備中…(グラフィック機能で起動中)');asr=await T.pipeline('automatic-speech-recognition',M.repo,{dtype:M.dtype,device:M.gpu});dev='encgpu'}
      if(!asr){st('音声認識を準備中…');asr=await T.pipeline('automatic-speech-recognition',M.repo,{dtype:M.dtype,device:'wasm'})}
      asrKey=key;asr._dev=dev}
    dev=asr._dev||'wasm';
    /* 30秒以内で、静かな所を区切りにして順番に処理 */
    /* v374: 範囲を決めていればその間だけ */
    /* v480: 再生成 = 字幕の無い所(声がある所だけ)と文字数オーバーの行だけを起こし直す */
    const rg=REGEN;REGEN=null;let RGS=SG&&!isN()?SG.map(r=>r.slice()):null;/* v808: 選んだ字幕の範囲だけ */
    if(rg&&!isN()){const L=rg.list.slice().sort((u,v)=>u.a-v.a),q=[];let e=0;
      const voiced=(a,b)=>{const w=Math.round(SR/10),A=Math.max(0,Math.round(a*SR)),B=Math.min(pcm.length,Math.round(b*SR));let all=0,n=0;for(let i=0;i<pcm.length;i+=97){all+=pcm[i]*pcm[i];n++}const th=Math.max(1e-6,all/Math.max(1,n)*0.25);let v=0;for(let i=A;i+w<=B;i+=w){let s=0;for(let j=i;j<i+w;j+=4)s+=pcm[j]*pcm[j];if(s/(w/4)>th)v++}return v>=3};
      L.forEach(g=>{if(g.a-e>=0.8&&voiced(e,g.a))q.push([e,g.a]);if([...String(g.t||'')].length>MAXL())q.push([g.a,g.b]);e=Math.max(e,g.b)});
      if(dur-e>=0.8&&voiced(e,dur))q.push([e,dur]);
      RGS=[];q.sort((u,v)=>u[0]-v[0]).forEach(r=>{const l=RGS[RGS.length-1];if(l&&r[0]<=l[1]+0.05)l[1]=Math.max(l[1],r[1]);else RGS.push(r.slice())});
      if(!RGS.length){st('作り直す所はありませんでした ✓');throw null}}
    const GR=RGS||[[RG&&!isN()?Math.max(0,RG.a||0):0,RG&&!isN()&&RG.b!=null?Math.min(dur,RG.b):dur]],G0=GR[0][0],G1=GR[GR.length-1][1],part=!!RGS||G0>0.05||G1<dur-0.05,D=Math.max(0.1,GR.reduce((s,r)=>s+r[1]-r[0],0));
    const cuts=[],cpr=[];GR.forEach(([g0,g1])=>{const N=Math.min(pcm.length,Math.round(g1*SR));let p=Math.round(g0*SR);if(N-p<SR/10)return;const c0=cuts.length;cuts.push(p);
      while(N-p>28*SR){let best=p+28*SR,bv=1e9;for(let c=p+18*SR;c<p+28*SR;c+=SR/20){let e=0;for(let i=c;i<c+SR/4;i++)e+=pcm[i]*pcm[i];if(e<bv){bv=e;best=c+SR/8}}cuts.push(best);p=best}
      cuts.push(N);for(let i=c0;i<cuts.length-1;i++)cpr.push(i)});
    const t1=performance.now(),bi=$('barI');$('bar').hidden=false;bi.style.width='0';
    const all=[];let first='';
    let sample=null;try{sample=window.claude&&await window.claude.use('sample')}catch(e){}
    let chain=Promise.resolve(),fixed=[],fixErr=null,nFix=0,doneFix=0;
    let done=0;for(const k of cpr){
      const a0=cuts[k],a1=cuts[k+1],off=a0/SR,el=(performance.now()-t1)/1000;
      bi.style.width=(done/D*100).toFixed(1)+'%';
      st('文字起こし中 '+fms(done)+' / '+fms(D)+'('+Math.round(done/D*100)+'%)'+(done>0?' 残り約'+fm(el/done*(D-done)):'')+''+BGTIP+''+(first?'\n最初の部分: '+first:''));
      /* v176: まず「言葉ごとの時間」で起こす(モデルが対応していなければ今まで通りの大きなまとまり) */
      let o=null,wd=false;const c0=performance.now();
      if(wordOK!==false){try{o=await asr(pcm.slice(a0,a1),{language:'japanese',task:'transcribe',return_timestamps:'word'});wordOK=true;wd=true}catch(e){wordOK=false;wordErr=String(e&&e.message||e).slice(0,80)}}
      if(!o)o=await asr(pcm.slice(a0,a1),{language:'japanese',task:'transcribe',return_timestamps:true});
      const segEnd=Math.min(dur,a1/SR);
      if(k===0)first=(o.text||'').trim().slice(0,30);
      const cs=[];
      if(wd&&o.chunks&&o.chunks.length){/* 言葉を、0.3秒以上の間・句読点・18文字で行にまとめる */
        let row=null;const push=()=>{if(row&&row.t.trim()){row.t=row.t.trim();cs.push(row)}row=null};
        o.chunks.forEach(c=>{const w=(c.text||'');if(!w.trim())return;const s0=off+(c.timestamp[0]??0),e0=c.timestamp[1]==null?Math.min(segEnd,s0+0.3):off+c.timestamp[1];
          if(row&&(s0-row.b>=0.3||[...(row.t+w).trim()].length>MAXL()||/[。、！？!?]$/.test(row.t.trim())))push();
          if(!row)row={a:s0,b:e0,t:'',sp:DSP(),spv:3,w:[]};row.w.push({a:s0,n:[...w.trim()].length});row.t+=w;row.b=Math.max(row.b,Math.min(segEnd,e0))});push();
        cs.forEach(g=>{g.b=Math.max(g.a+0.2,g.b)});tighten(cs,off,segEnd)}
      else(o.chunks||[{timestamp:[0,null],text:o.text}]).forEach(c=>{const t=(c.text||'').trim();if(!t)return;
        const s0=off+(c.timestamp[0]??0),e0=c.timestamp[1]==null?segEnd:off+c.timestamp[1];cs.push({a:s0,b:Math.max(s0+0.2,Math.min(segEnd,e0)),t,sp:DSP(),spv:3})});
      /* v490: 言葉1つが長い場合・言葉の時間に非対応の場合も、生成した字幕は必ず文字数制限で分ける */
      fix18(cs);all.push(...cs);done=Math.min(D,done+(a1-a0)/SR);
      /* v585: 9割の力で動かす。1区切りごとにかかった時間の1割強だけ休む(画面の描き直し・アプリに戻った時の表示に余裕を残す。画面が隠れている間は少し長めに休む) */
      {const ct=performance.now()-c0;await new Promise(z=>setTimeout(z,Math.min(4000,ct*(document.hidden?0.25:0.12))))}
      if(sample&&cs.length&&!cs.every(g=>/^[!！,，、。.\s]+$/.test(g.t))){const ki=nFix++;chain=chain.then(()=>fixSegs(sample,cs)).then(x=>{fixed[ki]=x;doneFix++},e=>{fixed[ki]=cs.map(g=>({...g}));fixErr=e;doneFix++})}
    }
    bi.style.width='100%';
    const junk=g=>/^[!！,，、。.\s]+$/.test(g.t),bad=all.length&&all.filter(junk).length>=all.length*0.5;
    const sec=(performance.now()-t1)/1000;
    const info={sec,dur,dev,at:Date.now(),word:!!wordOK};
    /* v374: 範囲だけのときは、範囲の外の前の行を残してつなぐ */
    const tk=rg&&R[rg.m]?rg.m:mk;
    const old=part&&R[tk]?R[tk]:null,out=l=>(l||[]).filter(g=>GR.every(r=>g.b<=r[0]+0.05||g.a>=r[1]-0.05)),mg=(o,n)=>out(o).concat(n).sort((u,v)=>u.a-v.a);
    if(tk!==mk){R[mk]=R[tk];delete R[tk]}
    rndFont(all);genDef(all);ovFix(all);/* v830: 今の範囲の外の字幕(分割した別のクリップの字幕=rawOut/fixOut)は、全部作り直しでも消さずに残す */const K0=!old&&R[mk]&&(R[mk].rawOut||R[mk].fixOut)?R[mk]:null;R[mk]=old?{...old,raw:mg(old.raw,all),fix:old.fix?mg(old.fix,all):null,info}:{raw:all,fix:K0&&K0.fixOut?all.map(g=>({...g})):null,info};if(K0){if(K0.rawOut)R[mk].rawOut=K0.rawOut;if(K0.fixOut)R[mk].fixOut=K0.fixOut}/* v904: しまっていた字幕のうち、今作り直した所の物は捨てる(戻ってきて重ならないように) */['rawOut','fixOut'].forEach(z=>{const O=R[mk][z];if(Array.isArray(O)){const F=O.filter(g=>!(subAu(g)&&all.some(n=>n.ka===g.ka&&Math.min(n.ob,g.ob)-Math.max(n.oa,g.oa)>0.5*Math.min(n.ob-n.oa,g.ob-g.oa))));if(F.length)R[mk][z]=F;else delete R[mk][z]}});await saveR(mk,R[mk]);
    if(sample&&nFix&&!bad){const tf=performance.now();const iv=setInterval(()=>st('Claudeで仕上げ中… '+doneFix+' / '+nFix),500);
      await chain;clearInterval(iv);info.fixSec=(performance.now()-tf)/1000;R[mk].fix=ovFix(old?mg(old.fix||old.raw,genDef(rndFont(fixed.flat().filter(Boolean)))):genDef(rndFont(fixed.flat().filter(Boolean))));/* v901 */await saveR(mk,R[mk])}
    if(bad){st('完了しましたが文字化け(!!!!や,,,,)しました。'+(dev!=='wasm'?'この組み合わせはダメでした。別の版を試してください':'ファイルの問題の可能性があります'));view.m=mk;view.v='raw';drawResults();throw null}
    st('完了 ✓ '+M.n+' 音声 '+fm(part?D:dur)+(part?'(範囲)':'')+' → 処理 '+fm(sec)+'(準備込み '+fm((performance.now()-t0)/1000)+')\n'+(wordOK?'言葉ごとの時間: 使えました ✓':'言葉ごとの時間: このモデルでは使えませんでした(区切りの時間は手で合わせてください)'));
    view.m=mk;view.v=R[mk].fix?'fix':'raw';sel=null;drawResults();/* v980: 字幕ができたら「字幕生成・その他設定」を閉じる(押せば開く) */try{window.s4FoldSet&&window.s4FoldSet(false)}catch(e){}if(fixErr)$('rSt').textContent='一部Claude仕上げできませんでした('+errMsg(fixErr)+')';
  }catch(e){if(e!==null)st('エラー: '+(e&&e.message||e)+(model==='turbo'?'\n(メモリ不足の可能性があります。他のアプリやタブを閉じて再挑戦してください)':''))}
  $('bar').hidden=true;delete $('go').dataset.busy;if(/^(文字起こし中|Claude|音声|処理)/.test($('rSt').textContent))$('rSt').textContent='';working=false;try{wake&&wake.release()}catch(e){}wake=null;$('go').disabled=false;rgDraw();
};

/* ===== 結果 ===== */
const R={};const view={m:null,v:'fix'};
const fm1=x=>x.toFixed(1);
function drawResults(){
  const ks=isN()?['nar'].filter(k=>R[k]):SUBM().filter(k=>R[k]);
  if(isN()){view.m='nar';view.v='raw'}else if(view.m==='nar')view.m=null;
  $('go').textContent=ks.length?'もう一度文字起こし':'文字起こし開始';
  if(!ks.length){$('rows').innerHTML='';cur=null;sel=null;showSel();{const b=$('regen');if(b)b.disabled=true;const e=$('enB');if(e)e.disabled=true;const ea=$('enA');if(ea)ea.disabled=true}return}
  if(!R[view.m]){let v=null;try{v=localStorage.getItem('asrView')}catch(e){}view.m=R[v]?v:ks.slice().sort((a,b)=>((R[b].info||{}).at||0)-((R[a].info||{}).at||0))[0]}
  if(!isN())try{localStorage.setItem('asrView',view.m)}catch(e){}
  const w=$('rMdl');w.innerHTML='';w.style.gridTemplateColumns='repeat('+ks.length+',1fr)';
  ks.forEach(k=>{const b=document.createElement('button');b.textContent=MODELS[k].n;b.setAttribute('aria-pressed',String(k===view.m));b.onclick=()=>{view.m=k;drawResults()};w.appendChild(b)});
  const r=R[view.m];if(view.v==='fix'&&!r.fix)view.v='raw';if(!isN())try{localStorage.setItem('asrVv',view.v)}catch(e){}/* v229: 書き出しでも同じ方(仕上げ/元)を使う */
  [...$('rView').children].forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.v===view.v));b.disabled=b.dataset.v==='fix'&&!r.fix;b.onclick=()=>{view.v=b.dataset.v;drawResults()}});
  $('fx').textContent=r.fix?'Claudeでもう一度仕上げる':'Claudeで仕上げる';
  const list=view.v==='fix'?r.fix:r.raw;cur={r,list};{const b=$('regen');if(b)b.disabled=working||!list.length;const e=$('enB');if(e)e.disabled=working||!list.some(x=>!x.gap&&x.t);const ea=$('enA');if(ea)ea.disabled=working||!list.some(x=>x.en)}
  {const n={};list.concat(r[view.v+'Out']||[]).forEach(x=>{if(x.grp)n[x.grp]=(n[x.grp]||0)+1});list.forEach(x=>{if(x.grp&&n[x.grp]<2)delete x.grp})}/* 1行だけになったグループは解除(v231: 範囲外にしまった行も数える) */
  if(r.fix&&!r.s18){fix18(r.fix);r.s18=1;saveR(view.m,r)}
  /* v188→v191: 「、」と全角スペースは消す(詰めて表示) */
  {let ch=false;list.forEach(g=>{if(typeof g.t!=='string')return;const t=SIMPLEFIX?spT(g.t):g.t.replace(/[\s　]*[、,，　]+[\s　]*/g,'').trim();if(t&&t!==g.t){g.t=t;ch=true}});if(ch)saveR(view.m,r)}
  /* v263: 生成した字幕の3割に出る動きをランダムで決めて保存(g.an。''=普通) */
  if(ANON&&list.some(g=>g.an===undefined||(g.an&&!TLAN.includes(g.an)))){list.forEach(g=>{if(g.an===undefined)g.an=Math.random()<.3?TLAN[Math.floor(Math.random()*TLAN.length)]:'';else if(g.an&&!TLAN.includes(g.an))g.an=TLAN[Math.floor(Math.random()*TLAN.length)]});saveR(view.m,r)}
  if(list.some(g=>!g.sp||g.spv!==3)){const nw=list.filter(g=>!g.sp&&!g.gap&&typeof g.t==='string');speakers(list);if(nw.length){nw.forEach(stDefOn);saveR(view.m,r)}}/* v708: 新しい字幕にデフォルトを入れる */
  edBase(list);/* v766 */
  const items=withGaps(list);
  if(sel&&sel.gap){let best=null,bo=0;items.forEach(x=>{if(!x.gap)return;const o=Math.min(x.b,sel.b)-Math.max(x.a,sel.a);if(o>bo){bo=o;best=x}});sel=best}
  if(sel&&!sel.gap&&!list.includes(sel))sel=null;
  if(!sel&&items.length)sel=items[0];
  const box=$('rows');box.innerHTML='';/* v578: 字幕ページは下の一覧を隠し、字幕クリップで操作する(ナレーションは今まで通り) */box.style.display=isN()?'':'none';
  items.forEach(g=>{const d=document.createElement('div');d._g=g;
    if(g.gap){d.className='row gap';d.innerHTML='<b></b><div><i></i></div>';d.querySelector('i').textContent=' ';/* v187: 無音の欄は空白表示 */
      press(d,{key:g,tap:()=>{rJump=true;pick(g)},dbl:()=>{pick(g);inputGap(r,list,g)}})}
    else{d.className='row';d.innerHTML='<b class="sp"></b><div><span></span><small></small><em></em></div>';
      const sp=d.querySelector('.sp'),tx=d.querySelector('span'),gm=g.grp?grpOf(list,g):null;
      if(gm){d.classList.add('grp');if(gm[0]===g)d.classList.add('gtop');else sp.classList.add('gh');if(gm[gm.length-1]===g)d.classList.add('gend')}
      const drawSp=()=>{const k=SPK(g),c=TPL[k].c;const fr=!!g.fr&&k==='b';/* v206: フレームは太だけ */sp.className='sp '+k+(fr?' fr':'');sp.textContent=(fr?'「':'')+stSpL(g)+(fr?'」':'')+(g.grp&&((gm||[g])[0].gall)?'▤':'');sp.style.background=c||'';tx.style.color=c||'';tx.style.fontWeight=k==='b'?'800':'';if(g.bl){sp.textContent=g.bl==='h'?'横':'縦';sp.style.background='#444';tx.style.color='#fff';d.classList.add('kuh')}};
      tx.textContent=g.t;drawSp();if(g.en){const e=document.createElement('i');e.className='en';e.textContent=g.en;tx.parentNode.appendChild(e)}
      press(sp,{tap:()=>{if(g.grp){/* v571: グループ=1行ずつ表示 ⇄ まとめて一気に表示(先頭の行に保存)。太↔「太」は再生画面の真ん中でできる */const h0=(gm||[g])[0];if(h0.gall)delete h0.gall;else h0.gall=true;drawSp();saveR(view.m,r);showOv();showFn(h0.gall?'まとめて一気に表示':'1行ずつ表示');return}/* v206: き→奥→太→「太」(「」=フレーム付き) */stSpNext(g);drawSp();saveR(view.m,r);showOv()},dbl:()=>tplEdit(SPK(g)),
        long:()=>{pick(g);sheet((b,close)=>{/* v570: 白黒反転・太字の種類は廃止。グループ解除と閉じるだけ */
          if(g.grp){const u=document.createElement('button');u.id='t_grpOff';u.textContent='グループを解除';u.onclick=()=>{close();(gm||grpOf(list,g)).forEach(x=>delete x.grp);sel=g;save();drawResults();showOv()};b.appendChild(u)}
          const c=document.createElement('button');c.className='no';c.textContent='閉じる';c.onclick=close;b.appendChild(c);
          $('sheet').style.background='transparent'})}});
      ['pointerdown','pointerup'].forEach(ev=>sp.addEventListener(ev,e=>e.stopPropagation()));
      const sm=d.querySelector('small');if(g.o&&g.o.replace(/\s/g,'')!==g.t.replace(/\s/g,''))sm.textContent=g.o;else sm.remove();
      const em=d.querySelector('em');if(g.chk)em.textContent='要確認: '+g.chk;else em.remove();
      if(g.se&&seName(g.se)){const m=document.createElement('i');m.className='seM';m.textContent='♪ '+seName(g.se);tx.after(m)}
      if(isN()&&g.akey){const m=document.createElement('i');m.className='seM';m.textContent=g.va!=null?'🎤':'🎤 '+(g.adur||0).toFixed(1)+'秒'+((g.adur||0)>g.b-g.a+0.05?'（枠より長い）':'');tx.after(m)}
      /* 長タップ=字幕だけ消す(動画はそのまま) */
      /* v235: 長押し=1文字ずつ大きさ・角度を変える(SE・グループ解除・消すは編集画面へ移した) */
      press(d,{key:g,tap:()=>{rJump=true;pick(g)},dbl:()=>{pick(g);editRow(r,list,g)},long:()=>{pick(g);charEdit(r,list,g)},drag:mergeDrag(d,g,r,list)})}
    d.classList.toggle('sel',g===sel);box.appendChild(d)});
  showSel();
  drawAz(r,list);drawGl();
}

/* v572: 字幕の長さだけ変えた時は、行を作り直さない(並び・無音の欄の数が同じなら無音の欄の時間だけ直す)。形が変わった時は今まで通り drawResults。波形の端を動かして離した時用 */
function drawLite(){const box=$('rows');if(!cur||!cur.list||!box)return drawResults();const items=withGaps(cur.list),ch=[...box.children];
  if(ch.length!==items.length||items.some((g,i)=>{const o=ch[i]._g;return g.gap?!(o&&o.gap):o!==g}))return drawResults();
  items.forEach((g,i)=>{if(g.gap){const o=ch[i]._g;o.a=g.a;o.b=g.b}});
  if(sel&&sel.gap&&!ch.some(d=>d._g===sel)){let best=null,bo=0;ch.forEach(d=>{const x=d._g;if(!x.gap)return;const o=Math.min(x.b,sel.b)-Math.max(x.a,sel.a);if(o>bo){bo=o;best=x}});sel=best}
  if(sel&&!sel.gap&&!cur.list.includes(sel))sel=null;if(!sel&&ch.length)sel=ch[0]._g;
  ch.forEach(d=>d.classList.toggle('sel',d._g===sel));/* 呼ぶ側が後で showAt・drawWf をするので、ここは画面の字幕だけ */stopPlay();posSet=false;showOv()}
/* ===== 選択・再生 ===== */
let sel=null,cur=null;
function withGaps(list){const cov=list.map(g=>[g.a,g.b]).sort((x,y)=>x[0]-y[0]);
  const out=[],D=VD;let t=0;
  cov.forEach(([a,b])=>{if(a-t>=0.5)out.push({a:t,b:a,gap:true});t=Math.max(t,b)});if(D-t>=0.5)out.push({a:t,b:D,gap:true});
  return list.concat(out).sort((x,y)=>x.a-y.a)}
/* v172: 再生中の行をシークバーの真下(見える位置)に持ってくる */
function toRow(d){const stk=$('stk'),y=d.getBoundingClientRect().top-stk.getBoundingClientRect().bottom;if(Math.abs(y)>2)$('root').scrollBy({top:y,behavior:'smooth'})}/* v551: 下の文字は #t_root の中でスクロール */
/* v727: 再生ヘッドの位置の字幕クリップをアクティブに(動かして追従。タップで選んだ物はそのまま) *//* v1043: 止まっている時に再生ヘッドを動かしたら、アクティブな字幕タイムラインの所に字幕が無く、もう一方に有れば、そちらをアクティブに。
   1・2の番号で自分で選んだ直後(再生ヘッドを動かすまで)・再生中・両方空の時は変えない */
function arAuto(t){if(!cur||playing())return;const pv=window.__arPrev;window.__arPrev=t;/* v1046: タップでアクティブにした字幕クリップの中か端のすぐ近く(0.15秒)なら切り替えない */if(sel&&sel===selLk&&!sel.gap&&typeof sel.t==='string'&&cur.list.includes(sel)&&t>=sel.a-0.15&&t<=sel.b+0.15)return;if(window.__arMan!=null){if(Math.abs(t-window.__arMan)<0.01)return;window.__arMan=null}
  const AR=sel&&!sel.gap&&typeof sel.t==='string'?txR(sel):txRow(),has=r=>cur.list.some(x=>x&&!x.gap&&typeof x.t==='string'&&txR(x)===r&&t>=x.a&&t<x.b);
  /* v1051: 今の列の字幕の端の近く(画面で30px・最低0.3秒)なら切り替えない(端に寄せた時にもう1つの列へ移ってしまっていた) */const pps=typeof wfMap!=='undefined'&&wfMap&&wfMap.B>wfMap.A?wfMap.W/(wfMap.B-wfMap.A):0,tol=Math.max(0.3,pps?30/pps:0),near=cur.list.some(x=>x&&!x.gap&&typeof x.t==='string'&&txR(x)===AR&&t>=x.a-tol&&t<=x.b+tol);
  /* v1052: もう1つの列へ切り替えるのは、その列のクリップに外から入った時だけ(前の位置がそのクリップの外)。今の列の隙間にいる間は、もう1つの列のクリップの中にいても今の列のまま */const ent=cur.list.some(x=>x&&!x.gap&&typeof x.t==='string'&&txR(x)===1-AR&&t>=x.a&&t<x.b&&(pv==null||pv<x.a||pv>=x.b));
  if(!near&&ent&&!has(AR)&&has(1-AR)){window.txAR=1-AR;if(txMap)txMap.AR=1-AR;if(sel&&!sel.gap&&typeof sel.t==='string'&&txR(sel)===AR){sel=null;try{showSel()}catch(_){}}}}
window.arAuto=t=>arAuto(t);
function selAtPos(t){if(!cur)return;arAuto(t);const g=rowAt(t);if(g===undefined&&sel){sel=null;[...$('rows').children].forEach(d=>d.classList.remove('sel'));return}if(!g||(sel&&sel.a===g.a&&sel.b===g.b))return;sel=g;[...$('rows').children].forEach(d=>d.classList.toggle('sel',!!d._g&&d._g.a===g.a&&d._g.b===g.b))}
var selLk=null;/* v1046: タップでアクティブにした字幕クリップ(スワイプで範囲から出さない) */
function pick(g){sel=g;selLk=g;if(g&&!g.gap&&typeof g.t==='string')window.txAR=g.ln===1?1:0;/* v881: 選んだ字幕の列がアクティブ */[...$('rows').children].forEach(d=>d.classList.toggle('sel',d._g===g));showSel()}
/* v713: rKeep=描き直しても再生ヘッドはその場(字幕の長さを変えた・字幕調整の削除の後) */let rKeep=false,rJump=false;
function showSel(){stopPlay();posSet=false;showOv();const ok=!!sel;['bP','bA'].forEach(i=>$(i).disabled=!ok&&!JOB.length);/* v724: 再生ヘッドは勝手に動かさない(描き直し・字幕を選ぶ・画面のタップ・削除の後もその場)。動かすのは「次へ」・開いた時・一覧の行タップ(rJump)だけ */const jp=rJump;rJump=false;rKeep=false;if(jp&&sel)showAt(sel.a+0.01);else{const t=pos;showAt(t);posSet=true;showOv(t)}drawWf()}
/* 動画2本で、つなげた後の時間(仮想の時間)を再生する。切替はカットページの▶▶と同じやり方 */
const vids=[$('pv'),$('pv2')];vids.forEach(v=>window.vfWatch(v));let act=0,pl=null;/* v1037: 動画を止めて時間だけ進めている間(空白・軽量)も「再生中」 */window.__plOn=()=>!!pl;const tzPU=()=>{try{window.tzPUp&&window.tzPUp()}catch(_){}};
const LEAD=0.8,EM=0.12;
const snd=(v,on)=>{if(on&&(nrMute||(isN()&&vMute)))on=false;try{v.volume=on?1:0}catch(_){}if(v.volume===(on?1:0)){v.muted=false}else v.muted=!on};
const setSrc=(v,u)=>{if(v._u!==u){v._u=u;v.src=u}};
const seekV=(v,t)=>{try{v.currentTime=Math.max(0,t)}catch(_){}};
const front=v=>vids.forEach(x=>x.style.zIndex=x===v?1:0);
/* v166: シークバー(カット画面と同じ: タップでは動かず、どこをスワイプしても動かした分だけ動く) */
let pos=0,posSet=false,RG=null,REGEN=null,SELGEN=null;const fmtT=t=>{t=Math.max(0,t||0);return Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0')};
function setPos(t){pos=t;const sk=$('seek');sk.max=Math.max(0.01,VD);sk.value=t;$('tNow').textContent=fmtT(t);$('tAll').textContent=fmtT(VD)}
const blk=(on,u)=>{vids.forEach(v=>v.style.visibility=on?'hidden':'');/* v749: 一時停止の間は静止画を出す */let im=document.getElementById('t_fzI');if(!im&&u){im=document.createElement('img');im.id='t_fzI';im.alt='';im.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;background:#000';vids[0].parentNode.insertBefore(im,vids[1]?vids[1].nextSibling:vids[0].nextSibling)}if(im){if(on&&u){if(im.getAttribute('src')!==u)im.src=u;im.hidden=false}else im.hidden=true}};
function showAt(vt){const fr=videoFrameAt(vt);if(fr)vt=fr.a;setPos(vt);const V=vids[act];if(rendOK()){setSrc(V,REND.url);seekV(V,vt);front(V);return}const f=fromV(vt);if(!f)return;blk(f.r.blank,f.r.fz);if(f.r.blank)return;setSrc(V,f.r.url);seekV(V,fr?f.t+Math.min(0.001,(fr.b-fr.a)/2):f.t);front(V)}
function pieces(v0,v1){if(rendOK())return [{url:REND.url,a:Math.max(0,v0),b:Math.min(VD,v1),base:0}];const out=[];JOB.forEach(r=>{if(r.v1<=v0+1e-4||r.v0>=v1-1e-4)return;
  if(r.blank)return;const p={url:r.url,a:r.a+Math.max(0,v0-r.v0),b:r.a+Math.min(r.v1,v1)-r.v0,base:r.v0-r.a},l=out[out.length-1];
  if(l&&l.url===p.url&&Math.abs(p.a-l.b)<0.05&&Math.abs(p.base-l.base)<0.05)l.b=p.b;else out.push(p)});return out}
/* v246: 空白(黒)の所は動画を止めて時間だけ進める */
function vplay(v0,v1,onT,onE){if(LITE)return lplay(v0,v1,onT,onE);const B=JOB.find(r=>r.blank&&r.v1>v0+1e-3&&r.v0<v1-1e-3);if(!B){blk(false);return vplay0(v0,v1,onT,onE)}
  if(B.v0>v0+1e-3){const ok=vplay0(v0,B.v0,onT,()=>vplay(B.v0,v1,onT,onE));if(ok)blk(false);return ok}
  stopV();blk(true,B.fz);seStart(v0);const c={P:[],i:0,blank:1};pl=c;tzPU();const t0=performance.now(),e=Math.min(B.v1,v1);
  const tk=()=>{if(pl!==c)return;const t=v0+(performance.now()-t0)/1000;if(t>=e){pl=null;tzPU();if(e<v1-1e-3){if(!vplay(e,v1,onT,onE)){onE&&onE(e)}}else{onE&&onE(e)}return}setPos(t);seHit(t);onT&&onT(t);requestAnimationFrame(tk)};requestAnimationFrame(tk);return true}
function vplay0(v0,v1,onT,onE){stopV();const P=pieces(v0,v1).filter(p=>p.url);if(!P.length)return false;seStart(v0);
  const c={P,i:0,pre:false};pl=c;const A=vids[act],B=vids[1-act];
  setSrc(A,P[0].url);seekV(A,P[0].a);snd(A,true);front(A);
  if(P[1]){setSrc(B,P[1].url);snd(B,false);seekV(B,P[1].a-Math.min(LEAD,P[1].a))}
  let went=false;const go=()=>{if(went||pl!==c)return;went=true;A.play().catch(()=>{A.muted=true;A.play().catch(()=>{})});requestAnimationFrame(tk)};
  if(A.readyState>=2&&!A.seeking)go();else{A.addEventListener('seeked',go,{once:true});A.addEventListener('canplay',go,{once:true});setTimeout(go,A.readyState>=1?250:1500)/* v961: スマホは押すまで映像を読み込まないので、場所が分かっていれば待たずに再生(再生は読み込めた所から始まる) */}
  function tk(){if(pl!==c)return;const A=vids[act],B=vids[1-act],p=c.P[c.i],n=c.P[c.i+1],t=A.currentTime;
    if(n&&!c.pre&&t>=p.b-EM-Math.min(LEAD,n.a)){if(c.pend)c.pend();c.pre=true;snd(B,false);B.play().catch(()=>{})}
    if(t>=p.b-EM||A.ended||c.wait){
      /* v173: 次の動画が範囲の先頭に届くまで切り替えない(スマホで再生開始が遅れると、カットした部分が流れてしまうため)。1秒待っても届かなければ先頭へ移動して切り替え */
      if(n&&!c.wait){c.wait=performance.now();snd(A,false);A.pause();if(B.paused)B.play().catch(()=>{})}
      if(n&&B.currentTime<n.a-0.03&&performance.now()-c.wait<1000){requestAnimationFrame(tk);return}
      if(n){if(B.currentTime<n.a-0.03)seekV(B,n.a);c.wait=0;front(B);snd(B,true);if(B.paused)B.play().catch(()=>{});act=1-act;c.i++;c.pre=false;
        const nn=c.P[c.i+1];if(nn){const V=A;c.pend=()=>{c.pend=null;clearTimeout(c.pt);setSrc(V,nn.url);snd(V,false);seekV(V,nn.a-Math.min(LEAD,nn.a))};c.pt=setTimeout(()=>{if(pl===c&&c.pend)c.pend()},700)}
        setPos(B.currentTime+n.base);seHit(B.currentTime+n.base);onT&&onT(B.currentTime+n.base)}
      else{stopV();onE&&onE(p.b+p.base);return}}
    else{const td=Math.max(p.a,window.vfT(A));setPos(td+p.base);seHit(t+p.base);onT&&onT(td+p.base)}
    requestAnimationFrame(tk)}
  return true}
/* v481: 軽量化 = 動画は止めたまま、音(文字起こし用に取り出した音)と字幕だけを正しい時間で進める */
let LITE=false;try{LITE=localStorage.getItem('subLite')==='1'}catch(e){}
function lplay(v0,v1,onT,onE){stopV();const c={P:[],i:0,lite:1,nodes:[]};pl=c;tzPU();vids.forEach(v=>v.pause());seStart(v0);
  const mute=nrMute||(isN()&&vMute),ctx=seCtx();let t0=null,sch=v0;
  c.stopA=()=>{c.nodes.forEach(n=>{try{n.stop()}catch(_){}});c.nodes=[]};
  const feed=a=>{const now=ctx.currentTime;while(sch<v1-1e-3&&sch-(v0+now-t0)<4){const e=Math.min(v1,sch+5),x=a.pcm.subarray(Math.round(sch*SR),Math.round(e*SR));if(!x.length){sch=e;continue}
    const b=ctx.createBuffer(1,x.length,SR);b.copyToChannel(x,0);const n=ctx.createBufferSource();n.buffer=b;n.connect(ctx.destination);n.start(t0+sch-v0);c.nodes.push(n);sch=e}};
  const tk=a=>{if(pl!==c)return;const t=v0+Math.max(0,ctx.currentTime-t0);if(t>=v1){pl=null;tzPU();c.stopA();onE&&onE(v1);return}if(a&&!mute)feed(a);setPos(t);seHit(t);onT&&onT(t);requestAnimationFrame(()=>tk(a))};
  const go=a=>{if(pl!==c)return;try{if(ctx.state!=='running')ctx.resume()}catch(_){}t0=ctx.currentTime+0.1;tk(a)};
  if(mute)go(null);else{if(!audio)st('音を準備中…');getAudio().then(a=>{if(!audio||$('rSt').textContent==='音を準備中…')st('');go(a)},()=>go(null))}
  return true}
/* v961: 字幕ページを開いた時に、裏で一瞬だけ音なしで再生して止める(スマホは再生を押すまで映像を読み込まないため、最初の再生が遅れていた) */
function vWarm(){vids.forEach(V=>{if(!V.getAttribute('src')||V.readyState>=3||!V.paused||V._wm)return;V._wm=1;const t=V.currentTime,m=V.muted;V.muted=true;const end=()=>{V._wm=0;if(pl)return;try{V.pause();seekV(V,t);V.muted=m}catch(_){}};const p=V.play();if(p&&p.then)p.then(end,end);else end()})}
function stopV(){if(!pl)return;const c=pl;pl=null;tzPU();/* v1043 */setTimeout(()=>{if(!pl&&cur)try{selAtPos(pos);drawWf()}catch(_){}},0);clearTimeout(c.pt);if(c.stopA)c.stopA();vids.forEach(v=>{snd(v,false);v.pause()})}
function stopPlay(){narStop();stopV();$('bA').classList.remove('on');$('bA').textContent='▶▶';$('bP').classList.remove('on')}
const playing=()=>!!pl;
/* a〜bを再生して止め、選んだ行の頭に戻す */
function playRange(a,b){stopPlay();const back=sel?sel.a:a;$('bP').classList.add('on');{const d=[...$('rows').children].find(r=>r._g===sel);if(d)toRow(d)}
  vplay(a,b,t=>{showOv(t);drawWf(t)},()=>{stopPlay();showAt(back+0.01);showOv();drawWf()})}
function playSel(){if(!sel)return;if(playing()){stopPlay();showAt(sel.a+0.01);return}playRange(sel.a,sel.b)}
/* 通し再生 */
/* v712: 止めた所から再生(行を選び直していなければ)。前は選んでいる字幕の頭に戻っていた */let paT=null,paSel=null,plT=null;
function playAll(){{const R=ceRng();if(R){if(playing()){stopPlay();return}let s0=pos;if(s0<R.a||s0>=R.b-.05)s0=R.a;stopPlay();$('bA').classList.add('on');$('bA').textContent='■';vplay(s0,R.b,t=>{showOv(t);drawWf(t)},()=>{stopPlay();showAt(s0);showOv(s0);drawWf(s0)});return}}/* v997: 文字別編集の間は表示した所だけ再生 */if(playing()){stopPlay();if(plT!=null){paT=plT;paSel=sel;showOv(plT);drawWf(plT)}return}/* v718: 選んだ字幕の頭ではなく再生ヘッドから */const start=posSet?pos:paT!=null&&sel===paSel?paT:pos;posSet=false;paT=null;plT=null;stopPlay();$('bA').classList.add('on');$('bA').textContent='■';
  vplay(start,VD,t=>{plT=t;
    if(cur&&(!sel||t<sel.a||t>=sel.b)){const g=rowAt(t);if(g){sel=g;[...$('rows').children].forEach(d=>{const on=d._g.a===g.a&&d._g.b===g.b;d.classList.toggle('sel',on);if(on)toRow(d)})}}
    showOv(t);drawWf(t)},()=>{stopPlay()})}
/* v1059: 字幕ページの時間→タイムラインの時間(CH・見出しを出す) */window.__subG=st=>{try{const v=st!=null?st:pos,f=fromV(v);if(!f||!f.r||f.r.blank||!window.tlSrcG)return null;const SR=window.subRange;return window.tlSrcG(f.r.key,f.t,(SR?SR.a:0)+v)}catch(e){return null}};
/* v1058: 横画面のシークバー用 */window.__lsSub={t:()=>pos,d:()=>VD,on:()=>playing(),play:()=>$('wPlay').click(),go:t=>{if(playing())stopPlay();t=Math.max(0,Math.min(VD,t));showAt(t);try{showOv(t);drawWf(t)}catch(e){}},marks:()=>{const L=cur&&cur.list||[],o=[];L.forEach(g=>{if(g.gap)return;o.push(g.a,g.b)});return o}};
$('bP').onclick=playSel;$('bA').onclick=playAll;/* v705: 波形の左の再生ボタン=▶▶と同じ(続けて再生・再生中に押すと止まる)。再生中は⏸ */{const q=$('wPlay'),wf=$('wf'),fit=()=>{const h=wf.offsetHeight;if(h)q.style.setProperty('--wh',h+'px')};try{new ResizeObserver(fit).observe(wf)}catch(e){}fit();const sh=()=>{fit();const t=playing()?'⏸':'▶';if(q.textContent!==t)q.textContent=t};q.onclick=()=>{playAll();sh()};setInterval(()=>{if(!document.getElementById('s4').hidden)sh()},250);sh()}
/* v481: 文字入力のシートは、キーボードが出ている時はキーボードの上いっぱいまで使う(55%で切れて下の画面が見えていた) */
{const sh=$('sheet'),vv=window.visualViewport,fit=()=>{const d=sh.firstElementChild;if(!d)return;if(sh.hidden||!vv){d.style.maxHeight='';sh.style.top='';sh.style.height='';return}
  const editing=sh.classList.contains('sub-edit'),kb=editing||vv.height<innerHeight*0.85;
  sh.style.top=kb?vv.offsetTop+'px':'';sh.style.height=kb?vv.height+'px':'';
  if(editing){
    const styles=getComputedStyle(d),fields=d.querySelectorAll('textarea').length;
    const row=d.querySelector('.seRow'),extra=d.querySelector(':scope > button');
    const gap=parseFloat(styles.rowGap)*(fields+Number(!!extra));
    const minimum=parseFloat(styles.paddingTop)+parseFloat(styles.paddingBottom)+gap+fields*36+(row?.offsetHeight||44)+(extra?.offsetHeight||0);
    const preview=$('pl').getBoundingClientRect().bottom;
    const top=Math.max(0,Math.min(preview-vv.offsetTop,vv.height-minimum));
    d.style.setProperty('--se-top',top+'px');
    d.style.maxHeight=(vv.height-top)+'px';
  }else d.style.maxHeight=kb?'100%':''};
  if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit)}new MutationObserver(fit).observe(sh,{attributes:true,attributeFilter:['hidden','class'],childList:true,subtree:true});
  new ResizeObserver(()=>{if(!sh.hidden&&sh.classList.contains('sub-edit'))fit()}).observe($('pl'))}
{const i=$('ltI'),put=()=>{$('ltV').textContent=LITE?'音と字幕だけ':'通常'};i.value=LITE?0:1;put();
  i.oninput=()=>{const was=playing()&&!!(pl&&pl.lite)!==(+i.value===0);LITE=+i.value===0;put();try{localStorage.setItem('subLite',LITE?'1':'')}catch(e){}if(was){const t=pos,a=$('bA').classList.contains('on');stopPlay();if(a){posSet=true;setPos(t);playAll()}else showAt(t)}}}
/* v481: 字幕欄の右上の⬇ = 一番下までスーッと(加速して)動かす */
{const b=document.createElement('button');b.id='t_dn';b.textContent='⬇';b.setAttribute('aria-label','字幕欄の一番下へ');b.hidden=true;$('rows').before(b);let an=0;const R=$('root');
  const pl0=()=>{const r=$('rows').getBoundingClientRect(),sb=$('stk').getBoundingClientRect().bottom,H=R.getBoundingClientRect().bottom;const on=$('rows').children.length>3&&r.bottom>H+4&&r.top<H;b.hidden=!on;if(on)b.style.top=Math.max(sb,r.top)+8+'px'};
  R.addEventListener('scroll',pl0,{passive:true});addEventListener('scroll',pl0,{passive:true});addEventListener('resize',pl0);new MutationObserver(pl0).observe($('rows'),{childList:true});
  const stop=()=>{if(an){cancelAnimationFrame(an);an=0}};['touchstart','wheel'].forEach(k=>addEventListener(k,e=>{if(e.target!==b)stop()},{passive:true}));
  b.onclick=()=>{stop();const y0=R.scrollTop,y1=R.scrollHeight-R.clientHeight,d=y1-y0;if(d<=2)return;const T=Math.min(1600,500+d*0.35),t0=performance.now();
    const f=now=>{const k=Math.min(1,(now-t0)/T),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;R.scrollTo(0,y0+d*e);if(k<1)an=requestAnimationFrame(f);else an=0};an=requestAnimationFrame(f)}}
/* v171: 次へ=次の字幕の行を選ぶ(無音の行は飛ばす) */
$('bU').onclick=()=>window.subUndo();$('bY').onclick=()=>window.subRedo();/* v536 */
$('bN').onclick=()=>{if(!cur)return;const base=sel?sel.a:(posSet?pos:-1),n=cur.list.slice().sort((x,y)=>x.a-y.a).find(x=>x.a>base+0.001);if(!n)return;rJump=true;pick(n);
  const d=[...$('rows').children].find(r=>r._g===n);if(d)toRow(d)};
{const tl=$('tl');let sd=null;
 tl.addEventListener('pointerdown',e=>{if(!JOB.length)return;sd={x0:e.clientX,y0:e.clientY,t0:pos,w:tl.clientWidth,mv:false,id:e.pointerId}});
 tl.addEventListener('pointermove',e=>{if(!sd||e.pointerId!==sd.id)return;const dx=e.clientX-sd.x0;
   if(!sd.mv){if(Math.abs(dx)<6)return;if(Math.abs(e.clientY-sd.y0)>Math.abs(dx)){sd=null;return}sd.mv=true;stopPlay();try{tl.setPointerCapture(e.pointerId)}catch(_){}}
   const t=Math.max(0,Math.min(VD,sd.t0+dx/sd.w*VD));showAt(t);showOv(t);drawWf(t)});
 /* 離した所の行を選ぶ(位置はそのまま。▶▶はここから) */
 const se=e=>{if(!sd||e.pointerId!==sd.id)return;const m=sd.mv;sd=null;if(!m||!cur)return;posSet=true;
   const g=rowAt(pos);if(g===undefined){sel=null;[...$('rows').children].forEach(r=>r.classList.remove('sel'))}if(g){sel=g;[...$('rows').children].forEach(d=>{const on=d._g.a===g.a&&d._g.b===g.b;d.classList.toggle('sel',on)})}showOv(pos);drawWf(pos)};
 tl.addEventListener('pointerup',se);tl.addEventListener('pointercancel',se);
 tl.addEventListener('touchmove',e=>{if(sd&&sd.mv)e.preventDefault()},{passive:false})}
/* 再生画面の字幕 */
const BIG={setsumei_tate:{n:'説明 縦',v:1,fs:64,x:.86,y:.5,mode:'panel'},setsumei_yoko:{n:'説明 横',v:0,fs:64,x:.5,y:.3,mode:'panel'},dai_tate:{n:'大縦',v:1,fs:150,x:.8,y:.5,mode:'outline'},dai_yoko:{n:'大横',v:0,fs:150,x:.5,y:.5,mode:'outline'},pop_tate:{n:'ラノベポップ縦',v:1,fs:130,x:.8,y:.5,mode:'pop',rot:3},pop_yoko:{n:'ラノベポップ横',v:0,fs:130,x:.5,y:.5,mode:'pop',rot:-3}};
/* 太のグループ: 同じgrpの行(時間順) */
const grpOf=(list,g)=>list.filter(x=>x.grp&&x.grp===g.grp).sort((x,y)=>x.a-y.a);
/* v225: 行ごとの白黒反転(g.inv)。太はDOMに、き・奥はキャンバスにフィルターを掛ける */
const INVF='invert(1) hue-rotate(180deg)';
function enRow(t){const L=cur&&cur.list;if(!L)return null;const g=t!=null?L.find(x=>t>=x.a&&t<x.b):(sel&&!sel.gap?sel:null);return g&&g.en?g:null}
/* v485: 字幕ページの英語字幕。太(DOM)は別のキャンバス #t_enc に描いて、日本語と同じ動き・反転を付ける。き・奥は日本語と同じキャンバスに描く */
function fixCv(sc){let c=document.getElementById('t_fixc');if(!c){c=document.createElement('canvas');c.id='t_fixc';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';sc.before(c)}return c}
function encEl(){let c=$('enc');if(!c){c=document.createElement('canvas');c.id='t_enc';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';$('ov').after(c)}return c}
/* v565: 字幕のフィルター(その字幕が出ている間だけ)。範囲 a=全体 t=文字＋枠 t0=文字だけ v=動画だけ */
function stFlShow(g,tt){try{mvShow(tt!=null?tt:pos)}catch(_){}/* v980: ムーブ(元の動画だけ) *//* v566: 真ん中の「字幕」の文字=今の字幕テンプレートの名前 */{const c=document.querySelector('#t_pl .tzC');if(c)c.textContent=g&&!g.bl?stJ(STK(g)):'字幕'}
  /* v921: 字幕2(下の列)にも字幕1と同じようにエフェクト・フィルターを効かせる。背景(動画)には2つを合わせてかける。窓でのお試しはアクティブな方の字幕だけ */
  const o=$('ov'),o2=document.getElementById('t_ov2'),g2=o2&&o2._g||null,a2=window.txAR===1&&!!g2,F1=stFl(g,a2),F2=g2?stFl(g2,!a2):null,TT=tt!=null?tt:pos;
  const mo=F=>F&&F.m?efMo(F.m.k,TT,F.m.ga,F.m.op):null,M1=mo(F1),M2=mo(F2);
  const on=(id,y,b)=>{const el=document.getElementById(id);if(!el)return;b=b||'';el.style.filter=y?(b?b+' ':'')+y:b};const add=(id,f)=>{const el=document.getElementById(id);if(el)el.style.filter=(el.style.filter?el.style.filter+' ':'')+f};
  const V=[F1&&F1.v,F2&&F2.v].filter(Boolean).join(' '),CB=Math.max(F1&&F1.cb||0,F2&&F2.cb||0);
  ['t_pv','t_pv2'].forEach(id=>{on(id,V);const el=document.getElementById(id);if(el){const c=CB?(12*CB).toFixed(2)+'%':'';el.style.clipPath=c?'inset('+c+' 0 '+c+' 0)':''}});/* v907: シネマの黒帯 */
  on('t_sb',F1&&F1.b);['t_sc','t_enc'].forEach(id=>on(id,F1&&F1.t));on('t_ov',F1&&F1.t,o.style.filter||'');
  on('t_sb2',F2&&F2.b);on('t_sc2',F2&&F2.t);on('t_ov2',F2&&F2.t,g2&&g2.inv?INVF:'');
  /* v908: 動きのあるエフェクト。背景=動画を動かす(揺れは少し大きくして端を隠す)・文字=その字幕を動かす(字幕の動きが付いている時は動かさない) */
  {const B=['t_pv','t_pv2'];let dx=0,dy=0,sc=1,off=false,shk=false;[[M1,F1],[M2,F2]].forEach(([M,F])=>{if(!M||F.m.r==='t')return;dx+=M.dx;dy+=M.dy;sc*=M.sc;off=off||M.off;if(F.m.k==='shake')shk=true});
   B.forEach(id=>{const el=document.getElementById(id);if(!el)return;if(dx||dy||sc!==1){el.style.translate=(dx*100).toFixed(2)+'% '+(dy*100).toFixed(2)+'%';el.style.scale=String(+(sc*(shk?1.05:1)).toFixed(4));el._mo=1}else if(el._mo){el._mo=0;el.style.translate=el.style.scale=''}});
   const tm=(L,M,F)=>{const mT=M&&F.m.r!=='v';L.forEach(id=>{const el=document.getElementById(id);if(!el||el._an)return;if(mT&&(M.dx||M.dy||M.sc!==1)){el.style.translate=(M.dx*100).toFixed(2)+'% '+(M.dy*100).toFixed(2)+'%';el.style.scale=String(+M.sc.toFixed(4));el._mo=1}else if(el._mo){el._mo=0;el.style.translate=el.style.scale=''}});if(mT&&M.off)L.forEach(id=>add(id,'opacity(0)'))};
   tm(['t_sb','t_sc','t_ov','t_enc'],M1,F1);tm(['t_fg2','t_sb2','t_sc2','t_ov2'],M2,F2);
   if(off)B.forEach(id=>add(id,'brightness(1.8)'));
   /* v913: 集中線はキャンバスに描く(動画の上・字幕の下) */const LN=Math.max(M1?M1.ln:0,M2?M2.ln:0);let ln=document.getElementById('t_efLn');if(LN>0){const pl=$('pl');if(!ln){ln=document.createElement('canvas');ln.id='t_efLn';ln.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';const sb=document.getElementById('t_sb');sb.parentNode.insertBefore(ln,sb)}
     const W=pl.clientWidth,H=pl.clientHeight,dp=devicePixelRatio||1;if(ln.width!==Math.round(W*dp)||ln.height!==Math.round(H*dp)){ln.width=Math.round(W*dp);ln.height=Math.round(H*dp)}const c=ln.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,ln.width,ln.height);efLines(c,ln.width,ln.height,LN,TT);ln.hidden=false}else if(ln)ln.hidden=true}}
/* v804: 字幕クリップのフェードイン・アウト(□)の濃さ 0〜1 */
function subFk(g,t){if(!g||t==null)return 1;const D=g.b-g.a,fi=Math.min(g.fi||0,D),fo=Math.min(g.fo||0,D),F=window.fcv||(()=>u=>u),c=v=>Math.max(0,Math.min(1,v));let k=1;
  if(fi>0&&t-g.a<fi)k*=F(g.fic)(c((t-g.a)/fi));if(fo>0&&g.b-t<fo)k*=F(g.foc)(c((g.b-t)/fo));return k}
window.subFk=subFk;
function showOv(t){showOv0(t);try{ov2Draw(t)}catch(_){}{const o=$('ov');if(o._g&&o._g.__real)o._g=o._g.__real;const g=o._g||null;o.style.opacity=g&&t!=null&&SPK(g)==='b'?String(subFk(g,t)):''}if(document.body.classList.contains('stPosOn')){const b=document.getElementById('t_sbPoB');if(!b||b.hidden)document.body.classList.remove('stPosOn')}/* v753 */try{if(!$('pl').classList.contains('tzP'))tzDraw()}catch(_){}/* v750: フォルダ名を今の字幕に合わせる */const o=$('ov');o.style.filter=o._g&&o._g.inv?INVF:'';
  const sc=$('sc'),enc=encEl();[o,sc,enc].forEach(el=>{if(el._an){el._an=0;el.style.scale=el.style.rotate=el.style.translate=el.style.opacity=el.style.clipPath=''}});
  {const W=sc.clientWidth,H=sc.clientHeight,dp=devicePixelRatio||1;if(enc.width!==Math.round(W*dp)||enc.height!==Math.round(H*dp)){enc.width=Math.round(W*dp);enc.height=Math.round(H*dp)}enc.getContext('2d').clearRect(0,0,enc.width,enc.height);enc.style.filter='';enc.style.transformOrigin='';enc.style.rotate=''}
  stFlShow(o._g,t);/* v565 */
  const ge=enRow(t),g=o._g,big=o.classList.contains('big')&&!!o.textContent;
  /* 太: 日本語の箱の下に描く。回転・反転も同じに */
  if(big&&(ge||g&&g.grp&&grpOf(cur.list,g).some(q=>q.en&&q.a<=(t==null?sel.a:t)))){try{const W=sc.clientWidth,H=sc.clientHeight,dp=devicePixelRatio||1,x=enc.getContext('2d'),pr=sc.getBoundingClientRect(),rm=/rotate\(([-\d.]+)deg\)/.exec(o.style.transform||''),rot=rm?+rm[1]:0;
      const tf=o.style.transform;if(rot)o.style.transform=tf.replace(/rotate\([^)]*\)/,'');const r=o.getBoundingClientRect();if(rot)o.style.transform=tf;
      let ocx=r.left-pr.left+r.width/2,ocy=r.top-pr.top+r.height/2;x.setTransform(dp,0,0,dp,0,0);const L=enGroupPlans(x,W,H,o,cur.list,t==null?sel.a+.001:t,pr)||enLay(x,W,H,ge.en,{cx:ocx,yb:r.bottom-pr.top,xb:r.right-pr.left,cy:ocy,vertical:o.classList.contains('v'),g:ge});
      /* v486: 下に入らない時は日本語(太)を上げる */if(L.shift){o.style.top=((parseFloat(o.style.top)||0)-L.shift).toFixed(1)+'px';ocy-=L.shift}if(L.shiftX){o.style.left=((parseFloat(o.style.left)||0)-L.shiftX).toFixed(1)+'px';ocx-=L.shiftX}enPaint(x,L);x.setTransform(1,0,0,1,0,0);
      enc.style.transformOrigin=ocx.toFixed(1)+'px '+ocy.toFixed(1)+'px';if(rot)enc.style.rotate=rot+'deg';enc.style.filter=o.style.filter;enc._r=r;enc._pr=pr}catch(e){}}
  /* v263: 字幕ページでも出る動きを見せる(再生中・動かしている時) */
  const an=t!=null&&g&&tlAnimOf(g);let P=null;if(an){const {n,D}=anDur(g,an),p=(t-g.a)/D;if(p>=0&&p<1)P=anPar(an,p,n)}
  if(!big&&g&&(P||ge)){const H=sc.clientHeight||200;
    /* v267: き・奥はキャンバスに描くので、チャンネルロゴ・右上テロップ(fixPaint)は動かさず、字幕だけを描き直して動かす。v485: 英語も一緒に描く */
    const fp=window.fixPaint;window.fixPaint=null;try{showOv0(t)}finally{window.fixPaint=fp}
    const Wd=sc.width,Hd=sc.height;if(!Wd||!Hd)return;const dp=Wd/(sc.clientWidth||1);
    if(ge){const bk0='e|'+g.a+'|'+Wd+'x'+Hd+'|'+g.t+'|'+JSON.stringify([g.vt,stBs(g),g.ox,g.oy,g.osc,g.br,enVertical(g,cur&&cur.list),stPv(g)]);if(o._ebK!==bk0){o._ebK=bk0;o._eb=tlBB(sc)}const b=o._eb,O=enFromBB(b&&{x:b.x/dp,y:b.y/dp,w:b.w/dp,h:b.h/dp},ge,cur&&cur.list),x=sc.getContext('2d');const L=enLay(x,sc.clientWidth,sc.clientHeight,ge.en,O);if(L.shift||L.shiftX)cvUp(sc,(L.shift||0)*dp,(L.shiftX||0)*dp);x.save();x.setTransform(dp,0,0,dp,0,0);if(g.inv)x.filter=INVF;enPaint(x,L);x.restore()}
    let off=showOv._c;if(!off)off=showOv._c=document.createElement('canvas');off.width=Wd;off.height=Hd;const ox=off.getContext('2d');ox.drawImage(sc,0,0);
    const bk=g.a+'|'+Wd+'x'+Hd+'|'+g.t+'|'+(ge?ge.en:'');if(o._bbK!==bk){o._bbK=bk;o._bb=tlBB(off)}const b=o._bb;
    const x=sc.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,Wd,Hd);
    /* v913: ロゴ・見出しは #t_fixc に描いてある */
    if(!b)return;x.save();
    if(P){o._an=sc._an=1;if(an==='type'){if(P.q<=0){x.restore();return}x.beginPath();if(b.h>b.w*1.3)x.rect(b.x,b.y,b.w,b.h*P.q);else x.rect(b.x,b.y,b.w*P.q,b.h);x.clip()}
    else{const cx=b.x+b.w/2,cy=b.y+b.h/2;x.globalAlpha=Math.max(0,Math.min(1,P.a));x.translate(cx,cy+P.dy*60*Hd/1080);if(P.rot)x.rotate(P.rot*Math.PI/180);x.scale(P.sc,P.sc);x.translate(-cx,-cy)}}
    x.drawImage(off,0,0);x.restore();return}
  if(!P||!big)return;o._an=enc._an=1;const H=sc.clientHeight||200;
  if(an==='type'){o.style.clipPath=b2(o)?'inset(0 0 '+((1-P.q)*100).toFixed(1)+'% 0)':'inset(0 '+((1-P.q)*100).toFixed(1)+'% 0 0)';enc.style.opacity=P.q>=.999?'1':'0'}
  else[o,enc].forEach(el=>{el.style.scale=P.sc.toFixed(3);if(P.rot)el.style.rotate=((el===enc&&enc.style.rotate?parseFloat(enc.style.rotate):0)+P.rot).toFixed(1)+'deg';if(P.dy)el.style.translate='0 '+(P.dy*60*H/1080).toFixed(1)+'px';el.style.opacity=Math.max(0,Math.min(1,P.a)).toFixed(3)})}
const b2=o=>o.classList.contains('v');
/* v227: X={o,sc,W,H,list}を渡すと、書き出し用に別の要素・キャンバスへ描く(fixPaintなし・選択中の行なし) */
/* v880: 下の列(自分で追加した字幕)が同じ時間にある時は、2つ目の字幕として再生画面にも出す(#t_ov2・#t_sc2。描き方は書き出しと同じ) */
function ov2Draw(t){const pl=$('pl'),o=$('ov');if(!pl||!o)return;let o2=document.getElementById('t_ov2'),c2=document.getElementById('t_sc2');const LS=cur&&cur.list||[],tb=t!=null?t:(sel&&!sel.gap?sel.a+0.001:pos);
  const L1=LS.filter(x=>x.ln===1&&!x.gap&&typeof x.t==='string'),on=L1.some(x=>tb>=x.a&&tb<x.b)&&!(o._g&&o._g.ln===1)&&!document.querySelector('#t_pop.stTpl');
  if(!on){if(o2){o2.textContent='';o2.className='';o2.removeAttribute('style');o2._g=null}if(c2)c2.getContext('2d').clearRect(0,0,c2.width,c2.height);['t_sb2','t_fg2'].forEach(id=>{const e=document.getElementById(id);if(e)e.hidden=true});return}
  if(!o2){o2=document.createElement('div');o2.id='t_ov2';o.after(o2);const css=[];for(const ss of document.styleSheets){let rs;try{rs=ss.cssRules}catch(e){continue}for(const r of rs)if(r.selectorText&&r.selectorText.includes('#t_ov'))css.push(r.cssText.replace(/#t_ov(?![\w-])/g,'#t_ov2'))}
    const st=document.createElement('style');st.textContent=css.join('\n');document.head.appendChild(st)}
  if(!c2){c2=document.createElement('canvas');c2.id='t_sc2';c2.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';o2.before(c2)}
  const W=pl.clientWidth,H=pl.clientHeight,dp=devicePixelRatio||1;if(!W||!H)return;/* v919: 画面の細かさ(devicePixelRatio)で描く(ぼやけていた) */if(c2.width!==Math.round(W*dp)||c2.height!==Math.round(H*dp)){c2.width=Math.round(W*dp);c2.height=Math.round(H*dp)}
  const cb=document.createElement('canvas');cb.width=Math.round(W*dp);cb.height=Math.round(H*dp);o2.removeAttribute('style');o2.className='';o2.textContent='';o2._g=null;
  const X={o:o2,sc:c2,W,H,dp,list:L1,sb:cb,row1:true,pv:true,ft:t!=null};showOv0(tb,X);
  /* v921: 字幕2の枠・テキストボックス・すりガラスも見せる(今までは描いても出ていなかった)。フェードも字幕1と同じ */
  let s2=document.getElementById('t_sb2');if(!s2){s2=document.createElement('canvas');s2.id='t_sb2';s2.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';c2.before(s2)}
  if(s2.width!==c2.width||s2.height!==c2.height){s2.width=c2.width;s2.height=c2.height}{const x=s2.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,s2.width,s2.height);if(X.bxOn)x.drawImage(cb,0,0)}s2.hidden=!X.bxOn;s2.style.mixBlendMode=X.bxOn&&X.bxm&&X.bxm!=='source-over'?X.bxm:'normal';
  {let f=document.getElementById('t_fg2');const q=X.fg&&X.fg[0];if(q){if(!f){f=document.createElement('div');f.id='t_fg2';f.style.cssText='position:absolute;z-index:2;pointer-events:none';s2.before(f)}const bl='blur('+(q.b/dp).toFixed(1)+'px)';f.hidden=false;Object.assign(f.style,{left:q.x/dp+'px',top:q.y/dp+'px',width:q.w/dp+'px',height:q.h/dp+'px',borderRadius:q.r/dp+'px',backdropFilter:bl,webkitBackdropFilter:bl})}else if(f)f.hidden=true}
  {const g2=o2._g;o2.style.opacity=g2&&t!=null&&SPK(g2)==='b'?String(subFk(g2,t)):''}}
function showOv0(t,X){const okR=x=>X&&X.row1?true:x.ln!==1;/* v880: 下の列(自分で追加)は2つ目の字幕として別に描く。1つ目は上の列を優先 */const o=X?X.o:$('ov');let allR=null,g=null,txt=null,all=null,nOn=0,onR=null;const LS=X?X.list:cur&&cur.list;const sc=X?X.sc:$('sc'),scx=sc.getContext('2d');scx.setTransform(1,0,0,1,0,0);scx.globalAlpha=1;scx.clearRect(0,0,sc.width,sc.height);const BX=bxPrep(X);/* v563 */
  const tb=t!=null?t:(!X&&sel&&!sel.gap?sel.a+0.001:pos),inBk=JOB.some(r=>r.blank&&!r.fz&&tb>=r.v0&&tb<r.v1);/* v749: 一時停止は除く *//* v276: 空白の間はロゴ・右上テロップを出さない */
  /* v913: チャンネルロゴ・見出し(fixPaint)は字幕と別のキャンバス(#t_fixc)に描く。字幕のエフェクト・動きがかからない */if(!X&&(window.fixPaint||inBk)){const W=sc.clientWidth,H=sc.clientHeight,dp=devicePixelRatio||1,fc=fixCv(sc),fx=fc.getContext('2d');if(W&&H&&!inBk){if(sc.width!==Math.round(W*dp)||sc.height!==Math.round(H*dp)){sc.width=Math.round(W*dp);sc.height=Math.round(H*dp)}if(fc.width!==sc.width||fc.height!==sc.height){fc.width=sc.width;fc.height=sc.height;fc._k=null}/* v1061: CH・見出しは変わった時だけ描き直す(毎コマ描くと重くて絵が遅れ、文字とずれる) */const k=window.fixKey?window.fixKey(t):null;if(k==null||k!==fc._k){fc._k=k;fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,fc.width,fc.height);fx.setTransform(dp,0,0,dp,0,0);window.fixPaint(fx,W,H,t);fx.setTransform(1,0,0,1,0,0)}}else if(fc._k!=='x'){fc._k='x';fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,fc.width,fc.height)}}
  if(LS){const tt=t!=null?t:(!X&&sel&&!sel.gap?sel.a+0.001:null);
    /* グループ中は前の字幕を消さずに次を足していき、グループの最後でまとめて消す */
    const PK=X&&X.pk,pkG=PK&&PK[0]==='g'?PK.slice(1,PK.lastIndexOf('|')):null;if(PK&&PK[0]==='r'){g=LS[+PK.slice(1)]||null}
    else if(tt!=null){const gs=new Set(LS.filter(x=>x.grp&&okR(x)&&(!pkG||x.grp===pkG)).map(x=>x.grp));for(const id of gs){const m=LS.filter(x=>x.grp===id).sort((x,y)=>x.a-y.a);
      if(pkG||(tt>=m[0].a&&tt<m[m.length-1].b)){const on=m[0].gall?m:m.filter(x=>x.a<=tt);/* v571: gall=まとめて一気に */onR=on;g=m[0];txt=on.map(x=>x.t).join('\n');all=m.map(x=>x.t);allR=m;nOn=on.length;break}}}}
  /* v868: グループのテンプレートの「大きさと位置」を編集中は、選んだ行数の見本を出す */{const gs=!X&&window.__gsm;if(gs&&glOn()){g=gs.g;allR=gs.rows;all=gs.rows.map(r=>r.t);txt=all.join('\n');onR=gs.rows;nOn=gs.rows.length}}
  if(!g){if(t!=null&&LS)g=LS.find(x=>okR(x)&&t>=x.a&&t<x.b)||LS.find(x=>t>=x.a&&t<x.b)||null;else if(!X&&sel&&!sel.gap)g=sel}
  if(!g&&!X&&cur&&document.querySelector('#t_pop.stTpl:not([data-kind=se])')){g=dmG()}/* v827: 字幕が無い所でもテンプレートを開ける(ひな形の字幕) */
  if(!X&&g&&!g.gap&&txt==null&&document.querySelector('#t_pop.stTpl:not([data-kind=se]):not([data-kind=txr]):not([data-kind=mv])'))g=smpG(g);/* v975: テクスチャも今の再生ヘッドの字幕のまま *//* v940: SEの一覧では見本の字幕を出さない(今の再生ヘッドの画面のまま) *//* v812 */
  o._g=null;if(!g){o.textContent='';return}const k=SPK(g);o.textContent=txt!=null?txt:brT(g);
  if(k==='b'){const PB=stFr(g)?null:(grpPB(g,all)||stPv1(g));/* v868: グループは行数ごとの配置 */let b=BIG[stBs(g)]||BIG.setsumei_yoko;/* v560: 位置テンプレートの縦文字/横文字で、太字の種類の縦/横を選ぶ */{const V=stFr(g)?null:stVt(g,PB);/* v753 */if(V!=null){const nm=Object.keys(BIG).find(q=>BIG[q]===b)||'setsumei_yoko',bn=nm.replace(/_(tate|yoko)$/,'')+(V?'_tate':'_yoko');if(BIG[bn])b=BIG[bn]}}/* v726: グループ字幕テンプレートは背景(パネル)・縁取りなし。見た目はスタイルで付ける */{const T0=stAll()[STK(g)];if(T0&&g.grp&&!stLp(g))b={...b,mode:'plain'}}const H=X?X.H:$('pl').clientHeight||200;o.className='big '+b.mode+(b.v?' v':'');
    /* v196: 行間=2行は広め、3行、4行と狭く。文字が少ないと大きく、はみ出しそうなら小さく。上の左右(固定テロップ)には入らない */
    {const W=X?X.W:$('pl').clientWidth||H*16/9,lines=all||String(txt!=null?txt:brT(g)).split('\n'),n=lines.length,lh=allR&&allR.some(q=>q.en)?1.9:n<=1?1.15:n===2?1.6:n===3?1.35:1.18;/* v493: 行ごとの英語を置く余白 */
     const cw=s=>[...s].reduce((a,c)=>a+(/[ -~]/.test(c)?.55:1),0),L=Math.max(1,...lines.map(cw)),pnl=b.mode==='panel',ph=pnl?1.2:.3,pv=pnl?.7:.2,base=b.fs/1080*H;
     /* v560: 位置テンプレート: 余白=入る範囲、自動でサイズ(余白があれば余白いっぱい・切ると元の大きさ) */const AR=PB&&PB.ar,auto=(!PB||PB.fit!==false)&&(()=>{try{const T0=stAll()[STK(g)];return !(T0&&T0.af==='0')}catch(_){return true}})()/* v806 */,cap=AR&&auto?1e9:auto?base*1.6:base;
     const aW=AR?(AR.r-AR.l)*W:W*.9,aH=AR?(AR.b-AR.t)*H:H*.74,fs=Math.max(8,b.v?Math.min(cap,aH/(L+ph),aW/(n*lh+pv)):Math.min(cap,aW/(L+ph),aH/(n*lh+pv)));
     const bw=b.v?fs*(n*lh+pv):fs*(L+ph),bh=b.v?fs*(L+ph):fs*(n*lh+pv),cl=(v,lo,hi)=>lo>hi?(lo+hi)/2:Math.max(lo,Math.min(hi,v));
     /* v198: 指で動かした分(ox,oy)と大きさ(osc)を足す */
     const OX=PB?PB.x||0:g.ox||0,OY=PB?PB.y||0:g.oy||0,OS=AR&&auto?1:PB?PB.s||1:g.osc||1,ha=PB&&PB.ha||'c',va=PB&&PB.va||'c';
     const cx=(AR?(ha==='l'?AR.l*W+bw/2:ha==='r'?AR.r*W-bw/2:(AR.l+AR.r)/2*W):cl(b.x*W,W*.05+bw/2,W*.95-bw/2))+OX*W,cy=(AR?(va==='t'?AR.t*H+bh/2:va==='b'?AR.b*H-bh/2:(AR.t+AR.b)/2*H):PB&&(va==='t'||va==='b')?(va==='t'?bh/2:H-bh/2):cl(b.y*H,H*.2+bh/2,H*.95-bh/2))+OY*H,fz=fs*OS;o._g=g;
     const ff=fk(g);o.style.cssText=(ff&&window.PFAM?'font-family:'+window.PFAM[ff].replace(/"/g,"'")+';':'')+'left:'+cx.toFixed(1)+'px;top:'+cy.toFixed(1)+'px;font-size:'+fz.toFixed(1)+'px;line-height:'+(lh*(PB&&PB.lhm||1))+';transform:translate(-50%,-50%) rotate('+((b.rot||0)+(!X||X.pv?(+g.ort||0):0))+'deg)'+(txt!=null||n>1?';white-space:pre':'')+(PB?';letter-spacing:'+(PB.lsp||0)+'em;text-align:'+({l:'left',r:'right',t:'left',b:'right'}[b.v?va:ha]||'center'):'')
     /* v236: 1文字ずつの大きさ・角度・フォント・反転。はみ出しそうなら、まず他の文字を小さく。v240: 改行した行は別々に収める */
     {const LN=lines.map(l=>[...l]),NC=LN.reduce((a,l)=>a+l.length,0),FL=LN.flat(),D=FL.map(c=>window.dsK?window.dsK(c):1),skip=txt!=null&&!(onR&&onR.length===1&&n===1),base=skip?null:txt==null?g.cs:onR[0].cs,
        c0=base&&base.length===NC?base:null,ccs=skip?null:(c0&&c0.some(c=>c&&(c.s||c.r||c.f||c.v||c.x||c.y||c.k)))||D.some(v=>v!==1)?(c0||FL.map(()=>0)):null;
      if(ccs){const cs=i=>ccs[i]||{},E=ccs.map((c,i)=>c&&c.s||D[i]),Wd=ccs.map((c,i)=>c&&c.w||D[i]);/* v947 */
        let n0=0;const LS=LN.map(cc=>{const o={cc,i0:n0,U:cc.map(c=>/[ -~]/.test(c)?.55:1)};n0+=cc.length;return o});
        let f2=fz;const A=(b.v?aH:aW)/f2-ph,len=o=>o.U.reduce((a,u,j)=>a+u*Wd[o.i0+j],0);
        /* v932: ほかの文字は小さくしない */
        const mE=o=>(o.cc.length?Math.max(...o.cc.map((_,j)=>D[o.i0+j]),.01):1),ext0=()=>LS.reduce((a,o)=>a+mE(o)*lh,0)+pv,cr=(b.v?W*.9:H*.9)/ext0();if(f2>cr)f2=cr;o.style.fontSize=f2.toFixed(1)+'px';
        {const ext=f2*ext0(),ml=Math.max(...LS.map(len)),hw=b.v?ext/2:f2*(ml+ph)/2,hh=b.v?f2*(ml+ph)/2:ext/2;o.style.left=(cl(cx-OX*W,hw+W*.02,W*.98-hw)+OX*W).toFixed(1)+'px';/* v732: 手で動かした分は端の制限に入れない */o.style.top=(cl(cy-OY*H,hh+H*.02,H*.98-hh)+OY*H).toFixed(1)+'px'}
        o.textContent='';o.style.whiteSpace='pre';o.style.lineHeight=lh;LS.forEach((L,li)=>{if(li)o.appendChild(document.createTextNode('\n'));L.cc.forEach((ch,j)=>{const i=L.i0+j,c=cs(i),sp=document.createElement('span');sp.textContent=ch;/* 場所の大きさが違う文字は下の線にそろえる(き・奥と同じ) */let st='display:inline-block;vertical-align:baseline;line-height:1;';const big=Math.abs(E[i]-Wd[i])>1e-6;if(Wd[i]!==1)st+='font-size:'+Wd[i].toFixed(3)+'em;';/* v947: 選んで大きさを変えた文字は場所を変えず、その場(真ん中)で大きくなる。ほかの文字は動かさない */
          if(c.x||c.y)st+='position:relative;left:'+((c.x||0)*H).toFixed(1)+'px;top:'+((c.y||0)*H).toFixed(1)+'px;';if(big){const vis=document.createElement('span');vis.textContent=ch;let vs='position:absolute;left:50%;top:50%;font-size:'+(E[i]/Wd[i]).toFixed(3)+'em;line-height:1;white-space:pre;transform:translate(-50%,-50%)'+(c.r?' rotate('+c.r+'deg)':'')+';';if(c.r)vis.dataset.r=c.r;if(c.f&&window.PFAM)vs+='font-family:'+window.PFAM[c.f].replace(/"/g,"'")+';';if(c.v){vs+='filter:'+INVF;vis.dataset.v=1}vis.style.cssText=vs;sp.textContent='';const gh=document.createElement('span');gh.textContent=ch;gh.style.cssText='visibility:hidden;line-height:1';sp.style.cssText=st+'position:relative;';sp.append(gh,vis);o.appendChild(sp);return}
          if(c.r){st+='transform:rotate('+c.r+'deg);';sp.dataset.r=c.r}if(c.f&&window.PFAM)st+='font-family:'+window.PFAM[c.f].replace(/"/g,"'")+';';if(c.v){st+='filter:'+INVF;sp.dataset.v=1}
          sp.style.cssText=st;o.appendChild(sp)})})}}}
    /* v195: グループは最初から全部入った時の位置に置き、まだの行は隠す(縦書きは右の行から順に出る) */
    if(stFr(g)){const LP=stLp(g),CP=LP&&LP.ex==='c'?cpOf(LP.cp):null,LI=LP&&LP.ex==='i'&&lpUrl(LP.img),xs=LP?(LP.ex==='i'?1:(+LP.ex|0)%EXC.length):(g.exs|0)%EXC.length;o.className='big ex '+(CP?'exC':LI?'exI':EXC[xs]);const L=all||[o.textContent],n0=all?nOn:1;o.textContent='';
      /* v210: 画面の右半分(上の固定テロップより下)に余白を取って収める。少し透ける */
      {const W=X?X.W:$('pl').clientWidth||H*16/9,cw=s=>[...s].reduce((a,c)=>a+(/[ -~]/.test(c)?.55:1),0),Lc=Math.max(4,cw(g.ttl||'見出し(長押しで入力)')*.85,...L.map(x=>cw(x)+2.2)),n=L.length+1;
       const aW=W*.42,aH=H*.66,fs=Math.min(H*.1,aW/(Lc+2.6),aH/(n*1.55+1.6))*(g.osc||1)*(CP?(+CP.sz||100)/100:1);
       o.style.cssText='left:'+(((CP?CP.px/100:.74)+(g.ox||0))*W).toFixed(1)+'px;top:'+(((CP?CP.py/100:.58)+(g.oy||0))*H).toFixed(1)+'px;font-size:'+fs.toFixed(1)+'px;line-height:1.3;white-space:nowrap;opacity:.95;transform:translate(-50%,-50%)'}
      const ek=g.a+'|'+n0,nw=o._exK!==ek;o._exK=ek;const inn=document.createElement('div');inn.className='in';o.appendChild(inn);
      /* v567: 箇条書きパネルの画像の枠(四隅を保って伸ばす=9分割。書き出しは tlBox が inn._nine で描く) */if(LI){const sl=Math.max(1,Math.min(49,+LP.sl||30)),bw=Math.max(.1,(+LP.bw||12)/10);inn.style.border=bw+'em solid transparent';inn.style.borderImage='url("'+LI+'") '+sl+'% fill / '+bw+'em stretch';inn._nine={u:LI,sl:sl/100};inn.style.color=LP.c||'#ffffff';if(X)tlImg(LI)}
      const mk=(c,i)=>{const d=document.createElement('div');d.className=c+(nw&&i===n0-1&&n0>1&&!g.gall?' on':'');if(i>=n0)d.style.visibility='hidden';inn.appendChild(d);return d};
      const mark=i=>['❖','･','・','●'][xs];
      /* v211: 一番上は枠の大見出し(g.ttl。画面の見出しを長押しで入力)。字幕の行は全部箇条書き。バイクの絵はなし */
      const hd=document.createElement('div');hd.className='hd';hd.textContent=g.ttl||'見出し(長押しで入力)';if(!g.ttl)hd.style.opacity='.45';if(!(X&&!g.ttl))inn.appendChild(hd);/* v227: 書き出しでは見出しが空なら出さない */
      L.forEach((x,i)=>{const d=mk('it',i),bb=document.createElement('b'),s=document.createElement('span');bb.textContent=mark(i+1);
        /* v271: 枠の中でも1文字ずつの大きさ・角度・フォント・反転を使う */
        const R0=allR?allR[i]:g,C=[...x],cs=R0&&R0.cs&&R0.cs.length===C.length?R0.cs:null;
        if(cs&&cs.some(c=>c)){C.forEach((ch,j)=>{const c=cs[j]||{},q=document.createElement('span');q.textContent=ch;let st='display:inline-block;line-height:1;';if(c.s&&c.s!==1)st+='font-size:'+c.s.toFixed(3)+'em;';
          if(c.x||c.y)st+='position:relative;left:'+((c.x||0)*H).toFixed(1)+'px;top:'+((c.y||0)*H).toFixed(1)+'px;';if(c.r){st+='transform:rotate('+c.r+'deg);';q.dataset.r=c.r}if(c.f&&window.PFAM)st+='font-family:'+window.PFAM[c.f].replace(/"/g,"'")+';';if(c.v){st+='filter:'+INVF;q.dataset.v=1}
          q.style.cssText=st;s.appendChild(q)})}else s.textContent=x;d.append(bb,s)});
      if(CP)cpStyle(o,inn,CP);/* v568 */
      return}
    {const T=stYc(g);if(T)bkSty(o,T);else if(hx6(g.cc)){o.style.color=g.cc;o.style.setProperty('-webkit-text-fill-color',g.cc)}}/* v562: 太にもスタイル *//* v1033: 色 */
    if(all){o.textContent='';const fz0=parseFloat(o.style.fontSize)||40,SY=(stAll()[STK(g)]||{}).sty||[];all.forEach((x,i)=>{if(i)o.appendChild(document.createTextNode('\n'));const s=document.createElement('span');s.textContent=x;s._r=allR&&allR[i];/* v928: グループの行を選んで編集している時(再生していない時)は、まだ出ない行も全部見せ、選んでいない行は50% */{const gE=!X&&allR&&sel&&!sel.gap&&allR.includes(sel)&&!($('bP')&&$('bP').classList.contains('on'))&&!($('bA')&&$('bA').classList.contains('on'))?sel:null;if(gE){if(allR[i]!==gE)s.style.opacity='.5'}else if(i>=nOn)s.style.visibility='hidden'}o.appendChild(s);
      /* v728: グループの1行だけの大きさ・位置・フォント・スタイル(lx,ly=画面の高さに対する割合、ls=倍率、lf=フォント、lsy=スタイル) */const R=allR&&allR[i];if(R&&(R.lx||R.ly||(R.ls&&R.ls!==1)||R.lf||R.lsy)){s.style.display='inline-block';s.style.lineHeight='1';s.style.fontSize=fz0.toFixed(1)+'px';s.style.position='relative';if(R.lx||R.ly){s.style.left=((R.lx||0)*H).toFixed(1)+'px';s.style.top=((R.ly||0)*H).toFixed(1)+'px'}if(R.lf&&fUse(R.lf)&&window.PFAM)s.style.fontFamily=window.PFAM[R.lf];const T2=R.lsy&&SY.find(q=>q.id===R.lsy);let tg=s;
        /* v911: 1行だけ大きさを変えても、ほかの行が押されて動かないように、行の場所(元の大きさ)はそのままにして、文字だけ真ん中から大きくする */if(R.ls&&R.ls!==1){s.textContent='';const ph=document.createElement('span');ph.textContent=x;ph.style.visibility='hidden';const inn=document.createElement('span');inn.className='grLs';inn.textContent=x;inn.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);white-space:nowrap;line-height:1;font-size:'+(fz0*R.ls).toFixed(1)+'px';s.append(ph,inn);tg=inn}if(T2)bkSty(tg,T2)}})}
    /* v563: 太の枠・テキストボックス(パネルの背景は消す) */{const T=stY(g);if(BX&&T&&T.bx){try{if(o.classList.contains('panel')){o.style.background='transparent';o.style.boxShadow='none'}
      if(T.bxsz==='f')bxFix(BX,T);else{const fz=parseFloat(o.style.fontSize)||40,u2=fz/60,p=(T.bxp??20)*u2,cx=parseFloat(o.style.left)||0,cy=parseFloat(o.style.top)||0,w=o.offsetWidth,h=o.offsetHeight,c=BX.x;c.save();c.translate(cx,cy);{const RT=!X||X.pv?(b.rot||0)+(+g.ort||0):0;if(RT)c.rotate(RT*Math.PI/180)}window.bxDraw(c,T,-w/2-p,-h/2-p,w+p*2,h+p*2,u2,BX.F,BX.W);c.restore()}}catch(_){}}bxEnd(BX,T,X)}
    return}
  o.className='';o.style.cssText='';o.style.color=TPL[k].c||'#fff';
  /* v190: テンプレート編集の字幕と同じ見た目(キャンバスで描く) */
  if(window.subPaint){const W=X?X.W:sc.clientWidth,H=X?X.H:sc.clientHeight,dp=X?(X.dp||1):devicePixelRatio||1;if(W&&H){if(!X&&(sc.width!==Math.round(W*dp)||sc.height!==Math.round(H*dp))){sc.width=Math.round(W*dp);sc.height=Math.round(H*dp)}
    scx.setTransform(dp,0,0,dp,0,0);if(g.inv)scx.filter=INVF;/* v804 */scx.globalAlpha=(!X||X.pv&&X.ft)&&t!=null?subFk(g,t):1;try{const PP=txt==null?stPv1(g):grpPB(g,all);o._sb=window.subPaint(scx,W,H,o.textContent,{...subFit(g,k,txt,LS),pp:PP,spk:g.bl?(g.bl==='h'?'h':'s'):k,color:k==='f'?'#ffffff':(TPL[k].c||null),stColor:k==='f'?(TPL.f.c||'#d6337f'):null,fr:false,fc:'#ffffff',ox:PP?PP.x:g.ox,oy:PP?PP.y:g.oy,osc:PP?PP.s:g.osc,font:fk(g),cIn:hx6(g.cc)||g.ci,cOut:g.co,wOut:g.cw,shP:g.chp,shC:g.chc,sty:stYc(g),txr:txOf(g),chR:chRes(g),bxc:BX&&stY(g)&&stY(g).bx?BX.x:null,bxF:BX?BX.F:null,br:txt==null?g.br:null,cs:txt==null?g.cs:(onR&&onR.some(x=>x.cs)?onR.flatMap(x=>x.cs&&x.cs.length===[...x.t].length?x.cs:[...x.t].map(()=>0)):null)});o.textContent='';o._g=g;/* v920: 回転(画面の字幕・字幕2。書き出しは tlDraw1 で回す) */{const RT=!X||X.pv?+g.ort||0:0,b=o._sb;if(RT&&b&&b.cx!=null){cvRot(sc,RT,b.cx*dp,b.cy*dp);if(BX)cvRot(BX.c,RT,b.cx*dp,b.cy*dp)}}}catch(_){}scx.filter='none';{const T=stY(g);try{if(BX&&T&&T.bx&&T.bxsz==='f')bxFix(BX,T)}catch(_){}bxEnd(BX,T,X)}}}}
const shortR=x=>!x.bl&&!x.grp&&SPK(x)!=='b'&&[...String(x.t||'')].filter(c=>c.trim()).length<=4;
/* v753: 字幕の向き。true=縦書き false=横書き null=決まっていない。横↔縦ボタン(g.vt) > 字幕テンプレートの「縦横」(T.vt) > 古い位置テンプレートの縦文字(P.vt) */
function stVt(g,P){if(g.vt!==undefined)return !!g.vt;if(P&&P.vt&&/^gl/.test(P.id||''))return P.vt==='v';let T=null;try{T=stAll()[STK(g)]}catch(_){}if(T&&T.vt)return T.vt==='v';if(P&&P.vt)return P.vt==='v';return null}
function subFit(g,k,txt,LS){if(g.bl||(k!=='m'&&k!=='f'))return {};
  /* v748: 字幕テンプレートの「自動で文字の大きさを変える」=しない(af='0')なら元の大きさのまま */let FT=true;try{const T0=stAll()[STK(g)];if(T0&&T0.af==='0')FT=false}catch(_){}
  /* v556: 位置テンプレートを使っている字幕は真ん中に寄せない。v753: 向きは stVt(横↔縦ボタン>テンプレートの縦横>古い位置の縦文字) */const P=txt==null&&typeof stP==='function'&&stPv(g),V=txt==null?stVt(g,P):null;if(P)return {fit:FT,af0:!FT/* v806: しない=余白いっぱいにも大きくしない */,mid:false,vt:!!V};
  const mid=txt==null&&shortR(g);
  const vt=!!V;
  return {fit:FT,af0:!FT,mid:FT&&(mid||vt),vt}}
/* v198: 画面の太字: スワイプ=移動、ピンチ=大きさ、長押し=元に戻す */
/* v204: 切り替えたフォント名を、文字の下に3秒だけ小さく出す */
function showFn(n){const pl=$('pl'),o=$('ov');let el=$('fn');if(!el){el=document.createElement('div');el.id='t_fn';el.style.cssText='position:absolute;z-index:4;font-size:12px;line-height:1.4;color:#fff;background:rgba(0,0,0,.6);padding:2px 8px;border-radius:4px;transform:translateX(-50%);pointer-events:none;white-space:nowrap';pl.appendChild(el)}
  const pr=pl.getBoundingClientRect();let x=pr.width/2,y=pr.height*.9;
  if(o.classList.contains('big')&&o.textContent){const r=o.getBoundingClientRect();x=r.left+r.width/2-pr.left;y=r.bottom-pr.top+4}else if(o._sb){x=o._sb.x;y=o._sb.y}
  el.textContent=n;el.style.left=Math.max(40,Math.min(pr.width-40,x))+'px';el.style.top=Math.min(pr.height-20,y)+'px';el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true},3000)}
/* v214: 枠の並び(黒板・ガレージ鉄板は外した) */
const EXN=['ウイスキーラベル','アンティーク地図','黒板','ホワイトボード'],EXC=['exW','exM','exK','exH'];/* v215: この4つだけ *//* v209: 「太」の枠はタップで枠の種類を切替 */
/* v200: 文字をタップ=フォント切替(6種類) */
/* v203: まるポップ・勢い筆文字・太明朝・Rounded M+ は外した。行にはフォントの名前(fk)で保存 */
/* v205: 「いつもの」と極太ゴシックを外し、ラノベPOPを最初(何も選んでいない行)にした。ホラー風・ツッコミ風を追加 */
const FONTS=[{k:'lanove',n:'ラノベPOP',file:1,t:'s'},{k:'yusei',n:'マジック手書き(どうでしょう風)',t:'s'},{k:'klee',n:'教科書体風(Klee One)',t:'s'},{k:'utage',n:'しょかきうたげ',file:1,t:'s'},{k:'horror',n:'ホラー風',t:'s'},{k:'tsukkomi',n:'激しいツッコミ風',t:'s'}];/* v710: t=タグ(m明朝 gゴシック s書体 e英語) */
const OLDF=[null,'yusei','dela','mochiy','reggae','kaisei','mplus','klee','utage','lanove'];
const fkey=g=>{/* v754: フォントは字幕テンプレートで決めたもの(T.dfk)を使う(テンプレートを切り替えても前のフォントが残っていた) */try{const T=g&&stAll()[STK(g)],f=T&&(T.dfk||(Array.isArray(T.font)&&T.font.length===1?T.font[0]:null));if(f&&FONTS.some(x=>x.k===f))return f}catch(_){}const k=g.fk!==undefined?g.fk:(OLDF[g.fnt|0]||null);return FONTS.some(f=>f.k===k)?k:'lanove'};
/* v240: 1行の字幕の中の改行(g.br=改行を入れる文字の位置) */
const brT=g=>window.subBreakText(g.t,g.br);
const fk=g=>{const k=fkey(g),f=FONTS.find(x=>x.k===k);return f.file&&!fOK[k]?null:k};
/* v201: ファイルで追加するフォント(スマホの中に保存して毎回読み込む) */
const FF={utage:'ShokakiUtage',lanove:'LanobePOP'},fOK={};
async function addFont(k,blob){try{const f=new FontFace(FF[k],await blob.arrayBuffer());await f.load();document.fonts.add(f);fOK[k]=true;try{TL.dirty=true}catch(_){}return true}catch(e){return false}}
function fLbl(){$('fLbl').textContent=(fOK.utage?'✓ しょかきうたげ　':'')+(fOK.lanove?'✓ ラノベPOP　':'')+(fOK.utage&&fOK.lanove?'':'フォントファイルを選ぶ');$('fU').classList.toggle('got',!!fOK.utage);$('fL').classList.toggle('got',!!fOK.lanove)}
(async()=>{for(const k of Object.keys(FF)){const b=await kv('font|'+k);if(b)await addFont(k,b)}fLbl();try{showOv(pos)}catch(_){}})();
$('fIn').onchange=async e=>{const fs=[...e.target.files];e.target.value='';const miss=[],unk=[];
  for(const f of fs){const n=f.name.toLowerCase();const k=/utage|しょかき|shokaki|syokaki/.test(n)?'utage':/lanobe|ラノベ|ranobe|lightnovel/.test(n)?'lanove':null;
    if(!k){unk.push(f);continue}if(await addFont(k,f))await kv('font|'+k,f);else miss.push(f.name)}
  /* v202: 名前で分からない(文字化けなど)ファイルは、どのフォントか聞く */
  for(const f of unk){const k=await new Promise(res=>sheet((b,close)=>{const p=document.createElement('p');p.style.cssText='color:var(--fg);font-size:15px';p.textContent='「'+f.name+'」はどのフォントですか?';b.appendChild(p);
      [['utage','しょかきうたげ'],['lanove','ラノベPOP']].forEach(([k,n])=>{const y=document.createElement('button');y.textContent=n;y.onclick=()=>{close();res(k)};b.appendChild(y)});
      const no=document.createElement('button');no.className='no';no.textContent='やめる';no.onclick=()=>{close();res(null)};b.appendChild(no)}));
    if(!k)continue;if(await addFont(k,f))await kv('font|'+k,f);else miss.push(f.name)}
  fLbl();if(miss.length)$('fLbl').textContent='使えないファイル: '+miss.join(', ');showOv(pos)};
/* v216: SE(効果音)。登録したSEを字幕の行に付けると、再生でその字幕が出た瞬間に鳴る */
var SE=[],seAC=null,seT=-1,seBuf={};
const seCtx=()=>{if(!seAC)seAC=new (window.AudioContext||window.webkitAudioContext)();if(seAC.state==='suspended')seAC.resume().catch(()=>{});return seAC};
async function seLoad(id){if(seBuf[id])return seBuf[id];const b=await kv('se|'+id);if(!b)return null;try{seBuf[id]=await seCtx().decodeAudioData(await b.arrayBuffer())}catch(e){return null}return seBuf[id]}
/* v552: SEの設定 = 字幕ごと(g.sev 音量/g.see エコー/g.seo 字幕の頭から鳴るまでの秒/g.sel 鳴る長さ)があればそれ、無ければSEのテンプレート(v/e/o/l) */
function seP(g,id){id=id||g&&g.se;const t=SE.find(x=>x.id===id)||{},q=(k,tk,d)=>g&&g[k]!=null?g[k]:t[tk]!=null?t[tk]:d;return{id,v:q('sev','v',1),e:q('see','e',0),o:Math.max(-2,q('seo','o',0))/* v931: クリップの頭より最大2秒前から鳴らせる */,l:Math.max(0,q('sel','l',0)),s:Math.max(0,q('ses','s',0)),p:q('sep','p',0)?1:0,c:Math.max(1,Math.min(99,+q('sec','c',5)||5))/* v1032: ループの回数(初めは5回) */,u:g&&g.b!=null&&g.a!=null?Math.max(0,g.b-(g.a+Math.max(-2,q('seo','o',0)))):0}}/* v990: p=ループ(入口〜出口を字幕の終わりまで繰り返す)。u=鳴らし始めから字幕の終わりまでの秒 */
const seLL=(P,buf)=>Math.max(0.05,(P.l>0?Math.min(P.l,buf.duration):buf.duration)-(P.s||0));/* v1032: ループ=字幕の終わりまで(P.u)。再生ヘッドに入れたSE(終わりが無い)は回数(P.c)だけ */const seU=(P,buf)=>P.p?(P.u>0?P.u:seLL(P,buf)*(P.c||5)):0;
const seLen=(P,buf)=>P.p?seU(P,buf):seLL(P,buf);window.__seT=()=>({seP,seNode,seLen,sePlay});/* v929: s=入口のトリム(SEの何秒目から鳴らすか)。l=出口(SEの何秒目で止めるか) */
/* 鳴らす部品(エコー=0.25秒の遅れを重ねる)。when=鳴らし始める時刻、off=SEの何秒目から、戻り値=音源 */
function seNode(ac,dest,buf,P,when,off,fadeIn){const s=ac.createBufferSource();s.buffer=buf;const gn=ac.createGain();off=Math.max(0,off||0);
  if(fadeIn){gn.gain.setValueAtTime(0,when);gn.gain.linearRampToValueAtTime(P.v,when+0.015)}else gn.gain.value=P.v;s.connect(gn);gn.connect(dest);
  if(P.e>0.001){const d=ac.createDelay(1.5);d.delayTime.value=0.25;const fb=ac.createGain();fb.gain.value=Math.min(0.75,P.e*0.6);const wet=ac.createGain();wet.gain.value=P.e;gn.connect(d);d.connect(fb);fb.connect(d);d.connect(wet);wet.connect(dest);s._fx=[d,fb,wet]}
  /* v990: ループ=入口〜出口を繰り返し、字幕の終わり(P.u秒)で少しずつ消す */if(P.p&&seU(P,buf)>0){const ls=P.s||0,le=P.l>0?Math.min(P.l,buf.duration):buf.duration,LL=Math.max(0.05,le-ls),left=seU(P,buf)-off;s.loop=true;s.loopStart=ls;s.loopEnd=ls+LL;s.start(when,ls+(off%LL));
    if(left<=0){try{s.stop(when)}catch(e){}}else{const e1=when+left;try{gn.gain.setValueAtTime(P.v,Math.max(when,e1-0.03));gn.gain.linearRampToValueAtTime(0,e1);s.stop(e1+0.01)}catch(e){}}s._g=gn;return s}
  const s0=(P.s||0)+off;/* v929: 入口のトリム */s.start(when,s0);if(P.l>0){const left=P.l-s0;if(left<=0){try{s.stop(when)}catch(e){}}else{const e1=when+left;try{gn.gain.setValueAtTime(P.v,Math.max(when,e1-0.02));gn.gain.linearRampToValueAtTime(0,e1);s.stop(e1+0.01)}catch(e){}}}
  s._g=gn;return s}
let seTry=null;async function sePlay(id,P){const buf=await seLoad(id);if(!buf)return;const c=seCtx(),pv=!P;P=P||seP(null,id);
  /* v991: 試し聞き(字幕なし)でループのSEは、入口〜出口を5回鳴らす。前の試し聞きは止める */if(pv){if(P.p&&!(P.u>0))P=Object.assign({},P,{u:seLL(P,buf)*(P.c||5)});try{seTry&&seTry.stop()}catch(_){}}
  const n=seNode(c,c.destination,buf,P,c.currentTime,0);if(pv)seTry=n;return n}
function seVol(s,del,back){sheet((b,close)=>{const h=document.createElement('h2');h.textContent='音量: '+s.n;
  const v0=Math.round((s.v!=null?s.v:1)*100),lb=document.createElement('p');lb.style.cssText='color:var(--fg);font-size:22px;font-weight:700;text-align:center';lb.textContent=v0+'%';
  const r=document.createElement('input');r.type='range';r.min=0;r.max=400;r.step=5;r.value=v0;r.style.cssText='width:100%;height:44px;accent-color:var(--accent)';
  r.oninput=()=>{lb.textContent=r.value+'%'};r.onchange=async()=>{s.v=r.value/100;await kv('se|list',SE);sePlay(s.id)};
  const t=document.createElement('button');t.textContent='▶ 試し聞き';t.onclick=()=>sePlay(s.id);
  /* v378: 再生画面の右下タップで順番に切り替える候補 */const tp=document.createElement('button');const tpd=()=>{tp.textContent=s.tap?'★ タップで切り替える候補から外す':'☆ タップで切り替える候補に入れる'};tpd();tp.onclick=async()=>{if(s.tap)delete s.tap;else s.tap=1;tpd();await kv('se|list',SE);seDraw()};
  const c=document.createElement('button');c.className='no';c.textContent='閉じる';c.onclick=()=>{close();back&&back()};b.append(h,lb,r,t,tp);
  if(del){const d=document.createElement('button');d.textContent='このSEを消す';d.style.background='#c0262d';d.style.color='#fff';d.onclick=()=>{close();del()};b.appendChild(d)}
  b.appendChild(c)})}
function seName(id){const s=SE.find(x=>x.id===id);return s?s.n:null}
/* v375: 音(SE・ナレーション)の失敗で動画の再生が止まらないよう try で囲む */
function seStart(v0){seT=v0-0.05;try{seCtx();narStop();if(isN()&&!nrMute&&cur)cur.list.forEach(g=>{if(g.akey){NA().ensure(g.akey);const s0=nVs(g);if(s0<v0&&v0<s0+(g.adur||0))narGo(g,v0-s0)}});if(cur)seClips(cur.list,semRows()).forEach(g=>seLoad(g.se))}catch(e){console.warn('seStart',e)}}
/* 前回の位置から今の位置までに頭が来た行のSEを鳴らす(シークで飛んだ時は鳴らさない) */
function seHit(t){if(!cur||t<seT||t-seT>0.6){seT=t;return}try{if(!nrMute)seClips(cur.list,semRows()).forEach(g=>{const P=seP(g),at=g.a+P.o;if(at>seT&&at<=t)sePlay(g.se,P)});cur.list.forEach(g=>{if(isN()&&!nrMute&&g.akey&&nVs(g)>seT&&nVs(g)<=t)narGo(g,0)})}catch(e){console.warn('seHit',e)}seT=t}
/* v217: ジャンル(フォルダ)ごとに分ける */
const seG=s=>s.g||'その他';
function seGenres(){return [...new Set(SE.map(seG))]}
function seDraw(){const L=$('seL');L.innerHTML='';seGenres().forEach(gn=>{const h=document.createElement('h2');h.textContent=gn;h.style.marginTop='6px';L.appendChild(h);SE.filter(s=>seG(s)===gn).forEach(s=>{const b=document.createElement('button');b.textContent=(s.tap?'★ ':'▶ ')+s.n;
  press(b,{tap:()=>sePlay(s.id),long:()=>seVol(s,()=>ask('このSEを消しますか?\n「'+s.n+'」','削除',async()=>{SE=SE.filter(x=>x!==s);delete seBuf[s.id];await kv('se|list',SE);await kv('se|'+s.id,null);seDraw();try{drawResults()}catch(_){}}))});L.appendChild(b)})})}
(async()=>{SE=(await kv('se|list'))||[];seDraw();try{if(cur)drawResults()}catch(_){}})();
function seAskG(n){return new Promise(res=>sheet((b,close)=>{const h=document.createElement('h2');h.textContent=n+'個のSEのジャンル名';
  const p=document.createElement('p');p.textContent='フォルダの名前などを入れてください。前に作ったジャンルはボタンで選べます。';
  const w=document.createElement('div');w.className='bsl';seGenres().forEach(gn=>{const bt=document.createElement('button');bt.textContent=gn;bt.onclick=()=>{close();res(gn)};w.appendChild(bt)});
  const ta=document.createElement('textarea');ta.rows=1;ta.placeholder='新しいジャンル名';ta.style.minHeight='48px';
  const ok=document.createElement('button');ok.textContent='この名前で登録';ok.onclick=()=>{const v=ta.value.trim();if(!v){ta.focus();return}close();res(v)};
  const no=document.createElement('button');no.className='no';no.textContent='やめる';no.onclick=()=>{close();res(null)};
  b.style.maxHeight='80vh';b.style.overflow='auto';b.append(h,p,w,ta,ok,no)}))}
/* v217: フォルダごと。ファイルの入っているフォルダの名前をジャンルにする */
/* v488: アプリではフォルダを選ぶ画面を出してもらう(フォルダの名前は BakuApp.dirPaths で受け取る) */
$('seDir').addEventListener('click',()=>{try{window.BakuApp&&BakuApp.pickMode&&BakuApp.pickMode('dir')}catch(_){}});
$('seDir').onchange=async e=>{let AP=[];try{AP=window.BakuApp&&BakuApp.dirPaths?JSON.parse(BakuApp.dirPaths()):[]}catch(_){}
  const all=[...e.target.files],rp=(f,i)=>f.webkitRelativePath||(AP[i]&&AP[i].split('/').pop()===f.name?AP[i]:(AP.find(x=>x.split('/').pop()===f.name)||''));
  const fs=all.map((f,i)=>({f,p:rp(f,i)})).filter(({f})=>/^audio\//.test(f.type)||/\.(mp3|wav|m4a|aac|ogg|oga|flac|opus|weba)$/i.test(f.name));e.target.value='';if(!fs.length)return;
  const by={},none=[];fs.forEach(({f,p:pp})=>{const p=(pp||'').split('/');if(p.length<2){none.push(f);return}const gn=p[p.length-2];(by[gn]=by[gn]||[]).push(f)});
  if(none.length){const gn=await seAskG(none.length);if(gn)(by[gn]=by[gn]||[]).push(...none)}
  let n=0;for(const gn of Object.keys(by))for(const f of by[gn]){if(SE.some(x=>x.g===gn&&x.n===f.name.replace(/\.[^.]+$/,'')))continue;const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);await kv('se|'+id,f);SE.push({id,n:f.name.replace(/\.[^.]+$/,''),g:gn});n++}
  await kv('se|list',SE);seDraw()};
$('seIn').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;
  const gn=await seAskG(fs.length);if(!gn)return;
  for(const f of fs){const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);await kv('se|'+id,f);SE.push({id,n:f.name.replace(/\.[^.]+$/,''),g:gn})}
  await kv('se|list',SE);seDraw()};
function sePick(g){sheet((b,close)=>{const h=document.createElement('h2');h.textContent='SEを選ぶ(タップ=試し聞き・ダブルタップ=決定・長押し=音量)';b.appendChild(h);
  if(!SE.length){const p=document.createElement('p');p.textContent='まだSEがありません。下の「SEを登録」でファイルを選んでください。';b.appendChild(p)}
  b.style.maxHeight='70vh';b.style.overflow='auto';
  const gs=seGenres(),c0=SE.find(x=>x.id===g.se);let gn=c0?seG(c0):gs[0];
  const tb=document.createElement('div');tb.className='bsl setab';tb.style.gridTemplateColumns='repeat('+Math.max(3,Math.ceil(gs.length/2))+',1fr)';
  const w=document.createElement('div');w.className='bsl';
  const list=()=>{{const l=$('seL2');if(l)l.textContent='音（'+(gn||'')+'）'}[...tb.children].forEach(x=>x.classList.toggle('on',x.dataset.g===gn));w.innerHTML='';SE.filter(s=>seG(s)===gn).forEach(s=>{const bt=document.createElement('button');bt.className='sesong';bt.textContent='♪ '+s.n;bt.classList.toggle('on',g.se===s.id);/* v218: 1回タップ=試し聞き、ダブルタップ=決定 */let lt=0;press(bt,{tap:()=>{const now=Date.now();if(now-lt<400){g.se=s.id;save();close();drawResults();return}lt=now;sePlay(s.id);[...w.children].forEach(x=>x.style.outline=x===bt?'3px solid var(--accent)':'')},long:()=>seVol(s,null,()=>sePick(g))});w.appendChild(bt)})};
  gs.forEach(x=>{const bt=document.createElement('button');bt.dataset.g=x;bt.textContent='📁'+x;bt.onclick=()=>{gn=x;list()};tb.appendChild(bt)});
  if(gs.length>1){const l1=document.createElement('div');l1.className='selbl';l1.textContent='ジャンル';b.appendChild(l1);b.appendChild(tb)}
  {const l2=document.createElement('div');l2.className='selbl';l2.textContent='音（'+(gn||'')+'）';l2.id='t_seL2';b.appendChild(l2)}list();b.appendChild(w);
  if(g.se){const no=document.createElement('button');no.className='no';no.textContent='SEを外す';no.onclick=()=>{delete g.se;save();close();drawResults()};b.appendChild(no)}
  const c=document.createElement('button');c.className='no';c.textContent='閉じる';c.onclick=close;b.appendChild(c)})}
{const o=$('ov'),P=new Map();let st=null;/* v199: 太字以外も。画面のどこでも操作できる */
 const pl0=$('pl');pl0.style.touchAction='none';let o0=o;/* v910: 字幕タイムライン2がアクティブで2つ目の字幕が出ている時は、画面の操作(動かす・大きさ・ボタン)をそちらに効かせる */const oPick=()=>{const o2=document.getElementById('t_ov2');return window.txAR===1&&o2&&o2._g&&o2._g.ln===1?o2:o};
 pl0.addEventListener('pointerdown',e=>{if(!P.size)o0=oPick();if(!o0._g&&cur&&!document.querySelector('#t_pop')&&!e.target.closest('button')){/* v827: 字幕が出ていない時の長押し=字幕テンプレートを開く */const x0=e.clientX,y0=e.clientY,tm=setTimeout(()=>{rm();try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popSub(dmG())},550),rm=()=>{clearTimeout(tm);pl0.removeEventListener('pointermove',mv);pl0.removeEventListener('pointerup',upT);pl0.removeEventListener('pointercancel',rm)},mv=ev=>{if(Math.hypot(ev.clientX-x0,ev.clientY-y0)>8)rm()},/* v1066: 字幕が出ていない所(字幕と字幕のつなぎ目・すき間)でも、画面のSEボタンのタップで再生ヘッドにSEを入れる(SEは字幕ではなく動画に付く) */upT=ev=>{rm();try{const r=pl0.getBoundingClientRect(),z=tzVis()&&tapZone((ev.clientX-r.left)/(r.width||1),(ev.clientY-r.top)/(r.height||1)),sn=z&&z!=='tl'&&tzSn(z);if(sn){stopPlay();tapSe(null,sn)}}catch(_){}};pl0.addEventListener('pointermove',mv);pl0.addEventListener('pointerup',upT);pl0.addEventListener('pointercancel',rm);return}const g=o0._g;if(!g)return;if(window.txAR===1&&g.ln!==1&&!P.size&&!document.querySelector('#t_pop')){e.stopPropagation();e.preventDefault();showFn('字幕タイムライン2を選んでいます（1の字幕はここでは変わりません）');return}e.stopPropagation();e.preventDefault();try{pl0.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(P.size===1&&CE&&CE.g===g&&CE.tg().length){stopPlay();const rr=$('pl').getBoundingClientRect();st={g,ce:1,vis:tzVis(),zx:(e.clientX-rr.left)/(rr.width||1),zy:(e.clientY-rr.top)/(rr.height||1),x0:e.clientX,y0:e.clientY,mv:false,H:$('pl').getBoundingClientRect().height||200,b:CE.tg().map(i=>[i,CE.cs[i].s,CE.cs[i].x,CE.cs[i].y])};return}
   if(P.size===2&&st&&st.ce){const [a,b]=[...P.values()];st.d0=Math.hypot(a.x-b.x,a.y-b.y)||1;st.b=CE.tg().map(i=>[i,CE.cs[i].s,CE.cs[i].x,CE.cs[i].y]);st.mv=true;st.z=1;/* v947: 選んだ文字のまとまりを、その真ん中を軸に丸ごと拡大・縮小する(文字の間も一緒に広がるので重ならない・選んでいない文字は動かない) */st.cls=CE.cls();st.N=null;if(!st.cls){const N=CE.natP();if(N){const Q=st.b.map(([i,,x1,y1])=>({i,x:N[i].x+(x1||0)*N[i].H,y:N[i].y+(y1||0)*N[i].H}));st.N=N;st.Q=Q;st.cx=Q.reduce((a,q)=>a+q.x,0)/Q.length;st.cy=Q.reduce((a,q)=>a+q.y,0)/Q.length}}return}
   if(P.size===1){const vis=tzVis();stopPlay();let lm=grpLn(g);/* v911: グループの行を選んでいる時は、触った所に一番近い行を動かす・大きさを変える。v919: 行を替えるのは動かし始めた時だけ(ボタンのタップで選んでいる行が変わらない) */const lmN=null;/* v928: 触った所に近い行へは替えない(アクティブな行だけ動かす) */if(!lm)stSync(g);const r=$('pl').getBoundingClientRect();st={g,x0:e.clientX,y0:e.clientY,ox:g.ox||0,oy:g.oy||0,sc:g.osc||1,W:r.width,H:r.height,mv:false,zx:(e.clientX-r.left)/(r.width||1),zy:(e.clientY-r.top)/(r.height||1),vis,lmN};/* v728: グループはアクティブな行だけ動かす・大きさを変える */if(lm){st.lm=lm;st.ox=lm.lx||0;st.oy=lm.ly||0;st.sc=lm.ls||1}
     const hdEl=o0.classList.contains('ex')&&o0.querySelector('.hd'),hr=hdEl&&hdEl.getBoundingClientRect(),onHd=!!hr&&e.clientX>=hr.left&&e.clientX<=hr.right&&e.clientY>=hr.top-6&&e.clientY<=hr.bottom+6;
     st.tm=setTimeout(()=>{if(st&&!st.mv&&onHd){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}
         sheet((b,close)=>{const ta=document.createElement('textarea');ta.value=g.ttl||'';ta.placeholder='枠の大見出し';const w=document.createElement('div');w.className='two';
           const n=document.createElement('button');n.className='no';n.textContent='やめる';n.onclick=close;const y=document.createElement('button');y.textContent='保存';
           y.onclick=()=>{const v=ta.value.trim();close();if(v)g.ttl=v;else delete g.ttl;save();showOv(pos)};w.append(n,y);b.append(ta,w);setTimeout(()=>ta.focus(),50)});return}
       if(st&&!st.mv&&!CE&&st.vis&&/^f/.test(tapZone(st.zx,st.zy))){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popSubF(g,+tapZone(st.zx,st.zy)[1]);return}/* v952: そのボタンのテンプレートだけの一覧(SEと同じ) *//* v750: フォルダの長押し=字幕テンプレートのポップアップ */
       /* v753: 横↔縦の長押しは何もしない(位置は字幕テンプレートの「位置」で決める) */
       if(st&&!st.mv&&!CE&&st.vis&&tapZone(st.zx,st.zy)==='c'){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popSub(g);return}/* v565: 長タップ=字幕テンプレートのポップアップ */
       {const mk=tzMk(tapZone(st.zx,st.zy));if(st&&!st.mv&&!CE&&st.vis&&mk&&mk.n>1){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}if(mk.t==='sy')popSty(g,mk.n);else popEf(mk.t==='iv'?'ef':'mo',mk.n,g);return}}/* v965: 2つ目から */
       if(st&&!st.mv&&!CE&&st.vis&&tapZone(st.zx,st.zy)==='iv'){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popEf('ef',1,g);return}
       if(st&&!st.mv&&!CE&&st.vis&&tapZone(st.zx,st.zy)==='al'){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popEf('mo',1,g);return}/* v913: フィルター(動き)の長押し=一覧の窓 *//* v905: エフェクトの長押し=一覧の窓 */
       if(st&&!st.mv&&!CE&&st.vis&&tapZone(st.zx,st.zy)==='tx'){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popTx(g);return}/* v965: テクスチャの長押し=一覧 */
       if(st&&!st.mv&&!CE&&st.vis&&tapZone(st.zx,st.zy)==='mv'){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popMv(g);return}/* v980: ムーブの長押し=一覧 */
       if(st&&!st.mv&&!CE&&st.vis&&tapZone(st.zx,st.zy)==='sy'){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popCol(g);return}/* v562: 長タップ=スタイルのポップアップ */
       {const zz=tapZone(st.zx,st.zy);if(st&&!st.mv&&!CE&&st.vis&&tzSn(zz)){st.done=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}popSeT(g,tzSn(zz));return}}/* v916: SE2・SE3 も *//* v557: 長タップ=SEのポップアップ(v552の長押しで消すは廃止。SEなしはタップで回した最後) */
       if(st&&!st.mv)st.done=true/* v554: ほかの場所の長押しは何もしない(位置を元に戻すは位置のポップアップへ) */},550)}
   else if(P.size===2&&st){clearTimeout(st.tm);const [a,b]=[...P.values()];st.d0=Math.hypot(a.x-b.x,a.y-b.y)||1;st.sc=st.lm?st.lm.ls||1:g.osc||1;st.mv=true;st.a0=Math.atan2(b.y-a.y,b.x-a.x);st.r0=+g.ort||0;st.rOn=false}});
 pl0.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!st||st.done)return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(st.ce){if(!CE)return;if(P.size>=2&&st.z){const [a,b]=[...P.values()],k=Math.hypot(a.x-b.x,a.y-b.y)/st.d0;const k1=Math.max(...st.b.map(([,s1])=>.3/s1)),k2=Math.min(...st.b.map(([,s1])=>8/s1)),kk=Math.max(k1,Math.min(k2,k));st.b.forEach(([i,s1])=>{CE.cs[i].s=s1*kk;if(st.cls)CE.cs[i].w=s1*kk});if(st.N)st.Q.forEach(q=>{const n=st.N[q.i];CE.cs[q.i].x=Math.max(-1,Math.min(1,(st.cx+(q.x-st.cx)*kk-n.x)/n.H));CE.cs[q.i].y=Math.max(-1,Math.min(1,(st.cy+(q.y-st.cy)*kk-n.y)/n.H))})}
     else if(P.size===1&&!st.z){const dx=e.clientX-st.x0,dy=e.clientY-st.y0;if(!st.mv&&Math.hypot(dx,dy)<8)return;st.mv=true;st.b.forEach(([i,,x1,y1])=>{CE.cs[i].x=Math.max(-1,Math.min(1,x1+dx/st.H));CE.cs[i].y=Math.max(-1,Math.min(1,y1+dy/st.H))})}else return;
     CE.paint();return}
   if(st.lm&&st.lmN&&st.lmN!==st.lm&&cur.list.includes(st.lmN)&&(P.size>=2||Math.hypot(e.clientX-st.x0,e.clientY-st.y0)>=6)){const q=st.lmN;st.lmN=null;st.lm=q;st.ox=q.lx||0;st.oy=q.ly||0;if(P.size>=2)st.sc=q.ls||1;pick(q)}
   if(st.lm){const m=st.lm;if(P.size>=2){const [a,b]=[...P.values()];m.ls=Math.max(.3,Math.min(20,st.sc*Math.hypot(a.x-b.x,a.y-b.y)/st.d0));ortPinch(st,a,b)}else{let dx=e.clientX-st.x0,dy=e.clientY-st.y0;if(!st.mv&&Math.hypot(dx,dy)<6)return;if(!st.mv)st.c0=grCenter(o0,m);st.mv=true;clearTimeout(st.tm);grOn();/* v889: グループの字幕もグリッドに吸い付く */[dx,dy]=grSnap(st,dx,dy);m.lx=st.ox+dx/st.H;m.ly=st.oy+dy/st.H}showOv(pos);return}
   if(P.size>=2){const [a,b]=[...P.values()];st.g.osc=Math.max(.05,Math.min(20,st.sc*Math.hypot(a.x-b.x,a.y-b.y)/st.d0));stDrag(st.g);ortPinch(st,a,b)}
   else{let dx=e.clientX-st.x0,dy=e.clientY-st.y0;if(!st.mv&&Math.hypot(dx,dy)<6)return;if(!st.mv){st.c0=grCenter(o0)}st.mv=true;clearTimeout(st.tm);grOn();[dx,dy]=grSnap(st,dx,dy);st.g.ox=st.ox+dx/st.W;st.g.oy=st.oy+dy/st.H;stDrag(st.g)}
   if(st&&st.mv&&!st.ce)grOn();showOv(pos)});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);e.stopPropagation();if(!P.size)grOff();
   /* v877: 文字を選んでいる間は、画面の「色反転」ボタンのタップが、選んだ文字だけに効く(位置・大きさはそのまま)。ほかのボタンは字幕全体の物なので使えない */
   if(st&&st.ce){if(!P.size){if(!st.mv&&st.vis&&CE&&CE.g===st.g&&CE.tg().length){const z=tapZone(st.zx,st.zy);if(z!=='tl')ceAct(z,st.g)}st=null}return}
   if(P.size===1&&st){const q=[...P.values()][0];st.x0=q.x;st.y0=q.y;st.ox=st.lm?st.lm.lx||0:st.g.ox||0;st.oy=st.lm?st.lm.ly||0:st.g.oy||0}
   if(!P.size&&st){clearTimeout(st.tm);if(st.mv){if(!st.lm&&stEditing(st.g))stSave(stAll());save();/* v927 */try{pdOn(st.g)}catch(_){}/* v914 */if(!st.lm&&window.__efReg&&window.__efPv)window.__efReg({ox:st.g.ox||0,oy:st.g.oy||0,sc:st.g.osc||1})}
     else if(!st.done&&!CE&&st.vis&&tapZone(st.zx,st.zy)!=='tl'){const z=tapZone(st.zx,st.zy),g=st.g;tzAct(z,g)}/* v750: 白黒反転・枠付きの切替は廃止 */
     /* v747: 左上タップのフォント切替は廃止 */
     st=null}};
 pl0.addEventListener('pointerup',up);pl0.addEventListener('pointercancel',up)}
/* v378: 再生画面のタップは5か所。真ん中(だ円)=き→奥→太→「太」、左上=フォント(今まで通り)、左下=白黒反転、右上=動き、右下=SE */
/* v799: 字幕を画面で動かす・大きさを変える間だけ、画面のボタンを消してグリッドを出す(指を離したら元に戻す)。字幕の中心が縦・横の線に近いと吸い付く */
/* v802: グリッドは自分で作る(縦・横の線を足す・動かす)。stGrid={on,op,v:[縦の線の位置0〜1],h:[横の線]} */
function grGet(){let o={};try{o=JSON.parse(localStorage.getItem('stGrid')||'{}')||{}}catch(_){}const L=a=>Array.isArray(a)?a.map(Number).filter(v=>v>0&&v<1):null;return{on:o.on===0?0:1,op:o.op>0?Math.min(100,+o.op):60,v:L(o.v)||[1/3,2/3],h:L(o.h)||[1/3,2/3]}}
function grPut(o){try{localStorage.setItem('stGrid',JSON.stringify({on:o.on,op:o.op,v:o.v.map(x=>+x.toFixed(4)),h:o.h.map(x=>+x.toFixed(4))}))}catch(_){}}
const grLn=(a,b,c,d)=>['rgba(0,0,0,.55)" stroke-width="3','#fff" stroke-width="1.2'].map(z=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" vector-effect="non-scaling-stroke" stroke="'+z+'"/>').join('');
function grOn(force){const pl=$('pl');if(!pl||(pl.classList.contains('stDrg')&&!force))return;pl.classList.add('stDrg');if(document.getElementById('t_grE'))return;let e=document.getElementById('t_grid');
  if(!e){e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.id='t_grid';e.setAttribute('viewBox','0 0 100 100');e.setAttribute('preserveAspectRatio','none');e.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:7';pl.appendChild(e)}
  const S=grGet();let h='';S.v.forEach(x=>h+=grLn(x*100,0,x*100,100));S.h.forEach(y=>h+=grLn(0,y*100,100,y*100));e.innerHTML=h;e.style.opacity=S.op/100;e.style.display=S.on?'':'none'}
function grOff(){const pl=$('pl');if(pl)pl.classList.remove('stDrg');const e=document.getElementById('t_grid');if(e)e.remove()}
/* v911: 画面に出ているグループの行のうち、触った点に一番近い行(字幕クリップ) */
function grNear(o0,x,y){let best=null,bd=1e9;if(!o0)return null;for(const c of o0.children){if(!c._r||c.style.visibility==='hidden')continue;const r=(c.querySelector('.grLs')||c).getBoundingClientRect(),dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=Math.hypot(dx,dy);if(d<bd){bd=d;best=c._r}}return best}
/* 動かし始めた時の字幕の置く点(再生画面の左上からのpx)。太はDOMの中心、それ以外は字幕を描いた時の置く点 */
function grCenter(o0){const pl=$('pl');if(!pl)return null;const R=pl.getBoundingClientRect();/* v889: グループの1行だけ動かす時は、その行の真ん中 */if(arguments[1]&&o0){const sp=[...o0.children].find(c=>c._r===arguments[1]);if(sp){const r=sp.getBoundingClientRect();return{x:r.left+r.width/2-R.left,y:r.top+r.height/2-R.top}}}if(o0&&o0.classList.contains('big')&&o0.textContent){const r=o0.getBoundingClientRect();return{x:r.left+r.width/2-R.left,y:r.top+r.height/2-R.top}}
  const b=o0&&o0._sb;return b&&b.cx!=null?{x:b.cx,y:b.cy}:null}
/* 吸い付き: 置く点が線から12px以内なら線に合わせる。吸い付いた時に短く振動。グリッドを出していない時は吸い付かない */
function grSnap(st,dx,dy){if(!st||!st.c0)return[dx,dy];const S=grGet();if(!S.on)return[dx,dy];const T=12;let sx=null,sy=null;
  for(const v of S.v){const L=v*st.W;if(Math.abs(st.c0.x+dx-L)<T){dx=L-st.c0.x;sx=v;break}}for(const v of S.h){const L=v*st.H;if(Math.abs(st.c0.y+dy-L)<T){dy=L-st.c0.y;sy=v;break}}
  const key=sx+'|'+sy;if(key!==st.snK){if((sx!=null&&!String(st.snK||'').startsWith(sx+'|'))||(sy!=null&&!String(st.snK||'').endsWith('|'+sy))){try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}}st.snK=key}return[dx,dy]}
/* v802: グリッドの設定中だけ、画面の線をスワイプで動かせる(画面の外へ出すと消える)。画面の長押し=触れる線だけ明るく、他は50% */
function grEdOn(){grEdOff();const pl=$('pl');if(!pl)return;const E=document.createElement('div');E.id='t_grE';E.style.cssText='position:absolute;inset:0;z-index:8;pointer-events:none';pl.appendChild(E);
  const draw=()=>{const S=grGet();E.innerHTML='';E.style.opacity=Math.max(.35,S.op/100);
    const mk=(k,i,f)=>{const d=document.createElement('div');d.className='gl';d.dataset.k=k;d.dataset.i=i;const V=k==='v';
      d.style.cssText='position:absolute;pointer-events:auto;touch-action:none;'+(V?'top:0;bottom:0;width:28px;left:calc('+f*100+'% - 14px)':'left:0;right:0;height:28px;top:calc('+f*100+'% - 14px)');
      const ln=document.createElement('i');ln.style.cssText='position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.6);'+(V?'top:0;bottom:0;left:13px;width:2px':'left:0;right:0;top:13px;height:2px');d.appendChild(ln);
      let dr=null;d.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();try{d.setPointerCapture(e.pointerId)}catch(_){}dr={R:pl.getBoundingClientRect(),x:e.clientX,y:e.clientY};d.classList.add('on');/* v808: 線の長押し=削除 */dr.tm=setTimeout(()=>{if(!dr||dr.mv)return;dr=null;d.classList.remove('on');try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}const S=grGet();S[k].splice(i,1);grPut(S);showFn(V?'縦の線を消しました':'横の線を消しました');draw()},500)});
      d.addEventListener('pointermove',e=>{if(!dr)return;e.stopPropagation();if(!dr.mv){if(Math.hypot(e.clientX-dr.x,e.clientY-dr.y)<8)return;dr.mv=true;clearTimeout(dr.tm)}const q=V?(e.clientX-dr.R.left)/dr.R.width:(e.clientY-dr.R.top)/dr.R.height;dr.q=q;d.style[V?'left':'top']='calc('+q*100+'% - 14px)';ln.style.background=q<0||q>1?'#ff5a5a':'#fff'});
      const end=e=>{if(!dr)return;e.stopPropagation();clearTimeout(dr.tm);const q=dr.q;dr=null;d.classList.remove('on');if(q==null)return;const S=grGet(),L=S[k];if(q<0||q>1){L.splice(i,1);showFn(V?'縦の線を消しました':'横の線を消しました')}else L[i]=q;grPut(S);draw()};
      d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end);E.appendChild(d)};
    S.v.forEach((f,i)=>mk('v',i,f));S.h.forEach((f,i)=>mk('h',i,f))};E._draw=draw;draw();
  let tm=0;const dn=e=>{if(e.target.closest&&e.target.closest('#t_grE .gl'))return;clearTimeout(tm);tm=setTimeout(()=>{pl.classList.add('grHi');try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}},450)},up=()=>{clearTimeout(tm)};pl.classList.add('grHi');
  pl.addEventListener('pointerdown',dn,true);['pointerup','pointercancel'].forEach(t=>pl.addEventListener(t,up,true));E._off=()=>{pl.removeEventListener('pointerdown',dn,true);['pointerup','pointercancel'].forEach(t=>pl.removeEventListener(t,up,true));pl.classList.remove('grHi')}}
function grEdOff(){const E=document.getElementById('t_grE');if(E){E._off&&E._off();E.remove()}}
/* v950: ボタンの設定中だけ、画面のボタンを動かせる。タップ=ほわっと光って選ぶ(設定の窓に大きさ・機能・削除が出る)・もう一度タップ=やめる。長押しして動かす=iPhoneのように入れ替わる(大きさが違う時は押し出す。入らなければ元に戻る) */
const tzSn=k=>k==='se'?1:/^s\d$/.test(k)?+k.slice(1):0;window.tzSn=tzSn;
const tzNm=k=>{if(k[0]==='f'){const g=$('ov')&&$('ov')._g,f=tzFd(g?gKd(g):'n',+k[1]);return f==null?TZK[k]:f}const n=tzSn(k);return n?seNmOf(n):TZK[k]};
/* k を (c,r) に大きさ w×h で置く。重なったボタンは、まず元の場所(入れ替え)、だめなら空いたマスへ。入らなければ null */
function tzPlan(L0,k,c,r,w,h){const L=L0.map(b=>({...b})),me=L.find(b=>b.k===k);if(!me)return null;w=w||me.w;h=h||me.h;if(c<0||r<0||c+w>tzC()||r+h>tzR())return null;const oc=me.c,or=me.r;
  const D=L.filter(b=>b!==me&&c<b.c+b.w&&b.c<c+w&&r<b.r+b.h&&b.r<r+h);Object.assign(me,{c,r,w,h});const rest=L.filter(b=>!D.includes(b));D.sort((a,b)=>b.w*b.h-a.w*a.h);
  for(const d of D){const tc=d.c-c+oc,tr=d.r-r+or;let at=null;if(tzFits(rest,tc,tr,d.w,d.h))at=[tc,tr];for(let rr=0;rr<tzR()&&!at;rr++)for(let cc=0;cc<tzC()&&!at;cc++)if(tzFits(rest,cc,rr,d.w,d.h))at=[cc,rr];if(!at)return null;d.c=at[0];d.r=at[1];rest.push(d)}
  L._sw=D.length;return L}
function tzEdOff(){{const z=document.getElementById('t_tzDz');if(z)z.remove()}const E=document.getElementById('t_tzE');if(E)E.remove();const pl=$('pl');if(pl)pl.classList.remove('tzHi');window.tzSel=null}
function tzEdOn(){tzEdOff();const pl=$('pl');if(!pl)return;const E=document.createElement('div');E.id='t_tzE';E.style.cssText='position:absolute;inset:0;z-index:9;touch-action:none';pl.appendChild(E);pl.classList.add('tzHi');E.addEventListener('pointerdown',e=>e.stopPropagation());E.addEventListener('click',e=>e.stopPropagation());
  const cells=()=>{E.querySelectorAll('.tc').forEach(x=>x.remove());for(let r=0;r<tzR();r++)for(let c=0;c<tzC();c++){const d=document.createElement('div');d.className='tc';d.dataset.c=c;d.dataset.r=r;d.style.cssText+=';left:'+c*tzCW()+'%;top:'+r*tzRH()+'%;width:'+tzCW()+'%;height:'+tzRH()+'%';E.insertBefore(d,E.firstChild)}};
  const mark=(c,r,w,h,ok)=>E.querySelectorAll('.tc').forEach(t=>{const i=+t.dataset.c>=c&&+t.dataset.c<c+w&&+t.dataset.r>=r&&+t.dataset.r<r+h;t.classList.toggle('ok',i&&ok);t.classList.toggle('ng',i&&!ok)});
  const pos=(d,b)=>{d.style.left=b.c*tzCW()+'%';d.style.top=b.r*tzRH()+'%';d.style.width=b.w*tzCW()+'%';d.style.height=b.h*tzRH()+'%'};
  const at=(e,S,me)=>{const x=(e.clientX-S.R.left)/S.R.width,y=(e.clientY-S.R.top)/S.R.height;/* 指の位置にボタンの左上のマスを合わせる(大きいボタンは指が真ん中あたりに来るよう寄せる) */return[Math.floor(x*tzC()-(me.w-1)/2+.0001),Math.floor(y*tzR()-(me.h-1)/2+.0001)]};
  const draw=()=>{E.innerHTML='';const L=tzLayGet();if(window.tzSel&&!L.some(b=>b.k===window.tzSel))window.tzSel=null;L.forEach(it=>{const d=document.createElement('div');d.className='te'+(window.tzSel===it.k?' sel':'');d.dataset.k=it.k;d.textContent=tzNm(it.k);pos(d,it);
    let st=null;d.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();try{d.setPointerCapture(e.pointerId)}catch(_){}st={x:e.clientX,y:e.clientY,held:false,mv:false,R:pl.getBoundingClientRect(),l:d.offsetLeft,t:d.offsetTop,L:tzLayGet(),q:''};
      st.tm=setTimeout(()=>{if(st){st.held=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}d.classList.add('drag')}},450)});
    d.addEventListener('pointermove',e=>{if(!st)return;e.stopPropagation();const dx=e.clientX-st.x,dy=e.clientY-st.y;if(!st.held){if(Math.hypot(dx,dy)>10){clearTimeout(st.tm);st=null}return}
      if(!st.mv&&Math.hypot(dx,dy)>8){st.mv=true;E.classList.add('mv');cells();/* v824: 画面の下へ離すと下の段のボタン(アイコン)になる */if(!document.getElementById('t_tzDz')){const z=document.createElement('div');z.id='t_tzDz';z.textContent='⬇ ここへ離すと下の段のボタン（アイコン）になります';z.style.cssText='position:fixed;left:0;right:0;top:'+Math.round(st.R.bottom)+'px;height:44px;z-index:895;background:rgba(255,210,63,.3);color:var(--fg);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;pointer-events:none';document.body.appendChild(z)}}
      if(!st.mv)return;d.style.left=(st.l+dx)+'px';d.style.top=(st.t+dy)+'px';
      /* 動かしている間、ほかのボタンが入れ替わる先へ動いて見える */const me=st.L.find(b=>b.k===it.k),[c,r]=at(e,st,me),q=e.clientY>st.R.bottom?'bot':c+','+r;if(q===st.q)return;st.q=q;
      const P=q==='bot'?null:tzPlan(st.L,it.k,c,r);st.P=P;if(q==='bot')mark(-9,-9,0,0,0);else mark(c,r,me.w,me.h,!!P);E.querySelectorAll('.te').forEach(x=>{if(x===d)return;const b=(P||st.L).find(z=>z.k===x.dataset.k);if(b)pos(x,b)})});
    const end=e=>{if(!st)return;e.stopPropagation();clearTimeout(st.tm);const S=st;st=null;d.classList.remove('drag');E.classList.remove('mv');{const z=document.getElementById('t_tzDz');if(z)z.remove()}
      if(!S.mv){window.tzSel=window.tzSel===it.k?null:it.k;draw();window.tzCuDraw&&window.tzCuDraw();return}
      if(e.clientY>S.R.bottom){const B=tzBotGet();if(!B.includes(it.k))B.push(it.k);tzLayPut(tzLayGet().filter(z=>z.k!==it.k));tzBotPut(B);showFn('「'+tzNm(it.k)+'」を下の段に入れました（アイコン）');draw();window.tzCuDraw&&window.tzCuDraw();return}
      const me=S.L.find(b=>b.k===it.k),[c,r]=at(e,S,me),P=tzPlan(S.L,it.k,c,r);
      if(P){tzLayPut(P);showFn('「'+tzNm(it.k)+'」を'+(P._sw?'入れ替えました':'動かしました'))}else showFn('そこには入りません（ほかのボタンを動かす場所がありません）');draw()};
    d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end);E.appendChild(d)});
    /* v951: ボタンが無いマスには薄い仮のボタン「＋」。押すとそこにボタン(次の番号のSE)が入って選ばれる。機能・大きさは設定の窓で変える */
    for(let r=0;r<tzR();r++)for(let c=0;c<tzC();c++)if(tzFits(L,c,r,1,1)){const d=document.createElement('div');d.className='te tzPh';d.dataset.c=c;d.dataset.r=r;d.textContent='＋';pos(d,{c,r,w:1,h:1});
      /* v955: スマホでは押した時の取り消しで click が来ないことがあるので、指を離した時に追加する */let dn=null;d.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();dn={x:e.clientX,y:e.clientY}});d.addEventListener('pointerup',e=>{e.stopPropagation();const q=dn;dn=null;if(q&&Math.hypot(e.clientX-q.x,e.clientY-q.y)<15)window.tzAddAt&&window.tzAddAt(c,r)});d.addEventListener('pointercancel',()=>{dn=null});d.addEventListener('click',e=>e.stopPropagation());E.appendChild(d)}};
  E._draw=draw;draw()}
/* v950: 設定の窓(不透明度の上)の「選んだボタン」: 大きさ・機能・削除。何も選んでいない時は追加だけ */
function tzCu(){const cu=document.createElement('div');cu.id='t_tzCu';cu.style.cssText='display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--btnl);border-radius:10px';
  const rd=()=>{const E=document.getElementById('t_tzE');if(E&&E._draw)E._draw();dr()};
  const used=()=>tzLayGet().map(b=>b.k).concat(tzBotGet());
  const chip=(id,t,on,f)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=t;b.className=on?'on':'';b.style.cssText='flex:1;min-height:40px;font-size:14px;padding:2px 4px;border-radius:10px;'+(on?'border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 22%,var(--btn));font-weight:700':'');b.onclick=f;return b};
  const row=(lab,id,items)=>{const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:6px';const l=document.createElement('span');l.textContent=lab;l.style.cssText='min-width:56px;font-size:13px';const w=document.createElement('div');w.id=id;w.style.cssText='display:flex;gap:6px;flex:1';items.forEach(x=>w.appendChild(x));r.append(l,w);return r};
  const free=L=>{for(let r=0;r<tzR();r++)for(let c=0;c<tzC();c++)if(tzFits(L,c,r,1,1))return{c,r};return null};
  const nextSe=()=>{const U=used();for(let n=1;n<=8;n++)/* v964: SEは8つまで(前に作った SE9 は残る) */{const k=n===1?'se':'s'+n;if(!U.includes(k))return k}return null};
  window.tzAddAt=(c,r)=>{const L=tzLayGet(),q=nextSe();if(!q){showFn('SEのボタンは8つまでです');return}if(!tzFits(L,c,r,1,1))return;L.push({k:q,c,r,w:1,h:1});tzLayPut(L);window.tzSel=q;rd();showFn('「'+tzNm(q)+'」を追加しました（機能は下で変えられます）')};
  const dr=()=>{cu.innerHTML='';{const[gc,gr]=tzGr();cu.appendChild(row('配列','t_tzGr',TZG.map(([c,r])=>{const b=chip('',c+'×'+r,gc===c&&gr===r,()=>{const n=tzGrSet(c,r);window.tzSel=null;const E=document.getElementById('t_tzE');if(E&&E._draw)E._draw();dr();showFn('配列を 横'+c+'×縦'+r+' にしました'+(n?'（入らない'+n+'個は下の段へ）':''))});b.dataset.g=c+'x'+r;b.style.fontSize='13px';return b})))}/* v963: 配列(横×縦) */
    const k=window.tzSel,L=tzLayGet(),me=k&&L.find(b=>b.k===k);
    if(!me){window.tzSel=null;const n=document.createElement('p');n.style.cssText='font-size:12px;color:var(--muted);margin:0 2px';n.textContent='画面のボタンをタップすると光って選べます（大きさ・機能・削除）。長押しして動かすと入れ替わります。薄い「＋」を押すとボタンを追加できます';{const rb=chip('t_tzRst','↺ 最初の並びに戻す',false,()=>stYN('画面のボタンを最初の並び（4×3）に戻しますか？\n（保存せずに✕で閉じれば元に戻せます）',()=>{tzReset();window.tzSel=null;rd();showFn('最初の並びに戻しました')}));rb.style.flex='none';cu.append(rb)}/* v967 */
      cu.append(n);return}
    const t=document.createElement('b');t.textContent='選んだボタン：'+tzNm(k);t.style.fontSize='14px';cu.appendChild(t);
    cu.appendChild(row('大きさ','t_tzSz',[[1,1,'小'],[2,1,'横長'],[1,2,'縦長'],[2,2,'大']].map(([w,h,s])=>{const b=chip('',s,me.w===w&&me.h===h,()=>{if(me.w===w&&me.h===h)return;const L=tzLayGet(),m=L.find(z=>z.k===k),c=Math.min(m.c,tzC()-w),r=Math.min(m.r,tzR()-h),P=tzPlan(L,k,c,r,w,h);
      if(!P){showFn('マスが足りません（ほかのボタンを小さくするか削除してください）');return}tzLayPut(P);rd()});b.dataset.s=w+'x'+h;return b})));
    const kind=tzSn(k)?'se':k[0]==='f'?'f':tzMk(k)?tzMk(k).t:['sy','po','an','sp','tx','mv'].includes(k)?k:'';
    {const fr=row('機能','t_tzFn',[['se','SE'],['f','字幕'],['al','エフェクト'],['iv','フィルター'],['sy','色'],['po','横↔縦'],['an','動き'],['sp','順に'],['tx','テクスチャ'],['mv','ムーブ']].map(([q,s])=>{const b=chip('',s,kind===q,()=>{if(kind===q)return;/* v980: ムーブは画面の矢印(パン)と重なるので下の段だけ */if(q==='mv'){if(tzBotGet().includes('mv')){showFn('「ムーブ」はもう下の段にあります');return}tzLayPut(tzLayGet().filter(z=>z.k!==k));tzBotPut(tzBotGet().concat('mv'));window.tzSel=null;rd();showFn('ムーブは画面の矢印と重なるので、下の段に入れました');return}const U=used();let nk=null;
      if(q==='se'){nk=nextSe();if(!nk){showFn('SEのボタンは8つまでです');return}}
      else if(q==='f'){nk=TZFK.find(z=>!U.includes(z));if(!nk){showFn('字幕のボタンは8つまでです');return}tzFdNew(+nk[1])}/* v964: 字幕は8つまで。足りないフォルダは自動で作る */
      else if(TZMK[q]){nk=TZMK[q].find(z=>!U.includes(z));if(!nk){showFn('「'+TZK[q]+'」のボタンは8つまでです');return}}/* v965 */
      else{if(U.includes(q)){showFn('「'+TZK[q]+'」はもう'+(tzBotGet().includes(q)?'下の段':'画面')+'にあります（1つだけ置けます）');return}nk=q}
      const L=tzLayGet(),m=L.find(z=>z.k===k);m.k=nk;tzLayPut(L);window.tzSel=nk;rd()});b.dataset.f=q;return b}));/* v963: スタイル・横↔縦・動き・順に も選べる。4列で2段 */const fw=fr.querySelector('#t_tzFn');fw.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:6px;flex:1';cu.appendChild(fr)}
    {const n=document.createElement('p');n.style.cssText='font-size:12px;color:var(--muted);margin:0 2px';n.textContent='中身（どのSEにするか等）は、いつもの画面で設定します';cu.appendChild(n)}
    cu.appendChild(chip('t_tzDel','🗑 このボタンを削除',false,()=>{tzLayPut(tzLayGet().filter(z=>z.k!==k));window.tzSel=null;rd();showFn('「'+tzNm(k)+'」を削除しました')}))};
  window.tzCuDraw=dr;dr();return cu}
/* v802: 👁のタップ=表示の窓(再生画面の下に出す。画面は触れるまま)。グリッド:タップで表示/無し・長押しで設定(不透明度・縦を追加・横を追加)。ボタン:タップで表示/隠す・長押しで不透明度 */
window.eyeMenu=()=>{let P=document.getElementById('t_eyP');if(P){P._close();return}const pl=$('pl');if(!pl)return;const R=pl.getBoundingClientRect();
  P=document.createElement('div');P.id='t_eyP';P.style.cssText='position:fixed;left:0;right:0;bottom:0;top:'+Math.max(0,Math.round(R.bottom))+'px;z-index:890;background:var(--panel);color:var(--fg);overflow:auto;padding:10px 12px 20px;box-shadow:0 -2px 10px rgba(0,0,0,.4);display:flex;flex-direction:column;gap:6px';
  const hd=document.createElement('div');hd.style.cssText='display:flex;align-items:center';const t=document.createElement('b');t.textContent='表示';t.style.flex='1';/* v972: 右上の✕は無し(下の「保存して閉じる」で閉じる) */t.style.cssText='flex:1;min-height:40px;display:flex;align-items:center';t.id='t_eyT';hd.append(t);P.appendChild(hd);
  /* v808: 開いた時の中身を覚えておき、「保存」で確定。保存せずに✕=警告(はい=元に戻して閉じる) */
  const KS=['stGrid','tzone','tzLay','tzH','tzGrid','tzBot','tzGrMem'],/* v963: 配列と下の段も保存せずに✕で元に戻す */snap=()=>KS.map(k=>{try{return localStorage.getItem(k)}catch(_){return null}});let S0=snap();
  const fin=()=>{grEdOff();tzEdOff();P.remove()};
  P._close=()=>{if(JSON.stringify(snap())===JSON.stringify(S0)){fin();return}stYN('保存されていません。\n保存せずに閉じますか？',()=>{KS.forEach((k,i)=>{try{S0[i]==null?localStorage.removeItem(k):localStorage.setItem(k,S0[i])}catch(_){}});pl.classList.toggle('tzH',S0[3]==='1');try{tzDraw()}catch(_){}try{window.subScDraw()}catch(_){}fin()})};
  const hold=(bt,tap,long)=>{let tm=0,held=false;bt.addEventListener('pointerdown',()=>{held=false;clearTimeout(tm);tm=setTimeout(()=>{held=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}long()},450)});
    ['pointerup','pointercancel','pointerleave'].forEach(q=>bt.addEventListener(q,()=>clearTimeout(tm)));bt.addEventListener('contextmenu',e=>e.preventDefault());bt.onclick=()=>{if(held){held=false;return}tap()}};
  const big=(id,lab)=>{const b=document.createElement('button');b.type='button';b.id=id;b.style.cssText='width:100%;min-height:48px;text-align:left;font-size:16px';b._l=lab;b._p=()=>{b.innerHTML='';b.append(lab());const s=document.createElement('small');s.textContent=' ※長押しで設定';s.style.cssText='font-size:12px;opacity:.7';b.appendChild(s)};b._p();return b};
  const rng=(id,get,set)=>{const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;padding:2px 4px';const l=document.createElement('span');l.textContent='不透明度';const i=document.createElement('input');i.type='range';i.min=5;i.max=100;i.step=5;i.id=id;i.value=get();i.style.flex='1';const o=document.createElement('span');o.style.cssText='min-width:40px;text-align:right';o.textContent=i.value+'%';i.oninput=()=>{set(+i.value);o.textContent=i.value+'%'};r.append(l,i,o);return r};
  /* グリッド */
  const gb=big('t_eyG',()=>'グリッド：'+(grGet().on?'表示':'無し')),gs=document.createElement('div');gs.id='t_eyGS';gs.hidden=true;gs.style.cssText='display:flex;flex-direction:column;gap:6px;padding:4px 0 8px';
  gs.appendChild(rng('t_eyGO',()=>grGet().op,v=>{const S=grGet();S.op=v;grPut(S);const E=document.getElementById('t_grE');if(E)E._draw()}));
  {const r=document.createElement('div');r.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px';const add=(id,lab,k)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=lab;b.style.minHeight='44px';
     b.onclick=()=>{const S=grGet(),L=S[k];let f=.5;for(const c of [.5,.25,.75,1/3,2/3,.125,.375,.625,.875])if(!L.some(z=>Math.abs(z-c)<.01)){f=c;break}L.push(f);S.on=1;grPut(S);gb._p();const E=document.getElementById('t_grE');if(E)E._draw()};r.appendChild(b)};
   add('t_eyGV','縦を追加＋','v');add('t_eyGH','横を追加＋','h');gs.appendChild(r)}
  {const n=document.createElement('p');n.style.cssText='font-size:12px;color:var(--muted);margin:0 2px';n.textContent='設定を開いている間は、画面の線をスワイプで動かせます。線を長押しするか、画面の外へ出すと消えます';gs.appendChild(n)}
  hold(gb,()=>{const S=grGet();S.on=S.on?0:1;grPut(S);gb._p()},()=>P._mode('g'));P.append(gb,gs);
  /* ボタン */
  const bb=big('t_eyB',()=>'ボタンを'+(pl.classList.contains('tzH')?'非表示':'表示')),bs=document.createElement('div');bs.id='t_eyBS';bs.hidden=true;bs.style.cssText='display:flex;flex-direction:column;gap:6px;padding:4px 0 8px';
  const tzSet=(k,v)=>{const S=tzGet();S[k]=v;try{localStorage.setItem('tzone',JSON.stringify(S))}catch(_){}tzDraw()};
  bs.appendChild(tzCu());bs.appendChild(rng('t_eyBO',()=>tzGet().op,v=>tzSet('op',v)));
  {const r=document.createElement('div');r.id='t_eyBC';r.style.cssText='display:flex;align-items:center;gap:6px;padding:2px 4px';const l=document.createElement('span');l.textContent='色';l.style.minWidth='56px';r.appendChild(l);
   const cs=[['#ffffff','白'],['#ffd23f','黄'],['#5ce1ff','水色'],['#ff7eb6','ピンク'],['#111111','黒']],paint=()=>[...r.querySelectorAll('button')].forEach(x=>x.style.outline=x.dataset.c===(tzGet().col||'#ffffff')?'3px solid var(--accent)':'none');
   cs.forEach(([c,n])=>{const x=document.createElement('button');x.type='button';x.dataset.c=c;x.setAttribute('aria-label',n);x.style.cssText='width:30px;height:30px;padding:0;border-radius:50%;border:2px solid var(--line);flex:none;background:'+c;x.onclick=()=>{tzSet('col',c);paint()};r.appendChild(x)});paint();bs.appendChild(r)}
  {const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:6px;padding:2px 4px';const l=document.createElement('span');l.textContent='スタイル';l.style.minWidth='56px';const s2=document.createElement('select');s2.id='t_eyBY';s2.style.cssText='flex:1;min-height:40px;font-size:15px';
   [['glass','すりガラス（標準）'],['line','枠線だけ'],['solid','濃い背景'],['round','丸いボタン'],['text','文字だけ']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;s2.appendChild(o)});s2.value=tzGet().sty||'glass';s2.onchange=()=>tzSet('sty',s2.value);r.append(l,s2);bs.appendChild(r)}
  {const n=document.createElement('p');n.style.cssText='font-size:12px;color:var(--muted);margin:0 2px';n.textContent='設定を開いている間は、画面のボタンをタップで選ぶ・長押しして動かすと入れ替えられます';bs.appendChild(n)}
  /* v977: 「ボタンの消え方」=タイムライン・波形を触った時 / 画面のボタンを押した時に、ボタンが戻るまでの秒数(0〜5秒) */
  {const w=document.createElement('div');w.id='t_eyRt';w.style.cssText='display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--btnl);border-radius:10px';
   const hd=document.createElement('b');hd.textContent='ボタンの消え方（復帰までの時間）';hd.style.fontSize='14px';w.appendChild(hd);
   /* バーは0.1秒刻み。バーの右の数字を左右にスライドすると、バーの4分の1の動きで微調整できる */
   const row=(id,lb,key)=>{const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:6px';const l=document.createElement('span');l.textContent=lb;l.style.cssText='min-width:84px;font-size:13px';
     const i=document.createElement('input');i.type='range';i.id=id;i.min=0;i.max=5;i.step=0.1;i.style.flex='1';let val=window.tzRet()[key];i.value=val;
     const o=document.createElement('span');o.id=id+'N';o.setAttribute('role','slider');o.setAttribute('aria-label',lb+'（左右にスライドで微調整）');o.style.cssText='min-width:64px;text-align:center;font-size:15px;font-weight:700;padding:8px 6px;border-radius:8px;border:1px solid var(--btnl);background:var(--btn);touch-action:none;user-select:none;cursor:ew-resize';
     const sh=()=>{o.textContent=(Math.round(val*10)/10).toFixed(1)+'秒'},sv=()=>{let q={};try{q=JSON.parse(localStorage.getItem('tzRet')||'{}')||{}}catch(_){}q[key]=val;try{localStorage.setItem('tzRet',JSON.stringify(q))}catch(_){}};sh();
     i.oninput=()=>{val=+i.value;sh();sv()};
     let x0=0,v0=0,pw=200,on=false;o.addEventListener('pointerdown',e=>{on=true;x0=e.clientX;v0=val;pw=i.getBoundingClientRect().width||200;try{o.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
     o.addEventListener('pointermove',e=>{if(!on)return;/* バーを同じだけスワイプした時の4分の1の動き(バー全体=5秒) */val=Math.max(0,Math.min(5,Math.round((v0+(e.clientX-x0)/pw*5/4)*10)/10));i.value=val;sh();sv()});
     const up=()=>{on=false};o.addEventListener('pointerup',up);o.addEventListener('pointercancel',up);
     r.append(l,i,o);w.appendChild(r)};
   row('t_eyRtT','タイムライン操作','tl');row('t_eyRtB','画面のボタン','bt');
   const n=document.createElement('p');n.style.cssText='font-size:12px;color:var(--muted);margin:0 2px';n.textContent='バーは0.1秒刻み・右の数字を左右にスライドするとバーの4分の1の動きで微調整。0秒=すぐ戻る（ボタンを押した時は0秒だと消えません）';w.appendChild(n);bs.appendChild(w)}
  hold(bb,()=>{pl.classList.toggle('tzH');try{localStorage.setItem('tzH',pl.classList.contains('tzH')?'1':'0')}catch(_){}bb._p()},()=>P._mode('b'));P.append(bb,bs);
  {const lb=document.createElement('button');lb.type='button';lb.id='t_eyLay';lb.textContent='下の段のボタンの並び';lb.style.cssText='width:100%;min-height:44px;font-size:14px';lb.onclick=()=>{P._close();if(!document.getElementById('t_eyP')&&window.btnLayOpen)window.btnLayOpen()};P.appendChild(lb);}
  {const sv=document.createElement('button');sv.type='button';sv.id='t_eySv';sv.textContent='保存';sv.style.cssText='width:100%;min-height:48px;margin-top:auto;font-size:16px;font-weight:700;background:var(--accent);color:#000';sv.onclick=()=>{S0=snap();showFn('設定内容が保存されました');if(P._m)P._mode(null);else fin()};P.appendChild(sv)}
  /* v972: 長押しで設定を開くと、その設定だけ出す(開いたボタン・他の行は隠す)。下は「保存して戻る」=保存して最初の窓へ。最初の窓は「保存して閉じる」 */
  /* 長押しで切り替えた直後の指を離したクリックが、入れ替わった下の物(最初の並びに戻す等)に当たらないように1回だけ捨てる */let eat=0;P.addEventListener('pointerup',()=>{if(eat)setTimeout(()=>{eat=0},80)},true);P.addEventListener('click',e=>{if(eat&&Date.now()<eat){eat=0;e.preventDefault();e.stopImmediatePropagation()}},true);
  P._m=null;P._mode=m=>{if(m)eat=Date.now()+1500;P._m=m;const lb=P.querySelector('#t_eyLay'),sv=P.querySelector('#t_eySv');gb.hidden=!!m;bb.hidden=!!m;if(lb)lb.hidden=!!m;gs.hidden=m!=='g';bs.hidden=m!=='b';
    t.textContent=m==='g'?'グリッドの設定':m==='b'?'ボタンの設定':'表示';if(sv)sv.textContent=m?'保存して戻る':'保存して閉じる';if(m==='g'){tzEdOff();grEdOn()}else if(m==='b'){grEdOff();tzEdOn()}else{grEdOff();tzEdOff();gb._p();bb._p()}P.scrollTop=0};P._mode(null);
  document.body.appendChild(P);/* v897: 再生画面(グリッド・ボタン)だけ触れる */window.gdHole&&gdHole(P,{holes:window.gdVid,close:()=>P._close&&P._close()})};
/* v750: 再生画面のボタン(半透明)。最初は縦3×横2の6マス。左=フォルダ(上から f0 f1 f2)・右=スタイル/横↔縦/SE
   1つ = {k:種類, x,y:左上(%), w,h:大きさ(%)}。後で見た目・大きさ・追加を変えられるよう、ここ(tzBtns)だけを見て描く・押した所を決める */
const TZB0=[{k:'f0',x:0,y:0,w:50,h:100/3},{k:'f1',x:0,y:100/3,w:50,h:100/3},{k:'f2',x:0,y:200/3,w:50,h:100/3},{k:'iv',x:50,y:0,w:25,h:100/3},{k:'sy',x:75,y:0,w:25,h:100/3},{k:'al',x:50,y:100/3,w:25,h:100/3},{k:'po',x:75,y:100/3,w:25,h:100/3},{k:'se',x:50,y:200/3,w:50,h:100/3}];
/* v808: 画面のボタンは横4×縦3の12マスに自分で並べる。tzLay=[{k,c:列0〜3,r:行0〜2,w:1|2,h:1|2}] */
/* v963: 配列(横×縦)を選べる。localStorage 'tzGrid'='4x3'(最初)・'2x2'・'3x4'・'3x5'・'4x5' */
const TZG=[[4,3],[2,2],[3,4],[3,5],[4,5]];
function tzGr(){let v='';try{v=localStorage.getItem('tzGrid')||''}catch(_){}const m=/^(\d)x(\d)$/.exec(v);return m&&TZG.some(([c,r])=>c===+m[1]&&r===+m[2])?[+m[1],+m[2]]:[4,3]}
const tzC=()=>tzGr()[0],tzR=()=>tzGr()[1],tzCW=()=>100/tzC(),tzRH=()=>100/tzR();
/* 配列を変える: 今のボタンをできるだけ同じ所に残す。はみ出す物は大きさを縮め、空いたマスへ。入らない物は下の段(アイコン)へ */
/* v965: 配列を小さくした時に動かした・縮めた・下の段へ入れたボタンは、元の場所と大きさを覚えておく(localStorage tzGrMem={k:{c,r,w,h}})。
   大きくして元の場所に入るようになったら、元の場所・大きさに戻す。自分で動かしたボタンは覚えた場所を消す */
function tzMemGet(){try{const o=JSON.parse(localStorage.getItem('tzGrMem')||'{}');return o&&typeof o==='object'?o:{}}catch(_){return{}}}
function tzMemPut(o){try{localStorage.setItem('tzGrMem',JSON.stringify(o))}catch(_){}}
function tzGrSet(c,r){const[c0,r0]=tzGr();if(c0===c&&r0===r)return;const old=tzLayGet(),M=tzMemGet();try{localStorage.setItem('tzGrid',c+'x'+r)}catch(_){}
  let bot=tzBotGet();const L=[];let nb=0;
  /* 1) 動かされていないボタンは今の場所。2) 覚えている物(動かされた・下の段の物)は元の場所へ */
  const want=old.map(b=>({k:b.k,...(M[b.k]||{c:b.c,r:b.r,w:b.w,h:b.h})}));Object.keys(M).forEach(k=>{if(bot.includes(k)&&!want.some(x=>x.k===k))want.push({k,...M[k]})});
  want.sort((a,b)=>(M[a.k]?1:0)-(M[b.k]?1:0));
  want.forEach(d=>{if(tzFits(L,d.c,d.r,d.w,d.h)){L.push({k:d.k,c:d.c,r:d.r,w:d.w,h:d.h});delete M[d.k];bot=bot.filter(z=>z!==d.k);return}
    const q={k:d.k,c:d.c,r:d.r,w:Math.min(d.w,c),h:Math.min(d.h,r)};let at=null;if(tzFits(L,q.c,q.r,q.w,q.h))at=[q.c,q.r];
    for(let rr=0;rr<r&&!at;rr++)for(let cc=0;cc<c&&!at;cc++)if(tzFits(L,cc,rr,q.w,q.h))at=[cc,rr];
    if(!at&&(q.w>1||q.h>1)){q.w=1;q.h=1;for(let rr=0;rr<r&&!at;rr++)for(let cc=0;cc<c&&!at;cc++)if(tzFits(L,cc,rr,1,1))at=[cc,rr]}
    M[d.k]={c:d.c,r:d.r,w:d.w,h:d.h};/* 元の場所を覚える */
    if(!at){if(!bot.includes(d.k)){bot.push(d.k);nb++}return}q.c=at[0];q.r=at[1];L.push(q);bot=bot.filter(z=>z!==d.k)});
  try{localStorage.setItem('tzLay',JSON.stringify(L))}catch(_){}tzMemPut(M);tzBotPut(bot);try{tzDraw()}catch(_){}return nb}
window.tzGrSet=tzGrSet;window.tzGr=tzGr;
/* v967: 最初の並びに戻す(配列4×3・最初のボタン。最初のボタンは下の段から出す。ほかに足したボタンは下の段に残る) */
function tzReset(){try{localStorage.setItem('tzGrid','4x3')}catch(_){}const L=TZL0.map(b=>({...b})),ks=L.map(b=>b.k),old=(()=>{try{return JSON.parse(localStorage.getItem('tzLay')||'[]')||[]}catch(_){return[]}})(),bot=tzBotGet().filter(k=>!ks.includes(k));
  old.forEach(b=>{if(b&&TZK[b.k]&&!ks.includes(b.k)&&!bot.includes(b.k))bot.push(b.k)});try{localStorage.setItem('tzLay',JSON.stringify(L))}catch(_){}tzMemPut({});tzBotPut(bot);try{tzDraw()}catch(_){}}
window.tzReset=tzReset;
/* v967: 画面のボタンが1つも無く、下の段にだけある時は(配列を変えた時の不具合)、1回だけ最初の並びに戻す */
setTimeout(()=>{try{if(!localStorage.getItem('tzFix967')){const a=JSON.parse(localStorage.getItem('tzLay')||'null');if(Array.isArray(a)&&!a.length&&tzBotGet().length)tzReset();localStorage.setItem('tzFix967','1')}}catch(e){console.warn('tzFix967',e)}},0);
const TZK={i2:'フィルター2',i3:'フィルター3',a2:'エフェクト2',a3:'エフェクト3',f0:'フォルダ1',f1:'フォルダ2',f2:'フォルダ3',f3:'フォルダ4',f4:'フォルダ5',f5:'フォルダ6',f6:'フォルダ7',f7:'フォルダ8',iv:'フィルター',sy:'色',al:'エフェクト',po:'横↔縦',se:'SE1',s2:'SE2',s3:'SE3',s4:'SE4',s5:'SE5',s6:'SE6',s7:'SE7',s8:'SE8',s9:'SE9',an:'動き',sp:'テンプレートを順に',tx:'テクスチャ',mv:'ムーブ'};
/* v964: 字幕のボタン f0〜f7(=字幕テンプレートのフォルダ o.fdr.n の上から1〜8番目)。無いフォルダは「字幕N」を作る */
/* v965: スタイル(sy,y2〜y8)・フィルター(iv,i2〜i8)・エフェクト(al,a2〜a8)は8つまで。tzMk(k)={t:'sy'|'iv'|'al',n:1〜8} */
/* v1033: スタイルのボタンは「色」のボタンに(1つだけ) */const TZMK={iv:['iv','i2','i3'],al:['al','a2','a3']};/* v1036: フィルター・エフェクトは3つまで */
function tzMk(k){for(const t in TZMK){const i=TZMK[t].indexOf(k);if(i>=0)return{t,n:i+1}}return null}window.tzMk=tzMk;
const TZFK=['f0','f1','f2','f3','f4','f5','f6','f7'];
function tzFdNew(i){const q=stAll();if(!q.fdr||typeof q.fdr!=='object')q.fdr={};const L=q.fdr.n=Array.isArray(q.fdr.n)?q.fdr.n:[];let made=false;while(L.length<=i){let n=L.length+1,nm='字幕'+n;while(L.includes(nm))nm='字幕'+(++n);L.push(nm);made=true}if(made)stSave(q);return L[i]}
/* v916: 特殊字幕(フォルダ3)は1マスで左寄せ、その右に SE1・SE2・SE3 */const TZL0=[{k:'f0',c:0,r:0,w:2,h:1},{k:'f1',c:0,r:1,w:2,h:1},{k:'f2',c:0,r:2,w:1,h:1},{k:'iv',c:2,r:0,w:1,h:1},{k:'sy',c:3,r:0,w:1,h:1},{k:'al',c:2,r:1,w:1,h:1},{k:'po',c:3,r:1,w:1,h:1},{k:'se',c:1,r:2,w:1,h:1},{k:'s2',c:2,r:2,w:1,h:1},{k:'s3',c:3,r:2,w:1,h:1}];
function tzLayGet(){let L=null;try{L=JSON.parse(localStorage.getItem('tzLay')||'null')}catch(_){}if(!Array.isArray(L))return TZL0.map(b=>({...b})).filter(b=>b.c+b.w<=tzC()&&b.r+b.h<=tzR());/* v980: ムーブは下の段だけ */if(L.some(b=>b&&b.k==='mv')){L=L.filter(b=>!b||b.k!=='mv');const B=tzBotGet();if(!B.includes('mv')){B.push('mv');try{localStorage.setItem('tzBot',JSON.stringify(B))}catch(_){}}try{localStorage.setItem('tzLay',JSON.stringify(L))}catch(_){}}L=L.filter(b=>b&&TZK[b.k]&&b.c>=0&&b.r>=0&&b.c+b.w<=tzC()&&b.r+b.h<=tzR());
  /* v916: 自分で並べたボタンも1回だけ直す(特殊字幕を1マス・その右に SE1〜3。入らない物は下の段のアイコンへ) */let m=null;try{m=localStorage.getItem('tzSe3')}catch(_){}if(!m){const f=L.find(b=>b.k==='f2'),e=L.find(b=>b.k==='se'),bot=tzBotGet();if(f)f.w=1;if(e){e.w=1;e.h=1}const row=f?f.r:2;
    if(e&&f&&tzFits(L,f.c+1,row,1,1,e)){e.c=f.c+1;e.r=row}['s2','s3'].forEach(k=>{if(L.some(b=>b.k===k)||bot.includes(k))return;let at=null;for(let c=0;c<4&&!at;c++)if(tzFits(L,c,row,1,1))at={c,r:row};for(let r=0;r<3&&!at;r++)for(let c=0;c<4&&!at;c++)if(tzFits(L,c,r,1,1))at={c,r};if(at)L.push({k,c:at.c,r:at.r,w:1,h:1});else bot.push(k)});
    try{localStorage.setItem('tzSe3','1');localStorage.setItem('tzLay',JSON.stringify(L))}catch(_){}tzBotPut(bot)}return L}
function tzLayPut(L){/* v965: 自分で動かした・大きさを変えた・消したボタンは、配列で覚えた元の場所を消す */{const M=tzMemGet();if(Object.keys(M).length){const O=tzLayGet();let ch=false;Object.keys(M).forEach(k=>{const a=O.find(b=>b.k===k),b=L.find(z=>z.k===k);if(JSON.stringify(a&&[a.c,a.r,a.w,a.h])!==JSON.stringify(b&&[b.c,b.r,b.w,b.h])){delete M[k];ch=true}});if(ch)tzMemPut(M)}}try{localStorage.setItem('tzLay',JSON.stringify(L))}catch(_){}try{tzDraw()}catch(_){}}
/* そのマスに置けるか(はみ出し・他のボタンと重なりなし。skip=動かしている自分) */
function tzFits(L,c,r,w,h,skip){if(c<0||r<0||c+w>tzC()||r+h>tzR())return false;return !L.some(b=>b!==skip&&c<b.c+b.w&&b.c<c+w&&r<b.r+b.h&&b.r<r+h)}
/* v824: 画面のボタンを下の段へ入れたもの(アイコンになる)。localStorage 'tzBot'=[キー] */
const TZI={i2:'🪄2',i3:'🪄3',a2:'🌀2',a3:'🌀3',f0:'📁1',f1:'📁2',f2:'📁3',f3:'📁4',f4:'📁5',f5:'📁6',f6:'📁7',f7:'📁8',iv:'🪄',sy:'🎨',al:'🌀',po:'⇄',se:'♪1',s2:'♪2',s3:'♪3',s4:'♪4',s5:'♪5',s6:'♪6',s7:'♪7',s8:'♪8',s9:'♪9',an:'✨',sp:'🔁',tx:'🧱',mv:'🎥'};
function tzBotGet(){try{let a=JSON.parse(localStorage.getItem('tzBot')||'[]');if(!Array.isArray(a))a=[];/* v981: ムーブは最初から下の段に(1回だけ。外した後は入れ直さない) */if(!localStorage.getItem('tzMv1')){localStorage.setItem('tzMv1','1');if(!a.includes('mv')){a.push('mv');localStorage.setItem('tzBot',JSON.stringify(a))}}return a.filter(k=>TZK[k])}catch(_){return[]}}
function tzBotPut(a){try{localStorage.setItem('tzBot',JSON.stringify(a))}catch(_){}try{window.subScDraw()}catch(_){}}
function tzBack(k){if(k==='mv'){showFn('ムーブは画面の矢印と重なるので、下の段にだけ置けます');return}stYN('「'+TZK[k]+'」を画面のボタンに戻しますか？',()=>{const L=tzLayGet();let at=null;for(let r=0;r<tzR()&&!at;r++)for(let c=0;c<tzC()&&!at;c++)if(tzFits(L,c,r,1,1))at={c,r};if(!at){showFn('画面に空いているマスがありません');return}L.push({k,c:at.c,r:at.r,w:1,h:1});tzLayPut(L);tzBotPut(tzBotGet().filter(z=>z!==k));showFn('「'+TZK[k]+'」を画面に戻しました')})}
window.tzBack=tzBack;
/* v970: 下の段のアイコンを外す(中身のテンプレート・SEは消さない。ボタンの設定の＋でまた置ける) */
function tzBotDel(k){stYN('「'+TZK[k]+'」を下の段から外しますか？\n（中身のテンプレートやSEは消えません。ボタンの設定の＋でまた置けます）',()=>{tzBotPut(tzBotGet().filter(z=>z!==k));showFn('「'+TZK[k]+'」を下の段から外しました')})}
function tzBotMenu(k){sheet((b,close)=>{const h=document.createElement('h2');h.textContent=(TZI[k]||'')+' '+TZK[k];b.appendChild(h);
  const a=k==='mv'?stBtn('ムーブの一覧・調整を開く',()=>{close();setTimeout(()=>{const g=scTarget();if(!g){showFn('字幕がありません（再生ヘッドを字幕に合わせてください）');return}popMv(g)},60)},'width:100%;margin-top:6px'):stBtn('画面のボタンに戻す',()=>{close();setTimeout(()=>tzBack(k),60)},'width:100%;margin-top:6px');a.id=k==='mv'?'t_tzMvL':'t_tzBk';
  const d=stBtn('下の段から外す',()=>{close();setTimeout(()=>tzBotDel(k),60)},'width:100%;margin-top:6px');d.id='t_tzBd';
  const c=stBtn('やめる',close,'width:100%;margin-top:6px');c.className='no';b.append(a,d,c)})}
window.tzBotDel=tzBotDel;window.tzBotMenu=tzBotMenu;
/* v996: 文字別編集で文字を選んでいる時のボタン: スタイル・テクスチャ・フィルターは選んだ文字だけ(一覧の上から順に・最後はなし)。SEは再生ヘッドの所から鳴らす */
window.ceActT=(z,g)=>ceAct(z,g);function ceAct(z,g){if(!CE)return;const a=CE.tg();if(!a.length)return;const T=stAll()[STK(g)],c0=CE.cs[a[0]],mk=tzMk(z),nx=(L,cur)=>L[L.indexOf(cur||'')+1]||null;
  if(z==='sp'){/* v1006: 選んだ文字に字幕テンプレートの見た目(スタイル・テクスチャ・フィルター・フォント)。位置・動き・SE・枠は字幕全体のまま */const o=stAll(),L=stOrd().filter(k=>{const P=o[k];return P&&!P.bk&&!P.g&&!(P.lp&&P.lp.on)&&k!==STK(g)}),v=nx(L,c0.tp);a.forEach(i=>{CE.cs[i].tp=v});CE.paint();showFn('選んだ文字: '+(v?stJ(v):'字幕テンプレートなし'));return}
  if(z==='sy'){/* v1033: 色(無し→一覧の上から順に) */const L=colL(),i=c0.cc?L.findIndex(q=>hx6(q.c)===hx6(c0.cc))+1:0,j=(i+1)%(L.length+1),q=j?L[j-1]:null;a.forEach(n=>{if(q)CE.cs[n].cc=q.c;else delete CE.cs[n].cc});CE.paint();showFn('選んだ文字: '+(q?'色：'+q.n:'色：無し'));return}
  if(mk&&mk.t==='sy'){const L=syA(T,mk.n);if(!L.length){showFn('スタイルが登録されていません');return}const id=nx(L.map(x=>x.id),c0.sy),q=id&&L.find(x=>x.id===id);a.forEach(i=>CE.cs[i].sy=id);CE.paint();showFn('選んだ文字: '+(q?q.n:'スタイルなし'));return}
  if(z==='tx'){if(txNeed(T)){txMig(T);stSave(stAll())}const L=T.txr||[];const id=nx(L.map(x=>x.id),c0.tx),q=id&&L.find(x=>x.id===id);a.forEach(i=>CE.cs[i].tx=id);CE.paint();showFn('選んだ文字: '+(q?'テクスチャ：'+q.n:'テクスチャなし'));return}
  if(mk&&mk.t==='iv'){const ks=[...new Set(efPairs('ef',mk.n).map(p=>p[0]))].map(k=>k+':'+mk.n);if(!ks.length){showFn('フィルター'+(mk.n>1?mk.n:'')+'が選ばれていません');return}const v=nx(ks,c0.ef);a.forEach(i=>{CE.cs[i].ef=v;CE.cs[i].v=false});CE.paint();showFn('選んだ文字: '+(v?EFD[v.split(':')[0]][0]:'フィルターなし'));return}
  const sn=tzSn(z);if(sn){/* v1012: SEは再生ヘッドの位置に入れる(字幕ではなく動画に付く) */tapSe(g,sn);return}}
function tzAct(z,g){if(z==='sy'){tapCc(g);return}/* v1033 */const mk=tzMk(z);if(mk){if(mk.t==='sy')tapSty(g,mk.n);else tapEfK(g,mk.t==='iv'?'ef':'mo',mk.n);return}if(z[0]==='f')tapFd(g,+z[1]);else if(z==='po')tapVt(g);else if(z==='an')tapAn(g);else if(z==='sp')tapSp(g);else if(z==='tx')tapTx(g);else if(z==='mv')tapMv(g);else if(tzSn(z))tapSe(g,tzSn(z))}
function tzBtns(){return tzLayGet().map(b=>({k:b.k,x:b.c*tzCW(),y:b.r*tzRH(),w:b.w*tzCW(),h:b.h*tzRH()}))}
function tapZone(x,y){if(x==null)return 'tl';const X=x*100,Y=y*100,L=tzBtns();for(let i=L.length-1;i>=0;i--){const b=L[i];if(X>=b.x&&X<=b.x+b.w&&Y>=b.y&&Y<=b.y+b.h)return b.k}return 'tl'}
/* v750: 画面のボタンが見えている時だけ反応(👁で非表示・再生中・設定で表示しない の時は反応しない) */
function tzVis(){const pl=$('pl'),e=pl&&pl.querySelector('.tzo');return !!e&&e.style.display!=='none'&&!document.querySelector('#t_pop.stTpl')/* v817: テンプレート編集中は消えているボタンも反応させない */&&!pl.classList.contains('tzH')&&!pl.classList.contains('tzP')}
/* v750: フォルダのボタン=そのフォルダの中の字幕テンプレートを順に(字幕・グループ・空白文字でそれぞれのフォルダ) */
function tzFd(K,i){K='n';/* v875: フォルダは1つの一覧だけ *//* 画面を描くだけの時は stAll() を作らない(読み込み直後に古い中身で固まらないように) */let o=STC;if(!o){try{o=JSON.parse(localStorage.getItem('stpl')||'null')}catch(_){}o=o&&typeof o==='object'?o:{};if(!o.fdr0&&K==='n')return['基本字幕','テロップ','特殊字幕'][i];if(!o.fdrg0&&K==='g')return['グループ1','グループ2','グループ3'][i];if(!o.fdr0)return undefined}return(o.fdr&&Array.isArray(o.fdr[K])?o.fdr[K]:[])[i]}
/* v752: 横↔縦ボタン=縦書きと横書きを切り替える(太は縦/横の見た目を入れ替える。編集画面の「縦⇄横」と同じ) */
function tapVt(g){let m='';rowsOf(g).forEach(x=>{const k=SPK(x);if(k==='b'){/* v753: 太も g.vt で向きを決める */let v=stVt(x,stP(x));if(v==null)v=/_tate$/.test(stBs(x)||'');x.vt=!v;m=m||(v?'横書き':'縦書き')}
  else{const now=!!subFit(x,k,null,cur&&cur.list).vt;x.vt=!now;m=m||(now?'横書き':'縦書き')}});tapDone(m||'縦横を切り替えられません')}
function tapFd(g,i){const o=stAll(),K=gKd(g),f=tzFd(K,i);if(f==null){showFn('フォルダがありません');return}
  const L=stOrd(K==='k'?'k':K==='g').filter(k=>o[k].fd===f);if(!L.length){showFn('テンプレートが設定されていません');return}
  const n=L[(L.indexOf(STK(g))+1)%L.length];rowsOf(g).forEach(x=>{x.sp=n;x.spm=true;delete x.fr});dtRows(rowsOf(g));tapDone(stJ(n))}
const rowsOf=g=>{const l=cur&&cur.list||[];return g.grp?grpOf(l,g):[g]};
function tapDone(msg){const p0=pos;save();drawResults();/* v919: 再生ヘッドはその場のまま(drawResults で字幕の頭へ戻っていた) */showAt(p0);posSet=true;showOv(p0);try{drawWf()}catch(_){}showFn(msg)}
function tapSp(g){/* v735: 空白=空白文字テンプレートを順に */if(g.bl){const L=stOrd('k'),n=L[(L.indexOf(STK(g))+1)%L.length];g.sp=n;g.spm=true;dtRows([g]);tapDone(stJ(n));return}
  /* v725: グループ=グループ字幕テンプレートを順に(太↔「太」は廃止) */if(g.grp){const L=stOrd(true),n=L[(L.indexOf(STK(g))+1)%L.length];rowsOf(g).forEach(x=>{x.sp=n;x.spm=true;delete x.fr});dtRows(rowsOf(g));tapDone(stJ(n));return}
  stSpNext(g);dtRows([g]);tapDone(stJ(STK(g)))}
/* v565: 真ん中のタップ=字幕テンプレートを一覧の順に(太の描き方は次へ行く前に「太」(枠付き)を挟む) */
function stSpNext(g){delete g.fr;const L=stOrd(g.bl?'k':g.grp);g.sp=L[(L.indexOf(STK(g))+1)%L.length];g.spm=true}
const ALN=['t','c','b'],ALT={t:'上揃え',c:'中央揃え',b:'下揃え'};
/* v792: 位置テンプレートの上下の揃え(v795: 余白があれば余白の中、無ければ画面の端が基準)。押すたびに 上→中央→下。その字幕(グループならまとめて)だけ */
function alOf(g){const p=g&&g.pz?stP(g):null;return g&&g.al||(p&&p.va)||'c'}
function tapAl(g){const p=g.pz?stP(g):null;if(!p){showFn('「位置」を設定した字幕テンプレートで使えます');return}
  const n=ALN[(ALN.indexOf(alOf(g))+1)%3];rowsOf(g).forEach(x=>{x.al=n});tapDone(ALT[n]);try{tzDraw()}catch(_){}}
function tapInv(g){const on=!g.inv;rowsOf(g).forEach(x=>{if(on)x.inv=true;else delete x.inv});tapDone(on?'白黒反転':'白黒もとに戻す')}
const ANS=['type','pop','slide','zoom','spin'],ANN={'':'動きなし',type:'タイプ',pop:'ポップ',slide:'スライド',zoom:'ズーム',spin:'回転'};
function tapAn(g){if(g.fr||g.grp||g.bl||SPK(g)==='b'){showFn('太字・枠には動きを付けられません');return}
  const i=g.anU?ANS.indexOf(g.an):-1,n=ANS[i+1];if(n){g.an=n;g.anU=1}else{g.an='';delete g.anU}tapDone(ANN[g.an||'']);if(g.an){const a=g.a;setTimeout(()=>{try{showAt(a+0.01)}catch(_){}},10)}}
function tapSeOld(g){/* v557: 使わない(字幕テンプレートの tapSe へ) */const L=SE.filter(x=>x.tap),C=(L.length?L:SE);if(!C.length){showFn('SEが登録されていません（⚙設定のSE）');return}
  const i=C.findIndex(x=>x.id===g.se),n=C[i+1];if(n){g.se=n.id;sePlay(n.id)}else delete g.se;tapDone(n?'♪ '+n.n:'SEなし')}
/* v552: 中色・外色(タップごとに 白→黄→赤→青→緑→黒→元の色) */
const COLS=[['白','#ffffff'],['黄','#ffe14d'],['赤','#ff4040'],['青','#3fa0ff'],['緑','#3ddc6a'],['黒','#000000']];
const colNext=(g,k)=>{const i=COLS.findIndex(c=>c[1]===g[k]),n=COLS[i+1];if(n)g[k]=n[1];else delete g[k];return n?n[0]:'元の色'};
function tapCol(g,k){const n=colNext(g,k);save();showOv(pos);showFn((k==='ci'?'中色: ':'外色: ')+n)}
/* ポップアップ(再生画面は隠さない。top=画面の上からの位置) */
function s4Pop(top,title){const old=document.getElementById('t_pop');if(old)old.remove();{const a=document.getElementById('t_stAr');if(a)a.remove()}const w=document.createElement('div');w.id='t_pop';top=Math.round(Math.max(0,top));
  w.className='ui';/* v564: 共通の見た目 */w.style.cssText='position:fixed;left:6px;right:6px;top:'+top+'px;z-index:800;max-height:calc(100vh - '+top+'px - 8px);overflow:auto;padding:4px 8px 8px;box-sizing:border-box';
  const h=document.createElement('div');h.className='ih';const tt=document.createElement('b');tt.textContent=title;
  const x=document.createElement('button');x.type='button';x.textContent='✕';x.setAttribute('aria-label','閉じる');x.style.width='40px';x.onclick=()=>w.remove();h.append(tt,x);w.appendChild(h);document.body.appendChild(w);/* v897: 再生画面だけ触れる。外をタップ=閉じる */window.gdHole&&gdHole(w,{holes:window.gdVid,close:()=>w.remove()});
  w.row=(lb,...els)=>{const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent=lb;r.append(l,...els);w.appendChild(r);return r};
  w.rng=(mn,mx,v,f)=>{const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=1;i.value=v;i.style.flex='1';const o=document.createElement('span');o.className='v';const sh=()=>{o.textContent=f(+i.value)};sh();i.addEventListener('input',sh);i._o=o;return i};
  w.sw=(c,f)=>{const b=document.createElement('button');b.type='button';b.style.cssText='min-width:52px;min-height:40px;border:2px solid var(--line);border-radius:8px';const p=v=>{b.style.background=v||'transparent';b.textContent=v?'':'元'};p(c);b.onclick=()=>p(f());return b};
  return w}
/* v552: 字幕ページを離れたらポップアップを閉じる */new MutationObserver(()=>{if(document.getElementById('s4').hidden){const w=document.getElementById('t_pop');if(w)w.remove();const a=document.getElementById('t_stAr');if(a)a.remove()}}).observe(document.getElementById('s4'),{attributes:true,attributeFilter:['hidden']});
/* 外枠: 波形の一番上とそろえて出す。外の線の太さ・色、影の濃さ・色 */
function popOut(g){const wf=$('wf');const w=s4Pop(wf?wf.getBoundingClientRect().top:200,'外枠（この字幕だけ）');const up=()=>{showOv(pos)};
  const sw=w.rng(0,30,g.cw!=null?g.cw:(g.co?6:0),v=>v+'px');sw.oninput=()=>{g.cw=+sw.value;up()};sw.onchange=()=>save();
  const sc=w.sw(g.co,()=>{colNext(g,'co');save();up();return g.co});w.row('外の線',sw,sw._o,sc);
  const sp=w.rng(0,100,g.chp!=null?g.chp:0,v=>v+'%');sp.oninput=()=>{g.chp=+sp.value;up()};sp.onchange=()=>save();
  const shc=w.sw(g.chc,()=>{colNext(g,'chc');save();up();return g.chc});w.row('影',sp,sp._o,shc);
  const rs=document.createElement('button');rs.type='button';rs.textContent='元に戻す';rs.style.cssText='width:100%;min-height:44px;margin-top:4px';
  rs.onclick=()=>{['cw','co','chp','chc'].forEach(k=>delete g[k]);save();up();w.remove();showFn('外枠を元に戻しました')};w.appendChild(rs)}
/* SEの設定: 波形の一番下とそろえて出す。SEを選ぶ・音量・エコー・波形(位置と鳴る長さ)・テンプレートに上書き/新規作成/決定 */
async function popSe(g,id0,sn){sn=sn||1;const K=sn>1?String(sn):'',F=seF(sn),gv=()=>sn>1?seV(g,sn):g;if(!SE.length){showFn('SEが登録されていません（⚙設定のSE）');return}
  /* v559: SE一覧の「調整」から開く(id0=そのSE) */let id=id0&&SE.some(x=>x.id===id0)?id0:g[F]&&SE.some(x=>x.id===g[F])?g[F]:((SE.find(x=>x.tap)||SE[0]).id),P=g[F]===id?seP(gv(),id):seP(null,id);
  const wf=$('wf'),w=s4Pop(wf?wf.getBoundingClientRect().top:200,'SEの調整');
  const sel=document.createElement('input');sel.type='text';sel.id='t_seSel';sel.style.cssText='min-height:40px;font-size:15px;max-width:60%;box-sizing:border-box;padding:0 8px';sel.value=(SE.find(x=>x.id===id)||{}).n||'';/* v937: 名前の欄(変えると保存した時にSE名が変わる) */
  const pl=document.createElement('button');pl.type='button';pl.textContent='▶ 試し聞き';pl.style.cssText='min-height:40px;margin-left:auto';
  {const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:6px';r.append(sel,pl);w.appendChild(r)}
  const vol=w.rng(0,2000,Math.round(P.v*100),v=>v+'%')/* v560: 500%まで→v899: 2000%まで */,ech=w.rng(0,100,Math.round(P.e*100),v=>v+'%');w.row('音量',vol,vol._o);w.row('エコー',ech,ech._o);
  {/* v990: ループ */const r=document.createElement('label');r.style.cssText='display:flex;align-items:center;gap:8px;padding:4px 2px;font-size:15px';const cb=document.createElement('input');cb.type='checkbox';cb.id='t_seLp';cb.style.cssText='width:22px;height:22px';cb.checked=!!P.p;const tx=document.createElement('span');tx.innerHTML='ループ <small style="font-size:12px;opacity:.75">入口〜出口を字幕が終わるまで繰り返す</small>';r.append(cb,tx);cb.onchange=()=>{P.p=cb.checked?1:0;lc.disabled=!P.p;draw()};w.appendChild(r);/* v1032: ループの回数(再生ヘッドに入れたSEは、この回数で止まる。初めは5回) */const lc=w.rng(1,20,P.c||5,v=>v+'回');lc.id='t_seLc';lc.disabled=!P.p;lc.oninput=()=>{P.c=+lc.value;lc._o.textContent=lc.value+'回';draw()};w.row('ループ回数',lc,lc._o)}
  vol.oninput=()=>{P.v=vol.value/100;vol._o.textContent=vol.value+'%';draw()};ech.oninput=()=>{P.e=ech.value/100;ech._o.textContent=ech.value+'%'};
  const cv=document.createElement('canvas');cv.id='t_seWf';cv.style.cssText='display:block;width:100%;height:90px;background:#111;border-radius:8px;touch-action:none;margin:6px 0';w.appendChild(cv);
  const nt=document.createElement('div');nt.style.cssText='font-size:12px;color:var(--muted);margin-bottom:6px';nt.textContent='薄い所=この字幕の声、濃い所=SE。SEの中をスワイプ=鳴る位置(字幕の頭より2秒前まで)、左の端=入口のトリム、右の端=出口のトリム';w.appendChild(nt);
  let buf=await seLoad(id);if(!wfPk)try{await wfData()}catch(e){}
  const Eof=()=>buf?(P.l>0?Math.min(P.l,buf.duration):buf.duration):0,Lof=()=>buf?Math.max(0.05,Eof()-(P.s||0)):0;/* v929: 鳴る長さ=出口-入口 */let fix=null;
  const span=()=>{if(fix)return fix;const a=g.a+Math.min(0,P.o,-0.5)/* v931: 前にも少し余白(前から鳴らす時は見える) */,end=Math.max(g.b,g.a+P.o+Lof());return{a,d:Math.max(0.2,end-a)}};
  function draw(){const dp=devicePixelRatio||1,W=cv.clientWidth||300,H=90;if(cv.width!==W*dp){cv.width=W*dp;cv.height=H*dp}const x=cv.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);
    const S=span(),X=t=>(t-S.a)/S.d*W,mid=H/2,CL=H*.36;/* v561: CL=音が割れる高さ(元の音の最大×音量がここを超えると割れる) */
    /* 字幕の部分(薄く) */x.fillStyle='rgba(255,255,255,.08)';x.fillRect(X(g.a),0,X(g.b)-X(g.a),H);
    if(wfPk){const bps=SR/160;x.fillStyle='rgba(255,255,255,.28)';for(let px=0;px<W;px++){const t=S.a+px/W*S.d;if(t>g.b)break;const v=wfPk[Math.floor(t*bps)]||0;const h=Math.max(1,v*CL);x.fillRect(px,mid-h,1,h*2)}}
    /* SE(濃く) */if(buf){const s0=g.a+P.o,L=Lof(),d=buf.getChannelData(0),sr=buf.sampleRate,x0=X(s0),x1=X(s0+L);x.fillStyle='rgba(255,140,40,.18)';x.fillRect(x0,0,x1-x0,H);
      x.fillStyle='#ff8c28';for(let px=Math.max(0,Math.floor(x0));px<Math.min(W,x1);px++){const t0=(P.s||0)+(px-x0)/(x1-x0)*L,t1=(P.s||0)+(px+1-x0)/(x1-x0)*L;let m=0;for(let i=Math.floor(t0*sr),e=Math.min(d.length,Math.floor(t1*sr));i<e;i+=8){const v=Math.abs(d[i]);if(v>m)m=v}const a=m*P.v,h=Math.max(1,Math.min(mid,a*CL));/* v561: 音量に合わせて縦も大きく。割れる所は赤 */x.fillStyle=a>1?'#ff3030':'#ff8c28';x.fillRect(px,mid-h,1,h*2)}
      x.fillStyle='#fff';x.fillRect(Math.max(0,x1-2),0,4,H);x.fillRect(Math.max(0,x0-2),0,4,H)/* v929: 入口の端 */
      /* v990: ループ=字幕の終わりまで繰り返す所(薄いオレンジ) */if(P.p&&X(g.b)>x1){x.fillStyle='rgba(255,140,40,.35)';x.fillRect(x1+2,0,X(g.b)-x1-2,H);x.fillStyle='#fff';x.font='11px sans-serif';x.fillText('🔁 ループ',x1+6,12)}}
    /* v561: これ以上は音が割れる線(赤い横棒) */x.fillStyle='#ff3030';x.fillRect(0,Math.round(mid-CL)-1,W,2);x.fillRect(0,Math.round(mid+CL)-1,W,2);x.font='10px sans-serif';x.fillText('これ以上は音割れ',4,Math.max(10,mid-CL-3))}
  draw();setTimeout(draw,60);
  /* 波形のスワイプ: 右の端=長さ、それ以外=位置 */
  {let dg=null;cv.addEventListener('pointerdown',e=>{if(!buf)return;const r=cv.getBoundingClientRect(),S=span(),x1=(g.a+P.o+Lof()-S.a)/S.d*r.width,px=e.clientX-r.left,x0=(g.a+P.o-S.a)/S.d*r.width;fix=S;dg={x:e.clientX,mode:Math.abs(px-x1)<18?'len':Math.abs(px-x0)<18?'in':'pos',o:P.o,l:Eof(),s:P.s||0,W:r.width};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
   cv.addEventListener('pointermove',e=>{if(!dg)return;const dt=(e.clientX-dg.x)/dg.W*fix.d;if(dg.mode==='pos')P.o=Math.max(-2,Math.min(30,+(dg.o+dt).toFixed(3)));else if(dg.mode==='in'){/* v929: 入口を詰めても後ろの音は同じ所で鳴る */const d2=Math.max(-dg.s,-2-dg.o,Math.min(dg.l-dg.s-0.1,dt));P.s=+(dg.s+d2).toFixed(3);P.o=+(dg.o+d2).toFixed(3);if(!P.l)P.l=+dg.l.toFixed(3)}else P.l=Math.max((P.s||0)+0.1,Math.min(buf.duration,+(dg.l+dt).toFixed(3)));draw()});
   const end=()=>{if(!dg)return;dg=null;fix=null;draw()};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end)}
  /* v939: 試し聞き=いまのクリップの2秒前から、画面も一緒に再生(字幕が出るタイミングとSEを合わせられる)。調整中の値だけを一時的にこの字幕へ入れて、終わったら元に戻す */
  let tmp=null;const tk=SEK.map(k=>k+K).concat([F]);
  const undoTmp=()=>{if(!tmp)return;tk.forEach(k=>{if(tmp[k]===undefined)delete g[k];else g[k]=tmp[k]});tmp=null};
  const endPrev=()=>{try{stopPlay()}catch(_){}undoTmp();pl.textContent='▶ 試し聞き'};
  pl.onclick=()=>{if(!buf)return;if(tmp){endPrev();showAt(Math.max(0,g.a-2));return}
    tmp={};tk.forEach(k=>{tmp[k]=g[k]});g[F]=id;g['sev'+K]=P.v;g['see'+K]=P.e;g['seo'+K]=P.o;g['sel'+K]=P.l;if(P.s)g['ses'+K]=P.s;else delete g['ses'+K];if(P.p)g['sep'+K]=1;else delete g['sep'+K];g['sec'+K]=P.c;
    const a0=Math.max(0,g.a-2),b0=Math.min(VD,Math.max(g.b,g.a+P.o+Lof())+0.8);pl.textContent='■ 止める';
    try{stopPlay();vplay(a0,b0,t=>{showOv(t);drawWf(t)},()=>{endPrev();showAt(Math.max(0,g.a-2));showOv();drawWf()})}catch(e){endPrev()}};
  {const mo=new MutationObserver(()=>{if(!w.isConnected){mo.disconnect();if(tmp){try{stopPlay()}catch(_){}undoTmp()}}});mo.observe(document.body,{childList:true,subtree:true})}
  const tpl=()=>SE.find(x=>x.id===id),clr=()=>{SEK.forEach(k=>delete g[k+K])};
  /* v937: 保存して閉じる=このSEの設定(音量・エコー・位置・トリム・名前)をSEに保存して一覧へ。✕=保存しないで一覧へ */
  {const sv=document.createElement('button');sv.type='button';sv.id='t_seBk';sv.className='tbig';sv.textContent='保存して閉じる';sv.style.cssText='width:100%;min-height:48px;margin-top:8px';
   sv.onclick=async()=>{endPrev();const t=tpl();if(t){t.v=P.v;t.e=P.e;t.o=P.o;t.l=P.l;if(P.s)t.s=P.s;else delete t.s;if(P.p)t.p=1;else delete t.p;t.c=P.c||5;const n=sel.value.trim();if(n)t.n=n;await kv('se|list',SE);try{seDraw()}catch(_){}}if(g[F]===id)clr();save();showOv(pos);popSeT(g,sn)};w.appendChild(sv)}
  {const hx=w.querySelector('.ih button');if(hx)hx.onclick=()=>{endPrev();popSeT(g,sn)}}}
/* v554: 字幕テンプレート①。字幕1〜3(=き/奥/太 の g.sp)ごとに、タップで回すフォントと位置の一覧を持つ。
   localStorage 'stpl' = {v:1,fn:{フォントk:名前},m:{n:'字幕1',font:[k…],pos:[位置]},f:{…},b:{…}}。
   v556: 位置 = {id,n,x,y,s(指で動かした位置と大きさ),vt:'v'|'h'(縦文字/横文字),ha:'l'|'c'|'r',va:'t'|'c'|'b'(揃え),lsp(文字の間隔 em),lhm(行の間隔 倍),ar:{l,t,r,b}(余白=文字が入る範囲。画面の割合)|null}。
   字幕データ側は g.fk(フォント)・g.ox/oy/osc・g.pz(使っている位置のid)。位置を使っている字幕は、描くたびに位置テンプレートの中身を読む(編集がすぐ全部に効く)。
   ②SE ③スタイル ④字幕 も同じ入れ物(各字幕テンプレートの下)に足していく。仕様の原文: docs/handover/I_字幕テンプレート仕様.md */
const STN={m:'字幕1',f:'字幕2',b:'字幕3'},STJ={m:'き',f:'奥',b:'太'};var STC=null;
function stAll(){if(STC)return STC;let o=null;try{o=JSON.parse(localStorage.getItem('stpl')||'null')}catch(e){}if(!o||typeof o!=='object')o={v:1};
  if(!o.fn||typeof o.fn!=='object')o.fn={};
  if(!o.fdr||typeof o.fdr!=='object'||Array.isArray(o.fdr))o.fdr={};/* v739: フォルダ */
  /* v745: 最初だけ、字幕に「基本字幕」「テロップ」「特殊字幕」のフォルダを作る(消したら作り直さない) */if(!o.fdr0){const L=o.fdr.n=Array.isArray(o.fdr.n)?o.fdr.n:[];['基本字幕','テロップ','特殊字幕'].forEach(f=>{if(!L.includes(f))L.push(f)});o.fdr0=1}
  if(!Array.isArray(o.cp))o.cp=[];/* v568: 自分で作った箇条書きパネル */
  /* v565: ④字幕テンプレートの一覧 o.ord(並び順)。最初は 字幕1〜3(=き/奥/太)。追加は 't'+…(まっさら)、削除もできる(最後の1つは消せない) */
  if(!Array.isArray(o.ord)||!o.ord.length)o.ord=['m','f','b'];o.ord=[...new Set(o.ord.filter(k=>typeof k==='string'&&k&&k!=='v'&&k!=='fn'&&k!=='ord'&&k!=='cp'))];if(!o.ord.length)o.ord=['m'];
  for(const k of o.ord){const t=o[k]=o[k]&&typeof o[k]==='object'?o[k]:{};if(typeof t.n!=='string'||!t.n)t.n=STN[k]||'字幕';if(!t.kd)t.kd=STN[k]?k:'m';
    if(!Array.isArray(t.font))t.font=FONTS.filter(f=>!f.u).map(f=>f.k);if(!Array.isArray(t.pos))t.pos=[];if(!Array.isArray(t.sty))t.sty=[]/* v562 */}
  /* v725: グループ字幕専用のテンプレート(g:true・描き方は太)。v875で廃止(一覧は1つ) */
  if(!o.one1&&!o.ord.some(k=>o[k].g)){let id='g';while(o[id])id+='g';const src=o.b||o[o.ord[0]];let c={};try{c=JSON.parse(JSON.stringify(src||{}))}catch(_){}
    delete c.n;delete c.lp;o[id]=Object.assign(c,{n:'グループ1',kd:'b',g:true});if(!Array.isArray(o[id].font))o[id].font=FONTS.filter(f=>!f.u).map(f=>f.k);if(!Array.isArray(o[id].pos))o[id].pos=[];if(!Array.isArray(o[id].sty))o[id].sty=[];o.ord.push(id)}
  /* v872: グループにも最初だけ「グループ1・2・3」のフォルダを作る(画面の左の3つのボタン)。フォルダの無い今のグループ用は「グループ1」へ */if(!o.one1&&!o.fdrg0){const L=Array.isArray(o.fdr.g)?o.fdr.g:[],N=['グループ1','グループ2','グループ3'];o.fdr.g=[...N,...L.filter(f=>!N.includes(f))];o.fdrg0=1;(o.ord||[]).forEach(k=>{const t=o[k];if(t&&typeof t==='object'&&t.g&&!t.fd)t.fd='グループ1'})}
  /* v875: テンプレートの一覧を1つに。グループ用・空白用のテンプレートは消す(グループと空白文字も同じ一覧のテンプレートを使う)。フォルダも字幕の1つだけ */
  if(!o.one1){const del=o.ord.filter(k=>o[k]&&(o[k].g||o[k].bk));del.forEach(k=>delete o[k]);o.ord=o.ord.filter(k=>!del.includes(k));if(o.fdr){delete o.fdr.g;delete o.fdr.k}['dgp','dbk','gnx','bnx'].forEach(z=>delete o[z]);if(o.dsp&&!o.ord.includes(o.dsp))delete o.dsp;o.one1=1}
  if(!o.ord.some(k=>!o[k].g&&!o[k].bk)){o.m={n:'字幕1',kd:'m',font:FONTS.filter(f=>!f.u).map(f=>f.k),pos:[],sty:[]};o.ord.unshift('m')}
  /* v735: 空白文字専用のテンプレート(bk:true)。無ければ「空白1」を作る。普通の字幕・グループとは別の一覧 */
  if(!o.one1&&!o.ord.some(k=>o[k].bk)){let id='bk';while(o[id])id+='k';o[id]={n:'空白1',kd:'m',bk:true,font:FONTS.filter(f=>!f.u).map(f=>f.k),pos:[],sty:[]};o.ord.push(id)}
  return STC=o}
/* v725: グループの字幕か普通の字幕かで、使える字幕テンプレートの一覧を分ける */
const stKd=t=>t.bk?'k':t.g?'g':'n';/* v735: 字幕の種類(n=普通 g=グループ k=空白) */const gKd=g=>g&&g.bl?'k':g&&g.grp?'g':'n';
function stOrd(){const o=stAll();return o.ord.filter(k=>o[k]&&typeof o[k]==='object')}/* v875: 一覧は1つ(字幕・グループ・空白文字で同じ) */
/* v565: STK=この字幕が使う字幕テンプレートのid(g.sp)。SPK=描き方(m=き f=奥 b=太。太字の種類 bs を選んだテンプレートは太) */
function STK(g){const L=stOrd(),s=g&&g.sp||(g&&(g.grp||g.bl)?null:'m');return L.includes(s)?s:L[0]}
/* 字幕の一覧の印: 字幕テンプレートの名前の頭3文字(v566) */
const stSpL=g=>[...stJ(STK(g))].slice(0,3).join('');
const stJ=k=>{const t=stAll()[k];return t&&t.n||STN[k]||'字幕'};/* v566: き/奥/太 の呼び名は使わず、字幕テンプレートの名前だけ */
const stBs=g=>g.bs;/* v567: 字幕テンプレートの太字の種類は廃止 */
/* v567: 箇条書きパネル(「太」の枠を字幕テンプレートで選ぶ)。T.lp={on,ex:0〜3(今の4種)|'i'(画像),img,sl(角の大きさ%),bw(枠の太さ 0.1em),c(文字の色)} */
const LPD={on:0,ex:0,img:'',sl:30,bw:12,c:'#ffffff'};
/* v568: 自分で作る箇条書きパネル(stpl.cp=[{id,n,…CPD}])。T.lp.ex='c'・T.lp.cp=id。初めからある4種類は「編集」で CPP の写しを作る */
const CPD={n:'パネル',ot:'c',oc:'#0d0d0d',oo:90,or:12,olw:0,olc:'#ffffff',osho:50,ofr:0,oimg:'',osl:30,obw:12,opd:100,
  hd:1,hc:'#ffffff',hs:112,ha:'c',hl:'u',hlc:'#ffffff',hf:'',ib:0,ic:'#ffffff',io:60,ir:15,ilw:0,ilc:'#ffffff',isho:0,igp:30,ipd:100,
  mk:'◆',mkc:'#ffffff',tf:'',tc:'#ffffff',ts:100,lh:130,sz:100,ta:'l',px:74,py:58,op:95};/* v569: 置き方は廃止(位置は指で動かす)。sz=全体の大きさ(自動の大きさを基準に増減)・ta=行の揃え */
const CPP=[{n:'ウイスキーラベル',oc:'#0d0d0d',oo:100,or:12,olw:6,olc:'#e9e4d8',osho:60,hc:'#f3efe6',hs:112,hl:'u',hlc:'#e9e4d8',hf:'mincho',mk:'❖',mkc:'#e9e4d8',tf:'mincho',tc:'#f3efe6'},
  {n:'アンティーク地図',oc:'#f0dfb8',oo:85,or:4,osho:40,hc:'#2a1a0a',hs:90,hl:'b',hlc:'#6b4a26',hf:'mincho',mk:'･',mkc:'#6b3f17',tf:'mincho',tc:'#2a1a0a'},
  {n:'黒板',oc:'#28402f',oo:100,or:6,olw:34,olc:'#7b4a26',osho:50,hc:'#ffe36e',hs:104,hl:'u',hlc:'#ffe36e',hf:'yusei',mk:'・',mkc:'#ff9fb0',tf:'yusei',tc:'#f6f6f0'},
  {n:'ホワイトボード',oc:'#ffffff',oo:100,or:12,olw:22,olc:'#b9c0c7',osho:40,hc:'#1f4fbf',hs:104,hl:'n',hf:'yusei',mk:'●',mkc:'#d93025',tf:'yusei',tc:'#1d2433'}];
const CPF=[['','ゴシック'],['mincho','明朝'],...FONTS.filter(f=>!f.u).map(f=>[f.k,f.n])];
const cpFam=k=>k==='mincho'?'"Shippori Mincho",serif':k&&window.PFAM&&window.PFAM[k]||'sans-serif';
const cpOf=id=>{const L=stAll().cp;const c=Array.isArray(L)&&L.find(z=>z.id===id);if(!c)return null;Object.keys(CPD).forEach(q=>{if(c[q]===undefined)c[q]=CPD[q]});return c};
/* 組み立てたパネル(o>.in>.hd,.it(b,span))に見た目を付ける。画面・専用ページの見本・書き出しで同じ */
function cpStyle(o,inn,C){const em=v=>(v/100).toFixed(3)+'em',sh=a=>a>0?'0 .15em .5em '+syRGBA('#000000',a/100):'none';
  o.style.fontFamily=cpFam(C.tf);o.style.color=C.tc;o.style.opacity=String(C.ofr>0?1:Math.max(.1,(+C.op||95)/100));o._cpFr=null;
  inn.style.cssText='';const pd=(+C.opd||0)/100;
  if(C.ot==='i'&&lpUrl(C.oimg)){const u=lpUrl(C.oimg),sl=Math.max(1,Math.min(49,+C.osl||30)),bw=Math.max(.1,(+C.obw||12)/10);inn.style.border=bw+'em solid transparent';inn.style.borderImage='url("'+u+'") '+sl+'% fill / '+bw+'em stretch';inn._nine={u,sl:sl/100};tlImg(u)}
  else{inn._nine=null;inn.style.background=syRGBA(C.oc,(+C.oo)/100);if(+C.olw>0)inn.style.border=em(+C.olw)+' solid '+C.olc;inn.style.borderRadius=em(+C.or);inn.style.boxShadow=sh(+C.osho)}
  inn.style.padding=(.45*pd).toFixed(3)+'em '+(.9*pd).toFixed(3)+'em '+(.55*pd).toFixed(3)+'em';inn.style.position='relative';
  if(+C.ofr>0){const b=(+C.ofr/10).toFixed(2)+'em';inn.style.backdropFilter=inn.style.webkitBackdropFilter='blur('+b+')';o._cpFr={el:inn,b:+C.ofr/10}}
  const hd=inn.querySelector('.hd');if(hd){hd.style.display=C.hd?'':'none';hd.style.color=C.hc;hd.style.fontSize=em(+C.hs);hd.style.textAlign=C.ha==='l'?'left':C.ha==='r'?'right':'center';hd.style.fontFamily=cpFam(C.hf||C.tf);hd.style.fontWeight='700';hd.style.marginBottom='.35em';
    const ln='.06em solid '+C.hlc;hd.style.borderBottom=C.hl==='u'||C.hl==='b'?ln:'none';hd.style.borderTop=C.hl==='b'?ln:'none';hd.style.padding='.08em .2em .15em'}
  [...inn.querySelectorAll('.it')].forEach((d,i)=>{d.style.fontSize=em(+C.ts);d.style.lineHeight=String((+C.lh||130)/100);d.style.color=C.tc;d.style.marginTop=i?em(+C.igp):'0';d.style.justifyContent=C.ta==='r'?'flex-end':C.ta==='c'?'center':'flex-start';
    if(C.ib){const ip=(+C.ipd||0)/100;d.style.background=syRGBA(C.ic,(+C.io)/100);d.style.borderRadius=em(+C.ir);d.style.border=+C.ilw>0?em(+C.ilw)+' solid '+C.ilc:'none';d.style.boxShadow=sh(+C.isho);d.style.padding=(.25*ip).toFixed(3)+'em '+(.6*ip).toFixed(3)+'em'}
    else{d.style.background='none';d.style.border='none';d.style.boxShadow='none';d.style.padding='0'}
    const b=d.querySelector('b');if(b){b.textContent=C.mk==='n'?(i+1)+'.':C.mk;b.style.color=C.mkc;b.style.fontSize='.7em';b.style.display=C.mk?'':'none'}})}
let STFOP;/* v767: 開いているフォルダ(KK|名前)は1つだけ(アコーディオンのルール)。最初は今の字幕のテンプレートが入っているフォルダ */
const stLp=g=>{if(!g||g.bl)return null;const T=stAll()[STK(g)];return T&&T.lp&&T.lp.on?T.lp:null};
const stFr=g=>!!(g&&stLp(g));
function stSave(o){STC=o;try{localStorage.setItem('stpl',JSON.stringify(o))}catch(e){}}
window.addEventListener('storage',e=>{if(e.key==='stpl')STC=null});
/* この字幕が使っている位置テンプレート(無ければ null) */
/* v792: 画面の「揃え」ボタン(g.al=t/c/b)で、字幕ごとに位置テンプレートの上下の揃えを上書き。描く所だけで使う(コピーを返す) */
/* v868: グループのテンプレートは、行数(2〜5)ごとに大きさ・位置を決められる(T.gl={'2':{x,y,s},...})。編集中の見本(g._gsm)は画面で動かしている値をそのまま使う */
function grpPB0(e,id,n){const r={id:id,n:n,x:e.x||0,y:e.y||0,s:e.s||1,fit:e.fit!==false,ha:e.ha||'c',va:e.va||'c',lsp:e.lsp||0,lhm:e.lhm||1,ar:e.ar||null};if(e.vt)r.vt=e.vt;return r}
/* v874: 行数ごとに、縦横・揃え・間隔・余白も決められる(T.gl[n]={x,y,s,vt,ha,va,lsp,lhm,ar,fit})。見本は編集中の値(__gsm.set)と、画面で動かした位置を使う */
const glOn=()=>{const e=document.getElementById('t_sbGl');return !!(e&&e.offsetParent&&document.querySelector('#t_pop.stTpl'))};
function grpPB(g,all){if(g&&g._gsm){const gs=window.__gsm;return gs&&gs.set?grpPB0({...gs.set,x:g.ox||0,y:g.oy||0,s:g.osc||1},'gl0','見本'):null}if(!g||!all||all.length<2)return null;/* v927: 保存の前からあるグループは写した配置 */if(g.glf)return g.glf.none?null:grpPB0(g.glf,'glf',all.length);const T=stAll()[STK(g)];if(!T||!T.gl)return null;const n=Math.max(2,Math.min(5,all.length)),e=T.gl[n];if(!e)return null;return grpPB0(e,'gl'+n,n+'行')}
/* v875: 1行(普通の字幕)の位置を編集中は、編集中の値で見せる */
function stPv1(g){const po=window.__gpo;if(po&&g&&!g.grp&&po.k===STK(g)&&glOn())return grpPB0({...po.set,x:g.ox||0,y:g.oy||0,s:g.osc||1},'gl1','1行');return stPv(g)}
function stPv(g){const p=stP(g);return p&&g&&g.al?{...p,va:g.al}:p}
function stP(g){if(!g||!g.pz)return null;const T=stAll()[STK(g)];return T&&T.pos.find(p=>p.id===g.pz)||null}
/* 名前(ボタンと見分けが付くよう点線の下線＋✏️。タップで名前を変える) */
function stName(txt,onSet,onTap){const s=document.createElement('span');s.className='stNm';s.setAttribute('role','button');s.tabIndex=0;
  s.style.cssText='text-decoration:underline;text-decoration-style:dotted;text-underline-offset:4px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;padding:6px 2px';
  const put=t=>{s.textContent=t+' ✏️';s.dataset.n=t};put(txt);const ren=()=>stAskName(s.dataset.n,n=>{onSet(n);put(n)});
  /* v710: onTap があれば タップ=使う(赤い枠が移る)・ダブルタップ=名前の変更 */
  let tm=0;s.onclick=e=>{e.stopPropagation();if(!onTap){ren();return}if(tm){clearTimeout(tm);tm=0;ren();return}tm=setTimeout(()=>{tm=0;onTap()},280)};return s}
/* 行の空いたところのタップ=使う(ボタン・□デフォルト・名前は除く) */
const stTapRow=(r,f)=>{r.style.cursor='pointer';r.addEventListener('click',e=>{if(e.target.closest('button,label,input,.stNm'))return;f()})};
function stAskName(v,fn){sheet((b,close)=>{const h=document.createElement('h2');h.textContent='名前を変える';const i=document.createElement('input');i.type='text';i.id='t_stNm';i.value=v;i.style.cssText='width:100%;font-size:16px;padding:10px;box-sizing:border-box';
  const w=document.createElement('div');w.className='two';const n=document.createElement('button');n.className='no';n.textContent='やめる';n.onclick=close;const y=document.createElement('button');y.textContent='保存';y.onclick=()=>{const t=i.value.trim().slice(0,30);close();if(t)fn(t)};
  w.append(n,y);b.append(h,i,w);setTimeout(()=>{try{i.focus();i.select()}catch(_){}},50)})}
const stBtn=(t,f,css)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText=css||'';b.onclick=f;return b};
/* ポップアップ: 見出し=「位置（き）」。閉じるは一番下の ❌ */
/* v807: 文字数の確認用サンプル: サンプルテキスト9012345678901 のように、n文字目の数字(10の位は省く)を並べて長さが分かる */
const smpTxt=n=>{n=Math.max(1,+n||21);const b=[...'サンプルテキスト'];let o='';for(let i=1;i<=n;i++)o+=i<=b.length?b[i-1]:String(i%10);return o};window.smpTxt=smpTxt;
/* v812: 字幕テンプレートの編集中は、画面の字幕を「サンプルテキスト9012…」(1行の文字数ぶん)に差し替えて見せる(元の字幕は書き換えない) */
let dmGo=null;const dmG=()=>{if(!dmGo)dmGo={a:0,b:1,t:'',sp:(()=>{try{return DSP()}catch(_){return undefined}})(),_dm:1};return dmGo};
const smpG=g=>{try{for(const id of ['t_syBxTpB','t_syTpB']){const tb=document.getElementById(id);if(tb&&!tb.hidden&&tb.offsetParent){/* v1005: 文字は実際の字幕・見た目は編集中のテンプレート(詳細設定のスタイル・枠も見える) */const pp=document.querySelector('#t_pop.stTpl'),k1=pp&&pp.edK;if(!k1||k1===STK(g)||!stAll()[k1]||g.bl||g.grp)return g;return new Proxy(g,{get:(o,k)=>k==='__real'?o:k==='sp'?k1:o[k]})}}/* v1003: スタイルのテンプレートも *//* v993: スタイルの枠のテンプレートを開いている間は実際の字幕で見せる */const pop=document.querySelector('#t_pop.stTpl'),kk=pop&&pop.edK||STK(g),T=stAll()[kk];if(!T||T.bk||T.g||g.bl||g.grp)return g;const ov={t:smpTxt(genGet().mc),br:undefined,cs:undefined,w:undefined,words:undefined,en:undefined,sp:kk};
    /* v815: 編集中のテンプレートの位置・大きさで見せる(字幕ごとに動かした分は使わない)。位置を決める間だけは動かしている分を見せる */
    if(!document.body.classList.contains('stPosOn')){const p=Array.isArray(T.pos)&&T.dpz&&T.pos.find(z=>z.id===T.dpz);ov.pz=p?p.id:undefined;ov.ox=ov.oy=ov.osc=ov.al=ov.vt=undefined}return new Proxy(g,{get:(o,k)=>k==='__real'?o:k in ov?ov[k]:o[k]})}catch(_){return g}};
function stPop(g,what){const k0=STK(g),wf=$('wf'),w=s4Pop(wf?wf.getBoundingClientRect().top:200,'');w.classList.add('stTpl');setTimeout(()=>{try{showOv(pos)}catch(_){}},0);{document.documentElement.classList.add('s4lock');/* v871: テンプレートを登録している間は後ろのページが動かないように */const mo=new MutationObserver(()=>{if(!w.isConnected){mo.disconnect();document.documentElement.classList.remove('s4lock');try{showOv(pos)}catch(_){}}});mo.observe(document.body,{childList:true})}const hd=w.querySelector('b');hd.textContent=what;/* v959: （不穏）などのテンプレート名は出さない */
  const hx=w.querySelector('button[aria-label=閉じる]');if(hx)hx.remove();w.k0=k0;w.body=document.createElement('div');w.appendChild(w.body);
  w.foot=(...bs)=>{const f=document.createElement('div');f.className='ft';
    /* v744: どの窓も同じ操作。触ったらすぐ保存・「↶ 元に戻す」=開いた時に戻す・❌=そのまま閉じる */
    /* v921: SEの窓は「元に戻す」なし・❌の代わりに「保存して閉じる」 */const SEw=w.dataset.kind==='se'||w.dataset.kind==='sf'||w.dataset.kind==='sty'||w.dataset.kind==='col'||w.dataset.kind==='efl'||w.dataset.kind==='txr'||w.dataset.kind==='mv';/* v953: スタイルも *//* v952: ボタンの字幕テンプレート一覧もSEと同じ */
    if(w.snap&&!SEw){const un=stBtn('↶ 元に戻す',()=>{stArOff();stUndo(w);stSnap(w);if(w.redo)w.redo();showFn('元に戻しました')},'');un.id='t_stUn';bs=[...bs,un]}
    f.style.gridTemplateColumns=bs.map(()=>'1fr').join(' ')+(SEw?' 1fr':' 52px');
    const x=stBtn('❌',()=>{stArOff();if(w.snap){stSave(stAll());try{save()}catch(_){}if(w.uh&&UH.length>w.uh+1)UH.splice(w.uh,UH.length-w.uh-1)}w.remove()},'');x.setAttribute('aria-label','閉じる');if(SEw){x.textContent='保存して閉じる';x.id='t_seSv'}f.append(...bs,x);w.appendChild(f);return f};return w}
/* v708: フォント・位置・スタイルのポップアップは「保存」と「❌」。開いた時の中身を覚えておき、❌=元に戻して閉じる・保存=そのまま閉じる */
const STGK=['sy','cc','pz','fk','fnt','ox','oy','osc','txr','mv','mvc','mvF','mvd'];/* v980: ムーブ *//* v965: テクスチャ */
function stSnap(w){/* v723: 開いた時の履歴の数。❌=その間の履歴を消す・保存=1つにまとめる */w.uh=UH.length;w.snap={o:JSON.stringify(stAll()),L:(cur&&cur.list||[]).map(q=>[q,STGK.map(k=>q[k])])}}
function stUndo(w){const s=w.snap;if(!s)return;if(w.uh)UH.length=Math.max(1,Math.min(UH.length,w.uh));stSave(JSON.parse(s.o));s.L.forEach(([q,v])=>STGK.forEach((k,i)=>{if(v[i]===undefined)delete q[k];else q[k]=v[i]}));try{save()}catch(_){}try{showOv(pos)}catch(_){}}
/* v790: 編集の窓の下の段=やめる(開いた時に戻して一覧へ)・初期設定に戻す(窓は開いたまま・何も設定していない状態)・保存(残して一覧へ)。↺は1つ前に戻る専用なので、ここには置かない */
function stTake(){return{uh:UH.length,o:JSON.stringify(stAll()),L:(cur&&cur.list||[]).map(q=>[q,STGK.map(k=>q[k])])}}
function stPut(s){if(s.uh)UH.length=Math.max(1,Math.min(UH.length,s.uh));stSave(JSON.parse(s.o));s.L.forEach(([q,v])=>STGK.forEach((k,i)=>{if(v[i]===undefined)delete q[k];else q[k]=v[i]}));try{save()}catch(_){}try{showOv(pos)}catch(_){}}
/* 質問の窓(はい/いいえ) */
function stYN(msg,fn){sheet((b,close)=>{const p=document.createElement('p');p.style.cssText='color:var(--fg);font-size:15px;white-space:pre-wrap';p.textContent=msg;const w=document.createElement('div');w.className='two';
  const n=document.createElement('button');n.className='no';n.id='t_ynN';n.textContent='いいえ';n.onclick=close;const y=document.createElement('button');y.id='t_ynY';y.textContent='はい';y.onclick=()=>{close();fn()};w.append(n,y);b.append(p,w)})}
function stEnter(w,key){if(w.entK!==key){w.entK=key;w.ent=stTake()}}
function stEdFoot(w,back,reset,redraw){const f=document.createElement('div');f.className='ft';f.style.gridTemplateColumns='1fr 1.5fr 1fr';if(w.classList&&w.classList.contains('stPx'))f.style.cssText+=';display:grid;gap:6px;margin-top:6px';
  const out=()=>{stArOff();w.ent=null;w.entK=null;back()};
  const no=stBtn('やめる',()=>{if(w.ent)stPut(w.ent);out()},'');no.className='no';no.id='t_edNo';
  const rs=stBtn('初期設定に戻す',()=>stYN('初期設定に戻しますか？\n（「保存」を押すまでは「やめる」で元に戻せます）',()=>{stArOff();reset();stSave(stAll());try{showOv(pos)}catch(_){}redraw();showFn('初期設定に戻しました')}),'');rs.id='t_edRs';
  const ok=stBtn('保存',()=>{const e=w.ent,chg=!!e&&e.o!==JSON.stringify(stAll());stSave(stAll());try{save()}catch(_){}if(e&&e.uh&&UH.length>e.uh+1)UH.splice(e.uh,UH.length-e.uh-1);out();if(chg)showFn('設定内容が保存されました')},'');ok.className='primary';ok.id='t_edOk';
  f.append(no,rs,ok);w.appendChild(f);return f}
/* v708: □デフォルト(字幕を作った時に最初に使うもの)。字幕テンプレートごとに dsy(スタイル)・dpz(位置)・dfk(フォント)=id。無し=元の */
const STDK={sty:'dsy',pos:'dpz',font:'dfk',se:'dse'};/* v711: SEも */
function stDefBox(k0,kind,id,redraw){const K=STDK[kind],l=document.createElement('label');l.className='stDf';l.style.cssText='display:flex;align-items:center;gap:3px;font-size:11px;flex:none;white-space:nowrap;cursor:pointer';
  const c=document.createElement('input');c.type='checkbox';c.style.cssText='width:20px;height:20px;margin:0';c.checked=(stAll()[k0][K]||'')===id;c.setAttribute('aria-label','デフォルト');
  c.onchange=()=>{const o=stAll();if(c.checked&&id)o[k0][K]=id;else delete o[k0][K];stSave(o);redraw()};l.onclick=e=>e.stopPropagation();l.append(c,'デフォルト');return l}
/* v893: □デフォルトは廃止。一覧の行を長押し(0.45秒)して上下に動かす=順番を変える。ボタンで呼ぶ時は上から順に回す。
   v895: 「元のスタイル」の行は廃止。新しい字幕には一番上のスタイルが入る。SEは新しい字幕には入れない。前のデフォルト(dsy/dse)は一番上へ移す */
const styMig=T=>{if(!T||!Array.isArray(T.sty))return T;if('dsy' in T){const id=T.dsy;delete T.dsy;const i=T.sty.findIndex(z=>z.id===id);if(id&&i>=0){T.sty.unshift(...T.sty.splice(i,1));T.oi=1}else T.oi=0}
  /* v897: 「元のスタイル」は全部廃止。編集してあった元のスタイル(T.os)は普通のスタイル「前の元のスタイル」として元の行の位置に残す */
  if(T.os||'osh' in T||'oi' in T){if(T.os&&!T.osh&&!T.sty.some(z=>z.id==='yos'))T.sty.splice(Math.max(0,Math.min(T.sty.length,+T.oi||0)),0,{...T.os,id:'yos',n:'前の元のスタイル'});delete T.os;delete T.osh;delete T.oi}return T};
const styC=(T,n)=>{styMig(T);return syA(T,n).map(p=>p.id)};
/* v965: スタイルのボタン2〜8は、それぞれ別の一覧(字幕テンプレートごとに T.sty2〜T.sty8)。1つ目は今まで通り T.sty */
const syF=n=>n>1?'sty'+n:'sty';function syA(T,n){if(!T)return[];const f=syF(n);if(!Array.isArray(T[f]))T[f]=[];return T[f]}
const seMig=T=>{if(T&&'dse' in T){const id=T.dse;delete T.dse;const s=T.se=seTFix(T.se)||seTDef(),i=s.ids.indexOf(id);if(i>0)s.ids.unshift(...s.ids.splice(i,1))}return T};
const lsHint=t=>{const h=document.createElement('div');h.className='lsHint';h.style.cssText='font-size:11px;color:var(--muted);margin:2px 0 4px';h.textContent=t||'長押しして上下に動かすと順番を変えられます（ボタンでは上から順に回ります）';return h};
/* 「元の〜」の行(登録なし)。押すとこの字幕を元に戻す */
function stOrig(t,on,f,k0,kind,redraw){const r=stRow(on);r.classList.add('stOrg');r.style.cursor='pointer';const s=document.createElement('span');s.textContent=t;s.style.cssText='flex:1;padding:6px 2px';
  r.append(s);r.onclick=f;return r}
/* v747: 一括適用は廃止 */
/* 字幕を作った時: デフォルトにしたフォント・位置・スタイルを入れる */
/* v927: 「設定保存」= 画面で動かした位置・大きさ・回転を、その字幕の字幕テンプレートに保存。次にそのテンプレートを使う字幕から効く(もう置いてある字幕は変わらない)
   1行(と箇条書き)=T.svo{ox,oy,osc}(位置テンプレートを使っている時はそれを T.dpz に)・回転 T.sro。グループ=T.gl[行数]{x,y,s,ln:[行ごとのlx,ly,ls],r:回転}。保存の前からあるグループは、その時の配置を glf に写して変わらないようにする */
function svoOn(g,T){const v=T&&T.svo;if(!v)return;delete g.pz;if(v.ox)g.ox=v.ox;else delete g.ox;if(v.oy)g.oy=v.oy;else delete g.oy;if(v.osc&&v.osc!==1)g.osc=v.osc;else delete g.osc}
function sroOn(g,T){if(!T||T.sro==null||g.grp)return;if(T.sro)g.ort=T.sro;else delete g.ort}
function pdOn(g){window.__pdG=g;const b=document.getElementById('t_posSv');if(b)b.classList.add('lit')}
function pdOff(){window.__pdG=null;const b=document.getElementById('t_posSv');if(b)b.classList.remove('lit')}
function posSave(){const g0=window.__pdG&&cur&&cur.list.includes(window.__pdG)?window.__pdG:null;if(!g0){showFn('字幕の位置や大きさを動かすと保存できます');return}
  const o=stAll(),k=STK(g0),T=o[k];if(!T){showFn('字幕テンプレートが見つかりません');return}const nm=T.n||STN[k]||'字幕';
  if(g0.grp&&!stFr(g0)){const gm=grpOf(cur.list,g0),n=gm.length;if(n<2||n>5){showFn('グループは2〜5行の時だけ保存できます');return}
    const PB=grpPB(g0,gm.map(x=>x.t)),old=T.gl&&T.gl[n]?{...T.gl[n]}:null;
    /* 前からある同じテンプレート・同じ行数のグループは、今の配置のまま(glf)にする */const ch=new Set();
    Object.keys(R).forEach(mk=>{const r=R[mk];if(!r)return;['raw','fix','rawOut','fixOut'].forEach(z=>{const L=Array.isArray(r[z])?r[z]:null;if(!L)return;const seen=new Set();
      L.forEach(x=>{if(!x||!x.grp||seen.has(x.grp))return;seen.add(x.grp);const G=grpOf(L,x);if(G.includes(g0)||G.length!==n||STK(G[0])!==k||G.some(m=>m.glf))return;G.forEach(m=>m.glf=old?JSON.parse(JSON.stringify(old)):{none:1});ch.add(mk)})})});
    const E={...(old||{}),x:+((PB?PB.x:g0.ox)||0).toFixed(4),y:+((PB?PB.y:g0.oy)||0).toFixed(4),s:+((PB?PB.s:g0.osc)||1).toFixed(3),ln:gm.map(x=>({lx:+(x.lx||0).toFixed(4),ly:+(x.ly||0).toFixed(4),ls:+(x.ls||1).toFixed(3)})),r:+(+g0.ort||0).toFixed(1)};
    T.gl=T.gl&&typeof T.gl==='object'?T.gl:{};T.gl[n]=E;stSave(o);gm.forEach(x=>{delete x.glf;delete x.ox;delete x.oy;delete x.osc});
    ch.forEach(mk=>{if(!cur||R[mk]!==cur.r)saveR(mk,R[mk])});save();pdOff();showOv(pos);showFn('「'+nm+'」の'+n+'行グループの位置・大きさ・回転を保存しました');return}
  /* 1行・箇条書き */if(g0.pz&&stP(g0)){T.dpz=g0.pz;delete T.svo}else{delete T.dpz;T.svo={ox:+(g0.ox||0).toFixed(4),oy:+(g0.oy||0).toFixed(4),osc:+(g0.osc||1).toFixed(3)}}
  T.sro=+(+g0.ort||0).toFixed(1);stSave(o);save();pdOff();showFn('「'+nm+'」の位置・大きさ・回転を保存しました')}
window.posSave=posSave;window.pdOn=pdOn;
function stDefOn(g){{const o=stAll();if(!g.sp&&!g.bl&&o.dsp&&o.ord.includes(o.dsp))g.sp=o.dsp}/* v711: デフォルトの字幕テンプレート */const T=stAll()[STK(g)];if(!T)return;const f=T.dfk;if(f&&T.font.includes(f)&&FONTS.some(x=>x.k===f))stFk(g,f);
  const p=T.dpz&&T.pos.find(z=>z.id===T.dpz);if(p)stPz(g,p);else svoOn(g,T);sroOn(g,T);{const c0=styC(T)[0];if(c0)g.sy=c0}/* v893: 一番上のスタイル */seMig(T);try{dtOn(g,true)}catch(_){}/* v983: 詳細設定 */}
/* v983/v984: 字幕テンプレートの詳細設定。テンプレート専用の設定を持つ(ボタンの一覧には出ない)。
   T.dt={sy:'dto'(使う時),txr:'dto',ef:1,mo:1,se:SEのid}。中身: スタイル=T.sty9[0](id 'dto')・テクスチャ=T.dtx(id 'dto')・フィルター/エフェクト=T.dlef/T.dlmo({L}=ボタンの一覧と同じ形。チェックした一番上の物を使う)。縦横は T.vt。
   テンプレートを付けた時(新しい字幕・テンプレートの切り替え)に入れる。ボタン(1つ目)で回す時は テンプレートの物→なし→一覧の上から→… */
const DTO='dto';
function dtMig(T){const D=T.dt;/* v983で一覧から選んだ物は、テンプレート専用の設定に写す */
  if(D.sy&&D.sy!==DTO){let q=null;for(let n=1;n<=8&&!q;n++){const L=T[syF(n)];q=Array.isArray(L)&&L.find(z=>z.id===D.sy)}if(q){T.sty9=[{...JSON.parse(JSON.stringify(q)),id:DTO,n:'テンプレートのスタイル'}];D.sy=DTO}else delete D.sy}
  if(D.txr&&D.txr!==DTO){const q=Array.isArray(T.txr)&&T.txr.find(p=>p.id===D.txr);if(q){T.dtx={...JSON.parse(JSON.stringify(q)),id:DTO};D.txr=DTO}else delete D.txr}
  ['ef','mo'].forEach(kd=>{const e=D[kd];if(e&&typeof e==='object'){if(e.k&&EFD[e.k]){const x=efList(kd,+e.n>1?+e.n:1).find(z=>z.k===e.k),y={k:e.k,r:efR1(e.k,e.r||'a'),op:x&&x.op!=null?x.op:100};if(x&&x.ps)y.ps={...x.ps};T['dl'+kd]=y;D[kd]=1}else delete D[kd]}})}
const dtOf=T=>{if(!T||!T.dt||typeof T.dt!=='object')return null;dtMig(T);return T.dt};
const dtSy=T=>{const D=dtOf(T);return D&&D.sy===DTO&&Array.isArray(T.sty9)&&T.sty9.find(z=>z.id===DTO)||null};
const dtTx=T=>{const D=dtOf(T);return D&&D.txr===DTO&&T.dtx&&T.dtx.id===DTO?T.dtx:null};
const dtEf=(T,k,kd)=>{const D=dtOf(T);if(!D||!D[kd])return null;const e=dtOne(T,kd);return e?[e.k,e.r]:null};
const dtNext=(L,P,c)=>{const S=[P,'',...L.filter(x=>x!==P)];return S[(S.indexOf(c||'')+1)%S.length]};
function dtOn(g,first){const k=STK(g),T=stAll()[k],D=dtOf(T);if(!T)return;dtOff(g,k);if(T.vt)delete g.vt;
  /* v1055: テンプレートを切り替えた時、今のスタイルが新しいテンプレートに無ければ、新しいテンプレートの一番上のスタイルにする(前はスタイルが外れてストロークが効かなかった・グループも) */if(!(D&&dtSy(T))&&g.sy!==DTO){let ok=false;if(g.sy)for(let n=1;n<=8&&!ok;n++){const L=T[syF(n)];ok=Array.isArray(L)&&L.some(z=>z.id===g.sy)}if(!ok){const c0=styC(T)[0];if(c0)g.sy=c0;else delete g.sy;delete g.lsy}}
  if(!D)return;
  if(dtSy(T)){g.sy=DTO;delete g.lsy}
  if(dtTx(T))g.txr=DTO;
  ['ef','mo'].forEach(f=>{const e=dtEf(T,k,f);if(e){if(f==='mo'&&g.ef&&MOK[g.ef]){delete g.ef;delete g.efr}g[f]=e[0];g[f+'r']=e[1];g[f+'n']='T'+k;delete g[f+'i']}});
  if(first&&D.se&&seById(D.se)){g.se=D.se;delete g.seo;g.dtse=D.se}g.dtk=k}
/* v1002: 別のテンプレートに切り替えた時、前のテンプレートの詳細設定で入った物(SE・スタイル・テクスチャ・フィルター・エフェクト)は外す */
function dtOff(g,k){const p=g.dtk;if(p===k)return;const o=stAll();
  if(g.sy===DTO)delete g.sy;if(g.txr===DTO)delete g.txr;
  ['ef','mo'].forEach(f=>{const n=g[f+'n'];if(n&&/^T/.test(n)&&n!=='T'+k){delete g[f];delete g[f+'r'];delete g[f+'n'];delete g[f+'i']}});
  let se=g.dtse;if(!se&&p==null&&g.se){/* 前の版の字幕: どれかのテンプレートの詳細設定のSEと同じなら、テンプレートから入った物とみなす */for(const q of Object.keys(o)){const T=o[q];if(q!==k&&T&&T.dt&&typeof T.dt==='object'&&T.dt.se===g.se){se=g.se;break}}}
  if(se&&g.se===se){delete g.se;delete g.seo}delete g.dtse;delete g.dtk}
/* テンプレートを切り替えた時: グループはSEを1行目だけに */
function dtRows(L){(L||[]).forEach((x,i)=>{try{dtOn(x,i===0)}catch(_){}})}
/* 今この字幕で使っている行は枠の色で分かるように */
const stRow=on=>{const r=document.createElement('div');r.className='stRow'+(on?' on':'');r.style.cssText='display:flex;align-items:center;gap:6px;margin:4px 0;padding:4px 6px;border-radius:10px;border:2px solid '+(on?'var(--accent)':'transparent')+(on?';background:color-mix(in srgb,var(--accent) 16%,transparent)':'');return r};
const stEmpty=t=>{const p=document.createElement('div');p.textContent=t;p.style.cssText='padding:8px 0;color:var(--muted)';return p};
/* ---- フォント ---- */
const fUse=k=>{const f=FONTS.find(x=>x.k===k);return !!f&&(!f.file||!!fOK[k])};
const fName=k=>{const f=FONTS.find(x=>x.k===k);return stAll().fn[k]||(f?f.n:k)};
const stFk=(g,k)=>{delete g.fnt;if(k===FONTS[0].k)delete g.fk;else g.fk=k};
const fLoad=k=>{if(k&&document.fonts&&window.PFONT)document.fonts.load(window.PFONT(40,k),'あ字').then(()=>showOv(pos)).catch(()=>{})};
/* v728: グループの時は、アクティブな行(選んでいる字幕クリップ)だけを変える */const grpLn=g=>g&&g.grp&&sel&&!sel.gap&&sel.grp===g.grp&&cur&&cur.list.includes(sel)?sel:null;
function tapFont(g){{const m=grpLn(g);if(m){const L=stAll()[STK(g)].font.filter(fUse),C=[undefined,...L],k=C[(C.indexOf(m.lf)+1)%C.length];if(k)m.lf=k;else delete m.lf;save();showOv(pos);showFn(k?'この行: '+fName(k):'この行: グループと同じフォント');fLoad(k);return}}const L=stAll()[STK(g)].font.filter(fUse);if(!L.length){showFn('フォントが登録されていません（長タップで追加）');return}
  const k=L[(L.indexOf(fkey(g))+1)%L.length];stFk(g,k);save();showOv(pos);showFn(fName(k));fLoad(k)}
/* スマホのファイルから足したフォント(全体の一覧に入る。kv 'font|ulist'=[{k,n}]・'font|'+k=ファイル) */
let UFL=[];
function uFontReg(k,n){FF[k]='BkU_'+k;window.PFAM[k]='"BkU_'+k+'",sans-serif';if(!FONTS.some(f=>f.k===k))FONTS.push({k,n,file:1,u:1})}
async function uFontAdd(file,nm,key){const k=key||'u'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n=nm||(file.name||'').replace(/\.[^.]+$/,'')||'フォント';
  uFontReg(k,n);if(!(await addFont(k,file))){const i=FONTS.findIndex(f=>f.k===k);if(i>=0)FONTS.splice(i,1);delete FF[k];return null}
  await kv('font|'+k,file);UFL.push({k,n});await kv('font|ulist',UFL);return k}
(async()=>{const l=await kv('font|ulist');if(!Array.isArray(l))return;UFL=l;for(const u of l){uFontReg(u.k,u.n);const b=await kv('font|'+u.k);if(b)await addFont(u.k,b)}try{showOv(pos)}catch(_){}})();
/* v710: 無料フォント(Google Fonts・OFL等=商用可)の一覧からタップで追加。最初の1回だけダウンロードして 'font|g_xxx' に保存=以後は通信なし。保存の形はスマホのファイルから足したフォントと同じ(UFL) */
const GFL=[['delagothicone','極太ゴシック（Dela Gothic One）','Dela Gothic One','ofl/delagothicone/DelaGothicOne-Regular.ttf',2.5,'g'],
 ['zenkakugothicnew','太ゴシック（Zen角ゴシック）','Zen Kaku Gothic New:wght@900','ofl/zenkakugothicnew/ZenKakuGothicNew-Black.ttf',2.3,'g'],
 ['zenmarugothic','丸ゴシック（Zen丸ゴシック）','Zen Maru Gothic:wght@700','ofl/zenmarugothic/ZenMaruGothic-Bold.ttf',3.8,'g'],
 ['mplusrounded1c','丸ゴシック（M PLUS Rounded）','M PLUS Rounded 1c:wght@700','ofl/mplusrounded1c/MPLUSRounded1c-Bold.ttf',3.5,'g'],
 ['kiwimaru','やわらか丸文字（Kiwi Maru）','Kiwi Maru:wght@500','ofl/kiwimaru/KiwiMaru-Medium.ttf',5.1,'gs'],
 ['hachimarupop','丸文字ポップ（はちまるポップ）','Hachi Maru Pop','ofl/hachimarupop/HachiMaruPop-Regular.ttf',4.4,'s'],
 ['mochiypopone','もちっとポップ（Mochiy Pop One）','Mochiy Pop One','ofl/mochiypopone/MochiyPopOne-Regular.ttf',5.2,'s'],
 ['rocknrollone','ロックンロール（RocknRoll One）','RocknRoll One','ofl/rocknrollone/RocknRollOne-Regular.ttf',2.7,'s'],
 ['reggaeone','レゲエ（Reggae One）','Reggae One','ofl/reggaeone/ReggaeOne-Regular.ttf',2.2,'s'],
 ['rampartone','立体ふちどり（Rampart One）','Rampart One','ofl/rampartone/RampartOne-Regular.ttf',3.7,'s'],
 ['trainone','電車の文字（Train One）','Train One','ofl/trainone/TrainOne-Regular.ttf',2.2,'s'],
 ['dotgothic16','ドット文字（DotGothic16）','DotGothic16','ofl/dotgothic16/DotGothic16-Regular.ttf',2.1,'gs'],
 ['stick','木の枝（Stick）','Stick','ofl/stick/Stick-Regular.ttf',2.2,'s'],
 ['yomogi','ゆる手書き（よもぎ）','Yomogi','ofl/yomogi/Yomogi-Regular.ttf',4.0,'s'],
 ['zenkurenaido','筆ペン手書き（Zen Kurenaido）','Zen Kurenaido','ofl/zenkurenaido/ZenKurenaido-Regular.ttf',4.3,'s'],
 ['kaiseidecol','デコ明朝（Kaisei Decol）','Kaisei Decol:wght@700','ofl/kaiseidecol/KaiseiDecol-Bold.ttf',4.3,'m'],
 ['newtegomin','レトロ明朝（New Tegomin）','New Tegomin','ofl/newtegomin/NewTegomin-Regular.ttf',7.5,'m'],
 ['yujisyuku','毛筆（Yuji Syuku）','Yuji Syuku','ofl/yujisyuku/YujiSyuku-Regular.ttf',8.4,'s'],
 ['bebasneue','Bebas Neue（英語・細長い太字）','Bebas Neue','ofl/bebasneue/BebasNeue-Regular.ttf',0.1,'e'],
 ['anton','Anton（英語・極太）','Anton','ofl/anton/Anton-Regular.ttf',0.2,'e'],
 ['bangers','Bangers（英語・アメコミ）','Bangers','ofl/bangers/Bangers-Regular.ttf',0.1,'e'],
 ['righteous','Righteous（英語・丸み）','Righteous','ofl/righteous/Righteous-Regular.ttf',0.1,'e'],
 ['permanentmarker','Permanent Marker（英語・マーカー）','Permanent Marker','apache/permanentmarker/PermanentMarker-Regular.ttf',0.1,'e'],
 ['pacifico','Pacifico（英語・筆記体）','Pacifico','ofl/pacifico/Pacifico-Regular.ttf',0.3,'e'],
 ['lobster','Lobster（英語・筆記体太）','Lobster','ofl/lobster/Lobster-Regular.ttf',0.4,'e']];
/* v710: スマホに最初から入っているフォント(Androidの標準。アプリから一覧は読めないので、どの機種にもある名前を並べる) */
const SYSF=[['s_sans','ゴシック（スマホ標準）','sans-serif','g'],['s_serif','明朝（スマホ標準）','serif','m'],['s_roboto','Roboto（英語・スマホ標準）','Roboto,sans-serif','e'],['s_cond','Roboto 細め（英語・スマホ標準）','"sans-serif-condensed","Roboto Condensed",sans-serif','e'],
 ['s_nserif','Noto Serif（英語・スマホ標準）','"Noto Serif",serif','em'],['s_cursive','筆記体（英語・スマホ標準）','cursive','e'],['s_casual','カジュアル（英語・スマホ標準）','casual,"Coming Soon",cursive','e'],['s_mono','等幅（英語・スマホ標準）','monospace','e']];
SYSF.forEach(([k,n,fam,t])=>{window.PFAM[k]=fam;if(!FONTS.some(f=>f.k===k))FONTS.push({k,n,t,u:1,sys:1})});
const fTag=k=>{const f=FONTS.find(x=>x.k===k);if(f&&f.t)return f.t;const g=/^g_/.test(k)&&GFL.find(x=>'g_'+x[0]===k);return g?g[5]:''};
const fFav=()=>{try{const a=JSON.parse(localStorage.getItem('fontFav')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const fFavSet=(k,on)=>{const a=fFav().filter(x=>x!==k);if(on)a.push(k);try{localStorage.setItem('fontFav',JSON.stringify(a))}catch(e){}};
async function gFontGet(path){for(const u of['https://raw.githubusercontent.com/google/fonts/main/','https://cdn.jsdelivr.net/gh/google/fonts@main/']){try{const r=await fetch(u+path);if(r.ok){const b=await r.blob();if(b.size>10000)return b}}catch(e){}}return null}
/* 一覧の見本: 名前の文字だけの小さいフォントをGoogleから借りて表示(通信できない時は普通の文字) */
let gPrev=false;function gFontPrev(){if(gPrev)return;gPrev=true;try{const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?'+GFL.map(x=>'family='+encodeURIComponent(x[2]).replace(/%20/g,'+').replace(/%3A/g,':').replace(/%40/g,'@')).join('&')+'&text='+encodeURIComponent([...new Set(GFL.map(x=>x[1].replace(/（.*$/,'')).join(''))].join(''))+'&display=swap';document.head.appendChild(l)}catch(e){}}
function gFontList(box,onAdd){box.innerHTML='';gFontPrev();
  const h=document.createElement('div');h.style.cssText='font-size:12px;color:var(--muted);margin:6px 0 2px;line-height:1.5';h.textContent='タップで追加（最初の1回だけ通信してスマホに保存。そのあとは通信なしで使えます。どれも無料・商用OK）';box.appendChild(h);
  GFL.forEach(([id,n,fam,path,mb])=>{const k='g_'+id,got=()=>UFL.some(u=>u.k===k);
    const b=stBtn('','','width:100%;text-align:left;margin-top:4px;font-size:16px;display:flex;justify-content:space-between;align-items:center;gap:8px');b.dataset.g=id;
    const a=document.createElement('span');a.textContent=n.replace(/（.*$/,'');a.style.fontFamily="'"+fam.split(':')[0]+"',sans-serif";const z=document.createElement('span');z.style.cssText='font-size:12px;color:var(--muted);white-space:nowrap';
    const lbl=()=>{z.textContent=got()?'✓ 追加済み':'＋ '+mb+'MB'};lbl();b.title=n;b.append(a,z);
    b.onclick=async()=>{if(b.dataset.busy)return;if(got()){onAdd&&onAdd(k);showFn(n+' は追加済みです');return}
      b.dataset.busy=1;z.textContent='ダウンロード中…';const bl=await gFontGet(path);let r=null;if(bl)r=await uFontAdd(bl,n.replace(/（.*$/,''),k);delete b.dataset.busy;lbl();
      if(r){onAdd&&onAdd(r);showFn(n.replace(/（.*$/,'')+' を追加しました')}else showFn(bl?'フォントとして読めませんでした':'ダウンロードできませんでした（通信を確認してください）')};
    box.appendChild(b)})}
window.gFontList=gFontList;
{const b=document.getElementById('t_fG'),l=document.getElementById('t_fGL');if(b&&l)b.onclick=()=>{l.hidden=!l.hidden;if(!l.hidden)gFontList(l)}}
/* フォントのポップアップ: 「名前✏️」「削除」の行 ＋「フォントを追加」「❌」 */
/* v747: フォントは今使えるフォントを全部並べて1つ選ぶ(テンプレートの font=[選んだ1つ]・dfk も同じ)。選ぶとこのテンプレートの字幕全部に入る。画面での切替・デフォルトは無し */
function fontBody(w,g){const k0=w.k0;
  const add=document.createElement('div');add.id='t_stFA';w.body.append(add);
  const fi=document.createElement('input');fi.type='file';fi.accept='.ttf,.otf,.woff,.woff2,font/*';fi.hidden=true;fi.id='t_stFI';w.appendChild(fi);
  const curK=()=>{const T=stAll()[k0];return T&&(T.dfk||T.font[0])||''};
  const pick=k=>{const o=stAll(),T=o[k0];if(!T)return;T.font=[k];T.dfk=k;stSave(o);let n=0;try{subsAll().forEach(q=>{if(STK(q)===k0){stFk(q,k);n++}})}catch(_){}
    if(g&&STK(g)===k0)stFk(g,k);fLoad(k);save();showOv(pos);drawAdd();showFn(fName(k)+' にしました'+(n?'（'+n+'個の字幕）':''))};
  const drawAdd=()=>{add.innerHTML='';gFontPrev();const ck=curK();
    const tb=document.createElement('div');tb.id='t_stFT';tb.style.cssText='display:flex;gap:4px;overflow-x:auto;margin:6px 0 2px;scrollbar-width:none';
    [['','すべて'],['m','明朝体'],['g','ゴシック'],['s','書体'],['e','英語'],['fav','☆']].forEach(([v,n])=>{const b=stBtn(n,()=>{fTagSel=v;drawAdd()},'flex:none;min-height:36px;padding:0 12px;font-size:13px;border-radius:18px'+(fTagSel===v?';background:var(--accent);color:var(--accent-fg,#fff);border-color:var(--accent)':''));b.dataset.tag=v;b.setAttribute('aria-pressed',fTagSel===v);tb.appendChild(b)});add.appendChild(tb);
    const fav=fFav(),L=[];FONTS.forEach(f=>L.push({k:f.k,n:fName(f.k),fam:window.PFAM[f.k]}));
    GFL.forEach(x=>{if(!L.some(z=>z.k==='g_'+x[0]))L.push({k:'g_'+x[0],n:x[1],fam:"'"+x[2].split(':')[0]+"',sans-serif",dl:x})});
    const V=L.filter(z=>fTagSel==='fav'?fav.includes(z.k):!fTagSel||fTag(z.k).includes(fTagSel));
    if(!V.length)add.appendChild(stEmpty(fTagSel==='fav'?'☆をタップするとお気に入りに入ります':'ありません'));
    V.forEach(z=>{const on=z.k===ck,r=document.createElement('div');r.className='fAddR'+(on?' on':'');r.dataset.k=z.k;r.style.cssText='display:flex;gap:4px;margin-top:4px;align-items:stretch';const fv=fav.includes(z.k);
      const st=stBtn(fv?'★':'☆',()=>{fFavSet(z.k,!fv);drawAdd()},'flex:none;width:44px;padding:0;font-size:20px'+(fv?';color:#f5b400':''));st.className='fFav';
      const m=stBtn('',async()=>{if(m.dataset.busy)return;let k=z.k;
          if(z.dl){m.dataset.busy=1;rt.textContent='ダウンロード中…';const bl=await gFontGet(z.dl[3]);k=bl?await uFontAdd(bl,z.dl[1].replace(/（.*$/,''),z.k):null;delete m.dataset.busy;if(!k){showFn(bl?'フォントとして読めませんでした':'ダウンロードできませんでした（通信を確認してください）');drawAdd();return}}
          else if(!fUse(k)){showFn('ファイルが未登録です');return}
          pick(k)},'flex:1;min-width:0;text-align:left;font-size:15px;display:flex;justify-content:space-between;align-items:center;gap:6px'+(on?';border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)':''));
      const lt=document.createElement('span');lt.textContent=z.n+(z.dl||fUse(z.k)?'':'（ファイル未登録）');lt.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0';if(z.fam)lt.style.fontFamily=z.fam;
      const rt=document.createElement('span');rt.style.cssText='font-size:12px;color:var(--muted);white-space:nowrap;flex:none';rt.textContent=on?'✓ 使用中':z.dl&&!FONTS.some(f=>f.k===z.k)?z.dl[4]+'MB':'';m.append(lt,rt);
      r.append(st,m);add.appendChild(r)});
    const h=document.createElement('div');h.style.cssText='font-size:11px;color:var(--muted);margin-top:6px;line-height:1.5';h.textContent='「MB」が付いたものは無料フォント（商用OK）。最初の1回だけ通信してスマホに保存し、そのあとは通信なしで使えます';add.appendChild(h)};let fTagSel='';
  fi.onchange=async()=>{const fs=[...fi.files];fi.value='';let last=null,bad=0;for(const f of fs){const k=await uFontAdd(f);if(!k){bad++;continue}last=k}
    if(last)pick(last);else{drawAdd();showFn('フォントとして読めませんでした')}if(last&&bad)showFn('読めないファイルが'+bad+'個ありました')};
  const ab=stBtn('＋ スマホのファイルから追加',()=>fi.click(),'');ab.id='t_stFA2';
  drawAdd();w.foot(ab)}
/* ---- 位置 ---- */
const stPz=(g,p)=>{g.pz=p.id;if(p.x)g.ox=p.x;else delete g.ox;if(p.y)g.oy=p.y;else delete g.oy;if(p.s&&p.s!==1)g.osc=p.s;else delete g.osc};
const stPosClr=g=>['ox','oy','osc','pz'].forEach(k=>delete g[k]);
/* 指で動かす前に、使っている位置テンプレートの位置と大きさを字幕にそろえる */
function stSync(g){const p=stP(g);if(p)stPz(g,p)}
/* 指で動かした時: 位置テンプレートを編集中ならテンプレートに書く。そうでなければこの字幕だけ(テンプレートから外す) */
const stEditing=g=>{const w=document.querySelector('#t_pop[data-ed],#t_pop .stPx[data-ed]');return !!(w&&w.dataset.ed&&g&&w.dataset.ed===g.pz&&stP(g))};
function stDrag(g){if(!g.pz)return;const p=stP(g);if(p&&stEditing(g)){p.x=+(g.ox||0).toFixed(4);p.y=+(g.oy||0).toFixed(4);p.s=+(g.osc||1).toFixed(3)}else delete g.pz}
function tapPos(g){const P=stAll()[STK(g)].pos;if(!P.length){showFn('位置が登録されていません（長タップで登録）');return}
  const n=P[P.findIndex(p=>p.id===g.pz)+1];if(n)stPz(g,n);else stPosClr(g);save();showOv(pos);showFn(n?n.n:'元の位置')}
/* 位置のポップアップ: 「名前✏️」「編集」「削除」の行 ＋「登録」「❌」 */
function popPos(g){const w=stPop(g,'位置');w.dataset.kind='pos';stSnap(w);w.redo=()=>stList(w,g);stList(w,g)}
function stList(w,g){const k0=w.k0;delete w.dataset.ed;stArOff();w.body.innerHTML='';[...w.children].forEach(c=>{if(c!==w.firstChild&&c!==w.body)c.remove()});
  w.querySelector('b').textContent='位置（'+stJ(k0)+'）';
  const box=document.createElement('div');box.id='t_stPL';w.body.appendChild(box);
  const T=stAll()[k0],rd=()=>stList(w,g);box.appendChild(stOrig('元の位置',!g.pz,()=>{stPosClr(g);save();showOv(pos);rd()},k0,'pos',rd));
  if(!T.pos.length)box.appendChild(stEmpty('まだありません。「登録」で今の字幕の位置を登録します'));
  T.pos.forEach(p=>{const r=stRow(g.pz===p.id);const use=()=>{stPz(g,p);save();showOv(pos);rd()};stTapRow(r,use);
    const nm=stName(p.n,n=>{const o=stAll(),q=o[k0].pos.find(z=>z.id===p.id);if(q){q.n=n;stSave(o)}},use);nm.style.flex='1';
    const e=stBtn('編集',()=>{stPz(g,p);save();showOv(pos);stEdit(w,g,p.id)},'font-size:13px;min-width:64px');
    const x=stBtn('削除',()=>ask('「'+p.n+'」を削除しますか？','削除する',()=>{const o=stAll();o[k0].pos=o[k0].pos.filter(z=>z.id!==p.id);if(o[k0].dpz===p.id)delete o[k0].dpz;stSave(o);if(g.pz===p.id)delete g.pz;save();stList(w,g)}),'font-size:13px;min-width:64px');
    r.append(nm,e,x);box.appendChild(r)});
  const reg=stBtn('登録',()=>{const o=stAll(),L=o[k0].pos;let i=L.length+1;while(L.some(z=>z.n==='位置'+i))i++;
    const p={id:'p'+Date.now().toString(36),n:'位置'+i,x:+(g.ox||0).toFixed(4),y:+(g.oy||0).toFixed(4),s:+(g.osc||1).toFixed(3),vt:subFit(g,SPK(g),null,cur&&cur.list).vt?'v':'h',fit:true,ha:'c',va:'c',lsp:0,lhm:1,ar:null};
    L.push(p);stSave(o);g.pz=p.id;save();showOv(pos);stList(w,g);showFn('「'+p.n+'」を登録しました')},'');reg.id='t_stPR';reg.className='tbig';
  w.foot(reg)}
/* 揃えのアイコン(横の3本線/箱の中の棒) */
const stIco=(kind,v)=>{const L=kind==='h'?{l:[[2,4,14],[2,9,10],[2,14,16]],c:[[3,4,15],[5,9,11],[2,14,16]],r:[[4,4,16],[8,9,10],[2,14,16]]}[v]:null;
  if(L)return '<svg width="22" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">'+L.map(([x,y,w])=>'<line x1="'+x+'" y1="'+y+'" x2="'+(x+w-2)+'" y2="'+y+'"/>').join('')+'</svg>';
  const y={t:3,c:7,b:11}[v];return '<svg width="22" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><rect x="1.5" y="1.5" width="15" height="15" rx="2" stroke-width="1.4"/><rect x="5" y="'+y+'" width="8" height="4" fill="currentColor" stroke="none"/></svg>'};
/* 「編集」: 縦文字/横文字・揃え・文字の間隔・行の間隔・余白の設定。位置と大きさは再生画面で指で */
function stEdit(w,g,id){const k0=w.k0,P=()=>stAll()[k0].pos.find(z=>z.id===id);if(!P()){stList(w,g);return}stEnter(w,'p'+k0+id);
  w.dataset.ed=id;w.body.innerHTML='';[...w.children].forEach(c=>{if(c!==w.firstChild&&c!==w.body)c.remove()});
  const up=()=>{stSave(stAll());showOv(pos)};
  const hd=w.querySelector('b');hd.textContent='位置（'+stJ(k0)+'）：';hd.appendChild(stName(P().n,n=>{P().n=n;up()}));hd.style.cssText='flex:1;display:flex;gap:2px;min-width:0;align-items:center';
  const nt=document.createElement('div');nt.style.cssText='font-size:12px;color:var(--muted)';nt.textContent='文字の位置と大きさは、再生画面で指で動かす・ピンチで変えられます';w.body.appendChild(nt);
  const seg=(id2,opts,get,set,ico)=>{const r=document.createElement('div');r.id=id2;r.style.cssText='display:grid;grid-template-columns:repeat('+opts.length+',1fr);gap:6px;margin:6px 0';
    const paint=()=>[...r.children].forEach(b=>{const on=b.dataset.v===get();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-pressed',on?'true':'false');b.style.background=on?'color-mix(in srgb,var(--accent) 30%,transparent)':''});
    opts.forEach(([v,t])=>{const b=stBtn('',()=>{set(v);paint();up()},'display:flex;align-items:center;justify-content:center;gap:4px');b.dataset.v=v;if(ico){b.innerHTML=stIco(ico,v);b.setAttribute('aria-label',t)}else b.textContent=t;r.appendChild(b)});paint();w.body.appendChild(r);return r};
  {const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:8px;min-height:40px;margin-top:4px';const c=document.createElement('input');c.type='checkbox';c.id='t_stFit';c.checked=P().fit!==false;c.style.cssText='width:22px;height:22px';
   c.onchange=()=>{P().fit=c.checked;up()};l.append(c,document.createTextNode('自動でサイズを変える'));w.body.appendChild(l)}/* v560 */
  seg('t_stVt',[['v','縦文字'],['h','横文字']],()=>P().vt||'h',v=>{P().vt=v});
  seg('t_stHa',[['l','左揃え'],['c','中央揃え'],['r','右揃え']],()=>P().ha||'c',v=>{P().ha=v},'h');
  seg('t_stVa',[['t','上揃え'],['c','中央揃え'],['b','下揃え']],()=>P().va||'c',v=>{P().va=v},'v');
  const ls=w.rng(-20,100,Math.round((P().lsp||0)*100),v=>v+'%');ls.id='t_stLs';ls.oninput=()=>{P().lsp=+ls.value/100;showOv(pos)};ls.onchange=up;
  const lh=w.rng(50,250,Math.round((P().lhm||1)*100),v=>v+'%');lh.id='t_stLh';lh.oninput=()=>{P().lhm=+lh.value/100;showOv(pos)};lh.onchange=up;
  w.body.appendChild(w.row('文字の間隔',ls,ls._o));w.body.appendChild(w.row('行の間隔',lh,lh._o));
  /* v795: 余白=上下左右のバーとpx(書き出し1920×1080で数える)。点線の枠を画面に出す(触れない)。自動で置く字幕は余白の中に入れない・手で動かす時ははみ出せる。全部0=余白なし */
  {const AW=1920,AH=1080,MX={t:AH,b:AH,l:AW,r:AW};const box=()=>{stArOff();const r=P().ar,pl=$('pl');if(!r||!pl)return;const a=document.createElement('div');a.id='t_stAr';a.style.cssText='position:absolute;inset:0;z-index:6;pointer-events:none';
     const bx=document.createElement('div');bx.style.cssText='position:absolute;border:2px dashed #ffd23f;box-shadow:0 0 0 9999px rgba(0,0,0,.35);left:'+r.l*100+'%;top:'+r.t*100+'%;width:'+(r.r-r.l)*100+'%;height:'+(r.b-r.t)*100+'%';a.appendChild(bx);pl.appendChild(a)};
   const cv=()=>{const r=P().ar;return r?{t:Math.round(r.t*AH),b:Math.round((1-r.b)*AH),l:Math.round(r.l*AW),r:Math.round((1-r.r)*AW)}:{t:0,b:0,l:0,r:0}};
   const set=(k,v)=>{const o=cv(),op={t:'b',b:'t',l:'r',r:'l'}[k];o[k]=Math.max(0,Math.min(v,Math.round(MX[k]*.9)-o[op]));if(!o.t&&!o.b&&!o.l&&!o.r)P().ar=null;else P().ar={l:+(o.l/AW).toFixed(4),t:+(o.t/AH).toFixed(4),r:+(1-o.r/AW).toFixed(4),b:+(1-o.b/AH).toFixed(4)};return o[k]};
   const h=document.createElement('div');h.style.cssText='margin-top:8px;font-size:13px';h.textContent='余白（px・1920×1080で数えた大きさ。全部0で余白なし）';w.body.appendChild(h);
   [['上','t'],['下','b'],['左','l'],['右','r']].forEach(([lb,k])=>{const i=w.rng(0,Math.round(MX[k]*.9),cv()[k],v=>v+'px');i.id='t_stAr'+k.toUpperCase();i.step=2;
     i.oninput=()=>{const v=set(k,+i.value);if(v!==+i.value){i.value=v}if(i._o)i._o.textContent=v+'px';box();showOv(pos)};i.onchange=()=>{up();box()};w.body.appendChild(w.row(lb,i,i._o))});
   box()}
  stEdFoot(w,()=>stList(w,g),()=>{const q=P();Object.keys(q).forEach(z=>{if(!['id','n','x','y','s'].includes(z))delete q[z]});Object.assign(q,{fit:true,ha:'c',va:'c',lsp:0,lhm:1,ar:null})},()=>stEdit(w,g,id))}
/* 余白の設定: 再生画面の上に枠を出し、辺をスワイプ=その辺だけ、中をスワイプ=枠ごと動かす */
function stArOff(){const a=document.getElementById('t_stAr');if(a)a.remove()}
function stArOn(g,P,up){stArOff();const pl=$('pl');if(!pl)return;const a=document.createElement('div');a.id='t_stAr';a.style.cssText='position:absolute;inset:0;z-index:6;touch-action:none;background:rgba(0,0,0,.25)';
  const bx=document.createElement('div');bx.style.cssText='position:absolute;border:2px dashed #ffd23f;box-shadow:0 0 0 9999px rgba(0,0,0,.35);pointer-events:none';a.appendChild(bx);
  const lb=document.createElement('div');lb.textContent='辺をスワイプ=余白・中をスワイプ=移動';lb.style.cssText='position:absolute;left:6px;top:6px;font-size:11px;color:#fff;background:rgba(0,0,0,.55);padding:2px 6px;border-radius:6px;pointer-events:none';a.appendChild(lb);
  const put=()=>{const r=P()&&P().ar;if(!r){stArOff();return}bx.style.left=r.l*100+'%';bx.style.top=r.t*100+'%';bx.style.width=(r.r-r.l)*100+'%';bx.style.height=(r.b-r.t)*100+'%'};put();
  let d=null;const c01=v=>Math.max(0,Math.min(1,v));
  a.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(!document.getElementById('t_pop')){stArOff();return}const R=pl.getBoundingClientRect(),r=P().ar,x=(e.clientX-R.left)/R.width,y=(e.clientY-R.top)/R.height,tx=28/R.width,ty=28/R.height;
    const m={l:Math.abs(x-r.l)<tx,r:Math.abs(x-r.r)<tx,t:Math.abs(y-r.t)<ty,b:Math.abs(y-r.b)<ty};if(!m.l&&!m.r&&!m.t&&!m.b)m.mv=x>r.l&&x<r.r&&y>r.t&&y<r.b;
    d={x,y,R,r0:{...r},m};try{a.setPointerCapture(e.pointerId)}catch(_){}});
  a.addEventListener('pointermove',e=>{if(!d)return;e.stopPropagation();const x=(e.clientX-d.R.left)/d.R.width,y=(e.clientY-d.R.top)/d.R.height,dx=x-d.x,dy=y-d.y,r=P().ar,o=d.r0,mn=.1;
    if(d.m.mv){const w=o.r-o.l,h=o.b-o.t,l=Math.max(0,Math.min(1-w,o.l+dx)),t=Math.max(0,Math.min(1-h,o.t+dy));Object.assign(r,{l,t,r:l+w,b:t+h})}
    else{if(d.m.l)r.l=Math.min(c01(o.l+dx),r.r-mn);if(d.m.r)r.r=Math.max(c01(o.r+dx),r.l+mn);if(d.m.t)r.t=Math.min(c01(o.t+dy),r.b-mn);if(d.m.b)r.b=Math.max(c01(o.b+dy),r.t+mn)}
    ['l','t','r','b'].forEach(k=>r[k]=+r[k].toFixed(4));put();showOv(pos)});
  const end=e=>{if(!d)return;e.stopPropagation();d=null;up()};a.addEventListener('pointerup',end);a.addEventListener('pointercancel',end);pl.appendChild(a)}
/* ---- v557: SE(②)。v558: テンプレート1〜4は廃止し、字幕テンプレート(き/奥/太)ごとに SEの一覧1つだけ。stpl[k].se = {ids:[SEのid…]}。
   右下のタップ = 一覧のSEを順に(最後はSEなし)。長タップ = このポップアップ。
   まだ無い時は今まで通り(★のSE、★が無ければ全部)を見せる(何か変えた時に保存)。v557の t:[…×4] は全部まとめて1つにする */
const seTDef=()=>{const L=SE.filter(x=>x.tap),C=L.length?L:SE;return {ids:C.map(x=>x.id)}};
const seTFix=s=>{if(s&&Array.isArray(s.ids))return s;if(s&&Array.isArray(s.t)){const ids=[];s.t.forEach(t=>(t&&t.ids||[]).forEach(id=>{if(!ids.includes(id))ids.push(id)}));return {ids}}return null};
/* v916: SE1・SE2・SE3。字幕テンプレートの一覧 stpl[k].se / se2 / se3、字幕は g.se / g.se2 / g.se3(SE2・3の音量などはSEの設定のまま)。ボタンの名前 localStorage 'seNm'={1,2,3} */
const seF=n=>n>1?'se'+n:'se';
/* v919: SE1〜3の一覧はアプリで共通(字幕テンプレートごとではない)。localStorage 'seLs'={se:[id…],se2:[…],se3:[…]}。前の字幕テンプレートごとの一覧は全部まとめて移す */
function seLs(f){f=f||'se';let o={};try{o=JSON.parse(localStorage.getItem('seLs')||'{}')||{}}catch(_){}if(Array.isArray(o[f]))return{ids:o[f]};
  const ids=[];let had=false;try{Object.values(stAll()).forEach(T=>{const x=T&&seTFix(T[f]);if(x){had=true;x.ids.forEach(id=>{if(!ids.includes(id))ids.push(id)})}})}catch(_){}
  if(!had&&f==='se')seTDef().ids.forEach(id=>ids.push(id));if(had||ids.length){o[f]=ids;try{localStorage.setItem('seLs',JSON.stringify(o))}catch(_){}}return{ids}}
function seLsSet(f,ids){let o={};try{o=JSON.parse(localStorage.getItem('seLs')||'{}')||{}}catch(_){}o[f||'se']=[...new Set(ids)];try{localStorage.setItem('seLs',JSON.stringify(o))}catch(_){}}
const seTOf=(k,f)=>seLs(f);
const seTMut=(k,f)=>{f=f||'se';return{[k]:{[f]:{ids:[...seLs(f).ids]}}}};
const seSave=(o,k,f)=>seLsSet(f,o[k][f].ids);
const seNmGet=()=>{try{return JSON.parse(localStorage.getItem('seNm')||'{}')||{}}catch(_){return{}}};
function seNmOf(n){const v=seNmGet()[n];return v?String(v):'SE'+n}
function seNmSet(n,v){const o=seNmGet();if(v)o[n]=v;else delete o[n];try{localStorage.setItem('seNm',JSON.stringify(o))}catch(_){}try{tzDraw()}catch(_){}try{window.subScDraw()}catch(_){}}
/* 字幕のSE(1〜3)を、鳴らす物の並びにする。SE2・3はSEの設定(音量・鳴る位置)のまま */
const SEK=['sev','see','seo','sel','ses','sep','sec'],seV=(g,n)=>{const o={a:g.a,b:g.b,se:g['se'+n]};SEK.forEach(k=>{if(g[k+n]!=null)o[k]=g[k+n]});return o};/* v933: SE2・SE3 も SE1 と同じ調整(g.sev2 など) */
const seClips=(L,S)=>{const o=[];(L||[]).forEach(g=>{if(g.se)o.push(g);for(let n=2;n<=9;n++)if(g['se'+n])o.push(seV(g,n))});S=S||[];o.push(...S);/* v1012: 再生ヘッドの位置に入れたSE(S) */
  /* v987: ムーブ(ズームアウト)のSE。字幕クリップの頭で鳴らす。その字幕(グループ)にSEがある時は字幕のSEだけ */try{const hasSe=x=>!!x.se||[2,3,4,5,6,7,8,9].some(n=>x['se'+n]),seen=new Set();(L||[]).forEach(g=>{if(!g.mv||g.gap)return;const P=mvGet(g.mv);if(!P||P.ty!=='out'||!P.se)return;const M=g.grp?L.filter(x=>x.grp===g.grp&&x.mv===g.mv):[g];const hd=M.reduce((p,x)=>x.a<p.a?x:p,M[0]),me=M.reduce((p,x)=>Math.max(p,x.b),hd.b);if(M.some(hasSe)||S.some(z=>z.a>=hd.a-0.01&&z.a<me))return;const k=g.grp||hd;if(seen.has(k))return;seen.add(k);o.push({a:hd.a,b:hd.b,se:P.se,_mv:1})})}catch(_){}return o};
const seById=id=>SE.find(x=>x.id===id);
/* v1012: SE=再生ヘッドの位置に挿入。保存は字幕の結果(cur.r.sem)に {se:SEのid,k:元の動画,o:元の動画の秒,seo:0,(sev/see/ses/sel/sep/u)}。
   元の動画の時間に付くので、動画を短く切ったり動かしたりしてもSEは一緒に動く。切った所に入っていたSEは消す。
   今まで字幕に付けていたSE(g.se〜g.se9)は、保存のたびにこの仕組みへ移す(鳴る位置・音量などはそのまま) */
const SEMF=1/30;let semSel=null;
const semOf=r=>{r=r||(cur&&cur.r);if(!r)return [];if(!Array.isArray(r.sem))r.sem=[];return r.sem};
const semAt=m=>toV(m.k,m.o);
const semLen=m=>{const b=seBuf[m.se];if(!b){seLoad(m.se).then(x=>{if(x)try{drawWf()}catch(_){}});return 0.5}const P=seP(m);if(P.p&&m.u>0)return m.u;/* v1053: ループの長さ(u)を決めたSE */return Math.max(0.05,seLen(P,b))};
function semRows(){if(!cur||!cur.r||!Array.isArray(cur.r.sem))return [];const o=[];cur.r.sem.forEach(m=>{if(!m||!m.se||!seById(m.se))return;const a=semAt(m);if(a==null)return;o.push(Object.assign({},m,{a,b:a+(m.u>0?m.u:0),seo:0,_sem:m}))});return o.sort((x,y)=>x.a-y.a)}
const semSrc=()=>((isN()&&window.trAll?window.trAll():(window.trSrc&&window.trSrc()))||[]).filter(s=>!s.blank&&s.b-s.a>0.01);
/* 切った所(残す範囲の外)に入ったSEは消す。その動画がまるごと無い時は消さない(読み込み中・別の範囲で開いた時に消えないように) */
function semPurge(r){r=r||(cur&&cur.r);if(!r||!Array.isArray(r.sem)||!r.sem.length)return false;const S=semSrc();if(!S.length)return false;const n0=r.sem.length;
  r.sem=r.sem.filter(m=>{if(!m||!m.se)return false;const K=S.filter(s=>s.key===m.k);if(!K.length)return true;return K.some(s=>m.o>=s.a-0.002&&m.o<s.b-1e-3)});if(semSel&&!r.sem.includes(semSel))semSel=null;return r.sem.length!==n0}
function semMig(r){if(!r)return false;let ch=false;['raw','fix'].forEach(q=>(r[q]||[]).forEach(g=>{if(!g||g.gap||g.a==null)return;
  for(let n=1;n<=9;n++){const K=n>1?String(n):'',F=n>1?'se'+n:'se',id=g[F];if(!id||!seById(id))continue;if(n===1&&g.dtse&&g.dtse===id)continue;/* テンプレートの詳細設定から入ったSEは字幕のまま(テンプレートを替えたら外れる v1002) */
    const x=n>1?seV(g,n):g,P=seP(x),at=Math.max(0,g.a+P.o),f=fromV(at);if(!f)continue;const L=semOf(r),o=+f.t.toFixed(3);
    if(!L.some(m=>m.se===id&&m.k===f.r.key&&Math.abs(m.o-o)<0.05)){const m={se:id,k:f.r.key,o,seo:0};['sev','see','ses','sel','sec'].forEach(k=>{if(x[k]!=null)m[k]=x[k]});if(x.sep){m.sep=1;m.u=+Math.max(0.1,g.b-at).toFixed(3)}L.push(m)}
    delete g[F];SEK.forEach(k=>delete g[k+K]);ch=true}}));return ch}
const semNear=t=>semOf().find(m=>{const a=semAt(m);return a!=null&&Math.abs(a-t)<0.05});
/* id のSEを再生ヘッドに入れる(同じ所にあれば入れ替え)。id=null は同じ所のSEを消す */
function semPut(id,t){t=t==null?pos:t;const L=semOf(),m0=semNear(t);if(!id){if(m0){L.splice(L.indexOf(m0),1);if(semSel===m0)semSel=null}return null}
  if(m0){if(m0.se!==id){m0.se=id;['sev','see','ses','sel','sep','u'].forEach(k=>delete m0[k])}return m0}const f=fromV(Math.max(0,Math.min(VD,t)));if(!f)return null;const m={se:id,k:f.r.key,o:+f.t.toFixed(3),seo:0};L.push(m);return m}
/* 波形に描く: SEの音の形(オレンジ)・鳴り始めの縦線・名前の札。選んでいるSEは白い枠 */
function semDraw(x,A,B,W,H,sx){const R=semRows();if(!R.length)return;const O='#ffb340',lv=[];x.save();x.font='bold 11px sans-serif';
  R.forEach(g=>{const m=g._sem,len=semLen(m),X0=sx(g.a),X1=sx(g.a+len);if(X1<-60||X0>W+4)return;const b=seBuf[m.se],P=seP(g);
    x.globalAlpha=.6;x.fillStyle='#141518';x.fillRect(X0,0,Math.max(2,X1-X0),H);/* 下の波形(選んでいる字幕は赤)と見分けやすく */x.globalAlpha=.95;x.fillStyle=O;if(b){const d=b.getChannelData(0),sr=b.sampleRate,s0=P.s||0;for(let px=Math.max(0,Math.floor(X0));px<Math.min(W,X1);px+=2){const t0=s0+(px-X0)/(X1-X0)*len,t1=s0+(px+2-X0)/(X1-X0)*len;let mx=0;for(let i=Math.floor(t0*sr),e=Math.min(d.length,Math.floor(t1*sr));i<e;i+=16){const v=Math.abs(d[i]);if(v>mx)mx=v}const h=Math.max(1,Math.min(H-6,mx*P.v*(H-6)));x.fillRect(px,(H-h)/2,1.5,h)}}
    else{x.globalAlpha=.3;x.fillRect(X0,0,Math.max(2,X1-X0),H)}
    x.globalAlpha=1;x.fillRect(X0-1.25,0,2.5,H);const nm='♪ '+(seName(m.se)||'SE'),tw=x.measureText(nm).width+10;let l=0;while(lv[l]!=null&&lv[l]>X0-2)l++;lv[l]=X0+tw;const y=Math.min(H-15,l*16);
    x.fillStyle=O;x.fillRect(X0,y,tw,15);x.fillStyle='#141518';x.fillText(nm,X0+5,y+11);
    if(m===semSel){x.strokeStyle='#fff';x.lineWidth=1.5;x.strokeRect(X0-1.5,1,Math.max(4,X1-X0+2),H-2);/* v1053→v1054: 長さのつまみ=右端の上半分の白い長方形 */if(b){const kh=Math.max(14,H/2-4);x.fillStyle='#fff';x.fillRect(X1-7,2,14,kh);x.lineWidth=3;x.strokeStyle='#ff8c28';x.strokeRect(X1-7,2,14,kh)}}});x.restore()}
/* タップした所のSE(色の部分)。重なっている時は後から始まる方 */
function semHit(t){const m=wfMap;if(!m)return null;const px=(m.B-m.A)/m.W,R=semRows();for(let i=R.length-1;i>=0;i--){const g=R[i],e=g.a+Math.max(semLen(g._sem),12*px);if(t>=g.a-3*px&&t<e)return g._sem}return null}
/* 選んだSEの ◀ SE名 ▶ 。◀▶=1コマずつ動かす(再生ヘッドも合わせる)、SE名=決定、SE名を長押し=削除 */
function semUi(){const wf=$('wf');if(!wf)return;wf.style.touchAction=semSel?'none':'';/* v1014: SEを選んでいる間は上下のスライド=音量(ページがスクロールしないように) */let L=$('semUi');if(semSel&&!(cur&&cur.r&&Array.isArray(cur.r.sem)&&cur.r.sem.includes(semSel)))semSel=null;const a=semSel&&semAt(semSel);
  if(!semSel||a==null||!wfMap||!wf.offsetParent){if(L)L.hidden=true;return}
  if(!L){L=document.createElement('div');L.id='t_semUi';L.style.cssText='position:relative;height:0;z-index:2';/* v1055: 左の再生ボタン(z3)の下 */const mk=(id,tx)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=tx;b.style.cssText='position:absolute;touch-action:none;min-height:0;height:34px;min-width:40px;padding:0 10px;margin:0;font-size:17px;font-weight:700;border-radius:8px;background:rgba(43,44,48,.96);color:#fff;border:2px solid #ffb340;box-sizing:border-box;touch-action:manipulation;white-space:nowrap';L.appendChild(b);return b};
    const bl=mk('t_semL','◀'),br=mk('t_semR','▶');/* v1016: 真ん中のSE名ボタンは無し(名前は左上の札)。決定=白い枠の中をもう一度タップ・削除=白い枠の中を長押し */
    bl.onclick=()=>{if(!L._dg)semNudge(-1)};br.onclick=()=>{if(!L._dg)semNudge(1)};
    /* v1014: ◀ SE名 ▶ の上でも上下スライド=音量 */{let q=null;L.addEventListener('pointerdown',e=>{L._dg=0;q={x:e.clientX,y:e.clientY,id:e.pointerId,sv:null}},true);L.addEventListener('pointermove',e=>{if(!q||e.pointerId!==q.id)return;const dx=e.clientX-q.x,dy=e.clientY-q.y;if(!q.sv&&semVolOn(dx,dy)){q.sv={m:semSel,v0:seP(semSel).v,sc:Math.max(10,wf.clientHeight/2-4)};L._dg=1;try{e.target.setPointerCapture(e.pointerId)}catch(_){}stopPlay()}if(q.sv){e.preventDefault();e.stopPropagation();semVol(q.sv,dy)}},true);const end=e=>{if(!q||e.pointerId!==q.id)return;const sv=q.sv;q=null;if(sv){semVolEnd(sv);setTimeout(()=>{L._dg=0},400)}};L.addEventListener('pointerup',end,true);L.addEventListener('pointercancel',end,true)}
    const pb=$('wPlay');(pb||wf).after(L)}
  const bl=$('semL'),br=$('semR'),m=wfMap,X=t=>(t-m.A)/(m.B-m.A)*m.W,len=semLen(semSel),X0=X(a),X1=X(a+len),W=m.W;L.hidden=false;
  const lr=L.getBoundingClientRect(),wr=wf.getBoundingClientRect(),top=wr.top-lr.top+wr.height-35,/* 下に寄せて、上の名前の札とSEの形が見えるように */ox=wr.left-lr.left;
  /* v1055: ◀▶はSEと一緒に動き、波形の外へはそのまま切れて消えていく(端で止めない) */const aw=bl.offsetWidth||40,lx=X0-aw-6,rx=Math.max(lx+aw+4,X1+6);
  [[bl,lx],[br,rx]].forEach(([b,x])=>{b.style.left=(ox+x)+'px';b.style.top=top+'px';const cl=Math.max(0,-x),cr=Math.max(0,x+aw-W);b.style.visibility=cl>=aw||cr>=aw?'hidden':'';b.style.clipPath=cl||cr?'inset(0 '+cr+'px 0 '+cl+'px)':''})}
function semNudge(d){const m=semSel;if(!m)return;const a=semAt(m);if(a==null)return;const t=Math.max(0,Math.min(VD-1e-3,a+d*SEMF)),f=fromV(t);if(!f)return;m.k=f.r.key;m.o=+f.t.toFixed(4);save();showAt(t);posSet=true;try{showOv(t)}catch(_){}drawWf(t)}
function semVol(sv,dy){const m=sv.m;let v=Math.round((sv.v0-dy/sv.sc)*20)/20;v=Math.max(0,Math.min(5,v));if(Math.abs(v-1)<0.03)v=1;m.sev=v;showFn('♪ '+(seName(m.se)||'SE')+' 音量 '+Math.round(v*100)+'%');drawWf()}
const semVolOn=(dx,dy)=>!!semSel&&Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx);
const semVolEnd=sv=>{save();drawWf();try{sePlay(sv.m.se,seP(sv.m))}catch(_){}};
/* v1053: 選んだSEのお尻の白い丸(つまみ)を左右=長さを変える。ループのSE=ループの長さ(u)、ループでないSE=出口(sel・音の長さまで)。保存するので↺で戻せる */
function semKX(){if(!semSel||!wfMap||!seBuf[semSel.se])return null;const a=semAt(semSel);if(a==null)return null;const m=wfMap;return (a+semLen(semSel)-m.A)/(m.B-m.A)*m.W}
function semKH(X,Y,H){const k=semKX();return k!=null&&Math.abs(X-k)<22&&(Y==null||!H||Y<H/2+6)}/* v1054: つまみは右端の上半分(下半分は◀▶) */
function semKS(){const m=semSel,P=seP(m),b=seBuf[m.se];try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}try{stopPlay()}catch(_){}return {m,len0:semLen(m),loop:!!P.p,sc:(wfMap.B-wfMap.A)/wfMap.W,dur:b?b.duration:0,s:P.s||0}}
function semKM(k,dx){const m=k.m;let L=k.len0+dx*k.sc;if(k.loop){L=Math.max(0.1,Math.min(600,L));m.u=+L.toFixed(3)}else{const mx=Math.max(0.05,(k.dur||k.len0+k.s)-k.s);L=Math.max(0.05,Math.min(mx,L));m.sel=+(k.s+L).toFixed(3)}showFn('♪ '+(seName(m.se)||'SE')+' 長さ '+L.toFixed(1)+'秒'+(k.loop?'（ループ）':''));drawWf()}
function semKE(k){save();drawWf()}
window.__SEK={kx:()=>semKX(),ks:()=>semKS(),km:(k,dx)=>semKM(k,dx),ke:k=>semKE(k)};
function semOk(){if(!semSel)return;const n=seName(semSel.se)||'SE';semSel=null;save();drawWf();showFn('♪ '+n+' の位置を決めました')}
function semDel(){const m=semSel;if(!m)return;ask('このSEを削除しますか?\n「'+(seName(m.se)||'SE')+'」','削除',()=>{const L=semOf(),i=L.indexOf(m);if(i>=0)L.splice(i,1);semSel=null;save();drawWf();showFn('SEを削除しました')})}
window.__SEM={rows:semRows,of:semOf,put:semPut,mig:semMig,purge:semPurge,hit:semHit,sel:m=>{if(m!==undefined){semSel=m;drawWf()}return semSel},nudge:semNudge,ok:semOk};

/* v912: グループのSEはクリップ1つずつ。相手=選んでいる行、なければ再生ヘッドの所で最後に出た行 */
const seTg=g=>{if(!g||!g.grp)return g;const m=grpLn(g);if(m)return m;const R=rowsOf(g).filter(x=>x.a<=pos+1e-3).sort((x,y)=>x.a-y.a);return R[R.length-1]||g};
function tapSe(g,sn){sn=sn||1;const F=seF(sn);g=g&&seTg(g);if(g)seMig(stAll()[STK(g)]);const C=seTOf(g?STK(g):null,F).ids.map(seById).filter(Boolean);if(!C.length){showFn(seNmOf(sn)+'が登録されていません（長タップで追加）');return}
  /* v1012: 再生ヘッドの位置に入れる。同じ所でもう一度押す=次のSE→…→なし(消す) */const m0=semNear(pos),c0=m0?m0.se:null;
  const D=sn===1&&g&&dtOf(stAll()[STK(g)]),P=D&&D.se&&seById(D.se)?D.se:'',i=C.findIndex(x=>x.id===c0),n=P?seById(dtNext(C.map(x=>x.id),P,c0)):C[i+1];
  const m=semPut(n?n.id:null,pos);if(n&&m)sePlay(n.id);if(n&&!m){showFn('ここにはSEを入れられません');return}tapDone(n?seNmOf(sn)+' ♪ '+n.n:seNmOf(sn)+'なし')}
/* SEのポップアップ: 「SE名✏️」「▶」「削除」の行 ＋「SEを追加」「❌」。追加したものは一覧の下へ */
function popSeT(g,sn){sn=sn||1;g=seTg(g);const w=stPop(g,seNmOf(sn));w.dataset.kind='se';w.dataset.slot=sn;
  /* v958: 左上はボタンの名前の入力欄(そのまま書き換えると保存・ボタンの名前になる)。字幕テンプレートの名前(（不穏）など)は出さない */{const hd=w.querySelector('b');if(hd){hd.id='t_seNm';hd.textContent='';const ti=document.createElement('input');ti.type='text';ti.id='t_seNmIn';ti.maxLength=12;ti.value=seNmOf(sn);ti.setAttribute('aria-label','ボタンの名前');ti.style.cssText='font:inherit;font-weight:700;color:var(--fg);background:var(--btn);border:1px solid var(--btnl);border-radius:8px;padding:4px 8px;width:min(100%,260px);box-sizing:border-box';
    ti.addEventListener('input',()=>seNmSet(sn,ti.value.trim().slice(0,12)));ti.addEventListener('blur',()=>{if(!ti.value.trim())ti.value=seNmOf(sn)});ti.addEventListener('keydown',e=>{if(e.key==='Enter')ti.blur()});hd.appendChild(ti)}}stSnap(w);w.redo=()=>{stClr(w);seBody(w,g)};seBody(w,g)}
function seBody(w,g){const k0=w.k0,SN=+w.dataset.slot||1,F=seF(SN);
  const box=document.createElement('div');box.id='t_stSE';const add=document.createElement('div');add.id='t_stSA';add.hidden=true;w.body.append(box,add);
  const fi=document.createElement('input');fi.type='file';fi.accept='audio/*,.mp3,.wav,.m4a,.aac,.ogg';fi.multiple=true;fi.hidden=true;fi.id='t_stSI';w.appendChild(fi);
  let cand=(()=>{const m=semNear(pos);return m&&seById(m.se)?m.se:null})();/* v1012: 今の再生ヘッドの所のSE */const apply=()=>{/* v1012: 決めたSEは再生ヘッドの位置に入れる */semPut(cand||null,pos);save();showOv(pos);try{drawWf()}catch(_){}};/* v937: 決定したものだけを字幕に入れる */
  const draw=()=>{box.innerHTML='';seMig(stAll()[k0]);const ids=seTOf(k0,F).ids.filter(seById);
    box.appendChild(lsHint('1回タップ=聞く・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番を変える'));
    const mkRow=(id,label)=>{const on=id===cand,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');/* v937: 光っているものがいまの候補 */
      const nm=document.createElement('span');nm.textContent=label;nm.style.cssText='flex:1;padding:8px 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';r.appendChild(nm);r.style.cursor='pointer';
      /* v938: 長押ししてスライド=iPhoneのホーム画面のように、動かした所に他の行が入れ替わる。動かさずに離す=調整の窓 */
      if(id)r.dataset.lid=id;let tm=0,x0=0,y0=0,lp=false,mv=false,pid=null,RS=[],di=0,tg=0,stp=0;const cl=()=>{clearTimeout(tm);tm=0};
      const shift=dy=>{const c=RS[di].r.top+RS[di].r.height/2+dy;let t=0;RS.forEach((q,k)=>{if(k!==di&&q.r.top+q.r.height/2<c)t++});tg=t;
        RS.forEach((q,k)=>{if(k===di)return;let m=0;if(di<tg&&k>di&&k<=tg)m=-stp;else if(di>tg&&k<di&&k>=tg)m=stp;q.e.style.transform=m?'translateY('+m+'px)':''})};
      r.addEventListener('pointerdown',e=>{r._lp=0;lp=false;mv=false;if(!id||e.target.closest('button'))return;x0=e.clientX;y0=e.clientY;pid=e.pointerId;cl();
        tm=setTimeout(()=>{tm=0;lp=true;r._lp=1;try{navigator.vibrate&&navigator.vibrate(25)}catch(_){}try{r.setPointerCapture(pid)}catch(_){}
          RS=[...box.querySelectorAll('[data-lid]')].map(x=>({e:x,r:x.getBoundingClientRect()}));di=RS.findIndex(q=>q.e===r);tg=di;stp=RS.length>1?(RS[1].r.top-RS[0].r.top)||(r.offsetHeight+4):r.offsetHeight+4;
          RS.forEach(q=>{if(q.e!==r)q.e.style.transition='transform .15s'});r.style.position='relative';r.style.zIndex='5';r.style.boxShadow='0 4px 14px rgba(0,0,0,.45)';r.style.opacity='.92'},450)});
      r.addEventListener('touchmove',e=>{if(lp&&e.cancelable)e.preventDefault()},{passive:false});
      r.addEventListener('pointermove',e=>{if(tm&&(Math.abs(e.clientX-x0)>10||Math.abs(e.clientY-y0)>10))cl();if(!lp)return;e.preventDefault();const dy=e.clientY-y0;if(Math.abs(dy)>8)mv=true;if(mv){r.style.transform='translateY('+dy+'px)';shift(dy)}});
      r.addEventListener('pointerup',e=>{cl();if(!lp)return;lp=false;
        if(!mv){r.style.boxShadow='';r.style.opacity='';r.style.zIndex='';r.style.position='';lpEat();popSe(g,id,SN);return}
        const o=seTMut(k0,F),a=o[k0][F].ids,vis=a.filter(seById),b=vis.filter(z=>z!==id);b.splice(tg,0,id);o[k0][F].ids=[...b,...a.filter(z=>!seById(z))];seSave(o,k0,F);showFn('順番を変えました');draw()});
      r.addEventListener('pointercancel',()=>{cl();if(lp){lp=false;draw()}});
      r.addEventListener('click',e=>{if(r._lp){r._lp=0;return}if(e.target.closest('button'))return;tapC(id)});
      if(id&&!add.hidden){const x=stBtn('削除',()=>{const o=seTMut(k0,F);o[k0][F].ids=o[k0][F].ids.filter(z=>z!==id);if(o[k0].dse===id)delete o[k0].dse;seSave(o,k0,F);if(cand===id)cand=null;if(g[F]===id){delete g[F];save();showOv(pos)}draw();drawAdd()},'font-size:13px;min-width:56px');r.appendChild(x)}
      box.appendChild(r)};
    mkRow(null,'（なし）');ids.forEach(id=>mkRow(id,seById(id).n));
    if(!ids.length)box.appendChild(stEmpty('まだありません。「SEの追加と削除」で追加してください'))};
  const tapC=id=>{if(id===cand){apply();w.remove();return}cand=id;if(id)sePlay(id);else try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}draw()};
  const drawAdd=()=>{if(add.hidden)return;add.innerHTML='';const have=seTOf(k0,F).ids,rest=SE.filter(s=>!have.includes(s.id));
    const l=document.createElement('div');l.style.cssText='font-size:12px;color:var(--muted);margin-top:6px';l.textContent='登録済みのSEから追加（▶=試し聞き）';add.appendChild(l);
    if(!rest.length)add.appendChild(stEmpty('全部入っています'));
    rest.forEach(s=>{const r3=document.createElement('div');r3.style.cssText='display:flex;gap:6px;margin-top:4px';
      const b=stBtn('＋ '+s.n,()=>{const o=seTMut(k0,F);if(!o[k0][F].ids.includes(s.id))o[k0][F].ids.push(s.id);seSave(o,k0,F);draw();drawAdd()},'flex:1;text-align:left;font-size:15px');
      const p3=stBtn('▶',()=>sePlay(s.id),'width:48px;padding:0');r3.append(b,p3);add.appendChild(r3)});
    const b2=stBtn('＋ スマホのファイルから追加',()=>fi.click(),'width:100%;margin-top:6px');b2.id='t_stSA2';add.appendChild(b2)};
  fi.onchange=async()=>{const fs=[...fi.files];fi.value='';if(!fs.length)return;const o=seTMut(k0,F);
    for(const f of fs){const id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);await kv('se|'+id,f);SE.push({id,n:f.name.replace(/\.[^.]+$/,''),g:'字幕テンプレート'});o[k0][F].ids.push(id)}
    await kv('se|list',SE);seSave(o,k0,F);try{seDraw()}catch(_){}draw();drawAdd();showFn(fs.length+'個のSEを追加しました')};
  const ab=stBtn('SEの追加と削除',()=>{add.hidden=!add.hidden;ab.textContent=add.hidden?'SEの追加と削除':'閉じる';ab.style.gridColumn=add.hidden?'':'1 / -1';const sv=w.querySelector('#t_seSv');if(sv)sv.style.display=add.hidden?'':'none';draw();drawAdd()},'');ab.id='t_stSA1';
  seGlowCss();
  draw();setTimeout(()=>{try{const e=box.querySelector('.seGlow');e&&e.scrollIntoView({block:'center'})}catch(_){}},60);w.foot(ab);{const sv=w.querySelector('#t_seSv');if(sv){const o0=sv.onclick;sv.onclick=()=>{apply();o0&&o0.call(sv)}}}}
/* ---- v563: ③スタイルの後半「枠・テキストボックス」。字幕の後ろの枠は別のキャンバス(#t_sb。合成モード=mix-blend-mode)に描く。すりガラスは #t_fg(backdrop-filter)。
   書き出しは tlRender が e.bx(枠のキャンバス)・e.bm(合成モード)・e.fg(後ろをぼかす所)を作り、tlDrawE が 後ろをぼかす→枠→文字 の順に描く */
/* v920: キャンバスの中身を (cx,cy) を中心に回す */
function cvRot(c,a,cx,cy){if(!c||!a||!c.width)return;let t=cvRot._t;if(!t)t=cvRot._t=document.createElement('canvas');if(t.width!==c.width||t.height!==c.height){t.width=c.width;t.height=c.height}const tx=t.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,t.width,t.height);tx.drawImage(c,0,0);
  const x=c.getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.filter='none';x.globalAlpha=1;x.clearRect(0,0,c.width,c.height);x.translate(cx,cy);x.rotate(a*Math.PI/180);x.translate(-cx,-cy);x.drawImage(t,0,0);x.restore()}
/* v920: 角度を -180〜180 にして、0°・90°・180°の近く(4°以内)は吸い付く */
function ortSnap(r){r=((r%360)+540)%360-180;for(const q of[0,90,-90,180,-180])if(Math.abs(r-q)<4)r=q;if(r===-180)r=180;return Math.round(r*10)/10}
window.ortSnap=ortSnap;
/* v920: 2本指をひねる=文字を回す(8°ひねってから回り始める)。グループは全部の行 */
function ortPinch(st,a,b){const an=Math.atan2(b.y-a.y,b.x-a.x);if(st.a0==null)return;let d=((an-st.a0)*180/Math.PI%360+540)%360-180;if(!st.rOn){if(Math.abs(d)<8)return;st.rOn=true;st.a0=an;d=0}
  const r=ortSnap(st.r0+d);(st.g.grp?rowsOf(st.g):[st.g]).forEach(x=>{if(r)x.ort=r;else delete x.ort});showFn('回転 '+Math.round(r)+'°')}
function bxPrep(X){const c=X?X.sb:document.getElementById('t_sb');if(!c)return null;let W,H,dp;
  if(X){W=X.W;H=X.H;dp=X.dp||1}else{const p=$('pl');W=p.clientWidth;H=p.clientHeight;dp=devicePixelRatio||1;if(c.width!==Math.round(W*dp)||c.height!==Math.round(H*dp)){c.width=Math.round(W*dp);c.height=Math.round(H*dp)}
    c.style.mixBlendMode='normal';const f=document.getElementById('t_fg');if(f)f.hidden=true}
  const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.setTransform(dp,0,0,dp,0,0);return {c,x,W,H,dp,F:[]}}
/* 固定サイズの枠(画面の割合 T.bxr) */
function bxFix(BX,T){const r=T.bxr||{l:.1,t:.7,r:.9,b:.95};window.bxDraw(BX.x,T,r.l*BX.W,r.t*BX.H,(r.r-r.l)*BX.W,(r.b-r.t)*BX.H,BX.H/1080,BX.F,BX.W)}
function bxEnd(BX,T,X){if(!BX)return;const on=!!(T&&T.bx),m=on&&T.bxm&&T.bxm!=='source-over'?T.bxm:'';
  if(X){X.bxOn=on;X.bxm=m||'source-over';X.fg=BX.F.length?BX.F:null;return}
  BX.c.style.mixBlendMode=m||'normal';let f=document.getElementById('t_fg');
  if(BX.F.length){if(!f){f=document.createElement('div');f.id='t_fg';f.style.cssText='position:absolute;z-index:1;pointer-events:none';BX.c.parentNode.insertBefore(f,BX.c)}
    const q=BX.F[0],d=BX.dp,bl='blur('+(q.b/d).toFixed(1)+'px)';f.hidden=false;Object.assign(f.style,{left:q.x/d+'px',top:q.y/d+'px',width:q.w/d+'px',height:q.h/d+'px',borderRadius:q.r/d+'px',backdropFilter:bl,webkitBackdropFilter:bl})}
  else if(f)f.hidden=true}
/* ---- v562: 字幕テンプレート③スタイル(前半: 文字の太さ・文字の色・ストローク(二重)・シャドウ。枠・テキストボックスは次)。
   stpl[k].sty=[{id,n,wt,c,st,sw,sc,d,dw,dc,sh,shc,sho,shd,sha,shx,shy,shb,shs}]。字幕は g.sy(使うスタイルのid)。数値は1080pの画素(太は文字の大きさ60を基準)。
   右上のタップ=登録したスタイルを順に(最後は元の見た目)。長タップ=このポップアップ。き・奥=キャンバス(styledText の s.ty)、太=DOM(bkSty。書き出しは tlText が写す) */
function stY(g){if(!g)return null;const T=stAll()[STK(g)];styMig(T);{const V=window.__syTpPv,vis=id=>{const e=document.getElementById(id);return e&&!e.hidden&&e.offsetParent};if(V&&(vis('t_syTpB')||vis('t_syBxTpB'))&&V.k===STK(g)){const q=V.P();if(q)return q}}/* v1005: スタイルのテンプレートを開いている間はそのスタイル */{const V=window.__dtPv;if(V&&V.sy&&T&&V.k===STK(g))return Array.isArray(T.sty9)&&T.sty9[0]||null}/* v984: 詳細設定のスタイルを開いている間はそれを見せる */if(!g.sy)return null/* v897: 元のスタイルは廃止 */;if(!T)return null;if(g.sy===DTO)return dtSy(T)||null;/* v984: テンプレート専用 */for(let n=1;n<=8;n++){const L=T[syF(n)];const q=Array.isArray(L)&&L.find(p=>p.id===g.sy);if(q)return q}return null}
const STYD={wt:0,c:'#ffffff',st:1,sw:6,sc:'#000000',d:0,dw:6,dc:'#ffffff',sh:0,shc:'#000000',sho:60,shd:6,sha:45,shx:0,shy:0,shb:8,shs:0,
  /* v563: 枠・テキストボックス */bx:0,bxs:'round',bxc:'#000000',bxo:60,bxg:0,bxc2:'#ffffff',bxgd:'v',bxlw:0,bxlc:'#ffffff',bxbl:0,bxsho:0,bxshd:6,bxshb:10,bxshc:'#000000',bxsz:'a',bxp:20,bxm:'source-over'};
const BXL=[['rect','四角','s'],['round','角丸','s'],['ellipse','楕円','s'],['capsule','カプセル','s'],['band','帯','s'],['uline','下線だけ','s'],['bubble','吹き出し','p'],['obubble','丸い吹き出し','p'],['cloud','もくもく雲','p'],['burst','ギザギザ','p'],['star','星','p'],['heart','ハート','p'],['hand','手書き風','p'],['slant','斜め','p'],['double','二重線','c'],['corner','四隅のカギ','c'],['ribbon','リボン','c'],['hex','六角形','c'],['quote','左に縦線','c'],['frost','すりガラス','c']];
const BXM=[['source-over','通常'],['multiply','乗算'],['screen','スクリーン'],['overlay','オーバーレイ'],['darken','比較（暗）'],['lighten','比較（明）'],['color-dodge','覆い焼き'],['color-burn','焼き込み'],['hard-light','ハードライト'],['soft-light','ソフトライト'],['difference','差の絶対値'],['exclusion','除外'],['hue','色相'],['saturation','彩度'],['color','カラー'],['luminosity','輝度']];
const hx6=c=>{c=String(c||'');if(/^#[0-9a-f]{6}$/i.test(c))return c.toLowerCase();const m=/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c);return m?('#'+m[1]+m[1]+m[2]+m[2]+m[3]+m[3]).toLowerCase():null};
/* 登録の時の中身=今の見た目(使っているスタイルがあればその写し) */
function styBase(g){const T=stY(g);if(T){const o={...T};delete o.id;delete o.n;return o}
  const k=SPK(g),o={...STYD};if(k==='b'){o.sw=8;return o}const P=(window.PT_get&&(window.PT_get('sub'+k)||window.PT_get('sub')))||{};
  o.c=hx6(k==='f'?'#ffffff':(TPL[k].c||P.color))||'#ffffff';const sc=hx6(k==='f'?(TPL.f.c||'#d6337f'):P.stColor);if(sc)o.sc=sc;
  if(P.stW>0||k==='f')o.sw=Math.round(P.stW||6);else o.st=0;
  if(P.shOp>0){o.sh=1;o.sho=Math.round(P.shOp);o.shd=Math.round(P.shDist??2);o.sha=90;o.shb=Math.round(P.shBlur??8);o.shc=hx6(P.shColor)||'#000000'}
  if(hx6(g.ci))o.c=hx6(g.ci);if(hx6(g.co)){o.sc=hx6(g.co);o.st=1}if(g.cw!=null){o.sw=g.cw;o.st=g.cw>0?1:0}if(g.chp>0){o.sh=1;o.sho=g.chp;o.shd=2;o.sha=90;if(hx6(g.chc))o.shc=hx6(g.chc)}return o}
const syRGBA=(c,a)=>{const n=parseInt((hx6(c)||'#000000').slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+Math.max(0,Math.min(1,a))+')'};
/* 太(DOM): 太さ=文字の色の線、ストローク・二重=文字の影を輪にして並べる、シャドウ=ずらしてぼかした輪 */
function bkSty(o,T){const fz=parseFloat(o.style.fontSize)||40,u=fz/60,th=(+T.wt||0)*u,sw=T.st?(+T.sw||0)*u:0,dw=T.st&&T.d?(+T.dw||0)*u:0,c=T.c||'#ffffff';
  o.style.color=c;o.style.setProperty('-webkit-text-fill-color',c);o.style.setProperty('-webkit-text-stroke',th>0?(th*2).toFixed(2)+'px '+c:'0px transparent');o.style.paintOrder='stroke fill';
  const ring=(r,col,b,dx,dy)=>{const n=r<.5?1:Math.min(36,Math.max(8,Math.ceil(Math.PI*r))),a=[];for(let i=0;i<n;i++){const t=i/n*2*Math.PI,R=n===1?0:r;a.push((dx+R*Math.cos(t)).toFixed(2)+'px '+(dy+R*Math.sin(t)).toFixed(2)+'px '+b.toFixed(1)+'px '+col)}return a};
  const L=[];if(sw>0)L.push(...ring(sw,T.sc||'#000000',0,0,0));if(dw>0)L.push(...ring(sw+dw,T.dc||'#ffffff',0,0,0));
  if(T.sh){const a=(+T.sha||0)*Math.PI/180,D=+T.shd||0;L.push(...ring(sw+dw+(+T.shs||0)*u,syRGBA(T.shc,(T.sho??60)/100),(+T.shb||0)*u,(D*Math.cos(a)+(+T.shx||0))*u,(D*Math.sin(a)+(+T.shy||0))*u))}
  o.style.textShadow=L.length?L.join(','):'none'}
/* v912: スタイルはグループ全体に効く(行ごとのスタイル lsy は消す) */
const stySet=(g,id)=>{(g.grp?rowsOf(g):[g]).forEach(x=>{if(id)x.sy=id;else delete x.sy;delete x.lsy})};
function tapSty(g,sn){sn=sn||1;const T=stAll()[STK(g)],L=syA(T,sn);if(!L.length&&!(sn===1&&dtSy(T))){showFn('スタイルが登録されていません（長タップで登録）');return}
  const C=styC(T,sn),P=sn===1&&dtSy(T)?DTO:'',id=P?dtNext(C,P,g.sy):C[(C.indexOf(g.sy||'')+1)%C.length],n=id&&(id===DTO?dtSy(T):L.find(z=>z.id===id));/* v983: 詳細設定のスタイル→なし→一覧 *//* v893: 一覧の上から順に回す */stySet(g,n&&n.id);save();showOv(pos);showFn(n?n.n:'スタイルなし')}
/* スタイルのポップアップ: 「名前✏️」「編集」「削除」の行 ＋「登録」「❌」 */
function popSty(g,sn){sn=sn||1;const w=stPop(g,'スタイル'+(sn>1?sn:''));w.dataset.kind='sty';w.syn=sn;stSnap(w);w.redo=()=>styList(w,g);styList(w,g)}
/* v1033: 色のボタン(前のスタイルのボタン)。色の一覧は1つだけ(stpl.col=[{id,n,c}])で、どの字幕テンプレートの文字にも効く。字幕は g.cc='#rrggbb'(文字ごとは cs[i].cc)。無し=テンプレートの元の色。
   タップ=無し→一覧の上から順に。長タップ=色の一覧(SE・スタイルの一覧と同じ見た目と操作)。色を消しても、もう付けた字幕の色はそのまま */
const COLD=[['ピンク','#ff5cb8'],['赤','#ff2b2b'],['青','#2b8cff'],['黄色','#ffe02b'],['緑','#2bd04a']];
function colL(){const o=stAll();if(!Array.isArray(o.col)){o.col=COLD.map(([n,c],i)=>({id:'c'+(i+1),n,c}));stSave(o)}return o.col}
const ccSet=(g,c,id)=>{(g.grp?rowsOf(g):[g]).forEach(x=>{if(c){x.cc=c;if(id)x.cci=id;else delete x.cci}else{delete x.cc;delete x.cci}})};
/* v1038: 色の一覧の物にストローク(st=使う・sw=幅・sc=色)。字幕は g.cci=その色のid(無い時・文字ごとは同じ色の物) */
function ccStk(c,id){c=hx6(c);if(!c)return null;let L=[];try{L=colL()}catch(_){return null}const q=(id&&L.find(z=>z.id===id&&hx6(z.c)===c))||L.find(z=>hx6(z.c)===c);return q&&q.st?{sw:+q.sw||0,sc:hx6(q.sc)||'#000000'}:null}window.ccStk=ccStk;
/* スタイルに色を重ねる(テンプレートのスタイルはメイン色・自分で設定は文字の色)。スタイルを調整している間は元の色で見せる */
function stYc(g){let T=stY(g);const c=g&&hx6(g.cc);if(!c)return T;/* v1038: スタイルが無いテンプレートでも、ストロークの付いた色は今の見た目にストロークを重ねる */if(!T){if(!ccStk(c,g.cci))return T;try{T=styBase(g)}catch(_){return null}}const vis=id=>{const e=document.getElementById(id);return e&&!e.hidden&&e.offsetParent};if(window.__dtPv&&window.__dtPv.sy||vis('t_syTpB')||vis('t_syBxTpB'))return T;const K=ccStk(c,g.cci);return K?{...T,c,sytA:c,st:K.sw>0?1:0,sw:K.sw,sc:K.sc}:{...T,c,sytA:c}}
function tapCc(g){const L=colL(),cur=hx6(g.cc),i0=cur?L.findIndex(q=>q.id===g.cci&&hx6(q.c)===cur):-1,i=cur?(i0>=0?i0:L.findIndex(q=>hx6(q.c)===cur))+1:0,j=(i+1)%(L.length+1),q=j?L[j-1]:null;ccSet(g,q&&q.c,q&&q.id);save();showOv(pos);showFn(q?'色：'+q.n:'色：無し')}
function popCol(g){const w=stPop(g,'色');w.dataset.kind='col';stSnap(w);w.redo=()=>colList(w,g);colList(w,g)}
const colDot=c=>{const d=document.createElement('span');d.style.cssText='width:26px;height:26px;flex:none;border-radius:50%;border:2px solid var(--line);'+(c?'background:'+c:'background:repeating-linear-gradient(135deg,#888 0 4px,transparent 4px 8px)');return d};
/* v1042: 一覧の窓の共通部品。色・(これから)スタイル・テクスチャ・フィルター・エフェクト・SE を全部これで描く=見た目と操作が必ず同じ。
   1回タップ=画面に見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番・下に「〇〇の追加と削除」「保存して閉じる」。決定しないで閉じたら見本を元に戻す。
   o={key,title,ids:{list,none,add,tog},hint?,items()=>[{id,name,lead?()=>要素,sub?}],none?:{label,lead?()=>要素},init()=>最初に光らせるid('_'=無し・null=どれでもない),
      snap()=>元に戻す関数,apply(id|'_'),edit(id),move(id,tg),del:{msg(item),run(id)},add:{label,run()=>新しいid},togLabel,done(id|'_')} */
function lsWin(w,o){stArOff();stClr(w);{const hx=w.querySelector('#t_syX');if(hx)hx.remove()}delete w.dataset.ed;w.redo=()=>lsWin(w,o);sfGlCss();const L=o.items();
  if(!w.lsS||w.lsS.key!==o.key){const S=w.lsS={key:o.key,cand:o.init(),ok:false,back:o.snap()};
    /* 決定しないで閉じた時は、見本で変えた物を元に戻す */const mo=new MutationObserver(()=>{if(!w.isConnected){mo.disconnect();if(!S.ok){try{S.back()}catch(_){}try{save();showOv(pos)}catch(_){}}}});mo.observe(document.body,{childList:true})}
  const S=w.lsS;if(S.cand&&S.cand!=='_'&&!L.some(z=>z.id===S.cand))S.cand=null;
  const hd=w.querySelector('b');hd.textContent=o.title;hd.style.cssText='flex:1';
  const box=document.createElement('div');box.id=o.ids.list;w.body.appendChild(box);
  const prev=()=>{if(S.cand)o.apply(S.cand);else S.back();try{save();showOv(pos)}catch(_){}};
  const done=()=>{S.ok=true;prev();w.remove();try{showOv(pos)}catch(_){}};
  const tapC=id=>{if(id===S.cand){done();if(o.done)o.done(id);return}S.cand=id;try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}prev();lsWin(w,o)};
  box.appendChild(lsHint(o.hint||'1回タップ=画面に見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番を変える'));
  const nmEl=(t)=>{const nm=document.createElement('span');nm.textContent=t;nm.style.cssText='flex:1;padding:8px 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';return nm};
  if(o.none){const on=S.cand==='_',r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.id=o.ids.none;if(o.none.lead)r.appendChild(o.none.lead());r.appendChild(nmEl(o.none.label));r.style.cursor='pointer';r.onclick=()=>tapC('_');box.appendChild(r)}
  L.forEach(p=>{const id=p.id,on=id===S.cand,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.dataset.lid=id;
    if(p.lead)r.appendChild(p.lead());r.appendChild(nmEl(p.name));if(p.sub){const sb=document.createElement('span');sb.className='lsSub';sb.textContent=p.sub;sb.style.cssText='flex:none;font-size:12px;color:var(--muted)';r.appendChild(sb)}r.style.cursor='pointer';
    r._ed=()=>{S.cand=id;prev();o.edit(id)};lpRow(r,box,()=>tapC(id),r._ed,tg=>{if(tg!=null){o.move(id,Math.max(0,Math.min(L.length-1,tg)));showFn('順番を変えました')}lsWin(w,o)});
    if(w.addOn){const x=stBtn('削除',()=>ask(o.del.msg(p),'削除する',()=>{o.del.run(id);if(S.cand===id)S.cand=null;lsWin(w,o)}),'font-size:13px;min-width:56px');x.className='lsDel';r.appendChild(x)}
    box.appendChild(r)});
  if(w.addOn){const b2=stBtn(o.add.label,()=>{const id=o.add.run();if(id==null)return;w.addOn=false;S.cand=id;prev();o.edit(id)},'width:100%;margin-top:6px');b2.id=o.ids.add;w.body.appendChild(b2)}
  const ab=stBtn(w.addOn?'閉じる':o.togLabel,()=>{w.addOn=!w.addOn;lsWin(w,o)},'');ab.id=o.ids.tog;
  const ft=w.foot(ab);const sv=ft.querySelector('#t_seSv');if(sv){sv.onclick=()=>{stArOff();done()};if(w.addOn){sv.style.display='none';ab.style.gridColumn='1 / -1'}}
  setTimeout(()=>{try{const e=box.querySelector('.seGlow');e&&e.scrollIntoView({block:'center'})}catch(_){}},60)}
function colList(w,g){const rs=g.grp?rowsOf(g):[g];
  lsWin(w,{key:'col',title:'色',ids:{list:'t_colL',none:'t_colNone',add:'t_colR',tog:'t_colA1'},togLabel:'色の追加と削除',
    items:()=>colL().map(p=>({id:p.id,name:p.n,lead:()=>colDot(p.c)})),none:{label:'無し（テンプレートの色）',lead:()=>colDot(null)},
    init:()=>{const L=colL(),c=hx6(g.cc),q=c&&(L.find(z=>z.id===g.cci&&hx6(z.c)===c)||L.find(z=>hx6(z.c)===c));return q?q.id:c?null:'_'},
    snap:()=>{const s=rs.map(x=>[x,x.cc,x.cci]);return()=>s.forEach(([x,a,b])=>{if(a===undefined)delete x.cc;else x.cc=a;if(b===undefined)delete x.cci;else x.cci=b})},
    apply:id=>{if(id==='_')ccSet(g,null);else{const q=colL().find(z=>z.id===id);ccSet(g,q?q.c:null,id)}},
    edit:id=>colEdit(w,g,id),
    move:(id,tg)=>{const o=stAll(),C=colL(),b=C.filter(z=>z.id!==id),me=C.find(z=>z.id===id);b.splice(tg,0,me);o.col=b;stSave(o)},
    del:{msg:p=>'「'+p.name+'」を削除しますか？\n（もう付けた字幕の色はそのままです）',run:id=>{const o=stAll();o.col=colL().filter(z=>z.id!==id);stSave(o)}},
    add:{label:'＋ 色を追加',run:()=>{const o=stAll(),C=colL();let i=C.length+1;while(C.some(z=>z.n==='色'+i))i++;const p={id:'c'+Date.now().toString(36),n:'色'+i,c:hx6(g.cc)||'#ffffff'};C.push(p);stSave(o);showFn('「'+p.n+'」を追加しました');return p.id}},
    done:id=>{const q=colL().find(z=>z.id===id);showFn(q?'色：'+q.n:'色：無し')}})}
/* 色の調整: スタイルの調整と同じ形(名前の欄・✕=保存しないで一覧へ・下に「保存して閉じる」) */
function colEdit(w,g,id){const P=()=>colL().find(z=>z.id===id);if(!P()){colList(w,g);return}stClr(w);stEnter(w,'c'+id);w.dataset.ed=id;
  const hd=w.querySelector('b');hd.textContent='色の調整';hd.style.cssText='flex:1';
  if(!w.querySelector('#t_syX')){const hx=document.createElement('button');hx.type='button';hx.id='t_syX';hx.textContent='✕';hx.setAttribute('aria-label','閉じる');hx.style.width='40px';hx.onclick=()=>{stArOff();if(w.ent)stPut(w.ent);w.ent=null;w.entK=null;w.colNm=null;colList(w,g)};w.firstChild.appendChild(hx)}
  const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:6px';const nmI=document.createElement('input');nmI.type='text';nmI.id='t_colNmIn';nmI.value=w.colNm!=null&&w.colNmK===id?w.colNm:P().n;nmI.style.cssText='min-height:40px;font-size:15px;flex:1;min-width:0;box-sizing:border-box;padding:0 8px';nmI.oninput=()=>{w.colNm=nmI.value;w.colNmK=id};r.appendChild(nmI);w.body.appendChild(r);
  const set=c=>{P().c=c;stSave(stAll());if(w.lsS&&w.lsS.cand===id)ccSet(g,c,id);try{showOv(pos)}catch(_){}};
  const cr=w.row('文字の色');cr.style.gap='4px';const bs=[];const pk=document.createElement('input');pk.type='color';pk.id='t_colPk';pk.style.cssText='width:34px;height:28px;padding:0;border:0;background:none';
  const paint=()=>{const v=hx6(P().c);bs.forEach(b=>{b.style.outline=b.dataset.c===v?'3px solid var(--accent)':'none'});pk.value=v||'#ffffff'};
  COLS.forEach(([n,c])=>{const b=document.createElement('button');b.type='button';b.dataset.c=c;b.setAttribute('aria-label',n);b.style.cssText='width:26px;height:26px;flex:none;padding:0;border-radius:50%;border:2px solid var(--line);background:'+c;b.onclick=()=>{set(c);paint()};bs.push(b);cr.appendChild(b)});
  const lab=document.createElement('label');lab.style.cssText='display:flex;align-items:center;gap:2px;font-size:18px';pk.oninput=()=>{set(pk.value);paint()};lab.append('🎨',pk);cr.appendChild(lab);paint();w.body.appendChild(cr);
  /* v1038: ストローク(□使う・幅・色)。見た目はスタイルの調整と同じ */{const upd=()=>{stSave(stAll());try{showOv(pos)}catch(_){}};
    const h=document.createElement('div');h.className='sh';h.id='t_colStT';h.setAttribute('role','button');const c=document.createElement('input');c.type='checkbox';c.id='t_colSt';c.checked=!!P().st;c.setAttribute('aria-label','ストロークを使う');const t=document.createElement('span');t.textContent='ストローク';const ar=document.createElement('i');ar.className='ar';
    const bd=document.createElement('div');bd.id='t_colStB';bd.className='sb';bd.hidden=!P().st;const pa=()=>{h.classList.toggle('op',!bd.hidden);ar.textContent=bd.hidden?'▸':'▾'};pa();
    h.onclick=e=>{if(e.target===c)return;bd.hidden=!bd.hidden;pa()};c.onclick=e=>e.stopPropagation();c.onchange=()=>{const q=P();q.st=c.checked?1:0;if(q.st){if(q.sw==null)q.sw=6;if(!q.sc)q.sc='#000000'}if(c.checked&&bd.hidden){bd.hidden=false;pa()}upd()};h.append(c,t,ar);w.body.append(h,bd);
    const i=w.rng(0,40,Math.round(P().sw==null?6:+P().sw),v=>v+'');i.id='t_colStW';i.oninput=()=>{P().sw=+i.value;try{showOv(pos)}catch(_){}};i.onchange=upd;bd.appendChild(w.row('幅',i,i._o));
    const r2=w.row('色');r2.style.gap='4px';const b2=[];const pk2=document.createElement('input');pk2.type='color';pk2.id='t_colStC';pk2.style.cssText='width:34px;height:28px;padding:0;border:0;background:none';
    const pt2=()=>{const v=hx6(P().sc)||'#000000';b2.forEach(b=>{b.style.outline=b.dataset.c===v?'3px solid var(--accent)':'none'});pk2.value=v};
    COLS.forEach(([n,cc])=>{const b=document.createElement('button');b.type='button';b.dataset.c=cc;b.setAttribute('aria-label','ストローク'+n);b.style.cssText='width:26px;height:26px;flex:none;padding:0;border-radius:50%;border:2px solid var(--line);background:'+cc;b.onclick=()=>{P().sc=cc;pt2();upd()};b2.push(b);r2.appendChild(b)});
    const l2=document.createElement('label');l2.style.cssText='display:flex;align-items:center;gap:2px;font-size:18px';pk2.oninput=()=>{P().sc=pk2.value;pt2();try{showOv(pos)}catch(_){}};pk2.onchange=upd;l2.append('🎨',pk2);r2.appendChild(l2);pt2();bd.appendChild(r2)}
  const sv2=stBtn('保存して閉じる',()=>{stArOff();const n=(w.colNm!=null&&w.colNmK===id?w.colNm:P().n).trim().slice(0,30);if(n)P().n=n;w.colNm=null;stSave(stAll());try{save()}catch(_){}const e=w.ent;if(e&&e.uh&&UH.length>e.uh+1)UH.splice(e.uh,UH.length-e.uh-1);w.ent=null;w.entK=null;colList(w,g);showFn('保存しました')},'width:100%;min-height:48px;margin-top:8px');sv2.id='t_colSv';sv2.className='tbig';w.appendChild(sv2)}
/* v965: テクスチャのボタン。字幕テンプレートごとの一覧(T.txr、最初は10種類)。字幕クリップは g.txr=id。操作はSE・スタイルの一覧と同じ */
const txNeed=T=>!!T&&(!Array.isArray(T.txr)||T.txv!==2||T.txr.some(p=>!TXT.some(t=>t.k===p.ty)));/* v969: 消した種類(透かし入りの写真)が残っていたら外す *//* v967: 前の手作りの模様(ひび割れ等)は不採用→写真の一覧に入れ替える */
function txMig(T){if(txNeed(T)){if(Array.isArray(T.txr)&&T.txv===2)T.txr=T.txr.filter(p=>TXT.some(t=>t.k===p.ty));else{T.txr=TXT.filter(t=>t.k!=='img').map(t=>txNew(t.k));T.txv=2}}}
async function txLoadU(uid){if(!uid||TXIMG['u:'+uid])return;const b=await kv('txim|'+uid);if(!b)return;const im=new Image();await new Promise(r=>{im.onload=r;im.onerror=r;im.src=URL.createObjectURL(b)});TXIMG['u:'+uid]=im;try{showOv(pos)}catch(_){}}
/* 画像を選ぶ→縮めて保存(1024まで)→ uid を返す */function txPick(cb){const fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.hidden=true;fi.id='t_txFile';document.body.appendChild(fi);
  fi.onchange=async()=>{const f=fi.files&&fi.files[0];fi.remove();if(!f)return;try{const u=URL.createObjectURL(f),im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=u});const z=Math.min(1,1024/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*z));c.height=Math.max(1,Math.round(im.naturalHeight*z));c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
    const png=/png|webp|gif/.test(f.type),b=await new Promise(r=>c.toBlob(r,png?'image/png':'image/jpeg',.85));const uid=Date.now().toString(36)+Math.random().toString(36).slice(2,6);await kv('txim|'+uid,b);await txLoadU(uid);cb(uid)}catch(e){showFn('画像を読み込めませんでした')}};fi.click()}
window.txLoaded=()=>{try{showOv(pos)}catch(_){}};
/* 開いた時に、自分の画像を読み込んでおく(書き出しで使えるように)。内蔵の写真も少し後で読み込む */setTimeout(()=>{try{const o=JSON.parse(localStorage.getItem('stpl')||'{}')||{};/* stAll()は呼ばない(早く覚えると古いまま) */Object.values(o).forEach(T=>{if(T&&Array.isArray(T.txr))T.txr.forEach(p=>{if(p.ty==='img'&&p.uid)txLoadU(p.uid);else{try{txImg(p)}catch(_){}}})})}catch(_){}},1500);
/* v996: 文字別編集で付けたスタイル・テクスチャ・フィルターの中身を探す(その字幕の字幕テンプレートの一覧から) */
function chRes(g){if(!g||!Array.isArray(g.cs)||!g.cs.some(c=>c&&(c.sy||c.tx||c.ef||c.tp||c.cc)))return null;const T=stAll()[STK(g)];
  return{sy:id=>{if(!T)return null;if(id===DTO)return dtSy(T);for(let n=1;n<=8;n++){const L=T[syF(n)];const q=Array.isArray(L)&&L.find(p=>p.id===id);if(q)return q}return null},
    tx:id=>{if(!T)return null;if(id===DTO)return dtTx(T);return Array.isArray(T.txr)&&T.txr.find(p=>p.id===id)||null},
    ef:v=>{const [k,n]=String(v).split(':');const e=window.efGet&&window.efGet(k,'t','ef',+n||1);return e&&e.f||''},
    /* v1006: 文字別編集で付けた字幕テンプレート(c.tp)の見た目=スタイル・テクスチャ・フィルター・フォント */
    tp:k=>{const P=stAll()[k];if(!P)return null;let sy=null,f='',font=null;try{sy=dtSy(P)||null;if(!sy){styMig(P);sy=syA(P,1)[0]||null}}catch(_){}
      try{const e=dtEf(P,k,'ef');if(e){const x=window.efGet&&window.efGet(e[0],e[1],'ef','T'+k);f=x&&x.f||''}}catch(_){}
      font=P.dfk||(Array.isArray(P.font)&&P.font.length===1?P.font[0]:null);if(font&&!FONTS.some(x=>x.k===font))font=null;return{sy,tx:dtTx(P)||null,f,font}}}}
function txOf(g){{const V=window.__dtPv;if(V&&V.tx&&g&&V.k===STK(g)){const T=stAll()[V.k];return T&&T.dtx||null}}/* v984 */if(!g||!g.txr)return null;const T=stAll()[STK(g)];if(g.txr===DTO)return dtTx(T);/* v984 */return T&&Array.isArray(T.txr)&&T.txr.find(p=>p.id===g.txr)||null}
function txSet(g,id){rowsOf(g).forEach(x=>{if(id)x.txr=id;else delete x.txr})}
function tapTx(g){const o=stAll(),T=o[STK(g)];if(txNeed(T)){txMig(T);stSave(o)}const L=T.txr;if(!L.length&&!dtTx(T)){showFn('テクスチャが登録されていません（長タップで追加）');return}
  const P=dtTx(T)?DTO:'',i=L.findIndex(p=>p.id===g.txr),nx=P&&dtNext(L.map(p=>p.id),P,g.txr),n=P?(nx===DTO?dtTx(T):L.find(p=>p.id===nx)):L[i+1];/* v984: テンプレートの物→なし→一覧 */txSet(g,n&&n.id);tapDone(n?'テクスチャ：'+n.n:'テクスチャなし')}
function popTx(g){const w=stPop(g,'テクスチャ');w.dataset.kind='txr';{const o=stAll();if(txNeed(o[w.k0])){txMig(o[w.k0]);stSave(o)}}stSnap(w);w.redo=()=>txList(w,g);txList(w,g)}
function txList(w,g){const k0=w.k0;stArOff();stClr(w);{const hx=w.querySelector('#t_txX');if(hx)hx.remove()}delete w.dataset.ed;w.redo=()=>txList(w,g);sfGlCss();
  if(!w.tx0){w.tx0=rowsOf(g).map(x=>[x,x.txr]);w.cand=g.txr||null;
    /* 決定しないで閉じた時(外をタップなど)は、見本で変えたテクスチャを元に戻す */const mo=new MutationObserver(()=>{if(!w.isConnected){mo.disconnect();if(!w.txOk){w.tx0.forEach(([x,a])=>{if(a===undefined)delete x.txr;else x.txr=a});try{save();showOv(pos)}catch(_){}}}});mo.observe(document.body,{childList:true})}
  const T=stAll()[k0];txMig(T);if(w.cand&&!T.txr.some(z=>z.id===w.cand))w.cand=null;
  const hd=w.querySelector('b');hd.textContent='テクスチャ';hd.style.cssText='flex:1';
  const box=document.createElement('div');box.id='t_txL';w.body.appendChild(box);
  const prev=()=>{txSet(g,w.cand);try{showOv(pos)}catch(_){}};
  const done=()=>{w.txOk=true;txSet(g,w.cand);save();w.remove();try{showOv(pos)}catch(_){}};
  const tapC=id=>{if((id||null)===(w.cand||null)){done();showFn(id?T.txr.find(z=>z.id===id).n:'テクスチャなし');return}w.cand=id||null;try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}prev();txList(w,g)};
  box.appendChild(lsHint('1回タップ=画面に見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番を変える'));
  const nmS=t=>{const s=document.createElement('span');s.textContent=t;s.style.cssText='flex:1;padding:8px 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';return s};
  {const on=!w.cand,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.id='t_txNone';r.style.cursor='pointer';r.appendChild(nmS('無し'));r.onclick=()=>tapC(null);box.appendChild(r)}/* SEと同じ: 無しが一番上 */
  T.txr.forEach(p=>{const id=p.id,on=id===w.cand,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.dataset.lid=id;r.style.cursor='pointer';r.appendChild(nmS(p.n));
    r._ed=()=>{w.cand=id;prev();txEdit(w,g,id)};lpRow(r,box,()=>tapC(id),r._ed,tg=>{if(tg!=null){const o=stAll(),Q=o[k0],it=Q.txr.find(z=>z.id===id),b=Q.txr.filter(z=>z.id!==id);b.splice(tg,0,it);Q.txr=b;stSave(o);showFn('順番を変えました')}txList(w,g)});
    if(w.addOn){const x=stBtn('削除',()=>ask('「'+p.n+'」を削除しますか？','削除する',()=>{const o=stAll();o[k0].txr=o[k0].txr.filter(z=>z.id!==id);stSave(o);if(w.cand===id)w.cand=null;w.tx0.forEach(q=>{if(q[1]===id)q[1]=undefined});(cur&&cur.list||[]).forEach(x=>{if(x.txr===id)delete x.txr});save();showOv(pos);txList(w,g)}),'font-size:13px;min-width:56px');r.appendChild(x)}
    box.appendChild(r)});
  if(!T.txr.length)box.appendChild(stEmpty('まだありません。「テクスチャの追加と削除」で追加してください'));
  if(w.addOn){const b2=stBtn('＋ テクスチャを追加',()=>{const o=stAll(),L=o[k0].txr;let i=L.length+1;while(L.some(z=>z.n==='テクスチャ'+i))i++;
      const p=txNew('crack','テクスチャ'+i);L.push(p);stSave(o);w.addOn=false;w.cand=p.id;prev();txEdit(w,g,p.id);showFn('「'+p.n+'」を追加しました')},'width:100%;margin-top:6px');b2.id='t_txR';w.body.appendChild(b2)}
  if(w.addOn){const b3=stBtn('🖼 画像からテクスチャを追加',()=>txPick(uid=>{const o=stAll(),L=o[k0].txr;let i=1;while(L.some(z=>z.n==='画像'+i))i++;const p=txNew('img','画像'+i);p.uid=uid;L.push(p);stSave(o);w.addOn=false;w.cand=p.id;prev();txEdit(w,g,p.id);showFn('「'+p.n+'」を追加しました')}),'width:100%;margin-top:6px');b3.id='t_txRi';w.body.appendChild(b3)}
  const ab=stBtn(w.addOn?'閉じる':'テクスチャの追加と削除',()=>{w.addOn=!w.addOn;txList(w,g)},'');ab.id='t_txA1';
  const ft=w.foot(ab);const sv=ft.querySelector('#t_seSv');if(sv){sv.onclick=()=>{stArOff();done()};if(w.addOn){sv.style.display='none';ab.style.gridColumn='1 / -1'}}
  setTimeout(()=>{try{const e=box.querySelector('.seGlow');e&&e.scrollIntoView({block:'center'})}catch(_){}},60)}
/* 調整の窓: 名前・種類・種類ごとの項目・強さ・不透明度・範囲(・色・模様を変える)。✕=保存しないで一覧へ・下に「保存して閉じる」(SE・スタイルの調整と同じ形) */
function txEdit(w,g,id){const k0=w.k0,P=()=>w.dtOwn?stAll()[k0].dtx:(stAll()[k0].txr||[]).find(z=>z.id===id);/* v984: dtOwn=字幕テンプレートの詳細設定の中 */if(!P()){txList(w,g);return}stArOff();stClr(w);stEnter(w,'x'+k0+id);w.dataset.ed=id;
  const sv=()=>stSave(stAll()),live=()=>{try{showOv(pos)}catch(_){}},up=()=>{sv();live()};
  const hd=w.querySelector('b');hd.textContent='テクスチャの調整';hd.style.cssText='flex:1';
  if(!w.dtOwn&&!w.querySelector('#t_txX')){const hx=document.createElement('button');hx.type='button';hx.id='t_txX';hx.textContent='✕';hx.setAttribute('aria-label','閉じる');hx.style.width='40px';hx.onclick=()=>{stArOff();if(w.ent)stPut(w.ent);w.ent=null;w.entK=null;w.txNm=null;txList(w,g)};w.firstChild.appendChild(hx)}
  if(!w.dtOwn){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:6px';const nmI=document.createElement('input');nmI.type='text';nmI.id='t_txNmIn';nmI.maxLength=30;nmI.setAttribute('aria-label','名前');nmI.value=w.txNm!=null&&w.txNmK===id?w.txNm:P().n;nmI.style.cssText='min-height:40px;font-size:15px;flex:1;min-width:0;box-sizing:border-box;padding:0 8px';nmI.oninput=()=>{w.txNm=nmI.value;w.txNmK=id};r.appendChild(nmI);w.body.appendChild(r)}
  const chips=(lb,id2,items,cur0,f,cols)=>{const g2=document.createElement('div');g2.id=id2;g2.style.cssText='display:grid;grid-template-columns:repeat('+(cols||items.length)+',1fr);gap:6px;flex:1';
    items.forEach(([v,t])=>{const on=v===cur0,b=stBtn(t,()=>f(v),'min-height:40px;font-size:13px;padding:2px 4px;border-radius:10px;'+(on?'border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 22%,var(--btn));font-weight:700':''));b.dataset.v=v;if(on)b.className='on';g2.appendChild(b)});const r=w.row(lb,g2);w.body.appendChild(r);return r};
  const rg=(lb,key,mn,mx,unit,id2)=>{const i=w.rng(mn,mx,Math.round(+P()[key]||0),v=>v+(unit||''));i.id=id2;i.oninput=()=>{P()[key]=+i.value;live()};i.onchange=sv;w.body.appendChild(w.row(lb,i,i._o));return i};
  const T=txT(P().ty);
  {const r=chips('種類','t_txTy',TXT.map(t=>[t.k,t.n]),T.k,v=>{if(v===P().ty)return;const q=P(),o=txT(q.ty),nT=txT(v);if(q.n===o.n){q.n=nT.n;if(w.txNmK===id)w.txNm=null}o.p.forEach(z=>delete q[z[0]]);delete q.col;delete q.cut;q.ty=v;nT.p.forEach(z=>q[z[0]]=z[4]);if(nT.col)q.col=nT.col;if(nT.cut)q.cut=0;up();txEdit(w,g,id)},2);r.style.alignItems='flex-start'}
  T.p.forEach(([key,lb,mn,mx,df,unit])=>rg(lb,key,mn,mx,unit,'t_txP_'+key));
  if(T.im==='user'){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin:4px 0';const im=TXIMG['u:'+P().uid];const th=document.createElement('div');th.id='t_txTh';th.style.cssText='width:64px;height:40px;border-radius:6px;border:1px solid var(--line);background:#333 center/cover no-repeat'+(im?';background-image:url('+im.src+')':'');
    const b=stBtn(im?'🖼 画像を変える':'🖼 画像を選ぶ',()=>txPick(uid=>{P().uid=uid;up();txEdit(w,g,id)}),'flex:1;min-height:40px');b.id='t_txPick';r.append(th,b);w.body.appendChild(r)}
  if(T.bl)chips('重ね方','t_txBl',TXBL,P().bl||T.bl,v=>{P().bl=v;up();txEdit(w,g,id)},4);
  rg(T.im?'くっきり':'強さ','st',0,100,'%','t_txSt');
  rg('不透明度','op',0,100,'%','t_txOp');
  chips('範囲','t_txRg',[['f','文字だけ'],['s','ストロークだけ'],['b','文字とストローク']],P().rg||'f',v=>{P().rg=v;up();txEdit(w,g,id)});
  if(T.cut)chips('描き方','t_txCut',[[0,'線で描く'],[1,'穴を開ける']],P().cut?1:0,v=>{P().cut=v;up();txEdit(w,g,id)});
  if(T.col){const r=w.row('色');r.style.gap='4px';const bs=[];const pk=document.createElement('input');
    const paint=()=>{const v=String(P().col||'').toLowerCase();bs.forEach(b=>b.style.outline=b.dataset.c.toLowerCase()===v?'3px solid var(--accent)':'none');pk.value=/^#[0-9a-f]{6}$/i.test(P().col)?P().col:'#000000'};
    COLS.forEach(([n,c])=>{const b=document.createElement('button');b.type='button';b.dataset.c=c;b.setAttribute('aria-label',n);b.style.cssText='width:26px;height:26px;flex:none;padding:0;border-radius:50%;border:2px solid var(--line);background:'+c;b.onclick=()=>{P().col=c;paint();up()};bs.push(b);r.appendChild(b)});
    const lab=document.createElement('label');lab.style.cssText='display:flex;align-items:center;gap:2px;font-size:18px';pk.type='color';pk.id='t_txCol';pk.style.cssText='width:34px;height:28px;padding:0;border:0;background:none';pk.oninput=()=>{P().col=pk.value;paint();live()};pk.onchange=()=>{P().col=pk.value;up()};lab.append('🎨',pk);r.appendChild(lab);paint();w.body.appendChild(r)}
  /* v972: 🎲は錆の模様の「ランダムの種」を変えるだけで、写真には効かないので錆だけに出す */if(P().ty==='rust'){const b=stBtn('🔄 錆の出方を変える（押すたびに別の錆）',()=>{P().sd=((+P().sd||1)%9999)+1;up()},'width:100%;min-height:40px;margin-top:4px');b.id='t_txSd';w.body.appendChild(b)}
  if(w.dtOwn)return;
  const sv2=stBtn('保存して閉じる',()=>{stArOff();const n=(w.txNm!=null&&w.txNmK===id?w.txNm:P().n).trim().slice(0,30);if(n)P().n=n;w.txNm=null;stSave(stAll());try{save()}catch(_){}const e=w.ent;if(e&&e.uh&&UH.length>e.uh+1)UH.splice(e.uh,UH.length-e.uh-1);w.ent=null;w.entK=null;txList(w,g);showFn('保存しました')},'width:100%;min-height:48px;margin-top:8px');sv2.id='t_txSv';sv2.className='tbig';w.appendChild(sv2)}
/* v980: ムーブ(元の動画だけを動かす。字幕・テロップには触らない)。一覧は localStorage 'mvL'(全部の字幕で共通)。種類=ズーム・パン
   字幕クリップ: g.mv=id・g.mvc={x,y,s}(ズームの枠を手で決めた時。x,y=枠の真ん中 0〜1・s=倍率)・g.mvF={x,y}(見つけた顔の位置)・g.mvd=パンの向き(u/d/l/r) */
const MVT=[['zoom','ズーム'],['pan','パン'],['out','ズームアウト']];
function mvNew(ty,n){const o={id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),ty:ty||'zoom'};if(o.ty==='pan'){o.n=n||'パン';o.sp=5}else if(o.ty==='out'){o.n=n||'ズームアウト';o.sp=3;o.st=90;o.fr='';o.mono=0;o.sep=0;o.film=0;o.nz=0;o.se=''}else{o.n=n||'ズーム';o.ti=0.3;o.to=0.3;o.zr=30;o.ct='f'}return o}
let MVC=null;
function mvL(){if(MVC)return MVC;let L=null;try{L=JSON.parse(localStorage.getItem('mvL')||'null')}catch(_){}if(!Array.isArray(L)){L=[mvNew('zoom'),mvNew('pan')];L[1].id+='p';mvPut(L)}/* v987: ズームアウトを1回だけ足す */try{if(!localStorage.getItem('mvOut1')){localStorage.setItem('mvOut1','1');if(!L.some(p=>p.ty==='out')){const o=mvNew('out');o.id+='o';L.push(o);mvPut(L)}}}catch(_){}return MVC=L}
function mvPut(L){MVC=L;try{localStorage.setItem('mvL',JSON.stringify(L))}catch(_){}}
function mvGet(id){return id?mvL().find(p=>p.id===id)||null:null}
window.mvGet=mvGet;window.mvL=()=>mvL();
/* 今の時刻の動き。{s=倍率,px,py=拡大の中心(0〜1)}。動かない時は null。画面(video)と書き出し(drawFrame)で同じ式 */
const mvEO=u=>1-Math.pow(1-u,3),mvEIO=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,mvCl=(v,a,b)=>Math.max(a,Math.min(b,v));
function mvAt(L,t){if(!L||t==null)return null;const r=L.find(x=>x.mv&&!x.se&&!x.gap&&t>=x.a&&t<x.b);if(!r)return null;const P=mvGet(r.mv);if(!P)return null;
  let a=r.a,b=r.b,h=r;if(r.grp){const M=L.filter(x=>x.grp===r.grp&&x.mv===r.mv);a=Math.min(...M.map(x=>x.a));b=Math.max(...M.map(x=>x.b));h=M.reduce((p,x)=>x.a<p.a?x:p,M[0])}
  const D=Math.max(1e-3,b-a),u=t-a;if(P.ty==='out')return null;
  if(P.ty==='pan'){/* 決まった速さ(画面の幅の sp%/秒)で動く。端が見えないよう、動く分だけ拡大(最大1.67倍)。端まで来たら止まる */
    const v=mvCl(+P.sp||5,0.5,50)/100,hw=mvCl(v*D,0.03,0.4),S=1/(1-hw),m=Math.min(hw,v*Math.max(0,u)),d=h.mvd||'r';
    let lx=hw/2,ly=hw/2;if(d==='r')lx=m;else if(d==='l')lx=hw-m;else if(d==='d')ly=m;else ly=hw-m;return{s:S,px:lx/hw,py:ly/hw}}
  const S=h.mvc&&+h.mvc.s>1?+h.mvc.s:1+mvCl(+P.zr||0,0,300)/100;if(S<=1.0001)return null;
  let ti=Math.max(0,+P.ti||0),to=Math.max(0,+P.to||0);if(ti+to>D){const k=D/(ti+to);ti*=k;to*=k}
  let e=1;if(ti>0&&u<ti)e=mvEO(u/ti);if(to>0&&b-t<to)e=Math.min(e,mvEIO((b-t)/to));
  const c=h.mvc?h.mvc:P.ct==='f'&&h.mvF?h.mvF:{x:.5,y:.5},iw=1/S,lx=mvCl(c.x-iw/2,0,1-iw),ly=mvCl(c.y-iw/2,0,1-iw);
  return{s:1+(S-1)*e,px:lx/(1-iw),py:ly/(1-iw)}}
window.mvAt=mvAt;window.subMvAt=t=>{try{return mvAt(TL.list,t)}catch(_){return null}};
/* 画面: 元の動画(t_pv・t_pv2)だけに拡大・移動を付ける */
function mvTf(z){return z&&z.s>1.0001?'translate('+((1-z.s)*(z.px-.5)*100).toFixed(3)+'%,'+((1-z.s)*(z.py-.5)*100).toFixed(3)+'%) scale('+z.s.toFixed(4)+')':''}
function mvApply(z){['t_pv','t_pv2'].forEach(id=>{const el=document.getElementById(id);if(!el)return;const v=mvTf(z);if(el.style.transform!==v)el.style.transform=v})}
function mvShow(t){t=t==null?pos:t;mvMark(t);if(window.mvFrOn||window.mvPlOn)return;let z=null,o=null;try{if(cur&&cur.list){z=mvAt(cur.list,t);o=mvOutAt(cur.list,t)}}catch(_){}mvApply(z);try{mvOutApply(o,t)}catch(_){}}
/* v983: 再生ヘッドの字幕にズーム・パンが付いている時は、下の段のムーブの枠線を黄色に */function mvMark(t){const b=document.querySelector('#t_scR [data-id="tz:mv"]');if(!b)return;let on=false;try{const L=cur&&cur.list||[];on=L.some(x=>x.mv&&!x.se&&!x.gap&&t>=x.a-1e-3&&t<x.b&&mvGet(x.mv))}catch(_){}b.classList.toggle('mvOn',on)}
/* v982: 古い字幕の参照(作り直された後)でも、今の一覧の同じ字幕に付ける */function mvCur(g){const L=cur&&cur.list;if(!g||!L||L.includes(g))return g;const r=g.__real||g;if(L.includes(r))return r;return L.find(x=>!x.gap&&Math.abs(x.a-r.a)<1e-3&&Math.abs(x.b-r.b)<1e-3&&x.t===r.t)||L.find(x=>!x.gap&&!x.se&&pos>=x.a-1e-3&&pos<x.b)||g}
/* v995: 選んでいる字幕クリップ(字幕2の列も)が再生ヘッドにある時は、そのクリップに付ける */function mvTg(g){try{if(sel&&!sel.gap&&cur&&cur.list&&cur.list.includes(sel)&&pos>=sel.a-1e-3&&pos<sel.b)return sel}catch(_){}return mvCur(g)}
function mvSet(g,id){rowsOf(mvCur(g)).forEach(x=>{if(id)x.mv=id;else delete x.mv})}
/* タップ=次のムーブへ(無し→1つ目→…→無し)。パンになった時は大きな矢印で向きを選ぶ */
function tapMv(g){g=mvTg(g);if(!g||g.gap){showFn('字幕クリップの上でタップしてください');return}const L=mvL();if(!L.length){showFn('ムーブが登録されていません（長タップで追加）');return}
  const i=L.findIndex(p=>p.id===g.mv),n=L[i+1];mvSet(g,n&&n.id);if(n&&n.ty==='zoom')mvFace(g);tapDone(n?'ムーブ：'+n.n:'ムーブなし');
  if(n&&n.ty==='pan')mvArrows(d=>{if(!d)return;rowsOf(g).forEach(x=>x.mvd=d);save();showOv(pos);showFn('パン：'+MVDN[d])})}
const MVDN={u:'上へ',d:'下へ',l:'左へ',r:'右へ'};
/* v982: 4つの矢印は同じ形(太い矢印を回すだけ)。文字の矢印は端末で太さが違うため */const mvArSvg=(d,sz)=>'<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" style="transform:rotate('+({u:0,r:90,d:180,l:270}[d])+'deg);display:block" aria-hidden="true"><path d="M12 2.5 21.5 12H15.5V21.5H8.5V12H2.5Z" fill="currentColor" stroke="rgba(0,0,0,.35)" stroke-width=".8" stroke-linejoin="round"/></svg>';
function mvArrows(done){const pl=$('pl');if(!pl)return;{const o=document.getElementById('t_mvAr');if(o)o.remove()}const R=pl.getBoundingClientRect();document.documentElement.classList.add('mvArOn');
  const L=document.createElement('div');L.id='t_mvAr';L.style.cssText='position:fixed;inset:0;z-index:9000;touch-action:none';
  const box=document.createElement('div');box.style.cssText='position:absolute;left:'+R.left+'px;top:'+R.top+'px;width:'+R.width+'px;height:'+R.height+'px';
  let fin=false;const t0=Date.now();/* 押した指の click が新しい層に届くので、出してすぐ(0.4秒)は反応しない */const close=d=>{if(fin||Date.now()-t0<400)return;fin=true;L.remove();document.documentElement.classList.remove('mvArOn');done(d)};
  [['u',50,18],['l',16,50],['r',84,50],['d',50,82]].forEach(([d,x,y])=>{const b=document.createElement('button');b.type='button';b.className='mvArB';b.dataset.d=d;b.innerHTML=mvArSvg(d,'62%');b.setAttribute('aria-label',MVDN[d]);b.style.left=x+'%';b.style.top=y+'%';b.onclick=e=>{e.stopPropagation();close(d)};box.appendChild(b)});
  L.onclick=()=>close(null);L.appendChild(box);document.body.appendChild(L)}
/* 顔を探す: ブラウザの FaceDetector があれば使う。無ければ MediaPipe(小さい顔検出。初回だけネットから読み込み、あとは端末に控え) */
let mvDP=null;
function mvDet(){if(window.__faceStub)return Promise.resolve(window.__faceStub);if(mvDP)return mvDP;
  mvDP=(async()=>{if('FaceDetector' in window){try{const d=new window.FaceDetector({fastMode:true,maxDetectedFaces:5}),c=document.createElement('canvas');c.width=c.height=16;await d.detect(c);return async c2=>(await d.detect(c2)).map(f=>f.boundingBox)}catch(_){}}
    const V='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',m=await import(V+'/vision_bundle.mjs'),fs=await m.FilesetResolver.forVisionTasks(V+'/wasm');
    const d=await m.FaceDetector.createFromOptions(fs,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite'},runningMode:'IMAGE',minDetectionConfidence:.4});
    return async c2=>d.detect(c2).detections.map(x=>{const b=x.boundingBox;return{x:b.originX,y:b.originY,width:b.width,height:b.height}})})();
  mvDP.catch(()=>{mvDP=null});return mvDP}
/* 再生ヘッドの画面から顔を探して g.mvF に入れる(いちばん大きい顔)。見つからない時は真ん中 */
async function mvFace(g,force,after){const P=mvGet(g&&g.mv);if(!P||P.ty!=='zoom'||P.ct!=='f')return;if(g.mvF&&!force)return;
  const V=vids[act];if(!V||!V.videoWidth)return;const k=Math.min(1,640/V.videoWidth),c=document.createElement('canvas');c.width=Math.max(1,Math.round(V.videoWidth*k));c.height=Math.max(1,Math.round(V.videoHeight*k));
  try{c.getContext('2d').drawImage(V,0,0,c.width,c.height)}catch(_){return}
  if(force||!mvDP)showFn('顔を探しています…');let B=null,err=false;try{const det=await mvDet(),R=await det(c);B=(R||[]).slice().sort((p,q)=>q.width*q.height-p.width*p.height)[0]||null}catch(e){err=true;console.warn('mvFace',e)}
  const pl=$('pl'),W=pl.clientWidth||16,H=pl.clientHeight||9,vw=V.videoWidth,vh=V.videoHeight,kk=Math.min(W/vw,H/vh),dx=(W-vw*kk)/2,dy=(H-vh*kk)/2;
  const f=B?{x:+((dx+(B.x+B.width/2)/c.width*vw*kk)/W).toFixed(4),y:+((dy+(B.y+B.height/2)/c.height*vh*kk)/H).toFixed(4)}:{x:.5,y:.5,no:1};
  rowsOf(g).forEach(x=>x.mvF=f);try{save();showOv(pos)}catch(_){}showFn(B?'顔の位置に合わせました':err?'顔を探せませんでした（ネットにつながっている時にもう一度）。真ん中にします':'顔が見つからないので真ん中にします');if(after)after()}
/* ▶ この字幕で動きを見る(動画は止めたまま、拡大・移動だけを字幕の長さで動かす) */
function mvPlay(g){const L=cur&&cur.list;g=mvCur(g);if(!L||!g)return;let a=g.a,b=g.b;if(g.grp){const M=L.filter(x=>x.grp===g.grp);a=Math.min(...M.map(x=>x.a));b=Math.max(...M.map(x=>x.b))}
  window.mvPlOn=true;const t0=performance.now(),f=()=>{const t=a+(performance.now()-t0)/1000;if(t>=b||!window.mvPlOn){window.mvPlOn=false;mvShow(pos);return}mvApply(mvAt(L,t));try{mvOutApply(mvOutAt(L,t),t)}catch(_){}requestAnimationFrame(f)};requestAnimationFrame(f)}
function popMv(g){g=mvTg(g);if(!g||g.gap){showFn('字幕クリップの上で長押ししてください');return}const w=stPop(g,'ムーブ');w.dataset.kind='mv';w.redo=()=>mvList(w,g);mvList(w,g)}
function mvList(w,g){stArOff();stClr(w);{const hx=w.querySelector('#t_mvX');if(hx)hx.remove()}delete w.dataset.ed;w.redo=()=>mvList(w,g);sfGlCss();
  if(!w.mv0){w.mv0=rowsOf(g).map(x=>[x,x.mv]);w.cand=g.mv||null;
    /* 決定しないで閉じた時(外をタップなど)は、見本で変えたムーブを元に戻す */const mo=new MutationObserver(()=>{if(!w.isConnected){mo.disconnect();window.mvPlOn=false;if(!w.mvOk){w.mv0.forEach(([x,a])=>{if(a===undefined)delete x.mv;else x.mv=a});try{save();showOv(pos)}catch(_){}}}});mo.observe(document.body,{childList:true})}
  const T=mvL();if(w.cand&&!T.some(z=>z.id===w.cand))w.cand=null;
  const hd=w.querySelector('b');hd.textContent='ムーブ';hd.style.cssText='flex:1';
  const box=document.createElement('div');box.id='t_mvL';w.body.appendChild(box);
  const prev=()=>{mvSet(g,w.cand);const P=mvGet(w.cand);if(P&&P.ty==='zoom')mvFace(g);try{showOv(pos)}catch(_){}};
  const done=()=>{w.mvOk=true;mvSet(g,w.cand);save();w.remove();try{showOv(pos)}catch(_){}};
  const tapC=id=>{if((id||null)===(w.cand||null)){done();showFn(id?mvGet(id).n:'ムーブなし');return}w.cand=id||null;try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}prev();mvList(w,g)};
  box.appendChild(lsHint('1回タップ=画面に見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番を変える'));
  const nmS=(t,ty)=>{const s=document.createElement('span');s.textContent=t+(ty?'　（'+ty+'）':'');s.style.cssText='flex:1;padding:8px 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';return s};
  {const on=!w.cand,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.id='t_mvNone';r.style.cursor='pointer';r.appendChild(nmS('無し'));r.onclick=()=>tapC(null);box.appendChild(r)}
  T.forEach(p=>{const id=p.id,on=id===w.cand,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.dataset.lid=id;r.style.cursor='pointer';r.appendChild(nmS(p.n,(MVT.find(m=>m[0]===p.ty)||[])[1]));
    r._ed=()=>{w.cand=id;prev();mvEdit(w,g,id)};lpRow(r,box,()=>tapC(id),r._ed,tg=>{if(tg!=null){const Q=mvL().slice(),it=Q.find(z=>z.id===id),b=Q.filter(z=>z.id!==id);b.splice(tg,0,it);mvPut(b);showFn('順番を変えました')}mvList(w,g)});
    if(w.addOn){const x=stBtn('削除',()=>ask('「'+p.n+'」を削除しますか？','削除する',()=>{mvPut(mvL().filter(z=>z.id!==id));if(w.cand===id)w.cand=null;w.mv0.forEach(q=>{if(q[1]===id)q[1]=undefined});(cur&&cur.list||[]).forEach(x=>{if(x.mv===id)delete x.mv});save();showOv(pos);mvList(w,g)}),'font-size:13px;min-width:56px');r.appendChild(x)}
    box.appendChild(r)});
  if(!T.length)box.appendChild(stEmpty('まだありません。「ムーブの追加と削除」で追加してください'));
  if(w.addOn)MVT.forEach(([ty,nm])=>{const b2=stBtn('＋ '+nm+'を追加',()=>{const L=mvL().slice();let i=2;while(L.some(z=>z.n===nm+i))i++;const p=mvNew(ty,L.some(z=>z.n===nm)?nm+i:nm);L.push(p);mvPut(L);w.addOn=false;w.cand=p.id;prev();mvEdit(w,g,p.id);showFn('「'+p.n+'」を追加しました')},'width:100%;margin-top:6px');b2.id='t_mvR_'+ty;w.body.appendChild(b2)});
  const ab=stBtn(w.addOn?'閉じる':'ムーブの追加と削除',()=>{w.addOn=!w.addOn;mvList(w,g)},'');ab.id='t_mvA1';
  const ft=w.foot(ab);const sv=ft.querySelector('#t_seSv');if(sv){sv.onclick=()=>{stArOff();done()};if(w.addOn){sv.style.display='none';ab.style.gridColumn='1 / -1'}}
  setTimeout(()=>{try{const e=box.querySelector('.seGlow');e&&e.scrollIntoView({block:'center'})}catch(_){}},60)}
/* バー(刻み st)＋右の数字。数字を左右にスライドするとバーの4分の1の動き(ボタンの消え方と同じ) */
function mvRg(lb,id,mn,mx,st,get,set,fmt,fin){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:6px;margin:4px 0';const l=document.createElement('span');l.textContent=lb;l.style.cssText='min-width:92px;font-size:13px';
  const i=document.createElement('input');i.type='range';i.id=id;i.min=mn;i.max=mx;i.step=st;i.style.flex='1';i.style.minWidth='0';let val=get();i.value=val;
  const o=document.createElement('span');o.id=id+'N';o.setAttribute('role','slider');o.setAttribute('aria-label',lb+'（左右にスライドで微調整）');o.style.cssText='min-width:64px;text-align:center;font-size:15px;font-weight:700;padding:8px 6px;border-radius:8px;border:1px solid var(--btnl);background:var(--btn);touch-action:none;user-select:none;cursor:ew-resize';
  const q=v=>Math.max(mn,Math.min(mx,Math.round(v/st)*st)),sh=()=>{o.textContent=fmt(val)};sh();
  i.oninput=()=>{val=q(+i.value);sh();set(val)};i.onchange=()=>fin&&fin();
  let x0=0,v0=0,pw=200,on=false;o.addEventListener('pointerdown',e=>{on=true;x0=e.clientX;v0=val;pw=i.getBoundingClientRect().width||200;try{o.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
  o.addEventListener('pointermove',e=>{if(!on)return;val=q(v0+(e.clientX-x0)/pw*(mx-mn)/4);i.value=val;sh();set(val)});
  const up=()=>{if(on){on=false;fin&&fin()}};o.addEventListener('pointerup',up);o.addEventListener('pointercancel',up);r.append(l,i,o);return r}
/* 調整の窓: 名前・種類・種類ごとの項目。✕=保存しないで一覧へ・下に「保存して閉じる」 */
function mvEdit(w,g,id){const P=()=>mvL().find(z=>z.id===id);if(!P()){mvList(w,g);return}stArOff();stClr(w);w.dataset.ed=id;
  if(w.mvEnt==null||w.mvEntK!==id){w.mvEnt=JSON.stringify(mvL());w.mvEntK=id;w.mvEntG=rowsOf(g).map(x=>[x,x.mvc,x.mvd,x.mvF])}
  const sv=()=>mvPut(mvL()),live=()=>{try{showOv(pos)}catch(_){}},up=()=>{sv();live()};
  const hd=w.querySelector('b');hd.textContent='ムーブの調整';hd.style.cssText='flex:1';
  if(!w.querySelector('#t_mvX')){const hx=document.createElement('button');hx.type='button';hx.id='t_mvX';hx.textContent='✕';hx.setAttribute('aria-label','閉じる');hx.style.width='40px';
    hx.onclick=()=>{stArOff();window.mvPlOn=false;if(w.mvEnt){mvPut(JSON.parse(w.mvEnt));(w.mvEntG||[]).forEach(([x,c,d,f])=>{[['mvc',c],['mvd',d],['mvF',f]].forEach(([k,v])=>{if(v===undefined)delete x[k];else x[k]=v})});try{save()}catch(_){}}w.mvEnt=null;w.mvEntK=null;w.mvNm=null;mvList(w,g)};w.firstChild.appendChild(hx)}
  {const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:6px';const nmI=document.createElement('input');nmI.type='text';nmI.id='t_mvNmIn';nmI.maxLength=30;nmI.setAttribute('aria-label','名前');nmI.value=w.mvNm!=null&&w.mvNmK===id?w.mvNm:P().n;nmI.style.cssText='min-height:40px;font-size:15px;flex:1;min-width:0;box-sizing:border-box;padding:0 8px';nmI.oninput=()=>{w.mvNm=nmI.value;w.mvNmK=id};r.appendChild(nmI);w.body.appendChild(r)}
  const chips=(lb,id2,items,cur0,f,cols)=>{const g2=document.createElement('div');g2.id=id2;g2.style.cssText='display:grid;grid-template-columns:repeat('+(cols||items.length)+',1fr);gap:6px;flex:1';
    items.forEach(([v,t])=>{const on=v===cur0,b=stBtn(t,()=>f(v),'min-height:40px;font-size:13px;padding:2px 4px;border-radius:10px;'+(on?'border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 22%,var(--btn));font-weight:700':''));b.dataset.v=v;if(on)b.className='on';g2.appendChild(b)});const r=w.row(lb,g2);w.body.appendChild(r);return r};
  const note=(t,id2)=>{const p=document.createElement('p');if(id2)p.id=id2;p.style.cssText='font-size:12px;color:var(--muted);margin:2px 2px 6px';p.textContent=t;w.body.appendChild(p);return p};
  const sec=s=>s.toFixed(1)+'秒';
  chips('種類','t_mvTy',MVT,P().ty,v=>{if(v===P().ty)return;const q=P(),o=mvNew(v);const nmD=q.n===(MVT.find(m=>m[0]===q.ty)||[])[1];Object.keys(q).forEach(k=>{if(k!=='id'&&k!=='n')delete q[k]});Object.keys(o).forEach(k=>{if(k!=='id'&&k!=='n')q[k]=o[k]});if(nmD){q.n=o.n;if(w.mvNmK===id)w.mvNm=null}up();mvEdit(w,g,id)});
  if(P().ty==='pan'){
    w.body.appendChild(mvRg('動く速さ','t_mvSp',0.5,30,0.5,()=>+P().sp||5,v=>{P().sp=v;live()},v=>v.toFixed(1)+'%',sv));
    note('1秒間に画面の幅の何%動くか。字幕クリップの長さに関係なく同じ速さです。端まで来たら止まります');
    chips('向き（この字幕）','t_mvDr',[['l','左'],['u','上'],['d','下'],['r','右']],g.mvd||'r',v=>{rowsOf(g).forEach(x=>x.mvd=v);try{save()}catch(_){}live();mvEdit(w,g,id)},4);w.body.querySelectorAll('#t_mvDr button').forEach(b=>{b.setAttribute('aria-label',MVDN[b.dataset.v]);b.innerHTML=mvArSvg(b.dataset.v,'24');b.style.display='flex';b.style.alignItems='center';b.style.justifyContent='center'})}
  else if(P().ty==='out')mvOutEdit(w,g,id,P,live,sv,chips,note);
  else{
    w.body.appendChild(mvRg('拡大にかける時間','t_mvTi',0,5,0.1,()=>+P().ti||0,v=>{P().ti=v;live()},sec,sv));
    w.body.appendChild(mvRg('元に戻る時間','t_mvTo',0,5,0.1,()=>+P().to||0,v=>{P().to=v;live()},sec,sv));
    w.body.appendChild(mvRg('ズームの割合','t_mvZr',5,200,1,()=>+P().zr||30,v=>{P().zr=v;live()},v=>Math.round(v)+'%',sv));
    note('0秒=すぐ拡大・すぐ戻る。ズームの割合30%=1.3倍');
    chips('中心','t_mvCt',[['f','顔を自動で探す'],['c','画面の真ん中']],P().ct||'f',v=>{P().ct=v;up();if(v==='f')mvFace(g,false,()=>mvEdit(w,g,id));mvEdit(w,g,id)});
    if((P().ct||'f')==='f'){const b=stBtn('👤 顔を探し直す',()=>mvFace(g,true,()=>{if(w.isConnected&&w.dataset.ed===id)mvEdit(w,g,id)}),'width:100%;min-height:40px;margin-top:4px');b.id='t_mvFc';w.body.appendChild(b);
      const F=rowsOf(g)[0].mvF;note(!F?'まだ顔を探していません':F.no?'この字幕の所では顔が見つかりませんでした（真ん中）':'この字幕の所で見つけた顔の位置を使っています','t_mvFcN')}
    {const b=stBtn('🔲 枠を指で決める（この字幕だけ）',()=>mvFrame(w,g,id),'width:100%;min-height:40px;margin-top:6px');b.id='t_mvFr';w.body.appendChild(b)}
    if(rowsOf(g)[0].mvc){note('この字幕は、指で決めた枠を使っています（中心と割合）','t_mvFrN');const b=stBtn('指で決めた枠をやめる',()=>{rowsOf(g).forEach(x=>delete x.mvc);try{save()}catch(_){}live();mvEdit(w,g,id)},'width:100%;min-height:40px');b.id='t_mvFrX';w.body.appendChild(b)}}
  {const b=stBtn('▶ この字幕で動きを見る',()=>{mvSet(g,id);mvPlay(g)},'width:100%;min-height:40px;margin-top:6px');b.id='t_mvPl';w.body.appendChild(b)}
  const sv2=stBtn('保存して閉じる',()=>{stArOff();window.mvPlOn=false;const n=(w.mvNm!=null&&w.mvNmK===id?w.mvNm:P().n).trim().slice(0,30);if(n)P().n=n;w.mvNm=null;sv();try{save()}catch(_){}w.mvEnt=null;w.mvEntK=null;mvList(w,g);showFn('保存しました')},'width:100%;min-height:48px;margin-top:8px');sv2.id='t_mvSv';sv2.className='tbig';w.appendChild(sv2)}
/* 枠を指で決める: 窓を隠し、字幕を暗くして触れなくする。動画の上に「いちばん拡大した時の枠」。1本指=動かす・2本指=大きさ。決定=この字幕に保存 */
function mvFrame(w,g,id){const pl=$('pl');if(!pl)return;const P=mvGet(id);if(!P)return;window.mvPlOn=false;window.mvFrOn=true;mvApply(null);try{mvOutApply(null)}catch(_){}w.style.visibility='hidden';document.documentElement.classList.add('mvFrOn');
  const h=rowsOf(g)[0],c0=h.mvc||(P.ct==='f'&&h.mvF?h.mvF:{x:.5,y:.5});let S=h.mvc&&+h.mvc.s>1?+h.mvc.s:1+(+P.zr||30)/100,cx=c0.x,cy=c0.y;
  const R=pl.getBoundingClientRect(),L=document.createElement('div');L.id='t_mvFrL';L.style.cssText='position:fixed;inset:0;z-index:9000;touch-action:none';
  const stg=document.createElement('div');stg.id='t_mvStg';stg.style.cssText='position:absolute;left:'+R.left+'px;top:'+R.top+'px;width:'+R.width+'px;height:'+R.height+'px;overflow:hidden;touch-action:none;box-shadow:0 0 0 4000px rgba(0,0,0,.65)';
  const bx=document.createElement('div');bx.id='t_mvBox';bx.style.cssText='position:absolute;box-sizing:border-box;border:3px solid #fff;box-shadow:0 0 0 2000px rgba(0,0,0,.5);border-radius:4px;pointer-events:none';stg.appendChild(bx);
  const paint=()=>{S=mvCl(S,1.05,3);const iw=1/S;cx=mvCl(cx,iw/2,1-iw/2);cy=mvCl(cy,iw/2,1-iw/2);bx.style.left=((cx-iw/2)*100)+'%';bx.style.top=((cy-iw/2)*100)+'%';bx.style.width=(iw*100)+'%';bx.style.height=(iw*100)+'%';lab.textContent='枠を指で動かす・2本指で大きさ（'+Math.round((S-1)*100)+'%）'};
  const bar=document.createElement('div');bar.style.cssText='position:absolute;left:'+Math.max(8,R.left)+'px;width:'+Math.min(innerWidth-16,R.width)+'px;top:'+Math.min(innerHeight-110,R.bottom+8)+'px;display:flex;flex-direction:column;gap:6px';
  const lab=document.createElement('div');lab.style.cssText='color:#fff;font-size:13px;text-align:center;text-shadow:0 1px 3px #000';
  const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
  const fin=ok=>{L.remove();document.documentElement.classList.remove('mvFrOn');window.mvFrOn=false;w.style.visibility='';if(ok){rowsOf(g).forEach(x=>x.mvc={x:+cx.toFixed(4),y:+cy.toFixed(4),s:+S.toFixed(3)});try{save()}catch(_){}showFn('この字幕の枠を決めました')}try{showOv(pos)}catch(_){}if(w.isConnected)mvEdit(w,g,id)};
  const no=stBtn('やめる',()=>fin(false),'min-height:48px');no.id='t_mvFrNo';no.className='no';const okB=stBtn('決定',()=>fin(true),'min-height:48px');okB.id='t_mvFrOk';okB.className='tbig';row.append(no,okB);bar.append(lab,row);
  const pts=new Map();let st=null;
  const begin=()=>{const a=[...pts.values()];st={cx,cy,S,a:a.map(p=>({...p})),d:a.length>1?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0}};
  stg.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{stg.setPointerCapture(e.pointerId)}catch(_){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});begin()});
  stg.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId)||!st)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const a=[...pts.values()];
    if(a.length>1&&st.a.length>1){const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(st.d>4&&d>4)S=st.S*st.d/d;const m0={x:(st.a[0].x+st.a[1].x)/2,y:(st.a[0].y+st.a[1].y)/2},m1={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2};cx=st.cx+(m1.x-m0.x)/R.width;cy=st.cy+(m1.y-m0.y)/R.height}
    else{cx=st.cx+(a[0].x-st.a[0].x)/R.width;cy=st.cy+(a[0].y-st.a[0].y)/R.height}paint()});
  const end=e=>{pts.delete(e.pointerId);begin()};stg.addEventListener('pointerup',end);stg.addEventListener('pointercancel',end);
  L.addEventListener('pointerdown',e=>{if(e.target===L)e.preventDefault()});
  L.append(stg,bar);document.body.appendChild(L);paint()}
window.mvFrame=mvFrame;window.tapMv=g=>tapMv(g);
/* v987: ムーブ「ズームアウト」。画面ごと(元の動画＋この字幕)を小さくする。始まりの大きさ(拡大率 st%)から決まった速さ(sp%/秒)で小さくなる(0=止まったまま)。
   枠(遺影・木枠・木枠白・鉄フレーム)・エフェクト(モノクロ・セピア=フィルターと同じ式、フィルムノイズ・ノイズ=動く)・SEを1つ(字幕にSEがある時は字幕のSE)。
   この字幕の間は、見出し・CHロゴ・タイムラインのエフェクトなどは出さない。画面(#t_mvW)と書き出し(drawFrame)で同じ式 */
const MVFR=[['','なし'],['iei','遺影'],['wood','木枠'],['woodw','木枠白'],['iron','鉄フレーム']];
const MVOX=[['mono','モノクロ'],['sep','セピア'],['film','フィルムノイズ'],['nz','ノイズ']];
function mvOutAt(L,t){if(!L||t==null)return null;const r=L.find(x=>x.mv&&!x.se&&!x.gap&&t>=x.a&&t<x.b);if(!r)return null;const P=mvGet(r.mv);if(!P||P.ty!=='out')return null;
  let a=r.a;if(r.grp){const M=L.filter(x=>x.grp===r.grp&&x.mv===r.mv);a=Math.min(...M.map(x=>x.a))}const u=Math.max(0,t-a),q=k=>mvCl(+P[k]||0,0,100)/100;
  return{s:mvCl((+P.st||90)/100-mvCl(+P.sp||0,0,50)/100*u,.15,1.5),fr:P.fr||'',mono:q('mono'),sep:q('sep'),film:q('film'),nz:q('nz')}}
function mvOutFl(o){return[o.mono>0?efMix(efCss('mono'),o.mono):'',o.sep>0?efMix(efCss('sep'),o.sep):''].filter(Boolean).join(' ')}
/* ノイズ: 0.04秒ごとに模様が変わる(同じ時刻なら同じ模様=書き出しと同じ)。H=画面の高さ(粒の大きさの基準) */
const MVNT=[];function mvNzTile(i){if(MVNT[i])return MVNT[i];const N=128,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),R=mvRnd(i*7919+11);for(let p=0;p<N*N;p++){const v=R()*255|0;im.data[p*4]=im.data[p*4+1]=im.data[p*4+2]=v;im.data[p*4+3]=255}x.putImageData(im,0,0);return MVNT[i]=c}
function mvRnd(s){s=(s|0)%233280;if(s<0)s+=233280;return()=>(s=(s*9301+49297)%233280)/233280}
function mvNoise(c,x,y,w,h,o,t,H){H=H||h;const fi=Math.floor(Math.max(0,t||0)/0.04),R=mvRnd(fi*131+7),k=Math.max(1,H/540);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  const grain=(al,op)=>{const tl=mvNzTile(fi%6),pt=c.createPattern(tl,'repeat');try{pt.setTransform(new DOMMatrix().translate(x+R()*128*k,y+R()*128*k).scale(k,k))}catch(_){}c.globalCompositeOperation=op;c.globalAlpha=al;c.fillStyle=pt;c.fillRect(x,y,w,h)};
  if(o.nz>0){grain(o.nz*.55,'overlay');grain(o.nz*.22,'source-over')}
  if(o.film>0){const f=o.film;grain(f*.35,'overlay');c.globalCompositeOperation='source-over';
    /* ちらつき */c.globalAlpha=f*.07*R();c.fillStyle=R()<.5?'#000':'#fff';c.fillRect(x,y,w,h);
    /* 縦の傷 */const n=R()<.6?1+(R()*2|0):0;for(let i=0;i<n;i++){const sx=x+R()*w,lw=Math.max(1,k*(.6+R()*1.4));c.globalAlpha=f*(.35+R()*.4);c.strokeStyle=R()<.5?'#fff':'#111';c.lineWidth=lw;c.beginPath();c.moveTo(sx,y);c.lineTo(sx+(R()-.5)*k*6,y+h);c.stroke()}
    /* ほこり */const d=R()*6|0;for(let i=0;i<d;i++){c.globalAlpha=f*(.4+R()*.5);c.fillStyle=R()<.7?'#111':'#eee';c.beginPath();c.ellipse(x+R()*w,y+R()*h,k*(1+R()*3),k*(.6+R()*2),R()*3,0,7);c.fill()}
    /* 四隅を暗く */const gr=c.createRadialGradient(x+w/2,y+h/2,Math.min(w,h)*.35,x+w/2,y+h/2,Math.hypot(w,h)*.6);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,'+(f*.6).toFixed(3)+')');c.globalAlpha=1;c.fillStyle=gr;c.fillRect(x,y,w,h)}
  c.restore()}
/* 枠: 写真(x,y,w,h)の外側に描く。4辺は斜めに合わせる(額縁と同じ) */
function mvFrameDraw(c,x,y,w,h,k){if(!k)return;const T=Math.max(3,h*(k==='iron'?.06:k==='iei'?.07:.08)),R=mvRnd(Math.round(w*7+h*13));c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';
  const S=[{p:[[x-T,y-T],[x+w+T,y-T],[x+w,y],[x,y]],a:[0,y-T,0,y],hz:1},{p:[[x-T,y+h+T],[x,y+h],[x+w,y+h],[x+w+T,y+h+T]],a:[0,y+h+T,0,y+h],hz:1},
    {p:[[x-T,y-T],[x,y],[x,y+h],[x-T,y+h+T]],a:[x-T,0,x,0],hz:0},{p:[[x+w+T,y-T],[x+w+T,y+h+T],[x+w,y+h],[x+w,y]],a:[x+w+T,0,x+w,0],hz:0}];
  const C={wood:['#3d2210','#7c4a22','#9a6232','#5e3518','#2a160a'],woodw:['#bdb5a6','#e9e4da','#f7f4ee','#ded7ca','#a8a091'],iron:['#1d2024','#6c727b','#c9ced5','#59606a','#2a2e33'],iei:['#000','#1c1c1c','#3a3a3a','#0a0a0a','#000']}[k]||['#000','#333','#555','#222','#000'];
  S.forEach((s,i)=>{c.save();c.beginPath();s.p.forEach((q,j)=>j?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.clip();
    const g=c.createLinearGradient(...s.a);[0,.25,.55,.85,1].forEach((o,j)=>g.addColorStop(o,C[j]));c.fillStyle=g;c.fillRect(x-T,y-T,w+T*2,h+T*2);
    /* 木目・金属の筋(辺の長さの向き) */if(k!=='iei'){const n=k==='iron'?40:26,L0=s.hz?x-T:y-T,L1=s.hz?x+w+T:y+h+T,P0=s.hz?(i?y+h:y-T):(i===2?x-T:x+w);for(let m=0;m<n;m++){const off=P0+R()*T,amp=k==='iron'?0:T*.08*R(),ph=R()*6,fr=.004+R()*.01;
      c.globalAlpha=k==='iron'?.10+R()*.12:k==='woodw'?.10+R()*.15:.18+R()*.25;c.strokeStyle=k==='iron'?(R()<.5?'#fff':'#000'):k==='woodw'?'#9d927f':'#2a1406';c.lineWidth=Math.max(.5,T*(k==='iron'?.01:.02+R()*.03));c.beginPath();
      for(let L=L0;L<=L1;L+=Math.max(4,T*.4)){const v=off+Math.sin(L*fr+ph)*amp;if(L===L0){if(s.hz)c.moveTo(L,v);else c.moveTo(v,L)}else{if(s.hz)c.lineTo(L,v);else c.lineTo(v,L)}}c.stroke()}}
    else{/* 遺影: 黒の艶 */const g2=c.createLinearGradient(...s.a);g2.addColorStop(0,'rgba(255,255,255,0)');g2.addColorStop(.45,'rgba(255,255,255,.16)');g2.addColorStop(.6,'rgba(255,255,255,0)');c.globalAlpha=1;c.fillStyle=g2;c.fillRect(x-T,y-T,w+T*2,h+T*2)}
    /* 明るい辺・暗い辺(上と左は明るく) */c.globalAlpha=i===0||i===2?.18:.28;c.fillStyle=i===0||i===2?'#fff':'#000';c.fillRect(x-T,y-T,w+T*2,h+T*2);c.restore()});
  /* 外と内の線 */c.globalAlpha=.9;c.strokeStyle='rgba(0,0,0,.85)';c.lineWidth=Math.max(1,T*.05);c.strokeRect(x-T,y-T,w+T*2,h+T*2);c.strokeRect(x,y,w,h);
  if(k==='iei'){c.strokeStyle='rgba(205,205,205,.9)';c.lineWidth=Math.max(1,T*.06);c.strokeRect(x-T*.12,y-T*.12,w+T*.24,h+T*.24)}
  /* 写真の内側の影 */[[x,y,w,T*.3,0,1],[x,y,T*.3,h,1,0]].forEach(([a,b,cw,ch,dx,dy])=>{const g=c.createLinearGradient(a,b,a+dx*cw,b+dy*ch);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');c.globalAlpha=1;c.fillStyle=g;c.fillRect(a,b,cw,ch)});
  if(k==='iron'){/* 鋲 */const rr=T*.13,pts=[[x-T/2,y-T/2],[x+w+T/2,y-T/2],[x-T/2,y+h+T/2],[x+w+T/2,y+h+T/2],[x+w/2,y-T/2],[x+w/2,y+h+T/2],[x-T/2,y+h/2],[x+w+T/2,y+h/2]];
    pts.forEach(([px,py])=>{const g=c.createRadialGradient(px-rr*.35,py-rr*.35,rr*.1,px,py,rr);g.addColorStop(0,'#f2f4f7');g.addColorStop(.5,'#8b9199');g.addColorStop(1,'#2b2f35');c.globalAlpha=1;c.fillStyle=g;c.beginPath();c.arc(px,py,rr,0,7);c.fill()})}
  if(k==='iei'){/* 黒いリボン(上の2つの角を斜めに) */const bw=T*1.25,d=T*1.75+bw/2,len=d*2+bw;[[x-T,y-T,1],[x+w+T,y-T,-1]].forEach(([cx,cy,sx])=>{c.save();c.beginPath();c.rect(x-T,y-T,w+T*2,h+T*2);c.clip();c.translate(cx,cy);c.rotate(-sx*Math.PI/4);
      c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=T*.4;const g=c.createLinearGradient(0,d-bw/2,0,d+bw/2);g.addColorStop(0,'#050505');g.addColorStop(.4,'#383838');g.addColorStop(.6,'#262626');g.addColorStop(1,'#000');c.fillStyle=g;c.globalAlpha=1;c.fillRect(-len,d-bw/2,len*2,bw);c.restore()})}
  c.restore()}
/* 書き出し: 中身(動画＋字幕)を描いたキャンバス C を小さくして、エフェクト・ノイズ・枠を付ける */
function mvOutPaint(g,C,W,H,o,t){const w=W*o.s,h=H*o.s,x=(W-w)/2,y=(H-h)/2;g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none';g.fillStyle='#000';g.fillRect(0,0,W,H);
  const f=mvOutFl(o);if(f)g.filter=f;g.drawImage(C,0,0,W,H,x,y,w,h);g.filter='none';if(o.film>0||o.nz>0)mvNoise(g,x,y,w,h,o,t,H);mvFrameDraw(g,x,y,w,h,o.fr);g.restore()}
window.subMvOut=t=>{try{return mvOutAt(TL.list,t)}catch(_){return null}};window.seClipsT=L=>seClips(L);window.mvOutPaint=mvOutPaint;window.mvOutAt=mvOutAt;/* v1021: タイムラインのFXでも使う */window.mvNoise=mvNoise;window.efCine=k=>efMix(efCss('cine'),k);
/* 画面: #t_mvW(動画と字幕の入れ物)を小さくする。ノイズは入れ物の中、枠は外のキャンバス */
function mvOutApply(o,t){const W0=document.getElementById('t_mvW'),pl=$('pl');if(!W0||!pl)return;const on=!!o;pl.classList.toggle('mvOut',on);
  const tf=on?'scale('+o.s.toFixed(4)+')':'';if(W0.style.transform!==tf)W0.style.transform=tf;const f=on?mvOutFl(o):'';if(W0.style.filter!==f)W0.style.filter=f;
  const dp=Math.min(2,devicePixelRatio||1),W=pl.clientWidth,H=pl.clientHeight,cw=Math.max(1,Math.round(W*dp)),ch=Math.max(1,Math.round(H*dp));
  let nz=document.getElementById('t_mvNz');if(on&&(o.film>0||o.nz>0)){if(!nz){nz=document.createElement('canvas');nz.id='t_mvNz';nz.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5';W0.appendChild(nz)}
    if(nz.width!==cw||nz.height!==ch){nz.width=cw;nz.height=ch}const c=nz.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);mvNoise(c,0,0,cw,ch,o,t,ch);nz.hidden=false}else if(nz)nz.hidden=true;
  let fr=document.getElementById('t_mvFrm');if(on&&o.fr){if(!fr){fr=document.createElement('canvas');fr.id='t_mvFrm';fr.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';pl.insertBefore(fr,W0.nextSibling)}
    const key=[cw,ch,o.s.toFixed(4),o.fr].join();if(fr._k!==key){fr._k=key;if(fr.width!==cw||fr.height!==ch){fr.width=cw;fr.height=ch}const c=fr.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);const w=cw*o.s,h=ch*o.s;mvFrameDraw(c,(cw-w)/2,(ch-h)/2,w,h,o.fr)}fr.hidden=false}else if(fr){fr.hidden=true;fr._k=''}}
/* 調整窓のズームアウトの欄 */
function mvOutEdit(w,g,id,P,live,sv,chips,note){
  w.body.appendChild(mvRg('ズームアウト速度','t_mvOsp',0,20,0.5,()=>+P().sp||0,v=>{P().sp=v;live()},v=>v.toFixed(1)+'%',sv));
  w.body.appendChild(mvRg('拡大率','t_mvOst',20,150,1,()=>+P().st||90,v=>{P().st=v;live()},v=>Math.round(v)+'%',sv));
  note('拡大率=ズームアウトし始める時の大きさ。速度=1秒間に小さくなる量（0=止まったまま）。字幕クリップの長さに関係なく同じ速さです');
  chips('枠','t_mvOfr',MVFR,P().fr||'',v=>{P().fr=v;sv();live();mvEdit(w,g,id)},3);
  {const h=document.createElement('b');h.textContent='エフェクト';h.style.cssText='display:block;font-size:14px;margin:8px 2px 2px';w.body.appendChild(h)}
  MVOX.forEach(([k,n])=>w.body.appendChild(mvRg(n,'t_mvO_'+k,0,100,1,()=>+P()[k]||0,v=>{P()[k]=v;live()},v=>v?Math.round(v)+'%':'なし',sv)));
  {const h=document.createElement('b');h.textContent='SE（1つ）';h.style.cssText='display:block;font-size:14px;margin:8px 2px 2px';w.body.appendChild(h)}
  note('字幕クリップの頭で鳴ります。その字幕にSEが付いている時は、字幕のSEを鳴らします。1回タップ=選んで試しに鳴らす');
  const box=document.createElement('div');box.id='t_mvOse';box.style.cssText='max-height:180px;overflow-y:auto;border:1px solid var(--btnl);border-radius:10px;padding:4px';
  const row=(sid,nm)=>{const on=(P().se||'')===sid,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.dataset.se=sid;r.style.cursor='pointer';const s=document.createElement('span');s.textContent=nm;s.style.cssText='flex:1;padding:8px 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';r.appendChild(s);
    r.onclick=()=>{P().se=sid;sv();if(sid)try{sePlay(sid)}catch(_){}box.querySelectorAll('.seRow').forEach(z=>{const o2=z.dataset.se===sid;z.classList.toggle('seGlow',o2)})};box.appendChild(r)};
  row('','なし');(SE||[]).forEach(x=>row(x.id,x.n||'SE'));if(!(SE||[]).length)box.appendChild(stEmpty('SEが登録されていません（SEのボタンの長押しで追加）'));w.body.appendChild(box)}
/* v565: ④字幕。真ん中の長タップ=「名前✏️」「編集」「削除」の行 ＋「字幕テンプレートを追加」「❌」。行を押すとこの字幕に使う */
function popSub(g){const w=stPop(g,'字幕');w.dataset.kind='sub';STTAB='n';subList(w,g)}
/* v747: 一番上に [字幕][グループ][空白文字] の切替(STTAB=n|g|k)。違う種類は見る・編集だけ(今の字幕には使わない) */
let STTAB=null,STFA='';
function subList(w,g){delete w.edK;stArOff();stClr(w);const hd=w.querySelector('b');hd.textContent='字幕テンプレート';hd.style.cssText='flex:1';
  const box=document.createElement('div');box.id='t_sbL';w.body.appendChild(box);const o=stAll(),cur=STK(g),KK='n',G=false,own=true;/* v875: タブ(字幕・グループ・空白文字)は無し */
  /* v739: 2段目=フォルダ(o.fdr[n|g|k]=名前の並び・テンプレートの fd=入っているフォルダ)。「使う」ボタンは無し(名前・行のタップ=使う) */
  const FL=(o.fdr&&Array.isArray(o.fdr[KK])?o.fdr[KK]:[]),KS=stOrd(G);
  const delK=(q,k)=>{q.ord=q.ord.filter(z=>z!==k);delete q[k];if(q.dsp===k)delete q.dsp;if(q.dgp===k)delete q.dgp;if(q.dbk===k)delete q.dbk};
  const mkRow=k=>{const r=stRow(own&&k===cur);r.dataset.k=k;
    const useK=()=>{if(!own){showFn('この字幕には使えません（見る・編集だけ）');return}rowsOf(g).forEach(x=>{x.sp=k;x.spm=true;delete x.fr});dtRows(rowsOf(g));save();showOv(pos);showFn(stJ(k));subList(w,g)};stTapRow(r,useK);
    /* v875: デフォルトは無し(グループ・空白文字は上から順に回す。自動生成は選んだテンプレート) */
    const nm=stName(o[k].n,n=>{const q=stAll();if(q[k]){q[k].n=n;stSave(q);showOv(pos)}},useK);nm.style.flex='1';
    const e=stBtn('編集',()=>{if(own){rowsOf(g).forEach(x=>{x.sp=k;x.spm=true});save();showOv(pos)}subEdit(w,g,k)},'font-size:13px;min-width:52px');
    const mv=stBtn('📁',()=>stFdMove(KK,k,()=>subList(w,g)),'font-size:15px;min-width:44px');mv.setAttribute('aria-label','フォルダへ移動');
    const x=stBtn('削除',()=>{if(stOrd(G).length<2){showFn('最後の1つは削除できません');return}
      ask('「'+o[k].n+'」を削除しますか？（使っている字幕は一覧の最初の字幕になります）','削除する',()=>{const q=stAll();delK(q,k);stSave(q);save();showOv(pos);subList(w,g)})},'font-size:13px;min-width:52px');
    r.append(nm,e,x);stRowDrag(r,k,KK,()=>subList(w,g));return r};/* v872: 編集の横の📁は無し(長押しで動かして入れる) */
  KS.filter(k=>!FL.includes(o[k].fd)).forEach(k=>box.appendChild(mkRow(k)));
  const ren=f=>stAskName(f,n=>{const q=stAll(),L=q.fdr[KK];if(L.includes(n)&&n!==f){showFn('同じ名前のフォルダがあります');return}L[L.indexOf(f)]=n;q.ord.forEach(z=>{if(q[z].fd===f&&stKd(q[z])===KK)q[z].fd=n});if(STFA===KK+'|'+f)STFA=KK+'|'+n;stSave(q);subList(w,g)});
  if(STFOP===undefined)STFOP=KK+'|'+((o[cur]&&o[cur].fd)||'');FL.forEach(f=>{const ks=KS.filter(k=>o[k].fd===f),id=KK+'|'+f,cl=STFOP!==id,act=STFA===id,h=document.createElement('div');h.className='stFd'+(act?' on':'');h.dataset.f=f;
    h.style.cssText='display:flex;align-items:center;gap:6px;margin:6px 0 2px;padding:4px 6px;border-radius:10px;touch-action:pan-y;background:color-mix(in srgb,var(--fg) 6%,transparent);border:2px solid '+(act?'var(--accent)':'transparent');
    /* v747: ▶▼=開く/閉じる。名前のタップ: 1回目=選ぶ(開く)・選んだ状態でもう1回=名前の変更。長押しして動かす=並び替え */
    const ar=document.createElement('span');ar.className='stFdA';ar.setAttribute('role','button');ar.setAttribute('aria-label',cl?'開く':'閉じる');ar.textContent=cl?'▶':'▼';ar.style.cssText='flex:none;padding:8px 4px;cursor:pointer;font-weight:700';
    ar.onclick=e=>{e.stopPropagation();if(h._drag)return;STFOP=STFOP===id?null:id;subList(w,g)};
    const t=document.createElement('span');t.className='stFdN';t.setAttribute('role','button');t.style.cssText='flex:1;min-width:0;font-weight:700;padding:8px 2px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';t.textContent='📁 '+f+'（'+ks.length+'） ✏️';
    t.onclick=e=>{e.stopPropagation();if(h._drag)return;if(STFA===id){ren(f);return}STFA=id;STFOP=id;subList(w,g)};
    const ad=stBtn('＋',()=>stAddTpl(G,f,()=>subList(w,g)),'font-size:16px;min-width:44px');ad.setAttribute('aria-label','このフォルダにテンプレートを追加');
    const dx=stBtn('削除',()=>{if(KS.length-ks.length<1){showFn('最後の1つは削除できません（ほかのテンプレートを残してください）');return}
      ask('フォルダ「'+f+'」と中のテンプレート'+ks.length+'個を削除しますか？（動画に入っている字幕は消えません）','削除する',()=>{const q=stAll();ks.forEach(k=>delK(q,k));q.fdr[KK]=q.fdr[KK].filter(z=>z!==f);stSave(q);save();showOv(pos);subList(w,g)})},'font-size:13px;min-width:52px');
    h.append(ar,t,ad,dx);box.appendChild(h);stFdDrag(h,KK,()=>subList(w,g));if(!cl)ks.forEach(k=>{const r=mkRow(k);r.style.marginLeft='22px';box.appendChild(r)})});
  const NMK='字幕';
  const add=stBtn(NMK+'テンプレートを追加',()=>stAddTpl(G,'',()=>subList(w,g)),'');add.id='t_sbA';add.className='tbig';
  const af=stBtn('📁＋',()=>stAskName('フォルダ'+(FL.length+1),n=>{const q=stAll();if(!q.fdr||typeof q.fdr!=='object')q.fdr={};const L=q.fdr[KK]=Array.isArray(q.fdr[KK])?q.fdr[KK]:[];if(L.includes(n)){showFn('同じ名前のフォルダがあります');return}L.push(n);stSave(q);showFn('フォルダ「'+n+'」を作りました');subList(w,g)}),'font-size:15px');af.id='t_sbAF';af.setAttribute('aria-label','フォルダを追加');
  /* v867: 追加・📁＋・↺・❌を1行に並べる(↺が入る時は4列) */const ff=w.foot(add,af);ff.style.gridTemplateColumns=ff.children.length>=4?'1fr 56px 60px 44px':'1fr 64px 52px'}
/* v952: 画面のフォルダボタン(基本字幕・テロップ・特殊字幕)の長押し=そのボタンの字幕テンプレートだけの一覧。SE一覧と同じ操作と見た目。
   ボタン=フォルダ(一覧の中にフォルダは出さない)。1回タップ=再生画面に見本・もう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番(iPhone風)。一番下「テンプレートの追加と削除」 */
function popSubF(g,i){const f=tzFd('n',i);if(f==null){popSub(g);return}stAll();
  const w=stPop(g,f);w.dataset.kind='sf';w.dataset.fd=f;w.fi=i;sfGlCss();w.redo=()=>sfList(w,g);
  /* v959: 左上はボタン(フォルダ)の名前の入力欄(SEと同じ)。決定(離れる・改行)で名前を変える */w.fdRen=n=>{const q=stAll(),of=w.dataset.fd,L=q.fdr&&q.fdr.n;n=String(n||'').trim().slice(0,12);if(!L||!n||n===of)return false;if(L.includes(n)){showFn('同じ名前のボタンがあります');return false}const j=L.indexOf(of);if(j<0)return false;L[j]=n;q.ord.forEach(z=>{if(q[z]&&q[z].fd===of)q[z].fd=n});stSave(q);w.dataset.fd=n;try{tzDraw()}catch(_){}try{window.subScDraw()}catch(_){}showFn('名前を変えました');return true};
  const k0=STK(g);w.cand=stAll()[k0]&&stAll()[k0].fd===f?k0:null;w.addOn=false;sfList(w,g)}
function sfGlCss(){if(document.getElementById('t_glowCss'))return;const st=document.createElement('style');st.id='t_glowCss';st.textContent='@keyframes seGl{0%,100%{box-shadow:0 0 6px 1px var(--accent)}50%{box-shadow:0 0 18px 5px var(--accent)}}.stRow.seGlow{animation:seGl 1.2s ease-in-out infinite}.stRow.seRow{min-height:50px;margin:7px 0!important;padding:4px 12px!important;border:1px solid var(--btnl)!important;border-radius:10px!important;background:var(--btn)!important;color:var(--fg)}.stRow.seRow.on{border:2px solid var(--accent)!important;background:color-mix(in srgb,var(--accent) 16%,var(--btn))!important;color:var(--accent)}';document.head.appendChild(st)}
function sfList(w,g){const f=w.dataset.fd;delete w.dataset.ed;w.redo=()=>sfList(w,g);stArOff();stClr(w);{const hx=w.querySelector('#t_sfX');if(hx)hx.remove()}
  const hd=w.querySelector('b');hd.id='t_sfNm';hd.textContent='';hd.style.cssText='flex:1';{const ti=document.createElement('input');ti.type='text';ti.id='t_sfFdIn';ti.maxLength=12;ti.value=f;ti.setAttribute('aria-label','ボタンの名前');ti.style.cssText='font:inherit;font-weight:700;color:var(--fg);background:var(--btn);border:1px solid var(--btnl);border-radius:8px;padding:4px 8px;width:min(100%,260px);box-sizing:border-box';
    const go=()=>{if(!w.isConnected||ti._done)return;ti._done=1;if(w.fdRen&&w.fdRen(ti.value))sfList(w,g);else ti.value=w.dataset.fd,ti._done=0};ti.addEventListener('change',go);ti.addEventListener('keydown',e=>{if(e.key==='Enter')ti.blur()});hd.appendChild(ti)}
  w.edK=w.cand||undefined;window.__gsm=null;window.__gpo=null;try{showOv(pos)}catch(_){}
  const box=document.createElement('div');box.id='t_sfL';w.body.appendChild(box);
  const ids=()=>{const o=stAll();return stOrd().filter(k=>o[k].fd===f)};
  const apply=()=>{const k=w.cand;if(!k||!stAll()[k])return;rowsOf(g).forEach(x=>{x.sp=k;x.spm=true;delete x.fr});dtRows(rowsOf(g));save();showOv(pos)};
  const close=()=>{delete w.edK;w.remove();try{showOv(pos)}catch(_){}};
  const tapC=k=>{if(k===w.cand){apply();close();showFn(stJ(k));return}w.cand=k;try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}sfList(w,g)};
  box.appendChild(lsHint('1回タップ=画面に見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番を変える'));
  const L=ids();
  L.forEach(k=>{const on=k===w.cand,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.dataset.lid=k;r.dataset.k=k;
    const nm=document.createElement('span');nm.textContent=stAll()[k].n;nm.style.cssText='flex:1;padding:8px 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';r.appendChild(nm);r.style.cursor='pointer';
    let tm=0,x0=0,y0=0,lp=false,mv=false,pid=null,RS=[],di=0,tg=0,stp=0;const cl=()=>{clearTimeout(tm);tm=0};
    const shift=dy=>{const c=RS[di].r.top+RS[di].r.height/2+dy;let t=0;RS.forEach((q,j)=>{if(j!==di&&q.r.top+q.r.height/2<c)t++});tg=t;
      RS.forEach((q,j)=>{if(j===di)return;let m=0;if(di<tg&&j>di&&j<=tg)m=-stp;else if(di>tg&&j<di&&j>=tg)m=stp;q.e.style.transform=m?'translateY('+m+'px)':''})};
    r.addEventListener('pointerdown',e=>{r._lp=0;lp=false;mv=false;if(e.target.closest('button'))return;x0=e.clientX;y0=e.clientY;pid=e.pointerId;cl();
      tm=setTimeout(()=>{tm=0;lp=true;r._lp=1;try{navigator.vibrate&&navigator.vibrate(25)}catch(_){}try{r.setPointerCapture(pid)}catch(_){}
        RS=[...box.querySelectorAll('[data-lid]')].map(x=>({e:x,r:x.getBoundingClientRect()}));di=RS.findIndex(q=>q.e===r);tg=di;stp=RS.length>1?(RS[1].r.top-RS[0].r.top)||(r.offsetHeight+4):r.offsetHeight+4;
        RS.forEach(q=>{if(q.e!==r)q.e.style.transition='transform .15s'});r.style.position='relative';r.style.zIndex='5';r.style.boxShadow='0 4px 14px rgba(0,0,0,.45)';r.style.opacity='.92'},450)});
    r.addEventListener('touchmove',e=>{if(lp&&e.cancelable)e.preventDefault()},{passive:false});
    r.addEventListener('pointermove',e=>{if(tm&&(Math.abs(e.clientX-x0)>10||Math.abs(e.clientY-y0)>10))cl();if(!lp)return;e.preventDefault();const dy=e.clientY-y0;if(Math.abs(dy)>8)mv=true;if(mv){r.style.transform='translateY('+dy+'px)';shift(dy)}});
    r.addEventListener('pointerup',()=>{cl();if(!lp)return;lp=false;
      if(!mv){r.style.boxShadow='';r.style.opacity='';r.style.zIndex='';r.style.position='';lpEat();sfEdit(w,g,k);return}
      const q=stAll(),vis=q.ord.filter(z=>q[z]&&q[z].fd===f),b=vis.filter(z=>z!==k);b.splice(tg,0,k);let n=0;q.ord=q.ord.map(z=>q[z]&&q[z].fd===f?b[n++]:z);stSave(q);showFn('順番を変えました');sfList(w,g)});
    r.addEventListener('pointercancel',()=>{cl();if(lp){lp=false;sfList(w,g)}});
    r.addEventListener('click',e=>{if(r._lp){r._lp=0;return}if(e.target.closest('button'))return;tapC(k)});
    if(w.addOn){const x=stBtn('削除',()=>{if(stOrd().length<2){showFn('最後の1つは削除できません');return}
      ask('「'+stAll()[k].n+'」を削除しますか？（使っている字幕は一覧の最初の字幕になります）','削除する',()=>{const q=stAll();q.ord=q.ord.filter(z=>z!==k);delete q[k];['dsp','dgp','dbk'].forEach(d=>{if(q[d]===k)delete q[d]});stSave(q);if(w.cand===k)w.cand=null;save();showOv(pos);sfList(w,g)})},'font-size:13px;min-width:56px');r.appendChild(x)}
    box.appendChild(r)});
  if(!L.length)box.appendChild(stEmpty('まだありません。「テンプレートの追加と削除」で追加してください'));
  if(w.addOn){const ad=document.createElement('div');ad.id='t_sfAd';const b2=stBtn('＋ 新しいテンプレートを追加',()=>stAddTpl(false,f,()=>sfList(w,g)),'width:100%;margin-top:6px');b2.id='t_sfA2';ad.appendChild(b2);w.body.appendChild(ad)}
  const ab=stBtn(w.addOn?'閉じる':'テンプレートの追加と削除',()=>{w.addOn=!w.addOn;sfList(w,g)},'');ab.id='t_sfA1';
  const ft=w.foot(ab);const sv=ft.querySelector('#t_seSv');if(sv){sv.onclick=()=>{stArOff();if(w.cand)apply();close()};if(w.addOn){sv.style.display='none';ab.style.gridColumn='1 / -1'}}
  setTimeout(()=>{try{const e=box.querySelector('.seGlow');e&&e.scrollIntoView({block:'center'})}catch(_){}},60)}
/* v952: 調整の窓(SEの調整と同じ形): 上に名前の欄・中は字幕テンプレートの編集(フォントなど)・下に「保存して閉じる」・✕=保存しないで一覧へ */
function sfEdit(w,g,k){w.cand=w.cand||null;subEdit(w,g,k)}
/* v869: テンプレートの行を長押し(0.45秒)して上下に動かす=順番を変える(o.ord)。グループは上から順に回って使われる */
function stRowDrag(r,k,KK,done){let tm=0,y0=0,on=false,pid=null;const end=()=>{clearTimeout(tm);tm=0};
  r.addEventListener('click',e=>{if(r._drag){e.stopPropagation();e.preventDefault()}},true);
  r.addEventListener('pointerdown',e=>{if(e.target.closest('button,input,label'))return;y0=e.clientY;pid=e.pointerId;on=false;end();
    tm=setTimeout(()=>{tm=0;on=true;r._drag=true;try{r.setPointerCapture(pid)}catch(_){}try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}r.style.position='relative';r.style.zIndex='5';r.style.boxShadow='0 4px 14px rgba(0,0,0,.45)';r.style.opacity='.92'},450)});
  r.addEventListener('touchmove',e=>{if(on&&e.cancelable)e.preventDefault()},{passive:false});/* v871: 動かしている間はページをスクロールさせない */
  r.addEventListener('pointermove',e=>{if(tm&&Math.abs(e.clientY-y0)>8)end();if(!on)return;e.preventDefault();r.style.transform='translateY('+(e.clientY-y0)+'px)'});
  /* v872: 離した所に一番近い行=その行の前後に入り、その行と同じフォルダに入る。フォルダの見出しの上=そのフォルダに入る */
  const up=e=>{end();if(!on)return;on=false;const y=e.clientY,els=[...r.parentNode.children].filter(x=>x!==r&&(x.classList.contains('stFd')||x.classList.contains('stRow')));setTimeout(()=>{r._drag=false},50);
    let best=null,bd=1e9;els.forEach(x=>{const b=x.getBoundingClientRect(),d=y>=b.top&&y<=b.bottom?0:Math.min(Math.abs(y-b.top),Math.abs(y-b.bottom));if(d<bd){bd=d;best=x}});
    const q=stAll();if(best&&q[k]){let msg='順番を変えました';
      if(best.classList.contains('stFd')){const f=best.dataset.f;q[k].fd=f;STFOP=KK+'|'+f;msg='フォルダ「'+f+'」に入れました'}
      else{const ref=best.dataset.k,b=best.getBoundingClientRect(),after=y>(b.top+b.bottom)/2,rf=q[ref]&&q[ref].fd;if(rf){if(q[k].fd!==rf)msg='フォルダ「'+rf+'」に入れました';q[k].fd=rf}else{if(q[k].fd)msg='フォルダから出しました';delete q[k].fd}
        q.ord=q.ord.filter(z=>z!==k);let i=q.ord.indexOf(ref);if(i<0)i=q.ord.length;else if(after)i++;q.ord.splice(i,0,k)}
      stSave(q);showFn(msg)}done()};
  r.addEventListener('pointerup',up);r.addEventListener('pointercancel',()=>{end();if(on){on=false;r._drag=false;done()}})}
/* v747: フォルダの見出しを長押し(0.45秒)して上下に動かす=並び替え。離した所の順番で o.fdr[KK] を並べ直す */
function stFdDrag(h,KK,done){let tm=0,y0=0,on=false,pid=null;
  const end=()=>{clearTimeout(tm);tm=0};
  h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;pid=e.pointerId;on=false;end();
    tm=setTimeout(()=>{tm=0;on=true;h._drag=true;try{h.setPointerCapture(pid)}catch(_){}try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}h.style.position='relative';h.style.zIndex='5';h.style.boxShadow='0 4px 14px rgba(0,0,0,.45)';h.style.opacity='.92'},450)});
  h.addEventListener('touchmove',e=>{if(on&&e.cancelable)e.preventDefault()},{passive:false});
  h.addEventListener('pointermove',e=>{if(tm&&Math.abs(e.clientY-y0)>8)end();if(!on)return;e.preventDefault();h.style.transform='translateY('+(e.clientY-y0)+'px)'});
  const up=e=>{end();if(!on)return;on=false;const hs=[...h.parentNode.querySelectorAll('.stFd')],me=hs.indexOf(h),y=e.clientY;
    let to=0;hs.forEach((x,i)=>{if(x===h)return;const r=x.getBoundingClientRect();if(y>r.top+r.height/2)to++});
    const q=stAll(),L=q.fdr&&q.fdr[KK];setTimeout(()=>{h._drag=false},50);
    if(L&&me>=0&&to!==me){const f=L.splice(me,1)[0];L.splice(to,0,f);stSave(q);showFn('📁 '+f+' を移動しました')}done()};
  h.addEventListener('pointerup',up);h.addEventListener('pointercancel',e=>{end();if(on){on=false;h._drag=false;done()}})}
/* v739: テンプレートを追加(f=入れるフォルダ) */
function stAddTpl(G,f,done){const q=stAll(),NM='字幕';let i=stOrd(G).length+1;while(q.ord.some(z=>q[z].n===NM+i))i++;
  const id='t'+Date.now().toString(36)+Math.random().toString(36).slice(2,4),f0=(FONTS.find(f=>!f.u&&!f.file)||FONTS[0]).k;
  q[id]={n:NM+i,kd:'m',font:[f0],pos:[],sty:[]};if(f)q[id].fd=f;q.ord.push(id);stSave(q);stAll();showFn('「'+NM+i+'」を追加しました');done()}
/* v739: テンプレートをフォルダへ移動(フォルダなし=一番上) */
function stFdMove(KK,k,done){const o=stAll(),L=(o.fdr&&o.fdr[KK])||[];sheet((b,close)=>{const h=document.createElement('h2');h.textContent='「'+o[k].n+'」の移動先';b.appendChild(h);
  const pick=f=>{const q=stAll();if(f)q[k].fd=f;else delete q[k].fd;stSave(q);close();showFn(f?'📁 '+f+' へ移動しました':'フォルダから出しました');done()};
  [['','（フォルダなし）'],...L.map(f=>[f,'📁 '+f])].forEach(([f,t])=>{const x=stBtn(t,()=>pick(f),'display:block;width:100%;margin:6px 0;text-align:left;padding:0 14px'+((o[k].fd||'')===f?';border:2px solid var(--accent)':''));b.appendChild(x)});
  if(!L.length){const p=document.createElement('p');p.textContent='フォルダはまだありません（一覧の下の 📁＋ で作れます）';p.style.cssText='font-size:13px;opacity:.7';b.appendChild(p)}
  const n=stBtn('やめる',close,'display:block;width:100%;margin-top:8px');n.className='no';b.appendChild(n)})}

/* v567: 箇条書きパネルの枠の画像(全体の一覧。kv 'lpimg|list'=[{k,n}]・'lpimg|'+k=ファイル)。表示は blob の URL */
let LPL=[];const LPU={};const lpUrl=k=>k&&LPU[k]||null;
async function lpAdd(f){if(!f||!/^image\//.test(f.type||''))return null;const k='i'+Date.now().toString(36)+Math.random().toString(36).slice(2,4),n=(f.name||'').replace(/\.[^.]+$/,'').slice(0,20)||'画像';
  await kv('lpimg|'+k,f);LPU[k]=URL.createObjectURL(f);LPL.push({k,n});await kv('lpimg|list',LPL);return k}
async function lpDel(k){LPL=LPL.filter(z=>z.k!==k);await kv('lpimg|list',LPL);await kv('lpimg|'+k,null);if(LPU[k]){try{URL.revokeObjectURL(LPU[k])}catch(_){}delete LPU[k]}
  const o=stAll();o.ord.forEach(id=>{const l=o[id].lp;if(l&&l.img===k){l.ex=0;l.img=''}});stSave(o)}
(async()=>{const l=await kv('lpimg|list');if(!Array.isArray(l))return;LPL=l;for(const m of l){const b=await kv('lpimg|'+m.k);if(b)LPU[m.k]=URL.createObjectURL(b)}try{showOv(pos)}catch(_){}})();
/* v568: 箇条書きパネルの専用ページ。上=見本(今の動画の絵の上)、下=外の枠・見出し・中の枠・行の文字・置き方(最初は全部閉じる)。「保存して戻る」「やめる」 */
function cpPage(id,done){const C0=cpOf(id);if(!C0)return;const bak=JSON.stringify(C0),C=()=>cpOf(id)||C0,sv=()=>stSave(stAll());let nL=4;
  const old=document.getElementById('t_cpP');if(old)old.remove();const pg=document.createElement('div');pg.id='t_cpP';pg.className='ui';
  pg.classList.add('gdW');pg.style.cssText='position:fixed;inset:0;z-index:800;overflow:auto;border-radius:0;padding:8px 12px 0;box-sizing:border-box;display:flex;flex-direction:column';
  const ih=document.createElement('div');ih.className='ih';const hb=document.createElement('b');hb.style.cssText='display:flex;gap:2px;min-width:0;align-items:center';hb.append('箇条書きパネル：',stName(C().n,n=>{C().n=n;sv()}));ih.appendChild(hb);
  /* 見本 */const pv=document.createElement('div');pv.id='t_cpV';pv.style.cssText='position:relative;flex:none;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:8px;background:linear-gradient(135deg,#6b8fb3,#c9a27e 60%,#3b4b5b)';
  try{const v=document.getElementById('t_pv');if(v&&v.videoWidth){const c=document.createElement('canvas');c.width=480;c.height=270;c.getContext('2d').drawImage(v,0,0,480,270);pv.style.background='url('+c.toDataURL('image/jpeg',.8)+') center/cover'}}catch(_){}
  const SMP=['今日のテーマ紹介','最近のニュース紹介','視聴者コメント拾い','質問コーナー','おたより紹介','ちょっとした裏話','おすすめ動画紹介','次回予告'];
  const draw=()=>{pv.querySelectorAll('.cpS').forEach(e=>e.remove());const c=C(),o=document.createElement('div');o.className='cpS';const W=pv.clientWidth||320,H=pv.clientHeight||180;
    const fs=Math.min(H*.1,W*.42/12,H*.66/((nL+1)*1.55+1.6))*((+c.sz||100)/100);o.style.cssText='position:absolute;left:'+(c.px/100*W).toFixed(1)+'px;top:'+(c.py/100*H).toFixed(1)+'px;transform:translate(-50%,-50%);font-size:'+fs.toFixed(1)+'px;line-height:1.3;white-space:nowrap;text-align:left;font-weight:600';
    const inn=document.createElement('div');inn.className='in';const hd=document.createElement('div');hd.className='hd';hd.textContent='今日のやること';inn.appendChild(hd);
    for(let i=0;i<nL;i++){const d=document.createElement('div');d.className='it';d.style.cssText='display:flex;align-items:center;gap:.4em';const b=document.createElement('b'),sp=document.createElement('span');sp.textContent=SMP[i%SMP.length];d.append(b,sp);inn.appendChild(d)}
    o.appendChild(inn);pv.appendChild(o);cpStyle(o,inn,c)};
  const lr=document.createElement('div');lr.style.cssText='display:flex;gap:6px;margin:6px 0';const lm=stBtn('行を減らす',()=>{nL=Math.max(1,nL-1);draw()},'flex:1');lm.id='t_cpLm';const lp=stBtn('行を増やす',()=>{nL=Math.min(8,nL+1);draw()},'flex:1');lp.id='t_cpLp';lr.append(lm,lp);
  const bd=document.createElement('div');bd.style.cssText='flex:1;padding-bottom:8px';
  const up=()=>{sv();draw()};
  const sec=(lb,id2,key)=>{const h=document.createElement('div');h.className='sh';h.id=id2+'T';h.setAttribute('role','button');let c=null;if(key){c=document.createElement('input');c.type='checkbox';c.id=id2;c.checked=!!C()[key];c.setAttribute('aria-label',lb+'を使う')}
    const t=document.createElement('span');t.textContent=lb;const ar=document.createElement('i');ar.className='ar';const b=document.createElement('div');b.id=id2+'B';b.className='sb';b.hidden=true;const pa=()=>{h.classList.toggle('op',!b.hidden);ar.textContent=b.hidden?'▸':'▾'};pa();
    h.onclick=e=>{if(e.target===c)return;b.hidden=!b.hidden;pa()};if(c){c.onclick=e=>e.stopPropagation();c.onchange=()=>{C()[key]=c.checked?1:0;if(c.checked&&b.hidden){b.hidden=false;pa()}up()};h.append(c,t,ar)}else h.append(t,ar);bd.append(h,b);return b};
  const row=(par,lb,...els)=>{const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent=lb;r.append(l,...els);par.appendChild(r);return r};
  const rg=(par,lb,key,mn,mx,f,id2)=>{const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=1;i.value=Math.round(+C()[key]||0);i.style.flex='1';i.id=id2;const o=document.createElement('span');o.className='v';const sh=()=>{o.textContent=f(+i.value)};sh();
    i.oninput=()=>{C()[key]=+i.value;sh();draw()};i.onchange=sv;row(par,lb,i,o);return i};
  const col=(par,lb,key,id2)=>{const r=row(par,lb);r.style.gap='4px';const bs=[];const pk=document.createElement('input');pk.type='color';pk.id=id2;pk.style.cssText='width:34px;height:28px;padding:0;border:0;background:none';
    const pa=()=>{const v=hx6(C()[key]);bs.forEach(b=>b.style.outline=b.dataset.c===v?'3px solid var(--accent)':'none');pk.value=v||'#ffffff'};
    COLS.forEach(([n,c])=>{const b=document.createElement('button');b.type='button';b.dataset.c=c;b.setAttribute('aria-label',n);b.style.cssText='width:26px;height:26px;flex:none;padding:0;border-radius:50%;border:2px solid var(--line);background:'+c;b.onclick=()=>{C()[key]=c;pa();up()};bs.push(b);r.appendChild(b)});
    pk.oninput=()=>{C()[key]=pk.value;pa();draw()};pk.onchange=()=>{C()[key]=pk.value;up()};const lab=document.createElement('label');lab.style.cssText='display:flex;align-items:center;gap:2px;font-size:18px';lab.append('🎨',pk);r.appendChild(lab);pa()};
  const seg=(par,lb,key,opts,id2,after)=>{const t=document.createElement('div');t.className='tabs';t.id=id2;const pa=()=>[...t.children].forEach(b=>{const on=String(C()[key])===b.dataset.v;b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('on',on)});
    opts.forEach(([v,n])=>{const b=stBtn(n,()=>{C()[key]=v;pa();up();after&&after()},'font-size:13px;padding:2px 8px');b.dataset.v=String(v);t.appendChild(b)});pa();if(lb)row(par,lb);par.appendChild(t);return t};
  const fsel=(par,lb,key,id2)=>{const s2=document.createElement('select');s2.id=id2;s2.style.cssText='min-height:36px;font-size:14px;flex:1';CPF.forEach(([v,n])=>{const o=document.createElement('option');o.value=v;o.textContent=n;s2.appendChild(o)});s2.value=C()[key]||'';s2.onchange=()=>{C()[key]=s2.value;up()};row(par,lb,s2)};
  /* 外の枠 */const ob=sec('外の枠','t_cpO');
  {const cB=document.createElement('div'),iB=document.createElement('div');const sw=()=>{const im=C().ot==='i';cB.hidden=im;iB.hidden=!im};
   seg(ob,'',('ot'),[['c','色で作る'],['i','画像']],'t_cpOt',sw);ob.append(cB,iB);
   col(cB,'塗りの色','oc','t_cpOc');rg(cB,'不透明度','oo',0,100,v=>v+'%','t_cpOo');rg(cB,'角の丸み','or',0,100,v=>v,'t_cpOr');rg(cB,'枠線の太さ','olw',0,50,v=>v,'t_cpOlw');col(cB,'枠線の色','olc','t_cpOlc');rg(cB,'影','osho',0,100,v=>v+'%','t_cpOsh');
   {const s2=document.createElement('select');s2.id='t_cpOi';s2.style.cssText='min-height:36px;font-size:14px;flex:1';const o0=document.createElement('option');o0.value='';o0.textContent='（画像を選ぶ）';s2.appendChild(o0);LPL.forEach(m=>{const o=document.createElement('option');o.value=m.k;o.textContent=m.n;s2.appendChild(o)});s2.value=C().oimg||'';s2.onchange=()=>{C().oimg=s2.value;up()};row(iB,'画像',s2)}
   rg(iB,'角の大きさ','osl',5,45,v=>v+'%','t_cpOsl');rg(iB,'枠の太さ','obw',2,40,v=>(v/10).toFixed(1),'t_cpObw');
   rg(ob,'すりガラス','ofr',0,30,v=>v?v:'なし','t_cpOfr');rg(ob,'内側の余白','opd',30,250,v=>v+'%','t_cpOpd');sw()}
  /* 見出し */const hb2=sec('見出し','t_cpH','hd');col(hb2,'文字の色','hc','t_cpHc');rg(hb2,'大きさ','hs',60,200,v=>v+'%','t_cpHs');seg(hb2,'揃え','ha',[['l','左'],['c','中央'],['r','右']],'t_cpHa');
  seg(hb2,'線','hl',[['n','なし'],['u','下線'],['b','上下']],'t_cpHl');col(hb2,'線の色','hlc','t_cpHlc');fsel(hb2,'フォント','hf','t_cpHf');
  /* 中の枠 */const ib=sec('中の枠（行ごと）','t_cpI','ib');col(ib,'塗りの色','ic','t_cpIc');rg(ib,'不透明度','io',0,100,v=>v+'%','t_cpIo');rg(ib,'角の丸み','ir',0,100,v=>v,'t_cpIr');rg(ib,'枠線の太さ','ilw',0,30,v=>v,'t_cpIlw');col(ib,'枠線の色','ilc','t_cpIlc');rg(ib,'影','isho',0,100,v=>v+'%','t_cpIsh');rg(ib,'内側の余白','ipd',30,250,v=>v+'%','t_cpIpd');
  /* 行の文字 */const tb=sec('行の文字','t_cpT');seg(tb,'頭の印','mk',[['◆','◆'],['●','●'],['・','・'],['❖','❖'],['n','1.'],['','なし']],'t_cpMk');col(tb,'印の色','mkc','t_cpMkc');col(tb,'文字の色','tc','t_cpTc');fsel(tb,'フォント','tf','t_cpTf');
  rg(tb,'大きさ','ts',60,160,v=>v+'%','t_cpTs');rg(tb,'行の間隔','lh',100,200,v=>(v/100).toFixed(2),'t_cpLh');rg(tb,'行と行のすき間','igp',0,120,v=>v,'t_cpIgp');
  /* 大きさ・揃え(v569。大きさは自動で変わる大きさを基準に増減) */const pb=sec('大きさ・揃え','t_cpP2');rg(pb,'全体の大きさ','sz',30,200,v=>v+'%','t_cpSz');seg(pb,'行の揃え','ta',[['l','左寄せ'],['c','中央'],['r','右寄せ']],'t_cpTa');
  const ft=document.createElement('div');ft.className='ft';ft.style.cssText='position:sticky;bottom:0;background:var(--panel);padding:8px 0 calc(8px + env(safe-area-inset-bottom));grid-template-columns:1fr 2fr';
  const no=stBtn('やめる',()=>{const o=stAll(),i=o.cp.findIndex(z=>z.id===id);if(i>=0)o.cp[i]=JSON.parse(bak);stSave(o);pg.remove();done&&done()},'');no.id='t_cpNo';
  const ok=stBtn('保存して戻る',()=>{sv();pg.remove();done&&done()},'');ok.id='t_cpOk';ok.className='tbig';ft.append(no,ok);
  pg.append(ih,pv,lr,bd,ft);document.body.appendChild(pg);draw()}
/* フィルター: 範囲(全体/文字/文字(スタイル含まず)/動画のみ)・色反転・輝度反転・彩度アップ・コントラスト・ポスタリゼーション */
const FLR=[['a','全体'],['t','文字'],['t0','文字(スタイル含まず)'],['v','動画のみ']],FLL={on:1,r:'a',br:0,ct:0,sa:0,tp:0,sh:0,op:100,fx:0},FLD={on:0,L:[]};
/* v709: フィルター=範囲1・範囲2…を重ねがけ。中身は動画インスペクタの「色・明るさ」と同じ(明るさ/コントラスト/彩度/色温度/シャープ/不透明度/フィルター) */
function flTp(n){const id='bkTp'+n;if(!document.getElementById(id)){let sv=document.getElementById('bkPzS');if(!sv){sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.id='bkPzS';sv.setAttribute('width','0');sv.setAttribute('height','0');sv.style.cssText='position:absolute;width:0;height:0';document.body.appendChild(sv)}
  const a=(Math.min(1,Math.abs(n)/100)*0.7).toFixed(3),c=n>0?'#ff9a2e':'#2e8bff';sv.insertAdjacentHTML('beforeend','<filter id="'+id+'" color-interpolation-filters="sRGB"><feFlood flood-color="'+c+'" flood-opacity="'+a+'"/><feBlend mode="soft-light" in2="SourceGraphic"/><feComposite operator="in" in2="SourceGraphic"/></filter>')}return 'url(#'+id+')'}
/* 古い形 {on,r,iv,li,sa,co,pz} → {on,L:[範囲…]}。色反転・輝度反転・ポスタリゼーションは無くなった */
function flNorm(F){if(!F||typeof F!=='object')return {on:0,L:[]};if(!Array.isArray(F.L)){const o={on:F.on?1:0,L:[]},l={...FLL,r:F.r||'a'},cl=v=>Math.max(-100,Math.min(100,Math.round(v)));
    if(F.sa!=null&&+F.sa!==100)l.sa=cl(+F.sa-100);if(F.co!=null&&+F.co!==100)l.ct=cl(+F.co-100);if(F.on||l.sa||l.ct)o.L.push(l);Object.keys(F).forEach(k=>delete F[k]);Object.assign(F,o)}
  F.L.forEach(l=>Object.keys(FLL).forEach(q=>{if(l[q]===undefined)l[q]=FLL[q]}));return F}
function flF(l){const a=[];if(+l.br)a.push('brightness('+(1+l.br/100).toFixed(2)+')');if(+l.ct)a.push('contrast('+(1+l.ct/100).toFixed(2)+')');if(+l.sa)a.push('saturate('+(1+l.sa/100).toFixed(2)+')');
  if(+l.tp)a.push(flTp(Math.round(+l.tp)));{const X=window.bkFXP||[];if(+l.fx&&X[l.fx])a.push(X[l.fx][1])};if(+l.sh>0){const n=Math.round(l.sh/10);if(n)a.push(window.bkShId(n))}if(l.op!=null&&+l.op<100)a.push('opacity('+(Math.max(0,+l.op)/100).toFixed(2)+')');return a.join(' ')}
/* この字幕のフィルター {v:動画, b:文字の枠・スタイル, t:文字} のCSSのfilter(使わない時は null)。範囲を上から順に重ねる */
/* v905/v913: エフェクト(見た目)とフィルター(動き)。アプリで1つずつの一覧。localStorage efSet / moSet = {L:[{k,on,rs:[範囲…],op}]} 並び=回す順
   範囲 rs= t:文字のみ v:背景のみ a:全体 から複数。画面のボタン「エフェクト」(iv)・「フィルター」(al、前の揃え): タップ=チェックした物×選んだ範囲を上から順に(最後はなし)。長押し=一覧の窓
   字幕は g.ef=k,g.efr=範囲 / g.mo=k,g.mor=範囲(前は動きの物も g.ef に入っていた) */
const EFD={inv:['色反転','invert(1) hue-rotate(180deg)'],sep:['セピア','sepia(1)'],mono:['モノクロ','grayscale(1)'],vivid:['ビビッド','saturate(1.6) contrast(1.1)'],retro:['レトロ','sepia(.35) contrast(.9) saturate(.8)'],drama:['ドラマ','contrast(1.35) saturate(.75) brightness(.95)'],blur:['ぼかし','blur(6px)'],
  tx1:['テクスチャ：ざらざら','#grain'],tx2:['テクスチャ：古い紙','sepia(.5) #paper'],tx3:['テクスチャ：ゆらぎ','#wave'],
  /* v907: ツッコミ向けの色 */red:['赤フラッシュ','sepia(1) saturate(6) hue-rotate(-45deg) brightness(.95)'],pale:['青ざめ','grayscale(.5) sepia(.5) hue-rotate(170deg) saturate(1.6) brightness(.85)'],neg:['ネガ','invert(1)'],dark:['暗転','brightness(.35)'],pink:['ピンク','sepia(.6) saturate(3) hue-rotate(290deg) brightness(1.05)'],white:['白飛び','brightness(1.8) contrast(.8)'],
  cine:['シネマ','contrast(1.15) saturate(.8) sepia(.15)'],
  /* v908: 動きのあるエフェクト(字幕の頭からの時間で動く) */shake:['画面揺れ',''],zoom:['ズーム',''],blink:['点滅',''],lines:['集中線',''],ghost:['残像','#ghost']};
const EFM={shake:1,zoom:1,blink:1,lines:1};
/* v913: フィルター(動き)の種類。エフェクト(見た目)と別の一覧・別のボタン */const MOK={shake:1,zoom:1,blink:1,lines:1,ghost:1};
/* v917: 名前を入れ替え: 見た目=「フィルター」(ivのボタン)・動き=「エフェクト」(alのボタン) */const EK={ef:{n:'フィルター',st:'efSet',f:'ef',ks:()=>Object.keys(EFD).filter(k=>!MOK[k])},mo:{n:'エフェクト',st:'moSet',f:'mo',ks:()=>Object.keys(MOK)}};
/* 動きの値 dx,dy=幅・高さに対する割合 sc=大きさ off=点滅で消える時 ln=集中線の濃さ */
function efMo(k,t,ga,op){const o={dx:0,dy:0,sc:1,off:false,ln:0};if(t==null)return o;const u=Math.max(0,t-(ga||0));op=op==null?1:op;
  if(k==='shake'){const f=u*28;o.dx=(Math.sin(f*1.7)+Math.sin(f*2.9))*0.5*0.022*op;o.dy=(Math.cos(f*2.3)+Math.sin(f*3.7))*0.5*0.016*op}
  else if(k==='zoom'){const q=Math.min(1,u/0.25);o.sc=1+0.15*op*(1-Math.pow(1-q,3))}
  else if(k==='blink')o.off=op>0&&Math.floor(u/0.12)%2===1;
  else if(k==='lines')o.ln=op;return o}
window.efMo=efMo;
/* v913: いかにもな集中線(真ん中を空けて、外から細いトゲを放射状に。0.08秒ごとに描き直してチラつかせる)。再生画面と書き出しで同じ */
function efLines(c,W,H,op,t){if(!(op>0))return;const fr=Math.floor(Math.max(0,t||0)/0.08);let sd=(fr*7919+104729)%233280;const rnd=()=>(sd=(sd*9301+49297)%233280)/233280;
  const cx=W/2,cy=H/2,R1=Math.hypot(W,H)*0.6,rx=W*0.27,ry=H*0.31,n=130;c.save();c.globalAlpha*=Math.min(1,op);c.fillStyle='#fff';c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=Math.max(2,H*0.005);
  for(let i=0;i<n;i++){const a=(i+rnd()*0.9)/n*Math.PI*2,k=0.8+rnd()*0.7,ix=cx+Math.cos(a)*rx*k,iy=cy+Math.sin(a)*ry*k,w=(0.0025+rnd()*0.01)*(rnd()<0.15?2.4:1);
    c.beginPath();c.moveTo(ix,iy);c.lineTo(cx+Math.cos(a-w)*R1,cy+Math.sin(a-w)*R1);c.lineTo(cx+Math.cos(a+w)*R1,cy+Math.sin(a+w)*R1);c.closePath();c.fill()}c.restore()}
window.efLines=efLines;
/* v907: 不透明度(op 0〜100)=効き具合。CSSの各フィルターを「何もしない値」から割合で近づける。シネマは上下の黒帯(高さも割合) */
const EFID={brightness:1,contrast:1,saturate:1,opacity:1,grayscale:0,sepia:0,invert:0,'hue-rotate':0,blur:0};
const efMix=(css,k)=>{if(!(k>0))return '';if(k>=1)return css;return css.replace(/([a-z-]+)\(([-\d.]+)(deg|px)?\)/g,(m,n,v,u)=>n in EFID?n+'('+(+(EFID[n]+(+v-EFID[n])*k).toFixed(3))+(u||'')+')':m)};
const EFR=[['t','文字のみ'],['v','背景のみ'],['a','全体']];
function efSvg(n){const id='bkEf_'+n;if(document.getElementById(id))return 'url(#'+id+')';let sv=document.getElementById('bkEfSvg');if(!sv){sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.id='bkEfSvg';sv.setAttribute('width','0');sv.setAttribute('height','0');sv.style.cssText='position:absolute;width:0;height:0';document.body.appendChild(sv)}
  const F={grain:'<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="saturate" values="0" result="g"/><feComponentTransfer in="g" result="ga"><feFuncA type="linear" slope="0.55"/></feComponentTransfer><feComposite in="ga" in2="SourceAlpha" operator="in" result="gm"/><feBlend in="gm" in2="SourceGraphic" mode="overlay"/>',
    paper:'<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="3" result="n"/><feColorMatrix in="n" type="saturate" values="0" result="g"/><feComponentTransfer in="g" result="ga"><feFuncA type="linear" slope="0.45"/></feComponentTransfer><feComposite in="ga" in2="SourceAlpha" operator="in" result="gm"/><feBlend in="gm" in2="SourceGraphic" mode="multiply"/>',
    ghost:'<feGaussianBlur in="SourceGraphic" stdDeviation="14 0" result="b"/><feOffset in="b" dx="-10" dy="0" result="bo"/><feComponentTransfer in="bo" result="b2"><feFuncA type="linear" slope="0.7"/></feComponentTransfer><feMerge><feMergeNode in="b2"/><feMergeNode in="SourceGraphic"/></feMerge>',
    wave:'<feTurbulence type="turbulence" baseFrequency="0.015 0.04" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="14" xChannelSelector="R" yChannelSelector="G"/>'}[n]||'';
  const f=document.createElementNS('http://www.w3.org/2000/svg','filter');f.id=id;f.setAttribute('x','0');f.setAttribute('y','0');f.setAttribute('width','100%');f.setAttribute('height','100%');f.setAttribute('color-interpolation-filters','sRGB');f.innerHTML=F;sv.appendChild(f);return 'url(#'+id+')'}
const efCss=k=>{const d=EFD[k];return d?d[1].replace(/#(\w+)/g,(_,n)=>efSvg(n)):''};
const EFS={};
const efDefR=k=>k==='inv'?'t':k==='cine'?'v':'a';/* v980: エフェクト(動き)は「背景のみ」なし */
const efRs=x=>{const a=Array.isArray(x.rs)?x.rs:x.r?[x.r]:[];const b=EFR.map(r=>r[0]).filter(r=>a.includes(r)&&!(r==='v'&&MOK[x.k]));return b.length?b:['a']};
const efRN=r=>(EFR.find(q=>q[0]===r)||EFR[2])[1];
/* v1036: フィルター・エフェクトのボタン(各3つまで)は、ボタンごとに「登録した物」の一覧 E=[{id,k,r,op,n?,ps?}](全テンプレート共通。localStorage efSet/efSet2/efSet3・moSet〜)。
   使い方は色の一覧と同じ。タップ=無し→上から順に。字幕には g.ef/g.efr/g.efn(ボタンの番号) と g.efi(登録のid)。前の形({L}=チェック×範囲)は、チェックした物×範囲を順に登録した物として読む */
const efId=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const efR1=(k,r)=>EFR.some(q=>q[0]===r)&&!(r==='v'&&MOK[k])?r:efDefR(k);
const efNmOf=x=>x&&(x.n||EFD[x.k]&&EFD[x.k][0])||'';
function efE1(x,i){const y={id:x.id||(x.k+'_'+(x.r||'a')+'_'+(i||0)),k:x.k,r:efR1(x.k,x.r),op:x.op==null?100:Math.max(0,Math.min(100,+x.op))};if(x.n)y.n=String(x.n).slice(0,30);if(x.ps&&isFinite(x.ps.ox))y.ps={ox:+x.ps.ox,oy:+x.ps.oy,sc:+x.ps.sc||1};return y}
function efMigE(kd,L){const ks=EK[kd].ks(),E=[];(L||[]).forEach(x=>{if(!x||!x.on||!ks.includes(x.k))return;efRs(x).forEach(r=>E.push(efE1({...x,r,id:null},E.length)))});return E}
/* 字幕テンプレートの詳細設定のフィルター/エフェクト(1つだけ)。T.dlef/T.dlmo={k,r,op,ps}。前の形({L})はチェックした一番上の物 */
function dtOne(T,kd){const o=T&&T['dl'+kd];if(!o||typeof o!=='object')return null;const ks=EK[kd].ks();if(o.k)return ks.includes(o.k)?efE1({...o,id:'T'},0):null;if(Array.isArray(o.L)){const e=efMigE(kd,o.L)[0];return e?{...e,id:'T'}:null}return null}
function efList(kd,n){kd=kd==='mo'?'mo':'ef';if(typeof n==='string'&&n[0]==='T'){const e=dtOne(stAll()[n.slice(1)],kd);return e?[e]:[]}n=+n>1?+n:1;const ck=kd+(n>1?n:'');if(EFS[ck])return EFS[ck];const D=EK[kd],ks=D.ks();let o=null;try{o=JSON.parse(localStorage.getItem(D.st+(n>1?n:''))||'null')}catch(_){}
  let E;if(o&&Array.isArray(o.E))E=o.E.filter(x=>x&&ks.includes(x.k)).map(efE1);
  else{let src=o&&Array.isArray(o.L)?o.L:null;/* v913: エフェクトの一覧が無い時は、前のフィルターの一覧に入っていた動きの物 */if(kd==='mo'&&!o&&n===1){try{const e=JSON.parse(localStorage.getItem('efSet')||'null');if(e&&Array.isArray(e.L))src=e.L}catch(_){}}
    E=src?efMigE(kd,src):kd==='ef'&&n===1?[efE1({k:'inv',r:'t'},0)]:[]}
  return EFS[ck]=E}
function efPut(E,kd,n){kd=kd==='mo'?'mo':'ef';n=+n>1?+n:1;EFS[kd+(n>1?n:'')]=E;try{localStorage.setItem(EK[kd].st+(n>1?n:''),JSON.stringify({E}))}catch(_){}}
const efOp=x=>x&&x.op!=null?Math.max(0,Math.min(100,+x.op))/100:1;
/* 字幕に付いているエフェクト/フィルター {k,r} */
const efOf=(g,kd)=>{if(!g)return null;const e=g.ef,em=e&&MOK[e];if(kd==='mo'){if(g.mo)return{k:g.mo,r:g.mor};return em?{k:e,r:g.efr}:null}return e&&!em?{k:e,r:g.efr}:null};
/* 中身(不透明度)を探す: 登録のid→同じ種類・範囲→同じ種類→他のボタン。どこにも無い時(登録を消した)も100%で見せる(今までの動画の見た目を残す) */
const efGet=(k,r,kd,n,id)=>{if(!EFD[k])return null;kd=kd||(MOK[k]?'mo':'ef');const L=efList(kd,n),A=[1,2,3].map(b=>efList(kd,b)).flat();const x=(id&&L.find(z=>z.id===id&&z.k===k))||L.find(z=>z.k===k&&z.r===r)||L.find(z=>z.k===k)||A.find(z=>z.k===k&&z.r===r)||A.find(z=>z.k===k)||{k,r:efR1(k,r),op:100};const rr=r||x.r,op=efOp(x);return{k,n:EFD[k][0],f:efMix(efCss(k),op),r:rr,op,cb:k==='cine'?op:0,m:EFM[k]?{k,r:rr,op}:null}};
window.efList=efList;window.efGet=efGet;window.tapEf=g=>tapEf(g);window.tapMo=g=>tapMo(g);
const efPairs=(kd,n)=>efList(kd,n).map(x=>[x.k,x.r]);
/* 字幕(グループは全部)にボタン bn の登録 x を付ける(x=null で外す)。登録した位置・大きさがあれば、その位置・大きさにする */
function efApply(g,kd,bn,x){if(!g)return;const f=EK[kd].f;rowsOf(g).forEach(z=>{if(z.ef&&MOK[z.ef]){if(!z.mo){z.mo=z.ef;if(z.efr)z.mor=z.efr}delete z.ef;delete z.efr}if(x){z[f]=x.k;z[f+'r']=x.r;z[f+'i']=x.id;if(bn>1)z[f+'n']=bn;else delete z[f+'n']}else{delete z[f];delete z[f+'r'];delete z[f+'n'];delete z[f+'i']}});
  if(x&&x.ps){g.ox=x.ps.ox;g.oy=x.ps.oy;g.osc=x.ps.sc;try{stDrag(g)}catch(_){}}try{TL.cache.clear()}catch(_){}}
/* 今この字幕に付いている、ボタン bn の登録の場所(-1=このボタンの物ではない) */
function efIdx(g,kd,bn){const c=efOf(g,kd),f=EK[kd].f,nn=g&&g[f+'n'];if(!c||typeof nn==='string'||(+nn>1?+nn:1)!==bn)return -1;const E=efList(kd,bn);let i=E.findIndex(x=>x.id===g[f+'i']&&x.k===c.k);if(i<0)i=E.findIndex(x=>x.k===c.k&&x.r===c.r);if(i<0)i=E.findIndex(x=>x.k===c.k);return i}
function tapEfK(g,kd,bn){bn=+bn>1?+bn:1;const D=EK[kd],E=efList(kd,bn);if(!E.length){showFn(D.n+(bn>1?bn:'')+'が登録されていません（長押しで登録）');return}
  const x=E[efIdx(g,kd,bn)+1]||null;efApply(g,kd,bn,x);try{save();showOv(pos)}catch(_){}tapDone(x?efNmOf(x)+'（'+efRN(x.r)+'）':D.n+'なし')}
function tapEf(g){tapEfK(g,'ef')}
function tapMo(g){tapEfK(g,'mo')}
/* v909: 動きのお試しは1.5秒ごとにくり返し再生する(窓を閉じる・動かない物に替えると止まる) */
let efRaf=0;function efLoop(){if(efRaf)return;const t0=performance.now();const f=()=>{const P=window.__efPv,o=$('ov'),g=o&&o._g;if(!P||!EFM[P.k]||!g){efRaf=0;return}
  try{stFlShow(g,g.a+((performance.now()-t0)/1000)%1.5)}catch(_){}efRaf=requestAnimationFrame(f)};efRaf=requestAnimationFrame(f)}
/* v1036: 長押しの窓=色の一覧と同じ形。1回タップ=画面に見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番。下に「〇〇の追加と削除」「保存して閉じる」 */
const efKS=['ef','efr','efn','efi','mo','mor','mon','moi','ox','oy','osc'];
function popEf(kd,bn,g){kd=kd==='mo'?'mo':'ef';bn=+bn>1?+bn:1;if(!g){const o=$('ov');g=o&&o._g||null}const D=EK[kd];const w=stPop(g,D.n+(bn>1?bn:''));w.dataset.kind='efl';w.classList.add('efPop');w.dataset.kd=kd;w.dataset.bn=bn;
  {const mo=new MutationObserver(()=>{if(!w.isConnected){mo.disconnect();/* 別の窓のお試しは消さない */if(window.__efPv&&window.__efPv.w===w)window.__efPv=null;if(window.__efReg&&window.__efReg.w===w)window.__efReg=null;try{showOv(pos)}catch(_){}}});mo.observe(document.body,{childList:true})}
  efLs(w,g,kd,bn)}
function efLs(w,g,kd,bn){stArOff();stClr(w);{const hx=w.querySelector('#t_syX');if(hx)hx.remove()}delete w.dataset.ed;window.__efPv=null;window.__efReg=null;w.redo=()=>efLs(w,g,kd,bn);sfGlCss();const D=EK[kd],E=efList(kd,bn);
  const rs=g?rowsOf(g):[];if(!w.ef0){w.ef0=rs.map(x=>[x,efKS.map(k=>x[k])]);{const i=g?efIdx(g,kd,bn):-1;w.cand=i>=0?E[i].id:g&&efOf(g,kd)?null:'_'}
    /* 決定しないで閉じた時は、見本で付けた物を元に戻す */const mo=new MutationObserver(()=>{if(!w.isConnected){mo.disconnect();if(!w.efOk){w.ef0.forEach(([x,a])=>efKS.forEach((k,j)=>{if(a[j]===undefined)delete x[k];else x[k]=a[j]}));try{TL.cache.clear()}catch(_){}try{save();showOv(pos)}catch(_){}}}});mo.observe(document.body,{childList:true})}
  if(w.cand&&w.cand!=='_'&&!E.some(z=>z.id===w.cand))w.cand=null;
  const hd=w.querySelector('b');hd.textContent=D.n+(bn>1?bn:'');hd.style.cssText='flex:1';
  const box=document.createElement('div');box.id='t_efL';w.body.appendChild(box);
  const prev=()=>{if(w.cand==='_')efApply(g,kd,bn,null);else if(w.cand)efApply(g,kd,bn,E.find(z=>z.id===w.cand));else w.ef0.forEach(([x,a])=>efKS.forEach((k,j)=>{if(a[j]===undefined)delete x[k];else x[k]=a[j]}));try{TL.cache.clear()}catch(_){}try{save();showOv(pos)}catch(_){}};
  const done=()=>{w.efOk=true;prev();w.remove();try{showOv(pos)}catch(_){}};
  const tapC=id=>{if(id===w.cand){done();const q=E.find(z=>z.id===id);showFn(q?D.n+'：'+efNmOf(q):D.n+'：無し');return}w.cand=id;try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}prev();efLs(w,g,kd,bn)};
  box.appendChild(lsHint('1回タップ=画面に見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番を変える（ボタンでは無し→上から順に回ります）'));
  {const on=w.cand==='_',r=stRow(on);r.classList.add('seRow','efRow');if(on)r.classList.add('seGlow');r.id='t_efNone';const nm=document.createElement('span');nm.textContent='無し';nm.style.cssText='flex:1;padding:8px 2px';r.append(nm);r.style.cursor='pointer';r.onclick=()=>tapC('_');box.appendChild(r)}
  E.forEach(p=>{const id=p.id,on=id===w.cand,r=stRow(on);r.classList.add('seRow','efRow');if(on)r.classList.add('seGlow');r.dataset.lid=id;r.dataset.k=p.k;
    const nm=document.createElement('span');nm.className='efN';nm.textContent=efNmOf(p);nm.style.cssText='flex:1;padding:8px 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    const sb=document.createElement('span');sb.className='efSub';sb.textContent=efRN(p.r)+(p.op<100?'・'+p.op+'%':'')+(p.ps?' 📍':'');sb.style.cssText='flex:none;font-size:12px;color:var(--muted)';r.append(nm,sb);r.style.cursor='pointer';
    r._ed=()=>{w.cand=id;prev();efEd(w,g,kd,bn,id)};lpRow(r,box,()=>tapC(id),r._ed,tg=>{if(tg!=null){const b=E.filter(z=>z.id!==id),me=E.find(z=>z.id===id);tg=Math.max(0,Math.min(b.length,tg));b.splice(tg,0,me);efPut(b,kd,bn);showFn('順番を変えました')}efLs(w,g,kd,bn)});
    if(w.addOn){const x=stBtn('削除',()=>ask('「'+efNmOf(p)+'」を削除しますか？\n（もう付けた字幕の見た目はそのままです）','削除する',()=>{efPut(E.filter(z=>z.id!==id),kd,bn);if(w.cand===id)w.cand=null;efLs(w,g,kd,bn)}),'font-size:13px;min-width:56px');x.className='efDel';r.appendChild(x)}
    box.appendChild(r)});
  if(w.addOn){const b2=stBtn('＋ '+D.n+'を追加',()=>efAdd(w,g,kd,bn),'width:100%;margin-top:6px');b2.id='t_efR';w.body.appendChild(b2)}
  const ab=stBtn(w.addOn?'閉じる':D.n+'の追加と削除',()=>{w.addOn=!w.addOn;efLs(w,g,kd,bn)},'');ab.id='t_efA1';
  const ft=w.foot(ab);const sv=ft.querySelector('#t_seSv');if(sv){sv.onclick=()=>{stArOff();done()};if(w.addOn){sv.style.display='none';ab.style.gridColumn='1 / -1'}}
  setTimeout(()=>{try{const e=box.querySelector('.seGlow');e&&e.scrollIntoView({block:'center'})}catch(_){}},60)}
/* 追加: 種類の一覧から選ぶ→そのまま調整へ */
function efAdd(w,g,kd,bn){stClr(w);const D=EK[kd];const hd=w.querySelector('b');hd.textContent=D.n+'を追加';hd.style.cssText='flex:1';
  if(!w.querySelector('#t_syX')){const hx=document.createElement('button');hx.type='button';hx.id='t_syX';hx.textContent='✕';hx.setAttribute('aria-label','閉じる');hx.style.width='40px';hx.onclick=()=>efLs(w,g,kd,bn);w.firstChild.appendChild(hx)}
  const box=document.createElement('div');box.id='t_efAdd';w.body.appendChild(box);box.appendChild(lsHint('追加する物をタップしてください'));
  D.ks().forEach(k=>{const r=stRow(false);r.classList.add('seRow');r.dataset.k=k;const nm=document.createElement('span');nm.textContent=EFD[k][0];nm.style.cssText='flex:1;padding:8px 2px';r.append(nm);r.style.cursor='pointer';
    r.onclick=()=>{const E=efList(kd,bn),x=efE1({id:efId(),k,r:efDefR(k)},0);E.push(x);efPut(E,kd,bn);w.addOn=false;w.cand=x.id;efApply(g,kd,bn,x);try{save();showOv(pos)}catch(_){}efEd(w,g,kd,bn,x.id);showFn('「'+EFD[k][0]+'」を追加しました')};box.appendChild(r)})}
/* 調整: 色の調整と同じ形(名前の欄・✕=保存しないで一覧へ・下に「保存して閉じる」)。範囲・不透明度(強さ)・位置と大きさ */
function efEd(w,g,kd,bn,id){const E=efList(kd,bn),P=E.find(z=>z.id===id);if(!P){efLs(w,g,kd,bn);return}stClr(w);w.dataset.ed=id;const D=EK[kd],X=JSON.parse(JSON.stringify(P));
  const hd=w.querySelector('b');hd.textContent=D.n+'の調整';hd.style.cssText='flex:1';
  {const o=w.querySelector('#t_syX');if(o)o.remove();const hx=document.createElement('button');hx.type='button';hx.id='t_syX';hx.textContent='✕';hx.setAttribute('aria-label','閉じる');hx.style.width='40px';hx.onclick=()=>{efLs(w,g,kd,bn)};w.firstChild.appendChild(hx)}
  const pv=()=>{window.__efPv={kd,k:X.k,r:X.r,op:efOp(X),w};try{showOv(pos)}catch(_){}efLoop()};
  const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:6px';const nmI=document.createElement('input');nmI.type='text';nmI.id='t_efNmIn';nmI.value=efNmOf(X);nmI.style.cssText='min-height:40px;font-size:15px;flex:1;min-width:0;box-sizing:border-box;padding:0 8px';r.appendChild(nmI);w.body.appendChild(r);
  const rg=document.createElement('div');rg.className='efRg';rg.style.cssText='display:flex;gap:4px;flex:1';
  const paint=()=>[...rg.children].forEach(b=>{const on=b.dataset.r===X.r;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.style.background=on?'var(--accent)':'';b.style.color=on?'#fff':''});
  EFR.filter(q=>!(MOK[X.k]&&q[0]==='v')).forEach(([rk,rn])=>{const b=stBtn(rn,()=>{X.r=rk;paint();pv()},'flex:1;font-size:13px;min-width:0;padding:6px 4px;min-height:40px');b.className='efR';b.dataset.r=rk;rg.appendChild(b)});paint();
  const r1=w.row('範囲',rg);w.body.appendChild(r1);
  const i=document.createElement('input');i.type='range';i.min=0;i.max=100;i.step=1;i.value=X.op;i.id='t_efOp';i.style.flex='1';const v=document.createElement('span');v.style.cssText='font-size:13px;min-width:44px;text-align:right';const sh=()=>{v.textContent=i.value+'%'};sh();
  i.oninput=()=>{X.op=+i.value;sh();pv()};const r2=w.row(kd==='mo'?'強さ':'不透明度',i,v);w.body.appendChild(r2);
  const pz=document.createElement('div');pz.className='efPs';pz.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0;font-size:12px;color:var(--muted)';
  const pdr=()=>{pz.innerHTML='';const pt=document.createElement('span');pt.style.flex='1';pt.textContent=X.ps?'📍 位置・大きさを登録済み（付ける度にこの位置になります）':'画面で字幕を動かす・大きさを変えると、この位置・大きさを登録します';pz.appendChild(pt);if(X.ps){const cl=stBtn('解除',()=>{delete X.ps;pdr()},'font-size:12px;min-height:32px;padding:4px 10px');cl.id='t_efPsX';pz.appendChild(cl)}};pdr();w.body.appendChild(pz);
  /* v914: 開いている間に画面で字幕を動かす・大きさを変えると、その位置・大きさを登録 */window.__efReg=q=>{if(!w.isConnected||w.dataset.ed!==id)return;X.ps={ox:+(+q.ox).toFixed(4),oy:+(+q.oy).toFixed(4),sc:+(+q.sc).toFixed(3)};pdr();showFn('位置・大きさを登録しました')};window.__efReg.w=w;
  pv();
  const sv2=stBtn('保存して閉じる',()=>{const n=nmI.value.trim().slice(0,30);if(n&&n!==EFD[X.k][0])X.n=n;else delete X.n;const L=efList(kd,bn),j=L.findIndex(z=>z.id===id);if(j>=0){L[j]=efE1(X,j);efPut(L,kd,bn);if(w.cand===id){efApply(g,kd,bn,L[j]);try{save()}catch(_){}}}efLs(w,g,kd,bn);showFn('保存しました')},'width:100%;min-height:48px;margin-top:8px');sv2.id='t_efSv';sv2.className='tbig';w.appendChild(sv2)}
/* v1036: 字幕テンプレートの詳細設定のフィルター/エフェクト=1つだけ選ぶ。行のタップ=選ぶ(もう一度で外す)。選んだ行の下に範囲・不透明度 */
function efOne(host,kd,k,onPick){const box=document.createElement('div');box.id=(kd==='mo'?'t_sbDtMo':'t_sbDtEf')+'L';host.appendChild(box);
  const get=()=>dtOne(stAll()[k],kd),put=x=>{const o=stAll(),T=o[k];if(!T)return;if(x){const y={k:x.k,r:x.r,op:x.op};if(x.ps)y.ps={...x.ps};T['dl'+kd]=y}else delete T['dl'+kd];stSave(o)};
  const pv=x=>{window.__efPv=x?{kd,k:x.k,r:x.r,op:efOp(x)}:null;try{showOv(pos)}catch(_){}efLoop()};
  const draw=()=>{box.innerHTML='';box.appendChild(lsHint('1つだけ選べます。このテンプレートで字幕を入れると最初から付きます（画面のボタンを押すと、ボタンの物に入れ替わります）'));const S=get();
    EK[kd].ks().forEach(kk=>{const on=!!S&&S.k===kk,r=stRow(on);r.classList.add('seRow','efRow');if(on)r.classList.add('seGlow');r.dataset.k=kk;r.style.flexWrap='wrap';const nm=document.createElement('span');nm.className='efN';nm.textContent=EFD[kk][0];nm.style.cssText='flex:1;padding:8px 2px';r.append(nm);r.style.cursor='pointer';
      r.addEventListener('click',e=>{if(e.target.closest('button,input'))return;if(on){put(null);pv(null)}else{const x=efE1({k:kk,r:efDefR(kk)},0);put(x);pv(x);if(onPick)onPick()}draw()});
      if(on){const rg=document.createElement('div');rg.className='efRg';rg.style.cssText='flex-basis:100%;display:flex;gap:4px';EFR.filter(q=>!(MOK[kk]&&q[0]==='v')).forEach(([rk,rn])=>{const b=stBtn(rn,()=>{S.r=rk;put(S);pv(S);draw()},'flex:1;font-size:13px;min-width:0;padding:6px 4px;min-height:38px');b.className='efR'+(S.r===rk?' on':'');b.dataset.r=rk;b.setAttribute('aria-pressed',String(S.r===rk));if(S.r===rk){b.style.background='var(--accent)';b.style.color='#fff'}rg.appendChild(b)});
        const op=document.createElement('div');op.className='efOp';op.style.cssText='flex-basis:100%;display:flex;align-items:center;gap:8px';const lb=document.createElement('span');lb.textContent=kd==='mo'?'強さ':'不透明度';lb.style.cssText='font-size:13px;flex:none';const i=document.createElement('input');i.type='range';i.min=0;i.max=100;i.step=1;i.value=S.op;i.id='t_efOp';i.style.flex='1';const v=document.createElement('span');v.style.cssText='font-size:13px;min-width:44px;text-align:right';v.textContent=S.op+'%';
        i.addEventListener('pointerdown',e=>e.stopPropagation());i.oninput=()=>{S.op=+i.value;v.textContent=i.value+'%';pv(S)};i.onchange=()=>put(S);op.append(lb,i,v);r.append(rg,op)}
      box.appendChild(r)})};draw()}
window.popEf=popEf;window.popMo=()=>popEf('mo');
function stFl(g,np){if(!g||g.bl)return null;const T=stAll()[STK(g)];const o={v:[],b:[],t:[]};const F=T&&T.fl?flNorm(T.fl):null;
  /* v905/v913: この字幕のエフェクト(見た目)とフィルター(動き)。窓でお試し中はそれを見せる */let cb=0,mo=null;{const P=np?null:window.__efPv,pk=P&&(P.kd||(MOK[P.k]?'mo':'ef'));['ef','mo'].forEach(kd=>{let E=null;if(P&&pk===kd){const op=P.op==null?1:P.op;E={f:efMix(efCss(P.k),op),r:P.r||'a',cb:P.k==='cine'?op:0,m:EFM[P.k]?{k:P.k,r:P.r||'a',op}:null}}else{const c=efOf(g,kd);E=c&&efGet(c.k,c.r,kd,g[EK[kd].f+'n'],g[EK[kd].f+'i'])}
    if(!E)return;if(E.m)mo={...E.m,ga:g.a};if(E.f){if(E.r!=='t')o.v.push(E.f);if(E.r!=='v'){o.b.push(E.f);o.t.push(E.f)}}if(E.cb&&E.r!=='t')cb=E.cb})}
  if(F&&F.on)F.L.forEach(l=>{if(!l.on)return;const f=flF(l);if(!f)return;const r=l.r||'a';if(r==='a'||r==='v')o.v.push(f);if(r==='a'||r==='t')o.b.push(f);if(r!=='v')o.t.push(f)});
  return o.v.length||o.b.length||o.t.length||cb||mo?{v:o.v.join(' '),b:o.b.join(' '),t:o.t.join(' '),cb,m:mo}:null}
window.bkFlNorm=flNorm;
/* 「編集」: □フィルター▼・太字の種類(選ぶとこの字幕は太の描き方) */
function subEdit(w,g,k){w.edK=k;window.__gsm=null;window.__gpo=null;/* v870: グループの見本は、グループの編集画面だけ */const P=()=>stAll()[k];if(!P()){subList(w,g);return}stClr(w);if(!w.snap)stSnap(w);stEnter(w,'s'+k);w.redo=()=>subEdit(w,g,k);/* v744 */const sv=()=>stSave(stAll()),up=()=>{sv();showOv(pos)},live=()=>showOv(pos);
  const hd=w.querySelector('b');hd.textContent='字幕：';hd.appendChild(stName(P().n,n=>{P().n=n;sv()}));hd.style.cssText='flex:1;display:flex;gap:2px;min-width:0;align-items:center';
  /* v952: ボタンの一覧から開いた時=SEの調整と同じ形(名前の欄・✕=保存しないで一覧へ) */const SF=w.dataset.kind==='sf';if(SF){w.dataset.ed=k;hd.textContent='字幕テンプレートの調整';hd.style.cssText='flex:1';
    if(!w.querySelector('#t_sfX')){const hx=document.createElement('button');hx.type='button';hx.id='t_sfX';hx.textContent='✕';hx.setAttribute('aria-label','閉じる');hx.style.width='40px';hx.onclick=()=>{stArOff();if(w.ent)stPut(w.ent);w.ent=null;w.entK=null;w.sfNm=null;sfList(w,g)};w.firstChild.appendChild(hx)}
    const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:6px';const nmI=document.createElement('input');nmI.type='text';nmI.id='t_sfNmIn';nmI.value=w.sfNm!=null&&w.sfNmK===k?w.sfNm:P().n;nmI.style.cssText='min-height:40px;font-size:15px;flex:1;min-width:0;box-sizing:border-box;padding:0 8px';nmI.oninput=()=>{w.sfNm=nmI.value;w.sfNmK=k};r.appendChild(nmI);w.body.appendChild(r)}
  const FL=()=>{const t=P();t.fl=flNorm(t.fl);return t.fl};
  const sec=(lb,id2,get,set)=>{const h=document.createElement('div');h.className='sh';h.id=id2+'T';h.setAttribute('role','button');let c=null;
    if(get){c=document.createElement('input');c.type='checkbox';c.id=id2;c.checked=!!get();c.setAttribute('aria-label',lb+'を使う')}const t=document.createElement('span');t.textContent=lb;const ar=document.createElement('i');ar.className='ar';
    const bd=document.createElement('div');bd.id=id2+'B';bd.className='sb';bd.hidden=true;const pa=()=>{h.classList.toggle('op',!bd.hidden);ar.textContent=bd.hidden?'▸':'▾'};pa();
    h.onclick=e=>{if(e.target===c)return;bd.hidden=!bd.hidden;pa()};if(c){c.onclick=e=>e.stopPropagation();c.onchange=()=>{set(c.checked);if(c.checked&&bd.hidden){bd.hidden=false;pa()}up()}}
    if(c)h.append(c,t,ar);else h.append(t,ar);w.body.append(h,bd);return bd};
  /* v744: SE・縦横(位置)・スタイル(＋フォント)をこの窓の中で開いて決める。中身は今までの一覧(seBody・stList・styList・fontBody)をそのまま使う */
  const px=(bd,kind,fill)=>{const d=document.createElement('div');d.className='stPx';d.dataset.kind=kind;const hb=document.createElement('b');hb.hidden=true;d.appendChild(hb);d.body=document.createElement('div');d.appendChild(d.body);d.k0=k;
    d.row=(lb,...els)=>{const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent=lb;r.append(l,...els);d.body.appendChild(r);return r};d.rng=w.rng;
    d.foot=(...bs)=>{const f=document.createElement('div');f.className='ft';f.style.cssText='display:grid;gap:6px;margin-top:6px;grid-template-columns:'+bs.map(()=>'1fr').join(' ');f.append(...bs);d.appendChild(f);return f};
    d.remove=()=>{};bd.appendChild(d);fill(d)};
  const lazy=(bd,kind,fill)=>{const h=bd.previousSibling;h.addEventListener('click',()=>{if(!bd.hidden&&!bd._f){bd._f=1;px(bd,kind,fill)}})};
  /* v924: SEは画面のSE1〜3の長タップで設定するので、ここからは外した */
  /* v753: 「縦横」=縦書きか横書きを選ぶだけ(あとから画面の横↔縦ボタンで変えられる)。選ぶとこのテンプレートの字幕はそれに揃う */
  {const vb=sec('縦横','t_sbVt'),tb=document.createElement('div');tb.id='t_sbVtB2';tb.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0';
    const pa=()=>[...tb.children].forEach(b=>{const on=(P().vt==='v'?'v':'h')===b.dataset.v;b.setAttribute('aria-pressed',on);b.style.background=on?'var(--accent)':'';b.style.color=on?'var(--accent-fg,#fff)':'';b.style.borderColor=on?'var(--accent)':''});
    [['h','横書き'],['v','縦書き']].forEach(([v,n])=>{const b=stBtn(n,()=>{P().vt=v;sv();(cur&&cur.list||[]).forEach(x=>{if(!x.gap&&STK(x)===k)delete x.vt});save();drawResults();live();pa()},'min-height:44px');b.dataset.v=v;tb.appendChild(b)});pa();vb.appendChild(tb);/* v925: 縦横は画面の横↔縦ボタンで決めるので、ここには出さない(前の設定はそのまま効く) */vb.style.display='none';if(vb.previousSibling)vb.previousSibling.style.display='none'}
  /* v984: 「詳細設定」= このテンプレート専用の スタイル・テクスチャ・フィルター・エフェクト(□使う＋中身はボタンの調整窓と同じ部品)・縦横・SE。付けた時に最初から入る。もう置いてある字幕は変えない */
  {const db=sec('詳細設定','t_sbDt'),DT=()=>{const t=P();if(!t.dt||typeof t.dt!=='object')t.dt={};dtMig(t);return t.dt},clean=()=>{const t=P();if(t.dt&&!Object.keys(t.dt).length)delete t.dt};
    const note=document.createElement('div');note.style.cssText='font-size:12px;color:var(--muted);margin:4px 0';note.textContent='このテンプレートを付けた時に最初から入ります。画面のボタンを押すと、その項目はボタンの物に切り替わります（重ねません）。';db.appendChild(note);
    const pvOff=()=>{window.__dtPv=null;try{showOv(pos)}catch(_){}};
    {const mo=new MutationObserver(()=>{if(!db.isConnected){mo.disconnect();if(window.__dtPv)pvOff()}});mo.observe(document.body,{childList:true,subtree:true})}
    /* 中のアコーディオン(□使う・見出しで開く/閉じる。見た目は共通の .sh/.sb) */
    const sub=(lb,id2,get,set,open)=>{const h=document.createElement('div');h.className='sh';h.id=id2+'T';h.setAttribute('role','button');h.style.marginLeft='8px';
      const c=document.createElement('input');c.type='checkbox';c.id=id2;c.checked=!!get();c.setAttribute('aria-label',lb+'を使う');const t=document.createElement('span');t.textContent=lb;const ar=document.createElement('i');ar.className='ar';
      const bd=document.createElement('div');bd.id=id2+'B';bd.className='sb';bd.hidden=true;bd.style.marginLeft='8px';const pa=()=>{h.classList.toggle('op',!bd.hidden);ar.textContent=bd.hidden?'▸':'▾';open(!bd.hidden,bd)};
      h.onclick=e=>{if(e.target===c)return;bd.hidden=!bd.hidden;pa()};c.onclick=e=>e.stopPropagation();c.onchange=()=>{set(c.checked);clean();sv();if(c.checked&&bd.hidden){bd.hidden=false;pa()}dtLive()};
      h.append(c,t,ar);db.append(h,bd);ar.textContent='▸';return bd};
    const dtLive=()=>{try{showOv(pos)}catch(_){}};
    /* ボタンの調整窓と同じ中身を、窓の代わりの入れ物 d に描く */
    const box=(bd,kind,fill)=>{bd.innerHTML='';const d=document.createElement('div');d.className='stPx';d.dataset.kind=kind;d.dtOwn=1;const hb=document.createElement('b');hb.hidden=true;d.appendChild(hb);d.body=document.createElement('div');d.appendChild(d.body);d.k0=k;
      d.row=(lb,...els)=>{const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent=lb;r.append(l,...els);return r};d.rng=w.rng;d.remove=()=>{};bd.appendChild(d);fill(d)};
    const closeAll=keep=>{window.__efPv=null;window.__efReg=null;cA(keep)},cA=keep=>[...db.querySelectorAll(':scope>.sb')].forEach(b=>{if(b!==keep&&!b.hidden){b.hidden=true;const h=b.previousSibling;h.classList.remove('op');const a=h.querySelector('.ar');if(a)a.textContent='▸'}});
    const fill=()=>{[...db.children].forEach(c=>{if(c!==note)c.remove()});const T0=P();
      sub('スタイル','t_sbDtSy',()=>DT().sy===DTO,v=>{const T=P();if(v){if(!Array.isArray(T.sty9)||!T.sty9.length)T.sty9=[{id:DTO,n:'テンプレートのスタイル',...STYD}];DT().sy=DTO}else delete DT().sy},(op,bd)=>{if(op){closeAll(bd);const T=P();if(!Array.isArray(T.sty9)||!T.sty9.length){T.sty9=[{id:DTO,n:'テンプレートのスタイル',...STYD}];sv()}window.__dtPv={k,sy:1};box(bd,'dts',d=>{d.syn=9;styEdit(d,g,DTO)});dtLive()}else if(window.__dtPv&&window.__dtPv.sy)pvOff()});
      sub('テクスチャ','t_sbDtTx',()=>DT().txr===DTO,v=>{const T=P();if(v){if(!T.dtx)T.dtx={...txNew(TXT[0].k),id:DTO};DT().txr=DTO}else delete DT().txr},(op,bd)=>{if(op){closeAll(bd);const T=P();if(!T.dtx){T.dtx={...txNew(TXT[0].k),id:DTO};sv()}window.__dtPv={k,tx:1};box(bd,'dtx',d=>txEdit(d,g,DTO));dtLive()}else if(window.__dtPv&&window.__dtPv.tx)pvOff()});
      [['ef','フィルター','t_sbDtEf'],['mo','エフェクト','t_sbDtMo']].forEach(([kd,nm,id2])=>sub(nm,id2,()=>!!DT()[kd],v=>{if(v)DT()[kd]=1;else delete DT()[kd]},(op,bd)=>{if(op){closeAll(bd);if(window.__dtPv)pvOff();bd.innerHTML='';
        efOne(bd,kd,k,()=>{DT()[kd]=1;sv();const c=document.getElementById(id2);if(c)c.checked=true})}else{window.__efPv=null;window.__efReg=null;dtLive()}}));
      const row=(lb,id2,opts,get,set)=>{const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin:6px 0 6px 8px';const l=document.createElement('span');l.textContent=lb;l.style.cssText='flex:none;min-width:72px;font-size:14px';
        const se=document.createElement('select');se.id=id2;se.style.cssText='flex:1;min-width:0;min-height:44px;font-size:15px';[['','なし'],...opts].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;se.appendChild(o)});
        const v0=get()||'';if(v0&&!opts.some(o=>o[0]===v0)){const o=document.createElement('option');o.value=v0;o.textContent='（一覧から消えた物）';se.appendChild(o)}se.value=v0;se.onchange=()=>{set(se.value);clean();sv()};r.append(l,se);db.appendChild(r);return se};
      row('縦横','t_sbDtVt',[['h','横書き'],['v','縦書き']],()=>P().vt,v=>{if(v)P().vt=v;else delete P().vt});
      {const o=[],ids=[];for(let n=1;n<=3;n++)seLs(seF(n)).ids.forEach(id=>{if(!ids.includes(id))ids.push(id)});SE.forEach(z=>{if(!ids.includes(z.id))ids.push(z.id)});ids.map(seById).filter(Boolean).forEach(z=>o.push([z.id,z.n||'SE']));
        row('SE','t_sbDtSe',o,()=>DT().se,v=>{if(v)DT().se=v;else delete DT().se})}};
    db.previousSibling.addEventListener('click',()=>{if(!db.hidden)fill();else{if(window.__dtPv)pvOff();window.__efPv=null;window.__efReg=null}});}
  /* v753: 「位置」=画面で字幕を指で動かして「決定」。このテンプレートの字幕は登録した位置に出る。開いている間は文字以外を暗くする */
  /* v875: 「位置」=1行(普通の字幕)と2〜5行(グループで使う時)を切り替えて、それぞれ 位置・大きさ・縦横・揃え・自動サイズ・間隔・余白 を決める。位置と大きさは再生画面で指で動かして「決定」 */
  {const pb=sec('位置','t_sbPo'),hd=pb.previousSibling,dim=()=>document.body.classList.toggle('stPosOn',!pb.hidden&&pb.isConnected);hd.addEventListener('click',()=>{dim();live()});let N=1;
    const ms=document.createElement('p');ms.id='t_sbPoM';ms.style.cssText='margin:6px 0;font-size:14px';
    const rl=document.createElement('div');rl.id='t_sbGl';rl.style.cssText='display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:6px 0';
    const ms2=document.createElement('div');ms2.style.cssText='font-size:12px;color:var(--muted);margin:4px 0';
    const cb=document.createElement('div');cb.id='t_sbGlC';
    const ctl=()=>{cb.innerHTML='';const D=(window.__gsm||window.__gpo||{set:{}}).set,lv=()=>showOv(pos);
      const sg=(id2,opts,get,set,ico)=>{const r=document.createElement('div');r.id=id2;r.style.cssText='display:grid;grid-template-columns:repeat('+opts.length+',1fr);gap:6px;margin:6px 0';const pt=()=>[...r.children].forEach(b=>{const on=b.dataset.v===get();b.setAttribute('aria-pressed',on?'true':'false');b.style.background=on?'color-mix(in srgb,var(--accent) 30%,transparent)':''});opts.forEach(([v,t])=>{const b=stBtn('',()=>{set(v);pt();lv()},'display:flex;align-items:center;justify-content:center;gap:4px');b.dataset.v=v;if(ico){b.innerHTML=stIco(ico,v);b.setAttribute('aria-label',t)}else b.textContent=t;r.appendChild(b)});pt();cb.appendChild(r)};
      const rw=(lb,i)=>{const r=document.createElement('div');r.className='r';r.style.cssText='display:flex;align-items:center;gap:6px;margin:6px 0';const l=document.createElement('span');l.textContent=lb;l.style.cssText='flex:none;font-size:14px;min-width:64px';r.append(l,i,i._o);cb.appendChild(r)};
      {const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:8px;min-height:40px';const c=document.createElement('input');c.type='checkbox';c.id='t_sbGlFit';c.checked=D.fit!==false;c.style.cssText='width:22px;height:22px';c.onchange=()=>{D.fit=c.checked;lv()};l.append(c,document.createTextNode('自動でサイズを変える'));cb.appendChild(l)}
      sg('t_sbGlVt',[['v','縦文字'],['h','横文字']],()=>D.vt||'',v=>{D.vt=v});
      sg('t_sbGlHa',[['l','左揃え'],['c','中央揃え'],['r','右揃え']],()=>D.ha||'c',v=>{D.ha=v},'h');
      sg('t_sbGlVa',[['t','上揃え'],['c','中央揃え'],['b','下揃え']],()=>D.va||'c',v=>{D.va=v},'v');
      const ls=w.rng(-20,100,Math.round((D.lsp||0)*100),v=>v+'%');ls.id='t_sbGlLs';ls.oninput=()=>{D.lsp=+ls.value/100;lv()};rw('文字の間隔',ls);
      const lh=w.rng(50,250,Math.round((D.lhm||1)*100),v=>v+'%');lh.id='t_sbGlLh';lh.oninput=()=>{D.lhm=+lh.value/100;lv()};rw('行の間隔',lh);
      {const AW=1920,AH=1080,MX={t:AH,b:AH,l:AW,r:AW};const box=()=>{stArOff();const r=D.ar,pl=$('pl');if(!r||!pl)return;const a=document.createElement('div');a.id='t_stAr';a.style.cssText='position:absolute;inset:0;z-index:6;pointer-events:none';const bx=document.createElement('div');bx.style.cssText='position:absolute;border:2px dashed #ffd23f;box-shadow:0 0 0 9999px rgba(0,0,0,.35);left:'+r.l*100+'%;top:'+r.t*100+'%;width:'+(r.r-r.l)*100+'%;height:'+(r.b-r.t)*100+'%';a.appendChild(bx);pl.appendChild(a)};
        const cv=()=>{const r=D.ar;return r?{t:Math.round(r.t*AH),b:Math.round((1-r.b)*AH),l:Math.round(r.l*AW),r:Math.round((1-r.r)*AW)}:{t:0,b:0,l:0,r:0}};
        const st=(k,v)=>{const o=cv(),op={t:'b',b:'t',l:'r',r:'l'}[k];o[k]=Math.max(0,Math.min(v,Math.round(MX[k]*.9)-o[op]));if(!o.t&&!o.b&&!o.l&&!o.r)D.ar=null;else D.ar={l:+(o.l/AW).toFixed(4),t:+(o.t/AH).toFixed(4),r:+(1-o.r/AW).toFixed(4),b:+(1-o.b/AH).toFixed(4)};return o[k]};
        const h=document.createElement('div');h.style.cssText='margin-top:8px;font-size:13px';h.textContent='余白（px・1920×1080で数えた大きさ。全部0で余白なし）';cb.appendChild(h);
        [['上','t'],['下','b'],['左','l'],['右','r']].forEach(([lb,k])=>{const i=w.rng(0,Math.round(MX[k]*.9),cv()[k],v=>v+'px');i.id='t_sbGlAr'+k.toUpperCase();i.step=2;i.oninput=()=>{const v=st(k,+i.value);if(v!==+i.value)i.value=v;if(i._o)i._o.textContent=v+'px';box();lv()};rw(lb,i)});box()}};
    const ent=()=>{const T=P();return N===1?(T.pos.find(z=>z.id==='pT')||null):((T.gl||{})[N]||null)};
    const ld=()=>{const e=ent(),D=e?{vt:e.vt,ha:e.ha,va:e.va,lsp:e.lsp,lhm:e.lhm,fit:e.fit,ar:e.ar?{...e.ar}:null}:{};
      if(N===1){window.__gsm=null;window.__gpo={k,set:D}}else{window.__gpo=null;const rows=Array.from({length:N},(_,i)=>({a:i,b:i+1,t:'サンプル'+(i+1),grp:'__gsm',sp:k,spm:true,_gsm:1,ox:e?e.x:0,oy:e?e.y:0,osc:e?e.s:1}));window.__gsm={g:rows[0],rows,set:D}}
      [...rl.children].forEach(b=>{const on=+b.dataset.n===N;b.setAttribute('aria-pressed',on);b.style.background=on?'var(--accent)':'';b.style.color=on?'var(--accent-fg,#fff)':'';b.style.borderColor=on?'var(--accent)':''});
      ms.textContent=N===1?(P().af==='0'?'位置と大きさを調整して決定ボタンを押してください。（指1本で移動・2本指で大きさ）':'位置を調整して決定ボタンを押してください。（指1本で移動。大きさは自動で変わります）'):'グループで'+N+'行の時の配置です。再生画面の見本を動かして決定ボタンを押してください。（指1本で移動・2本指で大きさ）';
      ms2.textContent=e?'登録済みです':(N===1?'まだ登録していません。元の位置で出ます':'まだ登録していません。1行の位置で出ます');window.__gsm&&(window.__gsm.set=D);window.__gpo&&(window.__gpo.set=D);ctl();live()};
    [1,2,3,4,5].forEach(n=>{const b=stBtn(n+'行',()=>{N=n;ld()},'min-height:44px');b.dataset.n=n;rl.appendChild(b)});
    const ft=document.createElement('div');ft.style.cssText='display:grid;grid-template-columns:1fr 2fr;gap:6px;margin:6px 0';
    const rs=stBtn('元に戻す',()=>{const o=stAll(),T=o[k];if(N===1){T.pos=T.pos.filter(z=>z.id!=='pT');if(T.dpz==='pT')delete T.dpz;stSave(o);(cur&&cur.list||[]).forEach(x=>{if(!x.gap&&STK(x)===k){if(x.pz==='pT')delete x.pz;stPosClr(x)}})}else{if(T.gl){delete T.gl[N];if(!Object.keys(T.gl).length)delete T.gl}stSave(o)}save();drawResults();ld();showFn(N+'行の配置を元に戻しました')},'min-height:44px');rs.id='t_sbPoR';
    const ok=stBtn('決定',()=>{const o=stAll(),T=o[k],D=(N===1?window.__gpo:window.__gsm)||{},S=D.set||{},g0=N===1?g:window.__gsm&&window.__gsm.g;if(!g0)return;
      const E={x:+(g0.ox||0).toFixed(4),y:+(g0.oy||0).toFixed(4),s:+(g0.osc||1).toFixed(3)};if(S.vt)E.vt=S.vt;if(S.fit===false)E.fit=false;if(S.ha&&S.ha!=='c')E.ha=S.ha;if(S.va&&S.va!=='c')E.va=S.va;if(S.lsp)E.lsp=S.lsp;if(S.lhm&&S.lhm!==1)E.lhm=S.lhm;if(S.ar)E.ar=S.ar;
      if(N===1){const p={id:'pT',n:'位置',fit:true,ha:'c',va:'c',lsp:0,lhm:1,ar:null,...E};T.pos=T.pos.filter(z=>z.id!=='pT');T.pos.push(p);T.dpz='pT';stSave(o);(cur&&cur.list||[]).forEach(x=>{if(!x.gap&&STK(x)===k)stPz(x,p)})}
      else{T.gl=T.gl&&typeof T.gl==='object'?T.gl:{};T.gl[N]=E;stSave(o)}save();drawResults();ld();showFn(N+'行の配置を登録しました')},'min-height:44px');ok.id='t_sbPoOk';ok.className='tbig';
    ft.append(rs,ok);pb.append(ms,rl,ms2,cb,ft);ld();/* v927: 位置は再生画面で動かして「設定保存」で保存するので、ここには出さない(前の設定はそのまま効く) */pb.style.display='none';hd.style.display='none'}
  /* v924: スタイルは画面のスタイルボタンの長タップで設定するので、ここからは外した */
  {const fo=sec('フォント','t_sbFo');lazy(fo,'font',d=>fontBody(d,g))}/* v747: 字下げ(はみ出してズレていた)をやめ、他の行と揃える */
  /* v747: 文字数・改行(自動字幕・ナレーションで作る時に「デフォルト」のテンプレートの設定を使う)。mc=1行の文字数・lb='2'=2行まで(1つの字幕の中で改行) */
  /* v926: 文字数・改行は字幕生成の時に決める(テンプレートごとには持たない)。ここは「自動で文字の大きさ」だけ */
  if(!P().bk&&!P().g){const mb=sec('自動で文字の大きさ','t_sbMc');
    /* v748: 自動で文字の大きさを変える する/しない(af='0'=しない) */{const l2=document.createElement('div');l2.style.cssText='font-size:14px;margin:8px 0 2px';l2.textContent='自動で文字の大きさを変える';mb.appendChild(l2);
     const t2=document.createElement('div');t2.id='t_sbAf';t2.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0 6px';
     const p2=()=>[...t2.children].forEach(b=>{const on=(P().af==='0'?'0':'1')===b.dataset.v;b.setAttribute('aria-pressed',on);b.style.background=on?'var(--accent)':'';b.style.color=on?'var(--accent-fg,#fff)':'';b.style.borderColor=on?'var(--accent)':''});
     [['1','する'],['0','しない']].forEach(([k2,n])=>{const b=stBtn(n,()=>{if(k2==='0')P().af='0';else delete P().af;up();p2()},'font-size:14px;min-height:44px');b.dataset.v=k2;t2.appendChild(b)});p2();mb.appendChild(t2)}
    }
  const fb=sec('フィルター','t_sbFl',()=>FL().on,v=>{const F=FL();F.on=v?1:0;if(v&&!F.L.length){F.L.push({...FLL});flL()}});
  /* v709: □範囲1 □範囲2 …「＋追加」。各範囲=適用先＋動画インスペクタと同じ項目 */
  const flBox=document.createElement('div');flBox.id='t_sbFlL';fb.appendChild(flBox);const flOp=new Set([0]);
  const flL=()=>{flBox.innerHTML='';const F=FL();F.L.forEach((l,i)=>{
    const h=document.createElement('div');h.className='sh';h.id='t_sbFl'+i+'T';h.setAttribute('role','button');const c=document.createElement('input');c.type='checkbox';c.id='t_sbFl'+i;c.checked=!!l.on;c.setAttribute('aria-label','範囲'+(i+1)+'を使う');
    const t=document.createElement('span');t.textContent='範囲'+(i+1);t.style.flex='1';const ar=document.createElement('i');ar.className='ar';
    const x=stBtn('削除',e=>{e.stopPropagation();F.L.splice(i,1);flOp.clear();up();flL()},'font-size:13px;min-width:52px');x.id='t_sbFl'+i+'D';
    const bd=document.createElement('div');bd.id='t_sbFl'+i+'B';bd.className='sb';bd.hidden=!flOp.has(i);const pa=()=>{h.classList.toggle('op',!bd.hidden);ar.textContent=bd.hidden?'▸':'▾'};pa();
    h.onclick=e=>{if(e.target===c||e.target===x)return;bd.hidden=!bd.hidden;if(bd.hidden)flOp.delete(i);else flOp.add(i);pa()};c.onclick=e=>e.stopPropagation();c.onchange=()=>{l.on=c.checked?1:0;up()};
    h.append(c,t,x,ar);flBox.append(h,bd);
    const rr=document.createElement('div');rr.id='t_sbFl'+i+'R';rr.className='tabs';const pr=()=>[...rr.children].forEach(b=>{const on=b.dataset.r===l.r;b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('on',on)});
    FLR.forEach(([v,tt])=>{const b=stBtn(tt,()=>{l.r=v;pr();up()},'font-size:13px;padding:2px 4px');b.dataset.r=v;rr.appendChild(b)});pr();bd.appendChild(w.row('適用先'));bd.appendChild(rr);
    const rg=(lb,key,mn,mx,fz)=>{const inp=w.rng(mn,mx,Math.round(+l[key]||0),fz);inp.id='t_sbFl'+i+key;inp.oninput=()=>{l[key]=+inp.value;live()};inp.onchange=sv;bd.appendChild(w.row(lb,inp,inp._o))};
    const sg=x=>(x>0?'+':'')+Math.round(x);rg('明るさ','br',-100,100,sg);rg('コントラスト','ct',-100,100,sg);rg('彩度','sa',-100,100,sg);rg('色温度','tp',-100,100,sg);rg('シャープ','sh',0,100,v=>v);rg('不透明度','op',0,100,v=>v);
    const pg=document.createElement('div');pg.id='t_sbFl'+i+'P';pg.className='tabs';pg.style.flexWrap='wrap';const pp=()=>[...pg.children].forEach((b,k)=>{const on=k===(+l.fx||0);b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('on',on)});
    (window.bkFXP||[]).forEach(([n],k)=>{const b=stBtn(n,()=>{l.fx=k;pp();up()},'font-size:13px;padding:2px 4px');b.dataset.fx=k;pg.appendChild(b)});pp();bd.appendChild(w.row('フィルター'));bd.appendChild(pg)});
    const ad=stBtn('＋追加',()=>{F.L.push({...FLL});flOp.add(F.L.length-1);if(!F.on){F.on=1;const c=document.getElementById('t_sbFl');if(c)c.checked=true}up();flL()},'width:100%;margin-top:6px');ad.id='t_sbFlAdd';flBox.appendChild(ad)};
  flL();/* v924: フィルターは画面のフィルター・エフェクトボタンで付けるので、ここには出さない(前に入れた設定はそのまま効く) */fb.style.display='none';if(fb.previousSibling)fb.previousSibling.style.display='none';
  /* v567: □箇条書きパネル▼(「太」の枠と同じ。見出し＋箇条書き)。枠=今の4種類か読み込んだ画像(四隅を保って伸ばす) */
  const LPo=()=>{const t=P();if(!t.lp||typeof t.lp!=='object')t.lp={...LPD};Object.keys(LPD).forEach(q=>{if(t.lp[q]===undefined)t.lp[q]=LPD[q]});return t.lp};
  const lb=sec('箇条書きパネル','t_sbLp',()=>LPo().on,v=>{LPo().on=v?1:0;rowsOf(g).forEach(x=>delete x.fr)});
  {const gr=document.createElement('div');gr.id='t_sbLpL';gr.style.cssText='display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:4px 0';const ib=document.createElement('div');ib.id='t_sbLpI';
   const fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.id='t_sbLpF';fi.hidden=true;
   fi.onchange=async()=>{const f=fi.files&&fi.files[0];fi.value='';if(!f)return;const k=await lpAdd(f);if(!k){showFn('画像を読み込めませんでした');return}const q=LPo();q.ex='i';q.img=k;up();pk();showFn('画像を追加しました')};
   /* v568: 1行=「パネル名」「編集」(自分で作ったものは「削除」も)。初めからある4種類・画像の「編集」=写しを作って専用ページへ */
   const pk=()=>{gr.innerHTML='';gr.style.cssText='display:flex;flex-direction:column;gap:4px;margin:4px 0';const q=LPo();
     const row=(lb0,on,sel,ed,del,ds)=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:4px';const b=stBtn(lb0,()=>{sel();up();pk()},'flex:1;min-width:0;font-size:13px;padding:2px 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left');Object.assign(b.dataset,ds);b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('on',on);
       const e=stBtn('編集',ed,'font-size:13px;min-width:52px');e.className='cpE';r.append(b,e);if(del){const x=stBtn('削除',del,'font-size:13px;min-width:52px');x.className='cpD';r.appendChild(x)}gr.appendChild(r)};
     const mk=(base,n)=>{const o=stAll(),c={...CPD,...base,id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,4)};let i=1,nm=n+'（コピー）';while(o.cp.some(z=>z.n===nm))nm=n+'（コピー'+(++i)+'）';c.n=nm;o.cp.push(c);q.ex='c';q.cp=c.id;stSave(o);showOv(pos);cpPage(c.id,()=>{pk();showOv(pos)})};
     EXN.forEach((n,i)=>row(n,q.ex!=='i'&&q.ex!=='c'&&(+q.ex|0)===i,()=>{q.ex=i},()=>mk(CPP[i],n),null,{ex:i}));
     LPL.forEach(m=>row('🖼 '+m.n,q.ex==='i'&&q.img===m.k,()=>{q.ex='i';q.img=m.k},()=>mk({ot:'i',oimg:m.k,osl:q.sl,obw:q.bw,tc:q.c,hc:q.c,mkc:q.c,hlc:q.c},m.n),null,{img:m.k}));
     stAll().cp.forEach(c=>row('✎ '+c.n,q.ex==='c'&&q.cp===c.id,()=>{q.ex='c';q.cp=c.id},()=>cpPage(c.id,()=>{pk();showOv(pos)}),
       ()=>ask('「'+c.n+'」を削除しますか？（使っている字幕テンプレートは「'+EXN[0]+'」に戻ります）','削除する',()=>{const o=stAll();o.cp=o.cp.filter(z=>z.id!==c.id);o.ord.forEach(id=>{const l=o[id].lp;if(l&&l.ex==='c'&&l.cp===c.id){l.ex=0;delete l.cp}});stSave(o);showOv(pos);pk()}),{cp:c.id}));
     const ad=stBtn('＋ 画像を追加',()=>fi.click(),'font-size:13px;padding:2px');ad.id='t_sbLpA';gr.appendChild(ad);
     ib.hidden=!(q.ex==='i'&&lpUrl(q.img))};
   lb.append(gr,fi,ib);
   const rg2=(lb2,key,mn,mx,f,id2)=>{const i=w.rng(mn,mx,Math.round(+LPo()[key]||0),f);i.id=id2;i.oninput=()=>{LPo()[key]=+i.value;live()};i.onchange=sv;ib.appendChild(w.row(lb2,i,i._o))};
   rg2('角の大きさ','sl',5,45,v=>v+'%','t_sbLpSl');rg2('枠の太さ','bw',2,40,v=>(v/10).toFixed(1),'t_sbLpBw');
   {const r=w.row('文字の色');r.style.gap='4px';const bs=[];const pc=()=>bs.forEach(b=>b.style.outline=b.dataset.c===LPo().c?'3px solid var(--accent)':'none');
    COLS.forEach(([n,c])=>{const b=document.createElement('button');b.type='button';b.dataset.c=c;b.setAttribute('aria-label',n);b.style.cssText='width:26px;height:26px;flex:none;padding:0;border-radius:50%;border:2px solid var(--line);background:'+c;b.onclick=()=>{LPo().c=c;pc();up()};bs.push(b);r.appendChild(b)});pc();ib.appendChild(r)}
   {const x=stBtn('この画像を一覧から削除',()=>{const q=LPo(),m=LPL.find(z=>z.k===q.img);if(!m)return;ask('「'+m.n+'」を削除しますか？（使っている字幕テンプレートは「'+EXN[0]+'」に戻ります）','削除する',async()=>{await lpDel(m.k);up();pk()})},'width:100%;margin-top:4px;font-size:13px');x.id='t_sbLpD';ib.appendChild(x)}
   pk()}
  if(SF){const sv2=stBtn('保存して閉じる',()=>{stArOff();const n=(w.sfNm!=null&&w.sfNmK===k?w.sfNm:P().n).trim().slice(0,30);if(n)P().n=n;w.sfNm=null;stSave(stAll());try{save()}catch(_){}const e=w.ent;if(e&&e.uh&&UH.length>e.uh+1)UH.splice(e.uh,UH.length-e.uh-1);w.ent=null;w.entK=null;try{tzDraw()}catch(_){}sfList(w,g);showFn('保存しました')},'width:100%;min-height:48px;margin-top:8px');sv2.id='t_sfSv';sv2.className='tbig';w.appendChild(sv2);return}
  stEdFoot(w,()=>subList(w,g),()=>{const q=P(),f0=(FONTS.find(f=>!f.u&&!f.file)||FONTS[0]).k;Object.keys(q).forEach(z=>{if(!['n','kd','bk','g','fd','pos','sty'].includes(z))delete q[z]});q.font=[f0]},()=>subEdit(w,g,k))}
const stClr=w=>{w.body.innerHTML='';[...w.children].forEach(c=>{if(c!==w.firstChild&&c!==w.body)c.remove()})};
/* v953: スタイル一覧をSE一覧と同じに。使用中が光る・1回タップ=画面の字幕をそのスタイルにして見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=iPhone風に並べ替え。一番下「スタイルの追加と削除」。「なし」は無し・字幕テンプレートごとの一覧のまま */
/* v956: 長押しして離した直後の「クリック」を1回だけ捨てる(窓の中身が変わって指の下が暗い幕になると、そのクリックで窓が閉じていた) */
function lpEat(){const h=e=>{e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();off()},off=()=>{document.removeEventListener('click',h,true);clearTimeout(t)},t=setTimeout(off,350);document.addEventListener('click',h,true)}
function lpRow(r,box,onTap,onEdit,onMove){let tm=0,x0=0,y0=0,lp=false,mv=false,pid=null,RS=[],di=0,tg=0,stp=0;const cl=()=>{clearTimeout(tm);tm=0};
  const shift=dy=>{const c=RS[di].r.top+RS[di].r.height/2+dy;let t=0;RS.forEach((q,j)=>{if(j!==di&&q.r.top+q.r.height/2<c)t++});tg=t;
    RS.forEach((q,j)=>{if(j===di)return;let m=0;if(di<tg&&j>di&&j<=tg)m=-stp;else if(di>tg&&j<di&&j>=tg)m=stp;q.e.style.transform=m?'translateY('+m+'px)':''})};
  r.addEventListener('pointerdown',e=>{r._lp=0;lp=false;mv=false;if(e.target.closest('button'))return;x0=e.clientX;y0=e.clientY;pid=e.pointerId;cl();
    tm=setTimeout(()=>{tm=0;lp=true;r._lp=1;try{navigator.vibrate&&navigator.vibrate(25)}catch(_){}try{r.setPointerCapture(pid)}catch(_){}
      RS=[...box.querySelectorAll('[data-lid]')].map(x=>({e:x,r:x.getBoundingClientRect()}));di=RS.findIndex(q=>q.e===r);tg=di;stp=RS.length>1?(RS[1].r.top-RS[0].r.top)||(r.offsetHeight+4):r.offsetHeight+4;
      RS.forEach(q=>{if(q.e!==r)q.e.style.transition='transform .15s'});r.style.position='relative';r.style.zIndex='5';r.style.boxShadow='0 4px 14px rgba(0,0,0,.45)';r.style.opacity='.92'},450)});
  r.addEventListener('touchmove',e=>{if(lp&&e.cancelable)e.preventDefault()},{passive:false});
  r.addEventListener('pointermove',e=>{if(tm&&(Math.abs(e.clientX-x0)>10||Math.abs(e.clientY-y0)>10))cl();if(!lp)return;e.preventDefault();const dy=e.clientY-y0;if(Math.abs(dy)>8)mv=true;if(mv){r.style.transform='translateY('+dy+'px)';shift(dy)}});
  r.addEventListener('pointerup',()=>{cl();if(!lp)return;lp=false;if(!mv){r.style.boxShadow='';r.style.opacity='';r.style.zIndex='';r.style.position='';lpEat();onEdit();return}onMove(tg)});
  r.addEventListener('pointercancel',()=>{cl();if(lp){lp=false;onMove(null)}});
  r.addEventListener('click',e=>{if(r._lp){r._lp=0;return}if(e.target.closest('button'))return;onTap()})}
function styList(w,g){const k0=w.k0,SN=w.syn||1,SF=syF(SN);stArOff();stClr(w);{const hx=w.querySelector('#t_syX');if(hx)hx.remove()}delete w.dataset.ed;w.redo=()=>styList(w,g);sfGlCss();
  const rs=g.grp?rowsOf(g):[g];if(!w.sy0){w.sy0=rs.map(x=>[x,x.sy,x.lsy]);w.cand=g.sy||null;
    /* 決定しないで閉じた時(外をタップなど)は、見本で変えたスタイルを元に戻す */const mo=new MutationObserver(()=>{if(!w.isConnected){mo.disconnect();if(!w.syOk){w.sy0.forEach(([x,a,b])=>{if(a===undefined)delete x.sy;else x.sy=a;if(b===undefined)delete x.lsy;else x.lsy=b});try{save();showOv(pos)}catch(_){}}}});mo.observe(document.body,{childList:true})}
  const T=stAll()[k0];styMig(T);syA(T,SN);if(w.cand&&!T[SF].some(z=>z.id===w.cand))w.cand=null;
  const hd=w.querySelector('b');hd.textContent='スタイル'+(SN>1?SN:'')+'（'+stJ(k0)+'）';hd.style.cssText='flex:1';
  const box=document.createElement('div');box.id='t_syL';w.body.appendChild(box);
  const prev=()=>{if(w.cand)stySet(g,w.cand);else w.sy0.forEach(([x,a])=>{if(a===undefined)delete x.sy;else x.sy=a});try{save();showOv(pos)}catch(_){}};
  const done=()=>{w.syOk=true;if(w.cand)stySet(g,w.cand);save();w.remove();try{showOv(pos)}catch(_){}};
  const tapC=id=>{if(id===w.cand){done();showFn(T[SF].find(z=>z.id===id).n);return}w.cand=id;try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}prev();styList(w,g)};
  box.appendChild(lsHint('1回タップ=画面に見本・光っている行をもう一度タップ=決定して閉じる・長押しして離す=調整・長押しして動かす=順番を変える'));
  styC(T,SN).forEach(id=>{const p=T[SF].find(z=>z.id===id);if(!p)return;const on=id===w.cand,r=stRow(on);r.classList.add('seRow');if(on)r.classList.add('seGlow');r.dataset.lid=id;
    const nm=document.createElement('span');nm.textContent=p.n;nm.style.cssText='flex:1;padding:8px 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';r.appendChild(nm);r.style.cursor='pointer';
    r._ed=()=>{w.cand=id;prev();styEdit(w,g,id)};lpRow(r,box,()=>tapC(id),r._ed,tg=>{if(tg!=null){const o=stAll(),Q=o[k0],b=styC(Q,SN).filter(z=>z!==id);b.splice(tg,0,id);Q[SF]=b.map(x=>syA(Q,SN).find(z=>z.id===x)).filter(Boolean);stSave(o);showFn('順番を変えました')}styList(w,g)});
    if(w.addOn){const x=stBtn('削除',()=>ask('「'+p.n+'」を削除しますか？','削除する',()=>{const o=stAll();o[k0][SF]=syA(o[k0],SN).filter(z=>z.id!==id);if(o[k0].dsy===id)delete o[k0].dsy;stSave(o);if(w.cand===id)w.cand=null;w.sy0.forEach(q=>{if(q[1]===id)q[1]=undefined});(cur&&cur.list||[]).forEach(x=>{if(x.sy===id)delete x.sy});save();showOv(pos);styList(w,g)}),'font-size:13px;min-width:56px');r.appendChild(x)}
    box.appendChild(r)});
  if(!T[SF].length)box.appendChild(stEmpty('まだありません。「スタイルの追加と削除」で追加してください'));
  if(w.addOn){const b2=stBtn('＋ 今の見た目で追加',()=>{const o=stAll(),L=syA(o[k0],SN);let i=L.length+1;while(L.some(z=>z.n==='スタイル'+i))i++;
      const p={id:'y'+Date.now().toString(36),n:'スタイル'+i,...styBase(g)};L.push(p);stSave(o);w.cand=p.id;prev();styList(w,g);showFn('「'+p.n+'」を追加しました')},'width:100%;margin-top:6px');b2.id='t_syR';w.body.appendChild(b2)}
  const ab=stBtn(w.addOn?'閉じる':'スタイルの追加と削除',()=>{w.addOn=!w.addOn;styList(w,g)},'');ab.id='t_syA1';
  const ft=w.foot(ab);const sv=ft.querySelector('#t_seSv');if(sv){sv.onclick=()=>{stArOff();done()};if(w.addOn){sv.style.display='none';ab.style.gridColumn='1 / -1'}}
  setTimeout(()=>{try{const e=box.querySelector('.seGlow');e&&e.scrollIntoView({block:'center'})}catch(_){}},60)}
/* 「編集」: 文字の太さ・文字の色・□ストローク▼(幅・色・二重にする)・□シャドウ▼(色・不透明度・距離・角度・X/Y・ぼかし・拡散) */
const SYA=[[0,'右'],[45,'右下'],[90,'下'],[135,'左下'],[180,'左'],[225,'左上'],[270,'上'],[315,'右上']];
function styEdit(w,g,id){const k0=w.k0,P=()=>id===''?stAll()[k0].os:syA(stAll()[k0],w.syn||1).find(z=>z.id===id);if(!P()){styList(w,g);return}stClr(w);stEnter(w,'y'+k0+id);{const q=P();Object.keys(STYD).forEach(k=>{if(q[k]===undefined)q[k]=STYD[k]})}
  const sv=()=>stSave(stAll()),up=()=>{sv();showOv(pos)},live=()=>showOv(pos);
  const hd=w.querySelector('b');hd.textContent='スタイル（'+stJ(k0)+'）：';hd.appendChild(stName(P().n,n=>{P().n=n;sv()}));hd.style.cssText='flex:1;display:flex;gap:2px;min-width:0;align-items:center';
  /* v953: SEの調整と同じ形(名前の欄・✕=保存しないで一覧へ・下に「保存して閉じる」) */const SY=w.dataset.kind==='sty';if(SY){w.dataset.ed=id;hd.textContent='スタイルの調整';hd.style.cssText='flex:1';
    if(!w.querySelector('#t_syX')){const hx=document.createElement('button');hx.type='button';hx.id='t_syX';hx.textContent='✕';hx.setAttribute('aria-label','閉じる');hx.style.width='40px';hx.onclick=()=>{stArOff();if(w.ent)stPut(w.ent);w.ent=null;w.entK=null;w.syNm=null;styList(w,g)};w.firstChild.appendChild(hx)}
    const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:6px';const nmI=document.createElement('input');nmI.type='text';nmI.id='t_syNmIn';nmI.value=w.syNm!=null&&w.syNmK===id?w.syNm:P().n;nmI.style.cssText='min-height:40px;font-size:15px;flex:1;min-width:0;box-sizing:border-box;padding:0 8px';nmI.oninput=()=>{w.syNm=nmI.value;w.syNmK=id};r.appendChild(nmI);w.body.appendChild(r)}
  const rg=(par,lb,key,mn,mx,unit,id2)=>{const i=w.rng(mn,mx,Math.round(+P()[key]||0),v=>v+unit);i.id=id2;i.oninput=()=>{P()[key]=+i.value;live()};i.onchange=sv;par.appendChild(w.row(lb,i,i._o));return i};
  /* 色: よく使う色＋🎨(色の設定画面) */
  const col=(par,lb,key,id2)=>{const r=w.row(lb);r.style.gap='4px';const bs=[];
    const paint=()=>{const v=hx6(P()[key]);bs.forEach(b=>{const on=b.dataset.c===v;b.style.outline=on?'3px solid var(--accent)':'none'});pk.value=v||'#ffffff'};
    COLS.forEach(([n,c])=>{const b=document.createElement('button');b.type='button';b.dataset.c=c;b.setAttribute('aria-label',n);b.style.cssText='width:26px;height:26px;flex:none;padding:0;border-radius:50%;border:2px solid var(--line);background:'+c;
      b.onclick=()=>{P()[key]=c;paint();up()};bs.push(b);r.appendChild(b)});
    const lab=document.createElement('label');lab.style.cssText='display:flex;align-items:center;gap:2px;font-size:18px';const pk=document.createElement('input');pk.type='color';pk.id=id2;pk.style.cssText='width:34px;height:28px;padding:0;border:0;background:none';
    pk.oninput=()=>{P()[key]=pk.value;paint();live()};pk.onchange=()=>{P()[key]=pk.value;up()};lab.append('🎨',pk);r.appendChild(lab);paint();par.appendChild(r)};
  /* □見出し▼: チェック=使う/使わない、▼=開く/閉じる */
  /* v564: アコーディオン(共通の見た目 .sh/.sb)。□=使う/使わない、見出しを押す=開く/閉じる。最初は閉じる */
  const sec=(lb,key,id2)=>{const h=document.createElement('div');h.className='sh';h.id=id2+'T';h.setAttribute('role','button');
    const c=document.createElement('input');c.type='checkbox';c.id=id2;c.checked=!!P()[key];c.setAttribute('aria-label',lb+'を使う');const t=document.createElement('span');t.textContent=lb;const ar=document.createElement('i');ar.className='ar';
    const bd=document.createElement('div');bd.id=id2+'B';bd.className='sb';bd.hidden=true;const pa=()=>{h.classList.toggle('op',!bd.hidden);ar.textContent=bd.hidden?'▸':'▾'};pa();
    h.onclick=e=>{if(e.target===c)return;bd.hidden=!bd.hidden;pa()};c.onclick=e=>e.stopPropagation();
    c.onchange=()=>{P()[key]=c.checked?1:0;if(c.checked&&bd.hidden){bd.hidden=false;pa()}up()};h.append(c,t,ar);w.body.append(h,bd);return bd};
  const syN0=w.body.children.length;/* v1003: ここから下(文字の太さ〜シャドウ)は「自分で設定」の中へ */
  rg(w.body,'文字の太さ','wt',0,20,'','t_syWt');
  col(w.body,'文字の色','c','t_syC');
  const sb=sec('ストローク','st','t_sySt');rg(sb,'幅','sw',0,40,'','t_syStW');col(sb,'色','sc','t_syStC');
  const db=document.createElement('div');db.id='t_syDbB';
  const dbt=stBtn('',()=>{P().d=P().d?0:1;pd();up()},'width:100%;margin-top:4px');dbt.id='t_syDb';
  const pd=()=>{const on=!!P().d;dbt.textContent=on?'二重をやめる':'二重にする（外側にもう1つ）';dbt.setAttribute('aria-pressed',on?'true':'false');dbt.setAttribute('aria-pressed',on?'true':'false');db.hidden=!on};
  sb.append(dbt,db);rg(db,'外側の幅','dw',0,40,'','t_syDbW');col(db,'外側の色','dc','t_syDbC');pd();
  const hb=sec('シャドウ','sh','t_sySh');col(hb,'色','shc','t_syShC');rg(hb,'不透明度','sho',0,100,'%','t_syShO');rg(hb,'距離','shd',0,60,'','t_syShD');
  {const s2=document.createElement('select');s2.id='t_syShA';s2.style.cssText='min-height:40px;font-size:15px;flex:1';SYA.forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;s2.appendChild(o)});
   s2.value=String(SYA.some(a=>a[0]===+P().sha)?+P().sha:45);s2.onchange=()=>{P().sha=+s2.value;up()};hb.appendChild(w.row('角度',s2))}
  rg(hb,'X位置','shx',-60,60,'','t_syShX');rg(hb,'Y位置','shy',-60,60,'','t_syShY');rg(hb,'ぼかし','shb',0,40,'','t_syShB');rg(hb,'拡散','shs',0,30,'','t_syShS');
  /* v1003: スタイルの中を □テンプレート(20種の絵から選ぶ・色2つ・不透明度) と □自分で設定(今までの文字の太さ〜シャドウ) に分ける。どちらか一方 */
  {const own=[...w.body.children].slice(syN0),isT=()=>P().syk==='t'&&!!STTK.includes(P().syt),S=[];
   const sub2=(lb,id2,on,pick)=>{const h=document.createElement('div');h.className='sh';h.id=id2+'T';h.setAttribute('role','button');const c=document.createElement('input');c.type='checkbox';c.id=id2;c.setAttribute('aria-label',lb+'を使う');
     const t=document.createElement('span');t.textContent=lb;const ar=document.createElement('i');ar.className='ar';const bd=document.createElement('div');bd.id=id2+'B';bd.className='sb';bd.hidden=true;
     const pa=()=>{h.classList.toggle('op',!bd.hidden);ar.textContent=bd.hidden?'▸':'▾'};pa();h.onclick=e=>{if(e.target===c)return;bd.hidden=!bd.hidden;pa();if(!bd.hidden&&bd._open)bd._open()};c.onclick=e=>e.stopPropagation();
     c.onchange=()=>{if(!c.checked){c.checked=true;return}pick();S.forEach(z=>z.c.checked=z.on());if(bd.hidden){bd.hidden=false;pa();if(bd._open)bd._open()}up()};
     h.append(c,t,ar);const o={h,bd,c,on,pa};S.push(o);return o};
   const tS=sub2('テンプレート','t_syTp',isT,()=>{const z=P();if(!STTK.includes(z.syt)){z.syt=STTK[0];const d=sttDef(z.syt);z.sytA=d[0];z.sytB=d[1];z.syto=100}z.syk='t'}),cS=sub2('自分で設定','t_syOw',()=>!isT(),()=>{P().syk='c'});S.forEach(z=>z.c.checked=z.on());
   const ref=w.body.children[syN0]||null;[tS.h,tS.bd,cS.h,cS.bd].forEach(e=>w.body.insertBefore(e,ref));own.forEach(e=>cS.bd.appendChild(e));
   const tb=tS.bd,img=(key,A,B,tx)=>{const m=document.createElement('img');m.alt='';m.draggable=false;m.style.cssText='display:block;width:100%;height:auto;pointer-events:none;border-radius:6px';m.src=sttUrl(key,A,B,tx);return m};
   const drawT=opn=>{tb.innerHTML='';sfGlCss();window.__syTpPv={k:k0,P};/* v1005: 選んでいる間は再生画面にこのスタイルを見せる */const q=P(),i=STTK.indexOf(q.syt);
     const pb=document.createElement('button');pb.type='button';pb.id='t_syTpP';pb.style.cssText='width:100%;height:auto;min-height:56px;padding:4px;margin:6px 0;display:flex;align-items:center;justify-content:center;background:#16181d';
     if(i>=0){const d=sttDef(q.syt);pb.appendChild(img(q.syt,q.sytA||d[0],q.sytB||d[1],'タップで切り替え'))}else{pb.textContent='スタイルを選ぶ ▼';pb.style.color='#fff';pb.style.fontWeight='700'}tb.appendChild(pb);
     const gr=document.createElement('div');gr.id='t_syTpG';gr.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0 8px';gr.hidden=!opn&&i>=0;
     STTK.forEach((key,j)=>{const d=sttDef(key),b=document.createElement('button');b.type='button';b.dataset.v=key;b.setAttribute('aria-label',STT[j][0]);b.style.cssText='padding:3px;min-height:44px;background:#16181d;border:3px solid '+(key===q.syt&&isT()?'var(--accent)':'transparent');b.appendChild(img(key,d[0],d[1]));
       if(key===tb._cand)b.style.animation='seGl 1.2s ease-in-out infinite';
       /* 1回目=光って画面に見本(実際の字幕)・光った物をもう一度=決定。決定しないで閉じると元に戻す */b.onclick=()=>{const z=P();if(tb._cand===key){tb._cand=null;tb._orig=null;up();drawT();showFn('「'+STT[j][0]+'」に決定しました');return}
         if(!tb._orig)tb._orig={syt:z.syt,sytA:z.sytA,sytB:z.sytB,syto:z.syto,syk:z.syk};z.syt=key;z.sytA=d[0];z.sytB=d[1];if(z.syto==null)z.syto=100;z.syk='t';S.forEach(o=>o.c.checked=o.on());tb._cand=key;try{showOv(pos)}catch(_){}drawT(true)};gr.appendChild(b)});
     pb.onclick=()=>{if(!gr.hidden&&tb._orig){const z=P();Object.entries(tb._orig).forEach(([k2,v])=>{if(v===undefined)delete z[k2];else z[k2]=v});tb._orig=null;tb._cand=null;S.forEach(o=>o.c.checked=o.on());try{showOv(pos)}catch(_){}drawT();return}gr.hidden=!gr.hidden};tb.appendChild(gr);
     if(i>=0){const d=sttDef(q.syt);if(!q.sytA)q.sytA=d[0];if(!q.sytB)q.sytB=d[1];col(tb,'メイン色','sytA','t_syTpA');col(tb,'サブ色','sytB','t_syTpB');if(q.syto==null)q.syto=100;rg(tb,'不透明度','syto',0,100,'%','t_syTpO');
       {const cl=()=>drawT();[tb.querySelector('#t_syTpA'),tb.querySelector('#t_syTpB')].forEach(e=>{if(e)e.addEventListener('change',cl)});[...tb.querySelectorAll('button[data-c]')].forEach(e=>e.addEventListener('click',cl))}}
     const ok=stBtn('保存して閉じる',()=>{sv();try{showOv(pos)}catch(_){}tb.hidden=true;tS.pa();showFn('保存しました')},'width:100%;min-height:48px;margin-top:8px');ok.id='t_syTpOk';ok.className='tbig';tb.appendChild(ok)};
   tb._open=drawT;drawT()}
  /* v563: 枠・テキストボックス(形は シンプル/ポップ/シック の階層で選ぶ) */
  const xb=sec('枠・テキストボックス','bx','t_syBx');
  {const cat=document.createElement('div');cat.id='t_syBxK';cat.className='tabs';/* v564: ジャンルは切り替えの帯 */
   const grid=document.createElement('div');grid.id='t_syBxS';grid.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0 8px';
   let K=(BXL.find(z=>z[0]===(P().bxs||'round'))||BXL[1])[2];
   const pk=()=>{[...cat.children].forEach(b=>{const on=b.dataset.k===K;b.setAttribute('aria-pressed',on?'true':'false');b.classList.toggle('on',on)});grid.innerHTML='';
     BXL.filter(z=>z[2]===K).forEach(([v,t])=>{const b=stBtn(t,()=>{P().bxs=v;if(v==='frost'&&!P().bxF){P().bxc='#ffffff';P().bxo=25;P().bxF=1}pk();up()},'font-size:13px;padding:2px');b.dataset.v=v;const on=(P().bxs||'round')===v;b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-pressed',on?'true':'false');grid.appendChild(b)})};
   if(K==='p')K='s';/* v992: ポップは外した(前に選んだ物はそのまま描く) */[['s','シンプル'],['c','シック']].forEach(([k,t])=>{const b=stBtn(t,()=>{K=k;pk()},'');b.dataset.k=k;cat.appendChild(b)});xb.append(cat,grid);pk()}
  col(xb,'塗りの色','bxc','t_syBxC');rg(xb,'不透明度','bxo',0,100,'%','t_syBxO');
  {const gb=document.createElement('div');gb.id='t_syBxGB';const gt=stBtn('',()=>{P().bxg=P().bxg?0:1;pg();up()},'width:100%;margin-top:4px');gt.id='t_syBxG';
   const pg=()=>{const on=!!P().bxg;gt.textContent=on?'グラデーションをやめる':'グラデーションにする';gt.setAttribute('aria-pressed',on?'true':'false');gt.setAttribute('aria-pressed',on?'true':'false');gb.hidden=!on};
   xb.append(gt,gb);col(gb,'2色目','bxc2','t_syBxC2');const s3=document.createElement('select');s3.id='t_syBxGD';s3.style.cssText='min-height:40px;font-size:15px;flex:1';
   [['v','上→下'],['h','左→右'],['d','斜め']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;s3.appendChild(o)});s3.value=P().bxgd||'v';s3.onchange=()=>{P().bxgd=s3.value;up()};gb.appendChild(w.row('向き',s3));pg()}
  rg(xb,'枠線の太さ','bxlw',0,30,'','t_syBxLW');col(xb,'枠線の色','bxlc','t_syBxLC');
  rg(xb,'背景ぼかし','bxbl',0,40,'','t_syBxBl');
  rg(xb,'影の濃さ','bxsho',0,100,'%','t_syBxShO');rg(xb,'影の距離','bxshd',0,60,'','t_syBxShD');rg(xb,'影のぼかし','bxshb',0,60,'','t_syBxShB');col(xb,'影の色','bxshc','t_syBxShC');
  /* □背景自動サイズ / □背景固定サイズ(どちらか一方。固定は再生画面で枠を動かす) */
  {const r=document.createElement('div');r.id='t_syBxZ';r.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0 4px';const ab=document.createElement('div'),fb=document.createElement('div');
   const fx=stBtn('',()=>{if(document.getElementById('t_stAr')){stArOff();pf()}else{if(!P().bxr)P().bxr={l:.1,t:.7,r:.9,b:.95};stArOn(g,()=>({ar:P().bxr}),up);const a=document.getElementById('t_stAr'),l=a&&a.children[1];if(l)l.textContent='辺をスワイプ=大きさ・中をスワイプ=移動';pf()}},'width:100%');fx.id='t_syBxFB';
   const pf=()=>{const on=!!document.getElementById('t_stAr');fx.textContent=on?'大きさを決め終える':'大きさを画面で決める';fx.setAttribute('aria-pressed',on?'true':'false')};
   const ps=()=>{const f=P().bxsz==='f';[...r.children].forEach(b=>{const on=(b.dataset.v==='f')===f;b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-pressed',on?'true':'false');b.textContent=(on?'☑ ':'□ ')+b.dataset.t});ab.hidden=f;fb.hidden=!f;if(!f)stArOff();pf()};
   [['a','自動サイズ'],['f','固定サイズ']].forEach(([v,t])=>{const b=stBtn('',()=>{P().bxsz=v;if(v==='f'&&!P().bxr)P().bxr={l:.1,t:.7,r:.9,b:.95};ps();up()},'');b.dataset.v=v;b.dataset.t=t;r.appendChild(b)});
   xb.appendChild(r);xb.append(ab,fb);rg(ab,'余白','bxp',0,100,'','t_syBxP');fb.appendChild(fx);ps()}
  {const s4=document.createElement('select');s4.id='t_syBxM';s4.style.cssText='min-height:40px;font-size:15px;flex:1';BXM.forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;s4.appendChild(o)});
   s4.value=P().bxm||'source-over';s4.onchange=()=>{P().bxm=s4.value;up()};xb.appendChild(w.row('合成モード',s4))}
  /* v992: 枠の中を □テンプレート(40種の絵から選ぶ・色2つ・不透明度) と □自分で設定(今までの枠) に分ける。どちらか一方。大きさ・余白・合成モードは共通 */
  {const kids=[...xb.children],zi=kids.findIndex(e=>e.id==='t_syBxZ'),own=kids.slice(0,zi<0?kids.length:zi),isT=()=>P().bxk==='t',S=[];
   const sub2=(lb,id2,on,pick)=>{const h=document.createElement('div');h.className='sh';h.id=id2+'T';h.setAttribute('role','button');const c=document.createElement('input');c.type='checkbox';c.id=id2;c.setAttribute('aria-label',lb+'を使う');
     const t=document.createElement('span');t.textContent=lb;const ar=document.createElement('i');ar.className='ar';const bd=document.createElement('div');bd.id=id2+'B';bd.className='sb';bd.hidden=true;
     const pa=()=>{h.classList.toggle('op',!bd.hidden);ar.textContent=bd.hidden?'▸':'▾'};pa();h.onclick=e=>{if(e.target===c)return;bd.hidden=!bd.hidden;pa();if(!bd.hidden&&bd._open)bd._open()};c.onclick=e=>e.stopPropagation();
     c.onchange=()=>{if(!c.checked){c.checked=true;return}pick();P().bx=1;{const ob=document.getElementById('t_syBx');if(ob)ob.checked=true}S.forEach(z=>z.c.checked=z.on());if(bd.hidden){bd.hidden=false;pa();if(bd._open)bd._open()}up()};
     h.append(c,t,ar);const o={h,bd,c,on,pa};S.push(o);return o};
   const tS=sub2('テンプレート','t_syBxTp',isT,()=>{P().bxk='t'}),cS=sub2('自分で設定','t_syBxOw',()=>!isT(),()=>{P().bxk='c'});S.forEach(z=>z.c.checked=z.on());
   xb.prepend(tS.h,tS.bd,cS.h,cS.bd);own.forEach(e=>cS.bd.appendChild(e));
   const tb=tS.bd,img=(key,A,B,tx)=>{const m=document.createElement('img');m.alt='';m.draggable=false;m.style.cssText='display:block;width:100%;height:auto;pointer-events:none';m.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(window.bxtSvgT(key,A,B,tx));return m};
   const drawT=opn=>{tb.innerHTML='';sfGlCss();window.__syTpPv={k:k0,P};const q=P(),F=window.BXF,K=window.BXTK,i=K.indexOf(q.bxt);
     const pb=document.createElement('button');pb.type='button';pb.id='t_syBxTpP';pb.style.cssText='width:100%;min-height:56px;padding:4px;margin:6px 0;display:flex;align-items:center;justify-content:center;gap:6px;background:linear-gradient(160deg,#7fa7c9,#c9d8e4 45%,#6d8a6a)';
     if(i>=0){pb.appendChild(img(q.bxt,q.bxtA||F[i][2],q.bxtB||F[i][3],'タップで切り替え'))}else{pb.textContent='枠を選ぶ ▼';pb.style.color='#111';pb.style.fontWeight='700'}tb.appendChild(pb);
     const gr=document.createElement('div');gr.id='t_syBxTpG';gr.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0 8px';gr.hidden=!opn&&i>=0;
     K.forEach((key,j)=>{const b=document.createElement('button');b.type='button';b.dataset.v=key;b.setAttribute('aria-label',F[j][1]);b.style.cssText='padding:3px;min-height:44px;background:linear-gradient(160deg,#7fa7c9,#c9d8e4 45%,#6d8a6a);border:3px solid '+(key===q.bxt?'var(--accent)':'transparent');b.appendChild(img(key,F[j][2],F[j][3]));
       if(key===tb._cand)b.style.animation='seGl 1.2s ease-in-out infinite';
       /* v993: 1回目=光って画面に見本(実際の字幕)・光った物をもう一度=決定。決定しないで閉じると元に戻す */b.onclick=()=>{const z=P();if(tb._cand===key){tb._cand=null;tb._orig=null;up();drawT();showFn('「'+F[j][1]+'」に決定しました');return}
         if(!tb._orig)tb._orig={bxt:z.bxt,bxtA:z.bxtA,bxtB:z.bxtB,bxto:z.bxto,bxk:z.bxk,bx:z.bx};z.bxt=key;z.bxtA=F[j][2];z.bxtB=F[j][3];if(z.bxto==null)z.bxto=100;z.bxk='t';z.bx=1;{const ob=document.getElementById('t_syBx');if(ob)ob.checked=true}S.forEach(o=>o.c.checked=o.on());tb._cand=key;try{showOv(pos)}catch(_){}drawT(true)};gr.appendChild(b)});
     pb.onclick=()=>{if(!gr.hidden&&tb._orig){const z=P();Object.entries(tb._orig).forEach(([k2,v])=>{if(v===undefined)delete z[k2];else z[k2]=v});tb._orig=null;tb._cand=null;S.forEach(o=>o.c.checked=o.on());try{showOv(pos)}catch(_){}drawT();return}gr.hidden=!gr.hidden};tb.appendChild(gr);
     if(i>=0){col(tb,'メイン色','bxtA','t_syBxTpA');col(tb,'サブ色','bxtB','t_syBxTpB');if(q.bxto==null)q.bxto=100;rg(tb,'不透明度','bxto',0,100,'%','t_syBxTpO');
       {const cl=()=>drawT();const r1=tb.querySelector('#t_syBxTpA'),r2=tb.querySelector('#t_syBxTpB');[r1,r2].forEach(e=>{if(e)e.addEventListener('change',cl)});[...tb.querySelectorAll('button[data-c]')].forEach(e=>e.addEventListener('click',cl))}}
     const ok=stBtn('保存して閉じる',()=>{sv();try{showOv(pos)}catch(_){}tb.hidden=true;tS.pa();showFn('保存しました')},'width:100%;min-height:48px;margin-top:8px');ok.id='t_syBxTpOk';ok.className='tbig';tb.appendChild(ok)};
   tb._open=drawT;drawT()}
  if(w.dtOwn)return;/* v984: 字幕テンプレートの詳細設定の中(その場で保存) */
  if(SY){const sv2=stBtn('保存して閉じる',()=>{stArOff();const n=(w.syNm!=null&&w.syNmK===id?w.syNm:P().n).trim().slice(0,30);if(n)P().n=n;w.syNm=null;stSave(stAll());try{save()}catch(_){}const e=w.ent;if(e&&e.uh&&UH.length>e.uh+1)UH.splice(e.uh,UH.length-e.uh-1);w.ent=null;w.entK=null;styList(w,g);showFn('保存しました')},'width:100%;min-height:48px;margin-top:8px');sv2.id='t_sySv';sv2.className='tbig';w.appendChild(sv2);return}
  stEdFoot(w,()=>styList(w,g),()=>{const q=P();Object.keys(q).forEach(z=>{if(!['id','n'].includes(z))delete q[z]});Object.assign(q,STYD)},()=>styEdit(w,g,id))}
/* v379: 再生画面のタップの場所と名前を薄く表示(設定は ⚙設定 > 字幕画面。localStorage 'tzone') */
const TZD={on:1,font:'',size:12,op:70};/* v750: 線は廃止 */
const TZF=[['','標準'],['mplus','丸ゴシック'],['yusei','マジック手書き'],['klee','教科書体風'],['mochiy','ポップ'],['dela','太ゴシック'],['reggae','レゲエ']];
function tzGet(){let o={};try{o=JSON.parse(localStorage.getItem('tzone')||'{}')||{}}catch(e){}return{...TZD,...o}}
function tzPaint(host,S){let el=host.querySelector('.tzo');if(!el){el=document.createElement('div');el.className='tzo';host.appendChild(el)}
  el.style.display=S.on?'':'none';if(!S.on)return;const a=Math.max(0.05,Math.min(1,S.op/100));
  /* v750: 点線は廃止。縦3×横2の6マスの真ん中にボタン。左=今の字幕の種類のフォルダ名(上から3つ)・右=スタイル/横↔縦/SE */
  el.style.opacity=a;el.style.fontSize=S.size+'px';el.style.fontFamily=S.font&&window.PFAM&&window.PFAM[S.font]||'';
  const g=$('ov')&&$('ov')._g,K=g?gKd(g):'n',E=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  el.dataset.sty=S.sty||'glass';el.style.color=S.col||'#fff';el.style.setProperty('--tzc',S.col||'#fff');const N={sy:'色',iv:'フィルター',al:'エフェクト',po:'横↔縦',se:seNmOf(1),s2:seNmOf(2),s3:seNmOf(3),an:'動き',sp:'テンプレ',tx:'テクスチャ',mv:'ムーブ'},nm=k=>{if(k[0]==='f'){const f=tzFd(K,+k[1]);return f==null?'—':f}return N[k]||(tzSn(k)?seNmOf(tzSn(k)):TZK[k]||k)};
  /* v919: 今の字幕(グループは相手の行)にSEが入っているボタンは枠の色を変える */const sg=g&&!g.gap?seTg(g):null,hasSe=k=>!!sg&&!!tzSn(k)&&!!sg[seF(tzSn(k))];
  const h=tzBtns().map(b=>'<b class="tzB'+(hasSe(b.k)?' seOn':'')+'" data-k="'+b.k+'" style="left:'+b.x+'%;top:'+b.y+'%;width:'+b.w+'%;height:'+b.h+'%">'+E(nm(b.k))+'</b>').join('');if(el._h!==h){el.innerHTML=h;el._h=h;el._fw=0}tzFit(el)}
/* v917: ボタンの名前は枠の中に収める(はみ出す時だけ文字を小さく) */
function tzFit(el){const W=el.clientWidth;if(!W||el._fw===W)return;el._fw=W;el.querySelectorAll('b.tzB').forEach(b=>{b.style.fontSize='';let fs=parseFloat(getComputedStyle(b).fontSize)||16,n=0;while(b.scrollWidth>b.clientWidth+1&&fs>7&&n++<30){fs-=1;b.style.fontSize=fs+'px'}})}
addEventListener('resize',()=>{try{tzDraw()}catch(_){}});
function tzDraw(){const h=$('pl');if(h)tzPaint(h,tzGet())}
tzDraw();
/* v974: 画面のボタンを押した直後は、0.1秒かけて不透明度0まで落とす(見えなくなるが、機能はそのまま・押せる)。3秒後に元に戻る */
{const pl=$('pl');let d0=null,tm=0;const z=e=>{const r=pl.getBoundingClientRect(),x=(e.clientX-r.left)/(r.width||1),y=(e.clientY-r.top)/(r.height||1);return tapZone(x,y)};
 pl.addEventListener('pointerdown',e=>{d0=null;try{if(tzVis()&&z(e)!=='tl')d0={x:e.clientX,y:e.clientY}}catch(_){}},true);
 pl.addEventListener('pointerup',e=>{const q=d0;d0=null;if(!q||Math.hypot(e.clientX-q.x,e.clientY-q.y)>12)return;clearTimeout(tm);const w=window.tzRet().bt*1000;if(w<=0)return;pl.classList.add('tzDm');tm=setTimeout(()=>pl.classList.remove('tzDm'),w)},true);
 pl.addEventListener('pointercancel',()=>{d0=null},true)}
/* v960: タイムライン・音声波形を触っている間は、画面のボタンを0.2秒でふわっと消す(離したら戻る) */
/* v977: 戻るまでの秒数(ボタンの設定の「ボタンの消え方」で変える)。tl=タイムライン・波形を離してから戻るまで(最初0秒)・bt=画面のボタンを押してから戻るまで(最初3秒) */
window.tzRet=()=>{let o={};try{o=JSON.parse(localStorage.getItem('tzRet')||'{}')||{}}catch(_){}const f=(v,d)=>{v=+v;return isFinite(v)&&v>=0&&v<=5?v:d};return{tl:f(o.tl,0),bt:f(o.bt,3)}};
{let ft=0;const fd=()=>{clearTimeout(ft);const w=window.tzRet().tl*1000,go=()=>{const pl=$('pl');if(pl)pl.classList.remove('tzFd')};if(w>0)ft=setTimeout(go,w);else go()};
 addEventListener('pointerdown',e=>{const t=e.target;if(t&&t.closest&&t.closest('#t_wf,#t_nw,#t_tx,#lsBar .lsT')){/* v1060: 横画面のシークバーも */clearTimeout(ft);const pl=$('pl');if(pl)pl.classList.add('tzFd')}},true);
 ['pointerup','pointercancel'].forEach(ev=>addEventListener(ev,fd,true));addEventListener('blur',fd)}
/* v380: 再生中は消す。iボタンのタップで表示/非表示 */
{const pl=$('pl'),vs=[$('pv'),$('pv2')].filter(Boolean),up=()=>pl.classList.toggle('tzP',vs.some(v=>!v.paused&&!v._wm)||!!(window.__plOn&&window.__plOn()));window.tzPUp=up;/* v961: 裏で読み込むための一瞬の再生では消さない */
 vs.forEach(v=>['play','playing','pause','ended','emptied'].forEach(ev=>v.addEventListener(ev,up)));
 $('iB').addEventListener('click',e=>{e.stopPropagation();pl.classList.toggle('tzH')})}
window.tzOpen=()=>{let sc=$('tzSc');if(sc)sc.remove();sc=document.createElement('div');sc.id='t_tzSc';sc.className='tpg';
  sc.innerHTML='<div class="hd"><b>字幕画面の設定</b><button aria-label="閉じる">✕</button></div><div class="tzpv"></div><div class="bd"></div>';document.body.appendChild(sc);
  sc.querySelector('.hd button').onclick=()=>sc.remove();
  const pvb=sc.querySelector('.tzpv'),bd=sc.querySelector('.bd');let op=false;
  const set=(k,v)=>{const S=tzGet();S[k]=v;try{localStorage.setItem('tzone',JSON.stringify(S))}catch(e){}tzDraw();draw()};
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  function draw(){const S=tzGet();tzPaint(pvb,S);bd.innerHTML='';
    const ch=Object.keys(TZD).some(k=>S[k]!==TZD[k]);
    const h=el('button','sh'+(op?' op':''));h.innerHTML='<i class="dot'+(ch?' ch':'')+'"></i><span>ボタンの表示</span><i class="ar">'+(op?'▾':'▸')+'</i>';h.onclick=()=>{op=!op;draw()};bd.appendChild(h);if(!op)return;
    const b=el('div','sb');bd.appendChild(b);
    const row=(lb,...es)=>{const r=el('div','r');r.appendChild(el('span','lb',lb));es.forEach(e=>r.appendChild(e));b.appendChild(r);return r};
    const sel=(o,v,k,num)=>{const s=el('select');o.forEach(([a,t])=>{const p=el('option',null,t);p.value=a;s.appendChild(p)});s.value=String(v);s.onchange=()=>set(k,num?+s.value:s.value);return s};
    const sld=(lb,k,mn,mx,st,fm)=>{const r=el('div','r s');r.appendChild(el('span','lb',lb));const i=el('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=S[k];const v=el('span','v',fm(S[k]));
      i.oninput=()=>{v.textContent=fm(+i.value);const T={...tzGet(),[k]:+i.value};tzPaint(pvb,T)};i.onchange=()=>set(k,+i.value);const z=el('button','rs','↺');z.onclick=()=>set(k,TZD[k]);r.append(i,v,z);b.appendChild(r)};
    const tg=el('button','tg'+(S.on?' on':''),S.on?'表示する':'表示しない');tg.onclick=()=>set('on',S.on?0:1);row('表示',tg);
    row('フォント',sel(TZF,S.font,'font'));
    sld('大きさ','size',8,24,1,v=>v+'px');sld('不透明度','op',5,100,5,v=>v+'%')}
  draw()};
/* 音声波形(選んだ所の前後も表示)。タップ=そこから再生 */
let wfPk=null,wfBusy=false;
/* v612: 字幕ページの波形は、動画ごとに保存してある波形(clipPeaks、1秒50個)から切り出して作る(音を全部ほどき直さない)。作れない時は今まで通り */
async function wfFromPk(){if(rendOK()||!window.clipByKey||!window.xAudR)return null;
  /* v615: 動画まるごとではなく、字幕ページで使う範囲(動画ごとに最初〜最後)だけ読む。保存済みのまるごとの波形があればそれを使う。裏の先読みはこの間止める */
  const ks=[...new Set(JOB.filter(r=>!r.blank).map(r=>r.key))],P=new Map();let k=0;window.__wfLoading=true;
  try{for(const key of ks){if(audStop)throw new Error('stopped');const c=clipByKey(key);if(!c)return null;k++;wfMsg=k+'/'+ks.length+'本';
      /* v619: タイムラインと同じ「使う範囲だけの波形」(共有・保存) */const R=JOB.filter(r=>!r.blank&&r.key===key).map(r=>[r.a,r.b]);
      const q=window.clipPeaksR?await clipPeaksR(c,R,f=>{wfMsg=k+'/'+ks.length+'本 '+Math.round(f*100)+'%'}):null;if(!q)return null;P.set(key,{p:q,a:0})}}
  finally{window.__wfLoading=false}
  const n=Math.ceil((VD+2)*100),a=new Float32Array(n);
  for(const r of JOB){if(r.blank)continue;const{p,a:A}=P.get(r.key),o0=Math.round(r.v0*100),L=Math.round((r.b-r.a)*100);for(let i=0;i<L&&o0+i<n;i++){const v=(p[Math.floor((r.a-A+i/100)*50)]||0)/255;a[o0+i]=v*v}}
  let mx=0;for(const v of a)if(v>mx)mx=v;if(mx>0)for(let i=0;i<n;i++)a[i]/=mx;window.__wfSrc='pk';return a}
/* v613: 波形の読み込みは画面をふさがない(待機アニメ無し)。波形の所に「波形を読み込み中…」(点が動く) */let wfMsg='',wfTick=0;
/* v616: 波形の読み込み表示(波形の下。文字・「停止」・フル/2分の1/4分の1 の前回の読み込み時間)。後で消す予定(消すリスト) */
const wfTimes=()=>{try{return JSON.parse(localStorage.getItem('wfT')||'{}')}catch(e){return{}}};
const wfFmtT=ms=>ms==null?'—':(ms/1000).toFixed(1)+'秒';
function wfLdHide(){const e=$('wfLd');if(e&&!e.hidden)e.hidden=true}
function wfLdShow(){const e=$('wfLd');if(!e)return;
  if(e.hidden){e.hidden=false;e.innerHTML='<div class="r1"><span></span><button>停止</button></div><div class="tm"></div>';e.querySelector('button').onclick=()=>wfStop()}
  const q=window.wfQget?wfQget():1,T=wfTimes();e.querySelector('.r1 span').textContent='波形を読み込み中'+(wfMsg?' '+wfMsg:'')+'.'.repeat(1+Math.floor(performance.now()/400)%3);
  e.querySelector('.tm').innerHTML=[[1,'フル'],[2,'2分の1'],[4,'4分の1'],[10,'10分の1']].map(([k,n])=>'<div style="flex:1"><b style="display:block;width:auto">'+n+'</b>'+(k===q?'<span style="color:var(--fg)">読み込み中</span>':wfFmtT(T[k]))+'</div>').join('')}

async function wfData(){if(wfPk||!JOB.length||wfBusy||wfOff)return wfPk;wfBusy=true;audStop=false;wfMsg='';const t0=performance.now(),q0=window.wfQget?wfQget():1;window.__wfRead=false;try{{const q=await wfFromPk();if(q){wfPk=q;if(window.__wfRead&&!audStop){const T=wfTimes();T[q0]=Math.round(performance.now()-t0);try{localStorage.setItem('wfT',JSON.stringify(T))}catch(e){}}throw 0}}window.__wfSrc='pcm';const {pcm}=await getAudio();const n=Math.ceil(pcm.length/160),a=new Float32Array(n);
  for(let i=0;i<n;i++){let m=0;for(let j=i*160,e=Math.min(pcm.length,j+160);j<e;j++){const v=Math.abs(pcm[j]);if(v>m)m=v}a[i]=m}
  let mx=0;for(const v of a)if(v>mx)mx=v;if(mx>0)for(let i=0;i<n;i++)a[i]/=mx;wfPk=a}catch(e){}wfBusy=false;audStop=false;wfMsg='';return wfPk}
/* v169: 波形はカットページと同じ: 再生位置(赤い線)は常に真ん中、スワイプ=波形を動かす、2本指=拡大縮小、タップ=そこから再生 */
/* v1030: 元動画の表示時刻でコマを識別。ファイルごとに一度だけ解析する。 */
const wfFrames=new WeakMap();
function frameTimes(r){
  if(!r.file||!r.seg)return null;
  let state=wfFrames.get(r.file);
  if(!state){
    state={times:null};wfFrames.set(r.file,state);
    window.bakuFrameTimes(r.file,r.name).then(times=>{state.times=times}).catch(()=>{}).finally(()=>{
      state.done=true;
      if(window.vcutMode&&!isN()&&!document.getElementById('s4').hidden){
        if(!playing()){showAt(pos);selAtPos(pos);showOv(pos)}
        drawWf();
      }
    });
  }
  return state.times;
}
function frameIndex(times,t){
  let lo=0,hi=times.length;
  while(lo<hi){const mid=(lo+hi)>>>1;if(times[mid]<=t+1e-7)lo=mid+1;else hi=mid}
  return lo;
}
function frameIn(r,t,times){
  const i=frameIndex(times,t),a=Math.max(r.a,times[i-1]??r.a),b=Math.min(r.b,times[i]??r.b);
  return {a:r.v0+(a-r.a),b:r.v0+(b-r.a),sourceA:a,sourceB:b,r};
}
function videoFrameAt(t){
  if(!window.vcutMode||isN()||t<0||t>=VD)return null;
  const f=fromV(t),times=f&&frameTimes(f.r);
  return times?frameIn(f.r,f.t,times):null;
}
function drawFramePeaks(x,A,B,W,H,sx,acc,mut){
  for(const r of JOB){
    if(r.v1<=A||r.v0>=B)continue;
    const times=frameTimes(r);if(!times)continue;
    let t=Math.max(r.a,r.a+A-r.v0);
    for(let i=frameIndex(times,t);t<r.b&&r.v0+(t-r.a)<B;i++){
      const a=Math.max(r.a,times[i-1]??r.a),b=Math.min(r.b,times[i]??r.b);
      if(b<=t)break;
      const v0=r.v0+(a-r.a),v1=r.v0+(b-r.a);let peak=0;
      if(wfPk)for(let j=Math.max(0,Math.floor(v0*100));j<wfPk.length&&j<Math.ceil(v1*100);j++)peak=Math.max(peak,wfPk[j]);
      const h=Math.max(1,peak*(H-6)),left=sx(v0),right=sx(v1);
      x.fillStyle=sel&&v0>=sel.a&&v1<=sel.b?acc:mut;
      x.fillRect(left+1,(H-h)/2,Math.max(0.5,right-left-2),h);
      t=b;
    }
  }
}
let wfMap=null,zw=6,wEdge=null,vmode=null;const ptrs=new Map(),ptY=new Map();let wdrag=null,pinch=null;
/* v997: 文字別編集の間は、波形をその字幕±1秒だけにする(再生もその中だけ) */
function ceRng(){try{return CE&&CE.g?{a:Math.max(0,CE.g.a-1),b:Math.min(VD,CE.g.b+1)}:null}catch(_){return null}}
function drawWf(t){const c=$('wf'),W=c.clientWidth,H=c.clientHeight;if(!W)return;if(wfPk||wfOff||!JOB.length)wfLdHide();const dp=devicePixelRatio||1;
  if(c.width!==W*dp){c.width=W*dp;c.height=H*dp}const x=c.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);
  if(!JOB.length)return;/* v1016: 波形の読み込み中・読み込みを止めた時も、SE(音の形・縦線・名前)と再生ヘッドは出す(前は波形が読めるまでSEが消えていた) */const semBare=()=>{try{const ct=t!=null?t:pos,A=ct-zw/2,B=ct+zw/2,sx=v=>(v-A)/(B-A)*W;wfMap={A,B,W};if(window.vcutMode&&!isN()&&zw<=0.5+1e-8){const line=getComputedStyle(document.documentElement).getPropertyValue('--line').trim();drawFramePeaks(x,A,B,W,H,sx,line,line)}semDraw(x,A,B,W,H,sx);x.fillStyle='#ff6b6b';x.fillRect(W/2-1,0,2.5,H);semUi()}catch(e){console.warn('semBare',e)}};if(!wfPk&&wfOff){x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--muted').trim()||'#999';x.font='13px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('波形の読み込みを止めました（ページを開き直すと読み込みます）',W/2,H/2);semBare();return}
  if(!wfPk){if(!wfBusy)wfData().then(d=>{if(d)drawWf(t)});
    wfLdShow();
    if(!wfTick)wfTick=setTimeout(()=>{wfTick=0;if(!wfPk&&!wfOff&&!document.getElementById('s4').hidden)drawWf(t)},400);semBare();return}
  const cs=getComputedStyle(document.documentElement),acc=cs.getPropertyValue('--accent').trim(),mut=cs.getPropertyValue('--line').trim(),warn=cs.getPropertyValue('--warn').trim()||'#d33';
  const ct=t!=null?t:pos,A=ct-zw/2,B=ct+zw/2,sx=v=>(v-A)/(B-A)*W;wfMap={A,B,W};
  if(sel){x.globalAlpha=.12;x.fillStyle=acc;x.fillRect(sx(sel.a),0,sx(sel.b)-sx(sel.a),H);x.globalAlpha=1}
  /* v374: 自動生成の範囲(黄色) */
  if(RG&&!isN()){const ra=RG.a==null?0:RG.a,rb=RG.b==null?VD:RG.b;x.save();x.globalAlpha=.10;x.fillStyle='#e8b33a';x.fillRect(sx(ra),0,sx(rb)-sx(ra),H);x.globalAlpha=1;x.fillStyle='#e8b33a';x.font='bold 11px sans-serif';
    if(RG.a!=null){x.fillRect(sx(ra)-1,0,2,H);x.fillText('範囲始',sx(ra)+4,H-4)}if(RG.b!=null){x.fillRect(sx(rb)-1,0,2,H);x.fillText('範囲終',sx(rb)-40,H-4)}x.restore()}
  const exactZoom=window.vcutMode&&!isN()&&zw<=0.5+1e-8;
  if(exactZoom)drawFramePeaks(x,A,B,W,H,sx,acc,mut);
  for(let px=0;px<W;px+=2){const t0=A+(B-A)*px/W,t1=A+(B-A)*(px+2)/W;if(exactZoom){const r=fromV((t0+t1)/2)?.r;if(r&&frameTimes(r))continue;}if(t1<0||t0>VD)continue;let m=0;for(let i=Math.max(0,Math.floor(t0*100));i<Math.ceil(t1*100)&&i<wfPk.length;i++)if(wfPk[i]>m)m=wfPk[i];
    const h=Math.max(1,m*(H-6));const inSel=sel&&t0>=sel.a&&t1<=sel.b+0.01;x.fillStyle=inSel?acc:mut;x.fillRect(px,(H-h)/2,1.5,h)}
  /* v384: ナレーションの声の波形は波形の下の段(#t_nw)に出す */
  if(isN()&&cur&&window.narApi){{const NP=window.narApi,nc=$('nw'),NW=nc.clientWidth,NH=nc.clientHeight;if(NW){if(nc.width!==NW*dp){nc.width=NW*dp;nc.height=NH*dp}const y=nc.getContext('2d');y.setTransform(dp,0,0,dp,0,0);y.clearRect(0,0,NW,NH);y.fillStyle='#ff8c1a';const W=NW,H=NH,x=y,sx=v=>(v-A)/(B-A)*NW;
    cur.list.forEach(g=>{if(!g.akey||!g.adur)return;const v0=g.va!=null?g.va:g.a,v1=v0+g.adur;if(v1<A||v0>B)return;
      const P=NP.pk(g.akey);if(!P){const Q=drawWf._q||(drawWf._q=new Set());if(!Q.has(g.akey)){Q.add(g.akey);NP.ensure(g.akey).then(b=>{if(b)drawWf()})}return}const o=(g.aoff||0)-v0;
      for(let px=Math.max(0,Math.floor(sx(v0)));px<Math.min(W,sx(v1));px+=2){const t0=Math.max(v0,A+(B-A)*px/W),t1=Math.min(v1,A+(B-A)*(px+2)/W);let m=0;
        for(let i=Math.floor((t0+o)*50);i<Math.ceil((t1+o)*50)&&i<P.length;i++)if(i>=0&&P[i]>m)m=P[i];
        const h=Math.max(1,m/255*(H-6));x.fillRect(px,(H-h)/2,1.5,h)}});
    y.fillStyle=warn;y.fillRect(W/2-1,0,2.5,H)}}}
  if(isN()){x.save();x.font='bold 11px sans-serif';SEC.forEach((c,i)=>{const s0=sx(c.s),e0=sx(secEnd(c)),on=i===nSel;x.globalAlpha=on?.18:.08;x.fillStyle=acc;x.fillRect(s0,0,Math.max(1,e0-s0),H);x.globalAlpha=1;
    x.fillStyle='#1c8c3c';x.fillRect(s0-1,0,on?4:2,H);x.fillText((i+1)+'始',s0+5,12);
    if(c.e!=null){x.fillStyle='#c0262d';x.fillRect(e0-2,0,on?4:2,H);x.fillText((i+1)+'終',e0-22,12)}});x.restore()}
  /* 動画のつなぎ目 */
  x.fillStyle=cs.getPropertyValue('--muted').trim();JOB.forEach(r=>{if(r.v0>A&&r.v0<B)x.fillRect(sx(r.v0),0,1,H)});
  /* v750: フリーズの所は水色・左上に「フリーズ」 */JOB.forEach(r=>{if(!r.fz||r.v1<A||r.v0>B)return;const X0=sx(r.v0),X1=sx(r.v1);x.save();x.fillStyle='rgba(110,210,255,.35)';x.fillRect(X0,0,Math.max(2,X1-X0),H);x.fillStyle='#6ed2ff';x.fillRect(X0,0,Math.max(2,X1-X0),2);x.font='bold 11px sans-serif';x.fillText('フリーズ',X0+4,13);x.restore()});
  /* v718: 中間点(カット画面と同じ見た目) */if(window.mkOf&&!isN()){x.fillStyle='#f5c400';JOB.forEach(r=>{if(r.blank||r.v1<A||r.v0>B)return;(window.mkOf(r.key)||[]).forEach(m=>{if(m<=r.a||m>=r.b)return;const X=sx(r.v0+(m-r.a));if(X<-8||X>W+8)return;x.fillRect(X-1.5,0,3,H);x.beginPath();x.moveTo(X-6,0);x.lineTo(X+6,0);x.lineTo(X,8);x.fill()})})}
  if(sel){x.fillStyle=acc;x.fillRect(sx(sel.a)-1,0,2,H);x.fillRect(sx(sel.b)-1,0,2,H);
    /* v184: アクティブな境目は太い線＋つまみ */
    if(wEdge&&wEdge.g===sel&&vmode!==sel){const X=sx(sel[wEdge.k]);x.fillRect(X-2,0,4,H);x.fillRect(X-6,0,12,12);x.fillRect(X-6,H-12,12,12)}
    /* v281: 動画モード(長押し)は、タイムラインのブロックのように枠で囲む */
    if(vmode===sel){const X0=sx(sel.a),X1=sx(sel.b);x.save();x.strokeStyle=acc;x.lineWidth=4;x.strokeRect(X0+2,2,Math.max(4,X1-X0-4),H-4);x.fillRect(X0-4,H/2-14,8,28);x.fillRect(X1-4,H/2-14,8,28);x.restore()}}
  if(cutPrev&&!cutPrev.sub){x.fillStyle='rgba(255,40,40,.38)';x.fillRect(sx(cutPrev.x),0,Math.max(2,sx(cutPrev.y)-sx(cutPrev.x)),H)}
  {const R=ceRng();if(R){x.fillStyle=getComputedStyle(document.body).backgroundColor||'#111';if(sx(R.a)>0)x.fillRect(0,0,sx(R.a),H);if(sx(R.b)<W)x.fillRect(sx(R.b),0,W-sx(R.b),H)}}
  try{semDraw(x,A,B,W,H,sx)}catch(e){console.warn('semDraw',e)}
  x.fillStyle=warn;x.fillRect(W/2-1,0,2.5,H);drawTx(A,B);try{semUi()}catch(e){console.warn('semUi',e)}}
/* v373: 文字のタイムライン。波形と同じ A〜B を描く。ブロックはタイムラインの字幕ブロック(.blk.l3)と同じ色・角丸・白文字 */
/* v881: 字幕タイムラインの一番左に「1」「2」(タイムラインページのレーン名と同じ見た目)。押すとその列がアクティブ(＋で入れる列)。1=自動・2=自分で追加 */
function txLbl(c,AR,RT){let w=c.parentNode;if(!w||w.id!=='t_txW'){const x=document.createElement('div');x.id='t_txW';x.style.cssText='position:relative';c.parentNode.insertBefore(x,c);x.appendChild(c);w=x}
  let L=document.getElementById('t_txL');if(!L){L=document.createElement('div');L.id='t_txL';L.style.cssText='position:absolute;left:0;top:0;bottom:0;width:44px;z-index:3;pointer-events:none';
    [0,1].forEach(r=>{const b=document.createElement('button');b.type='button';b.className='txLn';b.dataset.r=r;b.textContent=String(r+1);b.setAttribute('aria-label',r?'字幕タイムライン2(自分で追加)を選ぶ':'字幕タイムライン1(自動)を選ぶ');
      b.style.cssText='pointer-events:auto;position:absolute;left:2px;width:40px;box-sizing:border-box;padding:0;margin:0;border-radius:6px;border:2px solid var(--c3,#12867a);background:#241c16;color:var(--fg,#fff);font-size:14px;font-weight:700;min-height:0';
      b.onclick=e=>{e.stopPropagation();window.txAR=r;window.__arMan=pos;if(sel&&!sel.gap&&typeof sel.t==='string'&&(sel.ln===1?1:0)!==r){sel=null;try{showSel()}catch(_){}}drawWf();try{st(r?'字幕タイムライン2(自分で追加)を選びました':'字幕タイムライン1(自動)を選びました')}catch(_){}};L.appendChild(b)});w.appendChild(L)}
  [...L.children].forEach(b=>{const r=+b.dataset.r,[y,h]=RT(r),on=r===AR;b.style.top=(y+2)+'px';b.style.height=Math.max(10,h-4)+'px';b.style.background=on?'var(--accent)':'#241c16';b.style.color=on?'var(--accent-fg,#fff)':'var(--fg,#fff)';b.setAttribute('aria-pressed',String(on))})}
function drawTx(A,B){const c=$('tx');if(!c)return;const W=c.clientWidth,H=c.clientHeight;if(!W)return;const dp=devicePixelRatio||1;
  if(c.width!==W*dp){c.width=W*dp;c.height=H*dp}const x=c.getContext('2d');x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);
  const cs=getComputedStyle(document.documentElement),c3=cs.getPropertyValue('--c3').trim()||'#12867a',fg=cs.getPropertyValue('--fg').trim()||'#fff',warn=cs.getPropertyValue('--warn').trim()||'#d33';
  const sx=v=>(v-A)/(B-A)*W;txMap={A,B,W,rects:[],AR:0};
  /* v876: 2列。上=自動で作った字幕、下=自分で追加した字幕(g.ln===1)。選んでいる(なければ再生ヘッドの)クリップがある列は高く、もう一方は半分の高さ。v878: 2列の間に細い線 */
  const SL=(cur&&cur.list||[]).filter(q=>!q.gap&&typeof q.t==='string').sort((p,q)=>p.a-q.a),RW=new Map(SL.map(q=>[q,q.ln===1?1:0])),mid=(A+B)/2,hit=(sel&&RW.has(sel)?sel:null)||SL.find(q=>mid>=q.a&&mid<q.b)||null,AR=sel&&RW.has(sel)?RW.get(sel):window.txAR!=null?window.txAR:hit?RW.get(hit):0,hA=Math.round(H*2/3),hI=H-hA,RT=r=>r===AR?[AR===0?0:hI,hA]:[AR===0?hA:0,hI];txMap.AR=AR;txMap.by=AR===0?hA:hI;try{txLbl(c,AR,RT)}catch(_){}
  {const by=AR===0?hA:hI;x.fillStyle='rgba(255,255,255,.28)';x.fillRect(0,by-.5,W,1)}
  SL.forEach(g=>{if(g.b<=A||g.a>=B)return;const [RY,RH]=RT(RW.get(g)),Y0=RY+4,HH=RH-8,big=RH>H/2,X0=sx(g.a)+2,X1=sx(g.b)-2,w=Math.max(4,X1-X0);/* v866: 隣り合う字幕クリップの境目が見えるように、すき間を広げて縁を暗くする */
    /* v766: 変更済み=紫・⧉一括変更オンの時に変わる字幕=少し光る */const bl=window.bulkMode&&!g.ed,rs=window.subRng&&window.subRngSel&&window.subRngSel.has(g);x.save();if(bl){x.shadowColor='rgba(150,240,255,.95)';x.shadowBlur=10}x.fillStyle=g===window.magHit?'#e0443a':rs?'#ff8c1a':g.ed?'#7d5bd0':c3;/* v803: 当たった隣=赤 *//* v776: 範囲で選んだ字幕=オレンジ */x.beginPath();x.roundRect?x.roundRect(X0,Y0,w,HH,6):x.rect(X0,Y0,w,HH);x.fill();if(bl){x.shadowBlur=0;x.strokeStyle='rgba(190,250,255,.9)';x.lineWidth=1.5;x.stroke()}else{x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=1.5;x.stroke()}x.restore();
    if(g===sel||(txHi&&txHi.has(g))){x.strokeStyle=txHi&&txHi.has(g)?'#ffd23a':fg;x.lineWidth=txHi&&txHi.has(g)?3.5:2.5;x.stroke()}
    /* v578: グループは上に黄色の線(つながって見える) */
    /* v578: 文字は2段(入りきらない分は…) */
    x.save();x.beginPath();x.rect(X0+4,Y0,Math.max(0,w-8),HH);x.clip();x.fillStyle='#fff';x.font=(big?13:11)+'px '+(cs.getPropertyValue('--font').trim()||'sans-serif');x.textBaseline='middle';
    {const mw=Math.max(0,w-12),ch=[...g.t],ln=[''],NL=big?2:1;for(const c of ch){const k=ln.length-1;if(x.measureText(ln[k]+c).width>mw&&ln[k]){if(ln.length===NL){ln[NL-1]=ln[NL-1].slice(0,-1)+'…';break}ln.push(c)}else ln[k]+=c}
     const lh=big?17:13,y0=Y0+HH/2-(ln.length-1)*lh/2;ln.forEach((l,i)=>x.fillText(l,X0+6,y0+i*lh))}x.restore();
    txMap.rects.push([X0,X0+w,g,Y0,HH]);
    /* v804: 選んでいる字幕クリップの上の角に□(フェードイン・アウト)。三角形=フェードの長さ */
    if(g===sel&&!window.subRng){const pp=W/(B-A),D=g.b-g.a,fi=Math.min(g.fi||0,D),fo=Math.min(g.fo||0,D),F=window.fcv||(()=>u=>u),xi=X0+fi*pp,xo=X0+w-fo*pp;
      const ramp=(x0,len,dir,ck)=>{if(!(len>0))return;const f=F(ck);x.save();x.beginPath();for(let j=0;j<=16;j++){const u=j/16,px=x0+dir*u*len,py=Y0+HH-f(u)*HH;j?x.lineTo(px,py):x.moveTo(px,py)}
        x.strokeStyle='#fff';x.lineWidth=2;x.stroke();x.lineTo(x0,Y0);x.closePath();x.fillStyle='rgba(0,0,0,.35)';x.fill();x.restore()};
      ramp(X0,fi*pp,1,g.fic);ramp(X0+w,fo*pp,-1,g.foc);
      [xi,xo].forEach(bx=>{x.fillStyle='rgba(0,0,0,.55)';x.fillRect(bx-8,Y0,16,16);x.strokeStyle='#fff';x.lineWidth=2;x.strokeRect(bx-8,Y0,16,16)});txMap.fd={g,xi,xo,pp,y0:Y0}}});
  /* v819: グループは、まとまり全体を黄色の枠でぐるっと囲む(前は上に線だけで分かりにくかった) */
  {const G={};txMap.rects.forEach(([X0,X1,g,Y0,HH])=>{if(!g.grp)return;const q=G[g.grp]||(G[g.grp]=[X0,X1,Y0,Y0+HH]);q[0]=Math.min(q[0],X0);q[1]=Math.max(q[1],X1)});
   x.save();x.strokeStyle='#ffd23a';x.lineWidth=3;Object.values(G).forEach(([a,b,y0,y1])=>{x.beginPath();x.roundRect?x.roundRect(a-2,y0-2,b-a+4,y1-y0+4,8):x.rect(a-2,y0-2,b-a+4,y1-y0+4);x.stroke()});x.restore()}
  /* v942: 1つのクリップの中で改行している=青い枠、文字別編集(個別編集)をした=オレンジの枠(両方ならオレンジが内側) */
  {const nl=g=>{try{return String(brT(g)).includes('\n')}catch(_){return String(g.t).includes('\n')}},ce=g=>Array.isArray(g.cs)&&g.cs.some(c=>c&&(c.s||c.r||c.f||c.v||c.x||c.y));
   x.save();x.lineWidth=2.5;txMap.rects.forEach(([X0,X1,g,Y0,HH])=>{const w=X1-X0,fr=(d,col)=>{x.strokeStyle=col;x.beginPath();x.roundRect?x.roundRect(X0-d,Y0-d,w+2*d,HH+2*d,7):x.rect(X0-d,Y0-d,w+2*d,HH+2*d);x.stroke()};
     if(nl(g))fr(1.5,'#3a9bff');if(ce(g))fr(nl(g)?-1.5:1.5,'#ff8c1a')});x.restore()}
  if(txGhost&&cur&&cur.list.includes(txGhost.g)){const G0=txGhost,ok=lnCan(G0.g,G0.to),[RY,RH]=RT(G0.to),Y0=RY+4,HH=RH-8;x.save();x.setLineDash([6,4]);x.lineWidth=2.5;
    lnMem(G0.g).forEach(q=>{const X0=sx(q.a)+2,w=Math.max(4,sx(q.b)-2-X0);x.beginPath();x.roundRect?x.roundRect(X0,Y0,w,HH,6):x.rect(X0,Y0,w,HH);x.fillStyle=ok?'rgba(255,210,58,.35)':'rgba(255,60,60,.4)';x.fill();x.strokeStyle=ok?'#ffd23a':'#ff3c3c';x.stroke()});
    x.setLineDash([]);const q0=lnMem(G0.g)[0],tx0=Math.max(4,Math.min(W-130,sx(q0.a)+6));x.fillStyle='#fff';x.font='bold 12px sans-serif';x.textBaseline='middle';x.fillText(ok?'ここに入ります':'重なるので入れません',tx0,Y0+HH/2);x.restore()}
  if(cutPrev){x.fillStyle='rgba(255,40,40,.5)';const c0=sx(cutPrev.x),c1=sx(cutPrev.y);txMap.rects.forEach(([X0,X1,g,Y0,HH])=>{const a=Math.max(X0,c0),b=Math.min(X1,c1);if(b>a)x.fillRect(a,Y0,b-a,HH)})}
  /* v714: 🧲の目印。①の時は赤い線の代わりに│↔│ */
  if(!magMark(x,W,H,sx)){x.fillStyle=warn;x.fillRect(W/2-1,0,2.5,H)}}
let txMap=null,txHi=null,txGhost=null;
/* v804: 字幕クリップの□を横に引っぱる=フェードイン・アウトの長さ。長押し=曲線を選ぶ */
{const fdHit=e=>{const c=$('tx');if(!c||e.target!==c||!txMap||!txMap.fd||window.subRng||!cur)return null;const F=txMap.fd;if(F.g!==sel||!cur.list.includes(F.g))return null;
  const r=c.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;if(Y<F.y0||Y>F.y0+26)return null;const di=Math.abs(X-F.xi),dO=Math.abs(X-F.xo);if(Math.min(di,dO)>14)return null;return {k:di<=dO?'i':'o',F,X}};
 let FD=null;
 addEventListener('pointerdown',e=>{const h=fdHit(e);if(!h)return;e.stopImmediatePropagation();e.preventDefault();stopPlay();const g=h.F.g,k=h.k;
   FD={id:e.pointerId,g,k,x0:e.clientX,v0:g['f'+k]||0,pp:h.F.pp,mv:false};const d0=FD;
   d0.tm=setTimeout(()=>{if(FD!==d0||d0.mv)return;FD=null;try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}
     window.fdMenu&&window.fdMenu('v'+k,{t:'字幕のフェード'+(k==='i'?'イン':'アウト')+'の曲線',cur:g['f'+k+'c'],set:c=>{g['f'+k+'c']=c;save();drawWf()}})},550)},true);
 addEventListener('pointermove',e=>{const d=FD;if(!d||e.pointerId!==d.id)return;e.stopImmediatePropagation();const dx=e.clientX-d.x0;if(!d.mv&&Math.abs(dx)<6)return;if(!d.mv){d.mv=true;clearTimeout(d.tm)}
   const g=d.g,D=g.b-g.a,ot=d.k==='i'?g.fo||0:g.fi||0;let v=d.v0+(d.k==='i'?dx:-dx)/d.pp;v=Math.max(0,Math.min(Math.max(0,D-ot),v));v=Math.round(v*20)/20;
   if(v)g['f'+d.k]=v;else{delete g['f'+d.k];delete g['f'+d.k+'c']}if(v&&!g['f'+d.k+'c']&&window.fdDef)g['f'+d.k+'c']=window.fdDef();
   st('フェード'+(d.k==='i'?'イン ':'アウト ')+v.toFixed(2)+'秒');drawWf()},true);
 const fu=e=>{const d=FD;if(!d||e.pointerId!==d.id)return;e.stopImmediatePropagation();FD=null;fdHit.last=Date.now();clearTimeout(d.tm);if(d.mv){save();rKeep=true;drawWf()}};
 addEventListener('pointerup',fu,true);addEventListener('pointercancel',fu,true);
 addEventListener('click',e=>{if(e.target===$('tx')&&FD===null&&fdHit.last&&Date.now()-fdHit.last<400)e.stopImmediatePropagation()},true)}
/* v580: 「動画カット」「字幕調整」モード(▲の左のボタン)。波形と字幕クリップの上で
   タップ=再生ヘッドで分割／長押し→左右スワイプ=再生ヘッドからその側を削除／長押しして離す=再生ヘッドの所を削除。
   動画カット=動画を切って詰め、字幕も一緒に詰める(かかった分の文字も消す)。字幕調整=字幕クリップだけ。消した分は隣の字幕を伸ばす */
const subsAll=()=>(cur&&cur.list||[]).filter(q=>!q.gap&&typeof q.t==='string').sort((x,y)=>x.a-y.a);
/* v883: 字幕タイムラインの今アクティブな列(0=1 自動・1=2 自分で追加)。分割・削除・🧲・長さ変更などは、アクティブな列の字幕だけを相手にする(1と同じ動き) */
/* v884: 再生位置を動かした時は、今アクティブな字幕タイムラインの列の字幕だけを選ぶ(2の時に1へ移らない)。2で何も無い所はundefined */
function rowAt(t){const AR=txRow();if(AR===1){const g=cur.list.find(x=>!x.gap&&x.ln===1&&t>=x.a&&t<x.b);return g||undefined}return withGaps(cur.list.filter(x=>x.ln!==1)).find(x=>t>=x.a&&t<x.b)||null}
const txRow=()=>txMap&&txMap.AR!=null?txMap.AR:0,txR=q=>q&&!q.gap&&q.ln===1?1:0;
const subsL=()=>subsAll().filter(q=>txR(q)===txRow());
/* v883: 字幕クリップのタップ位置(X,Y)から、その列の字幕を探す(同じ時間に上下両方ある時に、押した列の字幕になる) */
const txHit=(X,Y)=>{const m=txMap;if(!m)return null;const row=Y==null?null:(Y<(m.by||0)?0:1);return m.rects.find(q=>X>=q[0]&&X<=q[1]&&(row==null||txR(q[2])===row))||null};
/* g の [x,y](動画の時間)にかかる文字を割合で消す */
const txCut=(g,x,y)=>{const ch=[...g.t],n=ch.length,d=Math.max(1e-6,g.b-g.a),i0=Math.max(0,Math.min(n,Math.round((x-g.a)/d*n))),i1=Math.max(i0,Math.min(n,Math.round((y-g.a)/d*n)));g.t=ch.slice(0,i0).join('')+ch.slice(i1).join('');delete g.w;delete g.words};
let cutT=null;
function cutToast(S,vid,op){/* vid=動画の写し(segSnap)。v930: op={msg,btn,mid:再生画面の真ん中に出す} */op=op||{};let e=$('cutT');if(!e){e=document.createElement('div');e.id='t_cutT';e.style.cssText='position:fixed;z-index:100003;display:flex;align-items:center;gap:12px;background:rgba(0,0,0,.85);color:#fff;font:700 15px/1.3 sans-serif;padding:6px 8px 6px 16px;border-radius:10px;transform:translateX(-50%)';
    e.innerHTML='<span>削除しました</span><button type="button" style="min-height:36px;padding:0 16px;font:700 15px sans-serif;border-radius:8px;border:0;background:#ffd23a;color:#000">戻す</button>';document.body.appendChild(e)}
  e.querySelector('span').textContent=op.msg||'削除しました';e.querySelector('button').textContent=op.btn||'戻す';
  const pl=$('pl'),ref=op.mid&&pl&&pl.offsetParent?pl:$('lt')&&$('lt').offsetParent?$('lt'):($('tx')||$('wf')),r=ref.getBoundingClientRect();e.style.left=(r.left+r.width/2)+'px';if(op.mid){e.style.top=(r.top+r.height/2)+'px';e.style.transform='translate(-50%,-50%)'}else{e.style.top=Math.max(4,r.top)+'px';e.style.transform='translateX(-50%)'}e.hidden=false;
  e.querySelector('button').onclick=()=>{e.hidden=true;clearTimeout(cutT);if(vid&&window.segRest)window.segRest(vid);applySnap(S,'戻しました');uhFix();drawWf()};
  clearTimeout(cutT);cutT=setTimeout(()=>{e.hidden=true},3000)}
/* 削除する部分の色(波形と字幕クリップ)。side=1 再生ヘッドから後ろ、-1 前、0 クリップごと */
let cutPrev=null;
/* v718: 再生ヘッドの前後の中間点(無ければその範囲の端)。動画の時間で [x0,y1] */
function mkLim(r,t){let x0=r.v0,y1=r.v1;const ms=!r.blank&&window.mkOf?window.mkOf(r.key):null;(ms||[]).forEach(m=>{if(m<=r.a||m>=r.b)return;const v=r.v0+(m-r.a);if(v<t-0.01&&v>x0)x0=v;if(v>t+0.01&&v<y1)y1=v});return {x0,y1}}
function cutPv(side){const t=pos;let x,y,sub=false;
  if(window.vcutMode){const f=fromV(t);if(!f){cutPrev=null;drawWf();return}const r=f.r,M=mkLim(r,t);x=side>0?t:M.x0;y=side<0?t:M.y1}
  else{const g=subsL().find(q=>t>=q.a&&t<=q.b);if(!g){cutPrev=null;drawWf();return}sub=true;x=side>0?t:g.a;y=side<0?t:g.b}
  cutPrev={x,y,sub};drawWf()}
/* 字幕だけ: 分割 */
function subSplit(t){const g=subsL().find(q=>t>q.a+0.1&&t<q.b-0.1);if(!g){st('再生ヘッドを字幕クリップの中に合わせてください');return}
  const ch=[...g.t];if(ch.length<2){st('1文字なので分割できません');return}const k=Math.max(1,Math.min(ch.length-1,Math.round((t-g.a)/(g.b-g.a)*ch.length)));const g2={...g,a:t,t:ch.slice(k).join('')};delete g2.w;delete g2.words;['ka','oa','ca','va','vka','voa'].forEach(z=>delete g2[z]);
  g.t=ch.slice(0,k).join('');delete g.w;delete g.words;g.b=t;delete g.cb;delete g.kb;delete g.ob;const L=cur.list;L.splice(L.indexOf(g)+1,0,g2);sel=g2;save();drawResults();drawWf();st('分割しました')}
/* 字幕だけ: 削除して隣を伸ばす。side=1 再生ヘッドから後ろ、-1 前、0 クリップごと */
function subDel(t,side){const L=subsL(),g=L.find(q=>t>=q.a&&t<=q.b);if(!g){st('再生ヘッドを字幕クリップの中に合わせてください');return}const S=uhSnap(),i=L.indexOf(g),p=L[i-1],n=L[i+1],adj=(x,y)=>Math.abs(x-y)<0.35;
  if(side===0||(side>0&&t<=g.a+0.05)||(side<0&&t>=g.b-0.05)){cur.list.splice(cur.list.indexOf(g),1)}/* v887: 消した所は空けたまま(隣の字幕を伸ばさない) */
  else if(side>0){txCut(g,t,g.b);g.b=t;if(!g.t)cur.list.splice(cur.list.indexOf(g),1)}
  else{txCut(g,g.a,t);g.a=t;if(!g.t)cur.list.splice(cur.list.indexOf(g),1)}
  sel=null;save();rKeep=true;drawResults();drawWf();cutToast(S,false)}
/* 動画: 分割 */
/* v718: タップ=再生ヘッドの所に中間点(黄色い線)を置く/そこにあれば消す。カット画面と同じ(動画は分けない=タイムラインに隙間ができない) */
function vidSplit(t){const f=fromV(t);if(!f||f.r.blank||!wfMap){st('ここには置けません');return}const ms=window.mkOf&&window.mkOf(f.r.key,true);if(!ms){st('ここには置けません');return}
  const px=(wfMap.B-wfMap.A)*6/wfMap.W,k=ms.findIndex(q=>Math.abs(q-f.t)<px);if(k>=0){ms.splice(k,1);st('中間点を消しました')}else{ms.push(f.t);ms.sort((a,b)=>a-b);st('中間点を置きました')}
  /* v723: 中間点も↺で戻せる */uhPush();drawWf()}
/* v1035: 動画を消した後の決まり: 同じ列(字幕1・字幕2)の字幕クリップは重ねない。前のクリップのお尻が次の頭より後ろなら、次の頭まで縮める */
/* v1039: 字幕クリップ(グループは全部)を字幕タイムライン1(to=0)/2(to=1)へ移す。移す先に重なる字幕があれば移さない */
const lnMem=g=>g.grp?grpOf(cur.list,g):[g];
function lnCan(g,to){const L=cur.list,M=lnMem(g),a=Math.min(...M.map(x=>x.a)),b=Math.max(...M.map(x=>x.b));return !L.some(x=>x&&!x.gap&&typeof x.t==='string'&&!M.includes(x)&&(x.ln===1?1:0)===to&&x.a<b-0.02&&x.b>a+0.02)}
/* v1041: 動かしている間の「ここに入ります」の見本(txGhost={g,to}) */
const lnGhost=(g,to)=>{const n=g&&to!=null&&to!==txR(g)?{g,to}:null;if((n&&n.to)!==(txGhost&&txGhost.to)||(n&&n.g)!==(txGhost&&txGhost.g)){txGhost=n;drawWf()}};
function lnMove(g,to){const L=cur.list,M=lnMem(g);txGhost=null;
  if(!lnCan(g,to)){try{st('字幕タイムライン'+(to+1)+'の同じ時間に字幕があるので移せません')}catch(_){}drawWf();return false}
  const S=uhSnap(),AR0=txRow();M.forEach(x=>{if(to===1)x.ln=1;else delete x.ln});/* 列の高さは変えない(移った先が見えるように) */window.txAR=AR0;sel=null;try{showSel()}catch(_){}save();rKeep=true;drawResults();drawWf();
  try{cutToast(S,false,{msg:'字幕タイムライン'+(to+1)+'へ移しました',btn:'元に戻す',mid:true})}catch(_){}return true}
window.lnMove=(g,to)=>lnMove(g,to);
function laneFix(list){[0,1].forEach(r=>{const L=(list||[]).filter(g=>g&&!g.gap&&typeof g.t==='string'&&(g.ln===1?1:0)===r).sort((x,y)=>x.a-y.a);for(let i=0;i+1<L.length;i++){const p=L[i],n=L[i+1];if(p.b>n.a+0.02){p.b=Math.max(p.a+0.05,n.a);delete p.cb;ann([p])}}})}
/* 動画: [x,y]を削除して詰める。字幕も詰め、かかった分の文字も消す */
function vidDel(t,side){const f=fromV(t);if(!f)return;const r=f.r,M=mkLim(r,t);let x=side>0?t:M.x0,y=side<0?t:M.y1;if(y-x<0.05){st('ここでは削除できません');return}
  const S=uhSnap(),SV=window.segSnap&&window.segSnap();
  subsAll().forEach(g=>{if(g.b<=x+1e-3||g.a>=y-1e-3)return;if(g.a>=x-1e-3&&g.b<=y+1e-3){cur.list.splice(cur.list.indexOf(g),1);return}
    txCut(g,Math.max(g.a,x),Math.min(g.b,y));if(!g.t){cur.list.splice(cur.list.indexOf(g),1);return}if(g.a<x&&g.b<=y+1e-3)g.b=x;else if(g.a>=x-1e-3&&g.b>y)g.a=y;/* v1035: 削った字幕は、見えている端で元の動画の時間を付け直す(前の範囲の外の時間が残って、消えたり長く伸びたりしていた) */delete g.ca;delete g.cb});
  ann(cur.list);let ok;
  if(r.blank){const d=r.v1-r.v0;ok=true;if(x<=r.v0+1e-3&&y>=r.v1-1e-3)window.blankDel&&window.blankDel(r.key);else ok=window.blankFit&&window.blankFit(r.key,x<=r.v0+1e-3?y-r.v0:0,x<=r.v0+1e-3?d:x-r.v0)}
  else ok=window.clipCut&&window.clipCut(r.key,r.a+(x-r.v0),r.a+(y-r.v0));
  if(!ok){applySnap(S,'');st('ここでは削除できません');return}
  /* v721: 削除した所に再生ヘッドを残す(最初の字幕=先頭へ飛ばない) */reJob();laneFix(cur.list);sel=null;save();showAt(Math.min(x,VD));rKeep=true;drawResults();drawWf();cutToast(S,SV||null)}
window.subFrameCut=()=>{
  if(!window.vcutMode||isN())return;
  stopPlay();
  const fr=videoFrameAt(pos);
  if(!fr){const state=wfFrames.get(fromV(pos)?.r.file);st(state?.done&&!state.times?'この動画のフレーム時刻を取得できません':state&&!state.done?'フレーム時刻を読み込み中です':'動画のコマに再生ヘッドを合わせてください');return}
  const S=uhSnap(),SV=window.segSnap&&window.segSnap();
  if(!window.clipCut(fr.r.key,fr.sourceA,fr.sourceB,fr.r.seg)){st('このコマを削除できません');return}
  reJob();laneFix(cur.list);sel=null;save();showAt(Math.min(fr.a,VD));rKeep=true;drawResults();showOv(pos);drawWf();cutToast(S,SV||null,{msg:'1コマ削除しました'});
};
/* 波形と字幕クリップの操作(モードの時だけ。他の操作より先に受け取る) */
/* v714: 🧲マグネット(字幕の時だけ)。再生ヘッドが字幕のつなぎ目の近くに来たら引っ付く。
   ①隣り合う2つの間(±8px)=│↔│ 長押しスライドで両方の長さが変わる
   ②つなぎ目の少し右(8〜20px)=│←│ 右のクリップの頭を動かす(短くすると隙間ができる/伸ばすと左のクリップがその分短くなる)
   ③少し左=│→│ 左のクリップのお尻を動かす(②の逆)。離れた端(隙間の端)も20px以内なら│←│/│→│ */
const MG1=8,MG2=20;
function magAt(t){if(!window.magOn||!window.adjMode||isN()||!cur||!wfMap)return null;const pps=wfMap.W/(wfMap.B-wfMap.A),L=subsL(),C=[];
  L.forEach((g,i)=>{const n=L[i+1];if(n&&Math.abs(n.a-g.b)<0.05)C.push({b:g.b,p:g,n});else{C.push({b:g.b,p:g,n:null});if(n)C.push({b:n.a,p:null,n})}});if(L[0])C.push({b:L[0].a,p:null,n:L[0]});
  let best=null,bd=MG2+1e-6;C.forEach(c=>{const d=Math.abs(t-c.b)*pps;if(d<bd){bd=d;best=c}});if(!best)return null;
  const d=(t-best.b)*pps,snap=Math.abs(d)<=MG1;let k;
  if(best.p&&best.n)k=snap?'both':d<0?'L':'R'/* v798: 再生ヘッドがつなぎ目の左=左のクリップ(→)・右=右のクリップ(←)(前は逆だった) */;else k=best.n?'R':'L';
  const p=best.p||(k==='R'?L[L.indexOf(best.n)-1]:null)||null,n=best.n||(k==='L'?L[L.indexOf(best.p)+1]:null)||null;return {k,b:best.b,p,n,snap}}
window.magAt=magAt;let magG=null;
/* 字幕クリップの段の目印 │↔│ │←│ │→│ */
function magMark(x,W,H,sx){if(magG&&!window.adjMode)magG=null;const m=magG?magG.mk:magAt(pos);if(!m)return false;const X=sx(magG?magG.edge():m.b);if(X<-20||X>W+20)return false;
  const C=m.k==='both'?'#ffd23a':'#fff';x.save();x.fillStyle=C;x.fillRect(X-7,0,2.5,H);x.fillRect(X+4.5,0,2.5,H);x.fillStyle='rgba(0,0,0,.78)';x.beginPath();x.roundRect?x.roundRect(X-17,H/2-11,34,22,6):x.rect(X-17,H/2-11,34,22);x.fill();
  x.fillStyle=C;x.font='bold 15px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(m.k==='both'?'↔':m.k==='R'?'←':'→',X,H/2+1);x.restore();return m.k==='both'}
/* 長押しスライド: e0=動かす境目の元の時間, dt=動かした分 */
function magMove(G,dt){const m=G.mg,o=m.o;let t=m.e0+dt;
  /* v898: もう1つの字幕タイムラインの列の字幕の端(頭・お尻)にも🧲(8px以内で引っ付く・コリと振動) */
  {const pps=wfMap?wfMap.W/(wfMap.B-wfMap.A):0;let sn=null;if(pps>0){let bd=MG1/pps;const me=txRow();subsAll().forEach(q=>{if(!q||q.gap||txR(q)===me)return;[q.a,q.b].forEach(e=>{const d=Math.abs(t-e);if(d<bd){bd=d;sn=e}})})}
   if(sn!=null){t=sn;if(G.osn!==sn)try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}}G.osn=sn;window.__oSnap=sn}
  /* v900: 左が空白字幕なら、つなぎ目を動かすと空白の長さが変わる(右の字幕は縮めない・離すと後ろへずれる) */
  if(blK(o.p,'b')&&(m.k==='both'||m.k==='L')){t=Math.max(o.p.a+0.2,Math.min(o.p.a+600,t));o.p.b=t;m.t=t;drawWf(m.pos);return}
  if(m.k==='both'){t=Math.max(o.p.a+0.2,Math.min(o.n.b-0.2,t));o.p.b=t;o.n.a=t}
  /* v803: ←→は隣のクリップに食い込まない。隣に当たったら「コリ」と振動して、当たった隣のクリップを赤くする(引っ付きはしない) */
  else if(m.k==='R'){const lo=o.p?Math.min(m.pb,o.n.b-0.2):0;let hit=null;if(t<=lo){t=lo;hit=o.p||null}t=Math.min(o.n.b-0.2,t);o.n.a=t;magHitSet(G,hit)}
  else{const hi=o.n?Math.max(m.na,o.p.a+0.2):VD;let hit=null;if(t>=hi){t=hi;hit=o.n||null}t=Math.max(o.p.a+0.2,t);o.p.b=t;magHitSet(G,hit)}
  m.t=t;drawWf(m.pos)}
function magHitSet(G,h){if(h&&!G.hit){try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}}G.hit=!!h;window.magHit=h||null}
/* 波形と字幕クリップの操作(モードの時だけ。他の操作より先に受け取る) */
['wf','tx'].forEach(id=>{const c=$(id);if(!c)return;let G=null;const on=()=>(window.vcutMode||window.adjMode)&&!isN();
  c.addEventListener('touchmove',e=>{if(G)e.preventDefault()},{passive:false,capture:true});
  c.addEventListener('pointerdown',e=>{if(!on()||!cur)return;
    /* v714: 2本目の指=今の操作をやめて、波形のピンチ(拡大・縮小)へ渡す */
    if(G&&id==='wf'&&e.pointerId!==G.id&&!G.lp&&!G.mg){clearTimeout(G.tm);G=null;cutPrev=null;return}
    e.stopImmediatePropagation();if(G)return;const m=id==='wf'?wfMap:txMap;if(!m)return;try{c.setPointerCapture(e.pointerId)}catch(_){}
    if(id==='wf'){ptrs.set(e.pointerId,e.clientX);ptY.set(e.pointerId,e.clientY)}
    G={id:e.pointerId,x0:e.clientX,y0:e.clientY,t0:pos,sc:(m.B-m.A)/m.W,lp:false,mv:false,dir:0,X:e.clientX-c.getBoundingClientRect().left,Y:e.clientY-c.getBoundingClientRect().top,mk:(q=>q?q.k+'@'+q.b.toFixed(3):'')(magAt(pos))};const g0=G;
    /* v1053 */if(id==='wf'&&semSel&&semKH(G.X,G.Y,c.clientHeight)){G.sk=semKS();return}
    /* v1016: 選んでいるSE(白い枠)の中を長押し=そのSEを削除(クリップの削除はしない) */if(id==='wf'&&semSel&&wfMap){const q=wfMap,h=semHit(q.A+(q.B-q.A)*G.X/q.W);if(h===semSel){G.tm=setTimeout(()=>{if(G!==g0||g0.mv||g0.sv)return;g0.ig=true;semDel()},450);return}}
    G.tm=setTimeout(()=>{if(G!==g0||g0.mv)return;/* v785: ✂️がオフの時は、つなぎ目のスライド以外の長押し(削除)はしない */if(!magAt(pos)&&!window.cutOn&&id==='tx'){/* v822: 字幕クリップの長押し→横にスワイプ=隣に重ねて1つにする */const h=txMap&&txMap.rects.find(q=>g0.X>=q[0]&&g0.X<=q[1]);if(h&&!h[2].gap){/* v962: 長押し移動(v935)は削除。長押し→横にスワイプ=隣に重ねて1つにする(v822)に戻す */g0.mrg={g:h[2],dr:false,nt:null,nr:null};stopPlay();try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}txHi=new Set([h[2]]);drawWf();st('横にスワイプ=隣に重ねて1つにします');return}}
      if(!magAt(pos)&&!window.cutOn){g0.ig=true;try{navigator.vibrate&&navigator.vibrate(10)}catch(_){}st('✂️をオンにすると、長押しで削除できます');return}g0.lp=true;stopPlay();try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}st('');
      const mk=magAt(pos);if(mk){const e0=mk.b,o={p:mk.p,n:mk.n};g0.mg={k:mk.k,o,e0,t:e0,pos,off:pos-e0,pb:o.p?o.p.b:0,na:o.n?o.n.a:0,S:uhSnap()};magG={mk,edge:()=>g0.mg.t};
        st(mk.k==='both'?'左右にスライド=両方の長さが変わります':mk.k==='R'?'左右にスライド=右のクリップの長さが変わります（隣には食い込みません）':'左右にスライド=左のクリップの長さが変わります（隣には食い込みません）');drawWf();return}
      cutPv(0)},450)},true);
  c.addEventListener('pointermove',e=>{if(!G||e.pointerId!==G.id)return;e.stopImmediatePropagation();const dx=e.clientX-G.x0;if(id==='wf'){ptrs.set(e.pointerId,e.clientX);ptY.set(e.pointerId,e.clientY)}
    if(G.sk){semKM(G.sk,dx);return}/* v1053 */
    /* v1040: ✂️・字幕調整のモードでも、字幕クリップを長押しして上下に動かす=字幕タイムライン1↔2へ移す */
    if(id==='tx'&&!G.vr&&(G.mrg&&!G.mrg.dr||G.mg&&Math.abs(dx)<10||G.lp&&!G.mg&&!G.dir)){const dy=e.clientY-G.y0;if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){const h=txHit(G.X,G.Y);if(h&&!h[2].gap){if(G.mg){if(Math.abs(G.mg.t-G.mg.e0)>1e-4)applySnap(G.mg.S,'');G.mg=null;magG=null;window.magHit=null}G.vr={g:h[2],to:null};cutPrev=null;txHi=new Set([h[2]]);drawWf()}}}
    if(G.vr){const r=c.getBoundingClientRect(),to=(e.clientY-r.top)<(txMap.by||0)?0:1;if(to!==G.vr.to){G.vr.to=to;if(to!==txR(G.vr.g)){try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}st(lnCan(G.vr.g,to)?'離すと字幕タイムライン'+(to+1)+'へ移します':'字幕タイムライン'+(to+1)+'の同じ時間に字幕があります')}else st('')}lnGhost(G.vr.g,to);return}
    if(G.mg){magMove(G,-dx*G.sc);return}
    if(G.mvc){const b=G.mvc,g=b.g;if(!b.dr&&Math.abs(dx)>10)b.dr=true;if(b.dr){const d=b.b0-b.a0;let a=b.a0+dx*G.sc,hit=null;if(a<=b.lo){a=b.lo;hit=b.pv}if(a+d>=b.hi){a=b.hi-d;hit=b.nx}g.a=a;g.b=a+d;magHitSet(G,hit);drawWf()}return}
    if(G.mrg){const b=G.mrg;if(!b.dr&&Math.abs(dx)>10)b.dr=true;if(b.dr){const r=c.getBoundingClientRect(),X=e.clientX-r.left,m=txMap,t=m.A+(m.B-m.A)*X/m.W,cand=cur.list.find(q=>!q.gap&&typeof q.t==='string'&&txR(q)===txR(b.g)&&t>=q.a&&t<=q.b)||withGaps(cur.list).find(q=>q.gap&&t>=q.a&&t<=q.b),T=mergeTarget(cur.list,b.g,cand,dx>0?1:-1),nt=T?T.nt:null;
        if(nt&&nt!==b.nt){try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}}b.nt=nt;b.nr=T?T.nr:null;txHi=new Set([b.g,...(nt?[nt]:[])]);drawWf()}return}
    if(G.lp){const d=Math.abs(dx)>16?-Math.sign(dx):0;if(d!==G.dir){G.dir=d;/* v804: 一度スライドしてから真ん中に戻す=何も消さない */if(d)G.sw=true;if(!d&&G.sw){cutPrev=null;drawWf();st('離すと何も削除しません')}else{st('');cutPv(d)}}return}
    /* v1014: SEを選んでいる間の上下スライド=そのSEの音量 */if(G.sv){e.preventDefault();semVol(G.sv,e.clientY-G.y0);return}if(id==='wf'&&!G.mv&&!G.lp&&semVolOn(dx,e.clientY-G.y0)){clearTimeout(G.tm);G.sv={m:semSel,v0:seP(semSel).v,sc:Math.max(10,c.clientHeight/2-4)};stopPlay();return}
    if(!G.mv&&Math.abs(dx)<8&&Math.abs(e.clientY-G.y0)<8)return;if(!G.mv){G.mv=true;clearTimeout(G.tm);stopPlay()}
    let t=Math.max(0,Math.min(VD,G.t0-dx*G.sc));{const mk=magAt(t);if(mk&&mk.snap)t=mk.b;
      /* v715: くっついた時の手応え。←→=コリ、↔=コリコリ */const kk=mk?mk.k+'@'+mk.b.toFixed(3):'';if(kk!==G.mk){G.mk=kk;window.__magBuzz=(window.__magBuzz||0)+(mk?1:0);if(mk)try{navigator.vibrate&&navigator.vibrate(mk.k==='both'?[12,70,12]:12)}catch(_){}}}
    if(window.vcutMode&&videoFrameAt(t)?.a===pos)return;
    showAt(t);selAtPos(pos);showOv(pos)/* v719: 字幕も再生ヘッドの所に変える */;posSet=true;paT=null;drawWf()},true);
  const up=e=>{if(!G||e.pointerId!==G.id)return;e.stopImmediatePropagation();if(id==='wf'){ptrs.delete(e.pointerId);ptY.delete(e.pointerId)}const g=G;G=null;clearTimeout(g.tm);
    if(g.sv){semVolEnd(g.sv);return}
    if(g.sk){semKE(g.sk);return}/* v1053 */
    if(g.vr){txHi=null;cutPrev=null;st('');txGhost=null;if(e.type==='pointerup'&&g.vr.to!=null&&g.vr.to!==txR(g.vr.g))lnMove(g.vr.g,g.vr.to);else drawWf();return}
    if(g.mvc){const b=g.mvc;txHi=null;window.magHit=null;st('');if(e.type==='pointerup'&&b.dr&&Math.abs(b.g.a-b.a0)>1e-4){save();rKeep=true;drawResults();drawWf();st('クリップを動かしました');return}if(b.dr){b.g.a=b.a0;b.g.b=b.b0}drawWf();return}
    if(g.mrg){const b=g.mrg;txHi=null;st('');if(e.type==='pointerup'&&b.dr&&b.nt){mergeApply(b.g,b.nt,b.nr,cur.list);return}drawWf();if(e.type==='pointerup'&&!b.dr)try{showFn('長押ししてから横にスワイプすると、隣と1つにできます')}catch(_){}return}
    if(g.mg){magG=null;window.magHit=null;const ch=Math.abs(g.mg.t-g.mg.e0)>1e-4;if(e.type!=='pointerup'||!ch){if(ch)applySnap(g.mg.S,'');st('');drawWf();return}
      {const bp=g.mg.o.p;if(blK(bp,'b')&&(g.mg.k==='both'||g.mg.k==='L'))blLen(bp,bp.b-bp.a)}/* v900 */
      save();rKeep=true;drawResults();drawWf();st('長さを変えました');return}
    if(e.type!=='pointerup'){st('');cutPrev=null;drawWf();return}
    if(g.lp){st('');cutPrev=null;drawWf();if(g.sw&&!g.dir){st('削除しませんでした');return}if(window.vcutMode)vidDel(pos,g.dir);else subDel(pos,g.dir);return}if(g.ig||g.mv)return;
    if(window.grpMode&&id==='tx'&&txMap){const h=txHit(g.X,g.Y);if(h)grpTap(h[2]);return}
    /* v1012: 波形のSEの色の所をタップ=そのSEを選ぶ(動画のモードでも切らない)。他の所をタップ=選ぶのをやめる */if(id==='wf'&&wfMap){const m=wfMap,h=semHit(m.A+(m.B-m.A)*g.X/m.W);if(h&&h===semSel){semOk();return}/* v1016: 白い枠の中をもう一度タップ=決定 */if(h){semSel=h;drawWf();return}if(semSel){semSel=null;drawWf()}}
    if(window.vcutMode){vidSplit(pos);return}/* v713: 字幕調整のタップ=分割は止める */
    /* v714: 字幕の時、字幕クリップをダブルタップ=修正(オフが無くなったので) */
    if(id==='tx'&&txMap){const h=txHit(g.X,g.Y);if(!h)return;const now=Date.now(),T=c._mtap;
      if(T&&T.g===h[2]&&now-T.t<420){c._mtap=null;rKeep=true;pick(h[2]);editRow(cur.r,cur.list,h[2]);return}c._mtap={g:h[2],t:now};rKeep=true;pick(h[2])}};
  c.addEventListener('pointerup',up,true);c.addEventListener('pointercancel',up,true);
  c.addEventListener('click',e=>{if(on())e.stopImmediatePropagation()},true)});
window.adjSt=m=>st(m);window.adjDraw=()=>{txHi=null;drawWf()};
window.subFrameSnap=()=>{if(!isN()&&!playing()){showAt(pos);drawWf()}};
/* v776: 範囲モード。オンの間は字幕タイムライン(波形・字幕クリップ)の操作をここで全部受け取る。
   タップ=1つずつ選ぶ/外す、長押ししてなぞる=ここからここまで選ぶ、横スワイプ=再生位置を動かす。選べるのは変更済みでない字幕だけ。長さ・位置は変えられない。
   選んだ字幕の見た目を変えると、選んだ字幕全部に入る(edScan) */
window.subRng=false;window.subRngSel=new Set();
{const ok=g=>edOk(g)&&!g.ed;
 window.subRngSet=on=>{on=!!on;window.subRng=on;window.bulkMode=false;window.subRngSel=new Set(on&&cur?cur.list.filter(ok):[]);const b=document.getElementById('t_bulk');if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label','一括変更'+(on?'オン':'オフ'))}
   document.body.classList.toggle('rngOn',on);txHi=null;wEdge=null;vmode=null;try{drawWf()}catch(_){}st(on?'⧉一括変更オン：変更済みでない字幕を全部選びました。タップ=1つずつ外す、長押ししてなぞる=まとめて外す':'⧉一括変更オフ')};
 let R=null,PZ=null;const P=new Map();/* v778: 2本指=波形の横幅をピンチで変える(いつも通り) */const isT=c=>c&&(c.id==='t_wf'||c.id==='t_tx');
 const tAt=(r,X)=>{const m=txMap||wfMap;return m?m.A+(m.B-m.A)*X/r.width:0};
 const gAt=t=>cur&&cur.list.find(q=>!q.gap&&typeof q.t==='string'&&t>=q.a&&t<q.b);
 const hitG=(c,r,X,Y)=>{if(c.id==='t_tx'&&txMap){const h=txHit(X,Y);return h?h[2]:null}return gAt(tAt(r,X))};
 const span=(d,g)=>{const L=cur.list,i0=L.indexOf(d.g0),i1=L.indexOf(g);if(i0<0||i1<0)return;const S=new Set(d.base);L.slice(Math.min(i0,i1),Math.max(i0,i1)+1).forEach(q=>S.delete(q));/* v777: なぞった所を外す */window.subRngSel=S;drawWf()};
 addEventListener('pointerdown',e=>{if(!window.subRng||!isT(e.target))return;e.stopImmediatePropagation();const c=e.target,r=c.getBoundingClientRect();try{c.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,e.clientX);if(P.size===2){if(R){clearTimeout(R.tm);R=null}const [x1,x2]=[...P.values()];PZ={d0:Math.max(20,Math.abs(x2-x1)),w0:zw};return}if(R||!cur||P.size>2)return;
   const d={c,id:e.pointerId,x0:e.clientX,y0:e.clientY,t0:pos,r,lp:false,mv:false,base:new Set(window.subRngSel),g0:hitG(c,r,e.clientX-r.left,e.clientY-r.top)};R=d;
   d.tm=setTimeout(()=>{if(R!==d||d.mv||!d.g0)return;d.lp=true;stopPlay();try{navigator.vibrate&&navigator.vibrate(25)}catch(_){}span(d,d.g0)},450)},true);
 addEventListener('pointermove',e=>{if(P.has(e.pointerId))P.set(e.pointerId,e.clientX);if(PZ){if(P.size<2)return;e.stopImmediatePropagation();const [x1,x2]=[...P.values()],dd=Math.max(20,Math.abs(x2-x1));zw=Math.max(0.5,Math.min(Math.max(2,VD+2),PZ.w0*PZ.d0/dd));drawWf();return}const d=R;if(!d||e.pointerId!==d.id)return;e.stopImmediatePropagation();const dx=e.clientX-d.x0,m=txMap||wfMap;if(!m)return;const sc=(m.B-m.A)/d.r.width;
   if(d.lp){const X=e.clientX-d.r.left,W=d.r.width;if(X<28||X>W-28){const t=Math.max(0,Math.min(VD,pos+(X<28?-1:1)*sc*10));showAt(t);drawWf(t)}const g=hitG(d.c,d.r,X,d.y0-d.r.top);if(g)span(d,g);return}
   if(!d.mv){if(Math.abs(dx)<8&&Math.abs(e.clientY-d.y0)<8)return;clearTimeout(d.tm);d.mv=true;d.vt=Math.abs(e.clientY-d.y0)>Math.abs(dx);if(!d.vt)stopPlay()}
   if(d.vt)return;const t=Math.max(0,Math.min(VD,d.t0-dx*sc));showAt(t);drawWf(t)},true);
 const up=e=>{P.delete(e.pointerId);if(PZ){if(P.size<2)PZ=null;e.stopImmediatePropagation();return}const d=R;if(!d||e.pointerId!==d.id)return;e.stopImmediatePropagation();R=null;clearTimeout(d.tm);if(e.type!=='pointerup'){drawWf();return}
   const n=()=>st('⧉一括変更：'+window.subRngSel.size+'個選んでいます');
   if(d.lp){n();drawWf();return}if(d.mv)return;const g=d.g0;if(!g)return;if(!ok(g)){st('変更済みの字幕は選べません');return}
   if(window.subRngSel.has(g)){window.subRngSel.delete(g);if(sel===g){const q=[...window.subRngSel].pop();if(q)pick(q)}}else{window.subRngSel.add(g);pick(g);showAt(g.a+0.01)}n();drawWf()};
 addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
 addEventListener('click',e=>{if(window.subRng&&isT(e.target))e.stopImmediatePropagation()},true);
 addEventListener('touchmove',e=>{if(PZ||(R&&(R.lp||(R.mv&&!R.vt))))e.preventDefault()},{passive:false,capture:true})}

/* v383: 文字のタイムラインのボックスの端(±16px)をなぞる=その字幕の長さを変える(隣には重ならない)。端を長押し→なぞる=隣のボックスの端も一緒に動く */
{const tc=$('tx');if(tc){let D=null;
 tc.addEventListener('touchmove',e=>{if(D&&(D.mv||D.lk||D.body&&D.body.lp))e.preventDefault()},{passive:false});
 tc.addEventListener('pointerdown',e=>{D=null;if(window.adjMode||window.vcutMode||!txMap||!cur)return;const r=tc.getBoundingClientRect(),X=e.clientX-r.left,m=txMap,sx=v=>(v-m.A)/(m.B-m.A)*m.W,TR=e.clientY-r.top<(m.by||0)?0:1;
   /* v578: 字幕クリップの真ん中=下の一覧と同じ操作(ダブルタップ=修正、長押しして離す=1文字ずつ編集、長押しして横にスワイプ=隣に重ねる) */
   {const h=txHit(X,e.clientY-r.top);const ez=h?Math.min(16,(h[1]-h[0])/4):0;
    const ne=Math.min(99,...cur.list.filter(q=>!q.gap&&typeof q.t==='string'&&txR(q)===TR).flatMap(q=>[Math.abs(sx(q.a)-X),Math.abs(sx(q.b)-X)]));
    if(h?Math.min(X-h[0],h[1]-X)>ez:ne>=17){const t=m.A+(m.B-m.A)*X/m.W,g=h?h[2]:withGaps(cur.list).find(q=>q.gap&&t>=q.a&&t<=q.b);if(!g)return;
      try{tc.setPointerCapture(e.pointerId)}catch(_){}const b={g,x0:e.clientX,y0:e.clientY,lp:false,dr:false,nt:null,nr:null};b.tm=setTimeout(()=>{b.tm=null;if(!b.g.gap){b.lp=true;stopPlay();txHi=new Set([b.g]);drawWf();try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}}},480);D={body:b};return}}
   let best=null,bd=17;cur.list.forEach(g=>{if(g.gap||typeof g.t!=='string'||txR(g)!==TR)return;['a','b'].forEach(k=>{const d=Math.abs(sx(g[k])-X);if(d<bd||(d===bd&&g===sel)){bd=d;best={g,k}}})});
   if(!best)return;try{tc.setPointerCapture(e.pointerId)}catch(_){}
   D={g:best.g,k:best.k,x0:e.clientX,e0:best.g[best.k],sc:(m.B-m.A)/m.W,mv:false,lk:false,ct:pos};
   const L=cur.list,nb=nbr(L,D.g,D.k==='a'?-1:1);D.nb=nb&&!nb.gap?nb:null;
   const d0=D;D.tm=setTimeout(()=>{if(D===d0&&!d0.mv&&d0.nb){d0.lk=true;try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}stopPlay();st('隣の字幕も一緒に動きます')}},400)});
 tc.addEventListener('pointermove',e=>{const d=D;if(!d)return;
   if(d.body){const b=d.body,dx=e.clientX-b.x0;if(b.tm&&(Math.abs(dx)>14||Math.abs(e.clientY-b.y0)>14)){clearTimeout(b.tm);b.tm=null}
     /* v1039: 長押しして上下に動かす=もう一方の字幕タイムライン(1↔2)へ移す */
     if(b.lp&&!b.dr&&!b.vr){const dy=e.clientY-b.y0;if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx))b.vr=true}
     if(b.vr){const r=tc.getBoundingClientRect(),Y=e.clientY-r.top,to=Y<(txMap.by||0)?0:1;if(to!==b.to){b.to=to;if(to!==txR(b.g)){try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}st(lnCan(b.g,to)?'離すと字幕タイムライン'+(to+1)+'へ移します':'字幕タイムライン'+(to+1)+'の同じ時間に字幕があります')}else st('')}lnGhost(b.g,to);return}
     if(b.lp){if(!b.dr&&Math.abs(dx)>10)b.dr=true;if(b.dr){const r=tc.getBoundingClientRect(),X=e.clientX-r.left,m=txMap,t=m.A+(m.B-m.A)*X/m.W;
       const cand=cur.list.find(q=>!q.gap&&typeof q.t==='string'&&txR(q)===txR(b.g)&&t>=q.a&&t<=q.b)||withGaps(cur.list).find(q=>q.gap&&t>=q.a&&t<=q.b);const T=mergeTarget(cur.list,b.g,cand,dx>0?1:-1);
       const nt=T?T.nt:null;if(nt!==b.nt&&nt){try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}}b.nt=nt;b.nr=T?T.nr:null;b.cand=cand;txHi=new Set([b.g,...(nt?[nt]:[]),...(b.nr||[])]);drawWf()}}
     return}
   const dx=e.clientX-d.x0;
   if(!d.mv){if(Math.abs(dx)<5)return;d.mv=true;clearTimeout(d.tm);stopPlay()}
   const g=d.g,nb=d.nb;let t=d.e0+dx*d.sc;
   /* v1048: 字幕の列で空白字幕の端を動かした時も、空白の長さが変わる(隣は縮めない・離すと後ろがずれる)。前は波形の操作だけだった */if(blK(g,d.k)){if(d.k==='b'){t=Math.max(g.a+0.2,Math.min(g.a+600,t));g.b=t}else{t=Math.max(0,Math.min(g.b-0.2,t));g.a=t}d.bl=1;sel=g;showAt(Math.max(0,Math.min(VD,t-(d.k==='b'?0.04:0))));drawWf();return}
   if(d.k==='b'){t=Math.max(g.a+0.2,Math.min(nb?(d.lk?nb.b-0.2:nb.a):VD,t));g.b=t;if(d.lk&&nb)nb.a=t}
   else{t=Math.min(g.b-0.2,Math.max(nb?(d.lk?nb.a+0.2:nb.b):0,t));g.a=t;if(d.lk&&nb)nb.b=t}
   sel=g;showAt(Math.max(0,t-(d.k==='b'?0.04:0)));drawWf()});
 const up=e=>{const d=D;D=null;if(!d)return;
   if(d.body){const b=d.body,g=b.g;clearTimeout(b.tm);txHi=null;const L=cur.list;
     if(b.vr){tc._eat=1;setTimeout(()=>tc._eat=0,400);eatClick();st('');txGhost=null;if(e&&e.type==='pointerup'&&b.to!=null&&b.to!==txR(g))lnMove(g,b.to);else drawWf();return}
     if(b.dr){tc._eat=1;setTimeout(()=>tc._eat=0,400);if(e&&e.type==='pointerup'){
         if(b.nt){mergeApply(g,b.nt,b.nr,L);return}
         /* グループの字幕をグループの外へ出して離したら、その字幕から後ろをグループから外す(一覧と同じ) */
         if(g.grp&&!(b.cand&&b.cand.grp===g.grp)){const gm=grpOf(L,g),i=gm.indexOf(g);delete g.grp;gm.slice(i+1).forEach(x=>delete x.grp);sel=g;save();drawResults();return}}
       drawWf();return}
     if(b.lp){tc._eat=1;setTimeout(()=>tc._eat=0,400);eatClick();/* v930: 長押しして離す=そのクリップを削除(✂️を押さなくてよい)。文字別編集は字幕の編集窓から */{const S=uhSnap();txHi=null;try{grpPass(cur.list,g)}catch(_){}const i=cur.list.indexOf(g);if(i>=0)cur.list.splice(i,1);sel=null;save();rKeep=true;drawResults();drawWf();cutToast(S,false,{msg:'クリップを削除しました',btn:'元に戻す',mid:true})}return}
     if(!e||e.type!=='pointerup')return;
     const now=Date.now(),S=tc._tap||{},k=g.gap?'gap'+g.a.toFixed(2):g;if(S.k===k&&now-S.t<420){tc._tap=null;tc._eat=1;setTimeout(()=>tc._eat=0,400);eatClick();pick(g);if(g.gap)inputGap(cur.r,L,g);else editRow(cur.r,L,g);return}
     tc._tap={k,t:now};return}
   clearTimeout(d.tm);if(!d.mv){if(d.lk)st('');return}tc._eat=1;setTimeout(()=>tc._eat=0,400);
   if(d.bl&&blK(d.g,d.k))blLen(d.g,d.g.b-d.g.a);/* v1048 */save();rKeep=true;drawResults();sel=d.g;[...$('rows').children].forEach(r=>r.classList.toggle('sel',r._g===d.g));drawWf();st('')};
 tc.addEventListener('pointerup',up);tc.addEventListener('pointercancel',up)}}
{const tc=$('tx');if(tc)tc.addEventListener('click',e=>{if(!txMap||tc._eat){tc._eat=0;return}const r=tc.getBoundingClientRect(),X=e.clientX-r.left;const h=txHit(X,e.clientY-r.top);if(window.adjMode||window.vcutMode)return;if(h){pick(h[2]);showAt(h[2].a+0.01)}})}
addEventListener('resize',()=>{if(!$('pl').closest('main').hidden)drawWf()});
{const wf=$('wf');
 wf.addEventListener('contextmenu',e=>e.preventDefault());
 wf.addEventListener('touchmove',e=>{if(pinch||(wdrag&&(wdrag.moved||wdrag.hold||wdrag.sv)))e.preventDefault()},{passive:false});
 const wfhGet=()=>{try{return Math.max(38,Math.min(240,+localStorage.getItem('wfh')||64))}catch(e){return 64}},wfhSet=h=>{try{localStorage.setItem('wfh',String(Math.round(h)))}catch(e){}};
 /* v777: 波形の高さは字幕クリップの列と同じに固定(ピンチで高さは変えない) */wf.style.height='68px';
 wf.addEventListener('pointerdown',e=>{if(!JOB.length||!wfMap)return;try{wf.setPointerCapture(e.pointerId)}catch(_){}ptrs.set(e.pointerId,e.clientX);ptY.set(e.pointerId,e.clientY);
   if(ptrs.size===2){const [x1,x2]=[...ptrs.values()],[y1,y2]=[...ptY.values()];wdrag=null;pinch={d0:Math.max(20,Math.abs(x2-x1)),w0:zw,v0:Math.max(20,Math.abs(y2-y1)),h0:wf.clientHeight};return}
   if(ptrs.size>2)return;wdrag={x0:e.clientX,y0:e.clientY,t0:pos,map:{...wfMap},moved:false,r:wf.getBoundingClientRect()};
   /* v1053 */if(semSel&&semKH(e.clientX-wdrag.r.left,e.clientY-wdrag.r.top,wdrag.r.height)){wdrag.sk=semKS();return}
   /* v1016: 選んでいるSE(白い枠)の中を長押し=そのSEを削除 */if(semSel){const d=wdrag,q=wfMap,h=semHit(q.A+(q.B-q.A)*(e.clientX-d.r.left)/d.r.width);if(h===semSel){d.semIn=true;d.semLp=setTimeout(()=>{if(wdrag===d&&!d.moved&&!d.sv){d.semDone=true;semDel()}},450);return}}
   /* v310: ナレーションの位置。再生ヘッド(真ん中の線)か、置いた位置の近くを長押し */
   if(isN()&&!vmode){const d=wdrag,lx=e.clientX-d.r.left,w=d.r.width,near=mkNear(lx,w),atC=Math.abs(lx-w/2)<24;
     if(near||atC){d.mkTm=setTimeout(()=>{if(wdrag!==d||d.moved)return;const mk=near||mkAdd(d.t0);if(!mk)return;d.mk=mk;d.mk0=mk.k==='s'?mk.sec.s:mk.sec.e;d.mkOn=true;nSel=SEC.indexOf(mk.sec);
         $('nTx').value=mk.sec.tx||'';try{navigator.vibrate&&navigator.vibrate(20)}catch(_){}stopPlay();nSave();nInfo();
         st('ナレーション'+(nSel+1)+'の'+(mk.k==='s'?'開始':'終了')+'を置きました。そのまま左右になぞると調整できます')},450);return}}
   /* v184: 境目(±20px)をタップ=アクティブ。アクティブ中は波形を長押し→スワイプでその境目を動かす */
   if(sel&&cur&&(sel.gap||cur.list.includes(sel))){const m=wfMap,px=v=>(v-m.A)/(m.B-m.A)*wdrag.r.width,lx=e.clientX-wdrag.r.left,da=Math.abs(lx-px(sel.a)),db=Math.abs(lx-px(sel.b));
     if(Math.min(da,db)<20)wdrag.near=da<=db?'a':'b'}
   const inSel=sel&&cur&&!sel.gap&&cur.list.includes(sel)&&(()=>{const m=wfMap,lx=e.clientX-wdrag.r.left,t=m.A+(m.B-m.A)*lx/wdrag.r.width;return t>=sel.a&&t<=sel.b})();
   /* v281: 動画モード中は、どこを押しても近い方の端を動かす(離した時に動画の長さが変わる) */
   if(vmode&&vmode===sel){const m=wfMap,lx=e.clientX-wdrag.r.left,px=v=>(v-m.A)/(m.B-m.A)*wdrag.r.width;wdrag.vm=true;wdrag.k=Math.abs(lx-px(sel.a))<=Math.abs(lx-px(sel.b))?'a':'b';wdrag.e0=sel[wdrag.k];return}
   if(wEdge&&wEdge.g===sel){const d=wdrag;d.tm=setTimeout(()=>{if(wdrag===d&&!d.moved){d.hold=true;d.e0=sel[wEdge.k];{const L=cur.list,i=L.indexOf(sel),nb=wEdge.k==='a'?L[i-1]:L[i+1];d.link=!!nb&&Math.abs((wEdge.k==='a'?nb.b:nb.a)-d.e0)<0.5}try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}stopPlay()}},350)}
   /* v281: オレンジの波形を長押し=動画モード */
   else if(inSel){const d=wdrag;d.tm=setTimeout(()=>{if(wdrag===d&&!d.moved){d.vmOn=true;vmode=sel;wEdge=null;try{navigator.vibrate&&navigator.vibrate(25)}catch(_){}stopPlay();drawWf(d.t0)}},400)}});
 wf.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,e.clientX);ptY.set(e.pointerId,e.clientY);
   if(pinch){if(ptrs.size<2||ceRng())return;const [x1,x2]=[...ptrs.values()],[y1,y2]=[...ptY.values()],d=Math.max(20,Math.abs(x2-x1)),v=Math.max(20,Math.abs(y2-y1));zw=Math.max(0.5,Math.min(Math.max(2,VD+2),pinch.w0*pinch.d0/d));
     drawWf();return}
   const d=wdrag;if(!d)return;const dx=e.clientX-d.x0;
   if(d.sk){if(!d.moved){if(Math.abs(dx)<3)return;d.moved=true}semKM(d.sk,dx);return}/* v1053 */
   if(d.mkOn){if(!d.moved){if(Math.abs(dx)<3)return;d.moved=true}const t=mkMove(d.mk,d.mk0+dx*zw/d.r.width);showAt(Math.max(0,t));drawWf(d.t0);nInfo();return}
   if(d.vm){if(!d.moved){if(Math.abs(dx)<3)return;d.moved=true;stopPlay()}const k=d.k;let t=d.e0+dx*zw/d.r.width;
     if(k==='b'){t=Math.max(sel.a+0.2,Math.min(d.e0+(sel.bl?10:5),t));sel.b=t}else{t=Math.min(sel.b-0.2,Math.max(d.e0-(sel.bl?10:5),t));sel.a=t}
     showAt(Math.max(0,t-(k==='b'?0.04:0)));drawWf(d.t0);return}
   if(d.hold){if(!d.moved){if(Math.abs(dx)<3)return;d.moved=true}const k=wEdge.k;
     const L=cur.list;let t=d.e0+dx*zw/d.r.width;
     /* v186: 無言の欄も同じように動かせる(動かすのは隣の行の端) */
     if(sel.gap){const pv=L.find(x=>Math.abs(x.b-d.e0)<0.02),nx=L.find(x=>Math.abs(x.a-d.e0)<0.02);
       if(k==='a'){if(!pv)return;t=Math.max(pv.a+0.2,Math.min(sel.b,t));pv.b=t;sel.a=t}else{if(!nx)return;t=Math.min(nx.b-0.2,Math.max(sel.a,t));nx.a=t;sel.b=t}
       showAt(Math.max(0,t));drawWf(d.t0);return}
     /* v900: 空白字幕は、端を動かすと空白の長さが変わる。隣は縮めない(離すと隣は後ろ・前へずれる) */if(blK(sel,k)){if(k==='a')t=Math.max(0,Math.min(sel.b-0.2,t));else t=Math.max(sel.a+0.2,Math.min(sel.a+600,t));sel[k]=t;showAt(Math.max(0,Math.min(VD,t-(k==='b'?0.04:0))));drawWf(d.t0);return}
     const i=L.indexOf(sel),pv=L[i-1],nx=L[i+1];
     if(k==='a'){t=Math.max(pv?pv.a+0.2:0,Math.min(sel.b-0.2,t));sel.a=t;if(pv&&(d.link||pv.b>t))pv.b=t}
     else{t=Math.min(nx?nx.b-0.2:VD,Math.max(sel.a+0.2,t));sel.b=t;if(nx&&(d.link||nx.a<t))nx.a=t}
     showAt(Math.max(0,t-(k==='b'?0.04:0)));drawWf(d.t0);return}
   /* v1014: ◀ SE名 ▶ が出ている間(SEを選んでいる間)、波形を上下にスライド=そのSEの音量(カットページの音量と同じ。上=大きく・下=小さく) */
   if(d.sv){e.preventDefault();semVol(d.sv,e.clientY-d.y0);return}
   if(!d.moved&&!d.mkOn&&!d.vm&&!d.hold&&semVolOn(dx,e.clientY-d.y0)){clearTimeout(d.tm);clearTimeout(d.mkTm);clearTimeout(d.semLp);d.sv={m:semSel,v0:seP(semSel).v,sc:Math.max(10,d.r.height/2-4)};stopPlay();return}
   if(!d.moved){if(Math.abs(dx)<8)return;clearTimeout(d.tm);clearTimeout(d.mkTm);clearTimeout(d.semLp);if(Math.abs(e.clientY-d.y0)>Math.abs(dx)){wdrag=null;return}d.moved=true;stopPlay()}
   let t=Math.max(0,Math.min(VD,d.t0-dx*zw/d.r.width));{const R=ceRng();if(R)t=Math.max(R.a,Math.min(R.b,t))}showAt(t);showOv(t);drawWf(t)});
 const up=e=>{ptrs.delete(e.pointerId);ptY.delete(e.pointerId);if(pinch){if(!ptrs.size)pinch=null;return}const d=wdrag;wdrag=null;if(!d)return;
   clearTimeout(d.tm);clearTimeout(d.mkTm);
   if(d.sk){semKE(d.sk);return}/* v1053 */
   if(d.mkOn){nSave();nInfo();drawWf(d.t0);return}
   clearTimeout(d.semLp);if(d.semDone)return;
   if(d.sv){semVolEnd(d.sv);return}
   if(d.vmOn)return;
   /* v281: 動画モードで動かした → 空白は空白の長さ、普通の字幕は動画を切る/伸ばす */
   if(d.vm){if(!d.moved)return;const g=sel;
     if(g.bl&&g.ka&&window.blankSet){const bk=g.ka,L=g.b-g.a;window.blankSet(bk,L);g.ka=g.kb=bk;g.oa=0;g.ob=L;delete g.ca;delete g.cb;reJob()}
     else if(vidEdge(g,d.k,d.e0,g[d.k]))reJob();
     else{/* 動画を変えられなかった時は字幕の時間だけ(重なる隣の行は押す) */const L=cur.list,i=L.indexOf(g),pv=L[i-1],nx=L[i+1];if(nx&&nx.a<g.b){g.b=Math.min(g.b,nx.b-0.2);nx.a=g.b}if(pv&&pv.b>g.a){g.a=Math.max(g.a,pv.a+0.2);pv.b=g.a}st('ここは伸ばせる映像がないので、字幕の時間だけ変えました');setTimeout(()=>st(''),2500)}
     save();drawLite();sel=g;vmode=g;[...$('rows').children].forEach(r=>r.classList.toggle('sel',!!r._g&&r._g.a===g.a&&r._g.b===g.b));showAt(d.t0);drawWf(d.t0);return}
   if(d.hold){if(!d.moved){drawWf(d.t0);return}let g=sel;
     if(wEdge&&blK(g,wEdge.k))blLen(g,g.b-g.a);/* v900: 先に空白の長さを変える */
     save();drawLite();
     if(g.gap){const n=withGaps(cur.list).find(x=>x.gap&&Math.abs(x.a-g.a)<0.02&&Math.abs(x.b-g.b)<0.02);g=n||null;if(!g)wEdge=null;else wEdge.g=g}
     sel=g;[...$('rows').children].forEach(r=>r.classList.toggle('sel',!!g&&r._g.a===g.a&&r._g.b===g.b));showAt(d.t0);drawWf(d.t0);return}
   if(d.moved){/* 離した所の行を選ぶ(位置はそのまま。▶▶はここから) */posSet=true;if(cur){const g=rowAt(pos);if(g===undefined){sel=null;[...$('rows').children].forEach(r=>r.classList.remove('sel'))}if(g){sel=g;[...$('rows').children].forEach(r=>{const on=r._g.a===g.a&&r._g.b===g.b;r.classList.toggle('sel',on)})}}/* v547: 字幕・ナレーションとも、波形を動かして離した時に画面を勝手に動かさない(行を選ぶだけ) */showOv(pos);drawWf(pos);return}
   if(d.near){wEdge={g:sel,k:d.near};drawWf(d.t0);return}
   if(wEdge){wEdge=null;drawWf(d.t0)}
   const t=Math.max(0,Math.min(VD,d.map.A+(d.map.B-d.map.A)*(d.x0-d.r.left)/d.r.width));
   /* v1012: SEの色の部分をタップ=そのSEを選ぶ(◀ SE名 ▶)。他の所をタップ=選ぶのをやめる */{const h=semHit(t);if(h&&h===semSel){semOk();return}/* v1016: 白い枠の中をもう一度タップ=決定 */if(h){semSel=h;drawWf(d.t0);return}if(semSel){semSel=null;drawWf(d.t0)}}
   /* v187: ワンタップ=その位置の欄をアクティブにする */
   const row=[...$('rows').children].find(r=>r._g&&t>=r._g.a&&t<r._g.b);if(row){pick(row._g);toRow(row);return}
   showAt(t);drawWf(t)};
 wf.addEventListener('pointerup',up);wf.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);ptY.delete(e.pointerId);if(!ptrs.size)pinch=null;wdrag=null})
 /* v888: 字幕クリップの列も2本指ピンチで範囲(横幅)を変える(波形と同じ)。2本目の指が来たら1本目の操作(長押し・スワイプ等)は取り消す */
 {const tc=$('tx');if(tc){const TP=new Map();let tz=null;
  addEventListener('pointerdown',e=>{if(e.__tz||e.target!==tc)return;TP.set(e.pointerId,e.clientX);
    if(TP.size===2){const [a,b]=[...TP.values()];tz={d0:Math.max(20,Math.abs(b-a)),w0:zw};
      TP.forEach((x,id)=>{if(id===e.pointerId)return;const c=new PointerEvent('pointercancel',{pointerId:id,bubbles:true,isPrimary:true});c.__tz=1;tc.dispatchEvent(c)});
      try{tc.setPointerCapture(e.pointerId)}catch(_){}e.stopImmediatePropagation();e.preventDefault();return}
    if(tz)e.stopImmediatePropagation()},true);
  addEventListener('pointermove',e=>{if(!TP.has(e.pointerId))return;TP.set(e.pointerId,e.clientX);if(!tz)return;e.stopImmediatePropagation();if(TP.size<2)return;
    const [a,b]=[...TP.values()],d=Math.max(20,Math.abs(b-a));zw=Math.max(0.5,Math.min(Math.max(2,VD+2),tz.w0*tz.d0/d));drawWf()},true);
  const end=e=>{if(e.__tz||!TP.has(e.pointerId))return;TP.delete(e.pointerId);if(tz){e.stopImmediatePropagation();if(!TP.size)tz=null}};
  addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true);
  addEventListener('click',e=>{if(tz&&e.target===tc){e.stopImmediatePropagation();e.preventDefault()}},true);
  addEventListener('touchmove',e=>{if(tz&&e.cancelable)e.preventDefault()},{capture:true,passive:false});
  window.__txPinch=()=>!!tz}}
 /* v281: 波形の外を触ったら動画モードを終わる */
 addEventListener('pointerdown',e=>{if(vmode&&!wf.contains(e.target)){vmode=null;try{drawWf()}catch(_){}}},true)}
/* i ボタン(長タップで処理時間) */
{const ib=$('iB');['pointerdown','pointerup'].forEach(ev=>ib.addEventListener(ev,e=>e.stopPropagation()));
 press(ib,{long:()=>{const r=cur&&cur.r,i=(r&&r.info)||{};sheet((b,close)=>{const p=document.createElement('p');p.style.cssText='color:var(--fg);font-size:16px;white-space:pre-wrap;line-height:1.8';
  p.textContent=(MODELS[view.m]||{}).n+'\n音声の長さ '+fm(i.dur||0)+'\n文字起こし '+fm(i.sec||0)+(i.fixSec!=null?'\nClaude仕上げ完了まで +'+fm(i.fixSec):'')+'\n'+({webgpu:'両方グラフィック',encgpu:'音読みだけグラフィック',decgpu:'文字書きだけグラフィック'}[i.dev]||'通常');
  const c=document.createElement('button');c.textContent='閉じる';c.onclick=close;b.append(p,c)})}})}
/* v199: 画面タップでの再生は無し */
const save=()=>saveR(view.m,cur.r);
function nextAfter(g){const it=withGaps(cur.list);return it.find(x=>x.a>=g.b-0.01&&x!==g)||null}
/* v229: グループの先頭の行を消す時は、枠・見出し・位置・フォントを次の行へ引き継ぐ */
const GHK=['fr','exs','ttl','ox','oy','osc','fk','fnt'];
function grpPass(list,g){if(!g||!g.grp)return;const gm=grpOf(list,g);if(gm[0]!==g||gm.length<2)return;const n=gm[1];GHK.forEach(k=>{if(g[k]!==undefined)n[k]=g[k];else delete n[k]})}
function delSub(){if(!sel||sel.gap)return;const g=sel,n=nextAfter(g);grpPass(cur.list,g);cur.list.splice(cur.list.indexOf(g),1);if(g.bl&&window.blankDel){window.blankDel(g.ka);reJob()}sel=n&&!n.gap?n:{a:g.a,b:g.b,gap:true};save();drawResults()}
/* v246: 空白縦/横 = この行のすぐ後ろに黒い空白(2秒)を挿入して、テンプレートの文字の行を入れる */
/* v265: どの行からも使われなくなった空白は、タイムラインからも消して時間を詰める */
function blSync(){const key=(JOB.find(r=>!r.blank)||{}).key;if(!key||!window.blankKeep)return;const keep=new Set();let ch=false;
  /* v275: 空白の字幕を波形で短くしたら、空白(黒い時間)もその長さに縮める */
  /* v1045: 1つの空白を分割した字幕(同じ空白を使う字幕が複数)は、全部をまとめた範囲で縮める(前は1つ目の字幕の長さに縮めて、残りが消えていた) */Object.values(R).forEach(r=>['raw','fix'].forEach(q=>{const M=new Map();(r[q]||[]).forEach(g=>{if(!g||!g.bl||!g.ka||g.ka!==g.kb||!window.blankFit)return;if(!M.has(g.ka))M.set(g.ka,[]);M.get(g.ka).push(g)});
    M.forEach((G,k)=>{const a0=Math.min(...G.map(g=>g.oa)),a1=Math.max(...G.map(g=>g.ob));if(a1-a0>=0.1&&window.blankFit(k,a0,a1)){G.forEach(g=>{g.oa-=a0;g.ob-=a0});ch=true}})}));
  Object.values(R).forEach(r=>['raw','fix','rawOut','fixOut'].forEach(q=>(r[q]||[]).forEach(g=>{if(g&&g.bl){if(g.ka)keep.add(g.ka);if(g.kb)keep.add(g.kb)}})));
  if(window.blankKeep(key,keep)||ch)reJob()}
window.subHas=async key=>{for(const m of SUBM()){const r=await kv('res_'+m+'|'+key);if(r&&r.raw&&r.raw.length)return true}return false};
const kvDel=async k=>{try{const d=await idb();await new Promise(r=>{const t=d.transaction('f','readwrite');t.objectStore('f').delete(k);t.oncomplete=t.onerror=r})}catch(e){}};
/* v269: 自動字幕で作った行のフォント: ラノベPOP 3割・マジック手書き 7割 */
/* v831: 自動生成した字幕に、選んだ字幕テンプレートの設定(位置・大きさ・スタイル・フォント・SEのデフォルト)を全部入れる。前は位置が入らず元の位置の大きさで出ていた */
function genDef(list){(list||[]).forEach(g=>{if(g&&!g.gap&&!g.bl&&!g.grp)try{stDefOn(g)}catch(_){}});return list}
function rndFont(list){(list||[]).forEach(g=>{if(g&&!g.bl&&!g.man)g.fk=Math.random()<.3?'lanove':'yusei'});return list}
/* v279: 普通の字幕の端を v0→v1 に動かした時、その分の動画を切る(縮めた時)/カットで捨てた続きを戻す(伸ばした時。カットの切れ目の時だけ) */
function vidEdge(g,k,v0,v1){const dv=v1-v0;if(Math.abs(dv)<0.02||!window.clipCut)return false;const key=k==='b'?g.kb:g.ka,ct=k==='b'?g.ob:g.oa;
  const J=JOB.filter(q=>!q.blank&&q.key===key&&ct>=q.a-0.02&&ct<=q.b+0.02),r=J.find(q=>k==='b'?Math.abs(q.b-ct)<0.05:Math.abs(q.a-ct)<0.05)||J.find(q=>k==='b'?ct>q.a+0.02:ct<q.b-0.02)||J[0];if(!r)return false;let ok=false;
  if(k==='b'){if(dv<0){const t1=Math.max(r.a,ct+dv);if(window.clipCut(key,t1,Math.min(ct,r.b))){g.ob=t1;ok=true}}
    else if(Math.abs(ct-r.b)<0.05){const n=window.clipExt(key,r.b,r.b+dv);if(n!=null){g.ob=n;ok=true}}}
  else{if(dv>0){const t2=Math.min(r.b,ct+dv);if(window.clipCut(key,Math.max(ct,r.a),t2)){g.oa=t2;ok=true}}
    else if(Math.abs(ct-r.a)<0.05){const n=window.clipExt(key,r.a,r.a+dv);if(n!=null){g.oa=n;ok=true}}}
  if(ok){delete g.ca;delete g.cb}return ok}
function reJob(){buildJob();Object.values(R).forEach(r=>{remap(r.raw,r,'raw');remap(r.fix,r,'fix');try{semPurge(r)}catch(_){}});setPos(Math.min(pos,VD))}
/* v900: 空白字幕(空白縦/横)=空白の長さと字幕の長さは完全連動。長さを変えたら空白の長さも変わり、後ろの字幕・動画は丸ごと後ろへずれる(隣を縮めたり消したりしない) */
/* v1045: 同じ空白を使う字幕がほかに無い(分割していない)か */function blSolo(g,L){return !(L||[]).some(x=>x&&x!==g&&!x.gap&&x.bl&&x.ka===g.ka)}
const blOwn=g=>!!g&&!g.gap&&!!g.bl&&!!g.ka&&g.ka===g.kb&&!g.fz&&!!window.blankSet&&blSolo(g,typeof cur!=='undefined'&&cur?cur.list:null);
/* v1048: 分割した空白字幕は、いちばん後ろの字幕のお尻を動かした時だけ空白の長さが変わる */function blLast(g){if(!g||g.gap||!g.bl||!g.ka||g.ka!==g.kb||g.fz||!window.blankSet||!cur)return false;const P=cur.list.filter(x=>x&&!x.gap&&x.bl&&x.ka===g.ka);return P.length>1&&P.every(x=>x===g||x.ob<=g.ob+1e-6)}
function blK(g,k){return blOwn(g)||(k==='b'&&blLast(g))}
function blLen(g,L){if(!blOwn(g)&&blLast(g)){const bk=g.ka,o=g.oa||0;L=Math.max(0.2,L);window.blankSet(bk,o+L);g.ka=g.kb=bk;g.ob=o+L;delete g.ca;delete g.cb;reJob();return true}if(!blOwn(g))return false;const bk=g.ka;L=Math.max(0.2,L);window.blankSet(bk,L);g.ka=g.kb=bk;g.oa=0;g.ob=L;delete g.ca;delete g.cb;reJob();return true}
function addBlank(g,kind,txt){try{addBlank0(g,kind,txt)}catch(e){st('空白でエラー: '+(e&&e.message||e))}}
function addBlank0(g,kind,txt){if(!window.blankIns)return;const v=g.b;let r=JOB.find(q=>!q.blank&&v>=q.v0-1e-3&&v<=q.v1+1e-3)||JOB.find(q=>!q.blank&&q.v0>=v-1e-3);if(!r){st('空白を入れる場所が見つかりませんでした');return}
  const t=r.a+Math.max(0,Math.min(r.b-r.a,v-r.v0)),sec=1.2/* v278: 空白は1.2秒 */,bk=window.blankIns(r.key,t,sec);if(!bk){st('空白を入れられませんでした');return}
  const T=(window.PT_get&&window.PT_get('sub'+kind))||{},ng={a:0,b:sec,t:(txt||T.text||'テキスト'),bl:kind,sp:tplNext('bnx'),spm:true,spv:3,man:true,ln:1,ka:bk,oa:0,kb:bk,ob:sec};
  cur.list.push(ng);reJob();sel=ng;save();drawResults();
  /* v278: 入れたらすぐ文字の入力画面を開く */editRow(cur.r,cur.list,ng,true)}
function inputGap(r,list,g){eatTouchEnd();sheet((b,close)=>{const ta=document.createElement('textarea');ta.placeholder='字幕を入力';
  const w=document.createElement('div');w.className='two';const n=document.createElement('button');n.className='no';n.textContent='やめる';n.onclick=close;
  const y=document.createElement('button');y.textContent='保存';y.onclick=async()=>{const v=ta.value.trim();close();if(!v)return;const ng={a:g.a,b:g.b,t:v,sp:'m',spv:3,man:true,ln:1};const one=[ng];
    /* v1023: 自分で入れた字幕は文字数では分けない(改行の所だけ) */if(/\n/.test(v)){if(!audio){try{await getAudio()}catch(_){}}fix18(one,true)}list.push(...one);list.sort((x,z)=>x.a-z.a);sel=one[0];save();drawResults()};
  w.append(n,y);b.append(ta,w);setTimeout(()=>{ta.focus();holdFocus(ta,900)},50)})}

/* ===== 話者ごとの文字の設定 ===== */
let TPL={m:{c:''},f:{c:'#d6337f'},b:{c:'#d98e00'}};const SPK=g=>{const T=stAll()[STK(g)];if(g&&g.grp)return 'b';/* v875: グループは今まで通り太の描き方(行ごとの文字・アクティブな行) */return T.lp&&T.lp.on?'b':T.kd==='f'?'f':'m'};/* v1006: 「太」は削除(昔の太のテンプレートは普通の字幕で描く) *//* v565: 字幕テンプレートの描き方。v567: 箇条書きパネルは太の描き方(太字の種類 bs は廃止) */const TDEF={m:'',f:'#d6337f',b:'#d98e00'};
function tplEdit(k){sheet((b,close)=>{const h=document.createElement('h2');h.textContent={f:'奥さんの字幕',b:'太字の字幕',m:'きんきんの字幕'}[k];
  const pv2=document.createElement('div');pv2.className='tp';pv2.textContent='サンプル字幕';
  const row=document.createElement('label');row.className='tpr';row.textContent='文字の色';const ci=document.createElement('input');ci.type='color';ci.value=TPL[k].c||'#ffffff';row.appendChild(ci);
  const upd=()=>{pv2.style.color=TPL[k].c||'#fff';pv2.style.fontWeight=k==='b'?'900':''};upd();
  ci.oninput=()=>{TPL[k].c=ci.value;upd();kv('tpl',TPL).then(()=>{TL.dirty=true});drawResults()};
  const w=document.createElement('div');w.className='two';const rs=document.createElement('button');rs.className='no';rs.textContent='最初に戻す';
  rs.onclick=()=>{TPL[k].c=TDEF[k];ci.value=TPL[k].c||'#ffffff';upd();kv('tpl',TPL).then(()=>{TL.dirty=true});drawResults()};
  const cl=document.createElement('button');cl.textContent='閉じる';cl.onclick=close;w.append(rs,cl);b.append(h,pv2,row,w)})}

/* ===== 長押しドラッグで隣の行と合体 ===== */
function nbr(list,g,dir){/* v883: 隣=同じ列の隣(下の列は下の列の字幕だけ)。v891: 一覧の並びが時間順でない時(後から足した字幕など)に、離れた字幕を隣と見て重ねてしまい、間の字幕と重なっていた。時間順で隣を探す */const R=x=>x&&!x.gap&&x.ln===1?1:0,r=R(g);const S=list.filter(x=>x===g||(r===1?(!x.gap&&R(x)===1):R(x)!==1)).map((x,i)=>[x,i]).sort((p,q)=>p[0].a-q[0].a||p[1]-q[1]).map(z=>z[0]);const i=S.indexOf(g);return i<0?null:S[i+dir]||null}
function mergeDrag(d,g,r,list){let tgt=null,rng=null;
  const clr=()=>[...$('rows').children].forEach(x=>x.classList.remove('mg'));
  return {start(){pick(g);d.classList.add('drg')},
    move(e,dy){d.style.transform='translateY('+dy+'px)';d.style.pointerEvents='none';const el=document.elementFromPoint(e.clientX,e.clientY);d.style.pointerEvents='';
      const row=el&&el.closest&&el.closest('.row'),cand=row&&row._g;let nt=null;
      if(cand&&!cand.gap&&cand!==g&&!(g.grp&&cand.grp===g.grp)&&(cand===nbr(list,g,1)||cand===nbr(list,g,-1)))nt=cand;
      /* v192: 間に無音の欄がある時は、無音の欄に重ねてもその先の行とまとめる */
      if(cand&&cand.gap){const n2=nbr(list,g,dy>0?1:-1);if(n2&&!(g.grp&&n2.grp===g.grp)&&(dy>0?cand.a>=g.b-0.02&&n2.a>=cand.b-0.02:cand.b<=g.a+0.02&&n2.b<=cand.a+0.02))nt=n2}
      /* v194: 太は何行先までスワイプしても、間の行ごとまとめてグループにする */
      let nr=null;if(SPK(g)==='b'){nt=null;let c=cand;
        if(c&&c.gap){const L=list.filter(x=>dy>0?x.a>=g.a&&x.b<=c.a+0.02:x.b<=g.b&&x.a>=c.b-0.02);c=dy>0?L[L.length-1]:L[0]}
        if(c&&c!==g&&!c.gap){const i=list.indexOf(g),j=list.indexOf(c);if(i>=0&&j>=0){nr=list.slice(Math.min(i,j),Math.max(i,j)+1);if(nr.some(x=>x.grp!==g.grp||!g.grp))nt=c;else nr=null}}}
      rng=nt?nr:null;
      const trow=nt?[...$('rows').children].find(x=>x._g===nt):null;
      if(nt!==tgt){tgt=nt;clr();if(rng)[...$('rows').children].forEach(x=>{if(x._g!==g&&rng.includes(x._g))x.classList.add('mg')});if(trow){trow.classList.add('mg');try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}}}},
    end(e){let out=false;
      /* グループの行をグループの外へ出して離したら、その行だけグループから外す(真ん中の行なら前後で別のグループに分かれる) */
      if(e&&!tgt&&g.grp){d.style.pointerEvents='none';const el=document.elementFromPoint(e.clientX,e.clientY);d.style.pointerEvents='';const row=el&&el.closest&&el.closest('.row');out=!(row&&row._g&&row._g.grp===g.grp)}
      d.style.transform='';d.classList.remove('drg');clr();
      if(out){const gm=grpOf(list,g),i=gm.indexOf(g),nid='g'+Date.now().toString(36);delete g.grp;gm.slice(i+1).forEach(x=>delete x.grp);/* v197: 途中で外したら下は全部解除 */sel=g;save();drawResults();return}
      if(!e||!tgt){tgt=null;return}
      const t2=tgt;tgt=null;mergeApply(g,t2,rng,list)}}}
/* v578: 重ねた時の処理(下の一覧と、字幕クリップの長押しスワイプで共通) */
/* v722: 🔗グループ化のタップ。1つ目=選ぶ(黄色)、2つ目=隣ならグループ(グループ同士・グループの端の隣もOK) */
function grpTap(g){const L0=cur.list,F=window.grpFirst,RO=x=>x&&x.ln===1?1:0,L=F&&L0.includes(F)?L0.filter(x=>RO(x)===RO(F)||x===g):L0,gr=x=>x.grp?grpOf(L0,x):[x],ix=a=>a.map(x=>L.indexOf(x));/* v878: グループ化は同じ列(上=自動・下=自分で追加)の中だけ */
  if(F&&L0.includes(F)&&F!==g&&RO(F)!==RO(g)){st('グループにできるのは同じ列の字幕だけです');return}
  if(!F||!L.includes(F)){window.grpFirst=g;txHi=new Set(gr(g));rKeep=true;pick(g);drawWf();st('隣の字幕クリップをタップするとグループになります');return}
  if(F===g){window.grpFirst=null;txHi=null;drawWf();st('選ぶのをやめました');return}
  const A=gr(F),B=gr(g);if(A.includes(g)){window.grpFirst=g;txHi=new Set(B);drawWf();st('もう同じグループです');return}
  const ia=ix(A),ib=ix(B),lo=Math.min(...ia,...ib),hi=Math.max(...ia,...ib);
  if(hi-lo+1!==A.length+B.length){window.grpFirst=g;txHi=new Set(B);rKeep=true;pick(g);drawWf();st('隣同士だけグループにできます');return}
  grpJoin(F,g,L.slice(lo,hi+1),L0);window.grpFirst=g;txHi=new Set(grpOf(L,g));drawWf();st('グループにしました(続けて隣をタップで追加)')}
/* v722: グループにする(太を重ねた時と🔗で共通) */
/* v869: グループのテンプレートは「デフォルト」ではなく、一覧の上から順に1つずつ回して使う(o.gnx=次の番号)。順番は長押しで変えられる */
/* v875: グループ・空白文字は、一覧に見える順(フォルダの外→フォルダ順)にテンプレートを1つずつ回して使う(c=回す番号の入れ物 gnx/bnx) */
function tplNext(c){const o=stAll(),K=stOrd(),F=Array.isArray(o.fdr&&o.fdr.n)?o.fdr.n:[],L=[...K.filter(k=>!F.includes(o[k].fd)),...F.flatMap(f=>K.filter(k=>o[k].fd===f))];if(!L.length)return K[0];const i=(+o[c]||0)%L.length;o[c]=(i+1)%L.length;stSave(o);return L[i]}
function grpNext(){return tplNext('gnx')}
function grpJoin(g,tgt,rng,list){{const R2=rng||[g,tgt];if(R2.some(x=>(x.ln===1?1:0)!==(R2[0].ln===1?1:0))){try{st('グループにできるのは同じ列の字幕だけです')}catch(_){}return}const id=g.grp||tgt.grp||('g'+Date.now().toString(36)),old=R2.map(x=>x.grp).filter(x=>x&&x!==id),oh=grpOf(list,{grp:id})[0]||null;
        list.forEach(x=>{if(old.includes(x.grp))x.grp=id});R2.forEach(x=>x.grp=id);const gm=grpOf(list,g);/* v229: 先頭が変わったら、前の先頭の枠・見出しなどを新しい先頭へ移す */if(oh&&gm[0]!==oh&&gm.includes(oh)){GHK.forEach(k=>{if(oh[k]!==undefined){gm[0][k]=oh[k];delete oh[k]}})}{const o=stAll(),gk=oh&&oh.sp&&o[oh.sp]?oh.sp:grpNext();/* v875: 今あるグループに足す時はそのまま *//* v869: 新しいグループは、グループのテンプレートを上から順に回して使う */gm.forEach(x=>{x.sp=gk;x.spm=true;delete x.fr;x.bs=gm[0].bs})}/* v725: グループ字幕テンプレート(デフォルト) */
        /* v923: グループにした時に1度位置をそろえる(行ごと・字幕ごとに動かした位置と大きさを消して、テンプレートの位置へ。はみ出したら画面の中へ寄せる) */gm.forEach(x=>{['ox','oy','osc','lx','ly','ls','glf'].forEach(k=>delete x[k])});/* v927: 保存した行ごとの位置・大きさ・回転 */{const T2=stAll()[STK(gm[0])],E2=T2&&T2.gl&&T2.gl[gm.length];if(E2){if(Array.isArray(E2.ln)&&E2.ln.length===gm.length)gm.forEach((x,i)=>{const L=E2.ln[i]||{};if(L.lx)x.lx=L.lx;if(L.ly)x.ly=L.ly;if(L.ls&&L.ls!==1)x.ls=L.ls});if(E2.r)gm.forEach(x=>x.ort=E2.r);else if(E2.r===0)gm.forEach(x=>delete x.ort)}else if(T2&&stFr(gm[0])&&T2.svo)gm.forEach(x=>svoOn(x,T2))}
        sel=g;save();drawResults();grpFit(gm);return}}
/* v923: グループの字幕が画面の外に出ていたら、全部の行を同じだけ動かして(大きすぎる時は小さくして)画面の中に収める */
function grpFit(gm){requestAnimationFrame(()=>{try{const o=$('ov'),pl=$('pl');if(!o||!pl||!gm.includes(o._g))return;const P=pl.getBoundingClientRect(),H=P.height||1,sp=[...o.querySelectorAll('span')].filter(x=>x.parentNode===o);const rs=(sp.length?sp:[o]).map(x=>x.getBoundingClientRect()).filter(r=>r.width||r.height);if(!rs.length)return;
  const m=P.width*.02,L=Math.min(...rs.map(r=>r.left)),T=Math.min(...rs.map(r=>r.top)),R=Math.max(...rs.map(r=>r.right)),B=Math.max(...rs.map(r=>r.bottom)),bw=R-L,bh=B-T,aw=P.width-m*2,ah=P.height-m*2;
  const k=Math.min(1,aw/(bw||1),ah/(bh||1));const cx=(L+R)/2,cy=(T+B)/2,nw=bw*k,nh=bh*k;let dx=0,dy=0;const l2=cx-nw/2,t2=cy-nh/2;if(l2<P.left+m)dx=P.left+m-l2;else if(l2+nw>P.right-m)dx=P.right-m-(l2+nw);if(t2<P.top+m)dy=P.top+m-t2;else if(t2+nh>P.bottom-m)dy=P.bottom-m-(t2+nh);
  if(!dx&&!dy&&k>=1)return;gm.forEach(x=>{if(dx||dy){x.lx=(x.lx||0)+dx/H;x.ly=(x.ly||0)+dy/H}if(k<1)x.ls=+(k*(x.ls||1)).toFixed(3)});save();showOv(pos);drawResults()}catch(_){}})}
function mergeApply(g,tgt,rng,list){
      /* v818: 太も同じく、グループにせず2つを1つのクリップにする(文字は前→後ろにつながり、長さは2つをくっつけた分で短くならない) */
      const A=g.a<tgt.a?g:tgt,B=A===g?tgt:g,la=[...String(A.t)].length,lb=[...String(B.t)].length;
      if(A.cs||B.cs){const ca=A.cs&&A.cs.length===la?A.cs:Array(la).fill(0),cb=B.cs&&B.cs.length===lb?B.cs:Array(lb).fill(0);A.cs=ca.concat(cb)}
      if((A.br&&A.br.length)||(B.br&&B.br.length))A.br=[...(A.br||[]),...(B.br||[]).map(i=>i+la)];
      delete A.w;delete A.words;['kb','ob','cb'].forEach(k=>{if(B[k]!==undefined)A[k]=B[k];else delete A[k]});
      A.a=Math.min(A.a,B.a);A.b=Math.max(A.b,B.b);A.t=A.t+B.t;/* v1049: 空白字幕に印の無い字幕をつなげた時は、空白字幕のまま(空白の印を残す) */if(A.bl&&A.ka&&A.kb==null&&B.kb==null){A.kb=A.ka;A.ob=(A.oa||0)+(A.b-A.a)}if(A.en||B.en)A.en=[A.en,B.en].filter(Boolean).join(' ');
      if(B.o)A.o=(A.o||'')+(A.o?' ':'')+B.o;if(B.chk)A.chk=(A.chk?A.chk+' / ':'')+B.chk;
      list.splice(list.indexOf(B),1);sel=A;save();drawResults()}
/* v578: 重ねる相手を決める(下の一覧と同じ決まり)。dir=+1 右(後ろ)/-1 左(前)。cand=指の下の字幕(無音ならgap) */
function mergeTarget(list,g,cand,dir){let nt=null,nr=null;
  if(cand&&!cand.gap&&cand!==g&&!(g.grp&&cand.grp===g.grp)&&(cand===nbr(list,g,1)||cand===nbr(list,g,-1)))nt=cand;
  if(cand&&cand.gap){const n2=nbr(list,g,dir);if(n2&&!(g.grp&&n2.grp===g.grp)&&(dir>0?cand.a>=g.b-0.02&&n2.a>=cand.b-0.02:cand.b<=g.a+0.02&&n2.b<=cand.a+0.02))nt=n2}
  return nt?{nt,nr}:null}
/* ===== 操作(タップ/ダブル/長タップ) ===== */
/* v257: ダブルタップの記録は行のデータ(h.key)ごとに持つ(1回目のタップの後に行が描き直されても2回目を受け取れる) */
const _pk=new WeakMap();
/* v258: ダブルタップ・長押しで開いた画面のボタンを、指を離した直後の click で押してしまわないようにする */
const eatClick=()=>{const k=e=>{e.stopPropagation();e.preventDefault()};addEventListener('click',k,true);setTimeout(()=>removeEventListener('click',k,true),450)};
function press(el,h){let tm=null,lp=false,x0=0,y0=0,dr=false;const S=h.key?(_pk.get(h.key)||(_pk.set(h.key,{last:0,single:null}),_pk.get(h.key))):{last:0,single:null};
  el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('pointerdown',e=>{lp=false;dr=false;x0=e.clientX;y0=e.clientY;clearTimeout(tm);if(h.drag){try{el.setPointerCapture(e.pointerId)}catch(_){}}tm=setTimeout(()=>{tm=null;lp=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}},480)});
  el.addEventListener('pointermove',e=>{if(tm&&(Math.abs(e.clientX-x0)>14||Math.abs(e.clientY-y0)>14)){clearTimeout(tm);tm=null}
    if(lp&&h.drag){if(!dr&&Math.abs(e.clientY-y0)>10){dr=true;h.drag.start()}if(dr)h.drag.move(e,e.clientY-y0)}});
  if(h.drag)el.addEventListener('touchmove',e=>{if(lp)e.preventDefault()},{passive:false});
  el.addEventListener('pointercancel',()=>{clearTimeout(tm);tm=null;if(dr)h.drag.end(null);lp=false;dr=false});
  el.addEventListener('pointerup',e=>{if(dr){dr=false;lp=false;h.drag.end(e);return}if(lp){lp=false;if(h.long){eatClick();h.long()}return}
    if(!tm)return;clearTimeout(tm);tm=null;const now=Date.now();
    if(h.dbl&&now-S.last<420){clearTimeout(S.single);S.single=null;S.last=0;try{getSelection().removeAllRanges()}catch(_){}eatClick();h.dbl();return}
    S.last=now;if(!h.dbl){h.tap&&h.tap();return}S.single=setTimeout(()=>{S.single=null;h.tap&&h.tap()},380)});
  if(h.dbl)el.addEventListener('dblclick',e=>{e.preventDefault();if(S.single){clearTimeout(S.single);S.single=null;S.last=0;h.dbl()}})}

/* 下から出る小窓 */
function sheet(build){const s=$('sheet'),b=$('shIn'),t0=Date.now();s.classList.remove('sub-edit');s.style.background='';b.innerHTML='';b.style.maxHeight='';b.style.overflow='';s.hidden=false;const close=()=>{s.hidden=true;s.classList.remove('sub-edit');b.innerHTML=''};s.onclick=e=>{if(e.target===s&&Date.now()-t0>500)close()};build(b,close)}
function ask(msg,okTxt,fn){sheet((b,close)=>{const p=document.createElement('p');p.style.cssText='color:var(--fg);font-size:15px;white-space:pre-wrap';p.textContent=msg;
  const w=document.createElement('div');w.className='two';const n=document.createElement('button');n.className='no';n.textContent='やめる';n.onclick=close;
  const y=document.createElement('button');y.textContent=okTxt;y.style.background='var(--ng,#c0262d)';y.style.color='#fff';y.onclick=()=>{close();fn()};w.append(n,y);b.append(p,w)})}
/* v491: 日本語・英語共通。1行から始め、改行・折り返しに応じて伸縮する */
function subEditField(ta){ta.rows=1;const fit=()=>{ta.style.height='auto';ta.style.height=(ta.scrollHeight+2)+'px'};ta.addEventListener('input',fit);requestAnimationFrame(fit)}
/* v877: 3つ選ぶ確認(editRow用。見た目は .cdlg) */
function askSave(msg,btns){const old=document.querySelector('.cdlg');if(old)old.remove();const w=document.createElement('div');w.className='cdlg';w.style.zIndex='1000';/* v892: 字幕の窓(#t_sheet z900)より上に出す(下に隠れて押せなかった) */const c=document.createElement('div');const p=document.createElement('p');p.textContent=msg;c.appendChild(p);const t0=Date.now();
  btns.forEach(([t,fn])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{if(Date.now()-t0<450)return;w.remove();if(fn)fn()};c.appendChild(b)});w.addEventListener('click',e=>{if(e.target===w&&Date.now()-t0>450)w.remove()});w.appendChild(c);document.body.appendChild(w)}
/* v887: ダブルタップで入力窓を開いた時、2回目の指を離した後に来るタップ(mousedown・click)が窓に当たると、Androidではキーボードは出ているのに文字が入らなくなる事があった。開いた直後の指離し(touchend)を止めて、遅れて来るタップ自体を出さない */
function eatTouchEnd(){const k=e=>{if(e.cancelable)e.preventDefault()},o={capture:true,passive:false};addEventListener('touchend',k,o);setTimeout(()=>removeEventListener('touchend',k,o),250)}
/* v887: 入力欄にフォーカスを入れ、少しの間は外れたら戻す(キーボードだけ出て文字が入らない状態を防ぐ) */
function holdFocus(ta,ms){const t1=Date.now()+ms,again=()=>{if(Date.now()>t1||!ta.isConnected||$('sheet').hidden)return;const a=document.activeElement;if(a===ta)return;if(a&&a!==document.body&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;try{ta.focus({preventScroll:true})}catch(_){}};[300,700].forEach(t=>setTimeout(again,t))}
function editRow(r,list,g,late){eatTouchEnd();sheet((b,close)=>{$('sheet').classList.add('sub-edit');const ta=document.createElement('textarea');ta.value=brT(g);ta.setAttribute('aria-label','字幕');subEditField(ta);
  const w=document.createElement('div');w.className='seRow';
  const n=document.createElement('button');n.className='no';n.textContent='×';n.setAttribute('aria-label','閉じる');
  const modes=['分割','改行','グループ'],actions=['分割して完了','改行して完了','グループ化して完了'];
  const modeButton=document.createElement('button');modeButton.className='no seMode on';
  const y=document.createElement('button');y.className='no';
  const ta0=ta.value,en0=g.en||'',initialMode=g.br&&g.br.length?1:0;
  let mode=initialMode,te=null;
  const hasBreak=()=>ta.value.includes('\n');
  const dirty=()=>ta.value!==ta0||(hasBreak()&&mode!==initialMode)||(te&&te.value!==en0);
  const refresh=()=>{const multi=hasBreak();modeButton.disabled=!multi;
    modeButton.textContent=modes[multi?mode:0];modeButton.setAttribute('aria-label','改行の扱い：'+modeButton.textContent);
    y.textContent=multi?actions[mode]:'完了';y.disabled=!dirty()};
  modeButton.onpointerdown=e=>{if(b.contains(document.activeElement)&&document.activeElement.tagName==='TEXTAREA')e.preventDefault()};
  modeButton.onclick=()=>{mode=(mode+1)%modes.length;refresh()};
  ta.addEventListener('input',refresh);
  const writeEnglish=()=>{if(!te||te.value===en0)return;if(te.value.trim())g.en=te.value.trim();else delete g.en};
  const writeLines=()=>{const lines=ta.value.split('\n'),br=[];let length=0;
    for(let i=0;i<lines.length;i++){if(i)br.push(length);length+=Array.from(lines[i]).length}
    if(length!==Array.from(g.t).length)delete g.cs;
    g.t=lines.join('');if(br.length)g.br=br;else delete g.br};
  y.onclick=async()=>{if(!dirty())return;writeEnglish();close();/* v1045: 空白字幕を分割する時は、分けた字幕それぞれに空白の中の位置を持たせる(前は全部が空白の長さいっぱいに戻って重なっていた) */const B0=g.bl&&g.ka&&g.ka===g.kb&&!g.fz?{k:g.ka,a:g.a,o:g.oa||0}:null;
    if(ta.value===ta0&&(!hasBreak()||mode===initialMode)){saveR(view.m,r);drawResults();return}
    if(hasBreak()&&mode===1){writeLines();saveR(view.m,r);drawResults();return}
    const v=hasBreak()?ta.value:ta.value.trim();
    if(!v){grpPass(list,g);list.splice(list.indexOf(g),1);sel={a:g.a,b:g.b,gap:true};saveR(view.m,r);drawResults();return}
    if(Array.from(v).length!==Array.from(g.t).length)delete g.cs;
    delete g.br;g.t=v;
    /* v163: 18文字を超えたら自動で次の行に分ける(時間は文字数で割り振り)。v186: 改行した所でも分ける。v1023: 直した時は文字数では分けない(改行した所だけ。生成の文字数は自動生成の時だけ) */
    if(/\n/.test(v)){if(!audio){try{await getAudio()}catch(_){}}const source=g.en;let one=[g];
    /* v914: 改行して分割する時、1つ目の改行の所は再生ヘッドの位置で分ける(再生ヘッドが字幕の中にある時。外なら今までどおり文字数で配分) */const nl=v.indexOf('\n'),ph=typeof pos==='number'?pos:NaN;
    if(nl>=0&&ph>g.a+0.1&&ph<g.b-0.1){const t1=v.slice(0,nl),t2=v.slice(nl+1),ens=g.en?editEnglish(g.en,[t1,t2]):null,ws=g.w&&g.w.length?g.w:null;const g2={...g,a:ph,t:t2,o:'',chk:''};['ka','oa','ca','va','vka','voa','se'].forEach(z=>delete g2[z]);GHK.forEach(f=>delete g2[f]);
      g.t=t1;g.b=ph;['cb','kb','ob'].forEach(z=>delete g[z]);if(ws){g.w=ws.filter(x=>x.a<ph-1e-3);g2.w=ws.filter(x=>x.a>=ph-1e-3)}if(ens){if(ens[0])g.en=ens[0];else delete g.en;if(ens[1])g2.en=ens[1];else delete g2.en}const A=[g],B=[g2];fix18(A,true,true);fix18(B,true,true);one=[...A,...B]}else fix18(one,true,true);
    await refineEnglish(one.filter(x=>x.t.trim()),source);one.forEach(x=>{delete x.cs;delete x.br});if(B0&&one.length>1)one.forEach(x=>{x.ka=x.kb=B0.k;x.oa=B0.o+(x.a-B0.a);x.ob=B0.o+(x.b-B0.a);delete x.ca;delete x.cb});list.splice(list.indexOf(g),1,...one);sel=one[0];/* v892 */if(mode===2&&one.length>1){saveR(view.m,r);grpJoin(one[0],one[1],one,list);saveR(view.m,r);drawResults();return}}
    saveR(view.m,r);drawResults()};
  const cj=document.createElement('button');cj.className='no';cj.textContent='文字別編集';
  cj.onclick=()=>{writeEnglish();if(ta.value!==ta0&&ta.value.length)writeLines();if(dirty()){saveR(view.m,r);drawResults()}close();charEdit(r,list,g)};
  b.append(ta);
  if(g.en!=null||list.some(x=>x.en)){te=document.createElement('textarea');te.className='enTa';te.placeholder='英語字幕';te.value=en0;te.setAttribute('aria-label','英語字幕');subEditField(te);te.addEventListener('input',refresh);b.append(te)}
  refresh();w.append(n,modeButton,y,cj);b.append(w);
  /* v491: SEは字幕の再生画面から設定できるため、修正窓には置かない(既存SEは保持) */
  /* v515: 空白縦・横の新規追加ボタンを廃止。既存クリップの再生互換は保持。 */
  if(g.grp){const u=document.createElement('button');u.className='no';u.textContent='グループ解除(この行から下)';u.onclick=()=>{close();const gm=grpOf(list,g),i=gm.indexOf(g);gm.slice(i).forEach(x=>delete x.grp);sel=g;save();drawResults()};b.appendChild(u)}
  /* v877: 下は「保存」と「❌」だけ。❌(と外側のタップ)で閉じる時、変えたのに保存していなければ聞く。字幕を消す操作はこの画面から外した */
  {const t1=Date.now(),cl=()=>{if(!dirty()){close();return}askSave('変更が保存されていません。保存しますか？',[['保存する',()=>y.click()],['保存しない',close],['戻る']])};
    n.onclick=cl;$('sheet').onclick=e=>{if(e.target===$('sheet')&&Date.now()-t1>500)cl()};}
  /* v283: 前の入力欄からすぐ開いた時(空白を入れた後)は、いったんキーボードを閉じてから入力欄に入る(閉じないと画面がずれずキーボードに隠れる) */
  /* v720: 字幕タイムラインのダブルタップで開いた時、指を離した後に遅れて来るタップ(mousedown)で入力欄のフォーカスが外れ、キーボードは出ているのに文字が入らない事があった。開いて少しの間はフォーカスが外れたら入力欄に戻す */
  const fo=()=>{ta.focus({preventScroll:true});holdFocus(ta,900);const t1=Date.now()+900;
    const md=e=>{if(Date.now()>t1||!ta.isConnected){removeEventListener('mousedown',md,true);return}const x=e.target;if(x!==ta&&!(x.closest&&x.closest('button,input,textarea,label,select')))e.preventDefault()};addEventListener('mousedown',md,true);
    ta.addEventListener('blur',()=>{if(Date.now()>t1||!ta.isConnected)return;setTimeout(()=>{const a=document.activeElement;if(ta.isConnected&&!$('sheet').hidden&&(!a||a===document.body||!/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))ta.focus({preventScroll:true})},0)});
    setTimeout(()=>removeEventListener('mousedown',md,true),950)};
  if(late){try{document.activeElement&&document.activeElement.blur()}catch(_){}setTimeout(fo,550)}else setTimeout(fo,50)})}
/* v235: 1文字ずつの大きさ・角度・フォント。下の文字ボタンをタップ=選ぶ(色が変わる)。選んだ文字に、再生ウインドウ内で
   2本指=大きさ、左右になぞる=角度、タップ=フォント切替。確定で保存、キャンセルで元に戻す */
let CE=null;
function charEdit(r,list,g){const t0=g.t,fk0=g.fk,fn0=g.fnt,br0=g.br?g.br.slice():null,cs0=g.cs?JSON.parse(JSON.stringify(g.cs)):null;
  const mk=(c,ch)=>({s:c&&c.s||(window.dsK?window.dsK(ch):1),w:c&&c.w||0,r:c&&c.r||0,f:c&&c.f||null,v:!!(c&&c.v),x:c&&c.x||0,y:c&&c.y||0,sy:c&&c.sy||null,tx:c&&c.tx||null,ef:c&&c.ef||null,tp:c&&c.tp||null,cc:c&&c.cc||null});
  let C=[...g.t],cs=C.map((ch,i)=>mk(cs0&&cs0.length===C.length&&cs0[i],ch));const on=new Set();
  sheet((b,close)=>{const s=$('sheet');s.style.background='transparent';s.onclick=null;s.style.pointerEvents='none';b.style.pointerEvents='auto';
    {const zw0=zw;setTimeout(()=>{try{zw=Math.max(.5,(Math.min(VD,g.b+1)-Math.max(0,g.a-1)));const R=ceRng();if(R&&(pos<R.a||pos>R.b))showAt(g.a);drawWf()}catch(_){}},0);b._zw0=zw0}document.body.classList.add('ceOn');/* v996: 文字別編集の間は、選んだ文字に効かないボタンを消す */const fin=()=>{CE=null;document.body.classList.remove('ceOn');try{stopPlay();if(b._zw0)zw=b._zw0;drawWf()}catch(_){}s.style.pointerEvents='';b.style.pointerEvents='';close()};
    const p=document.createElement('p');p.textContent='文字をタップで選ぶ → 再生画面で 2本指=大きさ、なぞる=移動。下のバーをなぞる=回転(🔄=1文字ずつ・🔁=選んだ文字をまとめて)。フォントはボタン(長押し=一覧)。文字を長押し=改行の入力';
    p.style.cssText='font-size:11px;line-height:1.4';/* v988: 説明は小さく */
    const w=document.createElement('div');w.className='chs';let bts=[],ta=null;
    const dd=i=>window.dsK?window.dsK(C[i]):1;const some=c0=>c0.s||c0.r||c0.f||c0.v||c0.x||c0.y||c0.sy||c0.tx||c0.ef||c0.tp||c0.cc;
    /* v947: 編集中は必ず1文字ずつの描き方にする(k=印。確定の時に外す)。文字の元の場所(natP)がいつでも取れるように */
    const apply=fin=>{const A=cs.map((c,i)=>{const ds=Math.abs(c.s-dd(i))>.001,o={};if(ds)o.s=+c.s.toFixed(2);if(c.w&&Math.abs(c.w-dd(i))>.001)o.w=+c.w.toFixed(2);if(Math.round(c.r))o.r=Math.round(c.r);if(c.f)o.f=c.f;if(c.v)o.v=1;if(c.x||c.y){o.x=+c.x.toFixed(4);o.y=+c.y.toFixed(4)}if(c.sy)o.sy=c.sy;if(c.tx)o.tx=c.tx;if(c.ef)o.ef=c.ef;if(c.tp)o.tp=c.tp;if(c.cc)o.cc=c.cc;return some(o)||o.w?o:0});
      if(A.some(Boolean))g.cs=A;else if(fin)delete g.cs;else g.cs=A;if(!fin&&g.cs&&g.cs.length)g.cs[0]=Object.assign({k:1},g.cs[0]||{});showOv()};
    /* 全体ボタン: 0=全体(何も選んでいない時は字幕全体の大きさ) 1=ひらがなだけ 2=漢字だけ。文字を選んでいる時はそちらが優先 */
    let md=0;const MD=['全体','ひらがな','漢字のみ'],RX=[null,/[\u3041-\u309f]/,/[\u4e00-\u9fff々〆]/];
    const tg=()=>on.size?[...on]:md?C.map((c,i)=>RX[md].test(c)?i:-1).filter(i=>i>=0):[];
    const paint=()=>{const t=new Set(on.size?[]:tg());bts.forEach((bt,i)=>{bt.classList.toggle('on',on.has(i));bt.classList.toggle('tg',t.has(i))});apply()};
    const build=()=>{w.innerHTML='';w.classList.toggle('many',C.length>12);bts=C.map((c,i)=>{if(i&&g.br&&g.br.includes(i)){const d=document.createElement('div');d.className='nl';w.appendChild(d)}
      const bt=document.createElement('button');bt.textContent=c.trim()?c:'␣';bt.onclick=()=>{if(on.has(i))on.delete(i);else on.add(i);paint()};w.appendChild(bt);return bt});
      CE={g,on,cs,paint,tg,natP:()=>natP(),cls:()=>!on.size&&!!md}};
    /* 長押し=入力欄に切り替え(改行できる)。「文字選択に戻る」で反映 */
    const toText=()=>{if(ta)return;ta=document.createElement('textarea');ta.value=brT(g);const ok=document.createElement('button');ok.textContent='文字選択に戻る';
      const box=document.createElement('div');box.style.cssText='display:flex;flex-direction:column;gap:8px';box.append(ta,ok);w.replaceWith(box);setTimeout(()=>ta.focus(),50);
      ok.onclick=()=>{fromText();box.replaceWith(w)}};
    const fromText=()=>{if(!ta)return;const v=ta.value.replace(/\r/g,'');ta=null;const a=[...v],brs=[],ch=[];a.forEach(c=>{if(c==='\n'){brs.push(ch.length)}else ch.push(c)});
      const t2=ch.join('');if(!t2.trim())return;if(t2!==g.t){if(ch.length!==C.length){cs=ch.map(c=>mk(null,c));on.clear()}g.t=t2;C=ch}
      if(brs.length)g.br=brs;else delete g.br;build();paint()};
    let lpT=null;w.addEventListener('pointerdown',()=>{clearTimeout(lpT);lpT=setTimeout(toText,600)});['pointerup','pointercancel','pointerleave','pointermove'].forEach(n=>w.addEventListener(n,e=>{if(n!=='pointermove'||e.movementX||e.movementY)clearTimeout(lpT)}));
    build();
    const rw=document.createElement('div');rw.className='rw3';
    const rs=document.createElement('button');rs.className='no';rs.textContent='↺';rs.setAttribute('aria-label','選んだ文字を元に戻す');rs.onclick=()=>{(tg().length?tg():C.map((_,i)=>i)).forEach(i=>{cs[i]=mk(null,C[i])});paint()};
    /* 反転: 押すたびに選んだ文字の色を反転 */
    const iv=document.createElement('button');iv.className='no';iv.textContent='反転';iv.onclick=()=>{tg().forEach(i=>cs[i].v=!cs[i].v);paint()};
    const mb=document.createElement('button');mb.className='no';mb.textContent=MD[0];mb.onclick=()=>{md=(md+1)%3;mb.textContent=MD[md];mb.classList.toggle('md',!!md);paint()};
    /* フォント: タップ=次のフォント、長押し=一覧。対象の文字(なければ字幕全体)に効く */
    const fOk=f=>!f.file||fOK[f.k];
    const setF=k=>{const a=tg(),f=FONTS.find(x=>x.k===k);if(a.length)a.forEach(j=>cs[j].f=k===fkey(g)?null:k);else{delete g.fnt;if(k===FONTS[0].k)delete g.fk;else g.fk=k}
      paint();showFn(f.n);if(document.fonts&&window.PFONT)document.fonts.load(window.PFONT(40,k),'あ字').then(()=>{if(CE)CE.paint()}).catch(()=>{})};
    const fb=document.createElement('button');fb.className='no';fb.textContent='フォント';let fT=null,fL=false;
    fb.addEventListener('pointerdown',()=>{fL=false;clearTimeout(fT);fT=setTimeout(()=>{fL=true;fList()},550)});['pointerup','pointercancel','pointerleave'].forEach(n=>fb.addEventListener(n,()=>clearTimeout(fT)));
    fb.onclick=()=>{if(fL){fL=false;return}const a=tg(),c0=a.length?(cs[a[0]].f||fkey(g)):fkey(g);let i=Math.max(0,FONTS.findIndex(f=>f.k===c0));do{i=(i+1)%FONTS.length}while(i&&!fOk(FONTS[i]));setF(FONTS[i].k)};
    const fList=()=>{const bx=document.createElement('div');bx.className='flist';FONTS.forEach(f=>{const x=document.createElement('button');x.textContent=f.n+(fOk(f)?'':'(未登録)');x.disabled=!fOk(f);if(window.PFAM&&window.PFAM[f.k])x.style.fontFamily=window.PFAM[f.k];x.onclick=()=>{setF(f.k);bx.remove()};bx.appendChild(x)});
      const c=document.createElement('button');c.className='no';c.textContent='閉じる';c.onclick=()=>bx.remove();bx.appendChild(c);rw.after(bx)};
    rw.append(rs,fb,mb,iv);
    const tw=document.createElement('div');tw.className='two';const n=document.createElement('button');n.className='no';n.textContent='キャンセル';
    n.onclick=()=>{g.t=t0;if(fk0===undefined)delete g.fk;else g.fk=fk0;if(fn0===undefined)delete g.fnt;else g.fnt=fn0;if(br0)g.br=br0;else delete g.br;if(cs0)g.cs=cs0;else delete g.cs;fin();showOv()};
    const y=document.createElement('button');y.textContent='確定';y.onclick=()=>{fromText();apply(1);saveR(view.m,r);fin();drawResults()};tw.append(n,y);
    /* 回転バー: 左右になぞると選んだ文字が回る */
    const rb=document.createElement('div');rb.className='rotb';rb.innerHTML='<span>🔄</span><i></i>';let r0=null;
    rb.addEventListener('pointerdown',e=>{e.stopPropagation();try{rb.setPointerCapture(e.pointerId)}catch(_){}r0={x:e.clientX,b:tg().map(i=>[i,cs[i].r])}});
    rb.addEventListener('pointermove',e=>{if(!r0)return;const dx=e.clientX-r0.x;r0.b.forEach(([i,r1])=>cs[i].r=Math.max(-180,Math.min(180,r1+dx*.6)));paint()});
    const re=()=>{r0=null};rb.addEventListener('pointerup',re);rb.addEventListener('pointercancel',re);
    /* v932: まとめて回転バー: 選んだ文字全体を、その真ん中を軸に回す(位置も回る)。上のバーは1文字ずつ */
    const rb2=document.createElement('div');rb2.className='rotb';rb2.id='t_ceRotAll';rb2.innerHTML='<span>🔁</span><small style="flex:none;font-size:12px;margin-right:6px">まとめて</small><i></i>';let q0=null;
    const natP=()=>{/* 文字の元の場所(ずらす前)。太=画面の文字の位置から、き・奥=描いた時に覚えた場所から */const o=$('ov'),el=o?[...o.children].filter(x=>x.tagName==='SPAN'):[],Hp=($('pl')&&$('pl').clientHeight)||1;
      if(el.length===C.length&&o.classList.contains('big')){const R0=el.map(e=>e.getBoundingClientRect());return R0.map((r,i)=>({x:r.left+r.width/2-(cs[i].x||0)*Hp,y:r.top+r.height/2-(cs[i].y||0)*Hp,H:Hp}))}
      const N=window.__chN;return N&&N.length===C.length&&N.every(Boolean)?N.map(n=>({...n})):null};
    rb2.addEventListener('pointerdown',e=>{e.stopPropagation();const I=tg();if(!I.length){showFn('先に文字を選んでください');return}const N=natP();if(!N){showFn('この字幕ではまとめて回転できません');return}try{rb2.setPointerCapture(e.pointerId)}catch(_){}
      const P0=I.map(i=>({i,x:N[i].x+(cs[i].x||0)*N[i].H,y:N[i].y+(cs[i].y||0)*N[i].H,r:cs[i].r||0})),cx=P0.reduce((a,q)=>a+q.x,0)/P0.length,cy=P0.reduce((a,q)=>a+q.y,0)/P0.length;q0={x:e.clientX,P0,cx,cy,N}});
    rb2.addEventListener('pointermove',e=>{if(!q0)return;const an=(e.clientX-q0.x)*.6,rd=an*Math.PI/180,co=Math.cos(rd),si=Math.sin(rd);
      q0.P0.forEach(q=>{const vx=q.x-q0.cx,vy=q.y-q0.cy,nx=q0.cx+vx*co-vy*si,ny=q0.cy+vx*si+vy*co,n=q0.N[q.i];cs[q.i].x=Math.max(-1,Math.min(1,(nx-n.x)/n.H));cs[q.i].y=Math.max(-1,Math.min(1,(ny-n.y)/n.H));cs[q.i].r=Math.max(-180,Math.min(180,q.r+an))});paint()});
    const re2=()=>{q0=null};rb2.addEventListener('pointerup',re2);rb2.addEventListener('pointercancel',re2);
    b.append(p,w,rb,rb2,rw,tw);paint()})}

/* ===== 話者(初期は全部きんきん、タップで切り替え) ===== */
/* v765: 決まっていない字幕は'm'ではなく、デフォルトの字幕テンプレート(自動生成で選んだもの)にする */const DSP=()=>{try{const o=stAll();return o.dsp&&stOrd(false).includes(o.dsp)?o.dsp:'m'}catch(_){return 'm'}};
async function speakers(list){const d=DSP();list.forEach(g=>{if(!g.spm)g.sp=d;g.spv=3;delete g.f0;/* v827: 作った字幕にテンプレートのデフォルト位置を入れる(入れないと「元の位置」の大きさで出る) */try{const T=!g.pz&&stAll()[STK(g)],p=T&&Array.isArray(T.pos)&&T.dpz&&T.pos.find(z=>z.id===T.dpz);if(p)stPz(g,p)}catch(_){}})}

/* ===== 相づちの候補 ===== */
const AZ=/^(はい|うん|ええ|え|へえ|へ|ほう|ほ|お|おお|あ|ああ|そう|そうそう|そうね|そうやね|そやね|そやな|せやね|せやな|なるほど|ふん|ふうん|ね|ねえ|な|なあ|ほんま|ほんまや|ほんまに|たしかに|確かに|ん|うむ)+$/;
const isAz=t=>{const n=t.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s、。,.!?！？…・ー〜~っ「」]/g,'');return !!n&&AZ.test(n)};
function drawAz(r,list){const hits=list.filter(g=>isAz(g.t));$('azD').hidden=!hits.length;if(!hits.length)return;
  $('azS').textContent='相づちだけの行('+hits.length+'件)';const L=$('azL');L.innerHTML='';
  hits.forEach(g=>{const l=document.createElement('label');l.className='ck';l.innerHTML='<input type="checkbox" checked><code></code><span></span>';
    l.querySelector('code').textContent=fm1(g.a);l.querySelector('span').textContent=stSpL(g)+' '+g.t;l._g=g;L.appendChild(l)});
  $('azGo').onclick=()=>{const del=new Set([...L.children].filter(l=>l.querySelector('input').checked).map(l=>l._g));if(!del.size)return;
    for(let i=list.length-1;i>=0;i--)if(del.has(list[i])){grpPass(list,list[i]);list.splice(i,1)}saveR(view.m,r);$('azD').open=false;drawResults()}}

/* ===== 訂正の学習 ===== */
let GL=[],GP=[];
function learn(a,b){const A0=a,B0=b;a=[...a];b=[...b];let p=0;while(p<a.length&&p<b.length&&a[p]===b[p])p++;
  let s=0;while(s<a.length-p&&s<b.length-p&&a[a.length-1-s]===b[b.length-1-s])s++;
  let x=a.slice(p,a.length-s).join(''),y=b.slice(p,b.length-s).join('');
  while([...x].length<2&&(p>0||s>0)){if(p>0){p--;x=a[p]+x;y=a[p]+y}else{const c=a[a.length-s];x=x+c;y=y+c;s--}}
  if(!x||x===y||[...x].length>24)return;
  if(!GP.some(e=>e.f===x&&e.t===y))GP.push({f:x,t:y,la:A0,lb:B0});kv('glossP',GP);drawGl()}
/* Claude学習: タップ=チェックして直した物をまとめて覚える/ダブルタップ=覚えている一覧 */
function drawGl(){const b=$('lrn');b.textContent='Claude学習'+(GP.length?'('+GP.length+'件)':'');b.style.opacity=GP.length?'':'.55'}
function commitGl(){if(!GP.length){$('rSt').textContent='学習する直しがありません(直す時に「学習」にチェック)';return}
  const n=GP.length;GP.forEach(e=>{const o=GL.find(x=>x.f===e.f&&x.t===e.t);if(o)o.n++;else GL.push({f:e.f,t:e.t,n:1})});GP=[];kv('gloss',GL);kv('glossP',GP);drawGl();$('rSt').textContent=n+'件を覚えました。次のClaude仕上げから使います'}
press($('lrn'),{tap:commitGl,dbl:openLearn});
function openLearn(){sheet((b,close)=>{b.style.maxHeight='80vh';b.style.overflow='auto';
  const h=document.createElement('h2');h.textContent='新しく直した所';b.appendChild(h);
  if(GP.length){const q=document.createElement('p');q.textContent='覚える行だけチェック(噛んだ所などはチェックしない)';b.appendChild(q)}
  if(!GP.length){const p=document.createElement('p');p.textContent='ありません';b.appendChild(p)}
  GP.forEach(e=>{const l=document.createElement('label');l.className='ck';l.innerHTML='<input type="checkbox"><span></span>';const sp=l.querySelector('span');sp.textContent=e.f+' → '+(e.t||'(削除)');if(e.la!=null){const m=document.createElement('small');m.style.cssText='display:block;opacity:.7;font-size:12px;line-height:1.4';m.textContent='前: '+e.la+'\n後: '+(e.lb||'(削除)');m.style.whiteSpace='pre-wrap';sp.appendChild(m)}l._e=e;b.appendChild(l)});
  const w=document.createElement('div');w.className='two';const n=document.createElement('button');n.className='no';n.textContent='閉じる';n.onclick=close;
  const y=document.createElement('button');y.textContent='チェックした物を覚える(他は捨てる)';y.disabled=!GP.length;
  y.onclick=()=>{[...b.querySelectorAll('.ck')].forEach(l=>{if(l.querySelector('input').checked){const e=l._e,o=GL.find(g=>g.f===e.f&&g.t===e.t);if(o)o.n++;else GL.push({f:e.f,t:e.t,n:1})}});
    GP=[];kv('gloss',GL);kv('glossP',GP);close();drawGl()};w.append(n,y);b.appendChild(w);
  if(GL.length){const h2=document.createElement('h2');h2.textContent='覚えている訂正('+GL.length+'件)';const p=document.createElement('p');p.textContent='Claude仕上げの時に参考にします。長タップで忘れる。';b.append(h2,p);
    GL.forEach(e=>{const d=document.createElement('div');d.className='gl';d.textContent=e.f+' → '+(e.t||'(削除)')+(e.n>1?'  ×'+e.n:'');
      press(d,{long:()=>{GL.splice(GL.indexOf(e),1);kv('gloss',GL);try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}d.remove()}});b.appendChild(d)})}})}

/* ===== Claudeで仕上げ ===== */
let MAXC=18,LB2=false;
/* v747: 文字数・改行は字幕テンプレート(「デフォルト」のもの)の mc・lb から。無ければ今までのタイムラインのテンプレートの maxc */
const MCDEF=()=>{const T=window.tltNowG&&window.tltNowG();return T&&T.sub&&+T.sub.maxc||18};
/* v926: 字幕生成の文字数(1行)と行数(1〜3)は、生成の時に決めて覚えておく(genML)。初めては今のデフォルトのテンプレートの値 */
let LNS=1;
function genGet(){let v=null;try{v=JSON.parse(localStorage.getItem('genML')||'null')}catch(_){}if(!v||!(+v.mc)){let T=null;try{const o=stAll();T=o[o.dsp]||o[stOrd(false)[0]]}catch(_){}v={mc:T&&+T.mc||MCDEF(),ln:T&&T.lb==='2'?2:1}}return {mc:Math.max(5,Math.min(30,+v.mc|0)),ln:Math.max(1,Math.min(3,+v.ln|0||1))}}
function genPut(mc,ln){try{localStorage.setItem('genML',JSON.stringify({mc,ln}))}catch(_){}mcSync()}
function mcSync(){try{const v=genGet();MAXC=v.mc;LNS=v.ln;LB2=LNS>1}catch(e){MAXC=MCDEF();LNS=1;LB2=false}}
/* v493: 英文は単語・句読点・句の切れ目で配分。短い日本語にも全文を複製しない */
function splitEnglish(text,parts){const words=String(text||'').trim().split(/\s+/).filter(Boolean),N=parts.length,out=[];if(!N)return out;
  const weights=parts.map(t=>Math.max(1,[...String(t)].length)),total=weights.reduce((a,b)=>a+b,0);let at=0,used=0;
  for(let k=0;k<N-1;k++){used+=weights[k];const remain=N-k-1,lo=at+(words.length-at>remain?1:0),hi=Math.max(lo,words.length-Math.min(remain,words.length-at)),goal=words.length*used/total;let cut=lo,best=Infinity;
    for(let j=lo;j<=hi;j++){const prev=words[j-1]||'',next=words[j]||'';let score=Math.abs(j-goal);if(/[.!?;:]$/.test(prev))score-=2;else if(/,$/.test(prev))score-=1.2;if(/^(and|but|or|because|while|from|to|for|with|in|on|at)$/i.test(next))score-=.6;if(/^(a|an|the|my|your|our|their|to|from|of|with|in|on|at|and|or)$/i.test(prev))score+=2;if(j===at&&words.length-at>remain)score+=10;if(score<best){best=score;cut=j}}
    out.push(words.slice(at,cut).join(' '));at=cut}out.push(words.slice(at).join(' '));return out}
function assignEnglish(rows,texts){const values=rows.map((g,i)=>String(texts[i]||'').trim());for(let i=0;i<rows.length;){let j=i+1;while(j<rows.length&&values[j]===values[i])j++;
    if(j-i>1&&values[i].split(/\s+/).length>=5&&new Set(rows.slice(i,j).map(g=>g.t)).size>1){const parts=splitEnglish(values[i],rows.slice(i,j).map(g=>g.t));parts.forEach((t,k)=>values[i+k]=t)}i=j}
  rows.forEach((g,i)=>{if(values[i])g.en=values[i];else delete g.en})}
/* 分割保存時はAPI設定があれば前後を踏まえて訳し直す。通信不可でも単語を壊さず保存できる */
async function refineEnglish(rows,source){if(!source||rows.length<2||!window.claudeTr||!window.apiKey||!window.apiKey())return;
  try{st('英語字幕の分割を調整中…');const result=await window.claudeTr(rows.map(g=>g.t),[],source);if(!Array.isArray(result)||result.length!==rows.length||result.some(t=>typeof t!=='string'))throw new Error('翻訳の形式');assignEnglish(rows,result);st('英語字幕も分割しました')}
  catch(e){st('英語は単語の切れ目で分割しました（翻訳の調整はできませんでした）')}}
function MAXL(){return MAXC*(typeof LNS!=='undefined'?LNS:1)}/* 1つの字幕に入る文字数(2行までなら2倍) */
function cutAt(c,L){/* v805: 半分ではなく、1行目を設定の文字数(L)まで詰める(残りが3文字未満にならない所。句読点・助詞の切れ目は少し前でも優先) */const mid=Math.max(c.length/2,Math.min(L,c.length-3));let best=-1,bs=1e9;
  for(let i=1;i<c.length;i++){const R2=c.length-i;if(i>L||R2>L||(c.length>=6&&(R2<3||i<3)))continue;const pre=c.slice(0,i).join(''),nx=c[i];
    let w=Math.abs(i-mid);if(/[、,!?！？ 　]$/.test(pre))w-=6;else if(/(から|けど|ので|って|ては|ても|には|では|とか|たら|して|は|が|を|に|で|と|も|ね|て|よ|な)$/.test(pre)&&!/[ぁぃぅぇぉっゃゅょー]/.test(nx))w-=3;
    if(w<bs){bs=w;best=i}}return best}
function split18(t,L){L=L||MAXL();const c=[...t];if(c.length<=L)return [t];
  let best=cutAt(c,L);if(best<0)best=Math.ceil(c.length/2);
  const a=c.slice(0,best).join('').replace(/[、,\s]+$/,''),b=c.slice(best).join('').replace(/^[\s]+/,'');
  return [...split18(a,L),...split18(b,L)].filter(Boolean)}
/* v170: 行を分ける時の区切りは、文字数で決めた位置の近く(±0.25秒)で一番静かな所に寄せる(声の途中で切れないように) */
function snapQ(q,lo,hi){if(!audio||hi-lo<0.1)return q;const P=audio.pcm,w=Math.round(SR*0.03);let best=q,bv=1e9;
  for(let t=Math.max(lo,q-0.25);t<=Math.min(hi,q+0.25);t+=0.01){const c=Math.round(t*SR);let e=0;for(let i=Math.max(0,c-w);i<Math.min(P.length,c+w);i++)e+=P[i]*P[i];e+=Math.abs(t-q)*1e-4;if(e<bv){bv=e;best=t}}return best}
/* 声のある時間だけで割合を取る: A〜Bの中で、声がある部分(10ms単位)の累計が frac になる時刻 */
function voicedAt(A,B,frac){if(!audio)return A+(B-A)*frac;const P=audio.pcm,f=Math.round(SR*0.01),n=Math.max(1,Math.round((B-A)*100)),E=new Float32Array(n);let mx=0;
  for(let k=0;k<n;k++){const s0=Math.round(A*SR)+k*f;let e=0;for(let i=s0;i<s0+f&&i<P.length;i++)e+=P[i]*P[i];E[k]=e;if(e>mx)mx=e}
  const th=mx*0.02;let tot=0;for(let k=0;k<n;k++)if(E[k]>th)tot++;if(!tot)return A+(B-A)*frac;
  let c=0;const goal=tot*frac;for(let k=0;k<n;k++){if(E[k]>th)c++;if(c>=goal)return A+(k+1)/100}return B}
/* v174: 息継ぎ(0.12秒以上の静かな所)の真ん中を探す */
function pausesIn(A,B){if(!audio)return [];const P=audio.pcm,f=Math.round(SR*0.01),n=Math.max(1,Math.round((B-A)*100)),E=new Float32Array(n);let mx=0;
  for(let k=0;k<n;k++){const s0=Math.round(A*SR)+k*f;let e=0;for(let i=s0;i<s0+f&&i<P.length;i++)e+=P[i]*P[i];E[k]=e;if(e>mx)mx=e}
  const th=mx*0.02,out=[];let st=-1;for(let k=0;k<=n;k++){const q=k<n&&E[k]<=th;if(q&&st<0)st=k;if(!q&&st>=0){if(k-st>=12&&st>0&&k<n)out.push(A+(st+k)/200);st=-1}}return out}
/* v181: 行の端を波形に吸い付ける(始まり=声が出た所、終わり=声が消えた所、±0.35秒以内) */
/* v575: 字幕が声より遅れる対策。始まりが声の途中なら、その声の出始め(0.8秒前まで・前の行の終わりより後)まで戻す。
   終わりは「声が消えた所」まで前から探す(後ろの行の声まで伸ばして、次の行の始まりを遅らせない) */
function tighten(cs,lo,hi){if(!audio||!cs.length)return;const P=audio.pcm,f=Math.round(SR*0.01);
  const en=t=>{const s0=Math.round(t*SR);let e=0;for(let i=Math.max(0,s0);i<s0+f&&i<P.length;i++)e+=P[i]*P[i];return e};
  let mx=0;for(let t=lo;t<hi;t+=0.01){const e=en(t);if(e>mx)mx=e}const th=mx*0.03;if(!th)return;
  const on=t=>en(t)>th&&en(t+0.01)>th,O=cs.map(g=>({a:g.a,b:g.b}));
  cs.forEach((g,i)=>{const pb=i?O[i-1].b:lo,na=i<cs.length-1?O[i+1].a:hi;
    if(on(g.a)){let t=g.a;const m=Math.max(lo,pb,g.a-0.8);while(t-0.01>=m&&on(t-0.01))t-=0.01;g.a=Math.max(lo,t-0.03)}
    else{const a1=Math.min(g.b,g.a+0.35);for(let t=g.a;t<=a1;t+=0.01)if(on(t)){g.a=Math.max(lo,t-0.05);break}}
    if(on(g.b-0.01)){let t=g.b;const m=Math.min(hi,na,g.b+0.35);while(t+0.01<=m&&on(t))t+=0.01;g.b=Math.min(hi,Math.max(g.b,Math.min(na,t+0.08)))}
    else{const b0=Math.max(g.a+0.2,g.b-0.35);for(let t=g.b;t>=b0;t-=0.01)if(on(t-0.01)){g.b=Math.min(hi,t+0.08);break}}});
  for(let i=1;i<cs.length;i++){const p=cs[i-1],g=cs[i];if(g.a<p.b){if(g.a-p.a>=0.2)p.b=g.a;else{const ps=pausesIn(Math.max(p.a,g.a-0.3),Math.min(g.b,p.b+0.3));const m=ps.length?ps[0]:(g.a+p.b)/2;p.b=m;g.a=m}}}
  cs.forEach(g=>{if(g.b-g.a<0.2)g.b=g.a+0.2})}
/* 区切り: 声のある時間の割合で決めた位置の近く(±0.8秒)に息継ぎがあればそこ、なければ近くの一番静かな所 */
function splitAt(A,B,frac,lo,hi){const t0=Math.max(lo,Math.min(hi,voicedAt(A,B,frac)));
  const c=pausesIn(A,B).filter(t=>t>=lo&&t<=hi&&Math.abs(t-t0)<=0.8).sort((x,y)=>Math.abs(x-t0)-Math.abs(y-t0));return c.length?c[0]:snapQ(t0,lo,hi)}
/* 空行には英訳を割り当てず、英文は文字のある行に残す */
function editEnglish(text,parts){const words=parts.filter(t=>t.trim());if(!words.length)return parts.map((_,i)=>i?'':text);
  const tr=splitEnglish(text,words);let i=0;return parts.map(t=>t.trim()?tr[i++]:'')}
function fix18(list,noLen,keepEmpty=false){const out=[];list.forEach(g=>{const ps=keepEmpty?String(g.t).split('\n'):String(g.t).split(/\n+/).map(s=>s.trim()).filter(Boolean).flatMap(t=>noLen?[t]:split18(t));/* v1023: noLen=改行の所だけで分ける(自分で直した・入れた字幕) */if(ps.length<2){if(ps[0])g.t=ps[0];out.push(g);return}
  /* v186: 言葉の時間があればその切れ目で分ける */
  const ens=g.en?(keepEmpty?editEnglish(g.en,ps):splitEnglish(g.en,ps)):null,ws=g.w&&g.w.length?g.w:null,oc=ws?ws.reduce((n,w)=>n+w.n,0):0;
  const cut=(fr,lo,hi)=>{if(!ws||!oc)return null;let c=0;const cs=[];ws.forEach((w,j)=>{if(j&&w.a>=lo&&w.a<=hi)cs.push({c,a:w.a});c+=w.n});if(!cs.length)return null;const goal=fr*oc;return cs.sort((x,y)=>Math.abs(x.c-goal)-Math.abs(y.c-goal))[0].a};
  /* v490: 短い認識区間でも残りの字幕の時間を確保し、境目の逆転を防ぐ */
  const weight=x=>Math.max(1,Array.from(x).length),tot=ps.reduce((n,x)=>n+weight(x),0),step=Math.min(0.15,(g.b-g.a)/ps.length);let p=g.a,cc=0;ps.forEach((x,k)=>{cc+=weight(x);const lo=p+step,hi=g.b-step*(ps.length-k-1),q=k===ps.length-1?g.b:Math.max(lo,Math.min(hi,cut(cc/tot,lo,hi)??splitAt(g.a,g.b,cc/tot,lo,hi)));const pc={...g,a:p,b:q,t:x,o:k?'':g.o,chk:k?'':g.chk};if(ens){if(ens[k])pc.en=ens[k];else delete pc.en}if(k){delete pc.se;GHK.forEach(f=>delete pc[f])}/* v229: SEと枠の設定は最初の行だけ */if(ws)pc.w=ws.filter(w=>w.a>=p-1e-3&&w.a<q-1e-3);out.push(pc);p=q})});
  /* v747: 2行まで=1行の文字数を超えた字幕は中で改行(g.br) *//* v926: 行数(LNS)まで、1行の文字数ごとに中で改行 */if(typeof LNS!=='undefined'&&LNS>1)out.forEach(g=>{const c=[...String(g.t||'')];if(c.length>MAXC&&!(g.br&&g.br.length)){const br=[];let o=0;while(br.length<LNS-1&&c.length-o>MAXC){const i=cutAt(c.slice(o,o+MAXC*2),MAXC);if(i<=0)break;o+=i;br.push(o)}if(br.length)g.br=br}});
  list.splice(0,list.length,...out)}
/* v273: 自動修正はしばらくの間「、」を消して、その区切りにスペースを入れるだけ(Claudeには送らない)。SIMPLEFIX=falseで元に戻る */
const SIMPLEFIX=true;
const spT=t=>String(t||'').replace(/[、，,。．]+/g,' ').replace(/[\s　]+/g,' ').trim();
async function fixSegs(sample,segs){
  if(segs.some(g=>!g.sp||g.spv!==3))await speakers(segs);
  if(SIMPLEFIX)return segs.map(g=>({a:g.a,b:g.b,t:spT(g.t),o:g.t,chk:'',sp:g.sp,spm:g.spm||undefined,spv:3,w:g.w})).filter(g=>g.t);
  const lines=segs.map((g,i)=>i+'\t'+fm1(g.a)+'-'+fm1(g.b)+'\t'+(SPK(g)==='f'?'女':'男')+'\t'+g.t).join('\n');
  const gl=GL.slice().sort((a,b)=>b.n-a.n).slice(0,120).map(e=>e.f+' → '+(e.t||'(削除)')).join('\n');
  const prompt=`あなたはYouTube動画の字幕編集者です。音声認識(Whisper)の結果を、動画に載せる字幕に仕上げてください。

【チャンネル情報】
- チャンネル名「きんきんの我楽苦多部屋(がらくたべや)」。冒頭の挨拶は多くの場合「どうも、我楽苦多部屋です」
- 投稿者は関西の男性(きんきん)。バイクが軸で、DIY・ツーリング・キャンプの動画。奥さんが話すこともある
- 話し言葉・関西弁はそのまま活かす(標準語に直さない)

【やること】
1. 誤変換を直す(固有名詞・バイク/工具/キャンプ用語・前後の文脈から明らかなもの)
2. 音声認識の誤りによる同じ言葉の繰り返しは消す
3. 「えー」「あのー」「えっと」など意味のないつなぎ言葉は消す
4. 字幕1枚は10〜16文字を目安、最長18文字(厳守)。短すぎる断片は前後とまとめ、長いものは自然な位置で分ける。句読点「。」「、」は使わない。文の途中にもスペースは入れない。?・!は必要なら使う
5. 話者(男=きんきん/女=奥さん)が違う行は1枚にまとめない
6. 聞かないと確定できない所(数字・年・人名・意味が通らない所)は直さずに、chk に短い理由を書く

${gl?'【過去にユーザーが直した例(元 → 正)。同じ間違いがあれば同じように直す】\n'+gl+'\n\n':''}【入力】1行=番号<TAB>時間<TAB>話者<TAB>文字
${lines}

【出力】JSON配列のみ。要素は {"from":元の最初の番号,"to":元の最後の番号,"texts":["字幕1枚目","2枚目"...],"chk":"要確認の理由(なければ空文字)"}
- from〜to は連続した元の行。消す行はどこにも含めない
- 並びは時間順。例: [{"from":0,"to":0,"texts":["どうも、我楽苦多部屋です"],"chk":""}]`;
    const out=await sample.json(prompt,{modelTier:'default'});
    if(!Array.isArray(out))throw {code:'invalid_json'};
    const res=[];
    out.forEach(gp=>{const f=Math.max(0,Math.min(segs.length-1,+gp.from|0)),t=Math.max(f,Math.min(segs.length-1,+gp.to|0));
      const texts=(Array.isArray(gp.texts)?gp.texts:[String(gp.texts||'')]).map(x=>String(x).trim()).filter(Boolean).flatMap(t=>split18(t));if(!texts.length)return;
      const A=segs[f].a,B=segs[t].b,tot=texts.reduce((n,x)=>n+[...x].length,0)||1;let p=A,cc=0;
      /* v182: 元の言葉の切れ目(時間付き)を候補にする。文字数の割合から一番近い切れ目で分ける */
      const cand=[];let oc=0;segs.slice(f,t+1).forEach((g,gi)=>{const ws=g.w&&g.w.length?g.w:[{a:g.a,n:[...g.t].length}];ws.forEach((w,j)=>{if(gi||j)cand.push({c:oc,a:j?w.a:g.a});oc+=w.n})});
      const cut=(fr,lo,hi)=>{const ok=cand.filter(x=>x.a>=lo&&x.a<=hi);if(!ok.length||!oc)return null;const goal=fr*oc;return ok.sort((x,y)=>Math.abs(x.c-goal)-Math.abs(y.c-goal))[0].a};
      const orig=segs.slice(f,t+1).map(g=>g.t).join(' ');
      const cn={m:0,f:0,b:0};segs.slice(f,t+1).forEach(g=>cn[SPK(g)]++);const fc=Object.keys(cn).sort((x,y)=>cn[y]-cn[x])[0],man=segs.slice(f,t+1).some(g=>g.spm);
      texts.forEach((x,k)=>{cc+=[...x].length;const q=k===texts.length-1?B:(cut(cc/tot,p+0.15,B-0.15)??splitAt(A,B,cc/tot,p+0.15,B-0.15));res.push({a:p,b:q,t:x,o:k===0?orig:'',chk:k===0?String(gp.chk||''):'',sp:fc,spm:man||undefined,spv:3});p=q})});
  return res}
const errMsg=e=>{const c=e&&e.code;return c==='not_granted'?'Claudeの使用が許可されませんでした':c==='rate_limited'?'混み合っています。少し待ってからもう一度':c==='invalid_json'?'うまく受け取れませんでした。もう一度押してください':'エラー: '+(c||'')+' '+(e&&e.message||'')};
$('fx').onclick=async()=>{
  const mk=view.m,r=R[mk];if(!r||!r.raw.length)return;
  let sample=null;try{sample=window.claude&&await window.claude.use('sample')}catch(e){}
  if(!sample){$('rSt').textContent='この画面ではClaudeを使えません(claude.aiで開いてください)';return}
  $('fx').disabled=true;$('rSt').textContent='Claudeが考え中…(30秒〜1分ほど)';
  try{r.fix=ovFix(genDef(rndFont(await fixSegs(sample,r.raw))));/* v901 */r.s18=0;await saveR(mk,r);view.m=mk;view.v='fix';$('rSt').textContent='';drawResults()}
  catch(e){$('rSt').textContent=errMsg(e)}
  $('fx').disabled=false;
};

/* ===== 開く・閉じる(本体のページ移動から呼ばれる) ===== */
/* v372: 設定ページから開いた時もダウンロード欄を作る */window.subInit=()=>init();
async function init(){if(inited)return;inited=true;
  try{const m=localStorage.getItem('asrModel');if(MODELS[m])model=m}catch(e){}
  drawModelBtns();drawLinks();st('準備中…');
  try{T=await import(TURL+'transformers.min.js');
    const wp=T.env.backends.onnx.wasm.wasmPaths;let u=(typeof wp==='string'?wp:(wp&&wp.wasm)||'')+(typeof wp==='string'?'ort-wasm-simd-threaded.jsep.wasm':'');
    if(/\.wasm$/.test(u)){wasmUrl=u;WASM=u.split('/').pop()||WASM}}catch(e){st('部品を読み込めませんでした: '+e.message)}
  {const ms=await kv('models2');if(ms&&ms.length)picked=ms.filter(f=>which(f.name));
   TPL=Object.assign(TPL,(await kv('tpl'))||{});if(!TPL.b)TPL.b={c:TDEF.b};
   GL=(await kv('gloss'))||[];GP=(await kv('glossP'))||[]}
  drawLinks();await resolve()}
/* 残す範囲を1本に書き出す(実時間かかる)。範囲の切替中は録画を一時停止するので、つなぎ目にズレが入らない */
async function renderJob(){const MIMES=[['video/mp4;codecs=avc1.42E01E,mp4a.40.2','mp4'],['video/mp4','mp4'],['video/webm;codecs=vp9,opus','webm'],['video/webm','webm']];
  const pick=MIMES.find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m[0]));if(!pick)throw new Error('書き出しに対応していません');
  const W=1280,H=720,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const ev=document.createElement('video');ev.playsInline=true;ev.preload='auto';
  const ac=new AudioContext();await ac.resume();const dest=ac.createMediaStreamDestination();ac.createMediaElementSource(ev).connect(dest);
  const stream=cv.captureStream(30);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
  const rec=new MediaRecorder(stream,{mimeType:pick[0],videoBitsPerSecond:4e6});const chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  const done=new Promise(r=>rec.onstop=r);rec.start(1000);rec.pause();
  const ev1=(el,n)=>new Promise(r=>el.addEventListener(n,r,{once:true}));
  const draw=()=>{try{g.drawImage(ev,0,0,W,H)}catch(_){}};
  try{for(const r of JOB){
    if(ev._u!==r.url){ev._u=r.url;ev.src=r.url;await ev1(ev,'loadedmetadata')}
    ev.currentTime=r.a;await ev1(ev,'seeked');draw();
    const pl=ev1(ev,'playing');await ev.play();await pl;rec.resume();
    await new Promise(res=>{const tick=()=>{draw();const t=ev.currentTime,vt=r.v0+Math.max(0,t-r.a);
      st('書き出し中 '+fms(vt)+' / '+fms(VD)+'('+Math.round(vt/VD*100)+'%)'+BGTIP+'');
      if(t>=r.b-0.02||ev.ended){rec.pause();ev.pause();res()}else requestAnimationFrame(tick)};tick()})}
  }finally{try{rec.state!=='inactive'&&rec.stop()}catch(_){}await done;ac.close()}
  return new Blob(chunks,{type:pick[0].split(';')[0]})}
/* ===== v227: 字幕ページの字幕とSEを、タイムライン(プレビュー・書き出し)に出す =====
   行は元動画の時間(ka/oa〜kb/ob)で持っているので、タイムラインの残す範囲(segs)に当てはめて置く。
   き・奥はキャンバス(subPaint)、太はDOMを画面外で組んで、その見た目をキャンバスに描き写す */
const seL=()=>(TL.seList||[]).concat(window.tltSeList?window.tltSeList():[]);window.seAll=()=>SE.map(x=>({id:x.id,n:x.n}));
const TL={keys:'',rows:{},list:[],grps:[],seList:[],sig:'',dirty:true,busy:null,cache:new Map(),host:null,imgs:{},seT:null};
/* v648: 字幕が変わった印(dirty)が付いたら、裏の書き出しの準備もやり直す */{let d=TL.dirty;Object.defineProperty(TL,'dirty',{get:()=>d,set:v=>{d=v;if(v)try{window.xbgBump&&window.xbgBump()}catch(e){}},enumerable:true,configurable:true})}
async function tlLoad(segs){
  /* v477: もう1本として入れた動画(key#2)は元の動画の文字起こしを使う */const BK=k=>String(k||'').replace(/#\d+$/,'');
  const keys=[...new Set(segs.filter(s=>s.clip).map(s=>BK(s.clip.key)))];
  if(TL.dirty||keys.join('|')!==TL.keys){TL.dirty=false;
    const rows={},resM={},SM0=[];let pref=null,pv=null;try{pref=localStorage.getItem('asrView');pv=localStorage.getItem('asrVv')}catch(e){}
    for(const K of keys){const rs={};for(const m of SUBM()){const r=await kv('res_'+m+'|'+K);if(r&&r.raw)rs[m]=r}
      const ms=Object.keys(rs);if(!ms.length)continue;let base=[];
      if(ms.length){const m=rs[pref]?pref:ms.sort((a,b)=>((rs[b].info||{}).at||0)-((rs[a].info||{}).at||0))[0];
        /* v838: 字幕ページを範囲(クリップ・コーナー)で開いて保存すると、範囲外の字幕は rawOut/fixOut に分けて残る。タイムラインではそれも合わせて出す(前は範囲外の字幕がタイムラインから消えていた) */{const L=pv==='raw'||!rs[m].fix?'raw':'fix';base=(rs[m][L]||[]).concat(rs[m][L+'Out']||[]).filter(g=>g&&g.ka!=null&&!g.gap&&typeof g.t==='string')}resM[K]={key:'res_'+m+'|'+K,r:rs[m]};if(Array.isArray(rs[m].sem))SM0.push(...rs[m].sem)}
      rows[K]=base}
    {const nr=await kv('res_nar|ALL'),nrows=((nr&&nr.raw)||[]).filter(g=>g&&g.ka!=null&&typeof g.t==='string'&&g.t.trim());if(nrows.length){rows['_nar']=nrows;resM['_nar']={key:'res_nar|ALL',r:nr}}}
    TL.res=resM;TL.rows=rows;TL.sem=SM0;TL.keys=keys.join('|');TL.sig='';
    {const t=await kv('tpl');if(t){TPL=Object.assign(TPL,t);if(!TPL.b)TPL.b={c:TDEF.b}}}
    const sl=await kv('se|list');if(sl)SE=sl}
  const sig=tlSig(segs);
  if(sig!==TL.sig){TL.sig=sig;TL.cache.clear();
    const M=[];let o=0;segs.forEach(s=>{if(s.clip)M.push({k:BK(s.clip.key),i:s.clip.key,a:s.start,b:s.end,g:o,r:s.spd>0?s.spd:1});else if(s.bk)M.push({k:s.bk,i:'',a:0,b:s.end-s.start,g:o,r:1});o+=(s.end-s.start)/(s.spd>0?s.spd:1)});
    /* v477: 同じ動画が2本(key と key#2)ある時は、それぞれに字幕を置く(ナレーションは1本目だけ) */
    const at=(k,t,end,I)=>{const m=M.find(q=>q.k===k&&(I==null||!q.i||q.i===I)&&(end?t>q.a+1e-3&&t<=q.b+0.002:t>=q.a-0.002&&t<q.b-1e-3));return m?{m,v:m.g+Math.max(0,Math.min(m.b-m.a,t-m.a))/m.r}:null};
    const out=[];
    /* v1064: 同じ動画の同じ時間がタイムラインに2回以上ある時(同じ所をもう一度入れた)は、それぞれの所に字幕を置く。前は最初の所にだけ置いたので、後ろの所は字幕がほとんど無く、1つの字幕が出っぱなしだった(字幕ページで開くと字幕が入っているのに) */
    const RG=[];M.forEach((q,i)=>{const p=M[i-1];RG.push(i&&p.k===q.k&&q.a>=p.b-0.01?RG[i-1]:(i?RG[i-1]+1:0))});
    const atAll=(k,t,end,I)=>{const R=[];M.forEach(m=>{if(m.k===k&&(I==null||!m.i||m.i===I)&&(end?t>m.a+1e-3&&t<=m.b+0.002:t>=m.a-0.002&&t<m.b-1e-3))R.push({m,v:m.g+Math.max(0,Math.min(m.b-m.a,t-m.a))/m.r})});return R};
    const DUP=new Set();M.forEach((x,i)=>M.forEach((y,j)=>{if(j>i&&x.k===y.k&&x.i===y.i&&Math.min(x.b,y.b)-Math.max(x.a,y.a)>0.05)DUP.add(x.k)}));
    Object.entries(TL.rows).forEach(([K,L])=>L.forEach(g=>{const IS=[...new Set(M.filter(q=>q.i&&(q.k===g.ka||q.k===g.kb)).map(q=>q.i))];(IS.length>1&&K!=='_nar'?IS:[null]).forEach(I=>{const SS=atAll(g.ka,g.oa,false,I),EE=atAll(g.kb,g.ob,true,I);
      if(!SS.length&&!EE.length)return;const P=SS.length?SS.map(s=>[s,EE.find(e=>RG[M.indexOf(e.m)]===RG[M.indexOf(s.m)]&&M.indexOf(e.m)>=M.indexOf(s.m))||(EE.length?EE[0]:null)]):EE.map(e=>[null,e]);
      P.forEach(([s,e])=>{
      /* v1007: 端が見つからない時は、元の長さ(無ければ2秒)だけ。前はその部分(クリップ)の終わりまで伸びて、1つの字幕が出っぱなしで後の字幕を隠していた */const d0=(isFinite(g.ob)&&isFinite(g.oa)&&g.ob>g.oa&&g.kb===g.ka)?g.ob-g.oa:2;if(!e)e={v:Math.min(s.m.g+(s.m.b-s.m.a)/s.m.r,s.v+d0/s.m.r)};if(!s)s={v:Math.max(e.m.g,e.v-d0/e.m.r)};
      /* v948: 始まりと終わりが別の部分にある字幕は、タイムラインで続いている(同じ動画で元の時間が進む)部分の中でだけ伸ばす。入れ替えで離れた部分まで伸びて1つの字幕が出っぱなしになっていた */
      if(s.m&&e.m&&s.m!==e.m){let j=M.indexOf(s.m);const je=M.indexOf(e.m);while(j<je&&M[j+1]&&M[j+1].k===M[j].k&&M[j+1].a>=M[j].b-0.01)j++;if(j!==je){const q=M[j];e={v:q.g+(q.b-q.a)/q.r,m:q}}}
      if(e.v-s.v<0.05)return;const o=Object.assign({},g,{a:s.v,b:e.v});if(I&&o.grp)o.grp=o.grp+'@'+I;const mm=s.m||e.m;if(o.grp&&DUP.has(mm.k))o.grp=o.grp+'~'+RG[M.indexOf(mm)];if(K==='_nar')o.nar=1;if(g.vka!=null){const VV=atAll(g.vka,g.voa,false,I),q=VV.find(x=>RG[M.indexOf(x.m)]===RG[M.indexOf(mm)])||VV[0];o.va=q?q.v:s.v}o._src=g;o._K=K;out.push(o)})})}));
    out.sort((x,y)=>x.a-y.a);
    {const n={};out.forEach(x=>{if(x.grp)n[x.grp]=(n[x.grp]||0)+1});out.forEach(x=>{if(x.grp&&n[x.grp]<2)delete x.grp})}
    const G={};out.forEach(x=>{if(x.grp)(G[x.grp]=G[x.grp]||[]).push(x)});
    TL.list=out;TL.grps=Object.keys(G).map(id=>({id,m:G[id]}));{const SM=[];(TL.sem||[]).forEach(m=>{if(!m||!m.se)return;const q=at(m.k,m.o,false,null);if(q)SM.push(Object.assign({},m,{a:q.v,b:q.v+(m.u>0?m.u:0),seo:0,_sem:1}))});SM.sort((x,y)=>x.a-y.a);TL.seList=seClips(out,SM)}/* v916: SE2・SE3 も。v1012: 再生ヘッドの位置に入れたSE */
    if(window.narApi)await Promise.all(out.filter(x=>x.akey).map(x=>window.narApi.ensure(x.akey)))}}
const tlSig=segs=>JSON.stringify(segs.map(s=>s.clip?[s.clip.key,+s.start.toFixed(3),+s.end.toFixed(3),s.spd||1]:[s.bk||0,+(s.end-s.start).toFixed(3)]));
/* その時間に出ている物(グループは出ている行の数まで)。同じなら描いた絵を使い回す */
/* v1008: グループは、どれかの行が出ている時か、行と行の短いすき間(1.5秒まで)だけ。前はグループの最初〜最後の間ずっとグループを出したので、離れた所に行があるグループが出っぱなしになり、その間の字幕が出なかった。
   重なった時は後から始まった物を出す(v1007) */
function tlPick(t){let best=null,ba=-1e9;
  for(const G of TL.grps){const m=G.m;if(!(t>=m[0].a&&t<m[m.length-1].b))continue;let ok=false;
    for(let i=0;i<m.length;i++){if(t>=m[i].a&&t<m[i].b){ok=true;break}if(i+1<m.length&&t>=m[i].b&&t<m[i+1].a&&m[i+1].a-m[i].b<=1.5){ok=true;break}}
    if(!ok)continue;const n=m.filter(x=>x.a<=t),la=n.length?n[n.length-1].a:m[0].a;if(la>=ba){ba=la;best='g'+G.id+'|'+n.length}}
  TL.list.forEach((x,j)=>{if(x.grp)return;if(t>=x.a&&t<x.b&&x.a>ba){ba=x.a;best='r'+j}});return best}
function tlHost(W,H){let h=TL.host;
  if(!h){h=document.createElement('div');h.setAttribute('aria-hidden','true');h.style.cssText='position:fixed;left:-30000px;top:0;overflow:hidden;pointer-events:none;visibility:visible';
    const o=document.createElement('div');o.id='t_ovx';h.appendChild(o);document.body.appendChild(h);TL.host=h;
    const css=[];for(const ss of document.styleSheets){let rs;try{rs=ss.cssRules}catch(e){continue}
      for(const r of rs)if(r.selectorText&&r.selectorText.includes('#t_ov'))css.push(r.cssText.replace(/#t_ov(?![\w-])/g,'#t_ovx'))}
    css.push('#t_ovx,#t_ovx *{animation:none!important;transition:none!important}','#t_ovx .nps::before,#t_ovx .nps::after{content:none!important}');
    const st=document.createElement('style');st.textContent=css.join('\n');document.head.appendChild(st);
    css.join(' ').replace(/url\("?(data:[^")]+)"?\)/g,(_,u)=>{tlImg(u);return _})}
  h.style.width=W+'px';h.style.height=H+'px';return h}
function tlImg(u){let m=TL.imgs[u];if(!m){m=TL.imgs[u]=new Image();m.src=u}return m.complete&&m.naturalWidth?m:null}
/* v482: 英語字幕を描く(日本語の字幕のすぐ下。はみ出す時は画面の下に合わせる)。プレビューと書き出しで同じ */
/* v486: 英語字幕。大きさは画面に対して決まった大きさ(日本語に合わせて大きくしない)×行の倍率 ens。位置は日本語の下(o={cx,yb,g})。
   下に入りきらない時は shift(日本語を上げる量)を返す。enLay で位置を決めて enPaint で描く */
function enLay(x,W,H,txt,o){o=o||{};const S=window.enSt(),g=o.g||{};let fs=Math.max(8,H*S.sz/100*(g.ens||1));const mw=(o.vertical?H:W)*.92;x.save();x.font=window.enFont(fs);
  const ws=String(txt).split(/\s+/),ls=[];let l='';ws.forEach(w=>{const n=l?l+' '+w:w;if(l&&x.measureText(n).width>mw){ls.push(l);l=w}else l=n});if(l)ls.push(l);const tw=Math.max(...ls.map(s=>x.measureText(s).width));x.restore();
  /* v492: 縦書き日本語の右側へ、英文全体を時計回り90度。大きさは設定値を維持 */
  if(o.vertical&&o.xb!=null&&o.cy!=null){/* v494: 自動縮小しない。設定サイズと手動倍率だけを使用 */const lh=fs*1.2,h=ls.length*lh,th=tw,dy=(S.dy+(g.edy||0))/100*H;let X=o.xb+fs*.15+h/2,y=th>H*.96?o.cy+dy:Math.max(th/2+H*.02,Math.min(H*.98-th/2,o.cy+dy));const shiftX=Math.max(0,X+h/2-W*.98);X-=shiftX;return {fs,ls,lh,h,X,y,vertical:true,shift:0,shiftX,ol:g.eol!=null?g.eol:S.ol,col:S.col}}
  const lh=fs*1.2,h=ls.length*lh,dy=(S.dy+(g.edy||0))/100*H,sub=(S.pos==='sub'||o.line)&&o.yb!=null;let y=!o.line&&S.pos==='top'?H*.05+dy:!sub?H*.93-h+dy:o.yb+fs*.15+dy,shift=0;
  if(sub&&y+h>H*.97){shift=y+h-H*.97;y-=shift}y=Math.max(H*.02,Math.min(y,H*.98-h));
  const X=Math.max(tw/2+W*.01,Math.min(W-tw/2-W*.01,sub&&o.cx!=null?o.cx:W/2));return {fs,ls,lh,X,y,shift,ol:g.eol!=null?g.eol:S.ol,col:S.col}}
function enPaint(x,L){if(L.plans){L.plans.forEach(p=>enPaint(x,p));return}x.save();x.font=window.enFont(L.fs);x.textAlign='center';x.textBaseline='top';x.lineJoin='round';x.lineWidth=L.fs*L.ol;x.strokeStyle='rgba(0,0,0,.9)';x.fillStyle=L.col;
  if(L.vertical){x.translate(L.X,L.y);x.rotate(Math.PI/2);x.translate(0,-L.h/2)}
  L.ls.forEach((s,i)=>{const X=L.vertical?0:L.X,Y=(L.vertical?0:L.y)+i*L.lh;if(L.ol>0)x.strokeText(s,X,Y);x.fillText(s,X,Y)});x.restore()}
/* v493: 太字グループはDOMの各行の実寸から対応する英語を配置。将来の行は表示しない */
function enGroupPlans(x,W,H,o,list,t,hr){const head=o._g;if(!head||!head.grp||!o.classList.contains('big'))return null;const members=grpOf(list,head),end=members[members.length-1];if(!end||t<members[0].a||t>=end.b)return null;
  const tf=o.style.transform;o.style.transform=tf.replace(/rotate\([^)]*\)/,'');let boxes=[];
  try{const walker=document.createTreeWalker(o,NodeFilter.SHOW_TEXT),nodes=[];let node,n=0;while(node=walker.nextNode()){nodes.push({node,a:n,b:n+node.length});n+=node.length}const text=o.textContent;let from=0;
    members.forEach(g=>{const start=text.indexOf(g.t,from);if(start<0){boxes.push(null);return}const end=start+g.t.length,A=nodes.find(v=>v.b>start),B=nodes.find(v=>v.b>=end&&v.a<end);from=end;if(!A||!B){boxes.push(null);return}const r=document.createRange();r.setStart(A.node,start-A.a);r.setEnd(B.node,end-B.a);const b=r.getBoundingClientRect();boxes.push({x:b.left-hr.left,y:b.top-hr.top,w:b.width,h:b.height});r.detach()})
  }finally{o.style.transform=tf}
  const rows=members.map(g=>({...g}));assignEnglish(rows,members.map(g=>g.en||''));const vertical=o.classList.contains('v'),plans=[];
  rows.forEach((g,i)=>{const b=boxes[i];if(!b||!g.en||g.a>t)return;/* v494: 行間が狭くても英語のサイズは変えない */
    const O={g,cx:b.x+b.w/2,yb:b.y+b.h,xb:b.x+b.w,cy:b.y+b.h/2,vertical,line:true};plans.push(enLay(x,W,H,g.en,O))});
  if(!plans.length)return null;const shift=Math.max(0,...plans.map(p=>p.shift||0)),shiftX=Math.max(0,...plans.map(p=>p.shiftX||0));plans.forEach(p=>{if(p.vertical)p.X-=shiftX-(p.shiftX||0);else p.y-=shift-(p.shift||0)});return {plans,shift,shiftX}}
function enDraw(x,W,H,txt,o){const L=enLay(x,W,H,txt,o);enPaint(x,L);return L}
/* キャンバスの中身を上へずらす(英語が下に入らない時に日本語を上げる)。sh はキャンバスの画素 */
function cvUp(cv,sh,sx=0){if(!(sh>0.5||sx>0.5))return;let t=cvUp._c;if(!t)t=cvUp._c=document.createElement('canvas');t.width=cv.width;t.height=cv.height;t.getContext('2d').drawImage(cv,0,0);const x=cv.getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.filter='none';x.clearRect(0,0,cv.width,cv.height);x.drawImage(t,-sx,-sh);x.restore()}
/* 日本語字幕の箱(キャンバスに描いた所)から、英語を置く位置と文字の大きさを決める */
/* v492: 保存済みの向き・短い字幕の自動縦書き・空白縦にも追従。文字データは変更しない */
function enVertical(g,list){const k=SPK(g),T=window.PT_get&&(window.PT_get('sub'+(g.bl||k))||window.PT_get('sub'));if(g.bl)return T?T.vert==='1':g.bl==='s';if(k==='b')return !!(BIG[stBs(g)]||BIG.setsumei_yoko).v;return !!(T&&T.vert==='1')||!g.grp&&!!subFit(g,k,null,list).vt}
function enFromBB(b,g,list){if(!b)return {g};return {cx:b.x+b.w/2,yb:b.y+b.h,xb:b.x+b.w,cy:b.y+b.h/2,vertical:enVertical(g,list),g}}
window.enDraw=enDraw;window.enRedraw=()=>{try{window.ptDrawEn&&ptDrawEn()}catch(e){}try{TL.cache.clear()}catch(e){}try{window._tlRedraw&&window._tlRedraw()}catch(e){}try{if(!document.getElementById('s4').hidden)showOv(playing()?pos:null)}catch(e){}};
/* 1つの状態を W×H のキャンバスに描く */
function tlRender(W,H,t,pk){const h=tlHost(W,H),o=h.firstChild;o.removeAttribute('style');o.className='';o.textContent='';o._g=null;o._cpFr=null;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const cvB=document.createElement('canvas');cvB.width=W;cvB.height=H;const XX={o,sc:cv,W,H,list:TL.list,sb:cvB,row1:!!TL.row1,pk:pk||null};/* v1009: どの字幕を描くかは tlPick の答え(showOv0 が別の字幕を選んで、前の字幕が出っぱなしに見えていた) */
  showOv0(t,XX);
  const e={cv,rot:0,cx:0,cy:0,op:1,inv:false,bx:XX.bxOn?cvB:null,bm:XX.bxm,fg:XX.fg||null};/* v563: 枠・テキストボックス */e.fl=stFl(o._g);/* v565: フィルター */
  /* v568: 自分で作ったパネルのすりガラス */if(o._cpFr&&o._cpFr.el.isConnected){const el=o._cpFr.el,hr=h.getBoundingClientRect(),r=el.getBoundingClientRect(),cs=getComputedStyle(el);(e.fg=e.fg||[]).push({x:r.left-hr.left,y:r.top-hr.top,w:r.width,h:r.height,r:tpx(cs.borderTopLeftRadius)||0,b:o._cpFr.b*(parseFloat(cs.fontSize)||20)})}
  if(o._g&&o.classList.contains('big')&&o.textContent){
    const tf=o.style.transform||'',rm=/rotate\(([-\d.]+)deg\)/.exec(tf);if(rm){e.rot=+rm[1];o.style.transform=tf.replace(/rotate\([^)]*\)/,'')}
    tlPseudo(o);const hr=h.getBoundingClientRect(),r=o.getBoundingClientRect();e.cx=r.left-hr.left+r.width/2;e.cy=r.top-hr.top+r.height/2;
    e.op=+getComputedStyle(o).opacity;e.inv=!!o._g.inv;
    const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);tlPaint(x,o,hr)}
  /* v920: 回転の中心(太=箱の真ん中、き・奥=描いた字幕の真ん中) */e.oc=e.cx||e.cy?{x:e.cx,y:e.cy}:o._sb&&o._sb.cx!=null&&!(o.classList.contains('big')&&o.textContent)?{x:o._sb.cx,y:o._sb.cy}:null;
  /* v485: 英語字幕は日本語と同じキャンバスに描く(移動・回転・反転・動きが一緒になる) */
  {const ge=TL.list.find(x=>x.en&&t>=x.a&&t<x.b)||(o._g&&o._g.grp&&grpOf(TL.list,o._g).find(x=>x.en&&x.a<=t));if(ge){const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);let O;/* v486 */
    const bg=o._g&&o.classList.contains('big')&&o.textContent;if(bg){const hr=h.getBoundingClientRect(),r=o.getBoundingClientRect();O={cx:r.left-hr.left+r.width/2,yb:r.bottom-hr.top,xb:r.right-hr.left,cy:r.top-hr.top+r.height/2,vertical:o.classList.contains('v'),g:ge}}else O=enFromBB(tlBB(cv),ge,TL.list);
    const L=(bg&&enGroupPlans(x,W,H,o,TL.list,t,h.getBoundingClientRect()))||enLay(x,W,H,ge.en,O);if(L.shift||L.shiftX){cvUp(cv,L.shift||0,L.shiftX||0);if(bg){e.cy-=L.shift||0;e.cx-=L.shiftX||0}}if(!bg&&(o._g||ge).inv)x.filter=INVF;enPaint(x,L);x.filter='none'}}
  if(!window._tlKeep)o.textContent='';return e}
window.__tlDrawE=(g,e,cl,t)=>{TL.curT=t;tlDrawE(g,e,cl)};/* v908: テスト用 */
function tlDrawE(g,e,cl){/* v908: 動きのあるエフェクト */const MF=e.fl&&e.fl.m,M=MF?efMo(MF.k,TL.curT,MF.ga,MF.op):null,mB=M&&MF.r!=='t',mT=M&&MF.r!=='v';
  /* v921: 背景(動画)にかける物。字幕2がある時は、先に2つの字幕の背景の分をかけてから文字を描く(字幕2の背景のエフェクトが字幕1の文字にかからない) */if(!TL.noBg){
  if(mB&&g.canvas&&(M.dx||M.dy||M.sc!==1)){const C=g.canvas;let t2=tlDrawE._m;if(!t2)t2=tlDrawE._m=document.createElement('canvas');if(t2.width!==C.width||t2.height!==C.height){t2.width=C.width;t2.height=C.height}const tx=t2.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,t2.width,t2.height);tx.drawImage(C,0,0);
    const sc=M.sc*(MF.k==='shake'?1.05:1);g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,C.width,C.height);g.translate(C.width/2+M.dx*C.width,C.height/2+M.dy*C.height);g.scale(sc,sc);g.translate(-C.width/2,-C.height/2);g.drawImage(t2,0,0);g.restore()}
  if(mB&&M.off&&g.canvas){const C=g.canvas;let t2=tlDrawE._m;if(!t2)t2=tlDrawE._m=document.createElement('canvas');if(t2.width!==C.width||t2.height!==C.height){t2.width=C.width;t2.height=C.height}const tx=t2.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,t2.width,t2.height);tx.drawImage(C,0,0);g.save();g.setTransform(1,0,0,1,0,0);g.filter='brightness(1.8)';g.drawImage(t2,0,0);g.restore()}
  if(M&&M.ln>0&&g.canvas){g.save();g.setTransform(1,0,0,1,0,0);efLines(g,g.canvas.width,g.canvas.height,M.ln,TL.curT);g.restore()}/* v913 */
  /* v907: シネマの黒帯(動画の上・字幕の下) */if(e.fl&&e.fl.cb&&g.canvas){const C=g.canvas,hb=Math.round(C.height*0.12*e.fl.cb);if(hb>0){g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,C.width,hb);g.fillRect(0,C.height-hb,C.width,hb);g.restore()}}
/* v565: フィルターの範囲が全体・動画のみ=後ろの動画(今のフレーム)にかける */if(e.fl&&e.fl.v&&g.canvas){const C=g.canvas;let t2=tlDrawE._f;if(!t2)t2=tlDrawE._f=document.createElement('canvas');if(t2.width!==C.width||t2.height!==C.height){t2.width=C.width;t2.height=C.height}const tx=t2.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,t2.width,t2.height);tx.drawImage(C,0,0);g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,C.width,C.height);g.filter=e.fl.v;g.drawImage(t2,0,0);g.restore()}}
  if(TL.bgOnly)return;if(mT&&M.off)return;
  const FT=e.fl?e.fl.t:'',FB=e.fl?e.fl.b:'';g.save();if(e.rot){g.translate(e.cx,e.cy);g.rotate(e.rot*Math.PI/180);g.translate(-e.cx,-e.cy)}
  /* v908: 文字を動かす(揺れ・ズーム。ズームは字幕の真ん中を中心に) */if(mT&&(M.dx||M.dy||M.sc!==1)){if(!e._bb)e._bb=(e.cx||e.cy)?{x:e.cx,y:e.cy,w:0,h:0}:(tlBB(e.cv)||{x:e.cv.width/2,y:e.cv.height/2,w:0,h:0});const b=e._bb,cx=b.x+b.w/2,cy=b.y+b.h/2,W=e.cv.width,H=e.cv.height;g.translate(cx+M.dx*W,cy+M.dy*H);g.scale(M.sc,M.sc);g.translate(-cx,-cy)}
  if(cl){g.beginPath();g.rect(cl[0],cl[1],cl[2],cl[3]);g.clip()}
  if(e.op<1)g.globalAlpha*=e.op;
  /* v563: すりガラス(後ろの動画をぼかす)→枠(合成モード)→文字 */if(e.fg&&g.canvas){const C=g.canvas;let t2=tlDrawE._t;if(!t2)t2=tlDrawE._t=document.createElement('canvas');if(t2.width!==C.width||t2.height!==C.height){t2.width=C.width;t2.height=C.height}const tx=t2.getContext('2d');tx.setTransform(1,0,0,1,0,0);tx.clearRect(0,0,t2.width,t2.height);tx.drawImage(C,0,0);
    for(const f of e.fg){g.save();g.beginPath();if(g.roundRect)g.roundRect(f.x,f.y,f.w,f.h,f.r);else g.rect(f.x,f.y,f.w,f.h);g.clip();g.setTransform(1,0,0,1,0,0);g.filter='blur('+f.b.toFixed(1)+'px)';g.drawImage(t2,0,0);g.restore()}}
  if(e.bx){g.save();g.globalCompositeOperation=e.bm||'source-over';if(FB)g.filter=FB;g.drawImage(e.bx,0,0);g.restore()}
  {const f=(e.inv?INVF:'')+(FT?(e.inv?' ':'')+FT:'');if(f)g.filter=f}g.drawImage(e.cv,0,0);g.restore()}
/* v262: 字幕ページの字幕の3割に、ランダム(行ごとに決まる)で出る動きを付ける。7割は普通に出す */
const TLAN=['type','pop','slide'],TLAD={type:0,don:.7,zoom:.5,spin:.6,pop:.4,slide:.4};
/* v266: 自動の動きは「き・奥」の字幕だけ(太・空白には付けない)。回転・ズーム・ドンはやめた */
/* v268: 動きは全部やめた(仕組みは残す。ANON=trueで元に戻る) */
const ANON=false;
function tlAnimOf(g){return g&&!g.fr&&!g.grp&&!g.bl&&SPK(g)!=='b'&&(g.anU?['type','pop','slide','zoom','spin'].includes(g.an):ANON&&TLAN.includes(g.an))?g.an:null}
/* 動きの長さと、p(0〜1)の時の大きさ・濃さ・ずれ・角度・見える割合 */
function anDur(g,an){const n=Math.max(1,[...String(g.t||'')].filter(c=>c.trim()).length);return {n,D:Math.max(.15,Math.min(an==='type'?Math.min(1.5,n*.08):TLAD[an],(g.b-g.a)*.6))}}
function anPar(an,p,n){const ease=v=>1-Math.pow(1-v,3),back=v=>{const c=1.70158;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
  const o={sc:1,a:1,dy:0,rot:0,q:1};
  if(an==='type')o.q=Math.ceil(p*n)/n;
  else if(an==='pop'){o.sc=Math.max(.01,back(p));o.a=Math.min(1,p*3)}
  else if(an==='slide'){o.dy=1-ease(p);o.a=p}
  else if(an==='zoom'){o.sc=.05+.95*ease(p);o.a=p}
  else if(an==='spin'){const q=ease(p);o.rot=-540*(1-q);o.sc=.1+.9*q;o.a=Math.min(1,p*2)}
  else if(an==='don'){const K=[[0,2.6],[.35,.85],[.55,1.12],[.75,.96],[1,1]];let i=0;while(i<K.length-2&&p>K[i+1][0])i++;const f=(p-K[i][0])/(K[i+1][0]-K[i][0]);o.sc=K[i][1]+(K[i+1][1]-K[i][1])*f;o.a=Math.min(1,p/.35)}
  return o}
function tlBB(cv){const W=cv.width,H=cv.height,d=cv.getContext('2d').getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(d[(y*W+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return x1<0?null:{x:x0-2,y:y0-2,w:x1-x0+5,h:y1-y0+5}}
function tlDrawA(g,e,row,t,H){const an=tlAnimOf(row);if(!an)return false;const {n,D}=anDur(row,an),p=(t-row.a)/D;if(p>=1||p<0)return false;
  const bb=e.bb!==undefined?e.bb:(e.bb=tlBB(e.cv));if(!bb)return false;
  const P=anPar(an,p,n);
  if(an==='type'){if(P.q<=0)return true;tlDrawE(g,e,bb.h>bb.w*1.3?[bb.x,bb.y,bb.w,bb.h*P.q]:[bb.x,bb.y,bb.w*P.q,bb.h]);return true}
  const sc=P.sc,a=P.a,dy=P.dy*60*H/1080,rot=P.rot;
  let cx=bb.x+bb.w/2,cy=bb.y+bb.h/2;if(e.rot){const r=e.rot*Math.PI/180,dx=cx-e.cx,dy2=cy-e.cy;cx=e.cx+dx*Math.cos(r)-dy2*Math.sin(r);cy=e.cy+dx*Math.sin(r)+dy2*Math.cos(r)}
  g.save();g.globalAlpha*=Math.max(0,Math.min(1,a));g.translate(cx,cy+dy);if(rot)g.rotate(rot*Math.PI/180);g.scale(sc,sc);g.translate(-cx,-cy);tlDrawE(g,e);g.restore();return true}
/* ::before/::after は本物の要素に置き換えてから描く(位置を測れるように) */
function tlPseudo(root){[root,...root.querySelectorAll('*')].forEach(el=>{const add=[];
  for(const ps of ['::before','::after']){const cs=getComputedStyle(el,ps),c=cs.content;if(!c||c==='none'||c==='normal')continue;
    const sp=document.createElement('span');for(let i=0;i<cs.length;i++){const n=cs[i];if(n==='content'||/^(animation|transition)/.test(n))continue;sp.style.setProperty(n,cs.getPropertyValue(n))}
    const q=/^"([\s\S]*)"$/.exec(c);sp.textContent=q?q[1].replace(/\\(.)/g,'$1'):'';add.push([ps,sp])}
  el.classList.add('nps');add.forEach(([ps,sp])=>ps==='::before'?el.insertBefore(sp,el.firstChild):el.appendChild(sp))})}
const tpx=v=>parseFloat(v)||0;
function tlSplit(s){const out=[];let d=0,c='';for(const ch of s){if(ch==='(')d++;else if(ch===')')d--;if(ch===','&&!d){out.push(c.trim());c=''}else c+=ch}if(c.trim())out.push(c.trim());return out}
const COLRE=/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}\b|\b(?:transparent|black|white|currentcolor)\b/i;
function tlShadows(v){if(!v||v==='none')return[];return tlSplit(v).map(s=>{const inset=/\binset\b/.test(s);s=s.replace(/\binset\b/,'');const cm=COLRE.exec(s),col=cm?cm[0]:'#000';
  const n=(cm?s.replace(cm[0],''):s).trim().split(/\s+/).filter(Boolean).map(tpx);return {col,inset,x:n[0]||0,y:n[1]||0,b:n[2]||0,s:n[3]||0}})}
const alphaOf=c=>{const m=/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(c||'');return c==='transparent'?0:m?+m[1]:1};
function rpath(x,X,Y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()}
const OFF=20000;
function tlStops(args,len){const S=[];args.forEach(a=>{const cm=COLRE.exec(a);if(!cm)return;const rest=a.replace(cm[0],'').trim(),ps=rest?rest.split(/\s+/):[];
    const cv=p=>p.endsWith('%')?parseFloat(p)/100:parseFloat(p)/Math.max(1,len);if(!ps.length)S.push({c:cm[0],p:null});else ps.forEach(p=>S.push({c:cm[0],p:cv(p)}))});
  if(!S.length)return S;if(S[0].p==null)S[0].p=0;if(S[S.length-1].p==null)S[S.length-1].p=1;
  for(let i=1;i<S.length;i++)if(S[i].p==null){let j=i;while(S[j].p==null)j++;const a=S[i-1].p,b=S[j].p;for(let k=i;k<j;k++)S[k].p=a+(b-a)*(k-i+1)/(j-i+1);i=j}
  let mx=0;S.forEach(s=>{s.p=Math.max(mx,s.p);mx=s.p});return S}
function tlGrad(x,gr,S){S.forEach(s=>{try{gr.addColorStop(Math.max(0,Math.min(1,s.p)),s.c)}catch(e){}});return gr}
function tlLayer(x,L,bx,by,bw,bh,cs,li){const lay=v=>{const a=tlSplit(v||'');return a[Math.min(li|0,a.length-1)]||''};
  let m=/^linear-gradient\((.*)\)$/s.exec(L);
  if(m){const A=tlSplit(m[1]);let ang=180;const f=A[0];
    if(/^-?[\d.]+(deg|turn|rad)$/.test(f)){ang=f.endsWith('turn')?parseFloat(f)*360:f.endsWith('rad')?parseFloat(f)*180/Math.PI:parseFloat(f);A.shift()}
    else if(/^to /.test(f)){const d=f.slice(3);ang={top:0,right:90,bottom:180,left:270,'right top':45,'top right':45,'right bottom':135,'bottom right':135,'left bottom':225,'bottom left':225,'left top':315,'top left':315}[d]??180;A.shift()}
    const th=ang*Math.PI/180,dx=Math.sin(th),dy=-Math.cos(th),Ln=Math.abs(bw*dx)+Math.abs(bh*dy),cx=bx+bw/2,cy=by+bh/2;
    x.fillStyle=tlGrad(x,x.createLinearGradient(cx-dx*Ln/2,cy-dy*Ln/2,cx+dx*Ln/2,cy+dy*Ln/2),tlStops(A,Ln));x.fillRect(bx-bw,by-bh,bw*3,bh*3);return}
  m=/^radial-gradient\((.*)\)$/s.exec(L);
  if(m){const A=tlSplit(m[1]);let px=.5,py=.5,circ=false;
    if(!COLRE.test(A[0].split(/\s+/)[0])||/\bat\b|circle|ellipse/.test(A[0])){const f=A.shift();circ=/circle/.test(f);const p=/at\s+(\S+)(?:\s+(\S+))?/.exec(f);
      if(p){const cv=(v,sz)=>v==='center'?.5:v==='left'||v==='top'?0:v==='right'||v==='bottom'?1:v.endsWith('%')?parseFloat(v)/100:parseFloat(v)/sz;px=cv(p[1],bw);py=cv(p[2]||'center',bh)}}
    const cx=bx+px*bw,cy=by+py*bh,ddx=Math.max(cx-bx,bx+bw-cx),ddy=Math.max(cy-by,by+bh-cy);
    let rx=ddx*Math.SQRT2,ry=ddy*Math.SQRT2;if(circ){rx=ry=Math.hypot(ddx,ddy)}
    x.save();x.translate(cx,cy);x.scale(1,ry/Math.max(1e-3,rx));x.fillStyle=tlGrad(x,x.createRadialGradient(0,0,0,0,0,rx),tlStops(A,rx));
    const big=Math.max(bw,bh)*4/Math.min(1,ry/Math.max(1e-3,rx));x.fillRect(-big,-big,big*2,big*2);x.restore();return}
  m=/^url\("?(.*?)"?\)$/s.exec(L);
  if(m){const im=tlImg(m[1]);if(!im)return;const iw=im.naturalWidth,ih=im.naturalHeight,sz=lay(cs.backgroundSize);let w=iw,h=ih;
    if(sz==='cover'||sz==='contain'){const k=(sz==='cover'?Math.max:Math.min)(bw/iw,bh/ih);w=iw*k;h=ih*k}
    else if(sz&&sz!=='auto'){const p=sz.split(/\s+/);w=p[0].endsWith('%')?bw*parseFloat(p[0])/100:tpx(p[0])||w;h=p[1]&&p[1]!=='auto'?(p[1].endsWith('%')?bh*parseFloat(p[1])/100:tpx(p[1])):ih*w/iw}
    const pp=(lay(cs.backgroundPosition)||'50% 50%').split(/\s+/),pv=(v,f)=>v==null?.5*f:v.endsWith('%')?parseFloat(v)/100*f:tpx(v);
    x.drawImage(im,bx+pv(pp[0],bw-w),by+pv(pp[1],bh-h),w,h)}}
function tlBox(x,el,cs,hr){const r=el.getBoundingClientRect(),X=r.left-hr.left,Y=r.top-hr.top,w=r.width,h=r.height;if(w<=0||h<=0)return;
  /* v567: 箇条書きパネルの画像の枠(9分割) */if(el._nine){const m=tlImg(el._nine.u);if(m){const iw=m.naturalWidth,ih=m.naturalHeight,sx=iw*el._nine.sl,sy=ih*el._nine.sl,b=tpx(cs.borderTopWidth)||0,mw=iw-2*sx,mh=ih-2*sy,cw=w-2*b,ch=h-2*b,P=[[0,sx,0,b],[sx,mw,b,cw],[iw-sx,sx,w-b,b]],Q=[[0,sy,0,b],[sy,mh,b,ch],[ih-sy,sy,h-b,b]];
    for(const [ax,aw,dx,dw] of P)for(const [ay,ah,dy,dh] of Q)if(aw>0&&ah>0&&dw>0&&dh>0)x.drawImage(m,ax,ay,aw,ah,X+dx,Y+dy,dw,dh)}return}
  const rad=tpx(cs.borderTopLeftRadius),B=['Top','Right','Bottom','Left'].map(sd=>({w:tpx(cs['border'+sd+'Width']),s:cs['border'+sd+'Style'],c:cs['border'+sd+'Color']}));
  const sh=tlShadows(cs.boxShadow);
  sh.filter(s=>!s.inset).reverse().forEach(s=>{x.save();x.beginPath();x.rect(-OFF,-OFF,OFF*3,OFF*3);rpath(x,X,Y,w,h,rad);x.clip('evenodd');
    x.shadowColor=s.col;x.shadowBlur=s.b;x.shadowOffsetX=s.x+OFF;x.shadowOffsetY=s.y;x.fillStyle='#000';x.beginPath();rpath(x,X-s.s-OFF,Y-s.s,w+2*s.s,h+2*s.s,rad+s.s);x.fill();x.restore()});
  const bgs=cs.backgroundImage&&cs.backgroundImage!=='none'?tlSplit(cs.backgroundImage):[];
  if(alphaOf(cs.backgroundColor)>0||bgs.length){x.save();x.beginPath();rpath(x,X,Y,w,h,rad);x.clip();
    if(alphaOf(cs.backgroundColor)>0){x.fillStyle=cs.backgroundColor;x.fillRect(X,Y,w,h)}
    const bx=X+B[3].w,by=Y+B[0].w,bw=w-B[1].w-B[3].w,bh=h-B[0].w-B[2].w;
    for(let i=bgs.length-1;i>=0;i--)try{tlLayer(x,bgs[i],bx,by,bw,bh,cs,i)}catch(e){}
    x.restore()}
  sh.filter(s=>s.inset).reverse().forEach(s=>{const px0=X+B[3].w,py0=Y+B[0].w,pw=w-B[1].w-B[3].w,ph=h-B[0].w-B[2].w,ir=Math.max(0,rad-Math.max(B[0].w,B[3].w));
    x.save();x.beginPath();rpath(x,px0,py0,pw,ph,ir);x.clip();x.beginPath();x.rect(px0-OFF,py0-OFF,pw+OFF*2,ph+OFF*2);rpath(x,px0+s.x+s.s,py0+s.y+s.s,Math.max(0,pw-2*s.s),Math.max(0,ph-2*s.s),Math.max(0,ir-s.s));
    x.fillStyle=s.col;x.shadowColor=s.col;x.shadowBlur=s.b;x.fill('evenodd');x.restore()});
  const vis=b=>b.w>0&&b.s!=='none'&&b.s!=='hidden';
  if(B.every(b=>vis(b)&&b.s==='solid'&&b.w===B[0].w&&b.c===B[0].c)){const bw=B[0].w;x.save();x.lineWidth=bw;x.strokeStyle=B[0].c;x.beginPath();rpath(x,X+bw/2,Y+bw/2,w-bw,h-bw,Math.max(0,rad-bw/2));x.stroke();x.restore()}
  else B.forEach((b,i)=>{if(!vis(b))return;x.fillStyle=b.c;const strip=(o,t)=>{if(i===0)x.fillRect(X,Y+o,w,t);else if(i===2)x.fillRect(X,Y+h-o-t,w,t);else if(i===3)x.fillRect(X+o,Y,t,h);else x.fillRect(X+w-o-t,Y,t,h)};
    if(b.s==='double'){const t=b.w/3;strip(0,t);strip(b.w-t,t)}else strip(0,b.w)});
  if(cs.outlineStyle&&cs.outlineStyle!=='none'){const ow=tpx(cs.outlineWidth),of=tpx(cs.outlineOffset);if(ow>0){x.save();x.lineWidth=ow;x.strokeStyle=cs.outlineColor;x.beginPath();
    rpath(x,X-of-ow/2,Y-of-ow/2,w+2*of+ow,h+2*of+ow,Math.max(0,rad+of+ow/2));x.stroke();x.restore()}}}
/* 縦書きで横に寝かせる文字・右上に寄せる文字 */
const VROT=/[ー－〜～…‥\-—―_()（）「」『』【】［］\[\]｛｝{}〈〉《》<>＜＞=＝~:：;；|｜→←]|[A-Za-z0-9!?#$%&*+,.\/@^'"`]/,VPUN=/[。、，．]/,VSML=/[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]/;
function tlText(x,n,cs,hr){const s=n.data;if(!s||!s.trim())return;
  x.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;x.textAlign='left';x.textBaseline='alphabetic';
  const fs=tpx(cs.fontSize),vert=/^vertical/.test(cs.writingMode),mm=x.measureText('あ'),asc=mm.fontBoundingBoxAscent||fs*.88,desc=mm.fontBoundingBoxDescent||fs*.12;
  const rg=document.createRange(),G=[];let i=0;
  for(const ch of s){const l=ch.length;rg.setStart(n,i);rg.setEnd(n,i+l);i+=l;if(!ch.trim())continue;const r=[...rg.getClientRects()].find(q=>q.width||q.height);if(!r)continue;G.push({ch,X:r.left-hr.left,Y:r.top-hr.top,w:r.width,h:r.height})}
  if(!G.length)return;
  const rot=+(n.parentElement&&n.parentElement.dataset.r||0);
  const one=(q,f)=>{if(rot){x.save();x.textAlign='center';x.translate(q.X+q.w/2,q.Y+q.h/2);x.rotate(rot*Math.PI/180);f(q.ch,0,(asc-desc)/2);x.restore();return}
    if(!vert){f(q.ch,q.X,q.Y+(q.h-(asc+desc))/2+asc);return}
    const cx=q.X+q.w/2,cy=q.Y+fs/2;x.save();x.textAlign='center';x.textBaseline='middle';
    if(VROT.test(q.ch)){x.translate(cx,cy);x.rotate(Math.PI/2);f(q.ch,0,0)}
    else{let dx=0,dy=0;if(VPUN.test(q.ch)){dx=fs*.55;dy=-fs*.6}else if(VSML.test(q.ch)){dx=fs*.1;dy=-fs*.1}f(q.ch,cx+dx,cy+dy)}x.restore()};
  const sw=tpx(cs.webkitTextStrokeWidth),sc=cs.webkitTextStrokeColor,fc=cs.webkitTextFillColor||cs.color,stFirst=/^stroke/.test(cs.paintOrder||'');
  x.lineJoin='round';x.miterLimit=2;
  tlShadows(cs.textShadow).reverse().forEach(s=>{x.save();x.shadowColor=s.col;x.shadowBlur=s.b;x.shadowOffsetX=s.x+OFF;x.shadowOffsetY=s.y;x.fillStyle='#000';x.strokeStyle='#000';x.lineWidth=sw;
    x.translate(-OFF,0);G.forEach(q=>one(q,(c,a,b)=>{if(sw>0)x.strokeText(c,a,b);x.fillText(c,a,b)}));x.restore()});
  const stroke=()=>{if(sw>0&&alphaOf(sc)>0){x.save();x.lineWidth=sw;x.strokeStyle=sc;G.forEach(q=>one(q,(c,a,b)=>x.strokeText(c,a,b)));x.restore()}};
  const fill=()=>{x.save();x.fillStyle=fc;G.forEach(q=>one(q,(c,a,b)=>x.fillText(c,a,b)));x.restore()};
  if(stFirst){stroke();fill()}else{fill();stroke()}}
function tlPaint(x,root,hr){const walk=(el,top)=>{const cs=getComputedStyle(el);if(cs.display==='none')return;x.save();if(el.dataset&&el.dataset.v)x.filter=x.filter&&x.filter!=='none'?'none':INVF;
    if(!top){const op=+cs.opacity;if(op<1)x.globalAlpha*=op}
    const vis=cs.visibility!=='hidden';if(vis)tlBox(x,el,cs,hr);
    const later=[];for(const n of el.childNodes){if(n.nodeType===3){if(vis)tlText(x,n,cs,hr)}else if(n.nodeType===1){const c=getComputedStyle(n);if(c.position!=='static'&&parseInt(c.zIndex)>0)later.push(n);else walk(n,false)}}
    later.forEach(n=>walk(n,false));x.restore()};walk(root,true)}
/* タイムライン側から呼ぶ */
window.subTLDirty=()=>{TL.dirty=true};
window.subFxAt=t=>(TL.list||[]).filter(x=>x.fx&&t>=x.a&&t<x.b);/* v745 */
/* v745: ショートカット(localStorage 'scut'=[{id,n,k:'fx'|'se',L:[FXテンプレート名 or SEのid]}])。押す度に L を順に回す(最後の次=なし)。対象=再生ヘッドの字幕(無ければ選んでいる字幕) */
const scAll=()=>{try{const a=JSON.parse(localStorage.getItem('scut')||'[]');return Array.isArray(a)?a.filter(x=>x&&x.id):[]}catch(_){return[]}};
const scPut=a=>{try{localStorage.setItem('scut',JSON.stringify(a))}catch(_){}window.subScDraw()};
const scKN={fx:'エフェクト',se:'SE挿入'};
function scTarget(){const L=cur&&cur.list||[];return L.find(x=>pos>=x.a-1e-3&&pos<x.b)||sel||null}
function scApply(c){const g=scTarget();if(!g){showFn('字幕がありません（再生ヘッドを字幕に合わせてください）');return}
  const L=(c.L||[]).filter(v=>c.k==='fx'?!!window.fxTpls()[v]:!!seById(v));if(!L.length){showFn('「'+c.n+'」の中身がありません（長押しで編集）');return}
  const key=c.k==='fx'?'fx':'se',i=L.indexOf(g[key]),n=L[i+1];rowsOf(g).forEach(x=>{if(n)x[key]=n;else delete x[key]});
  save();try{drawResults()}catch(_){}showOv(pos);TL.dirty=true;
  if(c.k==='se'){if(n)sePlay(n);showFn(n?'♪ '+seById(n).n:'SEなし')}else showFn(n?'✨ '+n:'エフェクトなし')}
function scEdit(c0){const isNew=!c0,c=c0?JSON.parse(JSON.stringify(c0)):{id:'c'+Date.now().toString(36),n:'',k:'fx',L:[]};
  sheet((b,close)=>{const h=document.createElement('h2');h.textContent=isNew?'ショートカットを登録':'ショートカットを編集';
    const i=document.createElement('input');i.type='text';i.id='t_scNm';i.placeholder='ボタンの名前（例：ズーム）';i.value=c.n;i.style.cssText='width:100%;font-size:16px;padding:10px;box-sizing:border-box';
    const tb=document.createElement('div');tb.className='tabs';tb.style.cssText='display:flex;gap:6px;margin:10px 0 4px';const box=document.createElement('div');box.id='t_scL';box.style.cssText='max-height:40vh;overflow:auto';
    const draw=()=>{tb.innerHTML='';[['fx','エフェクト'],['se','SE挿入'],['img','画像挿入（準備中）']].forEach(([k,t])=>{const x=stBtn(t,()=>{if(k==='img'){showFn('画像挿入は次の版で入れます');return}if(c.k!==k){c.k=k;c.L=[]}draw()},'flex:1;font-size:13px;padding:0 4px'+(c.k===k?';background:var(--accent);color:var(--accent-fg,#fff);border-color:var(--accent)':''));x.dataset.k=k;x.setAttribute('aria-pressed',String(c.k===k));tb.appendChild(x)});
      box.innerHTML='';const O=c.k==='fx'?Object.keys(window.fxTpls()).map(v=>[v,v]):SE.map(z=>[z.id,z.n]);
      const p=document.createElement('p');p.style.cssText='font-size:12px;opacity:.75;margin:4px 0';p.textContent=c.k==='fx'?'タイムラインのFXで登録したテンプレートから選びます（複数選ぶと押す度に順に切り替わります）':'登録済みのSEから選びます（複数選ぶと押す度に順に切り替わります）';box.appendChild(p);
      if(!O.length){const e=document.createElement('p');e.style.cssText='font-size:13px';e.textContent=c.k==='fx'?'FXのテンプレートがまだありません。タイムラインのFXで「テンプレート登録」すると選べます':'SEがまだありません（⚙設定のSE）';box.appendChild(e)}
      O.forEach(([v,t])=>{const r=document.createElement('label');r.style.cssText='display:flex;align-items:center;gap:8px;padding:8px 4px;font-size:15px';const cb=document.createElement('input');cb.type='checkbox';cb.style.cssText='width:22px;height:22px';cb.checked=c.L.includes(v);
        cb.onchange=()=>{c.L=c.L.filter(z=>z!==v);if(cb.checked)c.L.push(v);if(!i.value.trim()&&cb.checked)i.value=t};r.append(cb,t);box.appendChild(r)})};draw();
    const w=document.createElement('div');w.className='two';const n=document.createElement('button');n.className='no';n.textContent='やめる';n.onclick=close;
    const y=document.createElement('button');y.id='t_scOk';y.textContent=isNew?'登録':'保存';y.onclick=()=>{c.n=i.value.trim().slice(0,12)||(scKN[c.k]);const a=scAll(),j=a.findIndex(z=>z.id===c.id);if(j>=0)a[j]=c;else a.push(c);close();scPut(a);showFn('「'+c.n+'」を'+(isNew?'登録':'変更')+'しました')};
    w.append(n,y);b.append(h,i,tb,box,w)})}
/* ＋登録のタップ=一覧(名前の変更・編集・削除・新しく作る) */
function scMenu(){sheet((b,close)=>{const h=document.createElement('h2');h.textContent='ショートカット';b.appendChild(h);const a=scAll();
  if(!a.length){const p=document.createElement('p');p.textContent='まだありません。「＋ 新しく作る」か、＋登録の長押しで作れます';p.style.cssText='font-size:13px;opacity:.8';b.appendChild(p)}
  a.forEach(c=>{const r=document.createElement('div');r.className='scRow';r.style.cssText='display:flex;align-items:center;gap:6px;margin:6px 0';
    const nm=stName(c.n,v=>{const q=scAll(),z=q.find(o=>o.id===c.id);if(z){z.n=v.slice(0,12);scPut(q)}});nm.style.flex='1';
    const k=document.createElement('span');k.textContent=scKN[c.k]||'';k.style.cssText='font-size:11px;opacity:.7;flex:none';
    const e=stBtn('編集',()=>{close();setTimeout(()=>scEdit(c),60)},'font-size:13px;min-width:52px');
    const x=stBtn('削除',()=>{close();setTimeout(()=>ask('「'+c.n+'」を削除しますか？（付けたエフェクト・SEは字幕に残ります）','削除する',()=>scPut(scAll().filter(z=>z.id!==c.id))),60)},'font-size:13px;min-width:52px');
    r.append(nm,k,e,x);b.appendChild(r)});
  const nw=stBtn('＋ 新しく作る',()=>{close();setTimeout(()=>scEdit(null),60)},'width:100%;margin-top:8px');nw.id='t_scNew';b.appendChild(nw);
  const cl=stBtn('閉じる',close,'width:100%;margin-top:6px');cl.className='no';b.appendChild(cl)})}
const scHold=(el,tap,hold)=>{let tm=0,held=false;el.addEventListener('pointerdown',()=>{held=false;clearTimeout(tm);tm=setTimeout(()=>{held=true;hold()},550)});['pointerup','pointercancel','pointerleave'].forEach(t=>el.addEventListener(t,()=>clearTimeout(tm)));el.addEventListener('contextmenu',e=>e.preventDefault());el.onclick=()=>{if(held){held=false;return}tap()}};
window.subScDraw=()=>{setTimeout(()=>{try{mvMark(pos)}catch(_){}},0);const sr=document.getElementById('t_scR');if(!sr)return;[...sr.querySelectorAll('.scB,#t_scAdd')].forEach(e=>e.remove());/* v824: ＋登録は無くなった(ショートカットは👁の窓・並びの窓から) */
  /* v1067: 🗑=今アクティブな字幕クリップを削除(再生画面の真ん中に「元に戻す」を3秒) */{const x=document.createElement('button');x.type='button';x.className='scB';x.dataset.id='del';x.textContent='🗑';x.setAttribute('aria-label','アクティブな字幕クリップを削除');x.onclick=()=>{const g=scTarget();const L=cur&&cur.list||[];const i=g?L.indexOf(g):-1;if(i<0){showFn('削除する字幕がありません（字幕クリップを選んでください）');return}const S=uhSnap();txHi=null;try{grpPass(L,g)}catch(_){}L.splice(i,1);sel=null;save();rKeep=true;drawResults();drawWf();cutToast(S,false,{msg:'クリップを削除しました',btn:'元に戻す',mid:true})};sr.appendChild(x)}
  scAll().forEach(c=>{const x=document.createElement('button');x.type='button';x.className='scB';x.dataset.id=c.id;x.textContent=c.n;x.setAttribute('aria-label',c.n+'（長押しで編集）');scHold(x,()=>scApply(c),()=>scEdit(c));sr.appendChild(x)});
  /* v824: 画面から下の段へ入れたボタン=アイコン。タップ=今の字幕に効く・長押し=画面へ戻す */
  tzBotGet().forEach(k=>{const x=document.createElement('button');x.type='button';x.className='scB tzI';x.dataset.id='tz:'+k;x.textContent=TZI[k]||'●';x.setAttribute('aria-label',TZK[k]+'（長押しで戻す・外す）');
    scHold(x,()=>{const g=scTarget();if(!g&&tzSn(k)){tapSe(null,tzSn(k));return}/* v1066: SEは字幕が無くても入れる */if(!g){showFn('字幕がありません（再生ヘッドを字幕に合わせてください）');return}tzAct(k,g)},()=>window.tzBotMenu(k));sr.appendChild(x)});
  /* v826: ⬅️➡️=字幕タイムラインの前・次のクリップへ再生ヘッドを移す(↺↻の下) */
  /* v927: 設定保存(位置・大きさを変えると光る) */if(!document.getElementById('t_posSv')){const x=document.createElement('button');x.type='button';x.id='t_posSv';x.textContent='設定保存';x.setAttribute('aria-label','位置・大きさを字幕テンプレートに保存');x.onclick=()=>{if(!x.classList.contains('lit')){showFn('字幕の位置や大きさを変えると押せます');return}posSave()};sr.appendChild(x)}
  if(!document.getElementById('t_bPv')){[['t_bPv','⬅️','前のクリップへ',-1],['t_bNx','➡️','次のクリップへ',1]].forEach(([id,tx,al,d])=>{const x=document.createElement('button');x.type='button';x.id=id;x.textContent=tx;x.setAttribute('aria-label',al);x.onclick=()=>window.subNavClip(d);sr.appendChild(x)})}
  if(window.btnLayApply)window.btnLayApply();else if(window.scFade)window.scFade()};
window.subNavClip=dir=>{/* v835: まずタイムラインの前・次のクリップへ(字幕ページで開き直す) */try{let g=null;try{const f=fromV(pos),SR=window.subRange;if(f&&f.r&&!f.r.blank&&window.tlSrcG)g=window.tlSrcG(f.r.key,f.t,SR?SR.a+pos:pos)}catch(_){}const r=window.tlNavSub&&window.tlNavSub(dir,g);if(typeof r==='string'){st(r);return}if(r)return}catch(e){}/* v834: タイムラインの「クリップ」(1つに見えるまとまり)の頭へ。切れ目=動画が変わる・分割(sp)・空白 */const B=[];JOB.forEach((r,i)=>{if(r.blank)return;const p=JOB[i-1];if(!p||p.blank||p.key!==r.key||r.sp)B.push(r.v0)});
  if(!B.length){st('移動するクリップがありません');return}const p=pos;let t=null;
  if(dir>0){t=B.find(v=>v>p+0.02);if(t==null){st('これが最後のクリップです');return}}
  else{t=[...B].reverse().find(v=>v<p-0.02);if(t==null){st('これが最初のクリップです');return}}
  stopPlay();showAt(t+0.001);selAtPos(t+0.001);showOv(t+0.001);posSet=true;paT=null;drawWf()};
window.scMenu=scMenu;window.subScDraw();
window.subTLNar=()=>TL.list.filter(g=>g.akey&&g.adur>0).map(g=>({a:g.va!=null?g.va:g.a,akey:g.akey,dur:g.adur,off:g.aoff||0}));
window.subMode=()=>MODE;
/* v475: タイムラインの字幕レーン(3)の箱用 */window.subTLSubTx=()=>TL.list.filter(g=>!g.nar&&!g.gap&&typeof g.t==='string').map(g=>({a:g.a,b:g.b}));
/* v437: タイムラインのナレーション文字レーン(9)用 */window.subTLNarTx=()=>TL.list.filter(g=>g.nar).map(g=>({a:g.a,b:g.b,t:g.t}));
/* v253: 投稿準備ページ用(全体の時間の字幕) */window.subTLText=async segs=>{await tlLoad(segs);return TL.list.map(g=>({a:g.a,b:g.b,t:g.t}))};
window.subTLDraw=(g,W,H,t,segs)=>{
  if(!TL.busy&&(TL.dirty||tlSig(segs)!==TL.sig||[...new Set(segs.filter(s=>s.clip).map(s=>String(s.clip.key).replace(/#\d+$/,'')))].join('|')!==TL.keys/* v477 */))
    TL.busy=tlLoad(segs).catch(()=>{}).then(()=>{TL.busy=null;window._tlRedraw&&window._tlRedraw()});
  /* v880: 下の列(自分で追加)の字幕は、上の列の字幕に重ねて2つ目として描く */
  const A=TL.list,Gs=TL.grps;if(!A.some(x=>x.ln===1)){tlDraw1(g,W,H,t,'');return}
  const L0=A.filter(x=>x.ln!==1),G0=Gs.filter(G=>G.m[0].ln!==1),L1=A.filter(x=>x.ln===1),G1=Gs.filter(G=>G.m[0].ln===1),run=()=>{TL.list=L0;TL.grps=G0;TL.row1=false;tlDraw1(g,W,H,t,'');TL.list=L1;TL.grps=G1;TL.row1=true;tlDraw1(g,W,H,t,'b|')};
  /* v921: 先に2つの字幕の背景(動画)の分、次に文字 */try{TL.bgOnly=true;run();TL.bgOnly=false;TL.noBg=true;run()}finally{TL.list=A;TL.grps=Gs;TL.row1=false;TL.bgOnly=false;TL.noBg=false}};
function tlDraw1(g,W,H,t,pre){
  if(!TL.list.length)return;const k=tlPick(t);if(!k)return;const ck=pre+k+'|'+W+'x'+H;
  let e=TL.cache.get(ck);if(e&&e.exp&&performance.now()>e.exp){TL.cache.delete(ck);e=null}
  if(!e){e=tlRender(W,H,t,k);/* v232: 背景の画像やフォントがまだ読み込み中の時は0.5秒後に描き直す */if(!Object.values(TL.imgs).every(m=>m.complete)||(document.fonts&&document.fonts.status!=='loaded')){e.exp=performance.now()+500;clearTimeout(TL.rt);TL.rt=setTimeout(()=>{window._tlRedraw&&window._tlRedraw()},600)}
    TL.cache.set(ck,e);if(TL.cache.size>(W*H>1e6?3:6))TL.cache.delete(TL.cache.keys().next().value)}
  /* v540: タイムラインの再生画面で動かした字幕の位置と大きさ */const X=window.subXfAt(t),xf=X&&(X.zm||X.px||X.py);if(xf){g.save();g.translate(W/2+(X.px||0)*W,H/2+(X.py||0)*H);g.scale(X.zm||1,X.zm||1);g.translate(-W/2,-H/2)}
  /* v920: 字幕の回転(X.ort 度) */const RO=X&&+X.ort||0,oc=RO&&e.oc;if(oc){g.save();g.translate(oc.x,oc.y);g.rotate(RO*Math.PI/180);g.translate(-oc.x,-oc.y)}
  /* v804: 字幕クリップのフェードイン・アウト */const FR=TL.list.find(x=>!x.se&&t>=x.a&&t<x.b&&(x.fi||x.fo)),ga=g.globalAlpha;if(FR)g.globalAlpha=ga*subFk(FR,t);
  TL.curT=t;/* v908: 動くエフェクト用 */try{if(k[0]==='r'&&tlDrawA(g,e,TL.list[+k.slice(1)],t,H))return;tlDrawE(g,e)}finally{g.globalAlpha=ga;if(oc)g.restore();if(xf)g.restore()}};
/* v540: 今映っている字幕(位置・大きさを動かす相手)と、その保存 */window.subXfAt=t=>TL.list.find(x=>!x.nar&&t>=x.a&&t<x.b&&!x.se)||TL.list.find(x=>t>=x.a&&t<x.b&&!x.se)||null;
let xfSv=0;window.subXfSet=(X,v)=>{/* v648 */try{window.xbgBump&&window.xbgBump()}catch(e){}const put=o=>{['px','py','zm','ort'].forEach(k=>{if(k==='ort'&&!('ort' in v))return;if(v[k]==null||(k==='zm'?v[k]===1:!v[k]))delete o[k];else o[k]=v[k]})};put(X);if(X._src)put(X._src);/* v920: 回転はグループの行ぜんぶ */if('ort' in v&&X.grp)TL.list.forEach(q=>{if(q!==X&&q.grp===X.grp){put(q);if(q._src)put(q._src)}});
  const R=TL.res&&TL.res[X._K];if(R){clearTimeout(xfSv);xfSv=setTimeout(()=>{kv(R.key,R.r).catch(()=>{})},600)}};
/* 書き出しの前に: 字幕・フォント・SEの準備 */
const tlFonts=async()=>{const fams=new Set(['"Shippori Mincho"','"Yusei Magic"','"Noto Sans JP"']);TL.list.forEach(g=>{const f=fk(g);if(f&&window.PFAM&&window.PFAM[f])fams.add(window.PFAM[f].split(',')[0])});
  const txt=[...new Set(TL.list.map(g=>g.t+(g.ttl||'')).join('')+'❖･・●❧☙✦')].join('');
  try{await Promise.all([...fams].flatMap(f=>['400','600','700','900'].map(w=>document.fonts.load(w+' 40px '+f,txt).catch(()=>{}))))}catch(e){}};
window.subTLPrep=async(segs,t0)=>{await (TL.busy||Promise.resolve());TL.dirty=true;await tlLoad(segs);TL.cache.clear();tlHost(16,16);
  await tlFonts();
  await Promise.all(Object.keys(TL.imgs).map(u=>{const m=TL.imgs[u];return m.complete?0:new Promise(r=>{m.onload=m.onerror=r})}));
  await Promise.all([...new Set(seL().map(g=>g.se))].map(id=>seLoad(id).catch(()=>null)));
  TL.seT=t0-0.05;return TL.list.length};
/* v648: 裏の準備用。読み直しを強いない(変わった時だけ読む)・SE や再生の状態には触らない。フォントと画像を待つだけ(画像は3秒まで) */
window.subTLFonts=async segs=>{await (TL.busy||Promise.resolve());
  if(TL.dirty||tlSig(segs)!==TL.sig||[...new Set(segs.filter(s=>s.clip).map(s=>String(s.clip.key).replace(/#\d+$/,'')))].join('|')!==TL.keys){TL.busy=tlLoad(segs).catch(()=>{}).then(()=>{TL.busy=null;window._tlRedraw&&window._tlRedraw()});await TL.busy}
  await tlFonts();
  await Promise.race([Promise.all(Object.keys(TL.imgs).map(u=>{const m=TL.imgs[u];return m.complete?0:new Promise(r=>{m.addEventListener('load',r,{once:true});m.addEventListener('error',r,{once:true})})})),new Promise(r=>setTimeout(r,3000))]);
  return TL.list.length};
/* 頭(a)が前回〜今の間に来た行のSEを鳴らす(飛んだ時は鳴らさない) */
/* v1003: 再生を始める時に、まだ読んでいないSEを先に読む(字幕ページで足したばかりのSEが最初の再生で鳴らなかった) */
window.subTLSeReset=t=>{TL.seT=t-0.05;try{[...new Set(seL().map(g=>g.se))].forEach(id=>{if(!seBuf[id])seLoad(id).catch(()=>{})})}catch(e){}};
/* v1003: 動画の切り替わりなどで1回の間が0.6秒より空いた時も鳴らす(前は丸ごと飛ばしていたので、クリップの頭のSEが鳴ったり鳴らなかったりした)。遅れた分はSEの途中から */
window.subTLSe=(ac,dest,t)=>{if(TL.seT==null||t<TL.seT||t-TL.seT>5){TL.seT=t;return}
  for(const g of seL()){const P=seP(g),at=g.a+P.o;if(at>TL.seT&&at<=t){const buf=seBuf[g.se];if(!buf){seLoad(g.se);continue}
    const off=Math.max(0,t-at);if(off<0.05||off<seLen(P,buf)-0.02)tlSeGo(ac,dest,g,buf,off<0.05?0:off)}}
  TL.seT=t};
/* v233: 鳴っているSEを覚えておき、範囲のつなぎ目(頭出しで止まる所)では止めて、続きの位置から鳴らし直す(音が飛ばないように)
   v234: 止める音と鳴らし直す音を0.015秒かけて入れ替える(いきなり切り替えるとプツッと鳴るため) */
TL.seAct=[];
function tlSeGo(ac,dest,g,buf,off,xf){try{const s=seNode(ac,dest,buf,seP(g),ac.currentTime,off,xf);
  TL.seAct.push(s);s.onended=()=>{const i=TL.seAct.indexOf(s);if(i>=0)TL.seAct.splice(i,1)}}catch(e){}}
window.subTLSeStop=f=>{TL.seAct.forEach(s=>{try{s.onended=null;if(f){const t=s.context.currentTime,p=s._g.gain;p.cancelScheduledValues(0);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(0,t+0.015);s.stop(t+0.02)}else s.stop()}catch(e){}});TL.seAct=[]};
/* v289: 1コマずつ書き出す時は、A〜Bの間に鳴るSEをまとめて予約する */
window.subTLSeAll=(ac,dest,A,B)=>{for(const g of seL()){const buf=seBuf[g.se];if(!buf)continue;const P=seP(g),a=g.a+P.o,L=seLen(P,buf);if(a>=B||a+L+(P.e>0?1.5:0)<=A)continue;const st=a-A;if(st>=0)seNode(ac,dest,buf,P,st,0);else seNode(ac,dest,buf,P,0,-st)}};
window.subTLSeAt=(ac,dest,t)=>{window.subTLSeStop(1);for(const g of seL()){const buf=seBuf[g.se];if(!buf)continue;const P=seP(g),a=g.a+P.o,L=seLen(P,buf);if(a<=t-0.02&&t<a+L-0.02)tlSeGo(ac,dest,g,buf,t-a,1)}TL.seT=t-0.02};
/* ===== v308: ナレーションモード =====
   字幕ページと同じ画面・同じ操作で、行(R.nar.raw)に文章を入れ、行ごとに録音する。保存は res_nar|動画key。
   タイムラインでは字幕(見た目つき)と声が一緒に出る(tlLoad が res_nar も読む。声は subTLNar → scheduleNarr) */
const NA=()=>window.narApi;
const nlen=x=>[...x].length;
const nclean=x=>x.replace(/[、，,]/g,' ').replace(/[。．]/g,'').replace(/\s+/g,' ').trim();
/* v330: 18文字以下に「読みやすく」分ける。言葉の切れ目(Intl.Segmenter)の中から、読点・助詞の後ろを優先し、行の長さがそろうように選ぶ */
const NSEG=(()=>{try{return new Intl.Segmenter('ja',{granularity:'word'})}catch(e){return null}})();
const NPART=new Set(['は','が','を','に','で','と','も','へ','や','から','まで','より','けど','けれど','ので','のに','ても','でも','て','し','ば','たら','なら','ね','よ','な','って','には','では','とは','へは','にも','でも','とも','ながら','つつ','だけ','ほど','など','くらい','ぐらい']);
const NHIRA=/^[ぁ-ゟ]+$/;
function nSmart(sen){const ch=[...sen],L=ch.length;if(L<=18)return[sen];
  const W=[];if(NSEG){let p=0;for(const s of NSEG.segment(sen)){const n=[...s.segment].length;W.push({a:p,b:p+n,t:s.segment});p+=n}}else ch.forEach((c,i)=>W.push({a:i,b:i+1,t:c}));
  const cost=new Array(L+1).fill(null);
  W.forEach((w,i)=>{if(w.b>=L)return;const nx=W[i+1],t=w.t;let c;
    if(/[、，,]$/.test(t)||/^[、，,]$/.test(t))c=0;
    else if(nx&&/^[、，,。]/.test(nx.t))c=99;
    else if(NPART.has(t))c=(nx&&NHIRA.test(nx.t)&&NPART.has(nx.t))?20:(t==='の'?6:1);
    else if(nx&&NPART.has(nx.t))c=45;
    else if(NHIRA.test(t)&&nx&&!NHIRA.test(nx.t))c=5;
    else c=14;
    cost[w.b]=c});
  for(let i=1;i<L;i++)if(cost[i]==null)cost[i]=80;/* 言葉の途中(長すぎる言葉の時だけ使う) */
  const k=Math.ceil(L/18),tg=L/k,dp=new Array(L+1).fill(Infinity),bk=new Array(L+1).fill(-1);dp[0]=0;
  for(let j=1;j<=L;j++)for(let i=Math.max(0,j-18);i<j;i++){if(dp[i]===Infinity)continue;const len=j-i;
    const c=dp[i]+(j<L?cost[j]:0)+0.35*(len-tg)*(len-tg)+(len<5?25:0)+3;if(c<dp[j]){dp[j]=c;bk[j]=i}}
  const out=[];for(let j=L;j>0;j=bk[j])out.unshift(ch.slice(bk[j],j).join(''));return out}
function nsplit(txt){const out=[];
  txt.replace(/\r/g,'').split(/\n+/).forEach(par=>{
    par.split(/(?<=[。！？!?])/).forEach(sen=>{sen=sen.trim();if(sen)out.push(...nSmart(sen))})});
  return out.map(nclean).filter(Boolean)}
const nst=x=>{$('nSt').textContent=x||''};
/* v310: ナレーションは何か所でも置ける。波形の再生ヘッド(赤い線)を合わせて長押し=位置を置く(1回目=開始、2回目=終了、3回目=次のナレーションの開始…)。置いたまま左右になぞると調整 */
/* v386: 「ふつう」= ずんだもん(VOICEVOX)の話す速さ。合成するたびに測って覚える(localStorage vvRate、最初は0.15秒/字) */
const NSN=()=>{let v=0.15;try{v=+localStorage.getItem('vvRate')||0.15}catch(e){}return Math.round(Math.max(0.1,Math.min(0.3,v))*100)/100};
let SEC=[],nSel=-1,nSpc=NSN();try{if(localStorage.getItem('narSpcV')!=='386'){localStorage.setItem('narSpcV','386');localStorage.setItem('narSpc',String(nSpc))}nSpc=+localStorage.getItem('narSpc')||NSN()}catch(e){}
const nct=x=>nlen(String(x).replace(/\s/g,''));
const secOf=()=>SEC[nSel]||null;
const secEnd=c=>{if(!c)return VD;if(c.e!=null)return Math.min(c.e,VD);const nx=SEC.filter(x=>x!==c&&x.s>c.s).sort((p,q)=>p.s-q.s)[0];return nx?nx.s:VD};
let nBusy=false;
const nBnd=c=>!!c&&(c.e!=null||secEnd(c)<VD);
const nAvail=()=>{const c=secOf();return c?Math.max(0,secEnd(c)-c.s):VD};
const nId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const nSave=()=>kv('narrng|ALL',{secs:SEC,spc:nSpc});
function nEnsure(){if(!secOf()){SEC.push({id:nId(),s:0,e:null,tx:'',dflt:true});SEC.sort((p,q)=>p.s-q.s);nSel=SEC.findIndex(x=>x.dflt)}return secOf()}
function nSecDraw(){const w=$('nSecs');w.innerHTML='';
  SEC.forEach((c,i)=>{const b=document.createElement('button');b.textContent='ナレーション'+(i+1)+'　'+fmtT(c.s)+'〜'+(c.e==null?(secEnd(c)<VD?fmtT(secEnd(c)):'最後'):fmtT(c.e));b.setAttribute('aria-pressed',String(i===nSel));b.style.cssText='min-height:44px;text-align:left;padding:0 10px';
    b.onclick=()=>nSelect(i);w.appendChild(b)});
  $('nDel').disabled=!secOf()}
function nSelect(i){const c=SEC[i];if(!c)return;nSel=i;$('nTx').value=c.tx||'';nPrev=null;$('nUndo').disabled=true;nInfo();if(NSEEK){showAt(c.s);drawWf(c.s)}}
const NSEEK=true;
function nInfo(){const c=secOf();nSecDraw();$('nSp').value=Math.max(0.1,Math.min(0.3,nSpc));
  $('nSpT').textContent='1文字 '+nSpc.toFixed(2)+'秒（約'+Math.round(60/nSpc)+'字/分）'+(Math.abs(nSpc-NSN())<0.005?'　★ふつう':'');
  if(!c){$('nInfo').textContent='波形の赤い線を始めたい位置に合わせて、線の上を長押しすると、ナレーションの開始位置が決まります。';try{drawWf()}catch(e){}return}
  const n=nct($('nTx').value),sec=n*nSpc,av=nAvail();
  $('nInfo').textContent='ナレーション'+(nSel+1)+'：文字数 '+n+' ＝ 約'+sec.toFixed(1)+'秒（1文字'+nSpc+'秒）\n枠 '+av.toFixed(1)+'秒（'+fmtT(c.s)+'〜'+fmtT(secEnd(c))+'）→ 目安 約'+Math.round(av/nSpc)+'文字'+(!nBnd(c)?(n?'\n終わりが未設定なので、文章の長さに合わせて後ろに伸ばします':''):n&&av>0?(sec>av*1.05?'\n⚠ 枠より約'+(sec-av).toFixed(1)+'秒長いです。「決定」を押すと直し方を選べます':sec<av*0.9?'\n余り 約'+(av-sec).toFixed(1)+'秒':'\n✓ 枠にちょうど収まります'):'');
  {const ov=nBnd(c)&&n&&sec>av*1.05;$("nOk").disabled=false;$("nOk").textContent=ov?'決定（約'+(sec-av).toFixed(1)+'秒 長い）':'決定（'+MAXL()+'文字以下に分ける）';$("nOk").style.background=ov?'var(--warn)':'';$("nOk").style.color=ov?'#fff':''}
  try{drawWf()}catch(e){}}
$('nDel').onclick=()=>{const c=secOf();if(!c)return;ask('ナレーション'+(nSel+1)+'（'+fmtT(c.s)+'〜）を消しますか?\n行と録音もこの画面から消えます','削除',async()=>{
  const id=c.id;SEC.splice(nSel,1);nSel=Math.min(nSel,SEC.length-1);if(R.nar){R.nar.raw=R.nar.raw.filter(g=>g.sec!==id);saveR('nar',R.nar)}
  $('nTx').value=(secOf()&&secOf().tx)||'';nSave();sel=null;drawResults();nInfo()})};
const nSetSpc=v=>{v=Math.max(0.1,Math.min(0.6,+v||NSN()));nSpc=Math.round(v*100)/100;try{localStorage.setItem('narSpc',String(nSpc))}catch(e){}nSave();nInfo()};
/* 波形の位置(マーカー)。k='s'(開始)か'e'(終了) */
function mkNear(lx,w){const m=wfMap;if(!m)return null;let best=null,bd=20;SEC.forEach(c=>[['s',c.s],['e',c.e]].forEach(([k,t])=>{if(t==null)return;const d=Math.abs((t-m.A)/(m.B-m.A)*w-lx);if(d<bd){bd=d;best={sec:c,k}}}));return best}
function mkAdd(t){t=Math.max(0,Math.min(VD,t));const last=SEC[SEC.length-1];
  if(SEC.some(c=>t>c.s+0.05&&t<secEnd(c)-0.05&&c.e!=null)){nst('その位置は、ほかのナレーションの中です');return null}
  if(last&&last.dflt&&!last.rows){last.s=t;delete last.dflt;nSel=SEC.length-1;return{sec:last,k:'s'}}
  if(last&&last.e==null&&t>last.s+0.3&&SEC.every(c=>c===last||c.s<last.s)){last.e=t;nSel=SEC.length-1;return{sec:last,k:'e'}}
  const c={id:nId(),s:t,e:null,tx:''};SEC.push(c);SEC.sort((p,q)=>p.s-q.s);nSel=SEC.indexOf(c);$('nTx').value='';return{sec:c,k:'s'}}
function mkMove(mk,t){const c=mk.sec,idx=SEC.indexOf(c),pv=SEC[idx-1],nx=SEC[idx+1];
  if(mk.k==='s'){const lo=pv?secEnd(pv):0,hi=(c.e!=null?c.e:secEnd(c))-0.3;t=Math.max(lo,Math.min(hi,t));c.s=t}
  else{const lo=c.s+0.3,hi=nx?nx.s:VD;t=Math.max(lo,Math.min(hi,t));c.e=t}
  return t}
$('nSp').oninput=()=>{const v=Math.round(+$('nSp').value*100)/100;nSpc=v;$('nSpT').textContent='1文字 '+v.toFixed(2)+'秒（約'+Math.round(60/v)+'字/分）'+(Math.abs(v-NSN())<0.005?'　★ふつう':'');nInfo()};$('nSp').onchange=()=>nSetSpc($('nSp').value);
let nAct=[],nPrev=null,nRec=null,nTm=null,nCompress=0;
const nKey=()=>'nartx|ALL';
async function nLoadTx(){SEC=[];nSel=-1;const g=await kv('narrng|ALL');if(g&&Array.isArray(g.secs))SEC=g.secs.filter(c=>c&&c.s!=null&&c.s<VD);{const T=window.tltNowG&&window.tltNowG();if(T&&T.nar.sp)nSpc=T.nar.sp}if(g&&g.spc)nSpc=g.spc;
  else if(g&&(g.s||g.e!=null)){SEC=[{id:nId(),s:g.s||0,e:g.e!=null&&g.e<=VD?g.e:null,tx:''}]}
  if(!SEC.length){const v=await kv('nartx|ALL');if(v&&v.t&&v.t.trim())SEC=[{id:nId(),s:0,e:null,tx:v.t,dflt:true}]}
  SEC.sort((p,q)=>p.s-q.s);nSel=SEC.length?0:-1;$('nTx').value=(secOf()&&secOf().tx)||'';nPrev=null;$('nUndo').disabled=true;nst('');nInfo()}
$('nTx').addEventListener('input',()=>{const c=nEnsure();c.tx=$('nTx').value;nInfo();clearTimeout(nTm);nTm=setTimeout(nSave,400)});
let narGen=0;function narStop(){narGen++;nAct.forEach(x=>{try{x.onended=null;x.stop()}catch(e){}});nAct=[]}
/* v385: 声がまだ読み込まれていない時(再生の始めなど)は、読み込めたらズレた分を足して鳴らす */
function narGo(g,off){const A=NA(),buf=A&&A.buf(g.akey);if(!buf){if(A){const gn=narGen,t0=performance.now();A.ensure(g.akey).then(b=>{const o=(+off||0)+(performance.now()-t0)/1000;if(b&&gn===narGen&&o<(g.adur||b.duration))narGo(g,o)})}return}
  const c=seCtx(),s=c.createBufferSource();s.buffer=buf;s.connect(c.destination);{const o=Math.max(0,+off||0),ao=Math.max(0,+(g.aoff||0)+o)||0,du=Math.max(0.01,+(g.adur||0)-o)||0.01;try{if(g.va!=null)s.start(0,Math.min(ao,buf.duration),du);else s.start(0,Math.min(o,buf.duration))}catch(e){console.warn('narGo',e);return}}nAct.push(s);s.onended=()=>{nAct=nAct.filter(y=>y!==s)}}
/* v329: 枠より長い時の選択(Claudeで短くする / 速く読んで収める / キャンセル) */
function nDlg(msg,btns){const o=document.querySelector('.cdlg');if(o)o.remove();const w=document.createElement('div');w.className='cdlg';const d=document.createElement('div');
  const p=document.createElement('p');p.textContent=msg;d.appendChild(p);const t0=Date.now();
  btns.forEach(([t,fn])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{if(Date.now()-t0<450)return;w.remove();if(fn)fn()};d.appendChild(b)});
  w.appendChild(d);document.body.appendChild(w)}
/* v391: ナレーションの行の全削除・選択削除(行一覧の上) */
let ndOn=false,ndSet=new Set();
const ndRows=()=>(cur&&cur.list||[]).filter(g=>!g.gap&&!g.bl);
function ndDel(del){if(!cur||!del.size)return;const L=cur.list;for(let i=L.length-1;i>=0;i--)if(del.has(L[i])){grpPass(L,L[i]);L.splice(i,1)}sel=null;ndOn=false;ndSet.clear();saveR(view.m,cur.r);drawResults();drawWf()}
function ndUI(){const b=$('ndb');b.classList.toggle('on',ndOn);$('ndN').textContent=ndSet.size+'行を選択中';$('ndGo').disabled=!ndSet.size;
  const box=$('rows');box.classList.toggle('ndm',ndOn&&isN());
  [...box.children].forEach(d=>{let c=d.querySelector(':scope>.ndc');if(!(ndOn&&isN())||!d._g||d._g.gap||d._g.bl){if(c)c.remove();d.classList.remove('ndr');return}
    if(!c){c=document.createElement('input');c.type='checkbox';c.className='ndc';c.tabIndex=-1;d.prepend(c)}d.classList.add('ndr');c.checked=ndSet.has(d._g)})}
{const _dr=drawResults;drawResults=function(){const x=_dr.apply(this,arguments);try{if(ndOn){const ok=new Set(ndRows());[...ndSet].forEach(g=>{if(!ok.has(g))ndSet.delete(g)})}ndUI()}catch(e){}return x}}
$('rows').addEventListener('click',e=>{if(!ndOn||!isN())return;const d=e.target.closest('#t_rows>*');e.stopPropagation();e.preventDefault();if(!d||!d._g||d._g.gap||d._g.bl)return;
  if(ndSet.has(d._g))ndSet.delete(d._g);else ndSet.add(d._g);ndUI()},true);
['pointerdown','pointerup','dblclick','contextmenu'].forEach(ev=>$('rows').addEventListener(ev,e=>{if(ndOn&&isN()&&ev!=='pointerdown')e.stopPropagation();if(ndOn&&isN()&&ev==='pointerdown')e.stopPropagation()},true));
$('ndAll').onclick=()=>{const L=ndRows();if(!L.length){nTo('消すナレーションがありません');return}
  nDlg('ナレーション '+L.length+'行を全部消します。\n(録音・ずんだもんの声も消えます)\n本当にいいですか?',[['全部消す',()=>ndDel(new Set(L))],['やめる']])};
$('ndSel').onclick=()=>{if(!ndRows().length){nTo('消すナレーションがありません');return}ndOn=true;ndSet.clear();ndUI();nTo('消す行をタップして選んでください')};
$('ndX').onclick=()=>{ndOn=false;ndSet.clear();ndUI()};
$('ndGo').onclick=()=>{if(!ndSet.size)return;nDlg('選んだ '+ndSet.size+'行を消します。いいですか?',[['削除',()=>ndDel(new Set(ndSet))],['やめる']])};
function nOver(c,txt){const n=nct(txt),av=nAvail(),need=Math.ceil(av/Math.max(1,n)*100)/100-0.01,sp=Math.floor(av/Math.max(1,n)*100)/100;
  const B=[['Claudeで枠に収まるよう短くする',()=>nAsk('fix')]];
  if(sp>=0.10)B.push(['速く読んで収める（1文字'+sp.toFixed(2)+'秒）',()=>{nSetSpc(sp);$('nOk').click()}]);
  {/* v332: 枠を伸ばす(終わりを後ろへ。次のナレーションの開始/動画の最後まで) */
   const i=SEC.indexOf(c),nx=SEC[i+1],lim=nx?nx.s:VD,want=c.s+n*nSpc+0.1;
   if(want<=lim+1e-6)B.push(['枠を伸ばす（終わりを '+fmtT(want)+' に）',()=>{c.e=Math.min(lim,want);nSave();nInfo();$('nOk').click()}]);
   else if(lim-secEnd(c)>0.05)B.push(['枠を伸ばせる所まで伸ばす（あと約'+(want-lim).toFixed(1)+'秒足りません）',()=>{c.e=lim;nSave();nInfo()}])}
  B.push(['キャンセル']);
  nDlg('文章が枠より約'+(n*nSpc-av).toFixed(1)+'秒長いです（枠 '+av.toFixed(1)+'秒・目安 約'+Math.round(av/nSpc)+'文字、今 '+n+'文字）。\nどうしますか?',B)}
/* 決定: 文章を18文字以下の行に分けて、時間を並べる(録音済みの行は録音の長さ) */
/* v373: 文章の入力を折りたたむ(状態は覚える) */{const h=$('nFH'),b=$('nFB');let o=true;try{o=localStorage.getItem('nFold')!=='0'}catch(e){}const ap=()=>{b.hidden=!o;h.lastChild.textContent=o?'▾':'▸'};ap();h.onclick=()=>{o=!o;try{localStorage.setItem('nFold',o?'1':'0')}catch(e){}ap()}}
$('nOk').onclick=()=>{const txt=$('nTx').value.trim();if(!txt){nst('先に文章を入れてください');return}{const c0=secOf();if(c0&&nBnd(c0)&&nct(txt)*nSpc>nAvail()*1.05){nOver(c0,txt);return}}if(!JOB.length||!R.nar)return;
  const c=nEnsure();c.tx=$('nTx').value;const L=nsplit(txt);if(!L.length){nst('文字が見つかりません');return}
  const mine=R.nar.raw.filter(g=>g.sec===c.id&&!g.bl),others=R.nar.raw.filter(g=>g.sec!==c.id),used=new Set();
  const rows=L.map(t=>{const k=mine.findIndex((o,i)=>!used.has(i)&&o.t===t);if(k>=0){used.add(k);return mine[k]}return{t,sp:'m',spv:3,sec:c.id}});
  const bd=nBnd(c),S0=Math.max(0,Math.min(VD-0.2,c.s)),E0=bd?secEnd(c):1e9,av=Math.max(0.3,(bd?E0:VD)-S0),sl=rows.map(g=>g.akey&&g.va==null?(g.adur||1):Math.max(0.4,nct(g.t)*nSpc)),tot=sl.reduce((p,q)=>p+q,0),k=bd&&tot>av?Math.max(0.1,av/tot):1;let tt=S0;
  rows.forEach((g,i)=>{const d=Math.max(0.2,sl[i]*k);g.a=Math.min(tt,Math.max(0,E0-0.2));g.b=Math.min(E0,g.a+d);tt=g.b});
  nCompress=k<0.999?Math.round(k*100):0;
  rndFont(rows.filter(g=>!g.fk));R.nar.raw=others.concat(rows).sort((x,y)=>x.a-y.a);c.rows=1;nSave();
  nst(L.length+'行に分けました（'+fmtT(S0)+'から）。'+(nCompress?'\n⚠ 枠に収めるため、行の長さを'+nCompress+'%に縮めました。\n':'')+'行を選んで下の「●」で録音できます（録音すると、その行の長さが録音に合います）');
  saveR('nar',R.nar);sel=rows[0]||null;drawResults();if(sel)showAt(sel.a+0.01);document.getElementById('t_rows').scrollIntoView({behavior:'smooth',block:'start'})};
/* Claude */
async function nAsk(mode){
  let sample=null;try{sample=window.claude&&await window.claude.use('sample')}catch(e){}
  if(!sample){nst('この画面ではClaudeを使えません(claude.aiで開いてください)');return}
  const s0=$('nTx').value.trim();if(!s0){nst('先に文章か箇条書きを入れてください');return}
  const cs0=secOf(),av=nAvail(),N=Math.round(av/nSpc),fit=cs0&&(cs0.e!=null||cs0.s>0||secEnd(cs0)<VD)?'文字数: 読む時間の枠は'+av.toFixed(1)+'秒、読む速さは1文字'+nSpc+'秒なので、句読点・記号を除いて全体で約'+N+'文字(±10%以内)に必ず収めてください。長ければ削り、短ければ自然に補って、'+N+'文字に近づけてください。\n':'';
  const ins=$('nIns').value.trim(),common=(ins?'追加の指示: '+ins+'\n':'')+fit;
  const prompt=mode==='fix'?
    'あなたはYouTube動画のナレーション原稿の編集者です。次の原稿を、声に出して読みやすい自然な話し言葉に添削してください。\n'+common+
    '直す所: 誤字脱字、ぎこちない言い回し、読みにくい所。意味や内容は変えず、新しい情報は足さない。1文は短めにして、息継ぎしやすくする。原稿の改行は字幕の区切りなので、改行の位置はできるだけそのまま残す(返事の text でも改行は \\n で入れる)。\n\n原稿:\n'+s0+'\n\n返事はJSONだけ: {"text":"添削した原稿全文","notes":"直した所の短い説明(1〜2行)"}':
    'あなたはYouTube動画のナレーション原稿を書く放送作家です。次の概要・箇条書きから、声に出して読む原稿を作ってください。\n'+common+
    '条件: 話し言葉で、親しみやすく。1文は短め。箇条書きの順番に沿う。書かれていない事実は作り足さない(分からない所は「(ここに説明)」と空けておく)。\n\n概要・箇条書き:\n'+s0+'\n\n返事はJSONだけ: {"text":"原稿全文","notes":"作る時に気づいた事の短い説明(1〜2行)"}';
  ['nFix','nMake','nOk'].forEach(i=>$(i).disabled=true);nst('Claudeが考え中…(30秒〜1分ほど)');
  try{const o=await sample.json(prompt,{modelTier:'default'});
    if(!o||typeof o.text!=='string'||!o.text.trim())throw{code:'invalid_json'};
    nPrev=$('nTx').value;$('nTx').value=o.text.trim();$('nUndo').disabled=false;{const c=nEnsure();c.tx=$('nTx').value;nSave()}
    nInfo();nst((mode==='fix'?'添削しました。':'文章にしました。')+(fit?'（目安 約'+N+'文字／できあがり '+nct(o.text)+'文字）':'')+'「元に戻す」で前の文章に戻せます。'+(o.notes?'\n'+String(o.notes):''))}
  catch(e){nst(errMsg(e))}
  ['nFix','nMake','nOk'].forEach(i=>$(i).disabled=false);nInfo()}
$('nFix').onclick=()=>nAsk('fix');$('nMake').onclick=()=>nAsk('make');
$('nUndo').onclick=()=>{if(nPrev==null)return;const t=$('nTx').value;$('nTx').value=nPrev;nPrev=t;nst('入れ替えました(もう一度押すと戻ります)');{const c=nEnsure();c.tx=$('nTx').value;nSave();nInfo()}};
/* v335: 通し録音。再生ヘッドの位置から 3・2・1 → 動画を(音なしで)流しながら録る。■で止めると、録った声を字幕の行の区切りで切り分けて各行に入れる。
   行の時間は動かさない。声の位置は g.va(元動画では vka/voa)に持つので、後で字幕の端を動かしても声は動かない。g.aoff=録音ファイルの中の位置。
   録り直しは再生ヘッドを戻して●(行の途中ならその行の頭から)。そこから後ろだけ上書き(前の声はそこで切る) */
function nVs(g){return g.va!=null?g.va:g.a}
let nRS=null;
function nTake(t0,t1,sm,akey,dur){const r=R.nar;if(!r)return;
  const off=T=>{let q=null;for(const x of sm)if(x[0]<=T+1e-4)q=x;if(!q)q=sm[0]||[t0,0];return Math.max(0,Math.min(dur,q[1]+(T-q[0])))};
  r.raw.forEach(g=>{if(!g.akey)return;const s=nVs(g);if(s<t0-1e-3&&s+(g.adur||0)>t0)g.adur=t0-s});
  const L=r.raw.filter(g=>!g.bl&&typeof g.t==='string'&&g.t.trim()&&g.b>t0+0.05&&g.a<t1-0.05).sort((x,y)=>x.a-y.a);
  if(!L.length){saveR('nar',r);drawResults();nTo('録音した間に字幕の行がありませんでした');return}
  L.forEach((g,i)=>{const s=Math.max(g.a,t0),e=i+1<L.length?Math.max(L[i+1].a,t0):t1,a0=off(s);
    g.akey=akey;g.aoff=a0;g.adur=Math.max(0.05,off(e)-a0);g.va=s});
  saveR('nar',r);sel=L[L.length-1];drawResults();showAt(t1);showOv();drawWf();
  nTo('録音しました（'+L.length+'行・'+fmtT(t0)+'〜'+fmtT(t1)+'）。間違えた所は、再生ヘッドを戻して🎤で録り直せます')}
/* v336: 録音の知らせは再生画面の上に出す(下の文字欄は見えない事があるため) */
let nToT=null;function nTo(m,keep){st(m);const pl=$('pl');let o=document.getElementById('t_toast');if(!o){o=document.createElement('div');o.id='t_toast';pl.appendChild(o)}o.textContent=m;clearTimeout(nToT);if(!keep)nToT=setTimeout(()=>o.remove(),5000)}
$('bR').onclick=async()=>{
  if(nRS){if(nRS.mr){if(nRS.mr.state!=='inactive')nRS.mr.stop()}else nRS.abort=1;return}
  if(!isN()||!cur){nTo('ナレーションの画面で使います');return}
  const A=NA();if(!A||!A.micOK){nTo('この画面ではマイクが使えません（'+(!navigator.mediaDevices?'mediaDevicesなし':!window.MediaRecorder?'MediaRecorderなし':'マイクの許可がありません')+'）');return}
  /* 行の途中なら、その行の頭から録る */const r0=R.nar.raw.find(g=>!g.bl&&typeof g.t==='string'&&g.t.trim()&&g.a<=pos+1e-3&&pos<g.b-1e-3),t0=Math.max(0,Math.min(r0?r0.a:pos,VD-0.1));
  if(!R.nar.raw.some(g=>!g.bl&&typeof g.t==='string'&&g.t.trim()&&g.b>t0+0.05)){nTo('再生ヘッドより後ろに字幕の行がありません。先に文章を「決定」するか、再生ヘッドを戻してください');return}
  stopPlay();let stream;
  nTo('マイクを準備しています…（許可を聞かれたら「許可」）',1);const wt=setTimeout(()=>nTo('マイクの返事がありません。許可の画面が出ていないか確認してください',1),5000);
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false}})}catch(e){clearTimeout(wt);nTo('マイクが使えません（'+(e&&e.name||e)+'）。Chromeのサイトの設定でマイクを許可してください');return}clearTimeout(wt);
  const S=nRS={};$('bR').classList.add('on');$('bR').textContent='■';
  const ov=document.createElement('div');ov.id='t_cnt';document.body.appendChild(ov);
  const fin=()=>{stream.getTracks().forEach(x=>x.stop());nRS=null;nrMute=false;ov.remove();$('bR').classList.remove('on');$('bR').textContent='🎤'};
  nTo('3秒後に録音が始まります（■でやめる）');
  for(let k=3;k>0&&!S.abort;k--){ov.textContent=k;await new Promise(r=>setTimeout(r,1000))}
  ov.remove();if(S.abort){fin();showAt(t0);nTo('録音をやめました');return}
  const ch=[],mr=new MediaRecorder(stream);S.mr=mr;S.sm=[];S.last=t0;let rS=0;nrMute=true;
  mr.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
  mr.onstop=async()=>{stopPlay();fin();nTo('録音を切り分けています…');
    const o=await A.put(new Blob(ch,{type:mr.mimeType||'audio/webm'}));if(!o){nTo('この音声は読み込めません');drawResults();return}
    nTake(t0,S.last,S.sm,o.akey,o.dur)};
  mr.onstart=()=>{rS=performance.now();
    const ok=vplay(t0,VD,t=>{S.sm.push([t,(performance.now()-rS)/1000]);S.last=t;showOv(t);drawWf(t);
      const g=cur&&cur.list.find(x=>!x.bl&&t>=x.a&&t<x.b);
      if(g&&g!==S.g){S.g=g;let dd=null;[...$('rows').children].forEach(d=>{const on=d._g===g;d.classList.toggle('sel',on);if(on)dd=d});if(dd)toRow(dd)}},
      ()=>{if(mr.state!=='inactive')mr.stop()});
    if(!ok&&mr.state!=='inactive')mr.stop()};
  mr.start();nTo('録音中… ■で止まります（動画は音なしで流れます）')};
/* v381: 合成音声(VOICEVOX。無料の api.tts.quest 経由)。🗣タップ=再生ヘッドの行から後ろの、声の無い行を順に読む。長押し=声を選ぶ。
   1行ずつ作って A.put → g.akey/aoff=0/adur/va=g.a。動画の概要欄に「VOICEVOX:声の名前」の表記が必要 */
const VVS=[[3,'ずんだもん'],[1,'ずんだもん(あまあま)'],[2,'四国めたん'],[0,'四国めたん(あまあま)'],[8,'春日部つむぎ'],[10,'雨晴はう'],[9,'波音リツ'],[14,'冥鳴ひまり'],[16,'九州そら'],[20,'もち子さん'],[11,'玄野武宏'],[12,'白上虎太郎'],[13,'青山龍星'],[21,'剣崎雌雄']];
const vvSpk=()=>{let v=3;try{v=+(localStorage.getItem('vvSpk')||3)}catch(e){}return VVS.some(x=>x[0]===v)?v:3};
const vvName=()=>(VVS.find(x=>x[0]===vvSpk())||VVS[0])[1];
let vvS=null;
/* v386: 声を字幕の長さ(秒)にぴったり合わせる。前後の無音を切り、WSOLAで声の高さはそのまま速さだけ変える。WAVにして返す */
async function vvFit(blob,target,text){let b;try{b=await new OfflineAudioContext(1,1,44100).decodeAudioData(await blob.arrayBuffer())}catch(e){return null}
  const sr=b.sampleRate,c0=b.getChannelData(0);let i0=0,i1=c0.length-1;while(i0<i1&&Math.abs(c0[i0])<0.01)i0++;while(i1>i0&&Math.abs(c0[i1])<0.01)i1--;
  const mg=Math.round(sr*0.03);i0=Math.max(0,i0-mg);i1=Math.min(c0.length,i1+mg);const x=c0.slice(i0,i1),dur=x.length/sr;if(dur<0.05)return null;
  {const n=nct(text);if(n>0){try{const o=+localStorage.getItem('vvRate')||0.15;localStorage.setItem('vvRate',String(o*0.7+(dur/n)*0.3))}catch(e){}}}
  const T=Math.max(0.2,target||dur),r=Math.max(0.4,Math.min(2.5,dur/T)),L=Math.round(T*sr),N=Math.round(sr*0.04)&~1,Hs=N/2,tol=Math.round(sr*0.012),y=new Float32Array(L+N),w=new Float32Array(N);
  for(let j=0;j<N;j++)w[j]=0.5-0.5*Math.cos(2*Math.PI*j/N);
  let prev=0;for(let k=0;k*Hs<L;k++){const op=k*Hs,nom=Math.round(k*Hs*r);let pos=Math.min(nom,Math.max(0,x.length-N));
    if(k>0){const nat=prev+Hs;let bc=-1e9;for(let d=-tol;d<=tol;d+=2){const q=nom+d;if(q<0||q+N>x.length)continue;let c=0;for(let j=0;j<N&&nat+j<x.length;j+=4)c+=x[nat+j]*x[q+j];if(c>bc){bc=c;pos=q}}}
    if(pos<0)pos=0;for(let j=0;j<N;j++){const v=x[pos+j];if(v!==undefined)y[op+j]+=v*w[j]}prev=pos}
  const n=L,ab=new ArrayBuffer(44+n*2),v=new DataView(ab),ws=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  ws(0,'RIFF');v.setUint32(4,36+n*2,true);ws(8,'WAVE');ws(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,y[i]))*32767,true);
  return new Blob([ab],{type:'audio/wav'})}
async function vvOne(text,spk,S){const w=ms=>new Promise(r=>setTimeout(r,ms));
  for(let k=0;k<20&&!S.abort;k++){
    const o=await(await fetch('https://api.tts.quest/v3/voicevox/synthesis?speaker='+spk+'&text='+encodeURIComponent(text))).json();
    if(!o.success){if(o.retryAfter){nTo('混んでいます。'+o.retryAfter+'秒待っています…（🗣でやめる）',1);await w(o.retryAfter*1000+300);continue}throw new Error(o.errorMessage||'作れませんでした')}
    for(let j=0;j<120&&!S.abort;j++){const q=await(await fetch(o.audioStatusUrl)).json();if(q.isAudioError)throw new Error('作れませんでした');if(q.isAudioReady)break;await w(1000)}
    if(S.abort)return null;
    for(const u of [o.wavDownloadUrl,o.mp3DownloadUrl]){try{const b=await fetch(u);if(b.ok)return await b.blob()}catch(e){}}
    throw new Error('音声を受け取れませんでした')}
  return null}
{const bz=$('bZ');
 press(bz,{long:()=>sheet((b,close)=>{const h=document.createElement('p');h.style.cssText='color:var(--fg);margin:0 0 8px';h.textContent='読み上げる声（今: '+vvName()+'）';b.appendChild(h);
   VVS.forEach(([id,n])=>{const c=document.createElement('button');c.textContent=(id===vvSpk()?'✓ ':'')+n;c.style.cssText='display:block;width:100%;margin:4px 0';
     c.onclick=()=>{try{localStorage.setItem('vvSpk',id)}catch(e){}close();nTo('声を「'+n+'」にしました')};b.appendChild(c)});
   const p=document.createElement('p');p.style.cssText='color:var(--fg);font-size:13px;opacity:.8';p.textContent='動画の概要欄に「VOICEVOX:'+vvName()+'」のように書いてください（利用のルール）';b.appendChild(p)})});
 bz.addEventListener('click',async()=>{
  if(vvS){vvS.abort=1;return}
  if(!isN()||!cur){nTo('ナレーションの画面で使います');return}
  const A=NA();if(!A){nTo('この画面では使えません');return}
  const r0=R.nar.raw.find(g=>!g.bl&&g.a<=pos+1e-3&&pos<g.b-1e-3),t0=r0?r0.a:pos;
  const L=R.nar.raw.filter(g=>!g.bl&&typeof g.t==='string'&&g.t.trim()&&g.a>=t0-1e-3&&!g.akey).sort((x,y)=>x.a-y.a);
  if(!L.length){nTo('再生ヘッドから後ろに、声の無い字幕の行がありません');return}
  stopPlay();const S=vvS={},spk=vvSpk();bz.classList.add('on');bz.textContent='■';let n=0,err=null;
  try{for(const g of L){if(S.abort)break;nTo(vvName()+'で作成中… '+(n+1)+'/'+L.length+'（■でやめる）',1);
    const bl=await vvOne(g.t.replace(/\n/g,'、'),spk,S);if(!bl)break;
    const o=await A.put((await vvFit(bl,g.b-g.a,g.t))||bl);if(!o)throw new Error('この音声は読み込めません');
    g.akey=o.akey;g.aoff=0;g.adur=o.dur;g.va=g.a;n++;saveR('nar',R.nar);drawResults()}}
  catch(e){err=e}
  vvS=null;bz.classList.remove('on');bz.textContent='🗣';drawResults();drawWf();
  nTo(err?'止まりました（'+(err.message||err)+'）。'+n+'行できました。ネットにつながっているか確認して、もう一度🗣で続きから作れます':(S.abort?'やめました。':'')+n+'行に「'+vvName()+'」の声を入れました。長押しで声を変えられます')})}
$('bV').onclick=()=>{vMute=!vMute;try{localStorage.setItem('narVM',vMute?'1':'0')}catch(e){}$('bV').textContent=vMute?'🔇':'🔊';
  vids.forEach(v=>{try{if(pl&&!v.paused)v.volume=vMute?0:1}catch(e){}});st(vMute?'動画の音を消しました（ナレーションだけ聞こえます）':'動画の音を出します')};
window.subOpen=async(auto,render,fresh,mode)=>{MODE=mode==='nar'?'nar':'sub';mcSync();const s4=document.getElementById('s4');s4.classList.toggle('nar',isN());$('narD').hidden=!isN();
  document.querySelectorAll('#s4 .pgnav button').forEach(b=>{if(b.dataset.p===(isN()?'ナレーション':'字幕'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  ['s1','s2','s3'].forEach(id=>{const m=document.getElementById(id);if(m)m.hidden=true});
  const ex=document.getElementById('exSec');if(ex)ex.classList.remove('open');
  document.getElementById('s4').hidden=false;scrollTo(0,window.s4PadH?s4PadH():0);
  const prev=JOB[0]&&JOB[0].key;buildJob();await init();
  /* 前に書き出した1本が今のカットと同じなら使う */
  if(JOB.length&&!rendOK()){const sv=await kv('rend|'+JOB[0].key);if(sv&&sv.sig===jobSig&&sv.blob){if(REND&&REND.url)URL.revokeObjectURL(REND.url);REND={sig:sv.sig,blob:sv.blob,url:URL.createObjectURL(sv.blob)};audio=null;wfPk=null}}

  if(fresh&&JOB.length){for(const k of SUBM())await kvDel(rk(k));loadedFor=false}
  if(!loadedFor||prev!==(JOB[0]&&JOB[0].key)||lastMode!==MODE){lastMode=MODE;Object.keys(R).forEach(k=>delete R[k]);for(const k of (isN()?['nar']:SUBM())){const r=await kv(rk(k));if(r&&r.raw)R[k]=r}loadedFor=true;view.m=null}
  Object.values(R).forEach(r=>{remap(r.raw,r,'raw');remap(r.fix,r,'fix')});
  if(isN()){if(!R.nar)R.nar={raw:[],fix:null,info:{at:0}};await nLoadTx();NA().ensure&&R.nar.raw.forEach(g=>{if(g.akey)NA().ensure(g.akey)});$('bV').textContent=vMute?'🔇':'🔊'}
  uhInit();
  if(prev!==(JOB[0]&&JOB[0].key))RG=null;
  /* v793: 開いた時はタイムラインの再生ヘッドの位置から(合わせられない時は今まで通り最初の字幕へ) */const v0=(()=>{try{const q=window.tlSrcAt&&window.tlSrcAt();if(!q)return null;const v=toV(q.key,q.t);return v!=null?v:toV(q.raw,q.t)}catch(e){return null}})();
  sel=null;setPos(v0!=null?v0:0);rJump=v0==null;if(v0!=null)posSet=true;/* v724: 開いた時だけ最初の字幕へ */drawResults();drawGl();const ok=isN()?false:ready();rgDraw();if(v0!=null){try{showAt(v0);drawWf()}catch(e){}}
  /* 自動文字起こしボタンから来た時: まだ結果がなければそのまま開始 */
  if(render&&JOB.length){if(!ok){st('先に⚙設定の「音声認識の準備」でファイルを選んでから、もう一度「書き出して字幕」を押してください');return}
    $('go').disabled=true;$('go').dataset.busy='1';working=true;wakeOn();
    try{const blob=await renderJob();if(REND&&REND.url)URL.revokeObjectURL(REND.url);REND={sig:jobSig,blob,url:URL.createObjectURL(blob)};audio=null;wfPk=null;kv('rend|'+JOB[0].key,{sig:jobSig,blob});
      $('job').textContent+=' ・書き出した1本で再生中('+(blob.size/1048576).toFixed(1)+'MB)'}
    catch(e){delete $('go').dataset.busy;working=false;$('go').disabled=false;st('書き出しに失敗しました: '+(e&&e.message||e));return}
    delete $('go').dataset.busy;working=false;$('go').disabled=false;showAt(0);$('go').click();return}
  if(auto&&ok&&!Object.keys(R).some(k=>R[k].raw.length))$('go').click()};
/* v538: 開いてから字幕の波形・画像ができるまで、再生画面の真ん中に「読み込み中」を出す */
{const o=window.subOpen;window.subOpen=async(...a)=>{const pl=document.getElementById('t_pl');wfOff=false;audStop=false;let cz;const cp=new Promise(z=>{cz=z});const lid=ldO.show('読み込み中…',{stop:()=>{wfStop();cz()}});try{window.s4FoldOpen&&window.s4FoldOpen()}catch(e){}/* v547: ページを開くたびに欄は開いた状態 */
  try{const r=await o(...a);try{vWarm()}catch(e){}/* v980: 字幕が1度できていれば「字幕生成・その他設定」は閉じて開く(押せば開く) */try{if(cur&&cur.list&&cur.list.some(g=>!g.gap&&g.t))window.s4FoldSet&&window.s4FoldSet(false)}catch(e){}/* v613: 波形は待たない(読み込みは裏で。波形の所に表示) */if(JOB.length&&!wfPk&&!wfOff)wfData().then(d=>{if(d)try{drawWf()}catch(e){}});return r}finally{ldO.hide(lid)}}}
/* v793: 字幕ページを離れる時、タイムラインの再生ヘッドを字幕ページの位置へ */
{let was=false;const s4=document.getElementById('s4');if(s4)new MutationObserver(()=>{const vis=!s4.hidden;if(was&&!vis){try{const f=fromV(pos);if(f&&!f.r.blank&&window.tlSetSrc)window.tlSetSrc(f.r.key,f.t)}catch(e){}}was=vis}).observe(s4,{attributes:true,attributeFilter:['hidden']})}
window.subClose=()=>{window.subRange=null;stopPlay();document.getElementById('s4').hidden=true;document.getElementById('s1').hidden=false;scrollTo(0,0)};
