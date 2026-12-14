/* v1106: 部品分け 本体から切り出し — 投稿準備ページ(s5)(tools/extract-part.js で作った)。
   window.BKPost(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKPost=function(_M){
/* ===== v253: 投稿準備ページ(s5)。字幕の内容から Claude がタイトル5案・概要欄(SEOの3行＋テンプレ＋タイムスタンプ)・タグを作る ===== */

/* 元の場所で動く文(本体が _post.$run() で呼ぶ) */
function $run(){
{
  const s5=document.createElement('main');s5.id='s5';s5.hidden=true;s5.style.cssText='padding:0 16px;box-sizing:border-box';
  s5.innerHTML='<div class="topbar2"><h1>投稿準備</h1></div>'+
   '<section class="a" style="display:flex;flex-direction:column;gap:10px">'+
   '<div id="ypInfo" style="font-size:13px;color:var(--muted)"></div>'+
   '<button id="ypGo" class="primary" style="min-height:52px">Claudeでタイトル・概要欄・タグを作る</button>'+
   /* v881: サムネはページ移動から投稿ページへ(まだ準備中) */'<button id="ypThumb" style="min-height:44px" onclick="cdlg(\'サムネ作成は準備中です\',[[\'閉じる\']])">🖼️ サムネ</button>'+
   '<div id="ypSt" style="font-size:13px;color:var(--muted);white-space:pre-wrap"></div></section>'+
   '<section class="a" id="ypRes" hidden style="display:flex;flex-direction:column;gap:10px">'+
   '<b>タイトル（タップで選ぶ）</b><div id="ypT" style="display:flex;flex-direction:column;gap:6px"></div>'+
   '<input id="ypTi" style="min-height:44px;font-size:15px;padding:0 8px"><div id="ypTc" style="font-size:12px;color:var(--muted)"></div>'+
   '<button id="ypTcp">タイトルをコピー</button>'+
   '<b>概要欄</b><textarea id="ypD" rows="14" style="font-size:14px;padding:8px"></textarea><div id="ypDc" style="font-size:12px;color:var(--muted)"></div>'+
   '<button id="ypDcp">概要欄をコピー</button></section>'+
   '<details class="a"><summary>概要欄テンプレート・固定タグの設定</summary><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">'+
   '<span style="font-size:13px">概要欄テンプレート</span><textarea id="ypTpl" rows="8" style="font-size:14px;padding:8px"></textarea>'+
   '<span style="font-size:13px">毎回入れるハッシュタグ</span><textarea id="ypFix" rows="3" style="font-size:14px;padding:8px"></textarea>'+
   '<button id="ypSave">設定を保存</button></div></details>';
  document.body.insertBefore(s5,_M.$('s4'));
  const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){return ''}};
  const DTPL='▼チャンネル登録はこちら\n\n▼SNS';
  _M.$('ypTpl').value=ls('ypTpl')||DTPL;_M.$('ypFix').value=ls('ypFix')||_M.CHANNEL;
  _M.$('ypSave').onclick=()=>{ls('ypTpl',_M.$('ypTpl').value);ls('ypFix',_M.$('ypFix').value);_M.flashSel('保存しました');if(R)build()};
  const ms=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')};
  const len=s=>[...s].length;
  let R=null,pick=0,lines=[];
  try{const v=JSON.parse(ls('ypLast')||'null');if(v&&v.titles)R=v}catch(e){}
  function fixTags(){return _M.$('ypFix').value.split(/[,、\n]/).map(x=>x.trim().replace(/^#/,'')).filter(Boolean)}
  /* v254: タグは概要欄の最後にハッシュタグで(15個を超えると全部無視されるので10個まで。空白は消す) */
  function tagStr(){const seen=new Set(),out=[];
    for(const t0 of fixTags().concat(R.tags||[])){const t=t0.replace(/[\s#、,。・!！?？]/g,'');if(!t)continue;const k=t.toLowerCase();if(seen.has(k))continue;seen.add(k);out.push('#'+t);if(out.length>=10)break}
    return out.join(' ')}
  function build(){
    _M.$('ypRes').hidden=false;const T=_M.$('ypT');T.innerHTML='';
    R.titles.forEach((t,i)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='text-align:left;min-height:48px;padding:6px 10px;white-space:normal;line-height:1.4';
      b.setAttribute('aria-pressed',String(i===pick));b.onclick=()=>{pick=i;_M.$('ypTi').value=t;build()};T.appendChild(b)});
    if(!_M.$('ypTi').value||R.titles.includes(_M.$('ypTi').value))_M.$('ypTi').value=R.titles[pick]||'';
    const ch=(R.chapters||[]).map(c=>ms(c.t)+' '+c.title).join('\n');
    _M.$('ypD').value=(R.seo||[]).join('\n')+'\n\n'+_M.$('ypTpl').value.trim()+(ch?'\n\n▼目次\n'+ch:'')+'\n\n'+tagStr();cnt()}
  function cnt(){const t=len(_M.$('ypTi').value);_M.$('ypTc').textContent=t+' / 100文字'+(t>40?'（スマホでは後ろが切れやすい）':'');
    _M.$('ypDc').textContent=len(_M.$('ypD').value)+' / 5000文字'}
  ['ypTi','ypD'].forEach(id=>_M.$(id).addEventListener('input',cnt));
  const cp=async(id,nm)=>{try{await navigator.clipboard.writeText(_M.$(id).value);_M.flashSel(nm+'をコピーしました')}catch(e){_M.$(id).select();try{document.execCommand('copy');_M.flashSel(nm+'をコピーしました')}catch(x){_M.flashSel('コピーできませんでした')}}};
  _M.$('ypTcp').onclick=()=>cp('ypTi','タイトル');_M.$('ypDcp').onclick=()=>cp('ypD','概要欄');
  async function load(){
    lines=[];try{if(window.subTLText)lines=await window.subTLText(_M.segs)}catch(e){}
    const T=_M.total();_M.$('ypInfo').textContent=_M.segs.length?'動画 '+ms(T)+'・字幕 '+lines.length+'行'+(lines.length?'':'（字幕がないと内容が分かりません。先に字幕ページで字幕を作ってください）'):'先にカットページで動画を作ってください';
    _M.$('ypGo').disabled=!lines.length}
  window.ypOpen=()=>{const T=_M.tltNow();if(T){if(T.post.desc)_M.$('ypTpl').value=T.post.desc;if(T.post.tags)_M.$('ypFix').value=T.post.tags}load();if(R)build()};
  _M.$('ypGo').onclick=async()=>{
    let sample=null;try{sample=window.claude&&await window.claude.use('sample')}catch(e){}
    if(!sample){_M.$('ypSt').textContent='この画面ではClaudeを使えません(claude.aiで開いてください)';return}
    const T=_M.total();let tx=lines.map(g=>'['+ms(g.a)+'] '+g.t.replace(/\n/g,' ')).join('\n');
    if(len(tx)>24000){const k=Math.ceil(len(tx)/24000);tx=lines.filter((g,i)=>i%k===0).map(g=>'['+ms(g.a)+'] '+g.t.replace(/\n/g,' ')).join('\n')}
    const cn=_M.corners.length&&_M.cR?_M.corners.map((c,i)=>_M.cR[i]&&_M.cR[i].b-_M.cR[i].a>0.5?ms(_M.cR[i].a)+' '+c.name:'').filter(Boolean).join('\n'):'';
    const prompt='あなたはYouTubeのSEOとクリック率(CTR)に詳しい編集者です。次の動画の字幕から、投稿用の文章を日本語で作ってください。\n'+
     'チャンネル名: '+_M.CHANNEL+'\n動画の種類: '+((_M.TPL[_M.tpl]||{}).n||'')+'\n'+(_M.tltNow()&&_M.tltNow().post.title?'タイトルの形のお手本(この形に合わせる): '+_M.tltNow().post.title+'\n':'')+'動画の長さ: '+ms(T)+'\n'+(cn?'コーナー(開始時間 名前):\n'+cn+'\n':'')+
     '\n字幕([開始時間] 内容):\n'+tx+'\n\n'+
     '作るもの:\n1. titles: タイトル案を5個。検索されやすいキーワードを前の方に入れ、続きが気になる言い方でクリックしたくなるように。内容と違う誇張や嘘は入れない。全角30〜45文字くらい。5個はそれぞれ切り口を変える。\n'+
     '2. seo: 概要欄の最初の3行(配列で3つ)。検索キーワードを自然に入れて、何が見られる動画か分かるように。1行40文字以内。\n'+
     '3. chapters: タイムスタンプ。動画の流れを4〜8個に分ける。{"t":開始秒(数値),"title":"短い見出し(15文字以内)"}。最初は必ず t=0。各区間は10秒以上。\n'+
     '4. tags: この動画用のハッシュタグにする言葉を8個。検索されそうな短い言葉(空白なし、#は付けない)。大事な順に並べる。チャンネル名は入れない。\n'+
     '返事はJSONだけ: {"titles":[...],"seo":[...],"chapters":[...],"tags":[...]}';
    _M.$('ypGo').disabled=true;_M.$('ypSt').textContent='Claudeが考え中…(30秒〜1分ほど)';
    try{const o=await sample.json(prompt,{modelTier:'default'});
      if(!o||!Array.isArray(o.titles)||!o.titles.length)throw{code:'invalid_json'};
      let ch=(Array.isArray(o.chapters)?o.chapters:[]).map(c=>({t:Math.max(0,Math.min(T-10,+c.t||0)),title:String(c.title||'').trim()})).filter(c=>c.title).sort((a,b)=>a.t-b.t);
      if(ch.length)ch[0].t=0;ch=ch.filter((c,i,a)=>i===0||c.t-a[i-1].t>=10);
      R={titles:o.titles.slice(0,5).map(String),seo:(o.seo||[]).slice(0,3).map(String),chapters:ch.length>=3?ch:[],tags:(o.tags||[]).map(x=>String(x).replace(/^#/,'').trim()).filter(Boolean)};
      pick=0;_M.$('ypTi').value='';ls('ypLast',JSON.stringify(R));_M.$('ypSt').textContent='';build()}
    catch(e){const c=e&&e.code;_M.$('ypSt').textContent=c==='not_granted'?'Claudeの使用が許可されませんでした':c==='rate_limited'?'混み合っています。少し待ってからもう一度':c==='invalid_json'?'うまく受け取れませんでした。もう一度押してください':'エラー: '+((e&&e.message)||'')}
    _M.$('ypGo').disabled=!lines.length};
}
}
return{$run}};
