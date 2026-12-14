/* v1105: 部品分け 本体から切り出し — キーボード周り(tools/extract-part.js で作った)。
   window.BKKbd(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKKbd=function(_M){
/* v364: 文字を入力する時の見え方の優先順位(きんきんさん指定のUIルール): 1 入力欄 2 再生画面 3 音声波形 4 その他。
   字幕/ナレーションページで入力欄に触ると、上の固定エリア(#t_stk)のボタン類を隠し、入らなければ波形→再生画面の順で小さく/隠して入力欄を見せる */

/* v896: 入力欄とキーボードのつながりが切れて、キーボードは出ているのに文字が入らない(Android)。入力欄をタップし直したら作り直す */
/* v918: v896の作り直し(タップし直しても直らなかった理由が2つあった)。
   ① 消す(⌫)はつながりが切れていても効くので、消しただけで「入った」と数えていた → 文字が入った時(insert～・変換)だけ数える
   ② 外してすぐ同じ入力欄に入れ直しても、ブラウザは「変わっていない」と見てキーボードとのつながりを作り直さない
      → いったん見えない別の入力欄に移してから戻す(入力欄が2回変わるので必ず作り直す。キーボードは閉じない)
   ③ 変換のキー(229)が来たのに何も入らない時も、自動で作り直す */

/* 元の場所で動く文(本体が _kbd.$run() で呼ぶ) */
function $run(){
{const KB={on:false,el:null};const stk=()=>_M.$('t_stk'),pl=()=>_M.$('t_pl'),wf=()=>_M.$('t_wf');
 const isIn=e=>e&&(e.tagName==='TEXTAREA'||(e.tagName==='INPUT'&&/^(text|search|)$/.test(e.type)))&&e.closest('#s4')&&!e.closest('#t_stk');
 function reset(){const S=stk();if(!S)return;document.documentElement.classList.remove('kbd');[...S.children].forEach(c=>c.style.display=c._kd!=null?c._kd:'');[...S.children].forEach(c=>delete c._kd);const P=pl();if(P){P.style.width='';P.style.margin=''}}
 function fit(){const S=stk(),P=pl(),W=wf(),e=KB.el;if(!S||!P||!e||!KB.on)return;
   [...S.children].forEach(c=>{if(c._kd==null)c._kd=c.style.display;if(c!==P&&c!==W)c.style.display='none'});if(W)W.style.display=W._kd;P.style.width='';P.style.margin='';
   const vh=(window.visualViewport?visualViewport.height:innerHeight),need=Math.min(e.getBoundingClientRect().height,150)+12;
   let room=vh-need;const wh=W?W.getBoundingClientRect().height:0;
   if(S.getBoundingClientRect().height>room&&W){W.style.display='none'}
   const ph=P.getBoundingClientRect().height,rest=room-(W&&W.style.display!=='none'?wh:0);
   if(ph>rest){const h=Math.max(70,rest),w=Math.min(P.parentElement.clientWidth,h*16/9);P.style.width=w+'px';P.style.margin='0 auto'}
   requestAnimationFrame(()=>{const sb=S.getBoundingClientRect().bottom,r=e.getBoundingClientRect(),vt=window.visualViewport?visualViewport.offsetTop:0;const want=sb+6;if(r.top<want||r.top+Math.min(r.height,150)>vt+vh)window.scrollBy(0,r.top-want)})}
 document.addEventListener('focusin',ev=>{if(!isIn(ev.target))return;KB.on=true;KB.el=ev.target;document.documentElement.classList.add('kbd');fit();[150,400,800].forEach(t=>setTimeout(fit,t))});
 document.addEventListener('focusout',ev=>{if(ev.target!==KB.el)return;setTimeout(()=>{if(document.activeElement===KB.el)return;KB.on=false;KB.el=null;reset()},120)});
 if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(KB.on)fit()})}
{const ok=e=>e&&e!==hp&&(e.tagName==='TEXTAREA'||(e.tagName==='INPUT'&&/^(text|search|url|email|tel|number|password|)$/.test(e.type)))&&!e.readOnly&&!e.disabled&&!e.onblur;
 let hp=null;const helper=()=>{if(hp&&hp.isConnected)return hp;hp=document.createElement('textarea');hp.id='imeHp';hp.tabIndex=-1;hp.setAttribute('aria-hidden','true');
   hp.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;border:0;padding:0;margin:0;font-size:16px;resize:none;pointer-events:none;z-index:-1';document.body.appendChild(hp);return hp};
 const got=e=>{const t=e.target;if(!ok(t))return;t._imeAny=Date.now();if((e.type==='beforeinput'||e.type==='input')&&/^(delete|history|format)/.test(e.inputType||''))return;t._imeOK=1};
 ['beforeinput','input','compositionstart','compositionupdate','compositionend'].forEach(k=>document.addEventListener(k,got,true));
 document.addEventListener('focusin',e=>{const t=e.target;if(ok(t)&&!t._imeRe)t._imeOK=0},true);
 const re=t=>{if(t._imeRe)return;t._imeRe=1;let a=0,b=0;try{a=t.selectionStart;b=t.selectionEnd}catch(_){}const h=helper();
   const back=()=>{try{if(t.isConnected&&document.activeElement===h){t.focus({preventScroll:true});try{t.setSelectionRange(a,b)}catch(_){}}}catch(_){}t._imeRe=0;t._imeN=(t._imeN||0)+1};
   try{h.focus({preventScroll:true})}catch(_){}if(document.activeElement!==h){t._imeRe=0;return}
   let n=0;const f=()=>{if(++n<3)requestAnimationFrame(f);else setTimeout(back,30)};requestAnimationFrame(f);setTimeout(()=>{if(t._imeRe)back()},250)};
 /* 指を離した後のタップでカーソルが動き終わってから入れ直す */
 document.addEventListener('touchend',e=>{const t=document.activeElement;if(!ok(t)||t._imeOK||!(e.target===t||(t.contains&&t.contains(e.target))))return;setTimeout(()=>{if(document.activeElement===t&&!t._imeOK)re(t)},60)},true);
 document.addEventListener('keydown',e=>{const t=e.target;if(e.keyCode!==229||!ok(t))return;const k0=Date.now();setTimeout(()=>{if(document.activeElement===t&&!t._imeRe&&!((t._imeAny||0)>=k0))re(t)},350)},true);
 window.__imeRe=t=>re(t||document.activeElement)}
}
return{$run}};
