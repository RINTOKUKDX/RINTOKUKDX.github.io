/* v1091: 部品分け 本体から切り出し — インスペクタ(クリップの設定の窓)・つまみ・挿入(tools/extract-part.js で作った)。
   window.BKIns(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKIns=function(_M){

function insDlg(title,make,keep){
  /* v588: keep=再生ヘッドに付いて開き直す時(止めない・開いていた項目をそのまま) */if(!keep)_M.pausePreview();const old=_M.$('insP');if(old)old.remove();try{insMark()}catch(e){}
  const w=document.createElement('div');w.id='insP';
  const place=()=>{const r=_M.$('pc').getBoundingClientRect(),h=document.querySelector('#s2 .tlhead'),hr=h&&h.offsetParent?h.getBoundingClientRect():null;/* v525: 再生・↺↻のある列を隠さない */w.style.top=Math.max(40,Math.min(innerHeight-200,Math.max(r.bottom+6,hr?hr.bottom+4:0)))+'px'};place();
  const hd=document.createElement('div');hd.className='ih';const tt=document.createElement('b');tt.textContent=title;
  const close=()=>{w.remove();removeEventListener('resize',place);try{insMark()}catch(e){}};addEventListener('resize',place);
  const x=document.createElement('button');x.textContent='✕';x.style.width='34px';x.onclick=close;hd.append(tt,x);w.appendChild(hd);
  const M={close,btn:(t,f,css)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;if(css)b.style.cssText+=';'+css;return b},w};
  const D=make(M),tabs=D.tabs||[{t:'',secs:D.secs}];let ti=Math.min(D.tab||0,tabs.length-1);
  const tb=document.createElement('div');tb.className='tabs';const body=document.createElement('div');body.className='ib';
  const tbs=tabs.map((T,k)=>{const b=M.btn(T.t,()=>{ti=k;show()});tb.appendChild(b);return b});if(tabs.length>1)w.appendChild(tb);w.appendChild(body);
  const ft=document.createElement('div');ft.className='ft';(D.foot||[]).forEach(([t,f])=>ft.appendChild(M.btn(t,()=>f(ti))));if(ft.children.length)w.appendChild(ft);
  M.tab=()=>ti;
  function show(){tbs.forEach((b,k)=>b.className=k===ti?'on':'');body.innerHTML='';let open=keep&&keep.open!=null&&keep.tab===ti?keep.open:-1;const H=[];M.open=()=>open;
    tabs[ti].secs.forEach((sc,k)=>{const h=document.createElement('button');h.className='sh';h.innerHTML='<i class="dot"></i><span></span><i class="ar"></i>';h.children[1].textContent=sc.t;
      const box=document.createElement('div');box.className='sb';h.onclick=sc.tap?sc.tap:()=>{open=open===k?-1:k;upd()};if(sc.tap)h.classList.add('tap');body.append(h,box);H.push([h,box,sc]);sc.build(box)});
    function upd(){H.forEach(([h,b,sc],k)=>{if(sc.tap){b.hidden=true;h.lastChild.textContent='›';return}b.hidden=k!==open;h.classList.toggle('op',k===open);h.lastChild.textContent=k===open?'▾':'▸';h.classList.toggle('ch',!!(sc.on&&sc.on()))})}
    M.upd=upd;upd();(D.K?[].concat(D.K):[]).forEach(K=>K.draw())}
  show();document.body.appendChild(w);/* v897: 再生画面と再生・↺↻の列だけ触れる。外をタップ=閉じる */window.gdHole&&gdHole(w,{holes:()=>window.gdVid().concat([...document.querySelectorAll('#s2:not([hidden]) .tlhead')]),close});return M}
/* 設定の部品。tg()=設定を入れる物の一覧, get(o,k)(無ければ初期値), set(o,k,v)(v=null で初期値に戻す), ch(k)=変更の後, first()=最初の変更の前(元に戻す用) */
function insKit(M,tg,get,set,ch,first){
  let pushed=false;const ds=[];const draw=()=>{ds.forEach(f=>f());M.upd&&M.upd()};
  const put=async(k,v)=>{if(!pushed){pushed=true;first&&first()}tg().forEach(o=>set(o,k,v));draw();await ch(k)};
  const row=(box,lb,...els)=>{const r=document.createElement('div');r.className='r';const l=document.createElement('span');l.textContent=lb;r.appendChild(l);els.forEach(e=>r.appendChild(e));box.appendChild(r);return r};
  const rs=k=>M.btn('↺',()=>put(k,null),'');const g=k=>get(tg()[0],k);
  const K={draw,put,
    stp(box,lb,k,mn,mx,d,fm){const sl=document.createElement('input');sl.type='range';sl.min=mn;sl.max=mx;sl.step=d;const v=document.createElement('div');v.className='v';const r=rs(k);r.className='rs';
      sl.oninput=()=>put(k,+sl.value);row(box,lb,sl,v,r);ds.push(()=>{const x=g(k);if(document.activeElement!==sl)sl.value=x;v.textContent=fm(x)})},
    chs(box,lb,k,opts){const s=document.createElement('div');s.className='seg';const bs=opts.map((t,j)=>{const b=M.btn(t,()=>put(k,j));s.appendChild(b);return b});
      row(box,lb,s);ds.push(()=>bs.forEach((b,j)=>b.setAttribute('aria-pressed',String((g(k)||0)===j))))},
    tog(box,lb,k,on){const b=M.btn('',()=>put(k,!g(k)),'min-width:64px');row(box,lb,b);ds.push(()=>{const x=!!g(k);b.textContent=x?'オン':'オフ';b.setAttribute('aria-pressed',String(x))})},
    icons(box,lb,list){const s=document.createElement('div');s.className='seg';s.style.flex='none';const bs=list.map(([k,ic])=>{const b=M.btn(ic,()=>put(k,!g(k)),'min-width:44px;font-size:16px');s.appendChild(b);return[b,k]});
      row(box,lb,s);ds.push(()=>bs.forEach(([b,k])=>b.setAttribute('aria-pressed',String(!!g(k)))))},
    any:keys=>()=>tg().some(o=>keys.some(k=>{const x=get(o,k),d0=get({},k);return x!==d0&&!(x==null&&!d0)}))};
  return K}
const pct=x=>Math.round(x*100)+'%',sec=x=>x.toFixed(1)+'秒',sgn=x=>(x>0?'+':'')+Math.round(x),LV=['切','弱','中','強'];
/* 色のフィルター(プリセット) */
const FXP=[['なし',''],['モノクロ','grayscale(1)'],['セピア','sepia(.8)'],['ビビッド','saturate(1.5) contrast(1.1)'],['レトロ','sepia(.35) contrast(.9) saturate(.8)'],['クール','saturate(.9) hue-rotate(-12deg) brightness(1.03)'],['ウォーム','sepia(.25) saturate(1.2)'],['ドラマ','contrast(1.35) saturate(.75) brightness(.95)']];
/* v709: 字幕テンプレートのフィルター(別のscript)でも使う */
/* 音声の項目(動画の音・ナレーション・BGM 共通) */
function insAudio(K,box,bgm){
  K.stp(box,'音量','vol',0,2,0.01,pct);K.tog(box,'ミュート','m');
  K.stp(box,'フェードイン','fi',0,10,0.1,sec);K.stp(box,'フェードアウト','fo',0,10,0.1,sec);
  K.tog(box,'ノーマライズ','nm');
  K.chs(box,'声の強調','vo',LV);K.chs(box,'ノイズ除去','nz',LV);
  if(bgm)K.chs(box,'声のじゃまな音域カット','cut',LV)}
/* 音のフィルター: 入力 n から 出力を返す */
function audFx(ctx,o,n){const add=f=>{n.connect(f);n=f};if(!o)return n;
  if(o.nz){const h=ctx.createBiquadFilter();h.type='highpass';h.frequency.value=[0,60,90,130][o.nz];add(h);const l=ctx.createBiquadFilter();l.type='lowpass';l.frequency.value=[0,12000,9000,7000][o.nz];add(l)}
  if(o.vo){const q=ctx.createBiquadFilter();q.type='peaking';q.frequency.value=3000;q.Q.value=0.8;q.gain.value=[0,3,5,8][o.vo];add(q);const s=ctx.createBiquadFilter();s.type='lowshelf';s.frequency.value=200;s.gain.value=-[0,1,2,3][o.vo];add(s)}
  return n}
