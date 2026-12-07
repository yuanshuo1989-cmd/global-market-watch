(() => {
  'use strict';
  const ALIASES={
    AAPL:['apple','苹果','苹果公司','pg'],NVDA:['nvidia','英伟达','nv'],TSM:['台积电','tsmc','台积'],MSFT:['microsoft','微软'],GOOG:['google','谷歌'],AMZN:['amazon','亚马逊'],META:['facebook','脸书'],TSLA:['tesla','特斯拉'],BABA:['alibaba','阿里','阿里巴巴'],BIDU:['baidu','百度'],JD:['京东','jingdong'],PDD:['拼多多','pinduoduo'],MU:['micron','美光'],SNDK:['sandisk','闪迪'],INTC:['intel','英特尔'],AMD:['超威','amd'],AVGO:['broadcom','博通'],QCOM:['qualcomm','高通'],ASML:['阿斯麦'],AMAT:['应用材料'],WDC:['西部数据'],STX:['希捷'],GFS:['格芯','globalfoundries'],TXN:['德州仪器'],IBM:['ibm'],NFLX:['netflix','奈飞'],SMIC:['中芯','中芯国际'],
    '688981.SS':['smic','中芯','688981'],'0981.HK':['smic','中芯港股','981'],'301308.SZ':['longsys','江波龙','301308'],'9976.HK':['longsys','江波龙港股','9976'],'2330.TW':['tsmc','台积电台湾','2330'],'005930.KS':['samsung','三星电子','5930'],'000660.KS':['sk hynix','海力士','sk海力士','660'],'285A.T':['kioxia','铠侠'],'6857.T':['advantest','爱德万'],
    '^GSPC':['sp500','s&p 500','标普500'], '^IXIC':['nasdaq','纳斯达克'], '^DJI':['dow','道琼斯'], '^HSI':['恒生','hang seng']
  };
  const MARKET_DEFAULT={美股市场:'USD',A股市场:'CNY',港股市场:'HKD',台湾市场:'TWD',日本市场:'JPY',韩国市场:'KRW',欧洲市场:'EUR'};
  const clean=v=>String(v||'').trim().toLowerCase().replace(/[\s._\-/]+/g,'');
  function catalog(seed=[]){
    const seen=new Set(),out=[];
    for(const a of seed){if(a.scope!=='watchlist')continue;const key=`${a.symbol}|${a.group}`;if(seen.has(key))continue;seen.add(key);const aliases=[a.symbol,a.name,...(ALIASES[a.symbol]||[]),...(ALIASES[String(a.symbol).replace(/\.(SS|SZ|HK|TW|KS|KQ|T|AS|SW)$/,'')]||[])];out.push({symbol:a.symbol,name:a.name,market:a.group,asset:a.asset,currency:a.currency||MARKET_DEFAULT[a.group]||'USD',aliases:[...new Set(aliases)]})}
    return out;
  }
  function score(item,query){const q=clean(query);if(!q)return 0;const sym=clean(item.symbol),name=clean(item.name),aliases=(item.aliases||[]).map(clean);if(sym===q)return 1000;if(name===q)return 950;if(aliases.includes(q))return 900;if(sym.startsWith(q))return 800;if(name.startsWith(q))return 760;if(aliases.some(x=>x.startsWith(q)))return 700;if(sym.includes(q))return 620;if(name.includes(q))return 600;if(aliases.some(x=>x.includes(q)))return 560;return 0}
  function localSearch(query,seed,limit=8){return catalog(seed).map(x=>({...x,_score:score(x,query),source:'本地目录'})).filter(x=>x._score>0).sort((a,b)=>b._score-a._score||a.symbol.localeCompare(b.symbol)).slice(0,limit)}
  function normalizeRemote(x){return{symbol:String(x.symbol||'').toUpperCase(),name:x.name||x.symbol,market:x.market||'美股市场',asset:x.asset||'股票',currency:x.currency||MARKET_DEFAULT[x.market]||'USD',exchange:x.exchange||'',aliases:[],source:'在线搜索',_score:500}}
  function merge(local=[],remote=[],limit=10){const map=new Map();for(const x of [...local,...remote.map(normalizeRemote)]){const key=`${x.symbol}|${x.market}`;if(!map.has(key)||x._score>(map.get(key)._score||0))map.set(key,x)}return[...map.values()].sort((a,b)=>(b._score||0)-(a._score||0)).slice(0,limit)}
  async function remoteSearch(query,apiBase,signal){if(!apiBase||query.trim().length<1)return[];const r=await fetch(`${apiBase.replace(/\/$/,'')}/search?q=${encodeURIComponent(query.trim())}`,{cache:'no-store',signal});if(!r.ok)throw new Error(`搜索服务 HTTP ${r.status}`);const data=await r.json();return(data.results||[]).map(normalizeRemote)}
  globalThis.InstrumentSearch={catalog,localSearch,remoteSearch,merge,score,clean};
})();
