# 全球市场一览 V4.2

V4.2 是可直接上传到独立 GitHub 仓库的完整版本。它将 V4.1 的 Worker 在线搜索与安全夜盘架构，和大陆版的六市场本地证券目录合并为统一基线。

## V4.2改进

- 保留原有UI、关注数据、市场分类、人民币汇率方向及添加/删除逻辑；
- 内置六市场本地目录，即使Worker未部署也能搜索大量未关注证券；
- Worker在线搜索继续用于目录外证券；
- 本地候选与在线候选合并去重；
- 输入代码、ticker、中文简称、英文名称或常见别名均可模糊匹配；
- 添加对话框继续支持右上角关闭、取消、遮罩、Esc和iPhone触控关闭；
- 真实美股24×5夜盘仍通过Cloudflare Worker保存Token，浏览器不暴露密钥。

## 搜索覆盖

本地目录至少覆盖：A股、港股、美股、台股、日股、韩股，并与原始截图自选合并。示例：

| 输入 | 候选 |
|---|---|
| 招商银行 / 600036 / CMB | 600036.SS |
| 友邦 / 1299 / AIA | 1299.HK |
| Salesforce / CRM / 赛富时 | CRM |
| 联发科 / 2454 / MediaTek | 2454.TW |
| 丰田 / 7203 / Toyota | 7203.T |
| 起亚 / 000270 / Kia | 000270.KS |

这些示例均不是原始关注项，用于验证“未添加证券”可以被找到。

## 部署GitHub Pages

1. 解压并提交全部文件到新仓库；
2. Settings → Pages → Source 选择 **GitHub Actions**；
3. 推送到 `main`；
4. 内置 `.github/workflows/pages.yml` 自动发布。

## 部署搜索与夜盘Worker

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put TIINGO_TOKEN
```

编辑 `worker/wrangler.toml`：

```toml
ALLOWED_ORIGIN = "https://YOUR-GITHUB-USERNAME.github.io"
```

部署：

```bash
npm run deploy
```

把地址填入根目录 `config.js`：

```js
window.APP_CONFIG = {
  marketApiBase: 'https://YOUR-WORKER.workers.dev'
};
```

未配置Worker时，本地目录搜索和普通行情仍可用；在线全市场搜索及真实夜盘不可用，页面会明确提示。

## 美股24×5自动时段与双层价格

“美股夜盘”已升级为“美股24×5”。应用按美东时间自动切换，不需要用户手动选择时段：

- 20:00–03:59：夜盘
- 04:00–09:29：盘前
- 09:30–16:00：日盘
- 16:00–20:00：盘后

“美股24×5”页和“我的关注”中的每只美股都使用同一 Tiingo 24×5 数据。主层显示当前时段参考价、相对昨收的涨跌额和涨跌幅；第二层显示昨收或收盘/昨收参考，以及更新时间和数据新鲜度。周末休市时保留最后一次参考值，但明确显示原时段，不冒充当前实时价。

## PWA身份

```text
name: 全球市场一览 V4.2
short_name: 全球市场V4.2
manifest id: ./global-market-v42
start_url: ./index.html?source=pwa-v42
Service Worker cache: global-market-v4.2.1
localStorage: global-market-pwa-v42
```

## 测试

```bash
node tests/search.test.cjs
node tests/worker.test.mjs
node tests/pages.test.cjs
node tests/catalog-v42.test.cjs
```

Worker上线后：

```bash
WORKER_URL=https://YOUR-WORKER.workers.dev \
PAGES_ORIGIN=https://YOUR-GITHUB-USERNAME.github.io \
node worker/live-smoke.mjs
```

行情仅供信息展示，不构成投资建议。
