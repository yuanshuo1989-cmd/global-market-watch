/*
 * GitHub Pages 前端配置。
 * 部署 worker/ 后，把 marketApiBase 改成你的 workers.dev 地址；结尾不要加 /。
 * API Token 只存放在 Cloudflare Worker Secret 中，不放在此文件，也不需要终端用户输入。
 */
window.APP_CONFIG = {
  marketApiBase: 'https://global-market-api.yuanshuo1989.workers.dev',
  // 示例：'https://global-market-api.<your-subdomain>.workers.dev'
};
