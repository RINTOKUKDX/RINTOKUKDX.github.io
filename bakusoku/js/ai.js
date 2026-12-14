/* v1121: 部品分け 本体から切り出し — 💬 Claudeに文章で指示(タイムラインの操作)(tools/extract-part.js で作った)。
   window.BKAi(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKAi=function(_M){
/* v398: 💬 Claudeに文章で指示 → Claude が操作(JSON)を返し、アプリが実行する。できるのは下の ops だけ(アプリ自体は変えない) */

/* 元の場所で動く文(本体が _ai.$run() で呼ぶ) */
function $run(){
{const LK={br:[-100,100],ct:[-100,100],sa:[-100,100],tp:[-100,100],sh:[0,100],op:[0,100],fl:[0,7],kl:[0,45],kt:[0,45],kr:[0,45],kb:[0,45],zm:[0.3,6],rt:[-180,180],px:[-1,1],py:[-1,1],fh:'b',fv:'b'};
 const AK={vol:[0,2],fi:[0,10],fo:[0,10],vo:[0,3],nz:[0,3],m:'b',nm:'b'};
 const cnName=id=>{const c=_M.corners.find(k=>k.id===id);return c?c.name:''};
 const cnFind=n=>_M.corners.find(k=>k.name===n)||_M.corners.find(k=>n&&(k.name.includes(n)||String(n).includes(k.name)));
 function state(){let x=0;const L=_M.segs.filter(q=>!(q.clip&&q.clip.pend)).map((q,i)=>{const o={id:i,v:q.clip?'動画'+_M.num(q.clip):'空白',corner:cnName(q.cn),at:+x.toFixed(1),len:+_M.segD(q).toFixed(1)};if(q.clip)o.range=[+q.start.toFixed(1),+q.end.toFixed(1)];x+=_M.segD(q);
   if(q.fx&&q.fx.v)o.look=q.fx.v;if(q.fx&&q.fx.a)o.audio=q.fx.a;return o});
  return{blocks:L,corners:_M.corners.map(c=>({name:c.name,trans:c.tr?{k:c.tr.k,d:c.tr.d}:'none'}))}}
 function setK(o,set,K){let n=0;for(const[k,v]of Object.entries(set||{})){const R=K[k];if(!R)continue;if(v==null||v===false||v===0&&k!=='zm'){delete o[k];n++;continue}
   if(R==='b'){o[k]=true;n++;continue}const f=+v;if(!isFinite(f))continue;o[k]=Math.max(R[0],Math.min(R[1],k==='fl'||k==='vo'||k==='nz'?Math.round(f):f));if(k==='zm'&&o[k]===1)delete o[k];n++}return n}
 function run(ops){const L=_M.segs.filter(q=>!(q.clip&&q.clip.pend)),B=id=>L[+id],log=[];let ch=false;
   const ids=a=>(Array.isArray(a)?a:[a]).map(B).filter(Boolean);
   for(const o of ops||[]){try{
     if(o.op==='look'||o.op==='audio'){const K=o.op==='look'?LK:AK,p=o.op==='look'?'v':'a';let n=0;ids(o.ids).forEach(q=>{if(!q.clip)return;q.fx=_M.fxC(q.fx)||{};const x=o.reset?{}:(q.fx[p]||{});n+=setK(x,o.set,K);if(o.reset)n++;if(Object.keys(x).length)q.fx[p]=x;else delete q.fx[p];if(!Object.keys(q.fx).length)delete q.fx});if(n){ch=true;log.push(o.op==='look'?'見た目を変更':'音を変更')}}
     else if(o.op==='del'){const d=new Set(ids(o.ids));if(d.size){_M.segs=_M.segs.filter(q=>!d.has(q));ch=true;log.push(d.size+'個を削除')}}
     else if(o.op==='corner'){const c=cnFind(o.corner);if(c){ids(o.ids).forEach(q=>q.cn=c.id);ch=true;log.push('「'+c.name+'」へ移動')}}
     else if(o.op==='order'){const A=ids(o.ids);if(A.length>1){const pos=A.map(q=>_M.segs.indexOf(q)).sort((a,b)=>a-b);pos.forEach((p,k)=>_M.segs[p]=A[k]);_M.segMan=true;ch=true;log.push('並べ替え')}}
     else if(o.op==='trans'){const c=cnFind(o.corner);if(c){if(o.k==='none'||!o.k)c.tr=null;else c.tr={k:o.k==='white'?'white':'black',d:Math.max(0.2,Math.min(3,+o.d||1))};ch=true;log.push('「'+c.name+'」のトランジション')}}
   }catch(e){console.warn('ai op',o,e)}}
   return{ch,log}}
 const box=document.createElement('div');box.id='aiP';box.hidden=true;
 box.innerHTML='<div class="in"><div class="hd"><b>💬 Claudeに指示</b><button aria-label="閉じる">✕</button></div><p class="lg"></p><textarea rows="3" placeholder="例: 出発の動画を数字順に並べて／動画3をモノクロに／冒頭に白のトランジション"></textarea><div class="bt"><button class="go">送る</button></div></div>';
 document.body.appendChild(box);const st=document.createElement('style');st.textContent='#aiP{position:fixed;inset:0;z-index:2147481000;background:#0007;display:flex;align-items:flex-end}#aiP[hidden]{display:none}#aiP .in{background:var(--panel,#222);color:var(--fg,#fff);width:100%;padding:12px 14px 18px;border-radius:14px 14px 0 0;display:flex;flex-direction:column;gap:8px}#aiP .hd{display:flex;justify-content:space-between;align-items:center}#aiP .lg{margin:0;white-space:pre-wrap;font-size:14px;max-height:30vh;overflow:auto;opacity:.9}#aiP textarea{width:100%;font-size:16px;box-sizing:border-box}#aiP .go{width:100%;padding:12px;font-weight:700}';document.head.appendChild(st);
 const lg=box.querySelector('.lg'),ta=box.querySelector('textarea'),go=box.querySelector('.go');
 box.querySelector('.hd button').onclick=()=>box.hidden=true;
 _M.$('aiB').onclick=()=>{box.hidden=false;if(!lg.textContent)lg.textContent='タイムラインの操作を文章で頼めます(並べ替え・削除・コーナー移動・色や明るさ・フィルター・反転・クロップ・ズーム/回転・音量/フェード/ミュート・コーナーのトランジション)。↺で元に戻せます。';setTimeout(()=>ta.focus(),50)};
 go.onclick=async()=>{const q=ta.value.trim();if(!q)return;let sample=null;try{sample=window.claude&&await window.claude.use('sample')}catch(e){}
   if(!sample){lg.textContent='この画面ではClaudeを使えません';return}
   const prompt='あなたは動画編集アプリの操作係です。ユーザーの指示を、下の操作(ops)に変えてください。できない事は ops に入れず msg で「できません」と短く伝えてください。\n'+
    '今のタイムライン(JSON。blocks は左から順。id で指定。動画Nの番号は取り込んだ順):\n'+JSON.stringify(state())+'\n\n'+
    '使える操作:\n'+
    '- {"op":"order","ids":[id...]} 指定した id の並び順をこの順にする(指定した id の場所の中で入れ替える)\n'+
    '- {"op":"del","ids":[id...]} タイムラインから外す\n'+
    '- {"op":"corner","ids":[id...],"corner":"コーナー名"} コーナーを移す\n'+
    '- {"op":"look","ids":[id...],"set":{...},"reset":false} 見た目。br明るさ/ct コントラスト/sa彩度/tp色温度(-100〜100)、sh シャープ・op 不透明度(0〜100)、fl フィルター番号('+_M.FXP.map((f,i)=>i+'='+f[0]).join(',')+')、fh 左右反転/fv 上下反転(true/false)、kl kt kr kb クロップ%(0〜45)、zm ズーム倍率(0.3〜6)、rt 回転度(-180〜180)、px py 位置ずらし(画面幅の割合 -1〜1)。値を null で外す。reset:true で全部外す\n'+
    '- {"op":"audio","ids":[id...],"set":{...},"reset":false} 動画の音。vol 音量(0〜2, 1=普通)、m ミュート、fi fo フェードイン/アウト秒(0〜10)、nm ノーマライズ、vo 声の強調(0〜3)、nz ノイズ除去(0〜3)\n'+
    '- {"op":"trans","corner":"コーナー名","k":"black|white|none","d":秒} コーナーの頭のトランジション(黒・白で溶ける)\n\n'+
    'ユーザーの指示: '+q+'\n\n返事はJSONだけ: {"ops":[...],"msg":"何をしたか日本語で1〜2行"}';
   go.disabled=true;lg.textContent='Claudeが考え中…';
   try{const o=await sample.json(prompt,{modelTier:'default'});if(!o||!Array.isArray(o.ops))throw new Error('返事を読めませんでした');
     if(o.ops.length)_M.segHist();const res=run(o.ops);
     if(res.ch){_M.resetOut();_M.sortSegs();_M.renderSegs();try{_M.renderTimeline()}catch(e){}try{_M.renderPreview()}catch(e){}ta.value=''}
     lg.textContent=(o.msg?String(o.msg):'')+(res.log.length?'\n('+res.log.join('・')+')':o.ops.length?'\n(変更はありませんでした)':'')}
   catch(e){lg.textContent='うまくいきませんでした('+(e&&e.message||e&&e.code||e)+')'}
   go.disabled=false}}
}
return{$run}};