const audNm=o=>o&&o.nm&&o.nmG?o.nmG:1;
/* ノーマライズの倍率(波形の一番大きい所を -1dB に。最大8倍) */
const pkMax=(p,a,b)=>{let m=0;if(!p)return 0;for(let i=Math.max(0,Math.floor(a*50));i<Math.min(p.length,Math.ceil(b*50));i++)if(p[i]>m)m=p[i];return m};
const nmGain=m=>{const pk=Math.pow(m/255,2);return pk>0.001?Math.min(8,0.89/pk):1};
const fxC=f=>f?JSON.parse(JSON.stringify(f)):undefined;
const segA=s=>(s&&s.fx&&s.fx.a)||{},segV=s=>(s&&s.fx&&s.fx.v)||null;
/* 動画ブロック = 同じ動画が続く所(タイムラインで1つに見えている所) */
function visBlk(i){const c=_M.segs[i]&&_M.segs[i].clip;let a=i,b=i;if(!c)return[i,i];const n=_M.segs[i].cn;/* v886: コーナーの境目でも分ける */while(a>0&&_M.segs[a-1].clip===c&&_M.segs[a-1].cn===n&&!_M.segs[a].sp)a--;while(b<_M.segs.length-1&&_M.segs[b+1].clip===c&&_M.segs[b+1].cn===n&&!_M.segs[b+1].sp)b++;return[a,b]}
/* 動画の音の倍率(音量・ミュート・ノーマライズ・ブロックの頭と終わりのフェード) */
/* v678: 音量のキーフレーム。fx.a.vk=[[元動画の秒,音量],...]。間は直線でつなぐ。前後は端の値 */
function vkAt(vk,t){if(!vk||!vk.length)return null;if(t<=vk[0][0])return vk[0][1];for(let i=1;i<vk.length;i++){const[a,x]=vk[i-1],[b,y]=vk[i];if(t<=b)return b>a?x+(y-x)*(t-a)/(b-a):y}return vk[vk.length-1][1]}
function audG(i,t){const s=_M.segs[i];if(!s||!s.clip)return 1;const u=segA(s);if(u.m)return 0;let g=(u.vk&&u.vk.length?vkAt(u.vk,t):u.vol==null?_M.tltV():u.vol)*audNm(u);
  const[a,b]=visBlk(i),fi=segA(_M.segs[a]).fi||0,fo=segA(_M.segs[b]).fo||0;
  /* v670: 次とクロスディゾルブする所は前の音を下げる */{const N=_M.segs[b+1],xd=N&&N.clip&&segF(N).xd;if(xd){const e2=_M.cumAt(b)+_M.segD(_M.segs[b]),x2=_M.cumAt(i)+(t-s.start)/_M.spdOf(s);if(e2-x2<xd)g*=1-fcv(segF(N).xdc)(Math.max(0,Math.min(1,1-(e2-x2)/xd)))}}
  if(!fi&&!fo)return g;
  const ba=_M.cumAt(a),bb=_M.cumAt(b)+(_M.segD(_M.segs[b])),x=_M.cumAt(i)+(t-s.start)/_M.spdOf(s);
  /* v664: 曲線(fic/foc) */if(fi&&x-ba<fi)g*=fcv(segA(_M.segs[a]).fic)(Math.max(0,Math.min(1,(x-ba)/fi)));if(fo&&bb-x<fo)g*=fcv(segA(_M.segs[b]).foc)(Math.max(0,Math.min(1,(bb-x)/fo)));return g}
/* v664: クリップの四隅の□でフェード。左上=動画のフェードイン(音声も一緒)、右上=動画のフェードアウト(音声も一緒)、左下=音声だけのフェードイン、右下=音声だけのフェードアウト。
   動画は s.fx.fd {vi,vo,vic,voc}(まとまりの最初/最後のブロックに入れる)、音声は今までの s.fx.a.fi/fo に曲線 fic/foc を足した。曲線は lin/in/out/s。チェックした曲線が新しいフェードのデフォルト */
const FCV={lin:x=>x,in:x=>x*x,out:x=>1-(1-x)*(1-x),s:x=>x*x*(3-2*x)},FCN={lin:'直線',in:'ゆっくり始まる',out:'ゆっくり終わる',s:'S字'};
/* v893: 曲線の□デフォルトは廃止。並び(fdOrd)の一番上=新しいフェードの曲線。前のデフォルト(fdCurve)は一番上へ */
const fdOrd=()=>{let a=null;try{a=JSON.parse(localStorage.getItem('fdOrd')||'null')}catch(e){}const K=Object.keys(FCV);if(!Array.isArray(a)){a=K.slice();let d=null;try{d=localStorage.getItem('fdCurve')}catch(e){}if(FCV[d])a=[d,...a.filter(x=>x!==d)]}a=a.filter(x=>FCV[x]);K.forEach(x=>{if(!a.includes(x))a.push(x)});return [...new Set(a)]};
const fcv=k=>FCV[k]||FCV.lin,fdDef=()=>fdOrd()[0]||'lin';
const segF=s=>(s&&s.fx&&s.fx.fd)||{};
function fdPut(s,part,k,v){s.fx=fxC(s.fx)||{};const o=s.fx[part]=s.fx[part]||{};if(v==null||v===0||v==='')delete o[k];else o[k]=v;if(!Object.keys(o).length)delete s.fx[part];if(!Object.keys(s.fx).length)delete s.fx}
/* 動画のフェードの濃さ(0〜1)。t=全体の時刻 */
function vFadeAt(t){const L=_M.locate(t),i=L&&L.i,s=_M.segs[i];if(!s||!s.clip)return 1;const[a,b]=visBlk(i),A=segF(_M.segs[a]),B=segF(_M.segs[b]),vi=A.vi||0,vo=B.vo||0;if(!vi&&!vo)return 1;
  const ba=_M.cumAt(a),bb=_M.cumAt(b)+_M.segD(_M.segs[b]);let g=1;if(vi&&t-ba<vi)g*=fcv(A.vic)(Math.max(0,Math.min(1,(t-ba)/vi)));if(vo&&bb-t<vo)g*=fcv(B.voc)(Math.max(0,Math.min(1,(bb-t)/vo)));return g}
/* 曲線の形の小さい絵(SVGのpath)。w×h の箱で、左下→右上 */
const fdPath=(k,x0,y0,w,h,n=16)=>{let d='';for(let j=0;j<=n;j++){const u=j/n;d+=(j?'L':'M')+(x0+u*w).toFixed(1)+' '+(y0-fcv(k)(u)*h).toFixed(1)}return d};
/* v670: クロスディゾルブ。次のまとまりの頭のブロック H に fx.fd.xd(秒)・xdc(曲線)。H.start を xd 分だけ後ろにずらして(全体が短くなる)、
   前のまとまりの最後 xd 秒に、H の削った頭を「上の動画」と同じしくみで重ねて描く(ovAt)。音は前を (1-曲線)、H の頭を 曲線 で混ぜる */
function xdList(){const R=[];let x=0;for(let i=0;i<_M.segs.length;i++){const s=_M.segs[i],d=segF(s).xd||0;
  if(d>0&&i>0&&s.clip&&_M.segs[i-1].clip&&visBlk(i)[0]===i){const K=_M.spdOf(s);R.push({lane:8,xd:true,i,start:x-d,end:x,off:s.start-d*K,spd:K,xdc:segF(s).xdc||'lin',ck:s.clip.key,clip:s.clip,fx:{v:segV(s)}})}x+=_M.segD(s)}return R}
