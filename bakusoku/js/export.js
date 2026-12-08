/* v1078: 部品分け 本体から切り出し — 書き出し(tools/extract-part.js で作った)。
   window.BKExport(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKExport=function(_M){
/* 書き出し(テロップ・字幕つき) */


const MIMES=[['video/mp4;codecs=avc1.42E01E,mp4a.40.2','mp4'],['video/mp4','mp4'],['video/webm;codecs=vp9,opus','webm'],['video/webm','webm']];
/* v288: PV={r:{a,b},say,p} を渡すと超低画質の書き出しプレビュー(中身は書き出しと同じ処理。画質と範囲だけ違う) */
const doExport=async PV=>{const sayX=PV?PV.say:_M.say;
  if(!_M.segs.length||_M.busy)return false;
  const pick=MIMES.find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m[0]));
  if(!pick){sayX('書き出しに対応していません','err');return}
  _M.closeEd();_M.pausePreview();
  _M.busy=true;_M.$('export').disabled=true;if(!PV)_M.resetOut();sayX('書き出し中…');_M.ovLive=true;
  let wake=null;try{wake=await navigator.wakeLock.request('screen')}catch(e){}
  const first=_M.segs.find(q=>q.clip)?.clip||{w:1920,h:1080},bw=Math.min(1920,Math.max(first.w||1920,(first.h||1080)*16/9));
  const W=PV?320:Math.max(16,Math.round(bw/16)*16),H=W*9/16;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const ev=document.createElement('video');ev.playsInline=true;ev.preload='auto';
  try{
    await Promise.all([...new Set(_M.items.map(o=>o.text))].map(_M.fontFor));
    const ac=new AudioContext();await ac.resume();
    const dest=ac.createMediaStreamDestination();
    /* v234: 動画の音(eg)とSE・ナレーション(mg)を分けて、つなぎ目で動画の音だけ一瞬絞れるようにする */
    const mg=ac.createGain();mg.connect(dest);const eg=ac.createGain();ac.createMediaElementSource(ev).connect(eg);eg.connect(mg);
    await Promise.all(_M.items.filter(o=>(o.lane===5||o.lane===6)&&o.akey).map(o=>_M.ensureNar(o.akey)));
    let enodes=[];
    /* v227: 字幕ページの字幕とSE */
    const XR0=PV?PV.r:_M.exRange();if(window.subTLPrep){sayX('字幕の準備中…');try{await window.subTLPrep(_M.segs,XR0.a)}catch(e){}sayX('書き出し中…')}
    const seX=gl=>{if(window.subTLSe)try{window.subTLSe(ac,mg,gl)}catch(e){}};
    const stream=cv.captureStream(30);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
    const rec=new MediaRecorder(stream,{mimeType:pick[0],videoBitsPerSecond:PV?4e5:(+_M.$('exq').value||8)*1e6});
    const chunks=[];rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
    const done=new Promise(r=>rec.onstop=r);
    /* v228: 頭出し・再生開始を待つ間は録画を止める(完成動画のつなぎ目で止まらないように)
       v229: 録画は最初の絵を描いてから始める(始めてすぐ止めると映像が入らないことがあった) */
    const rP=()=>{try{if(rec.state==='recording')rec.pause()}catch(e){}},rR=()=>{try{if(rec.state==='inactive')rec.start(1000);else if(rec.state==='paused')rec.resume()}catch(e){}};
    /* v234: 頭出しの間は録画と一緒に音の時計(ac)も止める。止めている間はSE・ナレーションも止まるので、つなぎ目で途切れずに続く。
       動画の音はつなぎ目の直前に少しだけ絞って、次の範囲の頭で戻す(波形がいきなり切り替わるとプツッと鳴るため) */
    const FD=0.012,aS=async()=>{try{if(ac.state==='running')await ac.suspend()}catch(e){}},aG=async()=>{try{if(ac.state!=='running')await ac.resume()}catch(e){}};
    const pauseAll=async()=>{ev.pause();await aS();rP()},resumeAll=async()=>{rR();await aG()};
    const ramp=(p,v0,v1,t0,t1)=>{p.cancelScheduledValues(0);p.setValueAtTime(v0,t0);p.linearRampToValueAtTime(v1,t1)};
    const XR=PV?PV.r:_M.exRange(),all=Math.max(0.01,XR.b-XR.a);let last=null,o=0;
    const prog=gl=>{const v=Math.min(100,Math.max(0,(gl-XR.a)/all*100));if(PV){PV.p(v);return}_M.$('prog').style.width=v+'%'};
    const ex=[];for(const s of _M.segs){const d=_M.segD(s),sa=o,sb=o+d;o+=d;
      if(sb<=XR.a+1e-4||sa>=XR.b-1e-4)continue;ex.push({s,sa,sb,from:Math.max(XR.a,sa),to:Math.min(XR.b,sb)})}
    const ss=_M.segSum(),tail=XR.b>ss+0.01;let run=false;
    for(let k=0;k<ex.length;k++){const {s,sa,sb,from,to}=ex[k],nx=ex[k+1],fin=!nx&&!tail;
      if(!s.clip){const gd=to-from;_M.drawFrame(g,W,H,ev,from);_M.stopNodes(enodes,1);enodes=_M.scheduleNarr(ac,mg,from,1);await resumeAll();const g0=performance.now();let mf=false;
        await new Promise(res=>{const tick=()=>{const el=Math.min(gd,(performance.now()-g0)/1000);_M.drawFrame(g,W,H,ev,from+el);seX(from+el);prog(from+el);
          if(fin&&!mf&&el>=gd-FD-0.017){mf=true;const n=ac.currentTime;ramp(mg.gain,1,0,n,n+Math.max(0.004,gd-el))}
          if(el>=gd)res();else requestAnimationFrame(tick)};tick()});
        continue;}
      const K=_M.spdOf(s),c0=s.start+(from-sa)*K,c1=s.start+(to-sa)*K;
      /* 次が同じ動画のすぐ続き(コーナーの境目など)なら止めずにそのまま流す */
      const cont=!!(nx&&nx.s.clip===s.clip&&to>=sb-1e-4&&nx.from<=nx.sa+1e-4&&Math.abs(nx.s.start-s.end)<1e-3&&_M.spdOf(nx.s)===K);
      if(!run){await pauseAll();
        if(last!==s.clip){await _M.loadSrc(ev,s.clip.url);last=s.clip}
        await _M.seekTo(ev,c0);_M.drawFrame(g,W,H,ev,from);
        {try{ev.preservesPitch=true;ev.playbackRate=Math.min(16,K)}catch(e){}const pl=new Promise(r=>{ev.addEventListener('playing',r,{once:true});setTimeout(r,1500)});await ev.play();await pl}
        const n=ac.currentTime;ramp(eg.gain,0,1,n,n+FD);
        _M.stopNodes(enodes,1);enodes=_M.scheduleNarr(ac,mg,from+Math.max(0,ev.currentTime-c0)/K,1);
        await resumeAll()}
      run=false;
      await new Promise(res=>{let end=0;const tick=()=>{if(end===2)return;const t=ev.currentTime,gl=from+Math.max(0,Math.min(t,c1)-c0)/K;
        _M.drawFrame(g,W,H,ev,gl);seX(gl);prog(gl);
        if(ev.ended||(cont&&t>=c1)){end=2;res();return}
        if(!cont&&!end&&t>=c1-0.05){end=1;const r=Math.max(0,c1-t)/K,n=ac.currentTime,e1=n+Math.max(0.004,r);
          ramp(eg.gain,1,0,Math.max(n,e1-FD),e1);if(fin)ramp(mg.gain,1,0,Math.max(n,e1-FD),e1);
          setTimeout(()=>{end=2;res()},r*1000)}
        requestAnimationFrame(tick)};tick()});
      if(cont)run=true;else await pauseAll();
    }
    if(tail){
      const from=Math.max(XR.a,ss),gd=XR.b-from;
      _M.stopNodes(enodes,1);enodes=_M.scheduleNarr(ac,mg,from,1);await resumeAll();
      const t0=performance.now();let mf=false;
      await new Promise(res=>{const tick=()=>{const el=(performance.now()-t0)/1000;
        _M.drawFrame(g,W,H,ev,from+Math.min(el,gd));seX(from+Math.min(el,gd));prog(from+el);
        if(!mf&&el>=gd-FD-0.017){mf=true;const n=ac.currentTime;ramp(mg.gain,1,0,n,n+Math.max(0.004,gd-el))}
        if(el>=gd)res();else requestAnimationFrame(tick)};tick()});
    }
    _M.stopNodes(enodes);try{window.subTLSeStop&&window.subTLSeStop()}catch(e){}rR();rec.stop();await done;ac.close();
    if(PV){PV.done(new Blob(chunks,{type:pick[0].split(';')[0]}));return true}
    _M.outBlob=new Blob(chunks,{type:pick[0].split(';')[0]});_M.outExt=pick[1];_M.outLite=false;{const sm=_M.$('saveMsg');if(sm)sm.textContent=''}
    const r=_M.$('result');r.src=URL.createObjectURL(_M.outBlob);r.hidden=false;_M.$('save').hidden=!dl;
    _M.$('prog').style.width='100%';
    sayX('できました('+(_M.outBlob.size/1048576).toFixed(1)+'MB・'+_M.outExt+')','ok');
  }catch(err){sayX('失敗:'+(err&&err.message||err),'err')}
  finally{_M.busy=false;_M.ovLive=false;try{_M.ovV.pause()}catch(e){}if(PV&&PV.end)PV.end();_M.$('export').disabled=!_M.segs.length;try{wake&&wake.release()}catch(e){}}
};

/* v626: 確認用ライト版の書き出し(タイムライン全体)。長押し=バーで設定 */

/* v291: 書き出すボタン長押し=本番の設定。画質の選択は設定に入れたので隠す */

/* ===== v289: 書き出し(1コマずつ作る方式) =====
   元動画を WebCodecs で1コマずつ読み(mp4box で中身を分解)、drawFrame で字幕などを描き、VideoEncoder で圧縮。
   音は OfflineAudioContext で10秒ずつ作り(動画の音・ナレーション・BGM・SE)、AudioEncoder で圧縮。mp4-muxer で MP4 にまとめる。
   スマホが重くても時間がかかるだけで、カクつき・音ズレは起きない。使えない端末では今までの方式(doExport)で書き出す */
const XSR=48000,XWIN=10;
/* v291: 書き出しの設定(解像度・ビットレート・フレームレート)。プレビュー用(pv)と本番用(main)を別々に覚える(localStorage xset_pv / xset_main) */
const XRES=[[144,256],[180,320],[270,480],[360,640],[540,960],[720,1280],[1080,1920],[1440,2560],[2160,3840]],XBR=[0.2,0.3,0.5,1,2,4,8,12,16,24,40,60],XFP=[24,30,60];
/* v626: 確認用ライト版。バー 0(最速)〜5(最高)。配置・タイミング・音は本編と同じ計算で、画質・コマ数・映像の読み方だけ軽くする */
const XLV=[{h:144,br:0.2,fps:12,kf:1,t:'最速'},{h:180,br:0.3,fps:15,kf:1},{h:270,br:0.5,fps:15,kf:1},{h:360,br:1,fps:24,kf:1},{h:540,br:2,fps:24,kf:0},{h:720,br:4,fps:30,kf:0,t:'最高'}];
let xLiteRun=false;
const xLv=()=>{let v=2;try{const q=localStorage.getItem('xlite_lv');if(q!=null&&+q>=0&&+q<=5)v=+q}catch(e){}return v};
/* v638: ライト版は、バー(0〜5)の目安に、解像度・フレームレート・ビットレート・映像の読み方を自分で決めた値(localStorage xlite_c)を重ねる */
const XLFP=[10,12,15,24,30,60];
const xLiteCur=()=>{const o={...XLV[xLv()]};try{const c=JSON.parse(localStorage.getItem('xlite_c')||'null');
  if(c&&typeof c==='object'){if(XRES.some(r=>r[0]===c.h))o.h=c.h;if(XBR.includes(+c.br))o.br=+c.br;if(XLFP.includes(+c.fps))o.fps=+c.fps;if(c.kf===0||c.kf===1)o.kf=c.kf}}catch(e){}return o};
const xLiteLab=o=>o.h+'p・'+o.fps+'fps・'+o.br+'Mbps・'+(o.kf?'映像は要所のコマだけ読む':'映像は全部読む');
function xSet(k,noLite){if(xLiteRun&&!noLite)return xLiteCur();const d=k==='pv'?{h:360,br:1,fps:30}:{h:1080,br:+(_M.$('exq').value||8),fps:30};try{Object.assign(d,JSON.parse(localStorage.getItem('xset_'+k)||'{}'))}catch(e){}
  if(!XRES.some(r=>r[0]===d.h))d.h=k==='pv'?360:1080;if(!XFP.includes(d.fps))d.fps=30;return d}
const xLab=k=>{const v=xSet(k);return v.h+'p・'+v.br+'Mbps・'+v.fps+'fps'};
function xSetDlg(k,after){const v=xSet(k),w=document.createElement('div');w.className='cdlg';const c=document.createElement('div');
  const p=document.createElement('p');p.textContent=(k==='pv'?'書き出しプレビュー':'本番の書き出し')+'の設定';c.appendChild(p);
  const mk=(lab,opts,cur,fmt)=>{const l=document.createElement('label');l.style.cssText='display:block;margin:8px 0;font-size:14px';l.textContent=lab;
    const s=document.createElement('select');s.style.cssText='width:100%;margin-top:4px';opts.forEach(o=>{const e=document.createElement('option');e.value=o;e.textContent=fmt(o);if(o===cur)e.selected=true;s.appendChild(e)});l.appendChild(s);c.appendChild(l);return s};
  const sh=mk('解像度',XRES.map(r=>r[0]),v.h,h=>h+'p ('+XRES.find(r=>r[0]===h)[1]+'×'+h+')'+(h===1080?' フルHD':h===2160?' 4K':''));
  const sb=mk('ビットレート',XBR,v.br,b=>b+' Mbps'+(b===8?' (標準)':''));
  const sf=mk('フレームレート',XFP,v.fps,f=>f+' fps'+(f===30?' (標準)':''));
  const n=document.createElement('p');n.style.cssText='font-size:12px;opacity:.75;margin:6px 0';n.textContent='目安: フルHDは8Mbps、4Kは40Mbps前後。大きいほど時間がかかります';c.appendChild(n);
  /* v646: 直した所だけ書き出し直す(押すと切り替わる)・使い回しのデータを消す */let xcOn=xcWant(),bgOn=xbgWant();
  if(k==='main'){const tb=document.createElement('button');tb.id='xcTgl';tb.type='button';tb.style.cssText='display:block;width:100%;margin:10px 0 4px';
    const st=()=>{tb.textContent=(xcOn?'✓ ':'')+'直した所だけ書き出し直す';tb.className=xcOn?'primary':'no';tb.setAttribute('aria-pressed',String(xcOn))};st();tb.onclick=()=>{xcOn=!xcOn;st()};c.appendChild(tb);
    const nt=document.createElement('p');nt.style.cssText='font-size:12px;opacity:.75;margin:4px 0';nt.textContent=xcOK()?'2回目からは、前回と同じ所の圧縮と、元の動画から音を読む所を飛ばして速く書き出します（画質・音は同じ）。前回の分をスマホの中に置きます（フルHD・8Mbpsなら10分で約600MB）。カットなどで長さが変わると、その後ろは作り直しになります。本番とライト版は別々です。':'この端末では使えません';c.appendChild(nt);
    const cb=document.createElement('button');cb.id='xcClr';cb.type='button';cb.className='no';cb.style.cssText='display:block;width:100%;margin:4px 0 8px';cb.textContent='使い回しのデータを消す';
    xcSize().then(s=>{if(s!=null&&cb.isConnected&&!cb.disabled)cb.textContent='使い回しのデータを消す（今 '+xcMB(s)+'）'});
    cb.onclick=async()=>{if(_M.busy)return;cb.disabled=true;cb.textContent='消しています…';XBG.hold++;try{await xbgHalt();XBG.cyc=null;await xcClearAll()}finally{XBG.hold--}cb.textContent='消しました';xbgShow()};c.appendChild(cb);
    /* v648: 編集中に裏で書き出しておく(押すと切り替わる) */const bb=document.createElement('button');bb.id='xbgTgl';bb.type='button';bb.style.cssText='display:block;width:100%;margin:10px 0 4px';
    const bst=()=>{bb.textContent=(bgOn?'✓ ':'')+'編集中に裏で書き出しておく';bb.className=bgOn?'primary':'no';bb.setAttribute('aria-pressed',String(bgOn))};bst();bb.onclick=()=>{bgOn=!bgOn;bst()};c.appendChild(bb);
    const bn=document.createElement('p');bn.style.cssText='font-size:12px;opacity:.75;margin:4px 0';bn.textContent=xcOK()?'手を止めて4秒たつと、書き出しの圧縮を裏で先に進めておきます（右下に「書き出しの準備」と出ます）。本番の書き出しは、出来ている所を使い回すので速くなります（画質は同じ）。触る・再生するとすぐ止まり、続きは次に手を止めた時に進めます。アプリでは、画面を消した時や他のアプリを使っている間も続けます（その間は「書き出しの準備中」の通知が出ます。アプリに戻ると止まります）。Chromeでは画面が消えると止まります。電池が20%未満で充電していない時は動きません。動いている間は電池を使い、スマホが温かくなることがあります。上の「直した所だけ書き出し直す」がオンの時だけ動きます。':'この端末では使えません';c.appendChild(bn)}
  const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
  const no=document.createElement('button');no.className='no';no.textContent='やめる';no.onclick=()=>w.remove();
  const ok=document.createElement('button');ok.className='primary';ok.textContent='保存';ok.onclick=()=>{const _s=_M.lsSnap();const nv={h:+sh.value,br:+sb.value,fps:+sf.value};try{localStorage.setItem('xset_'+k,JSON.stringify(nv))}catch(e){}
    if(k==='main'){try{localStorage.setItem('xcache',xcOn?'1':'0');localStorage.setItem('xbgOn',bgOn?'1':'0')}catch(e){}if(!xcOn||!bgOn){xbgHalt();XBG.cyc=null}xbgShow()}
    if(k==='main'){const q=_M.$('exq');const best=[...q.options].map(o=>+o.value).reduce((a,b)=>Math.abs(b-nv.br)<Math.abs(a-nv.br)?b:a,8);q.value=String(best);try{localStorage.setItem('exq',q.value)}catch(e){}}
    _M.lsToast(_s);w.remove();after&&after()};
  row.append(no,ok);c.appendChild(row);w.appendChild(c);document.body.appendChild(w)}
