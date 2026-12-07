import assert from 'node:assert/strict';
import worker,{sessionInfo,normalizeSearchQuote,normalizeTradingViewSymbol,standardizeSymbol,tiingoOvernight} from '../worker/worker.js';
const env={ALLOWED_ORIGIN:'https://shawn.example.github.io',TIINGO_TOKEN:'secret-token'};
assert.equal(sessionInfo(new Date('2026-12-07T06:09:00Z')).session,'overnight');
assert.equal(sessionInfo(new Date('2026-12-07T15:00:00Z')).session,'regular');
assert.equal(sessionInfo(new Date('2026-12-07T22:00:00Z')).session,'postmarket');
const marketMappings=[
  [{symbol:'CRM',description:'Salesforce, Inc.',type:'stock',exchange:'NYSE',currency_code:'USD'},'CRM','美股市场'],
  [{symbol:'600036',description:'招商银行',type:'stock',exchange:'SSE',currency_code:'CNY'},'600036.SS','A股市场'],
  [{symbol:'1299',description:'友邦保险',type:'stock',exchange:'HKEX',currency_code:'HKD'},'1299.HK','港股市场'],
  [{symbol:'2454',description:'联发科',type:'stock',exchange:'TWSE',currency_code:'TWD'},'2454.TW','台湾市场'],
  [{symbol:'6758',description:'Sony Group',type:'stock',exchange:'TSE',currency_code:'JPY'},'6758.T','日本市场'],
  [{symbol:'000270',description:'Kia Corporation',type:'stock',exchange:'KRX',currency_code:'KRW'},'000270.KS','韩国市场']
];
for(const[input,symbol,market]of marketMappings){const got=normalizeTradingViewSymbol(input);assert.equal(got.symbol,symbol);assert.equal(got.market,market)}
assert.equal(standardizeSymbol('981','HKEX'),'0981.HK');
const hk=normalizeSearchQuote({symbol:'9988.HK',longname:'Alibaba Group',quoteType:'EQUITY'});assert.equal(hk.market,'港股市场');assert.equal(hk.currency,'HKD');
const originalFetch=globalThis.fetch;let upstream;
const byQuery={CRM:marketMappings[0][0],'600036':marketMappings[1][0],'招商银行':marketMappings[1][0],'1299':marketMappings[2][0],'2454':marketMappings[3][0],'6758':marketMappings[4][0],'000270':marketMappings[5][0],NVDA:{symbol:'NVDA',description:'NVIDIA Corporation',type:'stock',exchange:'NASDAQ',currency_code:'USD'}};
globalThis.fetch=async(url,options={})=>{upstream={url:String(url),options};const u=new URL(String(url));if(u.hostname==='symbol-search.tradingview.com'){const item=byQuery[u.searchParams.get('text')];return new Response(JSON.stringify({symbols:item?[item]:[]}),{status:200,headers:{'Content-Type':'application/json'}})}if(u.pathname.includes('/v1/finance/search'))return new Response(JSON.stringify({quotes:[]}),{status:200,headers:{'Content-Type':'application/json'}});return new Response(JSON.stringify([{ticker:'AAPL',tngoLast:350.25,prevClose:346.82,timestamp:'2026-12-07T01:08:30-05:00',lqBidPrice:350.2,lqAskPrice:350.3}]),{status:200,headers:{'Content-Type':'application/json'}})};
const night=await tiingoOvernight(['AAPL'],env,new Date('2026-12-07T06:09:00Z'));assert.equal(night.quotes[0].price,350.25);assert.equal(night.quotes[0].session,'overnight');assert.equal(night.quotes[0].stale,false);assert.match(upstream.options.headers.Authorization,/secret-token/);assert.ok(!upstream.url.includes('secret-token'));
const daytime=await tiingoOvernight(['AAPL'],env,new Date('2026-12-07T15:00:00Z'));assert.equal(daytime.quotes.length,0);
const preflight=await worker.fetch(new Request('https://worker.example/search?q=CRM',{method:'OPTIONS',headers:{Origin:'https://shawn.example.github.io'}}),env);assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'https://shawn.example.github.io');
const onlineCases=[['CRM','CRM','美股市场'],['600036','600036.SS','A股市场'],['招商银行','600036.SS','A股市场'],['1299','1299.HK','港股市场'],['2454','2454.TW','台湾市场'],['6758','6758.T','日本市场'],['000270','000270.KS','韩国市场']];
for(const[q,symbol,market]of onlineCases){const r=await worker.fetch(new Request(`https://worker.example/search?q=${encodeURIComponent(q)}`,{headers:{Origin:'https://shawn.example.github.io'}}),env);assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'https://shawn.example.github.io');const d=await r.json();assert.ok(d.results.some(x=>x.symbol===symbol&&x.market===market),`${q}: missing ${symbol}`)}
const denied=await worker.fetch(new Request('https://worker.example/health',{headers:{Origin:'https://evil.example'}}),env);assert.notEqual(denied.headers.get('access-control-allow-origin'),'https://evil.example');
globalThis.fetch=originalFetch;
console.log('worker CORS, six-market online search, session and overnight tests passed');