const xdAt=t=>{if(!_M.segs.some(s=>s.fx&&s.fx.fd&&s.fx.fd.xd))return undefined;return xdList().find(r=>t>=r.start&&t<r.end)};
const xdNx=i=>{const b=visBlk(i)[1],N=_M.segs[b+1];return !!(N&&N.clip&&segF(N).xd>0)};
/* 選んでいるクリップに□と三角形を出す */
function fdHandles(cv){
  if(_M.actLane!==0||!_M.selVid||!_M.segs.includes(_M.selVid)||!_M.selVid.clip)return;
  const L0=cv.querySelector('.lane[data-ln="0"]'),L7=cv.querySelector('.lane[data-ln="7"]');if(!L0)return;
  const k=_M.segs.indexOf(_M.selVid),[a,b]=visBlk(k),sa=_M.segs[a],sb=_M.segs[b],t0=_M.cumAt(a),t1=_M.cumAt(b)+_M.segD(sb),D=t1-t0,V=_M.viewR();
  if(_M.cview&&(t1<=V.a||t0>=V.b))return;
  const NS='http://www.w3.org/2000/svg',P=fdHandles.pend;
  const prevOK=a>0&&!!_M.segs[a-1].clip,nextN=_M.segs[b+1]&&_M.segs[b+1].clip?_M.segs[b+1]:null;
  const xdIn=P&&P.k==='vi'?P.d:(prevOK?segF(sa).xd||0:0),xdOut=P&&P.k==='vo'?P.d:(nextN?segF(nextN).xd||0:0);
  const geo=ln=>{const H=ln.clientHeight||_M.laneH(+ln.dataset.ln);return{H,top:ln.classList.contains('mg7')?0:4,bot:ln.classList.contains('mg0')?H:H-4}};
  const lpBind=(el,key)=>{el.style.pointerEvents='auto';el.addEventListener('pointerdown',e=>{e.stopPropagation();_M.dragBusy=true;const T=setTimeout(()=>{_M.buzz();fdMenu(key)},500),x1=e.clientX,c2=()=>{clearTimeout(T);removeEventListener('pointerup',c2,true);removeEventListener('pointermove',m2,true)},m2=ev=>{if(Math.abs(ev.clientX-x1)>8)c2()};addEventListener('pointerup',c2,true);addEventListener('pointermove',m2,true)});el.addEventListener('click',e=>e.stopPropagation())};
  const tri=(ln,x0,len,dir,k0,col,key)=>{if(!ln||!(len>0))return;const{H,top,bot}=geo(ln);
    const sv=document.createElementNS(NS,'svg');sv.setAttribute('class','fdtri');const w=Math.max(1,len*_M.pps);sv.style.cssText='position:absolute;top:0;height:'+H+'px;z-index:6;overflow:visible;pointer-events:none;left:'+(dir>0?x0:x0-w)+'px;width:'+w+'px';
    const p=document.createElementNS(NS,'path'),q=document.createElementNS(NS,'path');const c=fdPath(k0,0,bot,w,bot-top);
    /* フェードの所(薄い色の三角形)。右側は左右反転。v668: 音声は左上(動画の線と同じ起点)から下の□へ。上下反転 */const fv=key[0]==='a'?' translate(0,'+(top+bot)+') scale(1,-1)':'',tf=(dir>0?'':'translate('+w+',0) scale(-1,1)')+fv;p.setAttribute('d',c+' L0 '+top+' Z');p.setAttribute('transform',tf);p.setAttribute('fill',col);p.setAttribute('fill-opacity','.35');
    q.setAttribute('d',c);q.setAttribute('transform',tf);q.setAttribute('fill','none');q.setAttribute('stroke','#fff');q.setAttribute('stroke-width','2');sv.append(p,q);lpBind(p,key);ln.appendChild(sv)};
  /* クロスディゾルブの所: 境目 xb の手前 d 秒に ×(前=下がる線・次=上がる線) */
  const xdraw=(ln,xb,d,c,key,audio)=>{if(!ln||!(d>0))return;const{H,top,bot}=geo(ln),w=Math.max(1,d*_M.pps);
    const sv=document.createElementNS(NS,'svg');sv.setAttribute('class','fdtri xdv');sv.style.cssText='position:absolute;top:0;height:'+H+'px;z-index:6;overflow:visible;pointer-events:none;left:'+(xb-w)+'px;width:'+w+'px';
    const up=fdPath(c,0,bot,w,bot-top),fl=document.createElementNS(NS,'path'),l1=document.createElementNS(NS,'path'),l2=document.createElementNS(NS,'path');
    fl.setAttribute('d','M0 '+top+' L'+w+' '+top+' L'+w+' '+bot+' L0 '+bot+' Z');fl.setAttribute('fill',audio?'#4aa3ff':'#fff');fl.setAttribute('fill-opacity','.18');
    l1.setAttribute('d',up);l2.setAttribute('d',up);l2.setAttribute('transform','translate('+w+',0) scale(-1,1)');[l1,l2].forEach(l=>{l.setAttribute('fill','none');l.setAttribute('stroke','#fff');l.setAttribute('stroke-width','2')});
    sv.append(fl,l1,l2);lpBind(fl,key);ln.appendChild(sv)};
  const vi=segF(sa).vi||0,vo=segF(sb).vo||0,ai=segA(sa).fi||0,ao=segA(sb).fo||0,x0=t0*_M.pps,x1=t1*_M.pps;
  if(xdIn>0){xdraw(L0,x0,xdIn,P&&P.k==='vi'?(segF(sa).xdc||fdDef()):segF(sa).xdc,'xi');xdraw(L7,x0,xdIn,segF(sa).xdc,'xi',true)}else tri(L0,x0,vi,1,segF(sa).vic,'#000','vi');
  if(xdOut>0){const c=nextN&&segF(nextN).xdc||fdDef();xdraw(L0,x1,xdOut,c,'xo');xdraw(L7,x1,xdOut,c,'xo',true)}else tri(L0,x1,vo,-1,segF(sb).voc,'#000','vo');
  if(!(xdIn>0))tri(L7,x0,ai,1,segA(sa).fic,'#4aa3ff','ai');if(!(xdOut>0))tri(L7,x1,ao,-1,segA(sb).foc,'#4aa3ff','ao');
  const box=(ln,key,x,bottom)=>{if(!ln)return;if(fdHandles.drag===key){const o=ln.querySelector('.fdh[data-k="'+key+'"]');if(o){o.style.left=x+'px';return}}const h=document.createElement('div');h.className='fdh';h.dataset.k=key;
    h.style.cssText='position:absolute;z-index:70;width:22px;height:22px;margin-left:-11px;box-sizing:border-box;border:2px solid #fff;background:rgba(0,0,0,.55);border-radius:3px;touch-action:none;'+(bottom?'bottom:-7px;':'top:-7px;')+'left:'+x+'px';/* v787: □の中心をクリップの角に */
    h.addEventListener('click',e=>e.stopPropagation());
    h.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();_M.dragBusy=true;_M.pausePreview();try{h.setPointerCapture(e.pointerId)}catch(_){}
      const sx=e.clientX,vid=key[0]==='v',inS=key[1]==='i',S=inS?sa:sb,ot=inS?(vid?segF(sb).vo:segA(sb).fo):(vid?segF(sa).vi:segA(sa).fi);
      /* クロスディゾルブの相手: 左上=前のまとまり、右上=次のまとまり。H=次のまとまりの頭(xd を持つ方)、Aq=前のまとまりの最後 */
      const H=vid?(inS?(prevOK?sa:null):nextN):null,Aq=H?(inS?_M.segs[a-1]:sb):null,dOld=H?segF(H).xd||0:0;
      const maxX=H?Math.max(0,Math.min(_M.segD(Aq)-0.05,(H.end-(H.start-dOld*_M.spdOf(H)))/_M.spdOf(H)-0.1)):0;
      const v0=vid?(dOld>0?-dOld:(inS?vi:vo)):(inS?ai:ao);
      fdHandles.drag=key;let moved=false,hist=false,lp=setTimeout(()=>{if(!moved){_M.buzz();fdMenu(dOld>0?(inS?'xi':'xo'):key)}},550);
      const mv=ev=>{const dx=ev.clientX-sx;if(!moved&&Math.abs(dx)<6)return;if(!moved){moved=true;clearTimeout(lp)}
        let v=v0+(inS?dx:-dx)/_M.pps;
        if(v<0&&H){/* 隣へ出した=クロスディゾルブ(離した時に入れる) */let d=Math.min(-v,maxX);d=Math.round(d*20)/20;fdHandles.pend={k:key,d};if(-v>maxX+0.02)_M.flashSel('ここまでです（'+maxX.toFixed(2)+'秒）');else _M.flashSel('クロスディゾルブ '+d.toFixed(2)+'秒');
          const o=h;o.style.left=(inS?x0-d*_M.pps:x1+d*_M.pps)+'px';if(!fdHandles.q)fdHandles.q=requestAnimationFrame(()=>{fdHandles.q=0;fdRe()});return}
        fdHandles.pend=dOld>0?{k:key,d:0}:null;if(!hist){_M.segHist();hist=true}
        const mx=Math.max(0,D-(ot||0));if(v>mx){v=mx}if(v<0)v=0;v=Math.round(v*20)/20;
        const C=fdDef();if(vid){fdPut(S,'fd',inS?'vi':'vo',v);if(v&&!segF(S)[inS?'vic':'voc'])fdPut(S,'fd',inS?'vic':'voc',C)}
        /* 動画を動かした時は音声も一緒、音声は音声だけ */fdPut(S,'a',inS?'fi':'fo',v);if(v&&!segA(S)[inS?'fic':'foc'])fdPut(S,'a',inS?'fic':'foc',C);
        _M.flashSel((vid?'動画':'音声')+'のフェード'+(inS?'イン ':'アウト ')+v.toFixed(2)+'秒');if(!fdHandles.q)fdHandles.q=requestAnimationFrame(()=>{fdHandles.q=0;fdRe()})};
      const up=()=>{fdHandles.drag=null;clearTimeout(lp);h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);_M.dragBusy=false;
        const pd=fdHandles.pend;fdHandles.pend=null;if(moved&&pd&&H&&Math.abs(pd.d-dOld)>1e-6){xdSet(H,Aq,pd.d,dOld);return}if(moved){fdRe();try{_M.renderPreview()}catch(_){}}};
      h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)});
    ln.appendChild(h)};
  box(L0,'vi',xdIn>0?x0-xdIn*_M.pps:x0+vi*_M.pps,false);box(L0,'vo',xdOut>0?x1:x1-vo*_M.pps,false);if(!(xdIn>0))box(L7||null,'ai',x0+ai*_M.pps,true);if(!(xdOut>0))box(L7||null,'ao',x1-ao*_M.pps,true)}