function xLiteDlg(after){const w=document.createElement('div');w.className='cdlg';w.id='xLiteDlg';const c=document.createElement('div');
  const p=document.createElement('p');p.textContent='確認用ライト版の設定';c.appendChild(p);
  const l=document.createElement('div');l.style.cssText='display:flex;justify-content:space-between;font-size:12px;opacity:.8';l.innerHTML='<span>◀ 最速</span><span>最高 ▶</span>';c.appendChild(l);
  const r=document.createElement('input');r.type='range';r.min=0;r.max=5;r.step=1;r.value=xLv();r.style.cssText='width:100%;margin:6px 0';r.id='xLiteR';c.appendChild(r);
  const n=document.createElement('p');n.style.cssText='font-size:13px;margin:6px 0;min-height:3em';c.appendChild(n);
  /* v638: 解像度・フレームレート・ビットレート・映像の読み方を1つずつ決められる(バーは目安の組み合わせを入れるだけ) */
  const cur=xLiteCur();
  const mk=(id,lab,opts,val,fmt)=>{const lb=document.createElement('label');lb.style.cssText='display:block;margin:2px 0;font-size:14px';lb.textContent=lab;
    const sl=document.createElement('select');sl.id=id;sl.style.cssText='width:100%;margin-top:4px';opts.forEach(o=>{const e=document.createElement('option');e.value=o;e.textContent=fmt(o);if(o===val)e.selected=true;sl.appendChild(e)});lb.appendChild(sl);c.appendChild(lb);return sl};
  const sh=mk('xLiteH','解像度',XRES.map(q=>q[0]),cur.h,h=>h+'p ('+XRES.find(q=>q[0]===h)[1]+'×'+h+')');
  const sf=mk('xLiteF','フレームレート',XLFP,cur.fps,f=>f+' fps');
  const sb=mk('xLiteB','ビットレート',XBR,cur.br,b=>b+' Mbps');
  const sk=mk('xLiteK','映像の読み方',[1,0],cur.kf,k=>k?'要所のコマだけ（速い）':'全部のコマ（なめらか・遅い）');
  const val=()=>({h:+sh.value,fps:+sf.value,br:+sb.value,kf:+sk.value});
  const show=()=>{const o=val(),mb=o.br*7.5;n.textContent=xLiteLab(o)+'\n映像だけで1分あたり約'+(mb<10?mb.toFixed(1):Math.round(mb))+'MB（目安）'};
  r.oninput=()=>{const o=XLV[+r.value];sh.value=String(o.h);sf.value=String(o.fps);sb.value=String(o.br);sk.value=String(o.kf);show()};
  [sh,sf,sb,sk].forEach(e=>{e.onchange=show});show();
  const t=document.createElement('p');t.style.cssText='font-size:12px;opacity:.75;margin:6px 0';t.textContent='バーを動かすと目安の組み合わせが入ります。そのあと1つずつ変えられます。タイミング・配置・音は本編と同じです。';c.appendChild(t);
  const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
  const no=document.createElement('button');no.className='no';no.textContent='やめる';no.onclick=()=>w.remove();
  const ok=document.createElement('button');ok.className='primary';ok.textContent='保存';ok.onclick=()=>{const _s=_M.lsSnap();const lv=+r.value,nv=val(),b0=XLV[lv];
    try{localStorage.setItem('xlite_lv',String(lv));if(nv.h===b0.h&&nv.fps===b0.fps&&nv.br===b0.br&&nv.kf===b0.kf)localStorage.removeItem('xlite_c');else localStorage.setItem('xlite_c',JSON.stringify(nv))}catch(e){}
    _M.lsToast(_s);w.remove();after&&after()};
  row.append(no,ok);c.appendChild(row);w.appendChild(c);document.body.appendChild(w)}
/* 長押し=設定、タップ=いつも通り */
/* v635: 長押しで設定の画面が指の下に出た時、指を離した時のタップ(クリック)が画面の中のボタンに当たらないよう、次に触るまでの最初のクリックは捨てる */
let xLPeat=false;
function xLP(b,k,upd){let tm=null,lp=false;/* v635: 長押しで文字の選択やメニューが出ないように */b.style.webkitUserSelect='none';b.style.userSelect='none';b.style.webkitTouchCallout='none';
  b.addEventListener('pointerdown',()=>{lp=false;clearTimeout(tm);tm=setTimeout(()=>{lp=true;xLPeat=true;try{navigator.vibrate&&navigator.vibrate(15)}catch(e){}if(k==='lite')xLiteDlg(upd);else if(k==='save')xSaveDlg(upd);else xSetDlg(k,upd)},500)});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>clearTimeout(tm)));b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('click',e=>{if(lp){lp=false;e.stopImmediatePropagation();e.preventDefault()}},true);upd()}
const xOK=()=>!!(window.VideoEncoder&&window.VideoDecoder&&window.AudioEncoder&&window.AudioDecoder&&window.OfflineAudioContext&&window.MP4Box&&window.Mp4Muxer&&window.DataStream);
const xSleep=ms=>new Promise(r=>setTimeout(r,ms));
/* v290: 待ちすぎ防止(スマホで flush が返ってこないことがある)。今どこをやっているか(xSt)を覚えて、止まったら表示する */
let xSt='',xAt=0,xAbort=false;const xS=t=>{xSt=t;xAt=Date.now()};
const xTO=(p,ms)=>Promise.race([p,xSleep(ms)]);
/* v290: 書き出し中は画面をロック(中止ボタンの長押しだけ受け付ける)。スリープしないよう小さな動画を流す */
const xLock=(()=>{let el=null;return{on(){if(!el){el=document.createElement('div');el.id='xLock';
  el.style.cssText='position:fixed;inset:0;z-index:9500;background:#000c;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px;touch-action:none;-webkit-user-select:none;user-select:none';
  el.innerHTML='<video id="xWk" muted loop playsinline autoplay style="width:96px;height:54px;border-radius:6px;opacity:.6" src="data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAN1bW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAB9AAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAp90cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAB9AAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAEAAAAAkAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAfQAAAAAAABAAAAAAIXbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAoAAAAUABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABwm1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAYJzdGJsAAAAunN0c2QAAAAAAAAAAQAAAKphdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAEAAJABIAAAASAAAAAAAAAABFUxhdmM2MC4zMS4xMDIgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAAMGF2Y0MBQsAK/+EAGGdCwArZBH+fARAAAAMAEAAAAwFA8SJkgAEABWjLg8sgAAAAEHBhc3AAAAABAAAAAQAAABRidHJ0AAAAAAAADSgAAA0oAAAAGHN0dHMAAAAAAAAAAQAAABQAAAQAAAAAFHN0c3MAAAAAAAAAAQAAAAEAAAAcc3RzYwAAAAAAAAABAAAAAQAAABQAAAABAAAAZHN0c3oAAAAAAAAAAAAAABQAAAKMAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAAAoAAAAKAAAACgAAABRzdGNvAAAAAAAAAAEAAAOlAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2MC4xNi4xMDAAAAAIZnJlZQAAA1JtZGF0AAACcQYF//9t3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NCByMzEwOCAzMWUxOWY5IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlsZWZ0IDIwMDMtMjAyMyAtIGh0dHA6Ly93d3cudmlkZW9sYW4ub3JnL3gyNjQuaHRtbCAtIG9wdGlvbnM6IGNhYmFjPTAgcmVmPTMgZGVibG9jaz0xOjA6MCBhbmFseXNlPTB4MToweDExMSBtZT1oZXggc3VibWU9NyBwc3k9MSBwc3lfcmQ9MS4wMDowLjAwIG1peGVkX3JlZj0xIG1lX3JhbmdlPTE2IGNocm9tYV9tZT0xIHRyZWxsaXM9MSA4eDhkY3Q9MCBjcW09MCBkZWFkem9uZT0yMSwxMSBmYXN0X3Bza2lwPTEgY2hyb21hX3FwX29mZnNldD0tMiB0aHJlYWRzPTEgbG9va2FoZWFkX3RocmVhZHM9MSBzbGljZWRfdGhyZWFkcz0wIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNvbnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0wIHdlaWdodHA9MCBrZXlpbnQ9MjUwIGtleWludF9taW49MTAgc2NlbmVjdXQ9NDAgaW50cmFfcmVmcmVzaD0wIHJjX2xvb2thaGVhZD00MCByYz1jcmYgbWJ0cmVlPTEgY3JmPTIzLjAgcWNvbXA9MC42MCBxcG1pbj0wIHFwbWF4PTY5IHFwc3RlcD00IGlwX3JhdGlvPTEuNDAgYXE9MToxLjAwAIAAAAATZYiED/JigACzTJycnXXXXXXXXgAAAAZBmjgf42AAAAAGQZpUB/jYAAAABkGaYD/GwAAAAAZBmoA/xsAAAAAGQZqgP8bAAAAABkGawD/GwAAAAAZBmuA/xsAAAAAGQZsAP8bAAAAABkGbID/GwAAAAAZBm0A/xsAAAAAGQZtgP8bAAAAABkGbgD/GwAAAAAZBm6A/xsAAAAAGQZvAP8bAAAAABkGb4D/GwAAAAAZBmgA/xsAAAAAGQZogP8bAAAAABkGaQDvGwAAAAAZBmmA3xsA="></video><div id="xMsg" style="font-size:15px;text-align:center;white-space:pre-wrap"></div><div style="width:100%;max-width:420px;height:8px;background:#444;border-radius:4px;overflow:hidden"><i id="xBar" style="display:block;height:100%;width:0;background:#ff8c1a"></i></div><div style="font-size:12px;opacity:.75">書き出し中は他の操作はできません。画面は消えません</div><button id="xStop" class="no" style="min-width:180px;position:relative;overflow:hidden">長押しで中止<i id="xStopB" style="position:absolute;left:0;bottom:0;height:4px;width:0;background:#c0262d"></i></button>';
  ['pointerdown','pointerup','click','touchstart','touchmove','contextmenu','wheel'].forEach(ev=>el.addEventListener(ev,e=>{if(!e.target.closest('#xStop'))e.preventDefault();e.stopPropagation()},{passive:false}));
  const b=el.querySelector('#xStop'),bb=el.querySelector('#xStopB');let tm=null,t0=0;
  const up=()=>{clearInterval(tm);tm=null;bb.style.width='0'};
  b.addEventListener('pointerdown',e=>{e.preventDefault();t0=Date.now();clearInterval(tm);tm=setInterval(()=>{const k=(Date.now()-t0)/1500;bb.style.width=Math.min(100,k*100)+'%';if(k>=1){up();xAbort=true;el.querySelector('#xMsg').textContent='中止しています…'}},50)});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,up));b.oncontextmenu=e=>e.preventDefault();
  document.body.appendChild(el)}
  el.hidden=false;el.style.display='flex';try{el.querySelector('#xWk').play()}catch(e){}},
 off(){if(el){el.hidden=true;el.style.display='none';try{el.querySelector('#xWk').pause()}catch(e){}}},
 msg(t){if(el)el.querySelector('#xMsg').textContent=t},bar(v){if(el)el.querySelector('#xBar').style.width=v+'%'}}})();
/* 動画ファイルを開く(moov が後ろにあっても、必要な所だけ読む) */
/* v346: 大きい動画の音を少しずつ読む(ファイル全体を一度に読まない)。
   xAudR(c,a,b,{sr}) = a〜b秒の音(モノラル、sr Hz)。{peaks:true} = 波形(1秒50個、peaksFromBuffer と同じ形) */
const xAudX=new Map();
async function xAudR(c,a,b,o){o=o||{};
  let h=xAudX.get(c.key);if(!h||h.file!==c.file){h={file:c.file,name:c.name};xAudX.set(c.key,h)}
  const X=await xOpen(h),A=X.A;if(!A)return null;
  const Sm=A.S,ts=A.ts,sh=A.sh,T=i=>Sm[i].cts/ts+sh,rate=A.cfg.sampleRate;
  let i0=0;while(i0<Sm.length&&T(i0)+Sm[i0].duration/ts<a)i0++;i0=Math.max(0,i0-2);
  let i1=i0;while(i1<Sm.length&&T(i1)<b)i1++;
  const sr=o.peaks?50:o.st?rate:(o.sr||rate),N=Math.max(1,Math.ceil((b-a)*sr)),out=new Float32Array(N),outR=o.st?new Float32Array(N):null;let nch=1;
  /* 出力: 波形=各区間の最大、音=各区間の平均(順番に届くので合計しながら書く) */
  let cj=-1,acc=0,cn=0;const put=()=>{if(cj>=0&&cj<N)out[cj]=o.peaks?Math.max(out[cj],acc):acc/cn};
  let err=null;const tsQ=[];/* v612: 間引き読みの時は、出てきた音の時刻を入れた順(tsQ)で決める(デコーダーが時刻を詰めて返すため) */
  const dec=new AudioDecoder({output:d=>{try{const n=d.numberOfFrames,ch=d.numberOfChannels,t=o.skip>1&&tsQ.length?tsQ.shift():d.timestamp/1e6,r=d.sampleRate||rate;
      const x=new Float32Array(n);d.copyTo(x,{planeIndex:0,format:'f32-planar'});
      if(o.st){/* v456: 試し再生用。左右そのまま・元の細かさで(混ぜたり間引くと音が小さく・こもる) */const y=new Float32Array(n);if(ch>1){nch=2;d.copyTo(y,{planeIndex:1,format:'f32-planar'})}else y.set(x);const b0=Math.round((t-a)*sr);for(let k=0;k<n;k++){const j=b0+k;if(j>=0&&j<N){out[j]=x[k];outR[j]=y[k]}}d.close();return}
      if(ch>1){const y=new Float32Array(n);d.copyTo(y,{planeIndex:1,format:'f32-planar'});for(let k=0;k<n;k++)x[k]=(x[k]+y[k])/2}
      const f=sr/r,b0=(t-a)*sr;
      for(let k=0;k<n;k++){const j=Math.floor(b0+k*f);if(j!==cj){put();cj=j;acc=0;cn=0}const v=x[k];if(o.peaks){const m=v<0?-v:v;if(m>acc)acc=m}else acc+=v;cn++}
    }catch(e){err=e}d.close()},error:e=>{err=e}});
  dec.configure(A.cfg);
  /* 近くにある音のサンプルはまとめて読む(間が1MB未満なら間の映像ごと読む。1回最大8MB) */
  for(let i=i0;i<i1&&!err;){let j=i,end=Sm[i].offset+Sm[i].size;
    while(j+1<i1&&Sm[j+1].offset>=Sm[i].offset&&Sm[j+1].offset-end<(1<<20)&&Sm[j+1].offset+Sm[j+1].size-Sm[i].offset<(8<<20)){j++;end=Math.max(end,Sm[j].offset+Sm[j].size)}
    const buf=new Uint8Array(await h.file.slice(Sm[i].offset,end).arrayBuffer());
    for(let k=i;k<=j;k++){/* v612: 間引き読み(o.skip 個に1つだけほどく) */if(o.skip>1){if(k%o.skip)continue;tsQ.push(T(k))}const s=Sm[k];dec.decode(new EncodedAudioChunk({type:'key',timestamp:Math.round(T(k)*1e6),duration:Math.round(s.duration/ts*1e6),data:buf.subarray(s.offset-Sm[i].offset,s.offset-Sm[i].offset+s.size)}))}
    i=j+1;if(o.prog)o.prog((i-i0)/Math.max(1,i1-i0));
    while(dec.decodeQueueSize>64&&!err)await new Promise(r=>setTimeout(r,4))}
  if(!err)await dec.flush().catch(e=>{err=e});put();try{dec.close()}catch(_){}
  if(err)throw err;
  if(o.st)return{L:out,R:outR,sr,ch:nch};
  /* v612: 間引きで空いた所は直前の値でうめる */if(o.peaks&&o.skip>1){let last=0,gap=0;for(let i=0;i<N;i++){if(out[i]>0){last=out[i];gap=0}else if(gap++<o.skip*4)out[i]=last}}
  if(o.peaks){const p=new Uint8Array(N);for(let i=0;i<N;i++)p[i]=Math.min(255,Math.round(Math.sqrt(out[i])*255));return p}
  return out}

/* v635: 同じ動画を音と映像から同時に開いても、中身を調べるのは1回だけ */
async function xOpen(c){if(c._x)return c._x;if(!c._xp)c._xp=xOpen0(c).finally(()=>{c._xp=null});return c._xp}
/* v635: ファイルを読んだ回数と時間(どれかを読んでいる間の合計)。スマホは1回ごとの読み込みに時間がかかるので、回数を減らす・同時に読む */
const XRC={n:0,ms:0,act:0,t0:0,sum:0};
const xRd=async(file,off,size)=>{XRC.n++;const t1=performance.now();if(!XRC.act++)XRC.t0=t1;try{return new Uint8Array(await file.slice(off,off+size).arrayBuffer())}finally{const t2=performance.now();XRC.sum+=t2-t1;if(!--XRC.act)XRC.ms+=t2-XRC.t0}};
/* v635: 順番に使う物を n 個先まで同時に読みに出す(読み込みの待ち時間を重ねる) */
function xAhead(n,len,get){const P=new Array(len);let hi=0;return async i=>{while(hi<len&&hi<i+n){const j=hi++;P[j]=get(j);P[j].catch(()=>{})}const r=await P[i];P[i]=null;return r}}
async function xReadTracks(file,name){
  const mf=MP4Box.createFile();let info=null,err=null;
  mf.onReady=i=>{info=i};mf.onError=e=>{err=e};
  let pos=0;const CH=2<<20;
  while(!info&&!err&&pos<file.size){const ab=await file.slice(pos,Math.min(file.size,pos+CH)).arrayBuffer();ab.fileStart=pos;const nx=mf.appendBuffer(ab);pos=(typeof nx==='number'&&nx>pos)?nx:pos+ab.byteLength}
  if(!info)throw new Error('動画の中身を読めません('+name+')');
  const mk=t=>{if(!t)return null;const tr=mf.getTrackById(t.id),ts=tr.mdia.mdhd.timescale;let sh=0;
    try{const el=tr.edts&&tr.edts.elst&&tr.edts.elst.entries;if(el&&el.length){let i=0;if(el[0].media_time===-1){sh+=el[0].segment_duration/info.timescale;i=1}if(el[i]&&el[i].media_time>0)sh-=el[i].media_time/ts}}catch(e){}
    return{t,tr,ts,sh,S:tr.samples}};
  return {V:mk(info.videoTracks[0]),A:mk(info.audioTracks[0])};
}

