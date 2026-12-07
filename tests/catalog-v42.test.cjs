const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
require('../seed.js');global.MARKET_SEED=window.MARKET_SEED;
require('../catalog.js');global.MARKET_DIRECTORY=window.MARKET_DIRECTORY;require('../search.js');
const S=global.InstrumentSearch,seed=global.MARKET_SEED,directory=global.MARKET_DIRECTORY;
assert.ok(directory.length>=140,`catalog too small: ${directory.length}`);
const existing=new Set(seed.filter(x=>x.scope==='watchlist').map(x=>x.symbol));
const cases=[
 ['招商银行','600036.SS','A股市场'],['600036','600036.SS','A股市场'],['CMB','600036.SS','A股市场'],
 ['友邦','1299.HK','港股市场'],['AIA','1299.HK','港股市场'],
 ['Salesforce','CRM','美股市场'],['CRM','CRM','美股市场'],['赛富时','CRM','美股市场'],
 ['联发科','2454.TW','台湾市场'],['MediaTek','2454.TW','台湾市场'],
 ['丰田','7203.T','日本市场'],['Toyota','7203.T','日本市场'],
 ['起亚','000270.KS','韩国市场'],['Kia','000270.KS','韩国市场']
];
for(const[q,symbol,market]of cases){const r=S.localSearch(q,seed,12);assert.ok(r.some(x=>x.symbol===symbol&&x.market===market),`${q}: missing ${symbol}/${market}`);assert.ok(!existing.has(symbol),`${symbol} must prove search of an unadded security`)}
for(const market of ['A股市场','港股市场','美股市场','台湾市场','日本市场','韩国市场'])assert.ok(directory.some(x=>x.market===market),market);
const crm=S.localSearch('CRM',seed,12)[0];assert.deepEqual([crm.name,crm.symbol,crm.market,crm.currency],['赛富时','CRM','美股市场','USD']);
console.log('local six-market catalog tests passed:',directory.length,'entries,',cases.length,'queries');
