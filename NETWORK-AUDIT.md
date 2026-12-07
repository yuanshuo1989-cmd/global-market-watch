# v4 夜盘网络与技术边界审计

审计基准时间：2026-12-07（美东夜盘时段）。

## v3.1 路径复核

| 路径 | 实际结果 | CORS/浏览器适用性 | 能否证明真实夜盘 |
|---|---|---|---|
| `us-overnight-stock-api.vercel.app/api?symbol=AAPL` | 实际请求返回 404 | 无可用响应，无法依赖 | 否 |
| `pyth.dourolabs.app/hermes/v2/price_feeds?...` 旧路径 | 实际请求返回 404 | 无稳定可用响应 | 否 |
| TradingView public scanner | 接口并非正式公开 SDK，跨域策略可变化 | 浏览器 POST 可能被 CORS/风控阻断 | 只能做普通/延长时段参考，不能证明 BOATS/23×5 夜盘 |
| 东方财富 JSONP | JSONP 可绕过浏览器 CORS | 可用于常规行情回退 | 返回字段没有足够的 venue/session 证据，不标为夜盘 |
| Yahoo Finance chart/search | GitHub Pages 直连经常被 CORS/403 阻断 | 放到 Worker 后可用于证券搜索 | 不作为真实夜盘来源 |

结论：**免 Token、纯浏览器、稳定、可验证的真实美股夜盘价，这四项无法同时满足。** v3.1 将不充分的公开源当作夜盘候选，是设计错误；v4 已删除该行为。

## v4 架构

```text
GitHub Pages（静态前端）
  ├─ 本地证券目录：离线匹配现有关注项
  ├─ /search ───────────────┐
  └─ /market24x5 ───────────┤ CORS
                             ▼
                    Cloudflare Worker
                      ├─ Yahoo symbol search
                      └─ Tiingo 24×5（Token 存 Worker Secret）
```

- GitHub Pages 继续只发布静态文件；
- Cloudflare Worker 是独立 HTTPS API，不改变 Pages 的静态属性；
- Token 只存在 Worker Secret，浏览器和 GitHub 仓库均看不到；
- Worker 限制 `Access-Control-Allow-Origin` 为指定 GitHub Pages Origin；
- Worker 在美股24×5开放时段调用同一 Tiingo 端点；
- Worker按美东时间返回 `overnight`、`premarket`、`regular` 或 `postmarket`；
- 页面只接受 `provider=tiingo-24x5` 且具有有效session、价格和时间戳的响应；
- 超过15分钟未更新的报价标成陈旧，不标为新鲜实时；
- 未配置网关或网关失败时，普通行情仍可用，但绝不冒充 Tiingo 24×5 参考价。

## 已执行的自动化验证

1. 美东时段边界：夜盘、盘前、常规盘、盘后；
2. Worker 对 GitHub Pages Origin 的 OPTIONS 预检和 CORS 响应；
3. 非许可 Origin 不会得到匹配的 ACAO；
4. Tiingo Token 只进 Authorization Header，不出现在 URL；
5. Tiingo 返回证券代码、时间戳、价格、前收盘映射；
6. 白天请求不会返回“overnight”报价；
7. 搜索输入 `NVDA`、`英伟`、`688981`、`中芯`、`台积`、`2330`、`AAPL`、`江波龙` 的本地候选与字段；
8. GitHub Pages 静态资源、脚本顺序、PWA缓存列表和ZIP完整性。

## 尚需部署后完成的现场验证

由于 Worker URL、Cloudflare账户和 Tiingo Token 属于部署者，交付包无法预先替你创建线上服务。部署后请运行：

```bash
curl -i -H 'Origin: https://YOUR-GITHUB-USERNAME.github.io' \
  'https://YOUR-WORKER.workers.dev/health'

curl -i -H 'Origin: https://YOUR-GITHUB-USERNAME.github.io' \
  'https://YOUR-WORKER.workers.dev/search?q=NVDA'

curl -i -H 'Origin: https://YOUR-GITHUB-USERNAME.github.io' \
  'https://YOUR-WORKER.workers.dev/market24x5?symbols=AAPL,NVDA'
```

最后一个请求应按当前美东时间返回 `overnight`、`premarket`、`regular` 或 `postmarket`，且每条有效报价应有 `provider = "tiingo-24x5"`、时间戳、当前参考价、昨收、涨跌额和涨跌幅。