async function xOpen0(c){
  if(c._x)return c._x;
  const file=c.file,{V,A}=await xReadTracks(file,c.name);if(!V)throw new Error('映像がありません('+c.name+')');
  const e0=V.tr.mdia.minf.stbl.stsd.entries[0],bx=e0.avcC||e0.hvcC||e0.vpcC||e0.av1C;let desc;
  if(bx){const s=new DataStream(undefined,0,DataStream.BIG_ENDIAN);bx.write(s);desc=new Uint8Array(s.buffer,8)}
  V.cfg={codec:V.t.codec,codedWidth:V.t.video.width,codedHeight:V.t.video.height,description:desc,hardwareAcceleration:'no-preference'};
  {const m=V.t.matrix;let r=0;if(m){const a=m[0]/65536,b=m[1]/65536;r=Math.round(Math.atan2(b,a)*180/Math.PI/90)*90;r=((r%360)+360)%360}V.rot=r}
  if(A){const e=A.tr.mdia.minf.stbl.stsd.entries[0];let d;try{d=e.esds.esd.descs[0].descs[0].data}catch(_){}
    A.cfg={codec:A.t.codec==='mp4a'?'mp4a.40.2':A.t.codec,sampleRate:A.t.audio.sample_rate,numberOfChannels:A.t.audio.channel_count,description:d}}
  /* 読み込みはまとめて(8MBずつ)。v635: 次の8MBを先に読んでおく(映像のデコードが読み込みを待たない) */
  let cs=-1,ce=-1,cb=null,nx=null;
  const read=async(off,size)=>{if(!(off>=cs&&off+size<=ce)){
      if(nx&&off>=nx.s&&off+size<=nx.e){const b=await nx.p;cs=nx.s;ce=nx.e;cb=b;nx=null}
      else{cs=off;ce=Math.min(file.size,off+Math.max(size,8<<20));cb=await xRd(file,cs,ce-cs)}}
    /* 今の8MBの半分まで進んだら次を読みに出す(カットで飛ぶ所では読まない) */
    if(off-cs>(ce-cs)/2&&ce<file.size&&!(nx&&nx.s===ce)){const a=ce,e=Math.min(file.size,ce+(8<<20));nx={s:a,e,p:xRd(file,a,e-a)};nx.p.catch(()=>{})}
    return cb.subarray(off-cs,off-cs+size)};
  const sup=await VideoDecoder.isConfigSupported(V.cfg).catch(()=>({supported:false}));
  if(!sup.supported)throw new Error('この動画の形式('+V.cfg.codec+')は読めません');
  if(A){const as=await AudioDecoder.isConfigSupported(A.cfg).catch(()=>({supported:false}));if(!as.supported)throw new Error('この動画の音の形式は読めません')}
  /* v629: 決まった所だけ読む(8MBの入れ物を使わない)。音や要所のコマを読むたびに映像用の8MBを読み直していた */
  const readD=(off,size)=>xRd(file,off,size);
  return c._x={V,A,read,readD};
}
/* 1コマずつ読む係(時間の順に frameAt を呼ぶ) */
const XDC={n:0};/* v631: 読んだ(デコードした)元のコマ数 */let XAS='';/* v635: 裏で作っている音の場所(止まった時の表示用) */
class XVR{
  constructor(X){this.X=X;this.q=[];this.cur=null;this.dec=null;this.err=null;this.lastT=-1e9;this.wk=null;this.km=new Map();this.kp=new Set();this.kts=new Map();this.kf=null;this.kk=-1;this.kd=null;this.kw=null;this.feeding=null;this.kr=new Map();this.kb=new Map()}
  close(){try{this.dec&&this.dec.state!=='closed'&&this.dec.close()}catch(e){}this.q.forEach(f=>f.close());this.q=[];if(this.cur)this.cur.close();this.cur=null;this.dec=null;this.kClose()}
  kClose(){try{this.kd&&this.kd.state!=='closed'&&this.kd.close()}catch(e){}this.kd=null;this.km.forEach(f=>f.close());this.km.clear();this.kp.clear();this.kts.clear();this.kr.clear();this.kb.clear();if(this.kf)this.kf.close();this.kf=null;this.kk=-1}
  /* キーフレームの一覧(KI=サンプル番号)と、t 以前で一番近いキーフレームの番号 */
  kIdx(t){const V=this.X.V,S=V.S;if(!this.KI){this.KI=[];for(let i=0;i<S.length;i++)if(S[i].is_sync)this.KI.push(i)}
    let lo=0,hi=this.KI.length-1,k=0;while(lo<=hi){const m=(lo+hi)>>1;if(S[this.KI[m]].cts/V.ts+V.sh<=t+1e-4){k=m;lo=m+1}else hi=m-1}return k}
  /* v640: キーフレーム k のデータだけ先に読みに出す(デコードはまだ)。早送りではコマごとに別の所を読むので、スマホの1回ごとの読み込み待ちを多く重ねる */
  kB(k){let p=this.kb.get(k);if(!p){const s=this.X.V.S[this.KI[k]];p=this.X.readD(s.offset,s.size);p.catch(()=>{});this.kb.set(k,p)}return p}
  /* v631: キーフレーム k を読みに出す(まだなら)。v635: 読み込みを待たずに出す(先読みの分を同時に読む。スマホは1回ごとの読み込みが重い) */
  kQ(k){if(this.kp.has(k)||this.km.has(k)||this.kr.has(k)||(this.kk===k&&this.kf))return;const V=this.X.V,S=V.S;
    if(!this.kd||this.kd.state==='closed'){this.kd=new VideoDecoder({output:f=>{const j=this.kts.get(f.timestamp);if(j==null||!this.kp.has(j)){f.close()}else{this.kp.delete(j);this.km.set(j,f)}if(this.kw){const w=this.kw;this.kw=null;w()}},error:e=>{this.err=e;if(this.kw){const w=this.kw;this.kw=null;w()}}});this.kd.configure(V.cfg)}
    const kd=this.kd,s=S[this.KI[k]],ts=Math.round((s.cts/V.ts+V.sh)*1e6);
    this.kr.set(k,this.kB(k).then(d=>{this.kr.delete(k);this.kb.delete(k);if(kd!==this.kd||kd.state!=='configured')return;this.kp.add(k);this.kts.set(ts,k);XDC.n++;
      kd.decode(new EncodedVideoChunk({type:'key',timestamp:ts,duration:Math.round(s.duration/V.ts*1e6),data:d}))},e=>{this.kr.delete(k);this.kb.delete(k);this.err=this.err||e}))}
  /* v625: 速い速度の時は、t より前の一番近いキーフレームだけを読む。
     v631: 次に使うキーフレームを先に読みに出しておく(o={step:1コマで進む元動画の秒数,end:区間の終わり})。前は1枚ごとに flush(出し切り)で待っていて、スマホでは特に遅かった */
  async keyAt(t,o){if(this.kIdx(t)==null||!this.KI.length)return this.frameAt(t);const k=this.kIdx(t);
    if(!(this.kk===k&&this.kf))this.kQ(k);
    if(o&&o.step>0){let n=0,last=k;for(let i=1;i<=600&&n<12;i++){const ti=t+o.step*i;if(ti>o.end)break;const j=this.kIdx(ti);if(j>last){last=j;n++;if(n<=4)this.kQ(j);else this.kB(j)}}}
    if(this.kk===k&&this.kf)return this.kf;
    {const pr=this.kr.get(k);if(pr)await pr}
    const t0=Date.now();let fl=false;
    while(!this.km.has(k)){if(this.err)throw this.err;if(xAbort)throw new Error('中止しました');
      let ahead=false;for(const j of this.kp)if(j>k){ahead=true;break}if(!ahead)for(const j of this.kr.keys())if(j>k){ahead=true;break}
      if(!fl&&(!ahead||Date.now()-t0>40)){fl=true;await xTO(this.kd.flush(),4000);continue}
      if(Date.now()-t0>4000)break;
      await new Promise(r=>{this.kw=r;setTimeout(()=>{if(this.kw===r){this.kw=null;r()}},fl?30:15)})}
    if(this.err)throw this.err;
    const f=this.km.get(k);if(!f)return this.kf||null;this.km.delete(k);if(this.kf)this.kf.close();this.kf=f;this.kk=k;
    for(const [j,g] of this.km)if(j<k){g.close();this.km.delete(j)}
    for(const j of this.kp)if(j<k)this.kp.delete(j);for(const j of this.kb.keys())if(j<k)this.kb.delete(j);
    if(this.km.size>6)for(const [j,g] of [...this.km].sort((x,y)=>y[0]-x[0]).slice(0,this.km.size-6)){g.close();this.km.delete(j)}
    if(this.kts.size>64)for(const [ts,j] of this.kts)if(j<k)this.kts.delete(ts);
    return f}
  start(t0){this.close();const V=this.X.V,S=V.S;this.kIdx(0);
    this.i=this.KI.length?this.KI[this.kIdx(t0)]:0;this.flushed=false;this.ok=Date.now();
    this.dec=new VideoDecoder({output:f=>{this.q.push(f);if(this.wk){const w=this.wk;this.wk=null;w()}},error:e=>{this.err=e;if(this.wk){const w=this.wk;this.wk=null;w()}}});
    this.dec.configure(this.X.V.cfg)}
  /* v631: 戻る時は、デコーダーを作り直さず reset して t 以前のキーフレームから。作り直しはスマホでは重い */
  seekBack(t){const S=this.X.V.S;try{this.dec.reset();this.dec.configure(this.X.V.cfg)}catch(e){return this.start(t)}
    this.q.forEach(f=>f.close());this.q=[];if(this.cur)this.cur.close();this.cur=null;this.i=this.KI.length?this.KI[this.kIdx(t)]:0;this.flushed=false;this.ok=Date.now()}
  /* v631: 先に飛ぶ時は、間にキーフレームがあればそこまで飛ばして読む(デコーダーはそのまま) */
  seekFwd(t){if(!this.KI.length)return;const k=this.KI[this.kIdx(t)];if(k>this.i){this.i=k;this.flushed=false;this.ok=Date.now()}}
  async feed(mx=20){const V=this.X.V,S=V.S,dec=this.dec;let n=0;
    while(this.i<S.length&&n<mx&&dec.decodeQueueSize<12){const s=S[this.i];const d=await this.X.read(s.offset,s.size);if(dec!==this.dec||dec.state!=='configured')return n;this.i++;XDC.n++;
      dec.decode(new EncodedVideoChunk({type:s.is_sync?'key':'delta',timestamp:Math.round((s.cts/V.ts+V.sh)*1e6),duration:Math.round(s.duration/V.ts*1e6),data:d}));n++}
    if(this.i>=S.length&&!this.flushed&&dec===this.dec){this.flushed=true;xS('映像の読み込み(最後)');await xTO(dec.flush(),4000)}
    return n}
  async frameAt(t){if(this.feeding)await this.feeding;
    if(!this.dec)this.start(t);else if(t<this.lastT-1e-3)this.seekBack(t);else if(t>this.lastT+0.25)this.seekFwd(t);
    this.lastT=t;const eps=0.004;
    for(let g=0;;g++){if(this.err)throw this.err;
      while(this.q.length&&this.q[0].timestamp/1e6<=t+eps){if(this.cur)this.cur.close();this.cur=this.q.shift()}
      if(this.q.length){/* v631: 返す前に次のコマを読みに出しておく(デコーダーを休ませない) */if(!this.flushed&&this.q.length<6&&this.dec.decodeQueueSize<6)this.feeding=this.feed(6).catch(e=>{this.err=this.err||e}).finally(()=>{this.feeding=null});return this.cur||this.q[0]}
      if(this.flushed)return this.cur;
      if(xAbort)throw new Error('中止しました');
      const n=await this.feed();if(n||this.q.length)this.ok=Date.now();else if(!this.ok)this.ok=Date.now();
      /* 3秒コマが出てこない時は、その位置から読み直す(1回だけ) */
      if(Date.now()-this.ok>3000){if(this.rt){throw new Error('動画の読み込みが止まりました(時刻 '+t.toFixed(2)+'秒)')}this.rt=1;this.start(t);this.ok=Date.now();continue}
      if(!this.q.length&&!this.flushed){await new Promise(r=>{this.wk=r;setTimeout(()=>{if(this.wk===r){this.wk=null;r()}},n?30:5)})}
      if(g>20000)throw new Error('動画の読み込みが止まりました')}}
}
/* 元動画の音を c0〜c1 だけ取り出す */
async function xAud(X,c0,c1,ck,pre){const A=X.A;if(!A)return null;const S=A.S;const out=[];let err=null;
  const dec=pre?null:new AudioDecoder({output:d=>out.push(d),error:e=>err=e});if(dec)dec.configure(A.cfg);
  /* v629: 使う音だけ読む。近い音(v631: 間が1MB未満・1回8MBまで。細かく読むと回数が増えて遅い)はまとめて1回で読む。前は映像と同じ8MBの入れ物で読み、早送りの所では映像ごと何百MBも読んでいた */
  const tt=i=>S[i].cts/A.ts+A.sh;let lo=0,hi=S.length-1,i0=S.length;while(lo<=hi){const m=(lo+hi)>>1;if(tt(m)+S[m].duration/A.ts>=c0-0.12){i0=m;hi=m-1}else lo=m+1}
  /* v635: まとまりを先に決めて、4つ先まで同時に読む(読み込みの待ち時間を重ねる) */
  const G=[];for(let i=i0;i<S.length;){if(tt(i)>c1+0.05)break;let j=i,end=S[i].offset+S[i].size;
    while(j+1<S.length&&tt(j+1)<=c1+0.05&&S[j+1].offset>=S[i].offset&&S[j+1].offset-end<(1<<20)&&S[j+1].offset+S[j+1].size-S[i].offset<(8<<20)){j++;end=Math.max(end,S[j].offset+S[j].size)}
    G.push([i,j,S[i].offset,end-S[i].offset]);i=j+1}
  /* v647: 前の書き出しで取っておいたサンプルがあれば、元のファイルを読まない(ほどく所からは同じ) */
  const SL=[];for(const q of G)for(let k=q[0];k<=q[1];k++)SL.push(k);const C=await xcAGet(ck,S,SL,pre);let ci=0;
  const rd=C.d?null:xAhead(4,G.length,g=>X.readD(G[g][2],G[g][3]));
  /* v648: 裏の準備(pre)は、読んで取っておくだけ(ほどかない) */if(pre){if(C.keep){for(let g=0;g<G.length;g++){await xbgYield(pre);const [i,j,o]=G[g],buf=await rd(g);for(let k=i;k<=j;k++){const s=S[k];C.keep.push(buf.subarray(s.offset-o,s.offset-o+s.size).slice())}}if(C.keep.length===SL.length)xcAWr(C.au,C.name,C.keep)}return null}
  try{for(let g=0;g<G.length&&!err;g++){const [i,j,o]=G[g],buf=C.d?null:await rd(g);
      for(let k=i;k<=j;k++){const s=S[k],t=tt(k),d=s.duration/A.ts,data=C.d?C.d[ci++]:buf.subarray(s.offset-o,s.offset-o+s.size);if(C.keep)C.keep.push(data.slice());
        dec.decode(new EncodedAudioChunk({type:'key',timestamp:Math.round(t*1e6),duration:Math.round(d*1e6),data}))}
      while(dec.decodeQueueSize>64&&!err)await new Promise(r=>setTimeout(r,2))}}
  catch(e){try{dec.close()}catch(_){}out.forEach(d=>{try{d.close()}catch(_){}});throw e}
  await xTO(dec.flush(),4000);try{dec.close()}catch(e){}if(err)throw err;if(C.keep&&C.keep.length===SL.length)xcAWr(C.au,C.name,C.keep);if(!out.length)return null;
  const sr=out[0].sampleRate,t0=out[0].timestamp/1e6,L=out[out.length-1],len=Math.round((L.timestamp/1e6-t0)*sr)+L.numberOfFrames;
  const ab=new AudioBuffer({length:Math.max(1,len),numberOfChannels:2,sampleRate:sr});
  for(const d of out){const p=Math.round((d.timestamp/1e6-t0)*sr),n=Math.min(d.numberOfFrames,len-p);if(n>0&&p>=0)for(let ch=0;ch<2;ch++){const tmp=new Float32Array(d.numberOfFrames);
      d.copyTo(tmp,{planeIndex:Math.min(ch,d.numberOfChannels-1),format:'f32-planar'});ab.copyToChannel(n<tmp.length?tmp.subarray(0,n):tmp,ch,p)}d.close()}
  return{buf:ab,off:c0-t0}}
/* v630: 早送り(8倍以上)の音。元の音を全部ほどいて縮めると、30倍なら10秒の窓で300秒分をほどく必要があり重い(スマホで「音63%」)。
   代わりに 0.06秒ごとに、元の動画の対応する位置から 0.12秒だけ取り出して重ねる(音程そのまま)。ほどくのは使う所だけ */
async function xAudSp(X,c0,c1,K,ck,pre){const A=X.A;if(!A)return null;const S=A.S,tt=i=>S[i].cts/A.ts+A.sh,du=i=>S[i].duration/A.ts;if(!S.length)return null;
  let sr=A.cfg.sampleRate||XSR;const D=(c1-c0)/K;
  /* v635: 速いほど粒を長く・少なくする(100倍なら10秒で67か所。前は167か所)。スマホは1回ごとの読み込みに時間がかかり、100倍の所で止まって見えた */
  const Lg=K>=50?0.3:K>=20?0.2:0.12,Hg=Lg/2,PR=0.05;
  const find=t=>{let lo=0,hi=S.length-1,r=S.length;while(lo<=hi){const m=(lo+hi)>>1;if(tt(m)+du(m)>=t){r=m;hi=m-1}else lo=m+1}return r};
  const upTo=t=>{let lo=0,hi=S.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(tt(m)<=t){r=m;lo=m+1}else hi=m-1}return r};
  const span=(i,j)=>S[j].offset+S[j].size-S[i].offset,big=(i,j)=>S[j].offset<S[i].offset||span(i,j)>=(1<<20);
  const G=[];let prevJ=-1;
  for(let n=0;n*Hg<D-1e-6;n++){let p=c0+n*Hg*K,i=find(p-PR);if(i>=S.length)break;let j=Math.max(i,upTo(p+Lg+0.01));
    /* v635: 映像のかたまりをまたぐ所は、またがない位置へ少しずらす(1か所を1回で読めるように) */
    if(big(i,j)){let gk=i,gm=-1;for(let k=i;k<j;k++){const g=S[k+1].offset-(S[k].offset+S[k].size);if(g>gm){gm=g;gk=k}}
      const pa=tt(gk+1)+PR,pb=tt(gk)+du(gk)-Lg-0.01,np=Math.abs(pa-p)<=Math.abs(p-pb)?pa:pb,i2=find(np-PR);
      if(i2<S.length){const j2=Math.max(i2,upTo(np+Lg+0.01));if(!big(i2,j2)){p=np;i=i2;j=j2}}}
    if(i<=prevJ){i=prevJ+1;if(i>=S.length)break;if(j<i)j=i}
    G.push({n,p,i,j,one:!big(i,j)});prevJ=j}
  /* v647: 前の書き出しで取っておいたサンプルがあれば、元のファイルを読まない */
  const SL=[];for(const q of G)for(let k=q.i;k<=q.j;k++)SL.push(k);const C=await xcAGet(ck,S,SL,pre);let ci=0;
  const rd=C.d?null:xAhead(6,G.length,g=>{const q=G[g];return q.one?X.readD(S[q.i].offset,span(q.i,q.j)):Promise.all(Array.from({length:q.j-q.i+1},(_,k)=>X.readD(S[q.i+k].offset,S[q.i+k].size)))});
  /* v648: 裏の準備(pre)は、読んで取っておくだけ */if(pre){if(C.keep){for(let g=0;g<G.length;g++){await xbgYield(pre);const q=G[g],b=await rd(g);for(let k=q.i;k<=q.j;k++){const s=S[k];C.keep.push((q.one?b.subarray(s.offset-S[q.i].offset,s.offset-S[q.i].offset+s.size):b[k-q.i]).slice())}}if(C.keep.length===SL.length)xcAWr(C.au,C.name,C.keep)}return null}
  /* v631: 粒ごとに flush せず、まとめて入れて最後に1回だけ flush。出てきた音は入れた順に数えて元の時刻に戻す */
  const inp=[];let err=null;const outs=[];
  const dec=new AudioDecoder({output:d=>outs.push(d),error:e=>{err=e}});dec.configure(A.cfg);
  try{for(let g=0;g<G.length&&!err;g++){if(xAbort)throw new Error('中止しました');const q=G[g],b=C.d?null:await rd(g);
      for(let k=q.i;k<=q.j;k++){const s=S[k],d=C.d?C.d[ci++]:q.one?b.subarray(s.offset-S[q.i].offset,s.offset-S[q.i].offset+s.size):b[k-q.i];if(C.keep)C.keep.push(d.slice());
        inp.push({t:tt(k),d:du(k),g});dec.decode(new EncodedAudioChunk({type:'key',timestamp:Math.round(tt(k)*1e6),duration:Math.round(du(k)*1e6),data:d}))}
      while(dec.decodeQueueSize>48&&!err)await new Promise(r=>setTimeout(r,2))}
    if(!err)await xTO(dec.flush(),8000)}
  catch(e){outs.forEach(d=>{try{d.close()}catch(_){}});throw e}
  finally{try{dec.close()}catch(_){}}
  if(err){outs.forEach(d=>{try{d.close()}catch(_){}});throw err}
  if(C.keep&&C.keep.length===SL.length)xcAWr(C.au,C.name,C.keep);
  if(outs.length)sr=outs[0].sampleRate||sr;
  const N=Math.max(1,Math.round(D*sr)),GL=Math.round(Lg*sr),HL=Hg*sr;
  const oL=new Float32Array(N+GL),oR=new Float32Array(N+GL),oW=new Float32Array(N+GL),win=new Float32Array(GL);for(let i=0;i<GL;i++)win[i]=0.5-0.5*Math.cos(2*Math.PI*i/GL);
  /* 入力 ii の何サンプル目か(io)を数えながら、出てきた音をその粒の位置に置く */
  let ii=0,io=0;const plen=k=>Math.max(1,Math.round(inp[k].d*sr));
  for(const d of outs){const m=d.numberOfFrames,ch=d.numberOfChannels,x=new Float32Array(m),y=new Float32Array(m);d.copyTo(x,{planeIndex:0,format:'f32-planar'});if(ch>1)d.copyTo(y,{planeIndex:1,format:'f32-planar'});else y.set(x);d.close();
    for(let q=0;q<m;q++){while(ii<inp.length&&io>=plen(ii)){ii++;io=0}if(ii>=inp.length)break;const P=inp[ii],gq=G[P.g],rel=P.t+io/sr-gq.p;io++;
      if(rel<0||rel>=Lg)continue;const gi=Math.floor(rel*sr);if(gi>=GL)continue;const oi=Math.round(gq.n*HL)+gi;if(oi>=oL.length)continue;const w=win[gi];oL[oi]+=x[q]*w;oR[oi]+=y[q]*w;oW[oi]+=w}}
  for(let i=0;i<N;i++){const w=oW[i];if(w>0.1){oL[i]/=w;oR[i]/=w}}
  const ab=new AudioBuffer({length:N,numberOfChannels:2,sampleRate:sr});ab.copyToChannel(oL.subarray(0,N),0);ab.copyToChannel(oR.subarray(0,N),1);return{buf:ab,off:0}}
