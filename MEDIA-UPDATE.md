# 优幕 Web V1.3 媒体修复增量包

适用于已能加载分类和在线仓库的 V1.2。**先升级 Worker，再升级网页。** 保留原 `network-config.js`、浏览器历史记录、收藏和模块；不要删除站点数据。

## 1. Cloudflare Worker
进入原 youmu-network → Edit code，使用 relay/worker.mjs 的完整代码覆盖并 Deploy。不创建新 Worker，不清除 ALLOWED_ORIGINS 和 ALLOWED_HOSTS。打开原 Worker 地址加 /health，应出现 version:3、mediaProbe:true、configured:true。此健康检查不代表所有媒体可用。

截图中的播放错误表明 www.sorani-vids.xyz 未被授权。仅在确认有权使用相应接口时，在现有 ALLOWED_HOSTS 尾部追加英文逗号和该域名；不要清空原有域名，也不要设置 *。图片 CDN、播放列表和分片域名可能不同，需按授权逐项添加。若 Actions 自动部署，同步修改 YOUMU_ALLOWED_HOSTS 变量，避免覆盖手动设置。

## 2. GitHub Pages
将压缩包内的 index.html、core.js、player.js、web-bridge.js、network-ui.js、network-common.js、module-worker.js、sw.js、web-version.json 及 relay/worker.mjs 覆盖原仓库相同路径。压缩包故意不含 network-config.js，不会覆盖现有 Worker 配置。其余文件保留原样，不要用增量包替换整个仓库。如果使用 Actions，需等待工作流成功后访问。如果使用 main / root，直接发布即可。

发布完成后 Ctrl+F5，手机关闭旧标签后重新打开；网络设置应显示 1.3、Worker v3。旧缓存仍存在时，可以在开发者工具 Application → Service Workers 中 Unregister，再刷新（不要 Clear site data）。

## 3. 新诊断
先打开列表和尝试播放，然后打开设置 → 网络连接设置 → 查看图片与播放失败记录。图片最终中转失败后，会对每个域名最多每分钟取一次小样本并记录响应错误，并尝试正常的 HTTPS 图片直连显示。图片仍不可用时依旧显示占位符。播放器会预检中转媒体响应，识别没有 .m3u8 后缀的 HLS，识别错误网页、HTTP 错误；如果首帧一直未出现会提示超时。HLS 分片请求错误尽可能显示实际 HTTP 状态及错误正文。

## 4. 验证边界
已在 Node 中通过模拟 Worker API/CORS、图片头处理、无后缀 HLS、小样本探测、Range、重定向限制、嵌套播放列表、主机白名单、原有模块及数据桥接回归测试。尚未在你的 Cloudflare 帐户、实际 CDN 或浏览器中进行端到端验证。不能保证第三方资源可访问；403、登录/DRM、失效链接、区域限制、编码不支持及 Worker 配额问题需要分别处理。本补丁不解除上游权限限制，也不开放任意代理。
