# 全球市场一览 PWA v4.1

本修复版只改动“添加自选”搜索和对话框关闭行为，不改变市场总览、自选分类、普通行情或夜盘判定逻辑。

## 修复1：搜索未添加证券

“添加自选”不再只依赖预置关注列表：

- 本地目录立即给出已有可识别候选；
- 同一个Cloudflare Worker的 `/search` 在线搜索完整市场目录；
- TradingView Symbol Search和Yahoo Search并行查询、合并、去重；
- 支持代码、英文ticker、中文或英文简称；
- 优先标准化A股、港股、美股、台股、日股和韩股；
- 选择候选后自动回填标准代码、名称、市场、类型和币种；
- 候选不要求已在自选或预置列表中。

### 重要：为什么未配置Worker时仍只能搜本地

GitHub Pages是纯静态托管，不能可靠绕过第三方搜索接口的CORS。在线搜索必须经过包内已有的Cloudflare Worker。前端与夜盘共用同一个 `marketApiBase`，不需要第二个服务。

部署Worker：

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put TIINGO_TOKEN
npm run deploy
```

`worker/wrangler.toml`：

```toml
ALLOWED_ORIGIN = "https://YOUR-GITHUB-USERNAME.github.io"
```

根目录 `config.js`：

```js
window.APP_CONFIG = {
  marketApiBase: 'https://YOUR-WORKER.workers.dev'
};
```

重新发布GitHub Pages。未配置时，对话框会明确显示“在线证券搜索未连接”，而不是假装已经搜索全市场。

## 修复2：对话框关闭

以下方式均已显式绑定：

- 右上角 ×；
- “取消”按钮；
- 点击对话框外的遮罩；
- Esc键；
- 成功添加后自动关闭。

同时移除了此前导致问题的 `form method="dialog" + submit preventDefault`组合。增加了无原生`showModal()`时的fallback、iPhone安全区、滚动容器、`-webkit-overflow-scrolling: touch`及触控按钮行为。

## GitHub Pages发布

项目已包含 `.github/workflows/pages.yml`。提交到仓库，将Settings → Pages设为 **GitHub Actions**。

本地预览：

```bash
python3 -m http.server 4173
```

## 测试

```bash
node tests/search.test.cjs
node tests/worker.test.mjs
node tests/pages.test.cjs
```

部署Worker后的真实网络测试：

```bash
WORKER_URL=https://YOUR-WORKER.workers.dev \
PAGES_ORIGIN=https://YOUR-GITHUB-USERNAME.github.io \
node worker/live-smoke.mjs
```

详细说明见 `SEARCH-AUDIT.md`、`NETWORK-AUDIT.md`。行情仅供信息展示，不构成投资建议。