/* v522: 音程を保ったまま速さを変える(WSOLA)。K=倍率(2=半分の長さ)。40msの窓を半分ずつ重ね、前とつながりの良い位置を±12msで探す */
function tStretch(ab,K){const sr=ab.sampleRate,ch=ab.numberOfChannels,N=ab.length,M=Math.max(1,Math.round(N/K)),W=Math.max(64,Math.round(sr*0.04)),H=W>>1,S=Math.round(sr*0.012),win=new Float32Array(W);
  for(let i=0;i<W;i++)win[i]=0.5-0.5*Math.cos(2*Math.PI*i/W);
  const I=[],O=[];for(let c=0;c<ch;c++){I.push(ab.getChannelData(c));O.push(new Float32Array(M+W))}const nr=new Float32Array(M+W);
  let g=I[0];if(ch>1){g=new Float32Array(N);for(let i=0;i<N;i++)g[i]=(I[0][i]+I[1][i])*0.5}
  let prev=-1;for(let op=0;op<M;op+=H){const ip=Math.round(op*K);let best=ip;
    if(prev>=0){const ref=prev+H,lo=Math.max(0,ip-S),hi=Math.min(N-W,ip+S);let bc=-Infinity;
      /* v631: 探し方を2段に(粗く8つおき→その周り±8を1つおき)。前は全部を2つおきに調べていて、4倍速の音で重かった。合わせる精度は前より細かい */
      const cor=(p,st)=>{let c=0;for(let i=0;i<W;i+=st){const a=ref+i;if(a>=N)break;c+=g[a]*g[p+i]}return c};
      for(let p=lo;p<=hi;p+=8){const c=cor(p,8);if(c>bc){bc=c;best=p}}
      const f0=Math.max(lo,best-8),f1=Math.min(hi,best+8);bc=-Infinity;for(let p=f0;p<=f1;p++){const c=cor(p,4);if(c>bc){bc=c;best=p}}}
    best=Math.max(0,Math.min(N-1,best));
    for(let c=0;c<ch;c++){const a=I[c],d=O[c];for(let i=0;i<W&&best+i<N;i++)d[op+i]+=a[best+i]*win[i]}
    for(let i=0;i<W;i++)nr[op+i]+=win[i];prev=best}
  const out=new AudioBuffer({length:M,numberOfChannels:ch,sampleRate:sr});
  for(let c=0;c<ch;c++){const d=O[c];for(let i=0;i<M;i++){const w=nr[i];if(w>1e-3)d[i]/=w}out.copyToChannel(d.subarray(0,M),c)}return out}
/* 書き出す範囲の音を A〜B だけ作る */
async function xAudWin(ex,A,B,XR){
  const ctx=new OfflineAudioContext(2,Math.max(1,Math.round((B-A)*XSR)),XSR),mg=ctx.createGain();mg.connect(ctx.destination);const FD=0.012;
  for(let k=0;k<ex.length;k++){const {s,sa,sb}=ex[k];if(!s.clip||sb<=A||sa>=B)continue;
    const K=_M.spdOf(s),ga=Math.max(A,sa),gb=Math.min(B,sb),c0=s.start+(ga-sa)*K,c1=s.start+(gb-sa)*K;
    /* v628: 101倍以上の早送りは音なし(本編もライト版も)。元の音を何十倍分も読んで縮めるのが重い */if(K>=101)continue;
    let r=K>=8?(XAS='早送り '+K+'倍',await xAudSp(await xOpen(s.clip),c0,c1,K,xcCK(s.clip))):await xAud(await xOpen(s.clip),c0,c1,xcCK(s.clip));if(!r)continue;/* v522: 速度。音程を保ったまま長さを変える */if(K!==1&&K<8)r={buf:tStretch(r.buf,K),off:r.off/K};
    const src=ctx.createBufferSource();src.buffer=r.buf;const g=ctx.createGain(),P=g.gain;src.connect(g);g.connect(mg);
    const pv=ex[k-1],nx=ex[k+1];
    const contP=!!(pv&&pv.s.clip===s.clip&&Math.abs(pv.s.end-s.start)<1e-3&&_M.spdOf(pv.s)===K),contN=!!(nx&&nx.s.clip===s.clip&&Math.abs(nx.s.start-s.end)<1e-3&&_M.spdOf(nx.s)===K);
    /* つなぎ目は動画の音だけ0.012秒で絞る(プツッと鳴らないように) */
    P.setValueAtTime(1,0);
    if(!contP&&ga<=sa+1e-6){P.setValueAtTime(0,ga-A);P.linearRampToValueAtTime(1,ga-A+FD)}
    if(!contN&&gb>=sb-1e-6){P.setValueAtTime(1,Math.max(0,gb-A-FD));P.linearRampToValueAtTime(0,gb-A)}
    /* v361: 動画の音の調整(音量・ミュート・フェード・ノーマライズ・声の強調・ノイズ除去) */{const ia=_M.segs.indexOf(s);if(s.fx&&s.fx.a||_M.tltV()!==1||ia>=0&&(_M.segA(_M.segs[_M.visBlk(ia)[0]]).fi||_M.segA(_M.segs[_M.visBlk(ia)[1]]).fo||_M.xdNx(ia))){const ag=ctx.createGain();src.disconnect();_M.audFx(ctx,_M.segA(s),src).connect(ag);ag.connect(g);const n=Math.max(2,Math.ceil((gb-ga)*20));
      for(let j=0;j<=n;j++){const t=ga+(gb-ga)*j/n;ag.gain.setValueAtTime(_M.audG(ia,s.start+(t-sa)*K),Math.max(0,t-A))}}}
    src.start(ga-A,Math.max(0,r.off),gb-ga)}
  /* v670: クロスディゾルブの次の頭の音(曲線どおりに上げる) */for(const r of _M.xdList()){const ga=Math.max(A,r.start),gb=Math.min(B,r.end);if(gb<=ga+1e-4||r.spd>=8)continue;
    const K=r.spd,c0=r.off+(ga-r.start)*K,c1=r.off+(gb-r.start)*K;let q=await xAud(await xOpen(r.clip),c0,c1,xcCK(r.clip));if(!q)continue;if(K!==1)q={buf:tStretch(q.buf,K),off:q.off/K};
    const src=ctx.createBufferSource();src.buffer=q.buf;const ag=ctx.createGain();_M.audFx(ctx,_M.segA(_M.segs[r.i]),src).connect(ag);ag.connect(mg);const n=Math.max(2,Math.ceil((gb-ga)*20)),base=_M.audG(r.i,_M.segs[r.i].start);
    for(let j=0;j<=n;j++){const t=ga+(gb-ga)*j/n;ag.gain.setValueAtTime(base*_M.fcv(r.xdc)((t-r.start)/(r.end-r.start)),Math.max(0,t-A))}src.start(ga-A,Math.max(0,q.off),gb-ga)}
  _M.scheduleNarr(ctx,mg,A,0,1);
  if(window.subTLSeAll)try{window.subTLSeAll(ctx,mg,A,B)}catch(e){}
  if(B>=XR.b-1e-6){const e=B-A;mg.gain.setValueAtTime(1,Math.max(0,e-FD));mg.gain.linearRampToValueAtTime(0,e)}
  XAS=A.toFixed(0)+'秒〜';return await ctx.startRendering()}
/* PV={r,say,p,done,end,w} で書き出しプレビュー(小さい画面) */
/* ===== v646: 直した所だけ書き出し直す(書き出しの使い回し) =====
   2秒(キーフレームの間)ごとに、描いた内容から「指紋」を作る。前回の書き出しと指紋が同じ所は、前に圧縮したデータをそのまま使う(画質は同じ・圧縮しない分だけ速い)。
   指紋 = キャンバスへの描き込みを順に混ぜた値(命令・位置・その時の色や変形などの状態・使った画像やキャンバスの中身)。
   元動画のコマは「どのファイルの何秒のコマか」で表す(指紋を作る時は読み込み・デコードしない)。
   元動画の絵を読み戻して使う描き方(1点ずつの色の調整・モザイクの丸など)が入ったコマは使い回さない。
   データはスマホの中(OPFS)に、最後の書き出しの分だけ置く。設定の[直した所だけ書き出し直す]で止められる */
const XC={on:false,RB:false,err:0,nk:0};
const XCF=new Float64Array(1),XCU=new Uint32Array(XCF.buffer),XH=new Int32Array(2);let XD=null;/* 混ぜた値は型付き配列に置く(普通の変数だと1回ごとに数の入れ物が作られて遅い) */
/* 2本の32ビットの混ぜ方(合わせて64ビット) */
function xh(x){x|=0;let a=XH[0],b=XH[1],k=Math.imul(x,0xcc9e2d51);k=(k<<15)|(k>>>17);a^=Math.imul(k,0x1b873593);a=(a<<13)|(a>>>19);a=(Math.imul(a,5)+0xe6546b64)|0;
  b=Math.imul(b^x,0x2c1b3c6d);b^=b>>>15;b=Math.imul(b,0x297a2d39);b^=b>>>15;XH[0]=a;XH[1]=b}
function xhN(v){XCF[0]=v;xh(XCU[0]);xh(XCU[1])}
function xhU(u){let a=XH[0],b=XH[1];for(let i=0;i<u.length;i++){const x=u[i]|0;let k=Math.imul(x,0xcc9e2d51);k=(k<<15)|(k>>>17);a^=Math.imul(k,0x1b873593);a=(a<<13)|(a>>>19);a=(Math.imul(a,5)+0xe6546b64)|0;
  b=Math.imul(b^x,0x2c1b3c6d);b^=b>>>15;b=Math.imul(b,0x297a2d39);b^=b>>>15}XH[0]=a;XH[1]=b}
function xhS(s){const n=s.length;let a=XH[0],b=XH[1];for(let i=-1;i<n;i++){const x=i<0?n+0x3c00:s.charCodeAt(i);let k=Math.imul(x,0xcc9e2d51);k=(k<<15)|(k>>>17);a^=Math.imul(k,0x1b873593);a=(a<<13)|(a>>>19);a=(Math.imul(a,5)+0xe6546b64)|0;
  b=Math.imul(b^x,0x2c1b3c6d);b^=b>>>15;b=Math.imul(b,0x297a2d39);b^=b>>>15}XH[0]=a;XH[1]=b}
function xhV(v){switch(typeof v){case 'number':xh(1);xhN(v);return;case 'string':xh(2);xhS(v);return;case 'boolean':xh(v?3:4);return;case 'undefined':xh(5);return;
  case 'object':if(v===null){xh(6);return}xhO(v);return;default:xh(7);xhS(String(v))}}
let XCc=new WeakMap(),XCm=new WeakMap(),XCg=new WeakMap(),XCft=new Map();const XCi=new WeakMap();
const XID0=0x1d2e3f40,XID1=0x51627384;/* 変形なし(単位行列)の印 */
const XBL0=0x0b1c2d3e,XBL1=0x4f506172;/* 透明(何も描いていない)の印 */
const XCO={};/* 元の関数 */const XCx={ex:[],def:{}};
/* キャンバス1つの記録: k=中身が分かっている a,b=中身の指紋 tn=元動画の絵が入っている uc=中身が分からない(使い回さない)
   ta,tb=変形 ca,cb=切り抜き(0=なし) cx=変形や切り抜きが分からない pa,pb=描いている途中の線 pu=線が分からない st=save の積み重ね ex=最初から追えている */
function xcRc(cv){let R=XCc.get(cv);if(!R){R={cv,k:false,a:0,b:0,tn:false,uc:false,ti:false,ta:XID0,tb:XID1,ca:0,cb:0,cx:false,pa:0,pb:0,pu:true,st:[],ex:false};XCc.set(cv,R)}return R}
function xcClr(R,a,b){R.k=true;R.a=a;R.b=b;R.tn=false;R.uc=false}
function xcRst(R){xcClr(R,XBL0,XBL1);R.ti=true;R.ta=XID0;R.tb=XID1;R.ca=0;R.cb=0;R.cx=false;R.pa=0;R.pb=0;R.pu=false;R.st.length=0;R.ex=true}
function xcR(x){let R=XCm.get(x);if(R)return R;R=xcRc(x.canvas);XCm.set(x,R);if(!R.ti){R.ti=true;xcTI(R,x)}return R}
function xcTI(R,x){const sa=XH[0],sb=XH[1];try{const m=XCO.getTransform.call(x);if(m.a===1&&m.b===0&&m.c===0&&m.d===1&&m.e===0&&m.f===0){R.ta=XID0;R.tb=XID1}
  else{XH[0]=0x6a09e667;XH[1]=0x3c6ef372;xh(15);xhN(m.a);xhN(m.b);xhN(m.c);xhN(m.d);xhN(m.e);xhN(m.f);R.ta=XH[0];R.tb=XH[1]}}catch(e){R.cx=true}finally{XH[0]=sa;XH[1]=sb}}
/* 前から有ったキャンバスの中身は、1回だけ読み戻して指紋にする */
function xcKnow(R){if(R.k)return;R.k=true;R.tn=false;R.uc=false;const sa=XH[0],sb=XH[1],sd=XD;
  try{const cv=R.cv,w=cv.width,h=cv.height;XH[0]=0x243f6a88;XH[1]=0x85a308d3;xh(w);xh(h);
    if(w&&h){const x=cv.getContext('2d');if(!x){R.uc=true;return}const d=XCO.getImageData.call(x,0,0,w,h).data,u=new Uint32Array(d.buffer,d.byteOffset,d.byteLength>>2);xhU(u);XC.nk++}
    R.a=XH[0];R.b=XH[1]}catch(e){R.uc=true}finally{XH[0]=sa;XH[1]=sb;XD=sd}}
/* 画像の中身の指紋(画像は同じ src なら変わらないので1回だけ) */
function xcImg(im){const s=im.currentSrc||im.src||'',sa=XH[0],sb=XH[1];
  if(!im.complete||!im.naturalWidth){XH[0]=7;XH[1]=8;xhS(s);const r=[XH[0],XH[1],0];XH[0]=sa;XH[1]=sb;return r}
  const w=im.naturalWidth,h=im.naturalHeight,c0=XCi.get(im);if(c0&&c0.s===s&&c0.w===w&&c0.h===h)return c0.v;
  let v;try{const c=document.createElement('canvas');XCO.cw.call(c,w);XCO.ch.call(c,h);const x=c.getContext('2d');XCO.drawImage.call(x,im,0,0);
    const d=XCO.getImageData.call(x,0,0,w,h).data,u=new Uint32Array(d.buffer,d.byteOffset,d.byteLength>>2);XH[0]=0x9216d5d9;XH[1]=0x8979fb1b;xh(w);xh(h);xhU(u);v=[XH[0],XH[1],0]}
  catch(e){v=[0,0,1]}finally{XH[0]=sa;XH[1]=sb}
  XCi.set(im,{s,w,h,v});return v}
/* 物の指紋(キャンバス=中身・画像=中身・グラデーション/パターン=作り方)。分からない物は「使い回さない」印 */
function xhO(v){
  if(v instanceof HTMLCanvasElement){const R=xcRc(v);if(!R.k)xcKnow(R);xh(8);xh(R.a);xh(R.b);xh(v.width);xh(v.height);if(XD){if(R.tn)XD.tn=true;if(R.uc)XD.uc=true}return}
  if(v instanceof HTMLImageElement){const t=xcImg(v);xh(9);xh(t[0]);xh(t[1]);if(t[2]&&XD)XD.uc=true;return}
  const gt=XCg.get(v);if(gt){xh(10);xh(gt.a);xh(gt.b);if(XD){if(gt.tn)XD.tn=true;if(gt.uc)XD.uc=true}return}
  if(Array.isArray(v)){xh(11);xh(v.length);for(let i=0;i<v.length;i++)xhV(v[i]);return}
  if(v instanceof ImageData){xh(12);xh(v.width);xh(v.height);const d=v.data,u=new Uint32Array(d.buffer,d.byteOffset,d.byteLength>>2);xhU(u);return}
  if(typeof v.x==='number'&&typeof v.y==='number'&&!(v instanceof Element)){xh(13);xhN(v.x);xhN(v.y);return}
  if(XD)XD.uc=true;xh(14)}
/* 描く時の状態 */
function xhC(x){xhN(x.globalAlpha);xhV(x.globalCompositeOperation);const f=x.filter;xhV(f);if(typeof f==='string'&&f.indexOf('url(')>=0&&XD)XD.uc=true;
  xhN(x.shadowBlur);xhV(x.shadowColor);xhN(x.shadowOffsetX);xhN(x.shadowOffsetY)}
function xhY(s){if(typeof s==='string'){xh(30);xhS(s)}else xhV(s)}
function xhK(x){xhN(x.lineWidth);xhV(x.lineCap);xhV(x.lineJoin);xhN(x.miterLimit);xhN(x.lineDashOffset);const d=x.getLineDash();xh(d.length);for(let i=0;i<d.length;i++)xhN(d[i])}
function xcFt(x,txt){const f=x.font;let M=XCft.get(f);if(M&&M.has(txt))return 1;let ok=1;try{ok=document.fonts&&!document.fonts.check(f,String(txt))?0:1}catch(e){ok=2}if(ok===1){if(!M)XCft.set(f,M=new Set());M.add(txt)}return ok}
function xhT(x,txt){xhV(x.font);xhV(x.textAlign);xhV(x.textBaseline);xhV(x.direction);xhV(x.letterSpacing);xhV(x.wordSpacing);xhV(x.fontKerning);xhV(x.fontStretch);xhV(x.fontVariantCaps);xhV(x.textRendering);xhV(x.lang);xh(xcFt(x,txt))}
function xhI(x){xh(x.imageSmoothingEnabled?1:0);xhV(x.imageSmoothingQuality)}
/* 描き込み1回。kd: 1=塗り 2=線 4=文字 8=画像 16=途中の線を使う / 0=状態を使わない(消す・貼る) */
function xcD(x,op,a,kd){const R=xcR(x);if(XC.RB||R.cx){R.k=true;R.uc=true;return}
  if(kd&&x.globalCompositeOperation==='copy'&&!R.ca&&!R.cb&&!XCx.ex.length){XH[0]=0x2545f491;XH[1]=0x9e3779b9;R.tn=false;R.uc=false}/* 「置き換え」で描く時は前の中身に関係ない */
  else{if(!R.k)xcKnow(R);if(R.uc)return;XH[0]=R.a;XH[1]=R.b}
  XD=R;xh(op);for(let i=0;i<a.length;i++)xhV(a[i]);xh(R.ta);xh(R.tb);xh(R.ca);xh(R.cb);
  if(kd&16){if(R.pu)R.uc=true;else{xh(R.pa);xh(R.pb)}}
  if(kd){xhC(x);if(kd&1)xhY(x.fillStyle);if(kd&2){xhY(x.strokeStyle);xhK(x)}if(kd&4)xhT(x,a[0]);if(kd&8)xhI(x)}
  for(const p of XCx.ex){const v=x[p];xhV(v)}
  R.a=XH[0];R.b=XH[1];R.k=true;XD=null}
const xcCov=(cv,x,y,w,h)=>{x=+x;y=+y;w=+w;h=+h;if(!(isFinite(x)&&isFinite(y)&&isFinite(w)&&isFinite(h)))return false;if(w<0){x+=w;w=-w}if(h<0){y+=h;h=-h}return x<=0&&y<=0&&x+w>=cv.width&&y+h>=cv.height};
const xcPlain=R=>!XC.RB&&!R.cx&&R.ta===XID0&&R.tb===XID1&&!R.ca&&!R.cb&&!XCx.ex.length;
function xcE(x){XC.err++;XD=null;try{const R=xcR(x);R.k=true;R.uc=true;R.cx=true}catch(e){}}
function xcU(x){const R=xcR(x);R.k=true;R.uc=true}
function xcPath(x,op,a){const R=xcR(x);if(R.pu)return;XH[0]=R.pa^0x5851f42d;XH[1]=R.pb^0x4c957f2d;xh(op);for(let i=0;i<a.length;i++)xhV(a[i]);xh(R.ta);xh(R.tb);R.pa=XH[0];R.pb=XH[1]}
function xcTf(x,op,a){const R=xcR(x);XH[0]=R.ta;XH[1]=R.tb;xh(op);for(let i=0;i<a.length;i++)xhN(+a[i]);R.ta=XH[0];R.tb=XH[1]}
function xcSetT(x,a){const R=xcR(x);let v;if(a.length>=6)v=[0,1,2,3,4,5].map(i=>+a[i]);else if(a[0]&&typeof a[0]==='object'){const m=a[0],g=(p,q,d)=>m[p]!=null?+m[p]:m[q]!=null?+m[q]:d;v=[g('a','m11',1),g('b','m12',0),g('c','m21',0),g('d','m22',1),g('e','m41',0),g('f','m42',0)]}else v=[1,0,0,1,0,0];
  if(!v.every(isFinite))return;if(v[0]===1&&v[1]===0&&v[2]===0&&v[3]===1&&v[4]===0&&v[5]===0){R.ta=XID0;R.tb=XID1;return}XH[0]=0x7137449;XH[1]=0x3956c25b;xh(64);v.forEach(xhN);R.ta=XH[0];R.tb=XH[1]}