/* クロスディゾルブを入れる・変える・消す。H の頭を削って(戻して)全体の長さを変え、後ろの字幕などもずらす */
function xdSet(H,Aq,d,dOld){const i=_M.segs.indexOf(H);if(i<0)return;_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();
  const xb=_M.cumAt(i),dl=d-dOld;H.start+=dl*_M.spdOf(H);fdPut(H,'fd','xd',d>0?d:null);
  if(d>0){if(!segF(H).xdc)fdPut(H,'fd','xdc',fdDef());fdPut(H,'fd','vi',null);fdPut(H,'fd','vic',null);fdPut(H,'a','fi',null);if(Aq){fdPut(Aq,'fd','vo',null);fdPut(Aq,'fd','voc',null);fdPut(Aq,'a','fo',null)}}else fdPut(H,'fd','xdc',null);
  _M.tlShift(xb,-dl,H.cn);if(_M.corners.length)_M.cornerSync();else _M.cornerRebase();_M.resetOut();_M.renderLanes();try{_M.renderSegs()}catch(_){}try{_M.renderPreview()}catch(_){}_M.flashSel(d>0?'クロスディゾルブ '+d.toFixed(2)+'秒':'クロスディゾルブを消しました')}
function fdRe(){const cv=_M.$('cv');if(!cv)return;cv.querySelectorAll('.fdh,.fdtri').forEach(e=>{if(!(fdHandles.drag&&e.dataset.k===fdHandles.drag))e.remove()});fdHandles(cv)}
/* v759: 動画以外のクリップ(CH・見出1・字幕・太字・ナレーション・BGM・動画2・速度表記・FX)にも、動画クリップと同じ四隅の□でフェード(上の2つだけ)。
   it.fi/fo(秒)・fic/foc(曲線)。BGM は今までの fi/fo(初期1秒/2秒)、FX は fxl.fi/fo をそのまま使う。
   ディゾルブ(CH・見出1・字幕・太字): 同じ段・同じ行でくっついている次のクリップ B に it.ixd(秒)・ixdc(曲線)。前の最後 ixd 秒の間、B を早めに出して重ねる(後ろは詰めない) */
const IT_V=[1,2,3,4,8,10,11],IT_A=[5,6],IT_X=[1,2,3,4];
const itFi=it=>it.lane===6?_M.bgmFi(it):it.lane===11?((it.fxl&&it.fxl.fi)||0):(it.fi||0);
const itFo=it=>it.lane===6?_M.bgmFo(it):it.lane===11?((it.fxl&&it.fxl.fo)||0):(it.fo||0);
function itSet(it,k,v){if(it.lane===11){it.fxl=it.fxl||{};it.fxl[k]=v||0}else if(it.lane===6)it[k]=v||0;else if(v)it[k]=v;else delete it[k];if(!v)delete it[k+'c']}
const itSame=(o,it)=>o!==it&&o.lane===it.lane&&(o.row||0)===(it.row||0)&&!o.pk;
const itPv=it=>IT_X.includes(it.lane)?_M.items.find(o=>itSame(o,it)&&o.start<it.start&&Math.abs(o.end-it.start)<0.06)||null:null;
const itNx=it=>IT_X.includes(it.lane)?_M.items.find(o=>itSame(o,it)&&o.start>it.start&&Math.abs(o.start-it.end)<0.06)||null:null;
const itOn=(it,t)=>(t>=it.start&&t<it.end)||(it.ixd>0&&t<it.start&&t>=it.start-it.ixd&&!!itPv(it));
/* 見た目の濃さ(0〜1) */
function itK(it,t){if(t<it.start){const d=it.ixd||0;return d>0?fcv(it.ixdc)(_M.clamp01(1-(it.start-t)/d)):0}
  const fi=itFi(it),fo=itFo(it);let k=1;if(fi>0&&t-it.start<fi)k*=fcv(it.fic)(_M.clamp01((t-it.start)/fi));if(fo>0&&it.end-t<fo)k*=fcv(it.foc)(_M.clamp01((it.end-t)/fo));
  if(IT_X.includes(it.lane)&&it.end-t<5){const N=itNx(it);if(N&&N.ixd>0&&it.end-t<N.ixd)k*=1-fcv(N.ixdc)(_M.clamp01(1-(it.end-t)/N.ixd))}return k}
