/* v1132: 部品分け 本体から切り出し — レーン名の長押しでテンプレートを入れる(tplMenu・tplInsert・addItem・約35行)(tools/extract-part.js で作った)。
   window.BKTplIns(_M) で中身を作る。_M は本体の受け渡し口(本体の名前を _M.名前 で今の値として読む・書く)。
   本体が使う名前を返す。 */
window.BKTplIns=function(_M){
/* v542: 左の名前を長押し → テンプレート名の一覧 → タップで再生ヘッドの位置に挿入 */
const TPL_LIST=i=>i===3?[['ナレーション','sub'],['きんきん','subm'],['マリ','subf']]:i===4?Object.keys(_M.STN).map(k=>[_M.STN[k],k]):i===1?[['バンダナ','bandana'],['看板','plate'],['我楽苦多 黒','garakuta'],['我楽苦多 白立体','gk3d']]:i===2?[[(_M.TPL[_M.tpl]&&_M.TPL[_M.tpl].tag)||'見出1','tag']]:i===11?[]:null;
function tplMenu(i){if(i===11){_M.fxAddMenu(_M.gt);return}/* v637 */if(i===2){_M.hdLaneMenu(null);return}/* v848 */const L=TPL_LIST(i);if(!L)return;_M.pausePreview();
  /* v846: 見出しは自分で作ったテロップも並べる */const HA=i===2?_M.hdAll():{},HX=i===2?Object.keys(HA).map(id=>[HA[id].name||'テロップ','hd:'+id]):[];
  _M.cdlg(_M.laneName(i)+'に入れるテンプレート\n（再生ヘッドの位置 '+_M.fmt(_M.gt)+' に入ります）',L.concat(HX).map(([n,k])=>[n,()=>tplInsert(i,k)]).concat(i===2?[['✎ テロップを作る',()=>_M.hdHome(),'hdmk']]:[]).concat([['閉じる']]))}
function tplInsert(lane,key){const t=_M.gt;if(_M.roLane(lane)){_M.flashSel('先に上のBlockを選んでください');return}_M.pausePreview();
  const all=(_M.cview&&_M.cR&&_M.cIdx(_M.cview)>=0)?_M.cR[_M.cIdx(_M.cview)].b:_M.total(),start=Math.max(0,Math.min(t,all-0.5)),end=Math.min(start+_M.DUR,all);
  if(end-start<0.5){_M.flashSel('ここには入りません');return}
  const mk=row=>{const it={id:_M.itemId++,lane,start,end,text:lane===1?_M.CHANNEL:_M.DEF[lane],sample:lane!==1,style:lane===4?key:'',tag:lane===2?_M.TPL[_M.tpl].tag:'',cn:_M.cview||null};
    if(lane===1)it.chStyle=key;if(lane===3)it.sk=key;if(lane===2&&String(key).startsWith('hd:')){const HT=_M.hdGet(String(key).slice(3));if(HT)_M.hdApply(it,HT)}if(row>0)it.row=row;_M.items.push(it);_M.selItem=it;_M.actLane=lane;_M.renderLanes();_M.seekGlobal(it.start+0.01);if(lane!==1)_M.openEd(it)};
  const hit=(row)=>_M.items.filter(o=>o.lane===lane&&!o.pk&&(o.row||0)===row&&o.start<end-1e-6&&o.end>start+1e-6);
  const over=hit(0);
  if(!over.length){_M.pushHist();mk(0);return}
  /* v543: すでにクリップがある時は、どちらにするか聞く */
  _M.cdlg('既にクリップがあります。',[
    ['レーンを追加して挿入',()=>{let row=1;while(hit(row).length)row++;_M.pushHist();mk(row)}],
    ['重なる部分を消して挿入',()=>{_M.pushHist();
      over.forEach(o=>{o.full=false;
        if(o.start>=start-1e-6&&o.end<=end+1e-6){_M.items.splice(_M.items.indexOf(o),1)}
        else if(o.start<start-1e-6&&o.end>end+1e-6){_M.items.push({...o,id:_M.itemId++,start:end,end:o.end});o.end=start}
        else if(o.start<start-1e-6)o.end=start;
        else o.start=end});
      mk(0)}],
    ['やめる']])}
function addItem(lane,t){
  const all=(_M.cview&&_M.cR&&_M.cIdx(_M.cview)>=0)?_M.cR[_M.cIdx(_M.cview)].b:_M.total();let start=Math.max(0,Math.min(t,all-0.5));
  const same=_M.items.filter(o=>o.lane===lane&&!(o.row>0)).sort((a,b)=>a.start-b.start);
  for(const o of same){if(start>=o.start-1e-6&&start<o.end-1e-6)start=o.end}
  let end=Math.min(start+_M.DUR,all);
  for(const o of same){if(o.start>=start-1e-6&&o.start<end)end=o.start}
  if(end-start<0.5)return null;
  const it={id:_M.itemId++,lane,start,end,text:_M.DEF[lane],sample:true,style:lane===4?'setsumei_yoko':'',tag:lane===2?_M.TPL[_M.tpl].tag:'',cn:_M.cview||null};
  _M.pushHist();_M.items.push(it);return it;
}
return{TPL_LIST,addItem,tplInsert,tplMenu}};
