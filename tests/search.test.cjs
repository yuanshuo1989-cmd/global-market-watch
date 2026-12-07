const assert=require('node:assert/strict');
global.window={};require('../seed.js');global.MARKET_SEED=window.MARKET_SEED;require('../catalog.js');global.MARKET_DIRECTORY=window.MARKET_DIRECTORY;require('../search.js');
const S=global.InstrumentSearch,seed=global.MARKET_SEED;
const cases=[
  ['NVDA','NVDA','英伟达'],['英伟','NVDA','英伟达'],['688981','688981.SS','中芯国际'],['中芯','688981.SS','中芯国际'],['台积','TSM','台积电 ADR'],['2330','2330.TW','台积电（台湾）'],['AAPL','AAPL','苹果'],['江波龙','301308.SZ','江波龙']
];
for(const[q,symbol,name]of cases){const r=S.localSearch(q,seed,10);assert.ok(r.length,`${q} no results`);assert.ok(r.some(x=>x.symbol===symbol&&x.name.includes(name)),`${q} missing ${symbol}`)}
const exact=S.localSearch('NVDA',seed,8)[0];assert.equal(exact.symbol,'NVDA');assert.equal(exact.market,'美股市场');assert.equal(exact.asset,'股票');assert.equal(exact.currency,'USD');
const merged=S.merge(S.localSearch('TSM',seed,8),[{symbol:'TSM',name:'Taiwan Semiconductor',market:'美股市场',asset:'股票',currency:'USD'}]);assert.equal(merged.filter(x=>x.symbol==='TSM').length,1);
console.log('search/autofill tests passed:',cases.length,'queries');
(async()=>{const old=global.fetch;global.fetch=async()=>({ok:true,json:async()=>({results:[{symbol:'ZS',name:'Zscaler, Inc.',market:'美股市场',asset:'股票',currency:'USD',exchange:'NYSE'}]})});const remote=await S.remoteSearch('Zscaler','https://worker.example');assert.equal(remote[0].symbol,'ZS');assert.equal(S.localSearch('ZS',seed,10).length,0,'ZS should prove online result outside local directory');global.fetch=old;console.log('unseeded remote candidate test passed')})().catch(e=>{console.error(e);process.exit(1)});