/* 音の濃さ(ナレーション・BGM)と、音量の線を引く時刻 */
function itEnv(it,t,fi,fo){let k=1;if(fi>0)k*=t-it.start<fi?fcv(it.fic)(_M.clamp01((t-it.start)/fi)):1;if(fo>0)k*=it.end-t<fo?fcv(it.foc)(_M.clamp01((it.end-t)/fo)):1;return k}
function itEnvT(it,fi,fo){const R=[],N=12;if(fi>0)for(let j=1;j<=N;j++)R.push(it.start+fi*j/N);if(fo>0){R.push(it.end-fo);for(let j=1;j<=N;j++)R.push(it.end-fo+fo*j/N)}return R.sort((a,b)=>a-b)}
/* 薄く重ねる用の裏の絵 */
let itC=null;function itLay(W,H){if(!itC)itC=document.createElement('canvas');if(itC.width!==W||itC.height!==H){itC.width=W;itC.height=H}const c=itC.getContext('2d');c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.clearRect(0,0,W,H);return c}
function itLayOut(g,c,k,W,H){g.save();g.globalAlpha*=k;g.drawImage(c.canvas,0,0,W,H);g.restore()}
/* 選んでいるクリップに□と三角形(動画クリップの fdHandles と同じ見た目・動き) */
function itHandles(cv){const it=_M.selItem;if(!it||!_M.items.includes(it)||!(IT_V.includes(it.lane)||IT_A.includes(it.lane)))return;
  const b=_M.blkEl.get(it);if(!b||!b.parentNode||!cv.contains(b))return;const ln=b.parentNode;
  const NS='http://www.w3.org/2000/svg',P=itHandles.pend,aud=IT_A.includes(it.lane),col=aud?'#4aa3ff':'#000';
  const H=ln.clientHeight||_M.laneH(it.lane),top=b.offsetTop,bot=b.offsetTop+b.offsetHeight,x0=it.start*_M.pps,x1=it.end*_M.pps,D=it.end-it.start;
  const pv=itPv(it),nx=itNx(it),fi=itFi(it),fo=itFo(it);
  const xdIn=P&&P.k==='vi'?P.d:(pv?it.ixd||0:0),xdOut=P&&P.k==='vo'?P.d:(nx?nx.ixd||0:0);
  const lpBind=(el,key)=>{el.style.pointerEvents='auto';el.addEventListener('pointerdown',e=>{e.stopPropagation();_M.dragBusy=true;const T=setTimeout(()=>{_M.buzz();itMenu(key)},500),sx=e.clientX,c2=()=>{clearTimeout(T);_M.dragBusy=false;removeEventListener('pointerup',c2,true);removeEventListener('pointermove',m2,true)},m2=ev=>{if(Math.abs(ev.clientX-sx)>8)c2()};addEventListener('pointerup',c2,true);addEventListener('pointermove',m2,true)});el.addEventListener('click',e=>e.stopPropagation())};
  const mk=(l,w)=>{const sv=document.createElementNS(NS,'svg');sv.setAttribute('class','ittri');sv.style.cssText='position:absolute;top:0;height:'+H+'px;z-index:6;overflow:visible;pointer-events:none;left:'+l+'px;width:'+w+'px';return sv};
  const tri=(x,len,dir,k0,key)=>{if(!(len>0))return;const w=Math.max(1,Math.min(len,D)*_M.pps),sv=mk(dir>0?x:x-w,w),p=document.createElementNS(NS,'path'),q=document.createElementNS(NS,'path'),c=fdPath(k0,0,bot,w,bot-top),tf=dir>0?'':'translate('+w+',0) scale(-1,1)';
    p.setAttribute('d',c+' L0 '+top+' Z');p.setAttribute('transform',tf);p.setAttribute('fill',col);p.setAttribute('fill-opacity','.35');
    q.setAttribute('d',c);q.setAttribute('transform',tf);q.setAttribute('fill','none');q.setAttribute('stroke','#fff');q.setAttribute('stroke-width','2');sv.append(p,q);lpBind(p,key);ln.appendChild(sv)};
  const xdraw=(xb,d,c,key)=>{if(!(d>0))return;const w=Math.max(1,d*_M.pps),sv=mk(xb-w,w),up=fdPath(c,0,bot,w,bot-top),fl=document.createElementNS(NS,'path'),l1=document.createElementNS(NS,'path'),l2=document.createElementNS(NS,'path');
    fl.setAttribute('d','M0 '+top+' L'+w+' '+top+' L'+w+' '+bot+' L0 '+bot+' Z');fl.setAttribute('fill','#fff');fl.setAttribute('fill-opacity','.18');
    l1.setAttribute('d',up);l2.setAttribute('d',up);l2.setAttribute('transform','translate('+w+',0) scale(-1,1)');[l1,l2].forEach(l=>{l.setAttribute('fill','none');l.setAttribute('stroke','#fff');l.setAttribute('stroke-width','2')});
    sv.append(fl,l1,l2);lpBind(fl,key);ln.appendChild(sv)};
  if(xdIn>0)xdraw(x0,xdIn,it.ixdc||fdDef(),'xi');else tri(x0,fi,1,it.fic,'vi');
  if(xdOut>0)xdraw(x1,xdOut,nx&&nx.ixdc||fdDef(),'xo');else tri(x1,fo,-1,it.foc,'vo');
  const box=(key,x)=>{if(itHandles.drag===key){const o=ln.querySelector('.ith[data-k="'+key+'"]');if(o){o.style.left=x+'px';return}}const h=document.createElement('div');h.className='ith';h.dataset.k=key;
    h.style.cssText='position:absolute;z-index:70;width:22px;height:22px;margin-left:-11px;box-sizing:border-box;border:2px solid #fff;background:rgba(0,0,0,.55);border-radius:3px;touch-action:none;top:'+(top-11)+'px;left:'+x+'px';/* v787: □の中心をクリップの角に */
    h.addEventListener('click',e=>e.stopPropagation());
    h.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();_M.dragBusy=true;_M.pausePreview();try{h.setPointerCapture(e.pointerId)}catch(_){}
      const sx=e.clientX,inS=key==='vi',Hh=inS?(pv?it:null):nx,Aq=Hh?(inS?pv:it):null,dOld=Hh?Hh.ixd||0:0,ot=inS?fo:fi;
      const maxX=Hh?Math.max(0,Math.min(Aq.end-Aq.start,Hh.end-Hh.start)-0.05):0,v0=dOld>0?-dOld:(inS?fi:fo);
      itHandles.drag=key;let moved=false,hist=false,lp=setTimeout(()=>{if(!moved){_M.buzz();itMenu(dOld>0?(inS?'xi':'xo'):key)}},550);
      const mv=ev=>{const dx=ev.clientX-sx;if(!moved&&Math.abs(dx)<6)return;if(!moved){moved=true;clearTimeout(lp)}
        let v=v0+(inS?dx:-dx)/_M.pps;
        if(v<0&&Hh){let d=Math.min(-v,maxX);d=Math.round(d*20)/20;itHandles.pend={k:key,d};if(-v>maxX+0.02)_M.flashSel('ここまでです（'+maxX.toFixed(2)+'秒）');else _M.flashSel('ディゾルブ '+d.toFixed(2)+'秒');
          h.style.left=(inS?x0-d*_M.pps:x1+d*_M.pps)+'px';if(!itHandles.q)itHandles.q=requestAnimationFrame(()=>{itHandles.q=0;itRe()});return}
        itHandles.pend=dOld>0?{k:key,d:0}:null;if(!hist){_M.pushHist();hist=true}
        const mx=Math.max(0,D-(dOld>0?0:ot||0));if(v>mx)v=mx;if(v<0)v=0;v=Math.round(v*20)/20;
        itSet(it,inS?'fi':'fo',v);if(v&&!it[inS?'fic':'foc'])it[inS?'fic':'foc']=fdDef();
        _M.flashSel((aud?'音声の':'')+'フェード'+(inS?'イン ':'アウト ')+v.toFixed(2)+'秒');if(!itHandles.q)itHandles.q=requestAnimationFrame(()=>{itHandles.q=0;itRe()})};
      const up=()=>{itHandles.drag=null;clearTimeout(lp);h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);_M.dragBusy=false;
        const pd=itHandles.pend;itHandles.pend=null;if(moved&&pd&&Hh&&Math.abs(pd.d-dOld)>1e-6){itXd(Hh,Aq,pd.d,hist);return}if(moved){itRe();try{_M.renderPreview()}catch(_){}}};
      h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)});
    ln.appendChild(h)};
  box('vi',xdIn>0?x0-xdIn*_M.pps:x0+Math.min(fi,D)*_M.pps);box('vo',xdOut>0?x1:x1-Math.min(fo,D)*_M.pps);
  /* v859: 自分で作ったテロップ=下の左右に□(オレンジ)。動かすとアニメーションの長さ(クリップごと it.adi/it.ado。初期値はテロップの時間)。長押し=初期値に戻す */
  if(it.lane===2&&it.hd){const T=_M.hdOf(it);if(T){const d0=Math.max(.05,+T.anim.d||.8),ac='#ffb300';
    const tri2=(x,len,dir,key)=>{if(!(len>0))return;const w=Math.max(1,Math.min(len,D)*_M.pps),sv=mk(dir>0?x:x-w,w),p=document.createElementNS(NS,'path'),q=document.createElementNS(NS,'path'),tf=dir>0?'':'translate('+w+',0) scale(-1,1)';
      p.setAttribute('d','M0 '+top+' L'+w+' '+bot+' L0 '+bot+' Z');p.setAttribute('transform',tf);p.setAttribute('fill',ac);p.setAttribute('fill-opacity','.3');
      q.setAttribute('d','M0 '+top+' L'+w+' '+bot);q.setAttribute('transform',tf);q.setAttribute('fill','none');q.setAttribute('stroke',ac);q.setAttribute('stroke-width','2');sv.append(p,q);ln.appendChild(sv)};
    const ai=T.anim.i==='none'?0:(it.adi!=null?it.adi:d0),ao=T.anim.o==='none'?0:(it.ado!=null?it.ado:d0);tri2(x0,ai,1,'ai');tri2(x1,ao,-1,'ao');
    const abox=(key,x)=>{if(T.anim[key==='ai'?'i':'o']==='none')return;if(itHandles.drag===key){const o=ln.querySelector('.ith[data-k="'+key+'"]');if(o){o.style.left=x+'px';return}}const h=document.createElement('div');h.className='ith';h.dataset.k=key;
      h.style.cssText='position:absolute;z-index:70;width:22px;height:22px;margin-left:-11px;box-sizing:border-box;border:2px solid '+ac+';background:rgba(0,0,0,.55);border-radius:3px;touch-action:none;top:'+(bot-11)+'px;left:'+x+'px';
      h.addEventListener('click',e=>e.stopPropagation());
      h.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();_M.dragBusy=true;_M.pausePreview();try{h.setPointerCapture(e.pointerId)}catch(_){}
        const sx=e.clientX,inS=key==='ai',k2=inS?'adi':'ado',v0=inS?ai:ao;itHandles.drag=key;let moved=false,hist=false,lp=setTimeout(()=>{if(!moved){_M.buzz();_M.pushHist();delete it[k2];itRe();try{_M.renderPreview()}catch(_){}_M.flashSel('アニメーションの長さを元に戻しました（'+d0.toFixed(2)+'秒）')}},550);
        const mv=ev=>{const dx=ev.clientX-sx;if(!moved&&Math.abs(dx)<6)return;if(!moved){moved=true;clearTimeout(lp)}if(!hist){_M.pushHist();hist=true}
          let v=v0+(inS?dx:-dx)/_M.pps;v=Math.max(.05,Math.min(D,v));v=Math.round(v*20)/20;it[k2]=v;h.style.left=(inS?x0+v*_M.pps:x1-v*_M.pps)+'px';
          _M.flashSel((inS?'入り':'OUT')+'のアニメーション '+v.toFixed(2)+'秒');if(!itHandles.q)itHandles.q=requestAnimationFrame(()=>{itHandles.q=0;itRe();try{_M.renderPreview()}catch(_){}})};
        const up=()=>{itHandles.drag=null;clearTimeout(lp);h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);_M.dragBusy=false;if(moved){itRe();try{_M.renderPreview()}catch(_){}}};
        h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)});
      ln.appendChild(h)};
    abox('ai',x0+Math.min(ai,D)*_M.pps);abox('ao',x1-Math.min(ao,D)*_M.pps)}}}
