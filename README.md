# 网络修复版 1.1.0-web

**请先阅读 [网络修复部署说明](网络修复部署说明.md)**。以下为原网页移植说明，其中关于不支持网络中转和 1.0.0 版本的部分已被新说明替代。

# 优幕 Web（HTML + CSS + JavaScript）

此项目从用户提供的 UYouMuPlayer 原始 Android/Windows 源码移植，保留原 UI、路由、播放器、弹幕、Anime4K-lite 与本地 HLS.js。取消 Gradle、Kotlin、JVM、Android、WebView 宿主依赖，改成浏览器桥接。静态部署无须 Node.js、npm、编译、数据库或运行后端。Node.js 仅用于可选开发自测。

## 1. GitHub Pages 部署

1. 将本 ZIP 解压，**把解压后的文件和 vendor 文件夹直接上传到 GitHub 仓库根目录**；确保 `index.html` 与 `.nojekyll` 位于根目录，而不是额外套一层目录。
2. 在仓库的 Settings → Pages → Build and deployment，将 Source 设为 Deploy from a branch，选择 `main` 和 `/ (root)`，保存。
3. 等 Pages 部署完成后，在 Pages 页面点击 Visit site。项目站点一般为 `https://用户名.github.io/仓库名/`。用户主页仓库则可能没有仓库名路径。
4. 保持 HTTPS。页面使用相对资源路径，兼容项目子路径。首次访问 Service Worker 激活后可缓存媒体；如提示尚未接管页面，刷新一次。

不要把 ZIP 本身上传后就访问 ZIP。不要以双击 file:// 的方式作为正式运行方式：Web Worker、Service Worker、网络请求在 file:// 下受限制。本机开发可在解压目录执行 `python -m http.server 8000`，打开 `http://localhost:8000/`。这只是静态文件服务器，不是业务后端。

## 2. 使用方法

- 初始不预装视频源（原始压缩包也未包含任何实际模块包）。首页“去安装视频源”或 设置 → 视频源 → 添加，可使用在线仓库、模块 ZIP、manifest.json + main.js、HTTPS 安装地址及粘贴规则。只安装你信任并有权使用的模块。
- 首页右上角 **+** 可添加自己有权播放的 MP4 / WebM / M3U8 HTTPS 直链；将自动生成“我的网络视频”视频源，支持原播放器、详情、历史、收藏、搜索和缓存。不接受普通影视网站的页面地址作为视频文件。
- 设置 → 模块仓库地址，可替换为自己控制、允许 CORS 的 API-1 仓库索引。默认保留源码内原始 R2 index.json 地址；其线上状态、CORS 和模块兼容性未验证。
- 设置 → 数据管理，支持文本、JSON 文件、本机快照、HTTPS GET/PUT 网络备份。浏览器的本地记录不会自动跨设备同步。
- 播放器更多菜单内包含画中画（浏览器支持时）；投屏按钮改用 Remote Playback 或 Safari AirPlay，而非原生 DLNA 扫描。

## 3. 已移植与兼容范围

