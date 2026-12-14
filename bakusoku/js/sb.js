/* v1094: 部品分け 本体から切り出し — 速度表記(レーン10・sbMigrate・インスペクタの□アニメーション・項目の見た目)(tools/extract-part.js で作った)。
   window.BKSb(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKSb=function(_M){
/* v623: 速度表記はレーン10の項目 {lane:10,start,end,cn,text,sb:{sz,sh,op,col,sw,scol,ts}}。速さは動画の速度から取る。✂で速度表記だけ切れる */
const SBD={sz:1,sh:50,op:100,col:'#ffffff',sw:0,scol:'#000000',px:0,py:0};
/* v624: 「テンプレート登録」した設定(次に作る速度表記から使う) */
const sbTpl=()=>{try{return JSON.parse(localStorage.getItem('sbTpl')||'null')||{}}catch(e){return{}}};
/* 以前の保存(クリップの fx.sb)→ レーン10の項目へ(同じコーナーの中は途切れず1つ) */
function sbMigrate(){if(!_M.segs.some(q=>q.fx&&q.fx.sb))return;let x=0,cur=null;const out=[];
  _M.segs.forEach(s=>{const d=_M.segD(s);if(_M.sbOnS(s)){if(cur&&cur.cn===s.cn)cur.end=x+d;else{cur={id:_M.itemId++,lane:10,start:x,end:x+d,cn:s.cn,text:'速度表記',sb:Object.assign({},s.fx.sb)};delete cur.sb.on;out.push(cur)}}else if(cur&&cur.cn!==s.cn)cur=null;
    x+=d;if(s.fx&&s.fx.sb){delete s.fx.sb;if(!Object.keys(s.fx).length)delete s.fx}});_M.items.push(...out)}
/* クリップのコーナーの時間(コーナーが無ければ同じ動画のまとまり) */
function sbRange(q){const k=_M.segs.indexOf(q);if(k<0)return null;if(_M.corners.length&&q.cn!=null){const r=_M.cTimes()[_M.cIdx(q.cn)];if(r&&r.b>r.a)return[r.a,r.b]}const[a,b]=_M.visBlk(k);return[_M.cumAt(a),_M.cumAt(b)+_M.segD(_M.segs[b])]}
const sbHit=(o,R)=>o.lane===10&&o.end>R[0]+1e-3&&o.start<R[1]-1e-3;
/* 動画のインスペクタ「速度」の中: □アニメーション(オン=このコーナーいっぱいに速度表記を入れる) */
function sbChk(box,tg,M){const q0=()=>tg()[0],has=()=>{const R=q0()&&sbRange(q0());return!!R&&_M.items.some(o=>sbHit(o,R))};
  const r=document.createElement('div');r.className='r';const lb=document.createElement('span');lb.textContent='速度表記';
  const fin=()=>{_M.renderLanes();_M.renderPreview();draw();M.upd&&M.upd()};
  const add=()=>{const R=q0()&&sbRange(q0());if(!R)return;_M.pushHist();_M.items.push({id:_M.itemId++,lane:10,start:R[0],end:R[1],cn:q0().cn,text:'速度表記',sb:sbTpl()});fin()};
  const del=()=>{const R=q0()&&sbRange(q0());if(!R)return;_M.pushHist();for(let k=_M.items.length-1;k>=0;k--)if(sbHit(_M.items[k],R))_M.items.splice(k,1);fin()};
  const cb=M.btn('',()=>{if(has())del();else if(!_M.items.some(o=>o.lane===10))_M.cdlg('レーンを追加します',[['はい',add],['×']]);else add()},'flex:1');
  r.append(lb,cb);box.appendChild(r);function draw(){const on=has();cb.textContent=(on?'☑':'☐')+' アニメーション';cb.setAttribute('aria-pressed',String(on))}draw()}
/* 速度表記の項目のインスペクタ(見た目だけ。速度は動画で決める) */
function sbItemIns(it){_M.selItem=it;_M.actLane=10;_M.renderLanes();let pushed=false;
  const g=k=>{const x=(it.sb||{})[k];return x!=null?x:SBD[k]};
  const put=(k,v)=>{if(!_M.items.includes(it))return;if(!pushed){pushed=true;_M.pushHist()}it.sb=Object.assign({},it.sb||{},{[k]:v});_M.renderPreview()};
  _M.insDlg('速度表記',M=>({secs:[{t:'見た目',build:bx=>{
    const row=(t,el,v)=>{const q=document.createElement('div');q.className='r';const l=document.createElement('span');l.textContent=t;q.append(l,el);if(v)q.appendChild(v);bx.appendChild(q)};
    const sl=(t,k,mn,mx,st,fm)=>{const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=g(k);i.dataset.k=k;const v=document.createElement('div');v.className='v';v.textContent=fm(+g(k));i.oninput=()=>{put(k,+i.value);v.textContent=fm(+i.value)};row(t,i,v)};
    const co=(t,k)=>{const i=document.createElement('input');i.type='color';i.value=g(k);i.dataset.k=k;i.style.cssText='flex:1;height:32px';i.oninput=()=>put(k,i.value);row(t,i)};
    const pc=x=>Math.round(x)+'%';
    sl('大きさ','sz',0.1,2,0.05,x=>Math.round(x*100)+'%');sl('不透明度','op',0,100,1,pc);co('色','col');
    sl('ストロークの太さ','sw',0,20,1,x=>x?String(x):'オフ');co('ストロークの色','scol');sl('シャドウ','sh',0,100,1,x=>x?pc(x):'オフ');
    sl('位置 X(右へ)','px',-100,100,1,pc);sl('位置 Y(下へ)','py',-100,100,1,pc)}}],foot:[['テンプレート登録',()=>{try{localStorage.setItem('sbTpl',JSON.stringify(Object.assign({},it.sb||{})));_M.flashSel('登録しました。次から新しい速度表記はこの設定で入ります')}catch(e){_M.flashSel('登録できませんでした')}}]]}),{tab:0,open:0})}
/* v637: FXレーン(レーン11・CHの上) {lane:11,start,end,cn,text,fxl:{tn,k,fi,fo,adj:{on,br,ct,hl,sd,sa,vb,hu,wb,sh,bl,nr,vg},mos,shk,bw}}。全部 on(チェック)で適用するか選ぶ。動画とCH・見出しにかかり、字幕にはかけない */
return{sbChk,sbItemIns,sbMigrate}};