/* ディゾルブを入れる・変える・消す(後ろは詰めない) */
function itXd(Hh,Aq,d,hist){if(!hist)_M.pushHist();if(d>0){Hh.ixd=d;if(!Hh.ixdc)Hh.ixdc=fdDef();itSet(Hh,'fi',0);if(Aq)itSet(Aq,'fo',0)}else{delete Hh.ixd;delete Hh.ixdc}
  _M.renderLanes();try{_M.renderPreview()}catch(_){}_M.flashSel(d>0?'ディゾルブ '+d.toFixed(2)+'秒':'ディゾルブを消しました')}
function itRe(){const cv=_M.$('cv');if(!cv)return;cv.querySelectorAll('.ith,.ittri').forEach(e=>{if(!(itHandles.drag&&e.dataset.k===itHandles.drag))e.remove()});itHandles(cv)}
/* 曲線を選ぶ(動画クリップと同じ窓) */
function itMenu(key){const it=_M.selItem;if(!it||!_M.items.includes(it))return;const xk=key[0]==='x',S=xk?(key==='xi'?it:itNx(it)):it;if(!S)return;const ck=xk?'ixdc':key==='vi'?'fic':'foc';
  fdMenu(key,{t:xk?'ディゾルブの曲線':(IT_A.includes(it.lane)?'音声の':'')+'フェード'+(key==='vi'?'イン':'アウト')+'の曲線',cur:S[ck],set:c=>{_M.pushHist();S[ck]=c;itRe();try{_M.renderPreview()}catch(_){}}})}
/* v893: 一覧の長押し並べ替え(字幕ページのモジュールからも使う) */


/* 曲線を選ぶ(三角形・□の長押し)。v893: 長押しで並べ替え・一番上=新しいフェードの曲線 */
function fdMenu(key,O){/* v759: O={t,cur,set} = 動画以外のクリップ */const xk=key[0]==='x',vid=key[0]==='v',ck=key[1]==='i'?'ic':'oc';let S=null;if(!O){if(!_M.selVid||!_M.segs.includes(_M.selVid))return;const k=_M.segs.indexOf(_M.selVid),[a,b]=visBlk(k);S=xk?(key[1]==='i'?_M.segs[a]:_M.segs[b+1]):(key[1]==='i'?_M.segs[a]:_M.segs[b]);if(!S)return}
  const cur=O?O.cur:xk?segF(S).xdc:vid?segF(S)['v'+ck]:segA(S)['f'+ck];let P=_M.$('fdP');if(P)P.remove();P=document.createElement('div');P.id='fdP';
  P.style.cssText='position:fixed;left:8px;right:8px;bottom:12px;z-index:9500;background:var(--panel,#222);color:var(--fg,#fff);border:1px solid var(--line,#555);border-radius:14px;padding:10px;box-shadow:0 4px 20px #000a';
  const hd=document.createElement('div');hd.style.cssText='font-weight:700;margin-bottom:6px';hd.textContent=O?O.t:xk?'クロスディゾルブの曲線':(vid?'動画':'音声')+'のフェード'+(key[1]==='i'?'イン':'アウト')+'の曲線';P.appendChild(hd);
  {const h=document.createElement('div');h.style.cssText='font-size:11px;color:var(--muted);margin:-2px 0 4px';h.textContent='長押しして上下に動かすと順番を変えられます（一番上が新しいフェードの曲線）';P.appendChild(h)}
  fdOrd().forEach(c=>{const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px;margin:4px 0';
    const bt=document.createElement('button');bt.style.cssText='flex:1;display:flex;align-items:center;gap:10px;min-height:48px;text-align:left'+(c===(cur||'lin')?';background:var(--accent);color:var(--accent-fg);border-color:var(--accent)':'');
    bt.innerHTML='<svg width="44" height="30" viewBox="0 0 44 30"><path d="'+fdPath(c,2,28,40,26)+'" fill="none" stroke="currentColor" stroke-width="2.5"/></svg><span>'+FCN[c]+'</span>';
    bt.onclick=()=>{if(O){P.remove();O.set(c);_M.flashSel(FCN[c]+'にしました');return}_M.segHist();if(xk)fdPut(S,'fd','xdc',c);else{if(vid)fdPut(S,'fd','v'+ck,c);fdPut(S,'a','f'+ck,c)}P.remove();fdRe();try{_M.renderPreview()}catch(_){}_M.flashSel(FCN[c]+'にしました')};
    r.append(bt);P.appendChild(r);lsDrag(r,c,(i,ref,af)=>{if(i!==null){try{localStorage.setItem('fdOrd',JSON.stringify(lsMove(fdOrd(),i,ref,af)))}catch(_){}_M.flashSel('順番を変えました')}fdMenu(key,O)},1)});
  const cl=document.createElement('button');cl.textContent='閉じる';cl.style.cssText='width:100%;margin-top:6px;min-height:44px';cl.onclick=()=>P.remove();P.appendChild(cl);document.body.appendChild(P);/* v897 */window.gdHole&&gdHole(P,{holes:window.gdVid,close:()=>P.remove()})}