/* 書き出しの間だけ、キャンバスの描き込みを記録する */
function xcBegin(){if(XC.on)return;const P=CanvasRenderingContext2D.prototype,O=XCO;XCc=new WeakMap();XCm=new WeakMap();XCg=new WeakMap();XCft=new Map();XC.RB=false;XC.err=0;XC.nk=0;XD=null;
  /* 元の関数は1回だけ取っておく(包んだ物を包まないように) */if(!O._ok){for(const k of Object.getOwnPropertyNames(P)){const d=Object.getOwnPropertyDescriptor(P,k);if(typeof d.value==='function'&&k!=='constructor')O[k]=d.value}
    O.addColorStop=CanvasGradient.prototype.addColorStop;O.patT=CanvasPattern.prototype.setTransform;O.dw=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width');O.dh=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'height');O.cw=O.dw.set;O.ch=O.dh.set;O._ok=true}
  const dw=O.dw,dh=O.dh;
  /* 状態の初めの値と、知らない状態(新しいブラウザで増えた物は全部の描き込みに混ぜる) */
  const KN=new Set(['fillStyle','strokeStyle','globalAlpha','globalCompositeOperation','filter','shadowBlur','shadowColor','shadowOffsetX','shadowOffsetY','lineWidth','lineCap','lineJoin','miterLimit','lineDashOffset','font','textAlign','textBaseline','direction','letterSpacing','wordSpacing','fontKerning','fontStretch','fontVariantCaps','textRendering','lang','imageSmoothingEnabled','imageSmoothingQuality']);
  const t=document.createElement('canvas').getContext('2d');XCx.ex=[];XCx.def={};
  for(const k of Object.getOwnPropertyNames(P)){const d=Object.getOwnPropertyDescriptor(P,k);if(!d.set||k==='canvas')continue;XCx.def[k]=t[k];if(!KN.has(k))XCx.ex.push(k)}
  const W=(k,f)=>{if(O[k])P[k]=f};
  const pre=(k,fn)=>W(k,function(...a){if(XC.on)try{fn(this,a)}catch(e){xcE(this)}return O[k].apply(this,a)});
  const post=(k,fn)=>W(k,function(...a){const r=O[k].apply(this,a);if(XC.on)try{fn(this,a,r)}catch(e){xcE(this)}return r});
  pre('fillRect',(x,a)=>{const R=xcR(x);if(xcPlain(R)&&x.globalAlpha===1&&x.globalCompositeOperation==='source-over'&&x.filter==='none'&&xcCov(R.cv,a[0],a[1],a[2],a[3])){const fs=x.fillStyle;
    if(typeof fs==='string'&&fs[0]==='#'){XH[0]=0x7f4a7c15;XH[1]=0x1b873593;xhS(fs);xcClr(R,XH[0],XH[1]);return}}xcD(x,41,a,1)});
  pre('clearRect',(x,a)=>{const R=xcR(x);if(xcPlain(R)&&xcCov(R.cv,a[0],a[1],a[2],a[3])){xcClr(R,XBL0,XBL1);return}xcD(x,40,a,0)});
  pre('strokeRect',(x,a)=>xcD(x,42,a,2));
  pre('fill',(x,a)=>{if(a[0]&&typeof a[0]==='object'){xcU(x);return}xcD(x,43,a,1|16)});
  pre('stroke',(x,a)=>{if(a[0]&&typeof a[0]==='object'){xcU(x);return}xcD(x,44,a,2|16)});
  pre('fillText',(x,a)=>xcD(x,45,a,1|4));pre('strokeText',(x,a)=>xcD(x,46,a,2|4));
  pre('drawImage',(x,a)=>{const s=a[0];if(!(s instanceof HTMLCanvasElement||s instanceof HTMLImageElement)){xcU(x);return}/* 動画・VideoFrame など中身が分からない物(前の中身も読まない) */xcD(x,47,a,8)});
  pre('putImageData',(x,a)=>{const R=xcR(x),im=a[0];if(a.length===3&&im instanceof ImageData&&!XC.RB&&xcCov(R.cv,a[1],a[2],im.width,im.height)){XH[0]=0x3c6ef372;XH[1]=0xa54ff53a;xhO(im);xh(+a[1]);xh(+a[2]);xcClr(R,XH[0],XH[1]);return}xcD(x,48,a,0)});
  pre('drawFocusIfNeeded',x=>xcU(x));
  pre('getImageData',x=>{const R=xcR(x);if(!R.k)xcKnow(R);if(R.tn||R.uc)XC.RB=true});
  pre('beginPath',x=>{const R=xcR(x);R.pu=false;R.pa=0;R.pb=0});
  [['closePath',90],['moveTo',91],['lineTo',92],['quadraticCurveTo',93],['bezierCurveTo',94],['arc',95],['arcTo',96],['ellipse',97],['rect',98],['roundRect',99]].forEach(([k,op])=>pre(k,(x,a)=>xcPath(x,op,a)));
  [['translate',60],['rotate',61],['scale',62],['transform',63]].forEach(([k,op])=>post(k,(x,a)=>xcTf(x,op,a)));
  post('setTransform',(x,a)=>xcSetT(x,a));post('resetTransform',x=>{const R=xcR(x);R.ta=XID0;R.tb=XID1});
  pre('save',x=>{const R=xcR(x);R.st.push([R.ta,R.tb,R.ca,R.cb,R.cx])});
  post('restore',x=>{const R=xcR(x);if(R.st.length){const s=R.st.pop();R.ta=s[0];R.tb=s[1];R.ca=s[2];R.cb=s[3];R.cx=s[4]}else if(!R.ex){xcTI(R,x);R.cx=true}});
  post('reset',x=>xcRst(xcR(x)));
  post('clip',(x,a)=>{const R=xcR(x);if(a[0]&&typeof a[0]==='object'||R.pu){R.cx=true;return}XH[0]=R.ca^0x5bd1e995;XH[1]=R.cb^0x27d4eb2f;xh(70);xh(R.pa);xh(R.pb);xhV(a[0]);R.ca=XH[0]||1;R.cb=XH[1]});
  const gr=(k,op)=>W(k,function(...a){const g=O[k].apply(this,a);if(XC.on&&g)try{XH[0]=0x3243f6a8;XH[1]=0x85a308d3;xh(op);for(const v of a)xhN(+v);XCg.set(g,{a:XH[0],b:XH[1],tn:false,uc:false})}catch(e){XC.err++}return g});
  gr('createLinearGradient',80);gr('createRadialGradient',81);gr('createConicGradient',82);
  W('createPattern',function(...a){const p=O.createPattern.apply(this,a);if(XC.on&&p)try{const T={tn:false,uc:false},sd=XD;XD=T;XH[0]=0x13198a2e;XH[1]=0x3707344;xh(83);xhV(a[0]);xhV(a[1]);XD=sd;XCg.set(p,{a:XH[0],b:XH[1],tn:T.tn,uc:T.uc})}catch(e){XC.err++}return p});
  CanvasGradient.prototype.addColorStop=function(o,c){const r=O.addColorStop.call(this,o,c);if(XC.on){const t=XCg.get(this);if(t){XH[0]=t.a;XH[1]=t.b;xh(84);xhN(+o);xhV(String(c));t.a=XH[0];t.b=XH[1]}}return r};
  CanvasPattern.prototype.setTransform=function(m){const r=O.patT.call(this,m);if(XC.on){const t=XCg.get(this);if(t){XH[0]=t.a;XH[1]=t.b;xh(85);if(m)['a','b','c','d','e','f'].forEach(k=>xhN(+(m[k]!=null?m[k]:NaN)));t.a=XH[0];t.b=XH[1]}}return r};
  /* 大きさを変えると中身も状態も消える */
  Object.defineProperty(HTMLCanvasElement.prototype,'width',{configurable:true,enumerable:dw.enumerable,get:dw.get,set(v){dw.set.call(this,v);if(XC.on)xcRst(xcRc(this))}});
  Object.defineProperty(HTMLCanvasElement.prototype,'height',{configurable:true,enumerable:dh.enumerable,get:dh.get,set(v){dh.set.call(this,v);if(XC.on)xcRst(xcRc(this))}});
  XC.on=true}
function xcEnd(){if(!XC.on)return;XC.on=false;const P=CanvasRenderingContext2D.prototype,O=XCO;
  for(const k of Object.getOwnPropertyNames(P)){const d=Object.getOwnPropertyDescriptor(P,k);if(typeof d.value==='function'&&O[k]&&P[k]!==O[k])P[k]=O[k]}
  CanvasGradient.prototype.addColorStop=O.addColorStop;CanvasPattern.prototype.setTransform=O.patT;
  Object.defineProperty(HTMLCanvasElement.prototype,'width',O.dw);Object.defineProperty(HTMLCanvasElement.prototype,'height',O.dh)}
/* 1コマの始め: 状態を初めの値に戻して消す(前のコマの描き方に左右されないように。普段の描き方は毎回この状態から始まる) */
function xcFrame0(x,W,H){const R=xcR(x);while(R.st.length)x.restore();
  if(R.ca||R.cb||R.cx)x.reset();else{const D=XCx.def;for(const p in D)if(x[p]!==D[p])x[p]=D[p];if(x.getLineDash().length)x.setLineDash([]);x.setTransform(1,0,0,1,0,0);x.beginPath()}
  x.clearRect(0,0,W,H)}
/* 1コマの指紋(使い回せないコマは null) */
function xcSig(x,W,H){/* v648: 記録を止めた後に描いた物は指紋にしない */if(!XC.on)return null;const R=xcR(x);if(XC.RB||R.uc||!R.k||R.cx)return null;XH[0]=R.a;XH[1]=R.b;xh(W);xh(H);return [XH[0],XH[1]]}
/* 元動画のコマの印をキャンバスに付ける(描いた中身の代わり) */
function xcTok(cv,t){const R=xcRc(cv);R.k=true;R.a=t[0];R.b=t[1];R.tn=true;R.uc=false}
const xcCK=c=>String(c&&c.key||'').replace(/#\d+$/,'');
function xcVT(ck,ts,rot,ow,oh){XH[0]=0x452821e6;XH[1]=0x38d01377;xhS(ck);xhN(ts);xh(rot);xh(ow);xh(oh);return [XH[0],XH[1]]}
/* 元動画の t 秒で使うコマの時刻(XVR.frameAt / keyAt と同じ選び方。デコードしない) */
function xcPT(X){if(X._pt)return X._pt;const V=X.V,S=V.S,a=new Float64Array(S.length);for(let i=0;i<S.length;i++)a[i]=Math.round((S[i].cts/V.ts+V.sh)*1e6);a.sort();return X._pt=a}
function xcFrTs(X,t){const a=xcPT(X);if(!a.length)return null;let lo=0,hi=a.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(a[m]/1e6<=t+0.004){r=m;lo=m+1}else hi=m-1}return r<0?a[0]:a[r]}
function xcKeyTs(X,t){const V=X.V,S=V.S;if(!X._ki){X._ki=[];for(let i=0;i<S.length;i++)if(S[i].is_sync)X._ki.push(i)}const KI=X._ki;if(!KI.length)return xcFrTs(X,t);
  let lo=0,hi=KI.length-1,k=0;while(lo<=hi){const m=(lo+hi)>>1;if(S[KI[m]].cts/V.ts+V.sh<=t+1e-4){k=m;lo=m+1}else hi=m-1}const s=S[KI[k]];return Math.round((s.cts/V.ts+V.sh)*1e6)}
/* ---- 保存(OPFS) ---- */
const XCV='xc1';/* 保存の形の版 */
const xcWant=()=>{try{return localStorage.getItem('xcache')!=='0'}catch(e){return true}};
const xcOK=()=>!!(navigator.storage&&navigator.storage.getDirectory&&CanvasRenderingContext2D.prototype.reset&&window.VideoEncoder&&window.FileSystemFileHandle&&FileSystemFileHandle.prototype.createWritable);
const xcHex=(a,b)=>(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');
const xcRetryErr=m=>{const e=new Error(m);e.xcRetry=true;return e};
function xcB64(d){const b=d instanceof Uint8Array?d:ArrayBuffer.isView(d)?new Uint8Array(d.buffer,d.byteOffset,d.byteLength):new Uint8Array(d);let s='';for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s)}
function xcUnB64(s){const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u}
function xcDcJ(dc){const o={codec:dc.codec,w:dc.codedWidth||0,h:dc.codedHeight||0,d:dc.description?xcB64(dc.description):''};const c=dc.colorSpace;if(c)o.cs=[c.primaries||null,c.transfer||null,c.matrix||null,c.fullRange==null?null:!!c.fullRange];
  if(dc.displayAspectWidth)o.aw=dc.displayAspectWidth;if(dc.displayAspectHeight)o.ah=dc.displayAspectHeight;return o}
function xcDcO(o){const d={codec:o.codec,codedWidth:o.w,codedHeight:o.h};if(o.d)d.description=xcUnB64(o.d);if(o.cs){const c={};['primaries','transfer','matrix','fullRange'].forEach((k,i)=>{if(o.cs[i]!=null)c[k]=o.cs[i]});d.colorSpace=c}
  if(o.aw)d.displayAspectWidth=o.aw;if(o.ah)d.displayAspectHeight=o.ah;return d}
function xcGK(vc,XFPS,G,prof){XH[0]=1;XH[1]=2;xhS(XCV);xhS(prof);xhS((document.getElementById('ver')||{}).textContent||'');xhS(navigator.userAgent);
  xhS(JSON.stringify({c:vc.codec,w:vc.width,h:vc.height,b:vc.bitrate,f:vc.framerate,m:vc.bitrateMode||'',hw:vc.hardwareAcceleration||'',av:vc.avc&&vc.avc.format||''}));xh(XFPS);xh(G);return [XH[0],XH[1]]}
function xcName(gk,sig){XH[0]=gk[0];XH[1]=gk[1];xh(sig.length);for(const s of sig){xh(s[0]);xh(s[1])}return 'g'+xcHex(XH[0],XH[1])}
const xcRoot=()=>navigator.storage.getDirectory();
async function xcNames(dir){const n=[];for await(const [k,h] of dir.entries())if(h.kind==='file')n.push(k);return n}
/* 今の圧縮の設定で1コマだけ圧縮して、圧縮の設定(SPS/PPS)を確かめる */
async function xcProbe(vc,W,H){let dc=null;const e=new VideoEncoder({output:(c,m)=>{if(m&&m.decoderConfig&&!dc)dc=m.decoderConfig},error:()=>{}});
  try{e.configure(vc);const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').fillRect(0,0,W,H);const f=new VideoFrame(c,{timestamp:0,duration:Math.round(1e6/(vc.framerate||30))});e.encode(f,{keyFrame:true});f.close();await xTO(e.flush(),6000)}catch(x){}
  finally{try{e.close()}catch(x){}}return dc?JSON.stringify(xcDcJ(dc)):null}
async function xcOpen(o){const {prof,vc,W,H,XFPS,G,need,clips}=o;
  const dir=await (await xcRoot()).getDirectoryHandle('xcache_'+prof,{create:true}),gk=xcGK(vc,XFPS,G,prof),gkh=xcHex(gk[0],gk[1]);
  let meta=null;try{meta=JSON.parse(await (await (await dir.getFileHandle('meta.json')).getFile()).text())}catch(e){}
  const xc={dir,gk,gkh,files:new Set(),used:new Set(),dcJ:null,dims:{},canW:true,doSig:false,clips:new Set(clips),st:{hit:0,miss:0,mis:0,unc:0,wr:0,wb:0,we:0,rd:0,rf:0,nst:0},
    wq:Promise.resolve(),wn:0,wp:new Map(),gm:new Map(),pg:null,inN:0,outN:0,nx:null,hitAny:false,dead:false,err:'',inv:false};
  const names=await xcNames(dir);
  if(!meta||meta.gk!==gkh||meta.v!==1){for(const n of names)try{await dir.removeEntry(n)}catch(e){}}
  else{xc.dims=meta.dims||{};for(const n of names)if(n[0]==='g')xc.files.add(n);
    if(xc.files.size&&meta.dc){const pd=await xcProbe(vc,W,H);if(pd&&pd===JSON.stringify(meta.dc)){xc.dcJ=pd;xc.doSig=(meta.clips||[]).some(k=>xc.clips.has(k))}else{xc.files.clear();xc.inv=true}}else{if(xc.files.size)xc.inv=true;xc.files.clear()}}
  try{const e=await navigator.storage.estimate(),free=(e.quota||0)-(e.usage||0);if(free<need*1.2+(2<<30))xc.canW=false}catch(e){}
  return xc}
async function xcRd(xc,name){const w=xc.wp.get(name);if(w)await w;const f=await (await xc.dir.getFileHandle(name)).getFile(),ab=await f.arrayBuffer();
  if(ab.byteLength<8)throw new Error('短い');const h=new Uint32Array(ab,0,2);if(h[0]!==0x314b4342)throw new Error('形が違う');const n=h[1];if(8+n*16>ab.byteLength)throw new Error('短い');
  const Hd=new Uint32Array(ab,8,n*4);let p=8+n*16;const out=[];for(let i=0;i<n;i++){const len=Hd[i*4+3];if(p+len>ab.byteLength)throw new Error('短い');out.push({t:Hd[i*4]?'key':'delta',k:Hd[i*4+1],d:Hd[i*4+2],b:new Uint8Array(ab,p,len)});p+=len}
  if(p!==ab.byteLength)throw new Error('長さが違う');xc.st.rd+=ab.byteLength;return out}
const xcChk=(ch,n)=>ch.length===n&&ch[0].t==='key'&&ch.every((c,i)=>c.k===i&&Number.isFinite(c.d));
function xcWr(xc,name,ch){xc.wn++;const job=async()=>{if(!xc.canW){xc.files.delete(name);xc.used.delete(name);return}
    try{const n=ch.length,h=new Uint32Array(2+n*4);h[0]=0x314b4342;h[1]=n;let sz=8+n*16;ch.forEach((c,i)=>{h[2+i*4]=c.t==='key'?1:0;h[3+i*4]=c.k;h[4+i*4]=Math.max(0,Math.round(c.d));h[5+i*4]=c.b.byteLength;sz+=c.b.byteLength});
      const fh=await xc.dir.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(new Blob([h,...ch.map(c=>c.b)]));await w.close();xc.st.wr++;xc.st.wb+=sz}
    catch(e){xc.st.we++;xc.canW=false;xc.files.delete(name);xc.used.delete(name);try{await xc.dir.removeEntry(name)}catch(_){}}};
  const p=xc.wq.then(job).finally(()=>{xc.wn--;if(xc.wp.get(name)===p)xc.wp.delete(name)});xc.wq=p;xc.wp.set(name,p)}
/* 2秒分の圧縮データがそろったら保存する(全部のコマの指紋があって、最初がキーフレームの時だけ) */
function xcFin(xc,P){xc.gm.delete(P.gi);if(P.bad||!P.ch||xc.dead)return;const n=P.n;
  if(P.ch.length!==n||P.real.length!==n||P.real.some(s=>!s)||P.ch[0].t!=='key'||P.ch.some((c,i)=>c.k!==i)){xc.st.nst++;return}
  const name=xcName(xc.gk,P.real);if(P.sig&&xcName(xc.gk,P.sig)!==name)xc.st.mis++;
  xc.used.add(name);if(xc.files.has(name)||!xc.canW)return;xc.files.add(name);xcWr(xc,name,P.ch)}
async function xcMeta(xc){if(!xc.dcJ)return;try{const fh=await xc.dir.getFileHandle('meta.json',{create:true}),w=await fh.createWritable();
  await w.write(JSON.stringify({v:1,gk:xc.gkh,dc:JSON.parse(xc.dcJ),dims:xc.dims,clips:[...xc.clips],t:Date.now()}));await w.close()}catch(e){}}
/* 今回使わなかった物を消す(最後の書き出しの分だけ残す) */
async function xcGC(xc){try{const names=await xcNames(xc.dir);for(const n of names)if(n!=='meta.json'&&!xc.used.has(n))try{await xc.dir.removeEntry(n)}catch(e){}}catch(e){}}
async function xcSize(){if(!xcOK())return null;let s=0;try{const r=await xcRoot();for await(const [k,h] of r.entries()){if(h.kind!=='directory'||!/^xcache_/.test(k))continue;for await(const [,f] of h.entries())if(f.kind==='file')try{s+=(await f.getFile()).size}catch(e){}}}catch(e){return null}return s}
async function xcClearAll(){try{const r=await xcRoot();const ns=[];for await(const [k,h] of r.entries())if(h.kind==='directory'&&/^xcache_/.test(k))ns.push(k);for(const k of ns)try{await r.removeEntry(k,{recursive:true})}catch(e){}}catch(e){}}
const xcMB=b=>b>=1<<30?(b/(1<<30)).toFixed(1)+'GB':Math.round(b/1048576)+'MB';
/* ===== v647: 音の使い回し =====
   書き出しで重いのは、元の動画から音を読む所(スマホでは1回の書き出しで数千回読み、1回ごとに時間がかかる)。
   読んだ音のデータ(圧縮されたままのサンプル)を、読み込み1回分(xAud / xAudSp の1回)ずつスマホの中(xcache_aud)に取っておき、
   次の書き出しで同じサンプルを使う時は、元のファイルを読まずにこれを使う。ほどく・速さを変える・混ぜる・圧縮は毎回する
   (=音の作り方は前と同じ。音量やBGMなどを変えても古い音は使わない)。
   名前 = ファイル(名前|大きさ|更新日時)と、使うサンプルの位置・大きさの並び。本番とライト版で共通。最後の2回の書き出しで使った分だけ残す */
let XCA=null;const XCAV='a1';
function xcAKey(ck,S,L){XH[0]=0x61756431;XH[1]=0x0d15ea5e;xhS(XCAV);xhS(ck);xh(L.length);for(let i=0;i<L.length;i++){const s=S[L[i]];xhN(s.offset);xh(s.size)}return 'a'+xcHex(XH[0],XH[1])}
async function xcAOpen(){const dir=await (await xcRoot()).getDirectoryHandle('xcache_aud',{create:true});
  let meta=null;try{meta=JSON.parse(await (await (await dir.getFileHandle('meta.json')).getFile()).text())}catch(e){}
  const ok=!!(meta&&meta.v===1),au={dir,files:new Set(),used:new Set(),prev:new Set(ok&&Array.isArray(meta.last)?meta.last:[]),pend:new Map(),wq:Promise.resolve(),canW:true,st:{h:0,m:0,rf:0,we:0,wb:0,rd:0}};
  for(const n of await xcNames(dir)){if(n==='meta.json')continue;if(ok&&n[0]==='a')au.files.add(n);else try{await dir.removeEntry(n)}catch(e){}}
  try{const e=await navigator.storage.estimate();if((e.quota||0)-(e.usage||0)<(512<<20))au.canW=false}catch(e){}
  return au}
async function xcARd(au,name,S,L){const w=au.pend.get(name);if(w)await w;const n=L.length,ab=await (await (await au.dir.getFileHandle(name)).getFile()).arrayBuffer();
  if(ab.byteLength<8+n*4)throw new Error('短い');const h=new Uint32Array(ab,0,2+n);if(h[0]!==0x31414358||h[1]!==n)throw new Error('形が違う');
  let p=8+n*4;const out=new Array(n);for(let i=0;i<n;i++){const z=h[2+i];if(z!==S[L[i]].size||p+z>ab.byteLength)throw new Error('大きさが違う');out[i]=new Uint8Array(ab,p,z);p+=z}
  if(p!==ab.byteLength)throw new Error('長さが違う');au.st.rd+=ab.byteLength;return out}
function xcAWr(au,name,parts){if(!au.canW)return;au.files.add(name);au.used.add(name);
  const job=async()=>{if(!au.canW){au.files.delete(name);au.used.delete(name);return}
    try{const n=parts.length,h=new Uint32Array(2+n);h[0]=0x31414358;h[1]=n;let sz=8+n*4;for(let i=0;i<n;i++){h[2+i]=parts[i].byteLength;sz+=parts[i].byteLength}
      const w=await (await au.dir.getFileHandle(name,{create:true})).createWritable();await w.write(new Blob([h,...parts]));await w.close();au.st.wb+=sz}
    catch(e){au.st.we++;au.canW=false;au.files.delete(name);au.used.delete(name);try{await au.dir.removeEntry(name)}catch(_){}}};
  const p=au.wq.then(job).finally(()=>{if(au.pend.get(name)===p)au.pend.delete(name)});au.wq=p;au.pend.set(name,p)}
/* 1回分のサンプル(並び L)を、取っておいた物から出す(d)。無い・読めない時は d が無く、読んだ物を keep に集めて後で取っておく(xcAWr) */
async function xcAGet(ck,S,L,pre){const au=pre?pre.au:XCA;if(!au||!ck||!L.length)return {};const name=xcAKey(ck,S,L);
  /* v648: 裏の準備は、有れば読まずに印だけ付ける */if(pre&&au.files.has(name)){au.used.add(name);au.st.h++;return {d:true}}
  if(au.files.has(name)){try{const d=await xcARd(au,name,S,L);au.used.add(name);au.st.h++;return {d}}catch(e){au.st.rf++;au.files.delete(name)}}
  au.st.m++;return {au,name,keep:[]}}
/* 書き出しの終わり: 保存を待って、最後の2回で使わなかった物を消す */
async function xcAEnd(au){try{await au.wq;for(const n of await xcNames(au.dir))if(n!=='meta.json'&&!au.used.has(n)&&!au.prev.has(n))try{await au.dir.removeEntry(n)}catch(e){}
  const w=await (await au.dir.getFileHandle('meta.json',{create:true})).createWritable();await w.write(JSON.stringify({v:1,last:[...au.used],t:Date.now()}));await w.close()}catch(e){}}
/* v646: 使い回しのデータが今の圧縮と合わない時は、使い回さずにもう一度書き出す */
async function exportX(PV){/* v648: 書き出しの間は裏の準備を止める(動いていれば止まるのを待つ) */XBG.hold++;try{await xbgHalt();const r=await exportX0(PV,false);if(r!=='xcRetry')return r;_M.say('前回の分が今の圧縮と合わなかったので、使い回さずに書き出し直します');await xSleep(600);return await exportX0(PV,true)}finally{XBG.hold--;XBG.last=performance.now();xbgShow()}}
async function exportX0(PV,noC,BG){
  /* v648: BG=裏で書き出しておく(画面を止めない・ファイルを作らない・音を作らない。2秒ごとの圧縮データを取っておくだけ) */if(!BG)await xbgHalt();
  if(!_M.segs.length||_M.busy)return false;
  const say0=BG?()=>{}:PV?PV.say:_M.say,sayX=BG?()=>{}:(t,c)=>{say0(t,c);xLock.msg(t)};
  if(!xOK()){if(BG)return 'bg-no';if(PV)return doExport(PV);_M.say('この端末は新しい書き出しに対応していないため、今までの方式で書き出します');return doExport()}
  /* 読めない動画(形式)がある時は今までの方式で書き出す */
  {const XR=PV?PV.r:_M.exRange(!!BG);let o=0;const cs=new Set();for(const q of _M.segs){const d=_M.segD(q);if(q.clip&&o+d>XR.a+1e-4&&o<XR.b-1e-4)cs.add(q.clip);o+=d}
   _M.items.forEach(it=>{if(it.lane===8&&it.end>XR.a&&it.start<XR.b){const c=_M.ovClip(it);if(c)cs.add(c)}});
   try{for(const c of cs)await xOpen(c)}catch(e){if(BG)return 'bg-no';sayX('この動画は新しい書き出しが使えないため、今までの方式で書き出します（'+(e&&e.message||e)+'）');await xSleep(1500);return doExport(PV||undefined)}}
  if(!BG){_M.closeEd();_M.pausePreview();_M.busy=true;xAbort=false;xLock.on()}xS('準備');if(!BG){_M.$('export').disabled=true;if(!PV)_M.resetOut()}sayX('書き出しの準備中…');
  let lastMsg='';const wd=BG?0:setInterval(()=>{if(Date.now()-xAt>6000)xLock.msg(lastMsg+'\n（'+Math.round((Date.now()-xAt)/1000)+'秒止まっています: '+xSt+'）')},1000);
  let wake=null;if(!BG)try{wake=await navigator.wakeLock.request('screen')}catch(e){}
  const vr=new Map(),vo=new Map(),cleanup=()=>{vr.forEach(r=>r.close());vr.clear();vo.forEach(r=>r.close());vo.clear();_M.ovX=null};
  let xc=null,xcNote='',vEnc=null;
  try{
    const S0=xSet(PV?'pv':'main',!!BG),XFPS=S0.fps,H=S0.h,W=XRES.find(r=>r[0]===H)[1];
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
    const fc=document.createElement('canvas'),fg=fc.getContext('2d');
    await Promise.all([...new Set(_M.items.map(o=>o.text))].map(_M.fontFor));
    if(!BG)await Promise.all(_M.items.filter(o=>(o.lane===5||o.lane===6)&&o.akey).map(o=>_M.ensureNar(o.akey)));
    const XR=PV?PV.r:_M.exRange(!!BG),all=Math.max(0.01,XR.b-XR.a);
    /* v648: 裏の準備では字幕を読み直させない(変わっていれば読む)・SEや再生の状態に触らない */
    if(BG){if(window.subTLFonts)try{await window.subTLFonts(_M.segs)}catch(e){}if(BG.stop()){BG.at=BG.f0;return 'bg-stop'}}
    else if(window.subTLPrep){sayX('字幕の準備中…');try{await window.subTLPrep(_M.segs,XR.a)}catch(e){}}
    const xv0=_M.xbgVer,ex=xExOf(XR);
    for(const q of ex)if(q.s.clip)await xOpen(q.s.clip);
    /* 圧縮の設定(使える物を上から順に) */
    const br=S0.br*1e6;let vc=null;const big=W*H>2560*1440&&XFPS>30;
    /* v635: ライト版は「固定ビットレート」を先に試す(スマホでは設定の0.2Mbpsより何倍も大きいファイルになっていた) */
    for(const bm of (xLiteRun&&!BG?['constant','']:[''])){if(vc)break;
    for(const codec of (big?['avc1.640034']:[]).concat(['avc1.640033','avc1.640028','avc1.4d0033','avc1.4d0028','avc1.42e033','avc1.42e028','avc1.42001f'])){const c={codec,width:W,height:H,bitrate:br,framerate:XFPS,avc:{format:'avc'},...(bm?{bitrateMode:bm}:{})};
      /* v628: 小さい画面(360p以下)は専用回路を使わずソフトで圧縮した方が速いことが多い(待ち時間の大半が圧縮だった) */if(H<=360){const c2={...c,hardwareAcceleration:'prefer-software'};const s2=await VideoEncoder.isConfigSupported(c2).catch(()=>({supported:false}));if(s2.supported){vc=c2;break}}
      const s=await VideoEncoder.isConfigSupported(c).catch(()=>({supported:false}));if(s.supported){vc=c;break}}}
    if(!vc)throw new Error('この端末はこの設定('+W+'×'+H+'・'+XFPS+'fps)の圧縮に対応していません。設定を下げてください');
    let ac=null,acod='aac';
    for(const [codec,m] of (BG?[]:[['mp4a.40.2','aac'],['opus','opus']])){const c={codec,sampleRate:XSR,numberOfChannels:2,bitrate:192000};
      const s=await AudioEncoder.isConfigSupported(c).catch(()=>({supported:false}));if(s.supported){ac=c;acod=m;break}}
    if(!ac&&!BG)throw new Error('この端末は音の圧縮に対応していません');
    /* v646: 直した所だけ書き出し直す(前回の圧縮データを2秒ごとに使い回す。本番とライト版で別々に置く) */
    const G=XFPS*2;
    if(!PV&&!noC&&xcWant()){if(!xcOK())xcNote='この端末では使い回しが使えません';else{xS('使い回しの準備');sayX('前回の書き出しを確かめています…');
      try{const cks=new Set(ex.filter(q=>q.s.clip).map(q=>xcCK(q.s.clip)));_M.items.forEach(it=>{if(it.lane===8&&it.end>XR.a&&it.start<XR.b){const c=_M.ovClip(it);if(c)cks.add(xcCK(c))}});
        xc=await xcOpen({prof:xLiteRun&&!BG?'lite':'main',vc,W,H,XFPS,G,need:S0.br*1e6/8*all,clips:[...cks]})}catch(e){xc=null;xcNote='使い回しの準備に失敗しました（'+(e&&e.message||e)+'）'}
      /* v647: 音の使い回し(元の動画から読んだ音のデータ) */if(xc&&!BG)try{xc.au=XCA=await xcAOpen()}catch(e){xc.au=XCA=null}}}
    /* v648: 裏の準備は、保存できる時だけ。前の分が今の圧縮と合わない時は先に消す(後で混ざらないように) */
    if(BG){if(!xc||!xc.canW)return 'bg-no';BG.used=xc.used;if(xc.inv){for(const n of await xcNames(xc.dir))if(n[0]==='g')try{await xc.dir.removeEntry(n)}catch(e){}xc.inv=false}if(BG.stop()){BG.at=BG.f0;return 'bg-stop'}}
    /* MP4 を少しずつ作る(大きな動画でもメモリを使いすぎない) */
    const HM=1<<20,head=new Uint8Array(HM);let headLen=0,cursor=0;const parts=[];
    const onData=(data,pos)=>{let d=data,p=pos;
      if(p<HM){const n=Math.min(d.length,HM-p);head.set(d.subarray(0,n),p);headLen=Math.max(headLen,p+n);d=d.subarray(n);p+=n;if(!d.length){cursor=Math.max(cursor,p);return}}
      if(p!==Math.max(cursor,HM))throw new Error('書き出しの順番が乱れました');parts.push(new Blob([d.slice()]));cursor=p+d.length};
    const mux=BG?null:new Mp4Muxer.Muxer({target:new Mp4Muxer.StreamTarget({onData}),video:{codec:'avc',width:W,height:H,frameRate:XFPS},audio:{codec:acod,numberOfChannels:2,sampleRate:XSR},fastStart:false,firstTimestampBehavior:'offset'});
    let eErr=null;
    let vAny=false;const venc=new VideoEncoder({output:(c,m)=>{try{if(mux)mux.addVideoChunk(c,m);vAny=true}catch(e){eErr=eErr||e}if(xc)try{xcOut(c,m)}catch(e){eErr=eErr||e}},error:e=>eErr=e});venc.configure(vc);vEnc=venc;
    /* v640: 圧縮の順番待ちは「空いた」合図(dequeue)ですぐ続ける。前は2msごとに見に行っていたが、実際は1回4ms以上空き、その間はスマホの圧縮の下ごしらえ(1コマずつ順番に進む)も止まっていた。
       合図が来ない端末では前と同じく2msごとに見る(合図が来ないまま空いたのが3回続いたら切り替える) */
    let eW=null,eEv='ondequeue' in VideoEncoder.prototype,eMiss=0;if(eEv)venc.addEventListener('dequeue',()=>{eMiss=0;if(eW){const w=eW;eW=null;w()}});
    const eWait=()=>new Promise(r=>{eW=r;setTimeout(()=>{if(eW!==r)return;eW=null;if(eEv&&venc.encodeQueueSize<=10&&++eMiss>=3)eEv=false;r()},eEv?50:2)});
    const aenc=BG?null:new AudioEncoder({output:(c,m)=>{try{mux.addAudioChunk(c,m)}catch(e){eErr=eErr||e}},error:e=>eErr=e});if(aenc)aenc.configure(ac);
    const N=Math.max(1,Math.round(all*XFPS));let fi=BG?Math.max(0,Math.min(N,BG.f0)):0;const NE=BG?Math.min(N,BG.f1):N;if(BG){BG.n=N;BG.G=XFPS*2;BG.ly=performance.now()}const t0=performance.now();/* v627: 時間の内訳(音・映像の読み込み・動画2・描画・圧縮待ち) */const PF={a:0,v:0,o:0,d:0,e:0,w:0,s:0,c:0},pn=()=>performance.now();window.__xPF=PF;
    const pfS=()=>{const T=Math.max(1,PF.a+PF.v+PF.o+PF.d+PF.e+PF.w+PF.s+PF.c),f=x=>Math.round(x/T*100)+'%';return '内訳: 音'+f(PF.a)+' 映像の読込'+f(PF.v)+(PF.o>T*0.02?' 動画2'+f(PF.o):'')+' 描画'+f(PF.d)+' 圧縮'+f(PF.e+PF.w)+'（うち待ち'+f(PF.w)+'）'+(PF.s+PF.c>T*0.005?' 指紋'+f(PF.s)+' 使い回し'+f(PF.c):'')};
    const segOf=T=>{for(const q of ex)if(T>=q.sa-1e-9&&T<q.sb-1e-9)return q;return null};let lastF=null,src0=0;const spH=[];XDC.n=0;XRC.n=0;XRC.ms=0;XRC.sum=0;const rdS=()=>' / 読込 '+XRC.n+'回・'+(XRC.ms/1000).toFixed(0)+'秒'+(XRC.n?'・1回'+Math.round(XRC.sum/XRC.n)+'ms':'');
    /* v631: 元動画の大きさ・コマ数と、1コマ作るのに読んだ元のコマ数(多いほど遅い) */const xSrcS=(q,fi)=>{const c=q&&q.s.clip,X=c&&c._x;if(!X)return '';const V=X.V,w=V.t.video.width,h=V.t.video.height,d=V.S.length?(V.S[V.S.length-1].cts-V.S[0].cts)/V.ts:0,f=d>0?Math.round((V.S.length-1)/d):0;return '\n元 '+w+'×'+h+'・'+f+'fps・'+String(V.t.codec).slice(0,4)+'・'+_M.spdOf(q.s)+'倍の所 / 読んだコマ '+(XDC.n/Math.max(1,fi)).toFixed(1)+'枚/1コマ'+rdS()};
    /* v646: 使い回し(指紋を作る・前回の分を入れる・今回の分を保存する) */
    let gS=null,sfc=null,sov=null;
    if(xc){xcBegin();const c=document.createElement('canvas');c.width=W;c.height=H;gS=c.getContext('2d');sfc=document.createElement('canvas');sov=document.createElement('canvas')}
    const xcKill=e=>{if(!xc||xc.dead)return;xc.dead=true;xc.err=String(e&&e.message||e).slice(0,80);xcEnd();_M.ovX=null};
    const xcDm=(c,X)=>xc.dims[xcCK(c)]||[X.V.t.video.width,X.V.t.video.height];
    /* 元動画のコマの代わり(読み込まない。大きさと「どのコマか」の印だけ) */
    const xcPh=(cv,c,X,ts,dm)=>{const rot=X.V.rot,fw=dm[0],fh=dm[1],rw=rot%180?fh:fw,rh=rot%180?fw:fh,k=Math.min(W/rw,H/rh),ow=Math.max(2,Math.round(rw*k)),oh=Math.max(2,Math.round(rh*k));
      if(cv.width!==ow||cv.height!==oh){cv.width=ow;cv.height=oh}cv.videoWidth=ow;cv.videoHeight=oh;xcTok(cv,xcVT(xcCK(c),ts,rot,ow,oh));return cv};
    /* 1コマの指紋(書き出しと同じ描き方で、別のキャンバスに描く) */
    const xcSigF=async fi=>{const T=XR.a+fi/XFPS,q=segOf(T);XC.RB=false;let src=null;
      if(q&&q.s.clip){const c=q.s.clip,X=await xOpen(c),K=_M.spdOf(q.s),ct=Math.min(q.s.end-0.001,q.s.start+(T-q.sa)*K),ts=K>=8||S0.kf?xcKeyTs(X,ct):xcFrTs(X,ct);if(ts==null)return null;src=xcPh(sfc,c,X,ts,xcDm(c,X))}
      const it=_M.ovAt(T);if(it){const c=_M.ovClip(it),X=await xOpen(c),ts=xcFrTs(X,Math.max(0,Math.min(c.d-0.001,(it.off||0)+(T-it.start)*(it.spd||1))));if(ts==null)return null;_M.ovX={it,f:xcPh(sov,c,X,ts,xcDm(c,X))}}else _M.ovX={f:null};
      try{xcFrame0(gS,W,H);_M.drawFrame(gS,W,H,src||{videoWidth:0,videoHeight:0},T);return xcSig(gS,W,H)}finally{_M.ovX=null}};
    const xcSigG=async f0=>{const n=Math.min(G,N-f0),o={f0,n,sig:null,name:null,hit:false,rp:null};if(!xc.doSig||!xc.files.size)return o;
      const s0=pn(),sig=[];try{for(let i=0;i<n;i++){if(BG)await xbgYield(BG);const s=await xcSigF(f0+i);if(!s){xc.st.unc++;return o}sig.push(s)}}finally{PF.s+=pn()-s0}
      o.sig=sig;o.name=xcName(xc.gk,sig);o.hit=xc.files.has(o.name);return o};
    /* 2秒分: 前回と同じなら前の圧縮データを入れて、次の頭のコマ番号を返す(違えば0。そのまま圧縮する) */
    const xcGop=async f0=>{const o=xc.nx&&xc.nx.f0===f0?xc.nx:await xcSigG(f0);xc.nx=null;
      if(o.hit&&BG){xc.used.add(o.name);xc.st.hit++;return f0+o.n}/* 裏: 有る所は読まずに飛ばす */
      if(o.hit){const rp=o.rp||xcRd(xc,o.name);rp.catch(()=>{});
        /* 読み込んでいる間に次の2秒の指紋を作っておく */if(f0+o.n<N){const nx=await xcSigG(f0+o.n);if(nx.hit){nx.rp=xcRd(xc,nx.name);nx.rp.catch(()=>{})}xc.nx=nx}
        let ch=null;try{ch=await rp}catch(e){xc.st.rf++}
        if(ch&&!xcChk(ch,o.n)){ch=null;xc.st.rf++}if(!ch)xc.files.delete(o.name);/* 読めない物は作り直して上書きする */
        if(ch){
          /* 圧縮中のコマを出し切ってから入れる(順番どおりに) */if(xc.inN>xc.outN){xS('映像の圧縮(区切り)');await xTO(venc.flush(),8000);if(eErr)throw eErr;if(xc.inN>xc.outN)throw xcRetryErr('圧縮の区切りで止まりました')}
          if(xc.pg){xcFin(xc,xc.pg);xc.pg=null}
          for(const c of ch){mux.addVideoChunkRaw(c.b,c.t,Math.round((f0+c.k)*1e6/XFPS),c.d,vAny?undefined:{decoderConfig:xcDcO(JSON.parse(xc.dcJ))});vAny=true}
          xc.used.add(o.name);xc.st.hit++;xc.hitAny=true;return f0+o.n}}
      xc.st.miss++;const gi=Math.floor(f0/G);xc.gm.set(gi,{gi,n:o.n,sig:o.sig,real:[]});return 0};
    /* 圧縮して出てきたデータを2秒ごとに集める。圧縮の設定(SPS/PPS)が前回と違えば、使い回した後なら最初から(使い回さずに)やり直す */
    const xcOut=(c,m)=>{xc.outN++;if(m&&m.decoderConfig){const j=JSON.stringify(xcDcJ(m.decoderConfig));if(!xc.dcJ)xc.dcJ=j;else if(j!==xc.dcJ){if(xc.hitAny||BG)throw xcRetryErr('圧縮の設定が前回と違いました');xc.files.clear();xc.dcJ=j}}
      if(xc.dead)return;const k=Math.round(c.timestamp*XFPS/1e6),gi=Math.floor(k/G);let P=xc.pg;
      if(!P||P.gi!==gi){if(P)xcFin(xc,P);P=xc.pg=xc.gm.get(gi)||{gi,bad:1};P.ch=[]}
      if(P.bad)return;const d=new Uint8Array(c.byteLength);c.copyTo(d);P.ch.push({k:k-gi*G,t:c.type,d:c.duration==null?Math.round(1e6/XFPS):c.duration,b:d})};
    /* 進み具合の表示 */
    const upd=q=>{if(BG){if(BG.prog)BG.prog(fi);return}const v=fi/N*100;if(PV)PV.p(v);else _M.$('prog').style.width=v+'%';xLock.bar(v);
      const now=performance.now(),el=(now-t0)/1000,sp=(fi/XFPS)/Math.max(0.1,el);/* v631: 今の速さ(直近3秒)も出す。どこで遅くなるか分かるように */spH.push([now,fi]);while(spH.length>2&&now-spH[1][0]>3000)spH.shift();const sn=spH.length>1?((fi-spH[0][1])/XFPS)/Math.max(0.05,(now-spH[0][0])/1000):sp;
      lastMsg=(PV?'作成中… ':'書き出し中… ')+Math.floor(v)+'%（速さ '+sp.toFixed(1)+'倍・今 '+sn.toFixed(1)+'倍）'+'\n'+pfS()+xSrcS(q,fi)+(xc&&xc.st.hit+xc.st.miss?'\n使い回し '+xc.st.hit+'/'+(xc.st.hit+xc.st.miss)+'（2秒ごと）':'');sayX(lastMsg)};
    /* v635: 次の10秒の音は、今の10秒の映像を作っている間に裏で作っておく(音と映像を同時に進める。前は音を作り終わるまで映像が止まっていた) */
    const audAt=a=>{XAS=a.toFixed(0)+'秒〜';const p=xAudWin(ex,a,Math.min(XR.b,a+XWIN),XR);p.catch(()=>{});return p};let audP=BG?null:audAt(XR.a);
    try{
    for(let A=XR.a;A<XR.b-1e-6;A+=XWIN){const B=Math.min(XR.b,A+XWIN);
      /* 音(10秒ずつ) */
      if(!BG){xS('音の作成('+XAS+')');let _t=pn();const buf=await audP;audP=A+XWIN<XR.b-1e-6?audAt(A+XWIN):null;PF.a+=pn()-_t;const L=buf.length,cL=buf.getChannelData(0),cR=buf.getChannelData(1);
      for(let p=0;p<L;p+=4800){const n=Math.min(4800,L-p),d=new Float32Array(n*2);d.set(cL.subarray(p,p+n),0);d.set(cR.subarray(p,p+n),n);
        const ad=new AudioData({format:'f32-planar',sampleRate:XSR,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round((A-XR.a+p/XSR)*1e6),data:d});aenc.encode(ad);ad.close()}}
      /* 映像(1コマずつ) */
      while(fi<NE){const T=XR.a+fi/XFPS;if(T>=B-1e-9&&B<XR.b-1e-6)break;
        if(eErr)throw eErr;if(xAbort&&!BG)throw new Error('中止しました');if(BG){await xbgYield(BG);if(xc.dead)throw new Error('使い回しが止まりました（'+xc.err+'）')}xS('映像 '+fi+'/'+N+'コマ');
        /* v646: 2秒の頭で、前回と同じなら前の圧縮データを入れて飛ばす */
        if(xc&&!xc.dead&&fi%G===0){const _c=pn(),s0=PF.s;let r=0;try{r=await xcGop(fi)}catch(e){if(e&&(e.xcRetry||e.xbgStop))throw e;xcKill(e)}PF.c+=pn()-_c-(PF.s-s0);if(r){fi=r;upd(null);continue}}
        const q=segOf(T);let src=null;let _v=pn();
        if(q&&q.s.clip){const c=q.s.clip;let r=vr.get(c);if(!r){vr.forEach(x=>x.close());vr.clear();r=new XVR(await xOpen(c));vr.set(c,r)}
          const K=_M.spdOf(q.s),ct=Math.min(q.s.end-0.001,q.s.start+(T-q.sa)*K);const f=K>=8||S0.kf?await r.keyAt(ct,{step:K/XFPS,end:q.s.end-0.001}):await r.frameAt(ct);
          /* v631: 前のコマと同じ絵なら描き直さない(ライト版の等速は同じキーフレームが続く) */if(f&&f===lastF&&fc.width&&src0){src=fc}else if(f){lastF=f;src0=1;const rot=r.X.V.rot,fw=f.displayWidth,fh=f.displayHeight,rw=rot%180?fh:fw,rh=rot%180?fw:fh,k=Math.min(W/rw,H/rh);
            const ow=Math.max(2,Math.round(rw*k)),oh=Math.max(2,Math.round(rh*k));if(fc.width!==ow||fc.height!==oh){fc.width=ow;fc.height=oh}
            fg.save();fg.translate(ow/2,oh/2);fg.rotate(rot*Math.PI/180);const dw=(rot%180?oh:ow),dh=(rot%180?ow:oh);fg.drawImage(f,-dw/2,-dh/2,dw,dh);fg.restore();
            fc.videoWidth=ow;fc.videoHeight=oh;if(xc&&!xc.dead){const ck=xcCK(c);xcTok(fc,xcVT(ck,f.timestamp,rot,ow,oh));xc.dims[ck]=[fw,fh]}src=fc}}
        PF.v+=pn()-_v;_v=pn();_M.ovX=await _M.ovXFrame(vo,T,W,H);if(xc&&!xc.dead&&_M.ovX.f){const ck=xcCK(_M.ovX.c);xcTok(_M.ovC,xcVT(ck,_M.ovX.ts,_M.ovX.rot,_M.ovC.width,_M.ovC.height));xc.dims[ck]=[_M.ovX.fw,_M.ovX.fh]}PF.o+=pn()-_v;_v=pn();
        if(xc&&!xc.dead){XC.RB=false;xcFrame0(g,W,H)}_M.drawFrame(g,W,H,src||{videoWidth:0,videoHeight:0},T);if(xc&&!xc.dead){const P=xc.gm.get(Math.floor(fi/G));if(P)P.real.push(xcSig(g,W,H))}_M.ovX=null;PF.d+=pn()-_v;_v=pn();
        const vf=new VideoFrame(cv,{timestamp:Math.round(fi*1e6/XFPS),duration:Math.round(1e6/XFPS)});venc.encode(vf,{keyFrame:fi%(XFPS*2)===0});vf.close();fi++;if(xc)xc.inN++;
        PF.e+=pn()-_v;_v=pn();{const w0=Date.now();while(venc.encodeQueueSize>10){if(Date.now()-w0>8000)throw new Error('映像の圧縮が止まりました('+fi+'コマ目)');await eWait();if(BG&&BG.stop())break}}PF.w+=pn()-_v;if(xc&&xc.wn>3)await xc.wq;
        if(fi%10===0)upd(q)}
    }
    }catch(e){if(!(BG&&e&&e.xbgStop))throw e;
      /* 裏: 触られたので止める。描き終わった2秒分だけ出し切って取っておく(途中の2秒分は捨てる) */
      xcEnd();cleanup();try{await xTO(venc.flush(),3000)}catch(_){}try{venc.close()}catch(_){}if(xc.pg&&!xc.dead){xcFin(xc,xc.pg);xc.pg=null}await xc.wq;if(!xc.dead)await xcMeta(xc);BG.at=fi;return 'bg-stop'}
    cleanup();lastMsg='仕上げ中…';sayX(lastMsg);xS('映像の圧縮(最後)');await xTO(venc.flush(),8000);xS('音の圧縮(最後)');if(aenc)await xTO(aenc.flush(),8000);if(eErr)throw eErr;
    /* v646: 最後の2秒分を保存して、今回使わなかった前の分を消す */
    let xcInf='';if(xc){if(xc.pg&&!xc.dead){xcFin(xc,xc.pg);xc.pg=null}xS('使い回しの保存');await xc.wq;if(!xc.dead){await xcMeta(xc);if(!BG)xcGC(xc)}if(BG){try{venc.close()}catch(e){}return 'bg-done'}const Au=xc.au;if(Au){XCA=null;await xcAEnd(Au)}const AS=Au?Au.st:{h:0,m:0,rf:0,we:0,wb:0,rd:0};
      const S=xc.st,tot=S.hit+S.miss;xcInf='\n使い回し '+S.hit+'/'+tot+'（2秒ごと）'+(AS.h+AS.m?'・音 '+AS.h+'/'+(AS.h+AS.m):'')+(AS.rf?'・音の読めなかった所 '+AS.rf:'')+(AS.we?'・音の保存の失敗 '+AS.we:'')+(S.nst?'・使えない所 '+S.nst:'')+(S.mis?'・指紋ちがい '+S.mis:'')+(S.rf?'・読めなかった所 '+S.rf:'')+(S.we?'・保存の失敗 '+S.we:'')+(xc.canW?'・保存 '+xcMB(S.wb+S.rd+AS.wb+AS.rd):'・空きが少ないので保存していません')+(xc.dead?'・途中で使い回しを止めました（'+xc.err+'）':'')+(XC.err?'・記録の失敗 '+XC.err:'')}
    else if(xcNote)xcInf='\n'+xcNote;
    /* v648: 本番の書き出しで全部そろったので、裏の準備は済み */if(!PV&&!xLiteRun&&xc&&!xc.dead&&xc.canW&&_M.xbgVer===xv0)xbgMark(xv0);
    try{venc.close()}catch(e){}try{aenc.close()}catch(e){}xS('MP4にまとめる');mux.finalize();
    const blob=new Blob([head.subarray(0,Math.min(HM,Math.max(headLen,0))),...parts],{type:'video/mp4'});
    const sec=(performance.now()-t0)/1000,inf=W+'×'+H+'・'+S0.br+'Mbps・'+XFPS+'fps / '+sec.toFixed(1)+'秒（速さ '+(all/Math.max(0.1,sec)).toFixed(1)+'倍）・'+(blob.size/1048576).toFixed(1)+'MB'+(vc.hardwareAcceleration==='prefer-software'?'・ソフト圧縮':'')+(vc.bitrateMode==='constant'?'・固定ビットレート':'')+'\n'+pfS()+rdS()+xcInf;
    if(PV){PV.done(blob,inf);return true}
    _M.outBlob=blob;_M.outExt='mp4';_M.outLite=!!xLiteRun;{const sm=_M.$('saveMsg');if(sm)sm.textContent=''}
    const r=_M.$('result');r.src=URL.createObjectURL(_M.outBlob);r.hidden=false;_M.$('save').hidden=!dl;_M.$('prog').style.width='100%';
    _M.say('できました（'+inf+'）','ok');return true;
  }catch(err){cleanup();xcEnd();if(BG){XBG.lastErr=String(err&&err.message||err).slice(0,120);/* 前の分が今の圧縮と合わない: 全部消して次は最初から */if(err&&err.xcRetry&&xc)try{for(const n of await xcNames(xc.dir))try{await xc.dir.removeEntry(n)}catch(e){}}catch(e){}return 'bg-err'}XCA=null;if(err&&err.xcRetry){/* v646: 前回の分は消して、使い回さずにやり直す */try{if(xc)for(const n of await xcNames(xc.dir))try{await xc.dir.removeEntry(n)}catch(e){}}catch(e){}return 'xcRetry'}sayX('失敗:'+(err&&err.message||err),'err');return null}
  finally{xcEnd();_M.ovX=null;try{if(vEnc&&vEnc.state!=='closed')vEnc.close()}catch(e){}if(BG)cleanup();else{XCA=null;clearInterval(wd);xLock.off();_M.busy=false;if(PV&&PV.end)PV.end();_M.$('export').disabled=!_M.segs.length;try{wake&&wake.release()}catch(e){}}}
}
/* ===== v648: 編集中に裏で書き出しておく =====
   手を止めて4秒たったら、書き出し(exportX0 と同じ描き方・同じ圧縮)を裏で少しずつ進めて、2秒ごとの圧縮データを「使い回し」の所に取っておく。
   本番の書き出しはそれを使い回すので速い(画質・音は同じ)。元の動画から音を読む所も先に読んでおく(ほどく・混ぜる・圧縮は本番で毎回)。
   触る・再生する・画面が消える・書き出しを始める と、すぐ止める(描いている途中の2秒分は捨てる・読み込みの器は閉じる)。8msごとに画面の処理に順番を譲る(固まらない)。
   再生位置の辺りから順に進め、最後まで行ったら頭に戻る。電池が20%未満で充電していない時・字幕ページが処理中の時は動かない。
   正しさは本番の書き出しの指紋で決まる(裏で作った物が今の内容と違えば使わない)ので、ここでの「変わったか」の判断が外れても、出来る動画は変わらない */
const XBG={run:null,stop:false,hold:0,last:performance.now(),down:false,cyc:null,prev:null,nextT:0,err:0,lastErr:'',el:null,bat:null,n:0,fg:false};
const xbgStopErr=()=>{const e=new Error('裏の準備を止めました');e.xbgStop=true;return e};
/* 順番を譲る(使えれば「後回しでよい仕事」として。画面の処理が先に動く) */
/* v650: 画面が消えている間(アプリで続けている時)は、後回しにされないよう MessageChannel の方を使う */const xYield=()=>!document.hidden&&window.scheduler&&typeof scheduler.postTask==='function'?scheduler.postTask(()=>{},{priority:'background'}):new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r()};c.port2.postMessage(0)});
async function xbgYield(B){if(B.stop())throw xbgStopErr();if(performance.now()-B.ly<8)return;await xYield();B.ly=performance.now();if(B.stop())throw xbgStopErr()}
/* v740: 裏で書き出しておく処理は、いったん止めておく(⚙設定の「書き出し」でオンにした時だけ動く。キーは xbgOn) */const xbgWant=()=>{try{return localStorage.getItem('xbgOn')==='1'}catch(e){return false}};
const xbgStopQ=()=>XBG.stop||XBG.hold>0||_M.busy||_M.playing||document.hidden&&(!XBG.fg||!xbgBatOK())||!!(window.subBusy&&window.subBusy());
async function xbgHalt(){if(!XBG.run)return;XBG.stop=true;try{await XBG.run}catch(e){}}