| 原功能 | Web 实现及边界 |
|---|---|
| 电脑/手机 UI、主题、分类、筛选、搜索、详情、选集 | 保留原响应式界面与逻辑，具体数据取决于可用模块 |
| 模块仓库、安装、编辑、卸载、启停、排序、更新 | Web 版桥接与 ZIP 解压；保留索引 SHA-256 文件校验及版本检查；部分依赖原生 API 的模块不能运行 |
| API-1 规则执行 | Web Worker 内执行 JS/CommonJS；实现同步 fetch/fetchText/fetchPlaylist、基本 HTML 树解析、URL、字节编码、状态、缓存等；HTML 解析是简化实现，不完全等价 Jsoup |
| 网络请求 | fetch 或 Worker XMLHttpRequest；请求必须符合浏览器 HTTPS/CORS 规则，不伪造受保护请求头；原生 HTTP 客户端的重定向控制及 Cookie 行为不能完全复现 |
| 播放 | 原 HTML5/HLS.js 控件，倍速、手势、进度、定时、选集、弹幕、画面滤镜、Web Audio/Anime4K-lite；依赖浏览器、媒体格式和 CORS，自动播放可能需要点击 |
| 历史、收藏、设置、播放进度、搜索历史、模块数据 | localStorage；按 Pages 子路径隔离；站点数据被清理或超出浏览器配额时可能丢失/失败 |
| 数据导入、导出、备份 | 原 JSON 结构；支持合并与覆盖；保存文件由浏览器处理 |
| 下载缓存 | Cache Storage + Service Worker；MP4 和简单独立 HLS 点播，支持普通分片、标准 AES-128 密钥 URI 和初始化分片的保存；不保证所有浏览器或流媒体格式可用。单集 512 MB 上限；暂停/恢复会重新下载，关闭页面后不能持续下载；不支持原生边下边播、字节范围 HLS、分离音轨、多级主播放列表、直播及专用加密流 |
| 投屏、全屏、画中画、亮度、音量 | 浏览器 Remote Playback/AirPlay、Fullscreen API、PiP API、页面遮罩亮度、媒体音量；iOS 等平台有额外限制，不能改变系统音量亮度 |
| 原生更新/公告 | `web-version.json` 作为网页公告及版本标记；网页更新通过 GitHub 上传新文件和刷新生效，不安装 APK/EXE |
| LAN 局域网传输、原生 DLNA、系统托盘、原生解码、专用媒体加密 | 无法仅凭静态网页实现原协议，已移除相关原生入口或返回明确错误。使用 JSON 导入导出、浏览器投屏作为替代 |
| HGhubX/同步加密 API | HGhubX 包、原生同步 MD5/SHA/AES/ECDH/HKDF/GZIP 等 HostApi 尚未移植，依赖这些接口的模块需要另行改写。索引校验用浏览器 Web Crypto，与规则内部同步加密接口不同。 |

## 4. 关于网络请求：GitHub Pages 不等于网络代理

静态网页可以真正请求 HTTP API，但不能解除浏览器同源策略。若第三方 API 或媒体服务器允许本站 Origin（例如 `Access-Control-Allow-Origin: *`），则可直接请求；如果需要自定义请求头或 PUT，服务器还需要正确处理 OPTIONS 预检、允许方法和请求头。HTTPS 页面不能任意读取 HTTP 资源。不要使用 `mode: no-cors` 当成解决方案，它无法让脚本读取响应。

原生客户端可以自行设置 Referer、Cookie、User-Agent 并通过本地 HTTP 代理播放；网页不能完全复现。若你拥有目标 API 且能控制服务端，建议让服务端提供 HTTPS 与 CORS。若确实需要经由中转，请自行部署受控 HTTPS 后端，并根据授权范围进行域名白名单、身份验证、速率限制等配置。**本交付不包含任何公共代理、后端或绕过跨域/DRM 的代码**，因此无法保证原有全部第三方模块直接兼容。

模块是可执行代码。Worker 只隔离界面线程，并非安全沙箱；可信模块仍可发起网络请求和访问浏览器允许的同源能力。不要安装未知或不可信规则，不要在模块中填入私密账户令牌；不要把私人数据备份、带访问令牌的链接、私有模块凭据提交到公开 GitHub 仓库。

## 5. 文件说明

- `index.html` / `app.css`：入口及响应式界面。
- `core.js` / `pages.js` / `player.js`：原界面及播放器适配。
- `web-bridge.js`：浏览器宿主、模块安装仓库、数据存储、网络请求及缓存。
- `module-worker.js` / `host_shim.js`：模块执行及同步宿主接口兼容层。
- `sw.js`：静态资源离线缓存及媒体缓存 Range 响应。
- `vendor/hls.min.js`：原项目内置 HLS.js，不依赖 CDN。
- `web-version.json`：网页版本及公告。
- `tests/smoke.cjs`：Node.js 模拟浏览器接口的桥接自测。

## 6. 验证记录

- 所有 JavaScript 文件通过 `node --check`。
- `node tests/smoke.cjs` 通过：模拟浏览器环境下的初始化、设置、模块安装、Worker 网络接口模拟、模块状态持久化、搜索、解析、历史、收藏、进度、备份/恢复、直链添加、HLS 检测、HTTP 限制和 LAN 不支持错误。
- 尝试 Chromium 桌面/手机真实端到端验证时，当前执行环境的浏览器管理策略阻止访问测试地址（ERR_BLOCKED_BY_ADMINISTRATOR）。因此未完成真实浏览器渲染、视频播放、真实网络 API、缓存和手机端验证，也未实际部署到你的 GitHub 仓库。请在 Pages 部署后，按第 2 节测试。模拟测试不等于第三方服务端真实可用。

原始 UI 和依赖文件沿用用户提供的项目。发布之前请确认拥有所需的代码、素材和第三方模块使用授权，并遵循对应许可证。