/* v804: 字幕ページの字幕クリップの□でも使う */
/* 動画ブロックのインスペクタ(ビデオ/オーディオのタブ)。tab 'v' / 'a' = 最初に出すタブ */
/* v522: SEL=速度ボタンで選んだ物(あれば、設定は選んだ全部に入る) */
function segIns(i,kind,SEL,keep){
  const s0=_M.segs[i];if(!s0||!s0.clip)return;let MM=null;
  const tg=()=>{if(SEL){const l=SEL.filter(q=>_M.segs.includes(q));if(l.length)return l}const k=_M.segs.indexOf(s0);if(k<0)return[s0];const[a,b]=visBlk(k);return _M.segs.slice(a,b+1)};
  const kit=(M,part)=>{
    const get=(o,k)=>{const x=o.fx&&o.fx[part];return x&&x[k]!=null?x[k]:k==='vol'?1:k==='op'?100:0};
    const clean=o=>{const x=o.fx[part];Object.keys(x).forEach(q=>{/* v425: 不透明度・音量の0は消さない(消すと初期値に戻ってしまう) */if(x[q]==null||(x[q]===0&&q!=='op'&&q!=='vol')||x[q]===false||(q==='vol'&&x[q]===1)||(q==='op'&&x[q]===100))delete x[q]});if(!x.nm)delete x.nmG;if(!Object.keys(x).length)delete o.fx[part];if(!Object.keys(o.fx).length)delete o.fx};
    const set=(o,k,v)=>{o.fx=fxC(o.fx)||{};o.fx[part]=o.fx[part]||{};o.fx[part][k]=v;clean(o)};
    const ch=async k=>{if(k==='nm'){const L=tg();for(const q of L)if(!q.clip._pk)q.clip._pk=await _M.clipPeaks(q.clip);const G=nmGain(Math.max(0,...L.map(z=>pkMax(z.clip._pk,z.start,z.end))));L.forEach(q=>{if(q.fx&&q.fx.a&&q.fx.a.nm)q.fx.a.nmG=G})}
      _M.renderPreview()};
    return insKit(M,tg,get,set,ch,()=>_M.segHist())};
  insDlg('動画（'+_M.num(s0.clip)+'）',M=>{MM=M;const Kv=kit(M,'v'),Ka=kit(M,'a');
    const tabs=[{t:'ビデオ',secs:[
      {t:'映像の形',on:Kv.any(['fh','fv','kl','kt','kr','kb']),build:b=>{Kv.icons(b,'反転',[['fh','⇋'],['fv','⇵']]);
        [['左クロップ','kl'],['上クロップ','kt'],['右クロップ','kr'],['下クロップ','kb']].forEach(([t,k])=>Kv.stp(b,t,k,0,40,1,x=>Math.round(x)+'%'))}},
      /* v522 */{t:'速度',on:()=>tg().some(q=>_M.spdOf(q)!==1),build:b=>{_M.spdUI(b,tg);_M.sbChk(b,tg,M)}},
      {t:'色・明るさ',on:Kv.any(['br','ct','sa','tp','sh','op','fl']),build:b=>{Kv.stp(b,'明るさ','br',-100,100,1,sgn);Kv.stp(b,'コントラスト','ct',-100,100,1,sgn);Kv.stp(b,'彩度','sa',-100,100,1,sgn);
        Kv.stp(b,'色温度','tp',-100,100,1,sgn);Kv.stp(b,'シャープ','sh',0,100,1,x=>Math.round(x));Kv.stp(b,'不透明度','op',0,100,1,x=>Math.round(x));
        Kv.chs(b,'フィルター','fl',FXP.map(x=>x[0]))}}]},
      {t:'オーディオ',secs:[{t:'音声',on:Ka.any(['vol','m','fi','fo','nm','vo','nz']),build:b=>insAudio(Ka,b)}]}];
    const part=ti=>ti?'a':'v';
    return{tabs,tab:kind==='a'?1:0,K:[Kv,Ka],foot:[
      ['このクリップを元に戻す',ti=>{const p=part(ti);_M.segHist();_M.segU[_M.segU.length-1].items=_M.cloneItems();const L=tg();L.forEach(o=>{if(o.fx){delete o.fx[p];if(!ti)delete o.fx.sb;if(!Object.keys(o.fx).length)delete o.fx}});
        /* v588: ビデオのタブでは速度も1倍に */if(!ti&&L.some(q=>_M.spdOf(q)!==1))_M.setSpd(L,1);_M.renderPreview();const k=_M.segs.indexOf(s0);if(k>=0)segIns(k,ti?'a':'v',SEL,{tab:ti,open:M.open()});_M.flashSel('このクリップを元に戻しました')}],
      /* v588: 全部の動画→同じコーナーの中だけ */['コーナー全体に適用',ti=>_M.cdlg('今の'+(ti?'音':'見た目')+'の設定を、このコーナーの全部のクリップに同じように入れますか?\n(同じコーナーの他のクリップの'+(ti?'音':'見た目')+'の設定は上書きされます)',[['入れる',()=>{const p=part(ti);_M.segHist();const src=s0.fx&&s0.fx[p];
        _M.segs.forEach(o=>{if(!o.clip||o===s0||o.cn!==s0.cn)return;if(src){o.fx=fxC(o.fx)||{};o.fx[p]=fxC(src)}else if(o.fx){delete o.fx[p];if(!Object.keys(o.fx).length)delete o.fx}});_M.renderPreview();_M.flashSel((ti?'音':'見た目')+'をコーナー全体に適用しました')}],['やめる']])]]}},keep);
  segInsF={s0,SEL,M:MM,w:_M.$('insP'),g:_M.gt};insMark()
}
/* v598: レーン左の「動画」「動画音声」「BGM」をダブルタップ=同じインスペクタ。中の数値は今のコーナー全体に入る */
function lblIns(i){
  if(_M.roAll()){_M.flashSel('先に上のコーナーを選んでください');return}
  const cn=_M.cview||(_M.corners.length?(_M.segs[(_M.locate(_M.gt)||{i:0}).i]||{}).cn:null),inC=o=>!_M.corners.length||cn==null||o.cn===cn;
  if(i===6){const L=_M.items.filter(o=>o.lane===6&&!o.pk&&inC(o));if(!L.length){_M.flashSel('このコーナーにBGMがありません');return}
    const it=L.find(o=>_M.gt>=o.start&&_M.gt<o.end)||L[0];itemIns(it,L);_M.flashSel('BGMの設定は、このコーナーの全部に入ります');return}
  const A=_M.segs.filter(q=>q.clip&&inC(q));if(!A.length){_M.flashSel('このコーナーに動画がありません');return}
  const L0=_M.locate(_M.gt),q0=L0&&_M.segs[L0.i],q=q0&&q0.clip&&A.includes(q0)?q0:A[0];
  segIns(_M.segs.indexOf(q),i===7?'a':'v',A);_M.flashSel('設定は、このコーナーの全部のクリップに入ります')}
/* v588: インスペクタを再生ヘッドのクリップに付いていかせる */
let segInsF=null;
/* v589: インスペクタの範囲(tg と同じ)の波形の箱に insOn を付ける */
function insMark(){const F=segInsF,on=F&&F.w&&F.w.isConnected;let R=null;if(on){if(F.SEL){const l=F.SEL.filter(q=>_M.segs.includes(q));if(l.length)R=new Set(l)}if(!R){const k=_M.segs.indexOf(F.s0);R=new Set(k<0?[F.s0]:_M.segs.slice(...(a=>[a[0],a[1]+1])(visBlk(k))))}}
  document.querySelectorAll('.blk.wvb').forEach(b=>b.classList.toggle('insOn',!!(R&&b._ss&&b._ss.some(q=>R.has(q)))))}
function segInsFollow(){const F=segInsF;if(!F||F.SEL||!F.M||!F.w||!F.w.isConnected)return;/* v661: タップでは再生位置が動かないので、開いた後に再生位置が動いた時だけ付いていく */if(F.g!=null&&Math.abs(_M.gt-F.g)<1e-6)return;F.g=_M.gt;const L=_M.locate(_M.gt);const q=L&&_M.segs[L.i];if(!q||!q.clip)return;
  const k=_M.segs.indexOf(F.s0);if(k>=0){const[a,b]=visBlk(k);if(L.i>=a&&L.i<=b)return}const ti=F.M.tab();segIns(L.i,ti?'a':'v',null,{tab:ti,open:F.M.open?F.M.open():-1})}
/* ナレーション・BGM のインスペクタ(設定は項目 it に直接: vol fi fo m nm nmG vo nz cut) */
function itemIns(it,ALL){
  const bgm=it.lane===6;_M.selItem=it;_M.actLane=it.lane;_M.renderLanes();
  const tg=()=>ALL?ALL.filter(o=>_M.items.includes(o)):[it];
  const get=(o,k)=>bgm&&k==='vol'?_M.bgmV(o):bgm&&k==='fi'?_M.bgmFi(o):bgm&&k==='fo'?_M.bgmFo(o):bgm&&k==='cut'?_M.bgmCut(o):o[k]!=null?o[k]:k==='vol'?1:0;
  const set=(o,k,v)=>{if(v==null)delete o[k];else o[k]=v;if(k==='nm'&&!o.nm)delete o.nmG};
  const ch=k=>{if(k==='nm')tg().forEach(it=>{if(it.nm){const P=_M.narPeaks[it.akey];it.nmG=nmGain(bgm?pkMax(P,0,1e9):pkMax(P,it.off||0,(it.off||0)+(it.end-it.start)))}})
    if(bgm){it.text=_M.bgmText(it);const sc=_M.$('scr'),x=sc.scrollLeft;_M.renderLanes();sc.scrollLeft=x}};
  insDlg(bgm?'BGM':'ナレーション',M=>{const K=insKit(M,tg,get,set,ch,()=>_M.pushHist());
    const secs=[{t:'音声',on:K.any(['vol','m','fi','fo','nm','vo','nz','cut']),build:b=>insAudio(K,b,bgm)}];
    /* v1015: 曲をタップ=曲を選ぶ窓(BGMを入れるのと同じ窓)で入れ替え。前の曲・次の曲は無し */
    if(bgm&&!ALL)secs.unshift({t:'曲　'+_M.bgmText(it),tap:()=>{M.close();_M.bgmAddDlg(null,it)},build:()=>{}});
    const foot=[['▶ ここから再生',()=>{_M.seekGlobal(it.start+0.01).then(()=>_M.togglePlay())}]];
    if(bgm)foot.push(['全部のBGMに同じ設定',()=>_M.cdlg('今の音の設定を、全部のBGMに同じように入れますか?\n(他のBGMの設定は上書きされます)',[['入れる',()=>{_M.pushHist();_M.items.forEach(o=>{if(o.lane===6&&o!==it)['vol','fi','fo','cut','m','vo','nz'].forEach(k=>{if(it[k]!=null)o[k]=it[k];else delete o[k]})});_M.flashSel('全部のBGMに適用しました')}],['やめる']])]);
    return{secs,foot,K}});
}
async function bgmDlg(it){await _M.bgmList();itemIns(it)}
/* 映像の見た目(色・反転・トリミング・不透明度)を付けて描く */
let shF=null;
function shId(n){if(!shF){shF=document.createElementNS('http://www.w3.org/2000/svg','svg');shF.setAttribute('width','0');shF.setAttribute('height','0');shF.style.position='absolute';document.body.appendChild(shF)}
  const id='bkSh'+n;if(!document.getElementById(id)){const a=n/10,f=document.createElementNS('http://www.w3.org/2000/svg','filter');f.id=id;
    f.innerHTML='<feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="0 '+(-a)+' 0 '+(-a)+' '+(1+4*a)+' '+(-a)+' 0 '+(-a)+' 0"/>';shF.appendChild(f)}return'url(#'+id+')'}