const xbgKey=()=>{const S=xSet('main',true),R=_M.exRange(true);return S.h+'|'+S.br+'|'+S.fps+'|'+(+R.a).toFixed(3)+'|'+(+R.b).toFixed(3)};
/* 書き出す範囲に入る区間(書き出しと裏の準備で同じ物を使う) */
function xExOf(XR){const ex=[];let o=0;for(const s of _M.segs){const d=_M.segD(s),sa=o,sb=o+d;o+=d;if(sb<=XR.a+1e-4||sa>=XR.b-1e-4)continue;ex.push({s,sa,sb})}return ex}
/* 本番の書き出しで全部そろった時は、裏の準備も済み */
function xbgMark(ver){XBG.cyc={key:xbgKey(),ver,N:0,G:0,nG:0,start:0,pos:0,wrap:true,adone:true,ap:1,vdone:true,done:true,used:new Set(),nd:0,gc:true};xbgShow()}
const xbgDoneG=(c,p)=>c.wrap?(c.nG-c.start)+p:p-c.start;
/* 右下の小さな表示 */
const xbgPct=c=>Math.max(0,Math.min(99,Math.floor(((c.adone?1:c.ap||0)*0.05+Math.max(0,c.nd||0)/Math.max(1,c.nG)*0.95)*100)));
function xbgShow(){const c=XBG.cyc;let t='';
  if(c&&!XBG.hold&&xbgWant()&&xcWant()){if(c.done)t='書き出しの準備OK';else if(XBG.run||c.nd||c.ap)t='書き出しの準備 '+xbgPct(c)+'%'}
  let el=XBG.el;if(!t){if(el&&!el.hidden)el.hidden=true;return}
  if(!el){el=XBG.el=document.createElement('div');el.id='xbgSt';el.style.cssText='position:fixed;right:40px;bottom:4px;font:10px/1 sans-serif;color:var(--muted);opacity:.75;pointer-events:none;z-index:99';document.body.appendChild(el)}
  if(el.hidden)el.hidden=false;if(el.textContent!==t)el.textContent=t}
