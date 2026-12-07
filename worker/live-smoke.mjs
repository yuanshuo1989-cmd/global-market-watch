import assert from 'node:assert/strict';
const base=(process.env.WORKER_URL||'').replace(/\/$/,'');
const origin=process.env.PAGES_ORIGIN||'https://YOUR-GITHUB-USERNAME.github.io';
if(!base)throw new Error('Set WORKER_URL=https://your-worker.workers.dev');
async function get(path){const r=await fetch(base+path,{headers:{Origin:origin}});const text=await r.text();let data;try{data=JSON.parse(text)}catch{throw new Error(`${path}: non-JSON ${r.status}: ${text.slice(0,200)}`)}assert.equal(r.headers.get('access-control-allow-origin'),origin,`${path}: CORS mismatch`);assert.ok(r.ok,`${path}: HTTP ${r.status} ${JSON.stringify(data)}`);return data}
const health=await get('/health?deep=1');assert.equal(health.searchOk,true,`deep search failed: ${health.searchError||''}`);
const cases=[['CRM','CRM','美股市场'],['600036','600036.SS','A股市场'],['招商银行','600036.SS','A股市场'],['1299','1299.HK','港股市场'],['2454','2454.TW','台湾市场'],['6758','6758.T','日本市场'],['000270','000270.KS','韩国市场']];
for(const[q,symbol,market]of cases){const d=await get(`/search?q=${encodeURIComponent(q)}`);assert.ok(d.results.some(x=>x.symbol===symbol&&x.market===market),`${q}: missing ${symbol}/${market}; got ${JSON.stringify(d.results.slice(0,5))}`)}
console.log('LIVE search + CORS smoke passed for',cases.length,'queries');
console.log('Providers:',health.searchProviders);
