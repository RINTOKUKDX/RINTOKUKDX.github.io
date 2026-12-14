/* v1112: 部品分け 本体から切り出し — 引っ越し(全データの保存・読み込み)(tools/extract-part.js で作った)。
   window.BKMove(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKMove=function(_M){
/* v337: 引っ越し。アプリの全データ(IndexedDB: cutapp/asrtest/cuttpl/cutproj と設定 localStorage)を1つのZIPに。別の場所で開いたアプリで読み込むと全部戻る。
   中身: move.json {mv:1,ls,dbs:[{n,v,st:[{n,kp,ai,rows:[[key,val]]}]}]} と b/0,b/1…(Blob・バイト列)。値の中の Blob は {$b:i}、Uint8Array等は {$u:i,t}、ArrayBuffer は {$a:i} */
const MV_DBS=['cutapp','asrtest','cuttpl','cutproj'];
function mvOpen(n,v,mk){return new Promise((res,rej)=>{const r=v?indexedDB.open(n,v):indexedDB.open(n);r.onupgradeneeded=()=>{if(mk)mk(r.result,r.transaction)};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>{}})}
const mvRq=q=>new Promise((res,rej)=>{q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
async function mvExport(){
  const ents=[],enc=v=>{if(v instanceof Blob){ents.push({name:'b/'+ents.length,data:v});return{$b:ents.length-1,t:v.type||'',fn:v.name||null}}
    if(v instanceof ArrayBuffer){ents.push({name:'b/'+ents.length,data:new Blob([v])});return{$a:ents.length-1}}
    if(ArrayBuffer.isView(v)){ents.push({name:'b/'+ents.length,data:new Blob([v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)])});return{$u:ents.length-1,t:v.constructor.name}}
    if(v instanceof Date)return{$d:v.getTime()};
    if(Array.isArray(v))return v.map(enc);
    if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v))o[k]=enc(v[k]);return o}return v};
  const dbs=[];
  for(const n of MV_DBS){let db;try{db=await mvOpen(n)}catch(e){continue}
    const d={n,v:db.version,st:[]};
    for(const sn of [...db.objectStoreNames]){const tx=db.transaction(sn,'readonly'),o=tx.objectStore(sn);
      const ks=await mvRq(o.getAllKeys()),rows=[];for(const k of ks){const v=await mvRq(db.transaction(sn,'readonly').objectStore(sn).get(k));rows.push([k,enc(v)])}
      d.st.push({n:sn,kp:o.keyPath,ai:o.autoIncrement,rows})}
    db.close();dbs.push(d)}
  const ls={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);ls[k]=localStorage.getItem(k)}}catch(e){}
  ents.unshift({name:'move.json',data:new Blob([JSON.stringify({mv:1,at:Date.now(),ls,dbs})])});
  const out=await _M.zMake(ents,(d,t)=>_M.flashSel('引っ越しファイルを作っています… '+Math.round(d/Math.max(1,t)*100)+'%'));
  const dt=new Date(),p2=x=>String(x).padStart(2,'0'),name='爆速引っ越し('+dt.getFullYear()+p2(dt.getMonth()+1)+p2(dt.getDate())+'-'+p2(dt.getHours())+p2(dt.getMinutes())+').zip';
  if(_M._export.dl){try{await _M._export.dl.save({filename:name,data:out});_M.flashSel('ダウンロードに保存しました: '+name)}
    catch(e){const c=e&&e.code;if(c==='declined'){_M.flashSel('やめました');return}
      _M.cdlg(c==='too_large'?'ファイルが大きすぎて保存できませんでした。\n(Claudeアプリでは200MBまで。Chromeで開くと保存できます)':'保存できませんでした: '+(c||'')+' '+(e&&e.message||''),[['閉じる']])}return}
  const a=document.createElement('a'),u=URL.createObjectURL(out);a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
  _M.flashSel('ダウンロードに保存しました: '+name)}
function mvImport(){
  const i=document.createElement('input');i.type='file';i.style.display='none';document.body.appendChild(i);
  i.onchange=async()=>{const f=i.files[0];i.remove();if(!f)return;
    try{const zf=await _M.zRead(f);if(!zf['move.json'])throw new Error('引っ越しファイルではありません');
      const M=JSON.parse(await zf['move.json'].text());if(!M||M.mv!==1)throw new Error('引っ越しファイルではありません');
      _M.restored=false;/* 自動保存を止める */_M.flashSel('読み込んでいます…');
      const dec=async v=>{if(Array.isArray(v)){const o=[];for(const x of v)o.push(await dec(x));return o}
        if(v&&typeof v==='object'){
          if('$b' in v){const b=zf['b/'+v.$b]||new Blob([]);return v.fn?new File([b],v.fn,{type:v.t}):new Blob([b],{type:v.t})}
          if('$a' in v)return await (zf['b/'+v.$a]||new Blob([])).arrayBuffer();
          if('$u' in v){const ab=await (zf['b/'+v.$u]||new Blob([])).arrayBuffer(),C=self[v.t]||Uint8Array;return new C(ab)}
          if('$d' in v)return new Date(v.$d);
          const o={};for(const k of Object.keys(v))o[k]=await dec(v[k]);return o}return v};
      for(const d of M.dbs){let cur=null;try{cur=await mvOpen(d.n)}catch(e){}const v0=cur?cur.version:0;const miss=d.st.filter(s=>!cur||!cur.objectStoreNames.contains(s.n));if(cur)cur.close();
        const db=await mvOpen(d.n,miss.length?Math.max(v0+1,d.v):Math.max(v0,d.v,1),db=>{for(const s of d.st)if(!db.objectStoreNames.contains(s.n))db.createObjectStore(s.n,s.kp!=null?{keyPath:s.kp,autoIncrement:!!s.ai}:{autoIncrement:!!s.ai})});
        for(const s of d.st){await mvRq(db.transaction(s.n,'readwrite').objectStore(s.n).clear());
          for(const [k,v] of s.rows){const val=await dec(v);const o=db.transaction(s.n,'readwrite').objectStore(s.n);await mvRq(s.kp!=null?o.put(val):o.put(val,k))}}
        db.close()}
      try{for(const [k,v] of Object.entries(M.ls||{}))localStorage.setItem(k,v)}catch(e){}
      try{_M.tKeep()}catch(e){}
      _M.flashSel('引っ越しが終わりました。開き直します…');setTimeout(()=>location.reload(),800)}
    catch(e){_M.cdlg('読み込めませんでした: '+(e&&e.message||e),[['閉じる']])}};
  i.click()}
function mvMenu(){_M.cdlg('引っ越し\n・保存：動画・字幕・ナレーション・SE・フォント・テンプレート・作品・設定を全部1つのファイルにまとめてダウンロードに保存します\n・読み込み：そのファイルを読み込むと、今の中身は全部入れ替わります',
  [['全部まとめて保存',async()=>{try{await mvExport()}catch(e){_M.cdlg('保存できませんでした: '+(e&&e.message||e),[['閉じる']])}}],['引っ越しファイルを読み込む',()=>_M.cdlg('今のアプリの中身は全部消えて、ファイルの中身に入れ替わります。\n本当にいいですか?',[['読み込む',mvImport,'warn'],['いいえ']])],['閉じる']])}
return{mvMenu}};