/* 触った・動かした・打った・画面が消えた → 止める(手が止まって4秒たつまで始めない) */


const xbgBatOK=()=>{const b=XBG.bat;return !b||b.charging||!(b.level<0.2)};
/* v650: アプリ(箱)で、画面が消えた時・他のアプリの間も準備を続けてよいか(まだ済んでいない・待ち時間中でない・電池が足りる) */
const xbgHidOK=()=>{const A=window.BakuApp,c=XBG.cyc;return !!(A&&A.bgStart&&A.bgStop)&&xbgWant()&&xcWant()&&!!_M.restored&&_M.segs.length>0&&!_M.busy&&!_M.playing&&!XBG.hold&&performance.now()>=XBG.nextT&&xbgBatOK()&&xOK()&&xcOK()&&!(c&&c.done&&c.ver===_M.xbgVer&&c.key===xbgKey())};
/* v650: 「処理中」の通知に出す文。裏で準備している間だけ(済んだ・続けられない時は空=通知を消す) */

function xbgFgOn(){const A=window.BakuApp;try{A.bgStart(window.xbgFgMsg()||'書き出しの準備中');window._bgOn=true}catch(e){}}
/* 音: 元の動画から読む所だけ先に読んで取っておく(書き出しの音と同じ区切り・同じ名前) */
async function xbgAud(c,XR,stop){let au=null;try{au=await xcAOpen()}catch(e){return 'done'}if(!au.canW)return 'done';
  const pre={au,ly:0,stop},ex=xExOf(XR),T=Math.max(0.01,XR.b-XR.a);
  try{for(let A=XR.a;A<XR.b-1e-6;A+=XWIN){const B=Math.min(XR.b,A+XWIN);
      for(let k=0;k<ex.length;k++){const {s,sa,sb}=ex[k];if(!s.clip||sb<=A||sa>=B)continue;
        const K=_M.spdOf(s),ga=Math.max(A,sa),gb=Math.min(B,sb),c0=s.start+(ga-sa)*K,c1=s.start+(gb-sa)*K;if(K>=101)continue;
        await xbgYield(pre);const X=await xOpen(s.clip);if(K>=8)await xAudSp(X,c0,c1,K,xcCK(s.clip),pre);else await xAud(X,c0,c1,xcCK(s.clip),pre)}
      c.ap=Math.min(1,(B-XR.a)/T);xbgShow()}}
  catch(e){await au.wq;if(e&&e.xbgStop)return 'stop';XBG.lastErr='音: '+String(e&&e.message||e).slice(0,100);return 'skip'}
  await xcAEnd(au);return 'done'}
