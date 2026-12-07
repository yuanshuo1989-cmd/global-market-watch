import assert from 'node:assert/strict';
import worker,{sessionInfo,tiingo24x5} from '../worker/worker.js';
const env={ALLOWED_ORIGIN:'https://shawn.example.github.io',TIINGO_TOKEN:'secret-token'};
const cases=[
  [new Date('2026-12-07T06:09:00Z'),'overnight','夜盘'],
  [new Date('2026-12-07T13:00:00Z'),'premarket','盘前'],
  [new Date('2026-12-07T15:00:00Z'),'regular','日盘'],
  [new Date('2026-12-07T22:00:00Z'),'postmarket','盘后'],
  [new Date('2026-12-12T15:00:00Z'),'closed','休市']
];
for(const[date,session,label]of cases){const got=sessionInfo(date);assert.equal(got.session,session);assert.equal(got.label,label)}
const boundaries=[['2026-12-07T08:59:00Z','overnight'],['2026-12-07T09:00:00Z','premarket'],['2026-12-07T14:29:00Z','premarket'],['2026-12-07T14:30:00Z','regular'],['2026-12-07T20:59:00Z','regular'],['2026-12-07T21:00:00Z','postmarket'],['2026-12-08T00:59:00Z','postmarket'],['2026-12-08T01:00:00Z','overnight']];
for(const[iso,session]of boundaries)assert.equal(sessionInfo(new Date(iso)).session,session,iso);
const originalFetch=globalThis.fetch;let timestamp='2026-12-07T01:08:30-05:00',lastRequest;
globalThis.fetch=async(url,options={})=>{lastRequest={url:String(url),options};return new Response(JSON.stringify([{ticker:'AAPL',tngoLast:350.25,prevClose:346.82,close:347.10,timestamp,lqBidPrice:350.2,lqAskPrice:350.3}]),{status:200,headers:{'Content-Type':'application/json'}})};
for(const[date,session]of cases.slice(0,4)){timestamp=new Date(date.getTime()-30_000).toISOString();const data=await tiingo24x5(['AAPL'],env,date);assert.equal(data.session.session,session);assert.equal(data.quotes[0].session,session);assert.equal(data.quotes[0].price,350.25);assert.equal(data.quotes[0].prevClose,346.82);assert.equal(data.quotes[0].referenceClose,347.10);assert.ok(Math.abs(data.quotes[0].change-3.43)<0.001);assert.ok(Math.abs(data.quotes[0].changePct-0.98898)<0.001);assert.equal(data.quotes[0].stale,false);assert.match(lastRequest.options.headers.Authorization,/secret-token/);assert.ok(!lastRequest.url.includes('secret-token'))}
const closed=await tiingo24x5(['AAPL'],env,cases[4][0]);assert.equal(closed.quotes.length,0);assert.equal(closed.session.session,'closed');
const routeResponse=await worker.fetch(new Request('https://worker.example/market24x5?symbols=AAPL',{headers:{Origin:'https://shawn.example.github.io'}}),env);assert.equal(routeResponse.status,200);assert.equal(routeResponse.headers.get('access-control-allow-origin'),'https://shawn.example.github.io');
globalThis.fetch=originalFetch;
console.log('Worker 24x5 four-session fields and route tests passed');
