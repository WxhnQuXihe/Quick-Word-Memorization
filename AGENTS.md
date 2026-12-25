# AGENTS.md

> 新窗口先读 `HANDOVER.md`：状态板、当前任务、验证命令都在那里。

## 工作约定

- **状态实时同步**：任务一开始、每完成一步、结论变了、提交前后，立刻改 `HANDOVER.md` 顶部「状态板」的 状态 / 当前任务 / 下一步 / 最后更新。不要等收尾才补。
- **坑立刻记**：新踩的坑追加到本文件「踩坑记录（精简）」末尾，一行一条：`现象 → 原因 → 解法`。只写可复用的；一行说完。
- 改完 `admin/` 至少跑 `npm run typecheck` + `npm run build`；没跑就写「未验证」。接口字段以 `server/src/main/java/com/shorthand/controller/admin/*.java` 为准。
- 只改任务相关文件；用户说提交才 commit / push。缺信息马上问用户，不要猜。回复用中文。

## 踩坑记录（精简）

- 管理端刷新 404 → history 路由缺 fallback → Vite `base=/admin/` + Nginx `try_files … /admin/index.html`。
- `/uploads/` 被 Nginx 正则 location 抢走 → 正则优先于前缀 → 用 `location ^~ /uploads/`。
- 与 setbook 共用 MySQL 3306、2C4G 内存 → 只建 `shorthand` 库和独立用户；`-Xmx256m`、`MemoryMax=420M`、SerialGC。
- 词书导入大文件会超时 → axios 默认超时 → 导入请求单独设 `timeout: 300000`。
- 全部单词列表别一次性带释义 → 22k 词全量 `senses` 会撑爆 → 列表只回单词 + 音标，详情再懒加载。
- 总览数字必须来自 `/api/admin/dashboard` → 旧版假数据已返工 → 不要恢复假 JVM / 假活跃度。
- 词书难度线上是 1–10，不是 1–5 → 原型 / 旧文档容易照抄 → 以 `admin/src/pages/Wordbooks.vue` 为准。
- `docs/`、`prototype/`、`wordbooks/`、`deploy/` 都是 gitignore 的本地私有目录 → 设计稿和截图产物不要误提交。
- PowerShell 5.1 的 `Get-Content` 默认编码读 UTF-8 中文会乱码 → `Get-Content -Encoding UTF8`。
- README / `docs/04` 还写着旧主题（深石墨 + 酸性青柠 / Mission Control）→ 文档滞后 → 以 `admin/` 当前代码为准。
- 旧原型 `prototype/admin-ui.html`、`study-ui.html` 已废弃 → 只参考 `prototype/admin-next/`。
- PowerShell 里 `npm` 报 PSSecurityException → 执行策略禁止 `npm.ps1` → 用 `npm.cmd run …`。
- 受限沙箱里 `vite build` 报 `spawn EPERM` → esbuild 起不来子进程 → 需要完全权限跑 build。
- Chrome headless `--window-size=390` 实际 innerWidth 是 500 → 用 CDP `Emulation.setDeviceMetricsOverride` 才是真 390 视口。
- 编辑 `admin/src/styles/*.css` 时编辑器临时目录会让 Vite watcher 报 EBUSY 崩掉 → 编辑完重启 dev server。
- 总览折线图圆点在宽屏变椭圆 → `<svg viewBox="0 0 760 150" preserveAspectRatio="none">` 被 `width:100%` 横向非等比拉伸 → viewBox 宽度用 ResizeObserver 跟随容器实际像素宽（1 单位 = 1px），不要用 `preserveAspectRatio="none"` 画圆/文字。
- `<audio controls>` 原生控件在深色表格里发白且撑高行 → 用一个隐藏 `<audio>` 实例 + 自绘按钮/波形条（`Words.vue`），播放失败要 toast。
- 线上个别 `audioUrl`（如 abandon）是失效的 404 旧记录，抽查音频时换几个词，别拿单个 404 当代理坏了。
- 窄屏 grid item 神秘塌缩（如整活卷 `.hero-art` 26px 宽、视频框 3×2px）：视频/接口/JS 全正常时优先怀疑 grid item 拉伸失效 → 断点里显式补 `width:100%`（`style.width='100%'` 能恢复即证明）；逐级 `getBoundingClientRect` + CDP `getMatchedStylesForNode`（注意信封是 `result.root.nodeId`）定位。
- headless 验证手机视口必须走 CDP `Emulation.setDeviceMetricsOverride`，并注意 Vite preview 只绑 IPv6（用 `localhost` 别用 `127.0.0.1`）；跑马灯 `.mq-row` 超宽是父级裁切的正常形态，不算溢出。

## Agent skills

### Issue tracker

GitHub Issues in `WxhnQuXihe/Quick-Word-Memorization`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

multi-context: root `GLOSSARY-MAP.md` points to per-context `GLOSSARY.md` files. See `docs/agents/domain.md`.
