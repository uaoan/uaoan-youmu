# 优幕 Web 1.2.0 — 自动联网部署版

**重要：仅上传静态文件、使用 Deploy from a branch 不会自动创建网络服务。** 旧版的 relayUrl 默认是空字符串；这也是为什么换包后仍然会出现 Failed to fetch。浏览器不能自行关闭其他网站的 CORS 规则。此版本通过 GitHub Actions 自动部署独立的 Cloudflare Worker，并把真实地址写入发布产物。静态前端仍由 GitHub Pages 提供，无需安装运行环境。Worker 需要你自己的 Cloudflare 账户授权；压缩包不包含已上线的服务或任何账号凭证。

## 一次性设置（以后推送 main 自动部署）

1. 解压压缩包，上传根目录全部文件，包括隐藏的 `.github/workflows/pages.yml` 和 `.nojekyll`。若用浏览器上传无法保留隐藏目录，可在 GitHub 中创建 `.github/workflows/pages.yml` 后复制原文件全文，或使用 Git 推送。不要把整个解压目录放到仓库的子目录。旧文件直接覆盖即可。
2. GitHub 仓库 → Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**，不是 Deploy from a branch。
3. 在 Cloudflare 控制台启用 Workers（首次可能需要设置 workers.dev 子域名）。记录账户 ID（Account ID），不是 Zone ID。创建只限当前账户的 Edit Cloudflare Workers API Token（按 Cloudflare 模板创建）。参考 https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/ 。
4. GitHub 仓库 → Settings → Secrets and variables → Actions → **Secrets** → New repository secret，分别添加 `CLOUDFLARE_API_TOKEN`（上一步 Token）与 `CLOUDFLARE_ACCOUNT_ID`（账户 ID）。不要把 Token 发给别人、放进 JavaScript、提交到 GitHub 文件或截图。
5. 在同一页的 **Variables** 标签下添加 `YOUMU_ALLOWED_HOSTS`（不是 Secret），内容是你有权访问的额外 API、图片和视频 CDN 的确切域名，用英文逗号分隔。仓库、GitHub raw、jsDelivr、弹幕的初始域名已包含。如你对截图中的 `silidm.com` 有访问授权，可将该域名加入此变量；其他源按其实际域名加入。不使用任意域名通配 `*`。重新部署后变量生效。域名白名单不等同于认证；公开服务可能被滥用，建议设置 Cloudflare 用量告警/限流，仅用于获得授权的数据，不允许公开转发私密认证数据。
6. GitHub → Actions → Deploy Youmu Pages and network relay → Run workflow → main。工作流会创建/更新中转、检查真实健康与跨域响应、访问独立的 GitHub 公共文件以验证实际请求、尝试读取真实仓库，再发布已写入真实中转地址的网页。原仓库单独失败会显示警告（不能用部署成功掩盖原仓库异常）。检查 Actions 运行日志和 Pages 页面链接。
7. 打开网页，刷新（电脑 Ctrl+F5，手机关闭标签重开；若旧缓存持续，清理站点缓存而不是清除全部站点数据）。设置 → 网络连接设置，显示自动部署地址、默认优先中转。以前保存的空地址不会覆盖新配置，不需要每台设备填写。保留原路径的浏览器存储、收藏、历史和模块。

## 排查四种结果

- 网页文件成功 + 中转未配置：仍在使用旧版或分支直发，请检查 GitHub Actions 配置及 Secrets。
- 中转健康检查失败：检查 Worker 部署、Pages Origin、域名与网络；先打开真实 Worker URL 加 `/health` 检查 JSON（应有 `ok:true,configured:true`）。仅打开根地址得到 404 是正常的，不能作为健康检测。
- 中转健康成功 + 仓库经中转失败：看实际 HTTP 状态/错误，原仓库可能已经停止服务、DNS 失效或拒绝请求。可以更换有效且获授权的兼容仓库；中转不能恢复已不存在的服务。
- 某个视频源失败：在网络设置的额外检测输入框中输入你有权访问的实际 API URL。若提示上游域名未授权，把确切域名加入 `YOUMU_ALLOWED_HOSTS` 后重新运行 workflow；若返回 403/404/5xx 或非预期内容，是上游拒绝、地址失效或规则不兼容，需要修正规则。视频 CDN 与重定向的实际域名也需授权；不保证所有第三方源能工作。

## 已经有自己的 Worker？可选择手动方式

无需自动部署时，先确认既有 Worker 的 `/health` 和 `/fetch` 接口与 `relay/worker.mjs` 兼容。在 `network-config.js` 填写自己真实的 HTTPS Worker 地址，配置 `managed:true, mode:'relay'`。然后可以继续用 main / root 分支发布；不要选择未配置的自动工作流。也可以在网页网络设置勾选“手动覆盖部署配置”并输入自己部署的地址。手动方式不会自动刷新仓库快照。

## 技术变化及限制

- GitHub Actions 自动生成实际 Worker 地址；旧 localStorage 空值不再优先于部署值。仅主动勾选手动覆盖时使用自定义设置。
- 统一覆盖 Fetch、模块内同步 XHR、图片、MP4/HLS、下载、弹幕和已有 bridge API；此前免 Referer 图片走直连的分支也修正。
- 四路独立诊断：站点文件、中转健康、仓库直连、仓库经中转，以及可选 API 测试。保留真实仓库快照与本地缓存回退，未捏造仓库内容。
- 上游需要 Cookie、复杂登录、DRM、原生接口等仍有浏览器或模块兼容限制。Worker 不保证第三方访问授权、可用性、速度或免费额度。不要用它绕过访问限制或转发你没有权限的数据。
- 本包通过 JavaScript 语法、模拟 Fetch/XHR、中转、媒体 Range、HLS 重写、旧配置迁移、诊断和部署配置生成测试。当前制作环境无法解析原 R2 仓库域名，且没有用户的 Cloudflare/GitHub 授权，所以没有部署真实 Worker，也未验证真实视频源播放。上线后自动检查实际服务是本次设计的一部分。

原生功能兼容情况见 `功能及兼容性参考.md` 中功能表（旧版部署操作已经废弃，以本 README 为准）。