/* 1回分: 続きから進める(止められたら、そこまでで終わる) */
async function xbgRun(){
  const S=xSet('main',true),fps=S.fps,G=fps*2,R=_M.exRange(true),N=Math.max(1,Math.round(Math.max(0.01,R.b-R.a)*fps)),nG=Math.ceil(N/G),key=xbgKey();
  let c=XBG.cyc,old=null;
  if(!c||c.key!==key||c.ver!==_M.xbgVer||c.N!==N||c.G!==G){old=c||XBG.prev;XBG.prev=null;const f=Math.max(0,Math.min(N-1,Math.round(((+_M.gt||0)-R.a)*fps))),s=Math.max(0,Math.min(nG-1,Math.floor(f/G)));
    c=XBG.cyc={key,ver:_M.xbgVer,N,G,nG,start:s,pos:s,wrap:false,adone:false,ap:0,vdone:false,done:false,used:new Set(),nd:0,gc:false}}
  const stop=()=>xbgStopQ()||c.ver!==_M.xbgVer||XBG.cyc!==c;
  xbgShow();
  /* 何度も直して古い分がたまった時(今の長さの1.5倍より多い)は、前の準備で確かめた分だけ残して消す(スマホの中を使いすぎないように) */
  if(old&&old.used&&old.used.size&&old.key===key)try{const dir=await (await xcRoot()).getDirectoryHandle('xcache_main'),ns=(await xcNames(dir)).filter(n=>n[0]==='g');
    if(ns.length>nG*1.5+10)for(const n of ns){if(stop())return;if(!old.used.has(n))try{await dir.removeEntry(n)}catch(e){}}}catch(e){}
  if(!c.adone){const r=await xbgAud(c,R,stop);if(r==='stop')return;c.adone=true;c.ap=1;xbgShow()}
  /* 映像: 2秒ごと。最後まで行ったら頭から、始めた所まで */
  while(!c.vdone){if(stop())return;
    const f0=c.pos*G,f1=c.wrap?Math.min(N,c.start*G):N;
    if(f0>=f1){if(!c.wrap&&c.start>0){c.wrap=true;c.pos=0;continue}c.vdone=true;break}
    const B={f0,f1,n:0,G:0,ly:0,at:f0,used:null,stop,prog:fi=>{c.nd=xbgDoneG(c,Math.floor(fi/G));xbgShow()}};
    const r=await exportX0(null,false,B);
    if(B.used)for(const n of B.used)c.used.add(n);
    if(XBG.cyc!==c)return;
    if(B.n&&B.n!==N){XBG.cyc=null;return}/* 長さが変わった */
    if(r==='bg-done'){c.pos=Math.ceil(f1/G);c.nd=xbgDoneG(c,c.pos);XBG.err=0;continue}
    if(r==='bg-stop'){c.pos=Math.max(c.pos,Math.floor(B.at/G));c.nd=xbgDoneG(c,c.pos);return}
    /* 使えない・失敗した時は、しばらく待ってから */
    if(r!=='bg-no'&&r!==false)XBG.err++;XBG.nextT=performance.now()+(r===false?5e3:r==='bg-no'?120e3:Math.min(600e3,30e3*2**Math.min(5,XBG.err-1)));return}
  /* 今の内容で使わない古い分を消す(最後まで確かめた時だけ) */
  if(!c.gc){try{const dir=await (await xcRoot()).getDirectoryHandle('xcache_main');for(const n of await xcNames(dir)){if(stop())return;if(n[0]==='g'&&!c.used.has(n))try{await dir.removeEntry(n)}catch(e){}}}catch(e){}c.gc=true}
  c.done=true;XBG.err=0;xbgShow()}
/* 1秒ごと: 手が止まって4秒たったら始める */
function xbgTick(){const c=XBG.cyc;
  if(c&&!XBG.run&&!XBG.hold&&(c.ver!==_M.xbgVer||c.key!==xbgKey())){XBG.prev=c;XBG.cyc=null}
  xbgShow();
  if(XBG.run||XBG.hold||XBG.down||!xbgWant()||!xcWant()||xbgStopQ()||!_M.restored||!_M.segs.length)return;
  const now=performance.now();if(now-XBG.last<4000||now<XBG.nextT||!xbgBatOK()||!xOK()||!xcOK())return;
  if(XBG.cyc&&XBG.cyc.done)return;
  XBG.n++;
  XBG.run=xbgRun().catch(e=>{XBG.lastErr=String(e&&e.message||e).slice(0,120);XBG.err++;XBG.nextT=performance.now()+Math.min(600e3,30e3*2**Math.min(5,XBG.err-1))}).finally(()=>{XBG.run=null;XBG.stop=false;xbgShow()})}


/* 保存 */
let dl=null;

/* v635: 保存の名前と保存先(保存ボタン長押しで設定)。名前の型に使える物: {作品名}{番号}{日付}{時刻}{コーナー} */
const exPatDef={main:'{作品名}_ver{番号}',lite:'{作品名}_ライト_ver{番号}'};
const exPat=k=>{try{const v=localStorage.getItem('exName_'+k);if(v&&v.trim())return v.trim()}catch(e){}return exPatDef[k]};
const exFill=(pat,n)=>{const d=new Date(),p=x=>String(x).padStart(2,'0');return pat.replace(/\{作品名\}/g,(_M.curProj&&_M.curProj.name)||'無題').replace(/\{日付\}/g,''+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())).replace(/\{時刻\}/g,p(d.getHours())+p(d.getMinutes())).replace(/\{コーナー\}/g,(_M.exTag||'').replace(/^_/,'')).replace(/\{番号\}/g,n==null?'#':String(n))};
const exSafe=s=>s.replace(/[\\/:*?"<>|\r\n]+/g,'_').replace(/^[\s.]+|[\s.]+$/g,'')||'無題';
const exNext=k=>{const pat=exPat(k),key='exVer|'+exSafe(exFill(pat,null));let n=1;try{n=(+localStorage.getItem(key)||0)+1;
    /* v633 で保存した番号の続きから */if(n===1&&pat===exPatDef[k])n=(+localStorage.getItem('exVer|'+exSafe(((_M.curProj&&_M.curProj.name)||'無題')+(k==='lite'?'_ライト':'')))||0)+1}catch(e){}
  return{n,key,name:exSafe(exFill(pat,n))}};
const exDir=k=>{const A=window.BakuApp;try{return A&&A.saveDirName?A.saveDirName(k)||'':''}catch(e){return ''}};
/* v635: 保存中はボタンに「保存中… ○%」・二度押ししても二重に保存しない・結果はボタンのすぐ下にも出す(上の文は動画の上で見えないことがある) */
let svBusy=false;
const svLbl=()=>{const b=_M.$('save');if(b)b.innerHTML='スマホに保存<br><small style="font-size:11px;opacity:.8">（長押しで保存先・名前の設定）</small>'};
const svNote=(t,c)=>{let e=_M.$('saveMsg');if(!e){const b=_M.$('save');if(!b)return;e=document.createElement('p');e.id='saveMsg';e.className='msg';e.style.marginTop='4px';b.after(e)}
  e.textContent=t||'';e.className='msg'+(c?' '+c:'');if(t)try{e.scrollIntoView({block:'nearest'})}catch(x){}};

/* v635: 保存ボタン長押し=保存の設定。保存先(通常の書き出し・ライト版で別)とファイル名の型 */
function xSaveDlg(after){const A=window.BakuApp,can=!!(A&&A.pickSaveDir),w=document.createElement('div');w.className='cdlg';w.id='saveDlg';const c=document.createElement('div');
  const h=document.createElement('p');h.textContent='保存の設定';c.appendChild(h);
  const defDir='標準（ギャラリーの「爆速YouTuber」）';let last=null;const ins={};
  for(const [k,lab] of [['main','通常の書き出し'],['lite','ライト版']]){
    const b=document.createElement('div');b.style.cssText='border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:8px;margin:8px 0';
    const t=document.createElement('div');t.style.cssText='font-weight:bold;margin-bottom:4px';t.textContent=lab;b.appendChild(t);
    const d=document.createElement('div');d.style.cssText='font-size:13px;margin:4px 0;word-break:break-all';const dn=document.createElement('span');dn.id='sdN_'+k;dn.textContent=exDir(k)||defDir;d.append('保存先: ',dn);b.appendChild(d);
    if(can){const r=document.createElement('div');r.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px';
      const pk=document.createElement('button');pk.textContent='フォルダを選ぶ';pk.onclick=()=>{try{A.pickSaveDir(k)}catch(e){_M.say('フォルダを選べません','err')}};
      const df=document.createElement('button');df.className='no';df.textContent='標準に戻す';df.onclick=()=>{try{A.clearSaveDir(k)}catch(e){}dn.textContent=defDir};
      r.append(pk,df);b.appendChild(r)}
    const nl=document.createElement('div');nl.style.cssText='font-size:13px;margin:8px 0 2px';nl.textContent='ファイル名';b.appendChild(nl);
    const inp=document.createElement('input');inp.type='text';inp.id='sdP_'+k;inp.value=exPat(k);inp.style.cssText='width:100%;box-sizing:border-box';inp.onfocus=()=>{last=inp};b.appendChild(inp);ins[k]=inp;
    const ex=document.createElement('div');ex.style.cssText='font-size:12px;opacity:.75;margin-top:2px;word-break:break-all';b.appendChild(ex);
    inp._upd=()=>{ex.textContent='例: '+exSafe(exFill(inp.value.trim()||exPatDef[k],exNext(k).n))+'.mp4'};inp.oninput=inp._upd;inp._upd();
    c.appendChild(b)}
  if(!can){const n=document.createElement('p');n.style.cssText='font-size:12px;opacity:.75;margin:4px 0';n.textContent=A&&A.saveBegin?'保存先を選ぶには、アプリを新しくしてください。':'ブラウザでは「ダウンロード」に保存されます。保存先はアプリ版で選べます。';c.appendChild(n)}
  const tk=document.createElement('div');tk.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:6px 0';
  for(const t of ['作品名','番号','日付','時刻','コーナー']){const b=document.createElement('button');b.textContent=t;b.style.cssText='flex:1 1 auto;padding:6px 8px;font-size:13px';
    b.onclick=()=>{const i=last||ins.main,v='{'+t+'}',a0=i.selectionStart==null?i.value.length:i.selectionStart,a1=i.selectionEnd==null?a0:i.selectionEnd;i.value=i.value.slice(0,a0)+v+i.value.slice(a1);i.focus();try{i.setSelectionRange(a0+v.length,a0+v.length)}catch(e){}i._upd()};tk.appendChild(b)}
  const tn=document.createElement('p');tn.style.cssText='font-size:12px;opacity:.75;margin:2px 0 8px';tn.textContent='ファイル名の入れたい所を押してから、上のボタンで入れられます。{番号}は保存するたびに1つ増えます。空にすると初期の名前に戻ります。';
  c.append(tk,tn);
  const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px';
  const no=document.createElement('button');no.className='no';no.textContent='やめる';no.onclick=()=>w.remove();
  const ok=document.createElement('button');ok.className='primary';ok.textContent='保存';ok.onclick=()=>{const _s=_M.lsSnap();for(const k in ins){const v=ins[k].value.trim();try{if(!v||v===exPatDef[k])localStorage.removeItem('exName_'+k);else localStorage.setItem('exName_'+k,v)}catch(e){}}_M.lsToast(_s);w.remove();after&&after()};
  row.append(no,ok);c.appendChild(row);w.appendChild(c);document.body.appendChild(w)}
/* v635: 箱でフォルダを選び終わった時に呼ばれる */


/* 元の場所で動く文(本体が _export.$run() で呼ぶ) */
function $run(){
try{const q=localStorage.getItem('exq');if(q)_M.$('exq').value=q}catch(e){}
_M.$('exq').onchange=()=>{try{localStorage.setItem('exq',_M.$('exq').value)}catch(e){}};
_M.$('export').onclick=()=>exportX();
setTimeout(()=>{const b=_M.$('xLite');if(!b)return;xLP(b,'lite',()=>{b.innerHTML='確認用ライト版の書き出し<br><small style="font-size:11px;opacity:.8">'+xLiteLab(xLiteCur())+'（長押しで設定）</small>'});
  b.addEventListener('click',async()=>{if(_M.busy)return;xLiteRun=true;try{await exportX()}finally{xLiteRun=false}})},0);
setTimeout(()=>{_M.$('exq').style.display='none';xLP(_M.$('export'),'main',()=>{_M.$('export').innerHTML='書き出す<br><small style="font-size:11px;opacity:.8">'+xLab('main')+'（長押しで設定）</small>'})},0);
addEventListener('pointerdown',()=>{xLPeat=false},true);
addEventListener('click',e=>{if(xLPeat){xLPeat=false;e.stopImmediatePropagation();e.preventDefault()}},true);
window.xAudR=xAudR;
window.bakuFrameTimes=async(file,name)=>{
  const {V}=await xReadTracks(file,name);
  if(!V||V.t.fragmented||V.S.length!==V.t.nb_samples)return null;
  const times=Float64Array.from(V.S,s=>s.cts/V.ts+V.sh).sort();
  return times.length&&Number.isFinite(times[times.length-1])?times:null;
};
window.xbgBump=()=>{_M.xbgVer=(_M.xbgVer|0)+1};
{const o={capture:true,passive:true},P=new Set(),poke=()=>{XBG.last=performance.now();if(XBG.run){XBG.stop=true;/* 描き込みの記録はすぐ止める(画面の描き込みを遅くしない。止めた後に描いた2秒分は使わない) */xcEnd()}};
  addEventListener('pointerdown',e=>{if(e.isPrimary)P.clear();P.add(e.pointerId);XBG.down=true;poke()},o);
  const up=e=>{P.delete(e.pointerId);XBG.down=P.size>0;poke()};addEventListener('pointerup',up,o);addEventListener('pointercancel',up,o);
  ['pointermove','touchstart','touchmove','touchend','keydown','wheel','input','compositionstart','compositionupdate','focusin','scroll'].forEach(t=>addEventListener(t,poke,o));
  document.addEventListener('visibilitychange',()=>{P.clear();XBG.down=false;
    /* v650: アプリ(箱)なら、画面を消した時・他のアプリを使っている間も続ける。Android は裏に回ったすぐ後(5秒以内)でないと「処理中」の通知(画面が消えても止まらない仕組み)を始めさせないので、ここで始める */
    if(document.hidden&&xbgHidOK()){XBG.fg=true;XBG.last=Math.min(XBG.last,performance.now()-3000);/* 1秒ほどで始める */xbgFgOn();return}
    XBG.fg=false;poke()})}
try{if(navigator.getBattery)navigator.getBattery().then(b=>{XBG.bat=b}).catch(()=>{})}catch(e){}
window.xbgFgMsg=()=>{if(!XBG.fg)return '';if(!document.hidden||!XBG.run&&!xbgHidOK()){XBG.fg=false;return ''}const c=XBG.cyc;return '書き出しの準備中 '+(c&&!c.done?xbgPct(c):0)+'%'};
setInterval(xbgTick,1000);
(async()=>{try{dl=window.claude&&await window.claude.use('downloads')}catch(e){dl=null}
  /* v347: Claudeの外でも保存できるように。アプリ(箱)の中=ギャラリー/ダウンロードへ、Chrome=ダウンロード */
  if(!dl)dl={save:async({filename,data,kind,onp})=>{const A=window.BakuApp;
    /* v635: 箱が新しければ、通常/ライト版ごとに選んだフォルダへ(saveBegin2。選んでいなければ今まで通りギャラリー)。
       base64 はブラウザの FileReader で作り(手で作るより速い)、次の分を先に読んでおく。進み具合を onp に渡す。
       途中で失敗したら書きかけを消す(saveAbort)。戻り値 = フォルダに入れたか(箱の id が d で始まる) */
    if(A&&A.saveBegin){const ty=data.type||'application/octet-stream',id=String(A.saveBegin2?A.saveBegin2(filename,ty,kind||'main'):A.saveBegin(filename,ty)||'');if(!id)throw new Error('保存を始められません');
      try{const CH=3<<20,rd=p=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const t=String(r.result||''),i=t.indexOf(',');res(i<0?'':t.slice(i+1))};r.onerror=()=>rej(r.error||new Error('読めません'));r.readAsDataURL(data.slice(p,Math.min(data.size,p+CH)))});
        let nx=data.size?rd(0):null;
        for(let p=0;p<data.size;p+=CH){const b=await nx;nx=p+CH<data.size?rd(p+CH):null;if(nx)nx.catch(()=>{});
          if(!b||!A.saveChunk(id,b))throw new Error('書き込めません（空き容量を確かめてください）');onp&&onp(Math.min(100,(p+CH)/data.size*100))}
        if(!A.saveEnd(id))throw new Error('保存を終えられません')}
      catch(e){try{A.saveAbort&&A.saveAbort(id)}catch(x){}throw e}
      return{dir:id.charAt(0)==='d'}}
    const a=document.createElement('a'),u=URL.createObjectURL(data);a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);onp&&onp(100);return{dl:true}}}})();
_M.$('save').onclick=async()=>{
  if(svBusy){svNote('保存中です。終わるまでお待ちください');return}
  if(!_M.outBlob||!dl){const t='保存する動画がありません。もう一度書き出してください';_M.say(t,'err');svNote(t,'err');return}
  svBusy=true;const b=_M.$('save'),blob=_M.outBlob,ext=_M.outExt,k=_M.outLite?'lite':'main';
  try{/* v633/v635: 名前は設定の型(初期は「作品名_ver1」、ライト版は「作品名_ライト_ver1」)。保存するたびに{番号}が1つ増える */
    const x=exNext(k),name=x.name+'.'+ext,P=v=>{b.textContent='保存中… '+Math.floor(v)+'%'};P(0);svNote('保存中…（'+(blob.size/1048576).toFixed(1)+'MB）');
    const r=await dl.save({filename:name,data:blob,kind:k,onp:P})||{};try{localStorage.setItem(x.key,String(x.n))}catch(e){}
    const dn=r.dir?exDir(k):'',w=dn||(r.dl?'ダウンロード':window.BakuApp&&window.BakuApp.saveBegin?'ギャラリーの「爆速YouTuber」':''),t='保存しました:'+name+(w?' （保存先: '+w+'）':'');_M.say(t,'ok');svNote(t,'ok')}
  catch(e){const t=e&&e.code==='declined'?'キャンセルしました':'保存できません:'+(e&&e.message||e||'');_M.say(t,'err');svNote(t,'err')}
  finally{svBusy=false;svLbl()}
};
window.bkSaveDir=(k,name)=>{const e=document.getElementById('sdN_'+k);if(name){if(e)e.textContent=name;_M.say('保存先を「'+name+'」にしました（'+(k==='lite'?'ライト版':'通常の書き出し')+'）','ok')}};
setTimeout(()=>{const b=_M.$('save');if(b)xLP(b,'save',()=>{if(!svBusy)svLbl()})},0);
}
return{XBG,XBR,XFP,XRES,XVR,exportX,xAudR,xLP,xLab,xOpen,xbgHalt,xbgShow,$run,get dl(){return dl},set dl(v){dl=v}}};
