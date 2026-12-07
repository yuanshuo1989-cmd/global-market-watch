const JSON_HEADERS={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};

function cors(origin,env){
  const allowed=(env.ALLOWED_ORIGIN||'*').split(',').map(x=>x.trim()).filter(Boolean);
  const value=allowed.includes('*')?'*':allowed.includes(origin)?origin:allowed[0]||'null';
  return {'Access-Control-Allow-Origin':value,'Vary':'Origin','Access-Control-Allow-Methods':'GET,OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'};
}
function reply(body,status,origin,env,extra={}){return new Response(JSON.stringify(body),{status,headers:{...JSON_HEADERS,...cors(origin,env),...extra}})}
function etParts(date=new Date()){
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(date);
  return Object.fromEntries(parts.map(x=>[x.type,x.value]));
}
function sessionInfo(date=new Date()){
  const p=etParts(date),m=Number(p.hour)*60+Number(p.minute),w=p.weekday;
  const weekday=['Mon','Tue','Wed','Thu','Fri'].includes(w);
  let session='closed';
  if(w==='Sun'&&m>=1200)session='overnight';
  else if(weekday&&m<240)session='overnight';
  else if(weekday&&m>=240&&m<570)session='premarket';
  else if(weekday&&m>=570&&m<960)session='regular';
  else if(weekday&&m>=960&&m<1200)session='postmarket';
  else if(['Mon','Tue','Wed','Thu'].includes(w)&&m>=1200)session='overnight';
  const labels={overnight:'夜盘',premarket:'盘前',regular:'日盘',postmarket:'盘后',closed:'休市'};
  return {session,label:labels[session],easternTime:`${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second} ET`};
}
const SEARCH_EXCHANGES={
  NASDAQ:['美股市场','USD',''],NYSE:['美股市场','USD',''],AMEX:['美股市场','USD',''],ARCA:['美股市场','USD',''],OTC:['美股市场','USD',''],
  SSE:['A股市场','CNY','.SS'],SZSE:['A股市场','CNY','.SZ'],BSE:['A股市场','CNY','.BJ'],
  HKEX:['港股市场','HKD','.HK'],TWSE:['台湾市场','TWD','.TW'],TPEX:['台湾市场','TWD','.TWO'],
  TSE:['日本市场','JPY','.T'],JPX:['日本市场','JPY','.T'],KRX:['韩国市场','KRW','.KS'],KOSDAQ:['韩国市场','KRW','.KQ'],
  EURONEXT:['欧洲市场','EUR','.AS'],XETR:['欧洲市场','EUR','.DE'],FWB:['欧洲市场','EUR','.F'],LSE:['欧洲市场','GBP','.L'],SIX:['欧洲市场','CHF','.SW']
};
function stripHighlight(v){return String(v||'').replace(/<[^>]*>/g,'').replace(/\*/g,'').trim()}
function standardizeSymbol(symbol,exchange){
  let raw=String(symbol||'').toUpperCase().trim(),ex=String(exchange||'').toUpperCase();
  if(raw.includes(':')){const parts=raw.split(':');ex=parts[0]||ex;raw=parts.at(-1)}
  if(/\.(SS|SZ|BJ|HK|TW|TWO|T|KS|KQ|AS|DE|F|L|SW)$/.test(raw))return raw;
  const suffix=SEARCH_EXCHANGES[ex]?.[2]||'';
  if(ex==='HKEX')raw=raw.padStart(4,'0');
  return raw+suffix;
}
function typeToAsset(type){const t=String(type||'').toUpperCase();return t.includes('ETF')?'ETF':t.includes('INDEX')?'指数':t.includes('FUTURE')?'期货':t.includes('FUND')?'基金':'股票'}
function normalizeTradingViewSymbol(q){
  const exchange=String(q.exchange||q.source2?.id||'').toUpperCase(),meta=SEARCH_EXCHANGES[exchange];
  if(!meta)return null;
  return {symbol:standardizeSymbol(q.symbol,exchange),name:stripHighlight(q.description||q.symbol),market:meta[0],asset:typeToAsset(q.type),currency:q.currency_code||meta[1],exchange,provider:'tradingview-symbol-search'};
}
function normalizeSearchQuote(q){
  const symbol=String(q.symbol||'').toUpperCase(),exchange=String(q.exchange||q.exchDisp||'').toUpperCase();
  let market='美股市场',currency=q.currency||'USD';
  if(symbol.endsWith('.SS')||symbol.endsWith('.SZ')||symbol.endsWith('.BJ')){market='A股市场';currency='CNY'}
  else if(symbol.endsWith('.HK')){market='港股市场';currency='HKD'}
  else if(symbol.endsWith('.TW')||symbol.endsWith('.TWO')){market='台湾市场';currency='TWD'}
  else if(symbol.endsWith('.T')){market='日本市场';currency='JPY'}
  else if(symbol.endsWith('.KS')||symbol.endsWith('.KQ')){market='韩国市场';currency='KRW'}
  else if(/\.(AS|SW|DE|L|PA)$/.test(symbol)){market='欧洲市场';currency=symbol.endsWith('.L')?'GBP':symbol.endsWith('.SW')?'CHF':'EUR'}
  return {symbol,name:q.longname||q.shortname||q.name||symbol,market,asset:typeToAsset(q.quoteType||q.typeDisp),currency,exchange,provider:'yahoo-search'};
}
async function tradingViewSearch(query){
  const url=new URL('https://symbol-search.tradingview.com/symbol_search/v3/');
  url.searchParams.set('text',query);url.searchParams.set('hl','1');url.searchParams.set('exchange','');url.searchParams.set('lang','zh');url.searchParams.set('domain','production');
  const r=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0','Accept':'*/*','Origin':'https://www.tradingview.com','Referer':'https://www.tradingview.com/'}});
  if(!r.ok)throw new Error(`TradingView symbol search ${r.status}`);
  const data=await r.json();return(data.symbols||[]).map(normalizeTradingViewSymbol).filter(Boolean);
}
async function yahooSearch(query){
  const url=new URL('https://query2.finance.yahoo.com/v1/finance/search');url.searchParams.set('q',query);url.searchParams.set('quotesCount','20');url.searchParams.set('newsCount','0');url.searchParams.set('enableFuzzyQuery','true');
  const r=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0','Accept':'application/json'}});if(!r.ok)throw new Error(`Yahoo symbol search ${r.status}`);
  const data=await r.json();return(data.quotes||[]).filter(q=>q.symbol&&['EQUITY','ETF','INDEX','FUTURE','MUTUALFUND'].includes(String(q.quoteType||'').toUpperCase())).map(normalizeSearchQuote);
}
function rankResult(x,query){const q=String(query).toLowerCase().replace(/\s/g,''),s=x.symbol.toLowerCase().replace(/\s/g,''),n=x.name.toLowerCase().replace(/\s/g,'');return s===q?1000:n===q?950:s.startsWith(q)?850:n.startsWith(q)?800:s.includes(q)?700:n.includes(q)?650:500}
async function searchSymbols(query){
  const settled=await Promise.allSettled([tradingViewSearch(query),yahooSearch(query)]),map=new Map(),providers={tradingView:settled[0].status,yahoo:settled[1].status};
  for(const result of settled)if(result.status==='fulfilled')for(const x of result.value){const key=`${x.symbol}|${x.market}`;if(!map.has(key))map.set(key,x)}
  const results=[...map.values()].map(x=>({...x,score:rankResult(x,query)})).sort((a,b)=>b.score-a.score).slice(0,20);
  if(!results.length&&settled.every(x=>x.status==='rejected'))throw new Error(`all symbol search providers failed: ${settled.map(x=>x.reason?.message).join('; ')}`);
  return {results,providers};
}
function parseSymbols(url){return[...new Set((url.searchParams.get('symbols')||'').split(',').map(x=>x.trim().toUpperCase()).filter(x=>/^[A-Z][A-Z0-9.-]{0,10}$/.test(x)))].slice(0,100)}
async function tiingo24x5(symbols,env,now=new Date()){
  if(!env.TIINGO_TOKEN)throw new Error('TIINGO_TOKEN is not configured');
  const current=sessionInfo(now);
  if(current.session==='closed')return {session:current,quotes:[],message:'当前不在美股24×5交易时段'};
  const url=new URL('https://api.tiingo.com/tiingo/equity/intraday/');url.searchParams.set('tickers',symbols.join(','));
  const r=await fetch(url,{headers:{'Authorization':`Token ${env.TIINGO_TOKEN}`,'Accept':'application/json'}});
  if(!r.ok)throw new Error(`Tiingo 24x5 upstream ${r.status}`);
  const rows=await r.json(),nowMs=now.getTime();
  const quotes=(Array.isArray(rows)?rows:[]).map(row=>{
    const timestamp=row.timestamp||row.quoteTimestamp||row.lastSaleTimestamp||null;
    const ageSeconds=timestamp?Math.max(0,Math.round((nowMs-Date.parse(timestamp))/1000)):null;
    const price=row.tngoLast??row.last??row.mid??null;
    const prevClose=row.prevClose??null;
    const change=price!=null&&prevClose!=null?price-prevClose:null;
    return {symbol:String(row.ticker||'').toUpperCase(),price,prevClose,referenceClose:row.close??prevClose,change,changePct:price!=null&&prevClose?((price-prevClose)/prevClose*100):null,bid:row.lqBidPrice??row.bidPrice??null,ask:row.lqAskPrice??row.askPrice??null,timestamp,ageSeconds,stale:ageSeconds==null||ageSeconds>900,session:current.session,sessionLabel:current.label,provider:'tiingo-24x5'};
  }).filter(q=>q.symbol&&q.price!=null);
  return {session:current,quotes};
}
export default {async fetch(request,env){
  const origin=request.headers.get('Origin')||'';
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors(origin,env)});
  if(request.method!=='GET')return reply({error:'Method not allowed'},405,origin,env);
  const url=new URL(request.url);
  try{
    if(url.pathname==='/health'){const body={ok:true,provider:'tiingo-24x5',tokenConfigured:!!env.TIINGO_TOKEN,...sessionInfo()};if(url.searchParams.get('deep')==='1'){try{const probe=await searchSymbols('NVDA');body.searchOk=probe.results.some(x=>x.symbol==='NVDA');body.searchProviders=probe.providers;body.searchSample=probe.results.slice(0,3)}catch(e){body.searchOk=false;body.searchError=e.message}}return reply(body,200,origin,env);}
    if(url.pathname==='/search'){const q=(url.searchParams.get('q')||'').trim();if(q.length<1)return reply({results:[]},200,origin,env);const found=await searchSymbols(q);return reply(found,200,origin,env,{'Cache-Control':'public, max-age=300'})}
    if(url.pathname==='/market24x5'||url.pathname==='/overnight'){const symbols=parseSymbols(url);if(!symbols.length)return reply({error:'symbols is required'},400,origin,env);return reply(await tiingo24x5(symbols,env),200,origin,env)}
    return reply({error:'Not found'},404,origin,env);
  }catch(e){return reply({error:e.message||'Upstream failure',...sessionInfo()},502,origin,env)}
}};
export {cors,etParts,sessionInfo,normalizeSearchQuote,normalizeTradingViewSymbol,standardizeSymbol,searchSymbols,tiingo24x5};
