/* v1083: 部品分け 本体から切り出し — ページ移動・⚙設定・容量・ホーム画面(tools/extract-part.js で作った)。
   window.BKPages(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKPages=function(_M){
/* ページ移動ボタン(各ページの一番下) */

/* 元の場所で動く文(本体が _pages.$run() で呼ぶ) */
function $run(){
{
  const ex=_M.$('exSec');
  const exOpen=()=>ex.classList.contains('open');
  /* 字幕ページから出る時はカット画面に戻してから移動 */
  const leave4=()=>{if(_M.$('s4').hidden)return false;window.subClose&&window.subClose();return true};
  /* v447: 範囲を選ばずに字幕・ナレーションへ来たら案内して、×でタイムラインへ */
  /* v529: 範囲が無くても、Blockを選んでいればそのBlock全体で開く *//* v533: 範囲選択が無くても、警告なしでそのままページを開く(範囲がある時はその範囲、無ければBlock全体/今の動画) */const needSel=()=>false;
  let chipGo=0,resSR=null;const go={
    /* v673: ホーム画面(プロジェクトの一覧)。v674: 表示は🏠 */'🏠':()=>{leave4();if(exOpen())ex.classList.remove('open');window.homeOpen&&window.homeOpen()},
    'カット':()=>{if(leave4())return;if(exOpen())ex.classList.remove('open');if(!_M.$('s2').hidden)_M.$('back').click()},
    /* v435: タイムラインで範囲を選んでいたら、字幕・ナレーションのページはその範囲だけ(window.subRange) */
    '字幕':async()=>{if(!chipGo)window.subBlk=_M.cview||null;if(needSel())return;/* v804: タイムラインで動画を選んでいない時は、コーナー全体で開く(重いので確認する) *//* v820: 再生ヘッドが動画クリップの上なら、そのクリップ(タイムラインで分割した範囲)だけで開く */let clipR=null;if(!chipGo&&!_M.$('s2').hidden&&!(window.tlSel&&window.tlSel())){try{const L=_M.locate(_M.gt),q=L&&_M.segs[L.i];if(q&&q.clip){/* v833: タイムラインで1つに見えるまとまり(カット画面で切った部分の集まり)全体 */const R=_M.segRun(q),a0=_M.segAt(_M.segs[R[0]]);let d=0;for(let i=R[0];i<=R[1];i++)d+=_M.segD(_M.segs[i]);if(a0>=0&&d>0.05)clipR={a:a0,b:a0+d}}}catch(e){}}
      if(!clipR&&!chipGo&&!_M.$('s2').hidden&&!(window.tlSel&&window.tlSel())&&_M.corners.length){const ci=_M.cview?_M.cIdx(_M.cview):_M.cAt(_M.gt),cc=_M.corners[ci];if(cc){_M.cdlg('コーナー '+cc.name+' 全体を読み込むため重くなります',[['はい',()=>window.goPage('字幕',cc.id)],['いいえ']]);return}}
            window.subRange=window.tlSel&&window.tlSel()||clipR||resSR||subBlkR()||null;if(window.subRange){const P=window.trRange(window.subRange,false);if(!P.c){window.subRange=null}else{if(P.c!==_M.cur){/* v730: Blockの範囲で開く時も範囲を残す(前は選び直した時に消えて、今の動画1本の分だけになっていた=前回の続きで字幕ページが短い) */const R0=window.subRange;if(!_M.$('s4').hidden)window.subClose&&window.subClose();window.subRange=R0;await _M.select(P.c)}_M.pv.pause();window.subOpen&&window.subOpen();return}}
      if(!window.trSrc().length){_M.cdlg('先に残す範囲を作ってください',[['閉じる']]);return}_M.pv.pause();window.subOpen&&window.subOpen()},
    'ナレーション':()=>{if(!chipGo)window.subBlk=_M.cview||null;if(needSel())return;window.subRange=window.tlSel&&window.tlSel()||subBlkR()||null;if(!window.trAll().length){_M.cdlg('先に残す範囲を作ってください',[['閉じる']]);return}_M.pv.pause();window.subOpen&&window.subOpen(false,false,false,'nar')},
    'タイムライン':()=>{leave4();if(exOpen()){ex.classList.remove('open');return}
      if(!_M.$('s1').hidden){if(_M.$('toS2').disabled){_M.cdlg(_M.clips.some(c=>c.pend)?'まだタイムラインに入っていません。\nカット画面の「TLに挿入」を押してください':'先に残す範囲を作ってください',[['閉じる']]);return}_M.$('toS2').click()}},
    '書き出し':()=>{leave4();if(!_M.$('s1').hidden){if(_M.$('toS2').disabled){_M.cdlg(_M.clips.some(c=>c.pend)?'まだタイムラインに入っていません。\nカット画面の「TLに挿入」を押してください':'先に残す範囲を作ってください',[['閉じる']]);return}_M.$('toS2').click()}
      setTimeout(()=>{if(!_M.$('s2').hidden&&_M.s2ExBtn&&!exOpen())_M.s2ExBtn.click()},0)},
    'サムネ':()=>{_M.cdlg('サムネ作成は準備中です',[['閉じる']])},
    '投稿':()=>{leave4();if(exOpen())ex.classList.remove('open');_M.$('s1').hidden=true;_M.$('s2').hidden=true;_M.$('s5').hidden=false;scrollTo(0,0);window.ypOpen&&window.ypOpen()}
  };
  /* v537: 起動後に前回の画面へ(sb=字幕・ナレーションで選んでいたBlock) */
  /* v820: 再開の時は前の範囲(クリップの範囲など)もそのまま */window.goPage=(t,sb,sr)=>{if(!go[t])return;if(t==='字幕'||t==='ナレーション'){window.subBlk=sb||null;resSR=sr&&sr.b>sr.a?sr:null;chipGo=1;try{return go[t]()}finally{chipGo=0;resSR=null}}return go[t]()};
    /* v881: ページ移動=ホーム(灰)・編集(橙: カット/字幕｜ナレ/タイムライン)・仕上げ(青: 書き出し/投稿)の3つの枠。サムネは投稿ページへ */
  const mk=(par,cur)=>{const n=document.createElement('nav');n.className='pgnav';n.setAttribute('aria-label','ページ移動');
    const B=(t,txt)=>{const b=document.createElement('button');b.dataset.p=t;b.textContent=txt;if(t!=='🏠')b.setAttribute('aria-label',t);if(t==='タイムライン')b.className='pgTl';if(t==='🏠'){b.className='pgHome';b.setAttribute('aria-label','ホーム')}if(t===cur)b.setAttribute('aria-current','page');
      b.onclick=()=>{if(t===(par.id==='s4'&&window.subMode&&window.subMode()==='nar'?'ナレーション':cur))return;_M.pausePreview();if(!_M.$('s5').hidden&&t!=='投稿'){_M.$('s5').hidden=true;_M.$('s1').hidden=false}go[t]()};return b};
    const G=(cls,lbl,...kids)=>{const g=document.createElement('div');g.className='pgg '+cls;const l=document.createElement('span');l.className='pgl';l.textContent=lbl;g.appendChild(l);kids.forEach(k=>g.appendChild(k));return g};
    const D=(cls,...kids)=>{const d=document.createElement('div');d.className=cls;kids.forEach(k=>d.appendChild(k));return d};
    n.append(G('pgH','ホーム',B('🏠','🏠')),
      G('pgE','編集',D('pgr',B('カット','カット'),D('pgsp',B('字幕','字幕'),B('ナレーション','ナレ'))),B('タイムライン','🎞️ タイムライン')),
      G('pgF','仕上げ',B('書き出し','書き出し'),B('投稿','投稿')));
    /* v528: カット画面=見出し枠の下／それ以外=一番上 */const hd=par.querySelector(':scope>.topbar2');if(hd)hd.after(n);else par.insertBefore(n,par.firstChild);return n};
  const n4=mk(_M.$('s4'),'字幕');

  /* v529: 字幕・ナレーションページの再生画面の上に Block1・Block2…・全て の帯(タイムラインと同じ見た目)。押すとそのブロック全体を表示して編集。タイムラインで範囲選択があればその部分だけ(従来どおり) */
  window.subBlk=null;
  function subBlkR(){const i=window.subBlk?_M.cIdx(window.subBlk):-1,R=i>=0?_M.cLive():null/* v731: 開き直した直後はcRがまだ無いので、その場で計算(前回の続きで字幕ページが空・短くなっていた) */,r=R&&R[i];return r&&r.b-r.a>0.05?{a:r.a,b:r.b}:null}
  window.subBlkDraw=()=>{const stkw=document.getElementById('t_stk');if(!stkw)return;let bar=document.getElementById('sBlk');
    if(_M.corners.length&&!_M.cR){try{_M.cornerRebase()}catch(e){}}/* v538: 再開直後はまだ計算されていない */
    const on=_M.corners.length>0&&!!_M.cR;
    if(!bar){bar=document.createElement('div');bar.id='sBlk';stkw.insertBefore(bar,stkw.firstChild)}
    bar.hidden=!on;if(!on)return;bar.innerHTML='';const sel=window.subBlk||null,lock=!!(window.tlSel&&window.tlSel());
    const tab=(id,html,i)=>{const b=document.createElement('button');b.innerHTML=html;b.setAttribute('aria-pressed',String(sel===id));
      if(i!=null){b.style.borderColor=_M.ccol(i);b.style.background=sel===id?_M.ccol(i):'color-mix(in srgb,'+_M.ccol(i)+' 28%,var(--bg))'}
      b.onclick=()=>{if(window.subBlk===id)return;window.subBlk=id;chipGo=1;try{(window.subMode&&window.subMode()==='nar'?go['ナレーション']:go['字幕'])()}finally{chipGo=0}setTimeout(window.subBlkDraw,50)};if(i!=null)_M.cnLP(b,i);bar.appendChild(b)};
    _M.corners.forEach((c,i)=>tab(c.id,c.name.replace(/</g,'&lt;'),i));tab(null,'全て',null);
    bar.title=lock?'タイムラインで範囲を選んでいる間は、その範囲だけが出ます':'';}
  new MutationObserver(()=>{if(!_M.$('s4').hidden)window.subBlkDraw()}).observe(_M.$('s4'),{attributes:true,attributeFilter:['hidden']});

  /* v871: 上の「固定」の空きと固定ボタンはやめた(ページは一番上から。下の文字は #t_root の中だけでスクロール) */
  {window.s4PadH=()=>0;const fitRoot=()=>{const root=_M.$('t_root');if(!root||_M.$('s4').hidden)return;root.style.height='';const top=root.getBoundingClientRect().top+scrollY;root.style.height=Math.max(240,innerHeight-top)+'px'};window.s4Fit=fitRoot;
   addEventListener('resize',()=>setTimeout(fitRoot,50));
   new MutationObserver(()=>{if(!_M.$('s4').hidden){fitRoot();setTimeout(fitRoot,300);setTimeout(fitRoot,1200)}}).observe(_M.$('s4'),{attributes:true,attributeFilter:['hidden']})}

  /* v547: 字幕・ナレーションページの「軽量化〜自動生成・再生成…」の範囲を畳める。畳んだ時は▼、開いている時は▲。初期は開く */
  {const stk=_M.$('t_stk'),lt=_M.$('t_lt');if(stk&&lt&&!_M.$('t_fold')){const f=document.createElement('div');f.id='t_fold';const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','軽量化・自動生成の欄を畳む');/* v714: 「字幕」↔「動画」は1つのボタン(押す度に切り替わる・オフは無し・最初は字幕)。右に🧲(マグネット) */
    const MO={adj:['字幕','字幕調整：長押しスワイプ=その側を削除／長押し離す=削除して隣を伸ばす／🧲オンでつなぎ目に引っ付く'],vcut:['動画','動画カット：タップ=分割／長押し左右スワイプ=その側を削除／長押し離す=削除']};
    const vb=document.createElement('button');vb.type='button';vb.id='t_mode';vb.className='on';
    const ap=(m,say)=>{window.adjMode=m==='adj';window.vcutMode=m==='vcut';vb.textContent=MO[m][0];vb.dataset.m=m;const fc=_M.$('t_frameCut');if(fc)fc.hidden=!window.vcutMode;vb.setAttribute('aria-label','今は'+MO[m][0]+'。押すと切り替え');
      _M.$('t_tx')&&_M.$('t_tx').classList.toggle('adj',!!window.adjMode);_M.$('t_wf')&&_M.$('t_wf').classList.toggle('vcut',!!window.vcutMode);(window.adjDraw||(()=>{}))();if(say)(window.adjSt||(()=>{}))(MO[m][1])};
    vb.onclick=()=>{ap(window.adjMode?'vcut':'adj',true);if(window.vcutMode)window.subFrameSnap?.()};ap('adj',false);
    /* v785: ✂️=カットのオン/オフ。オンの間だけ、長押しで削除できる(オフの時はつなぎ目のスライドだけ) */
    window.cutOn=false;const cb=document.createElement('button');cb.type='button';cb.id='t_cut';cb.textContent='✂️';
    const cs0=()=>{cb.classList.toggle('on',!!window.cutOn);cb.setAttribute('aria-pressed',String(!!window.cutOn));cb.setAttribute('aria-label','カット'+(window.cutOn?'オン':'オフ'))};cs0();
    cb.onclick=()=>{window.cutOn=!window.cutOn;cs0();(window.adjDraw||(()=>{}))();(window.adjSt||(()=>{}))(window.cutOn?'✂️カットオン：長押しスワイプ=その側を削除／長押し離す=削除':'✂️カットオフ')};
    window.__cutBtn=cb;
    const frameCut=document.createElement('button');frameCut.type='button';frameCut.id='t_frameCut';
    frameCut.textContent='1コマ削除';frameCut.hidden=true;
    frameCut.onclick=()=>window.subFrameCut?.();
    /* v722: 🔗 = グループ化(🧲の左)。押すとアクティブ→字幕クリップを2つ(隣同士)タップでグループ。続けて隣をタップで足せる。もう一度押すと終わり */
    const gb=document.createElement('button');gb.type='button';gb.id='t_grp';gb.textContent='🔗';window.grpMode=false;
    const gs=()=>{gb.classList.toggle('on',!!window.grpMode);gb.setAttribute('aria-pressed',String(!!window.grpMode));gb.setAttribute('aria-label','グループ化'+(window.grpMode?'オン':'オフ'))};gs();
    gb.onclick=()=>{window.grpMode=!window.grpMode;window.grpFirst=null;gs();(window.adjDraw||(()=>{}))();(window.adjSt||(()=>{}))(window.grpMode?'🔗グループ化：字幕クリップを隣同士で2つタップ':'🔗オフ')};
    const ab=document.createElement('button');ab.type='button';ab.id='t_mag';ab.textContent='🧲';
    {let o=true;try{o=localStorage.getItem('magOn')!=='0'}catch(_){}window.magOn=o}
    const ms=()=>{ab.classList.toggle('on',!!window.magOn);ab.setAttribute('aria-pressed',String(!!window.magOn));ab.setAttribute('aria-label','マグネット'+(window.magOn?'オン':'オフ'))};ms();
    ab.onclick=()=>{window.magOn=!window.magOn;try{localStorage.setItem('magOn',window.magOn?'1':'0')}catch(_){}ms();(window.adjDraw||(()=>{}))();(window.adjSt||(()=>{}))(window.magOn?'🧲オン：字幕のつなぎ目に引っ付きます':'🧲オフ')};
    /* v733: 空白挿入ボタン(🧲の右)。再生ヘッドの位置に空白字幕(1.2秒の黒い空白)を入れて、すぐ文字の入力画面を開く(元の空白縦機能 addBlank を再利用) */
    const eb=document.createElement('button');eb.type='button';eb.id='t_blank';eb.setAttribute('aria-label','空白を挿入');eb.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" style="transform:rotate(90deg)" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="13" height="7" x="8" y="3" rx="1"/><path d="m2 9 3 3-3 3"/><rect width="13" height="7" x="8" y="14" rx="1"/></svg>';
    eb.onclick=()=>{/* v734: ボタンは別のscriptにあるので、字幕ページ側が出す window.subAddBlank を呼ぶ */if(window.subAddBlank)window.subAddBlank()};
    /* v749: ⏸一時停止(空白文字の右)。再生ヘッドの位置で映像を止めて、その分だけ後ろを押し出す */const pzb=document.createElement('button');pzb.type='button';pzb.id='t_pause';pzb.textContent='🧊';pzb.setAttribute('aria-label','フリーズ(映像を止める)を入れる');/* v750: ⏸一時停止→🧊フリーズ */pzb.onclick=()=>{if(window.subPause)window.subPause()};
    /* v738: 👁 = 再生画面の上のボタン(タップの場所の表示)を隠す/出す。表示中=斜線あり(押すと隠れる)・非表示=斜線なし。▲(畳む)は1段下の控えめな見出しに */
    const pl0=document.getElementById('t_pl'),hb=document.createElement('button');hb.type='button';hb.id='t_hideB';
    const EYE='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',EY1=EYE+'<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>',EY0=EYE+'<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>';
    const hs=()=>{const h=!!(pl0&&pl0.classList.contains('tzH'));hb.innerHTML=h?EY1:EY0;hb.setAttribute('aria-pressed',String(h));hb.setAttribute('aria-label',h?'画面上のボタンを表示する':'画面上のボタンを隠す')};
    try{if(pl0&&localStorage.getItem('tzH')==='1')pl0.classList.add('tzH')}catch(_){}hs();
    window.btnLayOpen=_M.btnLayOpen;hb.onclick=()=>{if(!pl0)return;/* v804: タップ=画面のボタンを表示/非表示(長押し=表示の窓) */pl0.classList.toggle('tzH');try{localStorage.setItem('tzH',pl0.classList.contains('tzH')?'1':'0')}catch(_){}hs()};
    if(pl0)new MutationObserver(hs).observe(pl0,{attributes:true,attributeFilter:['class']});
    f.appendChild(vb);f.appendChild(window.__cutBtn);f.appendChild(gb);f.appendChild(ab);/* v766: ⧉一括変更。v767: 上の段(機能の切り替え)へ。オンの間、1つの字幕の見た目の変更が、この字幕ページの「変更済みでない字幕」全部に入る */{const bk=document.createElement('button');bk.type='button';bk.id='t_bulk';bk.textContent='⧉';window.bulkMode=false;const bs=()=>{bk.classList.toggle('on',!!window.bulkMode);bk.setAttribute('aria-pressed',String(!!window.bulkMode));bk.setAttribute('aria-label','一括変更'+(window.bulkMode?'オン':'オフ'))};bs();bk.onclick=()=>{window.bulkMode=!window.bulkMode;bs();(window.adjDraw||(()=>{}))();(window.adjSt||(()=>{}))(window.bulkMode?'⧉一括変更オン：光っている字幕(変更済みでないもの)が一緒に変わります':'⧉一括変更オフ')};f.insertBefore(bk,ab);/* v777: ⧉は範囲選択と統合。押すと変更済みでない字幕が全部選ばれた状態(処理は字幕ページ側の window.subRngSet) */bk.onclick=()=>{if(window.subRngSet)window.subRngSet(!window.subRng)}}f.appendChild(hb);{const u=_M.$('t_bU'),y=_M.$('t_bY');if(u)f.appendChild(u);if(y)f.appendChild(y)}/* v716: ↺⟳は同じ1列の右 */lt.before(f,frameCut);/* v745: 2段目=ショートカット列(一番左に空白文字・右端に＋登録)。あふれたら横スライド(右端を薄く) */{const sr=document.createElement('div');sr.id='t_scR';/* v879: 空白文字の左に＋。選んでいる列の再生ヘッドの位置に、3秒の「サンプルテキスト」を入れる */{const pl=document.createElement('button');pl.type='button';pl.id='t_subAdd';pl.textContent='＋';pl.setAttribute('aria-label','字幕を追加(3秒・サンプルテキスト)');pl.style.cssText='font-size:20px;font-weight:700';pl.onclick=()=>{if(window.subAddSample)window.subAddSample()};sr.appendChild(pl)}sr.appendChild(eb);sr.appendChild(pzb);/* v767: 🧊の右に⎌(v768: ⏮→⎌)(選んだ字幕を生成時/一括変更の時の状態に戻す) */{const rb=document.createElement('button');rb.type='button';rb.id='t_rst0';rb.textContent='⎌';rb.setAttribute('aria-label','選んだ字幕を生成した時の状態に戻す');rb.onclick=()=>{if(window.subReset0)window.subReset0()};sr.appendChild(rb)}lt.before(sr);const fd=()=>{sr.classList.toggle('fade',sr.scrollWidth-sr.clientWidth-sr.scrollLeft>4)};sr.addEventListener('scroll',fd,{passive:true});new ResizeObserver(fd).observe(sr);new MutationObserver(fd).observe(sr,{childList:true});window.scFade=fd;if(window.subScDraw)window.subScDraw();_M.btnLayApply();
      /* v808: 👁の長押し=表示の窓(グリッド・ボタン)。下の段の並びは窓の中から */{let tm=0,held=false;hb.addEventListener('pointerdown',()=>{held=false;clearTimeout(tm);tm=setTimeout(()=>{held=true;try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}if(window.eyeMenu)window.eyeMenu();else _M.btnLayOpen()},450)});['pointerup','pointercancel','pointerleave'].forEach(t=>hb.addEventListener(t,()=>clearTimeout(tm)));hb.addEventListener('contextmenu',e=>e.preventDefault());const oc=hb.onclick;hb.onclick=e=>{if(held){held=false;return}oc&&oc(e)}}}const fr=document.createElement('div');fr.id='t_foldB';fr.appendChild(b);lt.before(fr);
    const set=o=>{_M.$('s4').classList.toggle('fold',!o);b.textContent=(o?'▲':'▼')+' 字幕生成・その他設定';b.setAttribute('aria-expanded',String(o))};set(true);window.s4FoldOpen=()=>set(true);window.s4FoldSet=set;b.onclick=()=>set(_M.$('s4').classList.contains('fold'));
    new MutationObserver(()=>{const open=!_M.$('s4').hidden;document.documentElement.classList.toggle('s4open',open);if(open)set(true)}).observe(_M.$('s4'),{attributes:true,attributeFilter:['hidden']})}}
  mk(_M.$('s1'),'カット');mk(_M.$('s5'),'投稿');const n2=mk(_M.$('s2'),'タイムライン');mk(ex,'書き出し');
  new MutationObserver(()=>{if(_M.$('s2').firstElementChild!==n2)_M.$('s2').insertBefore(n2,_M.$('s2').firstChild)}).observe(_M.$('s2'),{childList:true});
  /* v256: テンプレート編集はタイムラインと字幕ページの一番下(ページ移動の上) *//* v294: テンプレート編集は⚙設定へ移動 */

  /* v287: 字幕ページの「タイムラインに入れる」= 今の動画(残す範囲と、字幕ページで入れた空白)を1つのブロックとして、タイムラインの再生位置の近くの切れ目に移す。
     字幕・SEは元動画の時間で持っているので一緒に動く。修正は今まで通り字幕ページで */
  {const own=C=>q=>q.clip?q.clip===C:q.bk&&q.bo===C.key;
   const bar=document.createElement('div');bar.id='insBar';bar.hidden=true;
   bar.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:9000;background:#222;color:#fff;border-radius:12px;padding:10px;box-shadow:0 2px 12px #0009;font-size:14px';
   bar.innerHTML='<div style="margin-bottom:8px">入れたい所に再生位置（赤い線）を合わせて「ここに入れる」</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="no" id="insNo">やめる</button><button class="primary" id="insOk">ここに入れる</button></div>';
   document.body.appendChild(bar);let insC=null,insCn=null;
   const end=()=>{insC=null;insCn=null;bar.hidden=true};
   _M.$('insNo').onclick=end;
   _M.$('insOk').onclick=()=>{const C=insC,insCn0=insCn;end();if(!C)return;const f=own(C),blk=_M.segs.filter(f),rest=_M.segs.filter(q=>!f(q));if(!blk.length)return;
     _M.pausePreview();let k=-1,bd=1e9;const okI=i=>!insCn0||(rest[i]&&rest[i].cn===insCn0)||(rest[i-1]&&rest[i-1].cn===insCn0);
     for(let i=0;i<=rest.length;i++){if(!okI(i))continue;const p=i<rest.length?_M.segAt(rest[i]):_M.total(),d=Math.abs(p-_M.gt);if(d<bd-1e-6){bd=d;k=i}}
     if(k<0)k=rest.length;
     if(insCn0)blk.forEach(q=>q.cn=insCn0);else{const nb=rest[k-1]||rest[k];if(nb&&_M.corners.length)blk.forEach(q=>q.cn=nb.cn)}
     _M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();_M.segs=rest.slice(0,k).concat(blk,rest.slice(k));_M.segMan=true;
     _M.cornerSync();_M.resetOut();_M.renderLanes();_M.renderSegs();try{window.subTLDirty&&window.subTLDirty()}catch(_){}
     _M.seekGlobal(_M.segAt(blk[0])+0.01);_M.flashSel('入れました（'+_M.num(C)+'）')};
   const b=document.createElement('button');b.textContent='タイムラインに入れる';b.id='insGo';b.style.cssText='grid-column:1/-1;min-height:40px';
   const goTL=(C,cn)=>{insCn=cn;document.querySelectorAll('#s4 video').forEach(v=>{try{v.pause()}catch(e){}});go['タイムライン']();
     let n=0;const w=()=>{if(_M.$('s2').hidden){if(++n<40)setTimeout(w,50);return}insC=C;bar.hidden=false;/* v897: タイムライン・再生画面・再生の列だけ触れる */window.gdHole&&gdHole(bar,{holes:()=>window.gdVid().concat([_M.$('tlSec')],[...document.querySelectorAll('#s2:not([hidden]) .tlhead')]),close:end});
       if(cn){_M.cornerPick(cn);const r=_M.viewR();_M.seekGlobal(r.a+0.01)}else try{_M.seekGlobal(_M.segAt(_M.segs.find(own(C)))+0.01)}catch(_){}};setTimeout(w,0)};
   /* v288: コーナーがある時は、どのコーナーに入れるか聞く */
   b.onclick=()=>{const C=_M.cur;if(!C||!_M.segs.some(own(C))){_M.cdlg('先に残す範囲を作ってください',[['閉じる']]);return}
     if(!_M.corners.length){goTL(C,null);return}
     _M.cdlg('どのコーナーに入れますか?',_M.corners.map((c,i)=>[(i+1)+' '+c.name,()=>goTL(C,c.id)]).concat([['やめる']]))};
   /* v288: 書き出しプレビュー = 今の動画のブロックだけを、本番の書き出しと同じ処理で超低画質(320x180)に書き出して見る。かかる時間は動画の長さと同じ */
   const pb=document.createElement('button');pb.id='pvGo';_M.xLP(pb,'pv',()=>{pb.innerHTML='書き出しプレビュー<br><small style="font-size:10px;opacity:.75">'+_M.xLab('pv')+'（長押しで設定）</small>'});
   b.style.gridColumn='span 3';pb.style.cssText='grid-column:span 3;min-height:40px';
   const ov=document.createElement('div');ov.id='pvOv';ov.hidden=true;ov.style.cssText='position:fixed;inset:0;z-index:9001;background:#000d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;color:#fff';
   ov.innerHTML='<div id="pvMsg" style="font-size:15px;text-align:center;white-space:pre-wrap"></div><div style="width:100%;max-width:420px;height:8px;background:#444;border-radius:4px;overflow:hidden"><i id="pvBar" style="display:block;height:100%;width:0;background:#ff8c1a"></i></div><video id="pvV" controls playsinline hidden style="width:100%;max-width:640px;background:#000"></video><button id="pvX" class="no" hidden style="min-width:140px">閉じる</button>';
   document.body.appendChild(ov);
   _M.$('pvX').onclick=()=>{const v=_M.$('pvV');try{v.pause()}catch(e){}if(v.src)URL.revokeObjectURL(v.src);v.removeAttribute('src');ov.hidden=true};
   pb.onclick=async()=>{const C=_M.cur,f=C&&own(C),bl=f?_M.segs.filter(f):[];if(!bl.length){_M.cdlg('先に残す範囲を作ってください',[['閉じる']]);return}
     if(_M.busy){_M.cdlg('書き出し中です。終わってから押してください',[['閉じる']]);return}
     document.querySelectorAll('#s4 video').forEach(v=>{try{v.pause()}catch(e){}});
     const a=_M.segAt(bl[0]),z=_M.segAt(bl[bl.length-1])+_M.segD(bl[bl.length-1]);
     const v=_M.$('pvV');v.hidden=true;_M.$('pvX').hidden=true;_M.$('pvBar').style.width='0';ov.hidden=false;
     const m0='書き出しプレビューを作成中…\n本番と同じ書き出し処理です（長さ '+_M.fmtS(z-a)+'）';_M.$('pvMsg').textContent=m0;
     const ok=await _M.exportX({r:{a,b:z},say:t=>{_M.$('pvMsg').textContent=/^書き出し中/.test(t)?m0:t},p:x=>{_M.$('pvBar').style.width=x+'%'},
       done:(bl,inf)=>{v.src=URL.createObjectURL(bl);v.hidden=false;_M.$('pvMsg').textContent='できました\n'+(inf||'');_M.$('pvBar').style.width='100%';try{v.play()}catch(e){}}});
     _M.$('pvX').hidden=false;if(ok===false){_M.$('pvMsg').textContent='作れませんでした'}};
   /* v530: 字幕・ナレーションページは、この2つを一番下の箱へ(カット画面のページ移動と同じ見た目) */{const bot=document.createElement('div');bot.id='s4Bot';/* v838: 「タイムラインに入れる」は無くした(字幕は作った・変えた時点でタイムラインに入る) */pb.style.gridColumn='1/-1';bot.append(pb);_M.$('t_root').appendChild(bot);new MutationObserver(()=>{if(_M.$('t_root').lastElementChild!==bot)_M.$('t_root').appendChild(bot)}).observe(_M.$('t_root'),{childList:true})}}
  /* v482: Claude の APIキー(この端末だけに保存)とモデル。英語字幕で使う */
  {const MD={opus:['claude-opus-5-5','最上位 Opus'],sonnet:['claude-sonnet-5-5','標準 Sonnet'],haiku:['claude-haiku-5-5','軽量 Haiku']},gk=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},sk=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
   const mdl=()=>MD[gk('apiModel')]||MD.opus;window.apiKey=()=>gk('apiKey');window.apiModelName=()=>mdl()[1];
   window.apiBox=()=>{const w=document.createElement('div');w.id='apiBox';w.style.cssText='display:flex;flex-direction:column;gap:6px;padding:8px 2px';
     w.innerHTML='<b style="font-size:14px">ClaudeのAPIキー（英語字幕で使う）</b><input type="password" autocomplete="off" placeholder="sk-ant-…" style="font-size:15px;min-height:40px;padding:0 8px"><div style="display:flex;gap:6px"><button class="no" data-k="s">保存</button><button class="no" data-k="d">削除</button></div><select style="min-height:40px;font-size:15px"></select><small style="color:var(--muted)"></small>';
     const i=w.querySelector('input'),sel=w.querySelector('select'),msg=w.querySelector('small'),show=()=>{const k=gk('apiKey');i.value='';i.placeholder=k?'保存済み(…'+k.slice(-4)+')':'sk-ant-…'};show();
     Object.entries(MD).forEach(([k,[,n]])=>{const o=document.createElement('option');o.value=k;o.textContent='翻訳のモデル: '+n;sel.appendChild(o)});sel.value=MD[gk('apiModel')]?gk('apiModel'):'opus';sel.onchange=()=>sk('apiModel',sel.value);
     w.querySelector('[data-k=s]').onclick=()=>{const v=i.value.trim();if(!v){msg.textContent='キーを貼り付けてから保存してください';return}sk('apiKey',v);show();msg.textContent='保存しました ✓(この端末だけに保存されます)'};
     w.querySelector('[data-k=d]').onclick=()=>{sk('apiKey','');show();msg.textContent='消しました'};return w};
{/* v483: 英語字幕の見た目(⚙設定「英語字幕」)。位置 pos(sub=日本語の下/bot=画面の下/top=画面の上)・上下 dy(%)・大きさ sz(画面の高さの%)・フォント f・色 col・縁取り ol */
const EN_DEF={pos:'sub',dy:0,sz:4.5,f:'sys',col:'#ffffff',ol:.22},EN_F={sys:['標準','system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',700],gothic:['ゴシック(Noto Sans)','"Noto Sans JP",sans-serif',700],serif:['明朝(Noto Serif)','"Noto Serif JP",serif',700],mplus:['丸ゴシック','"M PLUS Rounded 1c",sans-serif',700],dela:['太ゴシック','"Dela Gothic One",sans-serif',400],tsukkomi:['ポップ','"Potta One",sans-serif',400],reggae:['レゲエ','"Reggae One",sans-serif',400],klee:['手書き風','"Klee One",serif',600],corm:['筆記体風(Cormorant)','"Cormorant Garamond",serif',600]};
function enSt(){let o=null;try{o=JSON.parse(localStorage.getItem('enSt')||'null')}catch(e){}if(o&&o.sz>20)delete o.sz;/* v486: 大きさは画面の高さの%に戻した */return Object.assign({},EN_DEF,o||{})}
function enFont(px){const f=EN_F[enSt().f]||EN_F.sys;return f[2]+' '+px.toFixed(1)+'px '+f[1]}
window.enSt=enSt;window.enFont=enFont;window.EN_F=EN_F;window.EN_DEF=EN_DEF;}
   /* v483: 英語字幕の見た目の設定 */
   window.enBox=()=>{const w=document.createElement('div');w.style.cssText='display:flex;flex-direction:column;gap:8px;padding:8px 2px';const S=window.enSt(),put=(k,v)=>{const o=window.enSt();o[k]=v;sk('enSt',JSON.stringify(o));const f=window.enFont(40);(document.fonts?document.fonts.load(f).catch(()=>{}):Promise.resolve()).then(()=>window.enRedraw&&enRedraw());window.enRedraw&&enRedraw()};
     const row=(lb,el)=>{const r=document.createElement('label');r.style.cssText='display:flex;align-items:center;gap:8px;font-size:14px';const t=document.createElement('span');t.style.cssText='flex:none;width:5em';t.textContent=lb;el.style.flex='1';el.style.minHeight='40px';el.style.fontSize='15px';r.append(t,el);w.appendChild(r);return el};
     const sel=(lb,k,opts)=>{const e=document.createElement('select');opts.forEach(([v,n])=>{const o=document.createElement('option');o.value=v;o.textContent=n;e.appendChild(o)});e.value=String(S[k]);e.onchange=()=>put(k,isNaN(+e.value)||k==='col'?e.value:+e.value);return row(lb,e)};
     const rng=(lb,k,mn,mx,st,fmt)=>{const e=document.createElement('input');e.type='range';e.min=mn;e.max=mx;e.step=st;e.value=S[k];const v=document.createElement('span');v.style.cssText='flex:none;width:3.5em;text-align:right';const sh=()=>v.textContent=fmt(+e.value);sh();e.oninput=()=>{sh();put(k,+e.value)};row(lb,e).after(v);return e};
     sel('位置','pos',[['sub','日本語字幕のすぐ下'],['bot','画面の下'],['top','画面の上']]);
     rng('上下','dy',-30,30,1,v=>(v>0?'+':'')+v);
     rng('大きさ','sz',2.5,9,.5,v=>v.toFixed(1));
     sel('フォント','f',Object.entries(window.EN_F).map(([k,[n]])=>[k,n]));
     sel('文字の色','col',[['#ffffff','白'],['#ffe14a','黄色'],['#8fe3ff','水色'],['#ffb3d1','ピンク'],['#111111','黒']]);
     sel('縁取り','ol',[['0','なし'],['0.12','細い'],['0.22','ふつう'],['0.34','太い']]);
     const rs=document.createElement('button');rs.className='no';rs.textContent='最初の設定に戻す';rs.onclick=()=>{sk('enSt','');const n=window.enBox();w.replaceWith(n);window.enRedraw&&enRedraw()};w.appendChild(rs);
     const nt=document.createElement('small');nt.style.color='var(--muted)';nt.textContent='変えるとすぐ保存されます。字幕ページのプレビューと書き出しに使われます';w.appendChild(nt);return w};
   /* 字幕の行(日本語)を、行の数を変えずに英語にする */
   window.claudeTr=async(lines,prev,sourceEnglish)=>{const key=gk('apiKey');if(!key)throw new Error('APIキーがありません');
     const sys='You translate Japanese YouTube video subtitles into English subtitles. The video is a casual spoken talk (travel, motorcycles, DIY, etc.). Subtitle lines are often fragments of one spoken sentence, so read the lines in order and translate with the whole flow in mind, but keep each English line matched to the content of its own Japanese line. Write natural, concise spoken English that is easy to read as a subtitle. Never repeat the complete sentence on each fragment. Translate only the meaning carried by each individual Japanese line, even when it is a short phrase such as from Kansai or to Hokkaido. Adjacent English fragments should read naturally in sequence without duplicating or adding information. Keep proper nouns as they are in romaji (e.g. 太平洋フェリー -> Taiheiyo Ferry). Return only a JSON array of strings with exactly the same number of items as the input, in the same order. No other text.';
     const body={model:mdl()[0],max_tokens:16000,output_config:{effort:'low'},system:sys,messages:[{role:'user',content:(prev&&prev.length?'Previous lines for context only (do not translate):\n'+JSON.stringify(prev)+'\n\n':'')+(sourceEnglish?'Original English before splitting, for context only (redistribute its meaning across the new lines):\n'+sourceEnglish+'\n\n':'')+'Translate these '+lines.length+' lines:\n'+JSON.stringify(lines)}]};
     const res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2026-10-21','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(body)});
     const j=await res.json().catch(()=>null);
     if(!res.ok){const m=j&&j.error&&j.error.message||('HTTP '+res.status);throw new Error(res.status===401?'APIキーが違います':res.status===429?'混んでいます。少し待ってもう一度':/credit|balance/i.test(m)?'残高が足りません(チャージしてください)':m)}
     if(j.stop_reason==='refusal')throw new Error('この内容は翻訳できませんでした');
     const tx=(j.content||[]).filter(c=>c.type==='text').map(c=>c.text).join(''),a=tx.indexOf('['),b=tx.lastIndexOf(']');let arr=null;try{arr=JSON.parse(tx.slice(a,b+1))}catch(e){}
     if(!Array.isArray(arr))throw new Error('翻訳の結果を読めませんでした');if(arr.length!==lines.length||arr.some(x=>typeof x!=='string'))throw new Error('翻訳の行数または形式が一致しません。もう一度お試しください');return arr}}
  /* v294: ⚙設定(カットの「新規」の横)。テンプレート編集・SEの登録・音声認識の準備・文字起こし/Claude学習をまとめる */
  {const sc=document.createElement('div');sc.id='setSc';sc.hidden=true;
   sc.classList.add('gdW');sc.style.cssText='position:fixed;inset:0;z-index:55;background:var(--bg);color:var(--fg);flex-direction:column;display:none';
   sc.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line)"><b style="font-size:15px">⚙ 設定</b><button id="setX" style="min-height:34px;width:40px;padding:0" aria-label="閉じる">✕</button></div><div id="setB" style="flex:1;overflow:auto;padding:8px 10px 40px;display:flex;flex-direction:column;gap:0"></div>';
   document.body.appendChild(sc);
   const setB=sc.querySelector('#setB');
   /* v897: 窓ガード(窓を開いたら外を暗くして触れなくする)のオン・オフ。困った時に切って元の動きに戻せる */
   {const w=document.createElement('label');w.id='setGd';w.style.cssText='display:flex;align-items:center;gap:10px;font-size:15px;min-height:44px';
    w.innerHTML='<input type="checkbox" style="width:22px;height:22px"><span>窓を開いたら、外を暗くして触れなくする</span>';const cb=w.querySelector('input');cb.checked=window.gdGet?window.gdGet():true;cb.onchange=()=>{window.gdSet&&window.gdSet(cb.checked)};setB.prepend(w)}
   /* v365/v366: アプリの色の調整(明るさ=グレー寄り、青み)。行はインスペクタと同じ形 */
   {const w=document.createElement('div');w.id='setCol';const mk=(lb,mn,mx,st)=>{const r=document.createElement('div');r.className='r';r.innerHTML='<span>'+lb+'</span><input type="range" min="'+mn+'" max="'+mx+'" step="'+st+'"><div class="v"></div><button class="rs">↺</button>';w.appendChild(r);return r};
    const R1=mk('明るさ',0,60,1),R2=mk('青み',0,200,5),rl=R1.querySelector('input'),rb=R2.querySelector('input');
    const tv=document.createElement('div');tv.style.cssText='font-size:11px;color:var(--muted);font-family:var(--mono);padding:2px 4px';w.appendChild(tv);
    const upd=()=>{const t=_M.themeGet();rl.value=t.l;rb.value=t.b;R1.querySelector('.v').textContent='+'+t.l;R2.querySelector('.v').textContent=t.b+'%';tv.textContent='背景 '+_M.themeHex(_M.THEME_C.bg,t)+' / 面 '+_M.themeHex(_M.THEME_C.panel,t)+' / ボタン '+_M.themeHex(_M.THEME_C.btn,t)};
    rl.oninput=()=>{_M.themeSet({l:+rl.value,b:+rb.value});upd()};rb.oninput=rl.oninput;
    R1.querySelector('.rs').onclick=()=>{_M.themeSet({l:0,b:_M.themeGet().b});upd()};R2.querySelector('.rs').onclick=()=>{_M.themeSet({l:_M.themeGet().l,b:100});upd()};upd();setB.prepend(w)}
   const closeSet=()=>{sc.hidden=true;sc.style.display='none'};
   const pt=document.createElement('button');pt.textContent='テキストテンプレート編集';pt.style.cssText='min-height:52px;width:100%;border-radius:10px;border:0;background:var(--accent);color:var(--accent-fg);font-weight:700;font-size:16px';
   pt.onclick=()=>{closeSet();_M.pausePreview();document.querySelectorAll('#s4 video').forEach(v=>{try{v.pause()}catch(e){}});_M.ptOpen()};
   /* v377: タイムラインテンプレート編集(動画の種類ごと) */
   const tlb=document.createElement('button');tlb.id='tltBtn';tlb.textContent='タイムラインテンプレート編集';tlb.style.cssText=pt.style.cssText;tlb.onclick=()=>{_M.pausePreview();window.tltOpen&&window.tltOpen()};
   const seD=_M.$('t_seD');seD.hidden=false;seD.open=true;
   setB.append(pt,seD,_M.$('t_setup'),_M.$('t_txD'));
   /* v366: 設定ページをインスペクタ風の折りたたみ(アコーディオン: 初期は全部閉じる・開くのは1つだけ) */
   {const fs=setB.querySelector('label'),col=_M.$('setCol');
    const perf=(()=>{const w=document.createElement('div');w.id='perfBox';w.style.cssText='display:flex;flex-direction:column;gap:10px;padding:4px 2px';
      const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px';const lb=document.createElement('span');lb.textContent='波形';lb.style.cssText='flex:none;width:3em;font-size:15px';r.appendChild(lb);
      const bs=[[1,'フル'],[2,'半分'],[4,'4分の1'],[10,'10分の1']].map(([q,t])=>{const b=document.createElement('button');b.textContent=t;b.dataset.q=q;b.style.cssText='flex:1;min-height:40px;padding:0 6px';b.onclick=()=>{_M.wfQ=q;try{localStorage.setItem('wfQ',q)}catch(e){}_M.clips.forEach(c=>{delete c.peaksP});sh()};r.appendChild(b);return b});
      const sh=()=>bs.forEach(b=>{const on=+b.dataset.q===_M.wfQ;b.setAttribute('aria-pressed',String(on));b.style.background=on?'var(--accent)':'';b.style.color=on?'var(--accent-fg)':''});sh();
      const nt=document.createElement('div');nt.textContent='軽くするほど早くできますが、波形が粗くなります。変えた後に作る波形から効きます（字幕の生成には影響しません）';nt.style.cssText='font-size:12px;color:var(--muted)';
      const cl=document.createElement('label');cl.style.cssText='display:flex;align-items:center;gap:10px;font-size:15px;min-height:44px';cl.innerHTML='<input type="checkbox" style="width:22px;height:22px"><span>動画を選んだ後、裏で波形を先に作る</span>';
      const cb=cl.querySelector('input');cb.checked=_M.wfPre;cb.onchange=()=>{_M.wfPre=cb.checked;try{localStorage.setItem('wfPre',cb.checked?'1':'0')}catch(e){}if(_M.wfPre)_M.wfPrefetch()};
      const tr=document.createElement('label');tr.style.cssText='display:flex;align-items:center;gap:10px;font-size:15px;min-height:44px';tr.innerHTML='<input type="checkbox" style="width:22px;height:22px"><span>サムネイルの表示（タイムライン）</span>';
      const tb=tr.querySelector('input');tb.checked=_M.tlThumb;tb.onchange=()=>{_M.tlThumb=tb.checked;try{localStorage.setItem('tlThumb',tb.checked?'1':'0')}catch(e){}const sc=_M.$('scr'),x=sc?sc.scrollLeft:0;try{_M.renderLanes();if(sc)sc.scrollLeft=x}catch(e){}};
      const tn=document.createElement('div');tn.textContent='オフにすると動画クリップの絵を出さず軽くなります（入れ替え画面では常に出ます）';tn.style.cssText='font-size:12px;color:var(--muted)';
      w.append(r,nt,cl,tr,tn);return w})();
    const secs=[['表示・色',[col,fs]],['パフォーマンス',[perf]],['テンプレート',[pt,tlb]],['字幕画面',[(()=>{const b=document.createElement('button');b.id='tzBtn';b.textContent='字幕画面の設定';b.style.cssText=pt.style.cssText;b.onclick=()=>{window.tzOpen&&window.tzOpen()};return b})()]],['書き出し',[(()=>{const w=document.createElement('div');w.style.cssText='display:flex;flex-direction:column;gap:6px;padding:4px 2px';const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:10px;font-size:15px;min-height:44px';l.innerHTML='<input type="checkbox" style="width:22px;height:22px"><span>編集中に裏で書き出しておく（書き出しの準備）</span>';const c=l.querySelector('input');try{c.checked=localStorage.getItem('xbgOn')==='1'}catch(e){}c.onchange=()=>{try{localStorage.setItem('xbgOn',c.checked?'1':'0')}catch(e){}if(!c.checked){try{_M.xbgHalt();_M.XBG.cyc=null;_M.xbgShow()}catch(e){}}};const n=document.createElement('div');n.textContent='今は止めています（電池を使うため）。オンにすると、手を止めて4秒たつと裏で書き出しの準備を進めます。本番の書き出しはオフでも使えます。';n.style.cssText='font-size:12px;color:var(--muted)';w.append(l,n);return w})()]],['SE（効果音）',[seD]],['音声認識の準備',[_M.$('t_setup')]],['フォント',[(()=>{const t=_M.$('t_fIn').closest('.tsec');const h=t.querySelector('h2');if(h)h.textContent='字幕のフォントを追加';return t})()]],['AI',[window.apiBox(),(()=>{const t=_M.$('t_fx').closest('.tsec');const h=t.querySelector('h2');if(h)h.textContent='結果をくらべる（Claude仕上げ）';return t})(),_M.$('t_txD')]]];
    /* v1113: 引っ越し(全データを1ファイルに保存・読み込み)。v586 で「作品」の窓が出なくなり開けなかったので⚙に置き直した */secs.push(['データ（引っ越し）',[(()=>{const b=document.createElement('button');b.id='mvBtn';b.textContent='引っ越し（全部まとめて保存・読み込み）';b.style.cssText=pt.style.cssText;b.onclick=()=>{closeSet();_M.pausePreview();_M.mvMenu()};return b})()]]);
    let open=-1;const H=[];
    secs.forEach(([t,els],k)=>{const h=document.createElement('button');h.className='sh';h.innerHTML='<i class="dot"></i><span></span><i class="ar"></i>';h.children[1].textContent=t;
      const box=document.createElement('div');box.className='sb';els.forEach(e=>{if(!e)return;if(e.tagName==='DETAILS'){e.open=true;e.classList.add('inS')}box.appendChild(e)});
      h.onclick=()=>{open=open===k?-1:k;upd();/* v577: 文字起こしの後などで中身(details)が閉じていたら開く(中身が空に見えた) */if(open===k)box.querySelectorAll('details.inS').forEach(d=>d.open=true);if(open===k&&(t==='音声認識の準備'||t==='AI')&&window.subInit)window.subInit()};setB.append(h,box);H.push([h,box])});
    function upd(){H.forEach(([h,b],k)=>{b.hidden=k!==open;h.classList.toggle('op',k===open);h.lastChild.textContent=k===open?'▾':'▸'})}upd()}
   sc.querySelector('#setX').onclick=closeSet;
   /* v489: 一番下にバージョン情報(ページとアプリ)。開く度に書き直す */
   const vInf=document.createElement('div');vInf.id='setVer';vInf.style.cssText='margin-top:18px;padding:10px;border:1px solid var(--line);border-radius:10px;font-size:14px;line-height:1.7';setB.append(vInf);
   const vUpd=()=>{const A=window.BakuApp;let a='ブラウザで表示中';try{if(A)a=A.appVer?A.appVer():'ver'+A.ver()}catch(e){}
     vInf.innerHTML='<b>バージョン情報</b><div>ページ: <span></span></div><div>アプリ: <span></span></div>';const sp=vInf.querySelectorAll('span');sp[0].textContent=(_M.$('ver')||{}).textContent||'';sp[1].textContent=a};
   const sb=document.createElement('button');sb.id='setBtn';sb.textContent='⚙️';sb.setAttribute('aria-label','設定');sb.className=_M.$('newp').className;
   _M.$('newp').after(sb);
   sb.onclick=()=>{_M.pausePreview();vUpd();sc.hidden=false;sc.style.display='flex';scrollTo(0,0)}}
  /* v344: 容量ページ(⚙の右)。アプリに保存している動画などの大きさを見て、要らない物を消す */
  {const sc=document.createElement('div');sc.id='stoSc';sc.hidden=true;
   sc.classList.add('gdW');sc.style.cssText='position:fixed;inset:0;z-index:55;background:var(--bg);color:var(--fg);flex-direction:column;display:none';
   sc.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line)"><b style="font-size:16px">📦 容量</b><button id="stoX" class="primary" style="min-height:40px;min-width:96px">閉じる</button></div><div id="stoB" style="flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:12px;font-size:15px"></div>';
   document.body.appendChild(sc);const B=sc.querySelector('#stoB');
   const sz=(v,d=0)=>{if(v==null||d>4)return 0;if(v instanceof Blob)return v.size;if(v instanceof ArrayBuffer)return v.byteLength;if(ArrayBuffer.isView(v))return v.byteLength;
     if(typeof v==='string')return v.length*2;if(typeof v==='object'){let n=0;for(const k in v)n+=sz(v[k],d+1);return n}return 8};
   const fm=n=>n>=1e9?(n/1e9).toFixed(2)+' GB':n>=1e6?(n/1e6).toFixed(1)+' MB':Math.max(0,Math.round(n/1e3))+' KB';
   const all=(db,st)=>new Promise(res=>{try{const q=indexedDB.open(db);q.onerror=()=>res([]);q.onsuccess=()=>{const d=q.result;if(!d.objectStoreNames.contains(st)){d.close();res([]);return}
     const t=d.transaction(st,'readonly'),o=t.objectStore(st),out=[];const c=o.openCursor();c.onsuccess=()=>{const r=c.result;if(r){out.push([r.key,r.value]);r.continue()}else{d.close();res(out)}};c.onerror=()=>{d.close();res(out)}}}catch(e){res([])}});
   const row=(t,s,btn)=>{const w=document.createElement('div');w.style.cssText='display:flex;align-items:center;gap:8px;padding:10px;border:1px solid var(--line);border-radius:10px';
     const l=document.createElement('div');l.style.cssText='flex:1;min-width:0';l.innerHTML='<div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></div><small style="color:var(--muted)"></small>';
     l.firstChild.textContent=t;l.lastChild.textContent=s;w.appendChild(l);if(btn){const b=document.createElement('button');b.textContent=btn[0];b.className='warn';b.style.cssText='min-height:40px;flex:none';b.onclick=btn[1];w.appendChild(b)}return w};
   const hd=t=>{const h=document.createElement('b');h.textContent=t;h.style.marginTop='6px';return h};
   async function draw(){B.textContent='調べています…';
     let est=null;try{est=await navigator.storage.estimate()}catch(e){}
     const files=await all('cutapp','files'),proj=await all('cutproj','f'),tpls=await all('cuttpl','f'),asr=await all('asrtest','f');
     B.textContent='';
     if(est&&est.quota){const u=est.usage||0,q=est.quota,bar=document.createElement('div');
       bar.innerHTML='<div>使用中 <b></b> / 使える量 <span></span></div><div style="height:10px;border-radius:5px;background:var(--line);margin-top:6px;overflow:hidden"><div style="height:100%;background:var(--accent)"></div></div>';
       bar.querySelector('b').textContent=fm(u);bar.querySelector('span').textContent=fm(q);bar.querySelector('div>div>div').style.width=Math.min(100,u/q*100).toFixed(1)+'%';B.appendChild(bar)}
     const used=new Set(_M.clips.map(c=>c.key));
     B.appendChild(hd('今の作業の動画'));
     if(!files.length)B.appendChild(row('ありません',''));
     const unused=files.filter(([k])=>!used.has(k));
     files.forEach(([k,v])=>{const nm=(v&&v.name)||String(k).split('|')[0];
       B.appendChild(used.has(k)?row(nm,fm(sz(v))+'・使用中'):row(nm,fm(sz(v))+'・使っていません',['削除',()=>_M.cdlg('「'+nm+'」をアプリから削除しますか?\n(スマホの元の動画は消えません)',[['削除する',async()=>{try{await _M.idbDel('files',k)}catch(e){}draw()},'warn'],['いいえ']])]))});
     if(unused.length>1)B.appendChild(row('使っていない動画 '+unused.length+'本',fm(unused.reduce((n,[,v])=>n+sz(v),0)),['まとめて削除',()=>_M.cdlg('使っていない動画を全部削除しますか?\n(スマホの元の動画は消えません)',[['削除する',async()=>{for(const[k]of unused){try{await _M.idbDel('files',k)}catch(e){}}draw()},'warn'],['いいえ']])]));
     B.appendChild(hd('保存した作品'));
     const ms=proj.filter(([k])=>String(k).startsWith('m|'));
     if(!ms.length)B.appendChild(row('ありません',''));
     ms.sort((a,b)=>(b[1].at||0)-(a[1].at||0)).forEach(([k,m])=>{const pre='b|'+m.id+'|',n=proj.filter(([q])=>String(q).startsWith(pre)).reduce((s,[,v])=>s+sz(v),0)+sz(m);
       B.appendChild(row(m.name,fm(n)+'・動画'+(m.n||0)+'本',['削除',()=>_M.cdlg('「'+m.name+'」を削除しますか?\n(元に戻せません)',[['削除する',async()=>{for(const[q]of proj)if(String(q).startsWith(pre)||q===k)await _M.pDel(q);if(_M.curProj&&_M.curProj.id===m.id)_M.pSetCur(null);draw()},'warn'],['いいえ']])]))});
     B.appendChild(hd('その他'));
     B.appendChild(row('テンプレート',fm(tpls.reduce((s,[,v])=>s+sz(v),0))));
     /* v632: 外部ストレージからスマホにコピーした動画(アプリ ver8〜) */try{const A=window.BakuApp;if(A&&A.cacheTotal)B.appendChild(row('外部ストレージのコピー',fm(+A.cacheTotal()||0)))}catch(e){}
     B.appendChild(row('字幕・ナレーション・SE',fm(asr.reduce((s,[,v])=>s+sz(v),0))));
     const nt=document.createElement('small');nt.className='hx-help';nt.style.color='var(--muted)';nt.textContent='ここで消しても、スマホに入っている元の動画は消えません。保存した作品には動画のコピーが入っているので、作品を消すと容量が空きます。';B.appendChild(nt)}
   sc.querySelector('#stoX').onclick=()=>{sc.hidden=true;sc.style.display='none'};
   const b=document.createElement('button');b.id='stoBtn';b.textContent='📦容量';b.className=_M.$('newp').className;
   b.onclick=()=>{_M.pausePreview();sc.hidden=false;sc.style.display='flex';scrollTo(0,0);draw()};
   /* v345: ボタンは横1列: 新規 作品 ⚙️ 容量 ⛶ */
   const lay=()=>{const tb=_M.$('mainTop');if(!tb)return;let g=_M.$('topBtns');if(!g){g=document.createElement('div');g.id='topBtns';tb.appendChild(g)}
     const fs=[...tb.querySelectorAll('button')].find(e=>e.textContent==='⛶');
     [_M.$('setBtn'),b,fs].forEach(e=>{if(e)g.appendChild(e)});
     /* v449: 新規・保存・プロジェクトから開く は2段目に横いっぱい */let g2=_M.$('topBtns2');if(!g2){g2=document.createElement('div');g2.id='topBtns2';tb.appendChild(g2)}[_M.$('newp'),_M.$('projBtn'),_M.$('projOpen')].forEach(e=>{if(e)g2.appendChild(e)})};
   lay();setTimeout(lay,0);setTimeout(lay,900)}

  /* v673: ホーム画面。上の枠(新規・保存・プロジェクトから開く・⚙・容量)と、保存したプロジェクトのサムネ一覧。タップ=開く、長押し=削除 */
  {const sc=document.createElement('div');sc.id='homeSc';sc.setAttribute('aria-label','ホーム');
   sc.innerHTML='<div id="homeTop"></div><div id="homeStart"></div><div id="homeHd"><b>プロジェクト</b><button id="homeBack" class="primary" style="min-height:40px;padding:0 14px">作業に戻る ▶</button></div><div id="homeGrid"></div><p class="hx-help" style="color:var(--muted);font-size:12px;margin-top:10px">タップで開く・長押しで削除</p>';
   document.body.appendChild(sc);const tb=_M.$('mainTop');if(tb)sc.querySelector('#homeTop').appendChild(tb);
   const G=sc.querySelector('#homeGrid');let tok=0;
   const fmtD=t=>{const d=new Date(t),q=n=>String(n).padStart(2,'0');return d.getFullYear()+'/'+(d.getMonth()+1)+'/'+d.getDate()+' '+q(d.getHours())+':'+q(d.getMinutes())};
   /* 前に保存したプロジェクトのサムネを1回だけ作る(作品に入っている最初の動画から) */
   async function fill(id){const m=await _M.pGet('m|'+id);if(!m)return'';if(m.th)return m.th;
     const q=((m.st&&m.st.segs)||[]).find(z=>z.k&&z.k!=='gap');if(!q)return'';
     /* 動画はアプリにコピーしない作りなので、今読み込んでいる動画に同じ物があればそれを使う。無ければ作品に入っている控え */
     const cl=_M.clips.find(c=>c.file&&_M.bkey(c.key)===_M.bkey(q.k));let b=cl?cl.file:null;
     if(!b){let r=null;try{r=await _M.pGet('b|'+id+'|'+q.k)||await _M.pGet('b|'+id+'|'+_M.bkey(q.k))}catch(e){}b=r&&(r.blob||(r instanceof Blob?r:null))}if(!b&&_M.curProj&&_M.curProj.id===id){try{const f=await _M.idbGet('files',_M.bkey(q.k));b=f&&f.blob}catch(e){}}
     if(!b)return'';const th=await _M.vidShot(b,q.start+Math.min(1,(q.end-q.start)/2));if(!th)return'';
     try{const m2=await _M.pGet('m|'+id);if(m2){m2.th=th;await _M.pPut('m|'+id,m2)}}catch(e){}return th}
   async function draw(){const my=++tok;const L=await _M.pList();if(my!==tok)return;G.textContent='';
     if(!L.length){const p=document.createElement('p');p.style.cssText='color:var(--muted);grid-column:1/-1';p.textContent='保存したプロジェクトはありません。上の「保存」で今の作業を保存できます';G.appendChild(p);return}
     const need=[];
     L.forEach(m=>{const c=document.createElement('div');c.className='hCard'+(_M.curProj&&_M.curProj.id===m.id?' cur':'');c.setAttribute('role','button');c.dataset.id=m.id;
       const th=document.createElement('div');th.className='hTh';th.textContent='🎬';
       if(m.th){const im=document.createElement('img');im.src=m.th;im.alt='';/* v1025: サムネの標準ドラッグ・長押しメニューを止め、カードの長押しを優先 */im.draggable=false;im.style.cssText='pointer-events:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';th.appendChild(im)}else need.push([m.id,th]);
       if(_M.curProj&&_M.curProj.id===m.id){const bd=document.createElement('span');bd.className='hBadge';bd.textContent='開いています';th.appendChild(bd)}
       const nm=document.createElement('div');nm.className='hNm';nm.textContent=m.name;const sb=document.createElement('div');sb.className='hSub';sb.textContent=fmtD(m.at)+'・動画'+(m.n||0)+'本';
       c.append(th,nm,sb);
       /* v1024: 長押し中に削除窓を出さない。指を離してから表示し、離した時のクリックが作品を開かないようにする */
       let lp=0,fired=false,pressed=false,px=0,py=0,activeId=null;
       const stopHold=()=>{clearTimeout(lp);lp=0};
       c.addEventListener('pointerdown',e=>{if(e.button!==0)return;stopHold();pressed=true;fired=false;activeId=e.pointerId;px=e.clientX;py=e.clientY;
         lp=setTimeout(()=>{if(!pressed)return;fired=true;try{navigator.vibrate&&navigator.vibrate(20)}catch(e){}},600)});
       c.addEventListener('pointermove',e=>{if(pressed&&activeId===e.pointerId&&Math.hypot(e.clientX-px,e.clientY-py)>12){pressed=false;stopHold()}});
       c.addEventListener('pointerup',e=>{if(activeId!==e.pointerId)return;pressed=false;stopHold();if(fired){/* 指が離れた後に確認窓を出す */setTimeout(()=>_M.pMenu('del',m,draw),0)}});
       ['pointerleave','pointercancel'].forEach(ev=>c.addEventListener(ev,()=>{pressed=false;stopHold()}));c.oncontextmenu=e=>e.preventDefault();
       c.addEventListener('click',e=>{if(fired){e.preventDefault();e.stopImmediatePropagation();fired=false;return}},true);
       c.addEventListener('click',()=>{if(fired){fired=false;return}if(stDone){/* v674: 起動時。v675: 開いているプロジェクトのカード=前回の続きは消して、前に保存した所から開く */if(_M.curProj&&_M.curProj.id===m.id&&stHas){_M.cdlg('「'+m.name+'」を前に保存した所から開きます。\n前回の続きのデータは消えます。本当にいいですか?',[['開く',async()=>{_M.pBusy=true;try{await _M.pOpen(m)}catch(e){_M.pBusy=false;_M.cdlg('開けませんでした: '+(e&&e.message||e),[['閉じる']])}},'warn'],['いいえ']]);return}_M.pMenu('open',m);const iv=setInterval(()=>{if(_M.pBusy===2){clearInterval(iv);_M.pBusy=false;if(stDone)stDone('pick')}else if(!_M.pBusy&&!document.querySelector('.cdlg'))clearInterval(iv)},300);return}if(_M.curProj&&_M.curProj.id===m.id){homeClose();return}_M.pMenu('open',m)});G.appendChild(c)});
     for(const[id,th]of need){if(my!==tok||sc.style.display==='none')return;let u='';try{u=await fill(id)}catch(e){}if(u&&th.isConnected){const im=document.createElement('img');im.src=u;im.alt='';th.prepend(im)}}}
   const homeClose=()=>{sc.style.display='none'};
   window.homeOpen=()=>{try{_M.pausePreview()}catch(e){}sc.style.display='block';sc.scrollTop=0;draw()};window.homeClose=homeClose;window.homeDraw=draw;
   sc.querySelector('#homeBack').onclick=homeClose;
   /* v674: 起動した時はホームを出す(前回の続き・新規作成・プロジェクトのカード)。選ぶまで起動の続きは待つ。done('cont'|'new'|'pick') */
   let stDone=null,stHas=false;
   window.homeStart=(has,miss,done)=>{stHas=has;const fin=v=>{if(!stDone)return;stDone=null;sc.classList.remove('start');sc.querySelector('#homeStart').textContent='';homeClose();done(v)};stDone=fin;
     const S0=sc.querySelector('#homeStart');S0.innerHTML='<div id="startDlg" style="display:contents"></div>';const S=S0.firstChild;
     if(has){const b=document.createElement('button');b.className='primary';b.id='homeCont';b.textContent='▶ 前回の続き';b.onclick=()=>fin('cont');S.appendChild(b);
       /* v448 と同じ: アプリなら「前回の続き」を押すだけで動画も渡す。v707: アプリなら足りない動画が無くても label にして、押した瞬間に渡せる数を確かめる(0本ならファイル選択を開かずにそのまま進む) */const A=window.BakuApp;if(A&&A.relink){const lab=document.createElement('label');lab.className='btn primary';lab.id='homeCont';lab.style.cssText='background:var(--accent);color:var(--accent-fg)';
         lab.innerHTML='▶ 前回の続き<input type="file" accept="video/*,.mp4,.mov" multiple style="display:none">';let rn=0;
         lab.addEventListener('pointerdown',()=>{rn=0;const M=miss||[];if(!M.length)return;try{rn=A.relink(JSON.stringify(M.map(m=>({name:m.name,size:+String(m.key).split('|')[1]||0}))))|0}catch(e){rn=0}});
         lab.addEventListener('click',e=>{if(e.target!==lab)return;if(!rn){e.preventDefault();fin('cont')}});
         lab.querySelector('input').onchange=e=>{_M.preGot=[...e.target.files];fin('cont')};b.replaceWith(lab)}}
     {const b=document.createElement('button');b.id='homeNew';b.textContent='＋ 新規作成';if(!has)b.className='primary';
      b.onclick=()=>{if(!has){fin('new');return}_M.cdlg('前回のデータが消えてしまいますが良いですか？',[['はい',()=>fin('new'),'warn'],['いいえ']])};S.appendChild(b)}
     S0.style.gridTemplateColumns=S.children.length===1?'1fr':'';
     sc.classList.add('start');try{scrollTo(0,0)}catch(e){}sc.style.display='block';sc.scrollTop=0;draw()}}

}
}
return{$run}};
