/* 爆速動画: 共通の画面部品(v1074 で index.html から分けた部品)。
 - cdlg(文,[[ボタン名,押した時,class]…],{x}) : 確認の窓(暗い幕・ボタンを縦に並べる。開いて0.45秒はタップを無視)
 - flashSel(文) : 画面下に少しだけ出るお知らせ(2.2秒)
 - ldO.show/set/hide : 読み込み待ちのバイクのアニメ
 外に出すのは window.BKUI 1つだけ。index.html の本体は const {cdlg,flashSel,ldO}=window.BKUI で受け取る。
 同じ種類の窓・お知らせはここを直せば全部の画面に効く(コピペで増やさない)。 */
(()=>{
/* v583: 読み込み待ちの表示はバイクが でこぼこ道を走るアニメ(背景を少し暗く)。ldO.show(文字,{delay:ms}) は id を返し、ldO.hide(id) はその表示の時だけ消す。文字の「3/10」は下の棒にも出す */
const ldO=(()=>{let o=null,tm=null,dt=null,raf=0,cur=0,seq=0;const st=document.createElement('style');
  st.textContent='#ldO{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)}#ldO .bl-box{width:min(260px,80%);padding:14px 14px 16px;border-radius:18px;background:rgba(20,22,26,.85);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.14);text-align:center;color:#f2f0eb;font:14px/1.5 sans-serif}#ldO canvas{display:block;width:200px;height:96px;margin:0 auto 6px;max-width:100%}#ldO b{display:block;font-size:15px;margin-bottom:10px}#ldO .bl-bar{height:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}#ldO .bl-bar i{display:block;height:100%;width:0;background:#f2f0eb;transition:width .3s}#ldO .bl-stop{margin-top:12px;min-height:40px;padding:0 18px;border-radius:20px;background:rgba(255,255,255,.12);color:#f2f0eb;border:1px solid rgba(255,255,255,.35);font-size:14px}';document.head.appendChild(st);
  const COLOR='#ffb020',INK='#1c1c1e',SIZE=11.25;
  const bike=c=>{c.lineWidth=2;c.strokeStyle=INK;c.lineCap='round';c.lineJoin='round';c.beginPath();c.arc(5.8,15.6,3.4,0,Math.PI*2);c.stroke();c.beginPath();c.arc(18.2,15.6,3.4,0,Math.PI*2);c.stroke();
    c.beginPath();c.moveTo(5.8,15.6);c.lineTo(9.6,15.6);c.lineTo(12.8,11.2);c.lineTo(8.2,11.2);c.closePath();c.stroke();c.beginPath();c.moveTo(7.2,10.2);c.lineTo(14.8,10.2);c.stroke();
    c.beginPath();c.moveTo(18.2,15.6);c.lineTo(15.6,7.6);c.lineTo(17.8,7);c.stroke();c.beginPath();c.moveTo(14.8,10.2);c.lineTo(16.4,10.2);c.stroke()};
  const marker=g=>{const R=SIZE;g.beginPath();g.arc(0,0,R*1.45,0,Math.PI*2);g.fillStyle='rgba(255,176,32,.22)';g.fill();g.beginPath();g.arc(0,0,R,0,Math.PI*2);g.fillStyle=COLOR;g.fill();g.strokeStyle=INK;g.lineWidth=2.2;g.stroke();
    g.save();const sc=(R*1.5)/24;g.scale(sc,sc);g.translate(-12,-12.6);bike(g);g.restore()};
  const bump=x=>{const k=((x%46)+46)%46;return k<16?-Math.sin(k/16*Math.PI)*6:k>30&&k<36?-Math.sin((k-30)/6*Math.PI)*2.5:0};
  const setT=(t,pp)=>{o.querySelector('b').textContent=t;const m=/(\d+)\s*\/\s*(\d+)/.exec(t||''),bar=o.querySelector('.bl-bar'),f=pp!=null?pp:m&&+m[2]?m[1]/m[2]:null;bar.style.visibility=f!=null?'visible':'hidden';o.querySelector('.bl-bar i').style.width=f!=null?(Math.max(0,Math.min(1,f))*100).toFixed(1)+'%':'0%'};
  const start=()=>{if(o)return;o=document.createElement('div');o.id='ldO';o.innerHTML='<div class="bl-box"><canvas></canvas><b></b><div class="bl-bar"><i></i></div><button class="bl-stop" hidden>読み込みを止める</button></div>';document.body.appendChild(o);
    const cv=o.querySelector('canvas'),t0=performance.now(),dpr=Math.min(3,devicePixelRatio||1),W=200,H=96,gy=72;cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext('2d');
    const loop=now=>{if(!o||!o.isConnected){raf=0;return}const t=(now-t0)/1000,off=t*70;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
      g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2.5;g.lineCap='round';g.beginPath();for(let x=0;x<=W;x+=2){const y=gy+bump(x+off);x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
      g.fillStyle='rgba(255,255,255,.25)';for(let k=0;k<6;k++){const x=((k*41-off)%246+246)%246-23;g.fillRect(x,gy+10,10,2)}
      const cx=W/2,y0=bump(cx+off),y1=bump(cx+8+off),ym=bump(cx-8+off),ang=Math.atan2(y1-ym,16),jig=Math.sin(t*22)*0.6;
      g.save();g.translate(cx,gy+Math.min(y0,(y1+ym)/2)-15+jig);g.rotate(ang);marker(g);g.restore();raf=requestAnimationFrame(loop)};
    raf=requestAnimationFrame(loop)};
  return {show(t,opt){const id=++seq;cur=id;clearTimeout(tm);clearTimeout(dt);t=t||'読み込み中…';const go=()=>{if(cur!==id)return;start();setT(t,opt&&opt.p);/* v611: opt.stop=「読み込みを止める」ボタン(押すとこの表示を消して stop を呼ぶ) */{const b=o.querySelector('.bl-stop'),f=opt&&opt.stop;b.hidden=!f;b.onclick=f?()=>{this.hide();try{f()}catch(e){}}:null}tm=setTimeout(()=>this.hide(),90000)};
      if(opt&&opt.delay&&!o)dt=setTimeout(go,opt.delay);else go();return id},
    /* 表示中の文字と進み具合だけ変える */set(id,t,pp){if(id!==cur||!o)return false;setT(t,pp);return true},
    hide(id){if(id!=null&&id!==cur)return;clearTimeout(tm);clearTimeout(dt);cur=0;if(o){o.remove();o=null}}}})();

function cdlg(msg,btns,opt){
  const old=document.querySelector('.cdlg');if(old)old.remove();
  const w=document.createElement('div');w.className='cdlg';const c=document.createElement('div');
  const p=document.createElement('p');p.textContent=msg;c.appendChild(p);
  const close=()=>w.remove(),t0=Date.now(),early=()=>Date.now()-t0<450;
  btns.forEach(([t,fn,cls])=>{const b=document.createElement('button');b.textContent=t;if(cls)b.className=cls;b.onclick=()=>{if(early())return;close();if(fn)fn()};c.appendChild(b)});
  /* v704: ×(右上)で閉じる */if(opt&&opt.x){const x=document.createElement('button');x.className='x';x.textContent='×';x.setAttribute('aria-label','閉じる');x.onclick=()=>{if(early())return;close()};c.appendChild(x)}
  w.addEventListener('click',e=>{if(e.target===w&&!early())close()});w.appendChild(c);document.body.appendChild(w);
}

function flashSel(m){
  let d=document.getElementById('toast');
  if(!d){d=document.createElement('div');d.id='toast';d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:90px;z-index:300;background:var(--fg);color:var(--bg);padding:10px 16px;border-radius:20px;font-size:14px;pointer-events:none;max-width:90vw';document.body.appendChild(d)}
  d.textContent=m;d.style.display='block';
  clearTimeout(flashSel.h);flashSel.h=setTimeout(()=>{d.style.display='none'},2200);
}
window.BKUI=Object.freeze({cdlg,flashSel,ldO});
})();
