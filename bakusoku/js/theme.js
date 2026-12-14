/* v1100: 部品分け 本体から切り出し — アプリの色の調整(themeGet・themeApply・themeSet)(tools/extract-part.js で作った)。
   window.BKTheme(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKTheme=function(_M){
/* v365: アプリの色の調整。l=明るさ(全部の色に足す) b=青み(%)。localStorage 'theme' */
const THEME_C={bg:[20,21,24],panel:[28,29,32],btn:[43,44,48],btnl:[61,62,67],line:[51,52,58],bgb:[15,16,18],sec:[42,43,48]};
function themeGet(){try{const t=JSON.parse(localStorage.getItem('theme')||'null');if(t)return{l:t.l||0,b:t.b==null?100:t.b}}catch(e){}return{l:0,b:100}}
function themeHex(c,t){const r=c[0]+t.l,f=v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0');return'#'+f(r)+f(r+(c[1]-c[0])*t.b/100)+f(r+(c[2]-c[0])*t.b/100)}
function themeApply(){const t=themeGet(),d=document.documentElement.style;Object.entries(THEME_C).forEach(([k,c])=>{if(t.l===0&&t.b===100)d.removeProperty('--'+k);else d.setProperty('--'+k,themeHex(c,t))})}
function themeSet(t){try{localStorage.setItem('theme',JSON.stringify(t))}catch(e){}themeApply()}

/* 元の場所で動く文(本体が _theme.$run() で呼ぶ) */
function $run(){
themeApply();
}
return{THEME_C,themeGet,themeHex,themeSet,$run}};
