/* 爆速動画: 保存データの入口(v1070 で分けたが実機で不具合→v1071 で戻した。v1072 は起動後の確認だけで読む)。
 IndexedDB の開き方と、読む・書く・消すの基本の関数だけを置く。データの形や「何をいつ保存するか」は index.html 側。
 DB の名前・ストア名・キーの形は変えないこと(変えると前のデータが読めなくなる)。
 - cutapp(files / state): 今の作業の動画と状態 … idbGet/idbPut/idbDel/idbClear/idbTx
 - cuttpl(f): テンプレート … tGet/tPut/tDel/tKeys/tTx
 - cutproj(f): 作品(名前を付けて保存) … pGet/pPut/pDel/pKeys/pTx
 - asrtest(f): 字幕・ナレーションのデータ … aTx
 グローバルに出すのは window.BKStore 1つだけ。index.html の本体は const {idbGet,…}=window.BKStore で受け取って使う。 */
(()=>{
/* cutapp */
const idb=(()=>{try{return new Promise((res,rej)=>{const r=indexedDB.open('cutapp',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('files');r.result.createObjectStore('state')};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}catch(e){return Promise.reject(e)}})();
idb.catch(()=>{});
const idbTx=(s,mode,fn)=>idb.then(db=>new Promise((res,rej)=>{const tx=db.transaction(s,mode);const rq=fn(tx.objectStore(s));
  tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)}));
const idbGet=(s,k)=>idbTx(s,'readonly',o=>o.get(k));
const idbPut=(s,k,v)=>idbTx(s,'readwrite',o=>o.put(v,k));
const idbDel=(s,k)=>idbTx(s,'readwrite',o=>o.delete(k));
const idbClear=s=>idbTx(s,'readwrite',o=>o.clear());
/* cuttpl: v320 テンプレート(種類ごと)。m|種類|id=メタ */
const TDB=(()=>{try{return new Promise((res,rej)=>{const r=indexedDB.open('cuttpl',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}catch(e){return Promise.reject(e)}})();TDB.catch(()=>{});
const tTx=(mode,fn)=>TDB.then(db=>new Promise((res,rej)=>{const tx=db.transaction('f',mode);const rq=fn(tx.objectStore('f'));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)}));
const tPut=(k,v)=>tTx('readwrite',o=>o.put(v,k)),tGet=k=>tTx('readonly',o=>o.get(k)),tDel=k=>tTx('readwrite',o=>o.delete(k));
const tKeys=()=>tTx('readonly',o=>o.getAllKeys());
/* cutproj: v333 作品(store f: m|id=メタ+snapshot+字幕データ, b|id|ファイルkey=動画・音声) */
const PDB=(()=>{try{return new Promise((res,rej)=>{const r=indexedDB.open('cutproj',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}catch(e){return Promise.reject(e)}})();PDB.catch(()=>{});
const pTx=(mode,fn)=>PDB.then(db=>new Promise((res,rej)=>{const tx=db.transaction('f',mode);const rq=fn(tx.objectStore('f'));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)}));
const pPut=(k,v)=>pTx('readwrite',o=>o.put(v,k)),pGet=k=>pTx('readonly',o=>o.get(k)),pDel=k=>pTx('readwrite',o=>o.delete(k)),pKeys=()=>pTx('readonly',o=>o.getAllKeys());
/* 字幕・ナレーションのデータ(字幕ページの DB asrtest) */
const aTx=(mode,fn)=>new Promise((res,rej)=>{const q=indexedDB.open('asrtest',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onerror=()=>rej(q.error);
  q.onsuccess=()=>{const t=q.result.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)}});
window.BKStore=Object.freeze({idb,idbTx,idbGet,idbPut,idbDel,idbClear,TDB,tTx,tPut,tGet,tDel,tKeys,PDB,pTx,pPut,pGet,pDel,pKeys,aTx});
})();