const VTF=['zm','rt','px','py'];
/* v681: ズーム・位置のキーフレーム。fx.v.k=[[元動画の秒,zm,rt,px,py],...]。間は直線、前後は端の値 */
function vtAt(k,t){const o=r=>({zm:r[1],rt:r[2],px:r[3],py:r[4]});if(t<=k[0][0])return o(k[0]);for(let i=1;i<k.length;i++){const a=k[i-1],b=k[i];if(t<=b[0]){const f=b[0]>a[0]?(t-a[0])/(b[0]-a[0]):1;return{zm:a[1]+(b[1]-a[1])*f,rt:a[2]+(b[2]-a[2])*f,px:a[3]+(b[3]-a[3])*f,py:a[4]+(b[4]-a[4])*f}}}return o(k[k.length-1])}
function segVt(s,ts){const v=segV(s);if(!v||!v.k||!v.k.length)return v;const o={...v,...vtAt(v.k,ts)};delete o.k;return o}
/* 元の場所で動く文(本体が _ins.$run() で呼ぶ) */
function $run(){
(()=>{if(document.getElementById('insCss'))return;const st=document.createElement('style');st.id='insCss';st.textContent=`
#insP{position:fixed;left:6px;right:6px;bottom:6px;z-index:400;background:var(--panel);color:#d8d8d8;border:1px solid var(--btnl);border-radius:10px;display:flex;flex-direction:column;box-shadow:0 6px 24px rgba(0,0,0,.5);font-size:13px}
#insP .ih{display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid var(--line)}
#insP .ih b{flex:1;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#insP button{min-height:0;height:30px;padding:0 8px;font-size:12px;background:var(--btn);color:#d8d8d8;border:1px solid var(--btnl);border-radius:6px;box-shadow:none}
#insP button[aria-pressed=true]{background:#3a2a2a;color:#ff6b5e;border-color:#ff6b5e}
#insP .tabs{display:flex;margin:6px auto 2px;border:1px solid var(--btnl);border-radius:16px;overflow:hidden}
#insP .tabs button{border:0;border-radius:0;height:28px;padding:0 18px;background:var(--bg);font-size:13px}
#insP .tabs button.on{background:var(--btn);color:#ff5a4e;font-weight:700}
#insP .ib{overflow:auto;padding:4px 8px 8px;flex:1}
#insP .sh{display:flex;align-items:center;gap:8px;width:100%;height:36px;margin-top:6px;background:var(--sec);border:1px solid var(--btnl);border-radius:6px;font-size:14px;font-weight:700;color:#eee;text-align:left;padding:0 10px}
#insP .sh .dot{width:8px;height:8px;border-radius:50%;background:#555}
#insP .sh.ch .dot{background:#ff5a4e}
#insP .sh .ar{margin-left:auto;color:#888;font-weight:400}
#insP .sb{background:var(--bg);border:1px solid var(--line);border-top:0;border-radius:0 0 6px 6px;padding:6px 8px;display:flex;flex-direction:column;gap:6px}
#insP .sh.op{border-radius:6px 6px 0 0}
#insP .r{display:flex;align-items:center;gap:6px;min-height:30px}
#insP .r>span{width:84px;flex:none;text-align:right;color:#9a9ba0;font-size:12px;line-height:1.2}
#insP .r input[type=range]{flex:1;min-width:0;accent-color:#bbb;height:24px;margin:0}
#insP .r .v{width:48px;flex:none;text-align:center;background:var(--bgb);border:1px solid var(--btnl);border-radius:4px;padding:3px 0;font-variant-numeric:tabular-nums;font-size:12px}
#insP .r .rs{width:30px;padding:0;flex:none;background:transparent;border:0;color:#888;font-size:15px}
#insP .seg{display:flex;flex:1;gap:3px;flex-wrap:wrap}
#insP .seg button{flex:1 1 22%;min-width:0;padding:0 2px;white-space:nowrap;font-size:11.5px}
#insP .ft{display:flex;gap:6px;flex-wrap:wrap;padding:6px 44px 6px 8px;border-top:1px solid var(--line)}
#insP .ft button{flex:1}`;document.head.appendChild(st)})();
window.bkFXP=FXP;
window.bkShId=n=>shId(n);
window.lsMove=(a,id,ref,after)=>{const b=a.filter(x=>x!==id);let i=b.indexOf(ref);if(i<0)return a;if(after)i++;b.splice(i,0,id);return b};
window.lsDrag=function(r,id,move,any){r.dataset.lid=id;let tm=0,y0=0,on=false,pid=null;const end=()=>{clearTimeout(tm);tm=0};
  r.addEventListener('click',e=>{if(r._drag){e.stopImmediatePropagation();e.stopPropagation();e.preventDefault()}},true);
  r.addEventListener('pointerdown',e=>{if(!any&&e.target.closest('button,input,label'))return;y0=e.clientY;pid=e.pointerId;on=false;end();
    tm=setTimeout(()=>{tm=0;on=true;r._drag=true;try{r.setPointerCapture(pid)}catch(_){}try{navigator.vibrate&&navigator.vibrate(30)}catch(_){}r.style.position='relative';r.style.zIndex='5';r.style.boxShadow='0 4px 14px rgba(0,0,0,.45)';r.style.opacity='.92'},450)});
  r.addEventListener('touchmove',e=>{if(on&&e.cancelable)e.preventDefault()},{passive:false});
  r.addEventListener('pointermove',e=>{if(tm&&Math.abs(e.clientY-y0)>8)end();if(!on)return;e.preventDefault();r.style.transform='translateY('+(e.clientY-y0)+'px)'});
  r.addEventListener('pointerup',e=>{end();if(!on)return;on=false;setTimeout(()=>{r._drag=false},50);const y=e.clientY;let best=null,bd=1e9;
    [...r.parentNode.querySelectorAll('[data-lid]')].forEach(x=>{if(x===r)return;const b=x.getBoundingClientRect(),d=y>=b.top&&y<=b.bottom?0:Math.min(Math.abs(y-b.top),Math.abs(y-b.bottom));if(d<bd){bd=d;best=x}});
    if(best){const b=best.getBoundingClientRect();move(id,best.dataset.lid,y>(b.top+b.bottom)/2)}else move(null)});
  r.addEventListener('pointercancel',()=>{end();if(on){on=false;r._drag=false;move(null)}})};
window.fdMenu=fdMenu;
window.fcv=fcv;
window.fdDef=fdDef;
}
return{FXP,VTF,audFx,audG,audNm,bgmDlg,fcv,fdHandles,fxC,insDlg,insMark,itEnv,itEnvT,itHandles,itK,itLay,itLayOut,itOn,itemIns,lblIns,segA,segIns,segInsFollow,segV,segVt,shId,vFadeAt,visBlk,vkAt,vtAt,xdAt,xdList,xdNx,$run}};
