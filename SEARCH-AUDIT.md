# v4.1 在线证券搜索与CORS审计

## 结论

GitHub Pages 页面不能可靠地直接请求第三方证券搜索接口：第三方可能不返回允许 Pages Origin 的 `Access-Control-Allow-Origin`，也可能按浏览器指纹或来源风控。v4.1 **不依赖浏览器直接访问第三方搜索源**，而是把在线搜索接入与夜盘相同的 Cloudflare Worker：

```text
GitHub Pages → CORS → Cloudflare Worker /search → TradingView Symbol Search + Yahoo Finance Search
```

前端不再把本地预置列表当作完整市场目录。输入时会同时呈现：

1. 本地候选：用于离线和即时响应；
2. Worker在线候选：包含尚未添加、也未预置的市场证券。

## 在线源

### TradingView Symbol Search v3

Worker请求：

```text
https://symbol-search.tradingview.com/symbol_search/v3/?text={query}&hl=1&lang=zh&domain=production
```

该目录返回 ticker、名称、类型、交易所与币种。Worker将交易所标准化为：

| 交易所 | 标准代码示例 | 市场 |
|---|---|---|
| NASDAQ/NYSE/AMEX | NVDA | 美股市场 |
| SSE | 688981.SS | A股市场 |
| SZSE | 000001.SZ | A股市场 |
| BSE | 920xxx.BJ | A股市场 |
| HKEX | 9988.HK / 0981.HK | 港股市场 |
| TWSE/TPEX | 2330.TW / xxxx.TWO | 台湾市场 |
| TSE/JPX | 7203.T | 日本市场 |
| KRX/KOSDAQ | 005930.KS / xxxxxx.KQ | 韩国市场 |

### Yahoo Finance Search

作为第二目录并行查询，用来补充名称、ticker和部分交易所结果。两个上游合并去重；一个失败时另一个仍可返回。

## CORS验证范围

Worker处理：

- `OPTIONS` 预检；
- `GET /search?q=...`；
- `Access-Control-Allow-Origin` 仅返回配置的 GitHub Pages Origin；
- 非许可Origin不会收到与自己匹配的ACAO；
- `Vary: Origin`；
- `GET, OPTIONS`和86400秒预检缓存。

自动测试覆盖预检、允许Origin、拒绝非许可Origin、返回结构和六类市场标准化映射。

## 在线实测方式

我还从构建容器直接探测了 TradingView 与 Yahoo 搜索端点；该容器的外网出口拦截了两次请求，均表现为 `fetch failed`，因此不能把本地模拟测试包装成真实线上成功。交付环境也没有你的Cloudflare账户、Worker URL或GitHub Pages Origin，所以不能声称已经完成你最终域名上的端到端网络实测。

为把验证落到实际部署环境，包内提供 `worker/live-smoke.mjs`。部署后必须运行：

```bash
WORKER_URL=https://YOUR-WORKER.workers.dev \
PAGES_ORIGIN=https://YOUR-USER.github.io \
node worker/live-smoke.mjs
```

脚本会实际从Worker发起在线请求，验证CORS和以下未必已在自选中的证券：

- CRM（美股，未预置）
- 600036 / 招商银行（A股，未预置）
- 1299（港股，未预置）
- 2454（台股，未预置）
- 6758（日股，未预置）
- 000270（韩股，未预置）

任何一个市场缺失时脚本会以非零状态退出。Worker的 `/health?deep=1` 也会实际探测上游并报告 `searchOk` 和各搜索提供商状态。
