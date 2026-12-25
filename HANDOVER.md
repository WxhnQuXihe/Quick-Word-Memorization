# Shorthand 交接文档

> 最后更新：2026-12-25 11:17 (Asia/Shanghai)
> 工作区：`E:\111_suji` · 分支 `main` · HEAD `8bf5b8a` · 已推送 origin/main · 未跟踪：`.memsearch/`
> 长期项目进度：`docs/05-开发大纲与进度.md`（本地私有，gitignore）

## 状态板

| 字段 | 值 |
|---|---|
| 状态 | 已完成 |
| 当前任务 | 手机端整活卷视频不可见：已修复并部署（`8bf5b8a`，run 51715382666 success；线上 390 视口 frame 329×248、视频正常播放） |
| 下一步 | 无；新窗口先读本文件，有新需求再开 |
| 阻塞 | 无 |
| 最后更新 | 2026-12-25 11:17 |

状态取值：空闲 / 进行中 / 待验证 / 已完成 / 阻塞。
**任何进展先改这张表**（规则见 `AGENTS.md` 的「工作约定」）。改前先读当前值，保留别人写的行。

## 怎么接手

1. 先读 `AGENTS.md`（每个新窗口自动加载）：工作约定和「踩坑记录」在那里。
2. 再读本文件的「状态板」「这是什么」「验证」「工作方式」。
3. 动手前看 `git -C E:\111_suji log --oneline -10` 和 `git -C E:\111_suji status --short`。
4. 完成后：更新状态板；新坑追加到 `AGENTS.md`。

## 这是什么

Shorthand（界面名「神也背单词」）——一个背单词 App（Vue 3 + Vant + Capacitor）和一个单管理员管理后台（Vue 3 + Vite + TS），后端是 Spring Boot 3.2 + MySQL 8 单体。用户端与后台共用一套 REST API。

| 目录 | 说明 |
|---|---|
| `admin/` | 管理后台（Vue 3 + Vite + TS，base `/admin/`）——**本次只改这里** |
| `app/` | 用户端（Vue 3 + Vant，Android + Web） |
| `server/` | Spring Boot 后端，8 个 admin Controller / 28 个接口 |
| `prototype/admin-next/` | 本次 UI 原型（纯静态 HTML，`PROMPT.md` 是设计说明，本地私有） |
| `docs/` | 本地文档（`05-开发大纲与进度.md` 是长期进度入口，gitignore） |
| `db/schema.sql` | 表结构 |

### 当前任务：管理后台重构（2026-12-23 起）

- 在现有 `admin/` 原地重构，保留 Vue 3 + Router + 现有 API 层与全部真实功能。
- 9 页全量：总览、词书、词条、导入、用户、反馈、公告、系统、登录（路由 `/system` 为新增）。
- 视觉以 `prototype/admin-next` 的 A 主题 Liquid Glass 为准：近黑底 #05070B + 极光 + 磨砂玻璃 + 极光青；无暖金、无宋体。
- 全端响应式：1440 基准之外，窄屏（平板 / 手机）也要可用（dock 折叠，表格可横向滚动）。
- 数据必须走真实接口；原型里的演示数字只是占位。词书难度按线上 1–10（原型写 1–5，不用）。
- 无后端支撑的 EXT 不落到业务页，只在系统页「扩展接口建议」里留名单；唯一例外 EXT-04 导入模板改前端生成下载（按现行 7 列）。

## 验证

```powershell
cd E:\111_suji\admin
npm run typecheck
npm run build
```

- 改完 `admin/` 至少跑 typecheck + build；再抽 1440×900 与 390×844 做截图自检，确认无溢出、重叠、截断、JS 报错。没跑就写「未验证」。
- 查看现有接口字段以 `server/src/main/java/com/shorthand/controller/admin/*.java` 为准，不允许发明既有接口的路径或字段。
- 2026-12-23 结果：`npm run typecheck` ✓、`npm run build` ✓（1841 modules）；1440×900 与 390×844 全页截图自检通过，无横向溢出、无 JS 错误；新建词书 / 编辑词条抽屉 / 反馈详情 / 新建用户 / 新建公告 5 个交互检查通过。

## 工作方式

1. 用户中文提需求；缺信息 / 需要用户操作时马上问，不要猜。回复用中文。
2. 动手前先讨论方案，用户确认后执行。只改任务相关文件，不动无关代码。
3. 进展按 `AGENTS.md` 的「工作约定」实时写回本文件状态板。
4. 汇报：改了哪些文件、为什么、验证结果（没跑就说未验证）。
5. 用户说提交才 commit / push；不擅自打 tag。
6. 新坑追加到 `AGENTS.md`「踩坑记录（精简）」，一行一条：`现象 → 原因 → 解法`。

## 环境

- 工作区：`E:\111_suji`；仓库：`WxhnQuXihe/Quick-Word-Memorization`（branch `main`）。
- 本地端口：后端 8081（`cd server && mvn spring-boot:run`）· 后台 5174（`cd admin && npm run dev`）· 用户端 5173。
- 线上：`47.95.66.191:8082`（Nginx，`/admin/` 是管理后台）。
- 本地私有目录（已在 `.gitignore`）：`docs/`、`prototype/`、`wordbooks/`、`deploy/`、`_artifacts/` 等。
- PowerShell 读中文文件用 `-Encoding UTF8`；`git status` 里的 `.memsearch/` 是本地记忆目录，别提交。

## 更新记录

| 时间 | 事项 |
|---|---|
| 2026-12-23 19:32 | 创建交接文档；确认管理后台重构：`admin/` 原地、9 页全量、全端响应式、难度 1–10、EXT 精简 |
| 2026-12-23 20:24 | 管理后台重构完成：9 页 + 系统页 + 全端响应式；typecheck/build 通过；截图与交互自检通过；状态改「待验证」 |
| 2026-12-23 20:45 | 用户确认推送：进入 commit / push / GitHub Actions 部署 |
| 2026-12-23 20:57 | push 成功 `7c8ae75`；deploy-shorthand run 51337209574 成功；线上 /admin/ 200，已切到新 bundle index-B0ph0r4B.js |
| 2026-12-23 21:32 | 用户反馈「显示还是不对」：修超宽屏被 max-width:1440 限制；词条页释义去重 / 千分位 / 整行可点开编辑 |
| 2026-12-23 21:39 | 修正 push 成功 `eebae89`；deploy-shorthand run 51345255419 成功；线上已切 index-CY92q2qz.js |
| 2026-12-23 22:18 | 用户要求删除底部文字：移除 AdminLayout 的 footer-note（含相关 CSS） |
| 2026-12-23 22:26 | 用户端 Shelf 页头：去掉「书桌 · 词书 / 书架」改「神也背单词」，保留 Hi 用户·即将成神 |
| 2026-12-23 22:36 | push 成功 `2ed8347`；deploy-shorthand run 51356222170 success；build-android run 51356222022 success；线上 /admin/ 用 index-DhzSybQC.js |
| 2026-12-24 16:20 | push 成功 `e252381`；deploy-shorthand run 51542247199 success；线上 /admin/ 已切 index-CgUG4ZEq.js（含 cmdk 样式） |
| 2026-12-24 12:10 | 修折线图圆点椭圆（`preserveAspectRatio="none"` 拉伸 → viewBox 跟随容器宽度，1 单位 = 1px）+ 悬停十字线/真实数值浮层 + 数字滚动 `AnimatedNumber` + 折线描线/圆点入场 + KPI 数字归位 + Ctrl+K 命令面板（真实检索词条/用户，可带 ?kw= 跳转）+ 页面切换过渡 + 极光鼠标视差 + 词条页自定义波形发音播放器（替换原生 audio）+ 加载骨架屏；typecheck/build ✓，1440/2560/390 截图自检 ✓；待用户确认推送 |
| 2026-12-24 18:50 | 原型 `prototype/landing-fun/index.html`：去掉「图一乐/别当真」「看它多抽象」，试背卡删假例句；纸白/午夜黑金二合一（`<style id="gala" media="not all">` + `html.gala`，开关原地切换 + 圆形擦除 + `localStorage['landing-mode']` 记忆，默认纸白） |
| 2026-12-24 19:06 | 落地页移植进生产：新增 `app/src/pages/LandingFun.vue` + `landing-fun/{landing.css,gala.css,landing.ts}`，`Landing.vue` 改为渲染它，删 `DesktopLanding.vue`/`MobileLanding.vue`；视频压到 1.6MB 放 `app/public/landing/hero.mp4`（生产 `/landing/hero.mp4`）。push `214efe0`（漏 add Landing.vue 致首次 CI 失败）→ `10ccaf1`；首次 run 因 Maven Central 429 失败，rerun `51570884305` success；线上首页/视频/双模式切换 headless 复检通过、unmount 样式清理通过 |
| 2026-12-24 19:45 | 用户纠正「正常版是 landing-lab 原版，由开关切到 fun」：新增 `LandingLab.vue` + `landing-lab/{lab.css,lab.ts}`（移植 lab 16 动效/讲义面板/导览/通行码→`/login`，删词卡假例句、页脚「非线上页面」）；`LandingFun.vue/landing.ts` 去掉纸白模式恒为午夜黑金；`Landing.vue` 按 `landing-mode` 切组件 + 圆形擦除；原型 `landing-lab` 导航换成 Galahhad 开关跳 fun、`landing-fun` 开关跳回 lab（并删固定「整活版→」链接）；资源 `hero-peaks.jpg`/`open-book.jpg` 进 `app/public/landing/`。push `1f66a06`，run 51574022789 success，线上 index-D7twMQNn.js；headless 复检：默认纸白、切整活/切回/记忆/手机 390 无溢出/无报错 |

## 2026-12-24 深夜批次
- `b32c254`：日夜开关还原 Galahhad 原版（蓝天/云/星空/月坑/3.375em 滑轨圆，`--toggle-size` 15px、手机 13px）；lab 右上角 GitHub 文字链接改纯图标按钮（36px 圆钮，aria-label=GitHub 源码，≤1080px 隐藏）；同改动同步进原型 landing-lab / landing-fun。
- `864b0f7`：整活卷首屏删除「第 1 话 · 神也亲自下海」角标与 4 个 NEW 标签（原型 + 生产同步）；修复系统处于「减少动态效果」时点「开启全部特效」不生效：LandingFun.vue setup 从 localStorage['fun-force-fx'] 恢复 html.force-fx，landing.ts 的 FORCE 也读该键，unmount 清理 force-fx。
- `0a7dbd0`：官网两卷导航删掉「纸白 / 整活」文字标签与「翻开书」导航按钮（原型 + 生产同步）；原型删 admin-next/PROMPT.md，新增 prototype/功能实现说明.md（全原型功能实现 + 生产映射 + 维护流程）。

- `191f721`：生产落地页去开发化——删除讲义面板 / 自动导览 / FX 角标 / FX·NEW 标签 / vf 与技术讲解段落 / 减少动效提示条；两卷动效改为始终开启（无按钮不降级，原型同步）。原型 `功能实现说明.md` 已同步说明。
- 2026-12-24 21:45：删两卷页脚「开关组件改编自 Uiverse Switch by Galahhad (MIT)」署名文字（生产 + 原型；来源声明保留在 `lab.css` / `landing.css` 头部注释，满足 MIT）；清死代码（`LandingFun.vue` 的 fun-force-fx 恢复块、`Landing.vue` reduced() 对已删除的 force-motion/force-fx 类的检查、`LandingLab.vue` 过时注释）；README §10.1 新增双卷落地页说明、FRONTEND_FEATURES §2.1 重写为当前实现；`vue-tsc` + `build` 通过。
- 2026-12-24 21:55：push 成功 `5f4a6e7`；deploy-shorthand run 51597838952 success（build-android 51597839089 同步）；线上 `/assets/Landing-wxg96Taw.js` 复验：无署名文字、无 fun-force-fx、纸白卷页脚正常。
- 2026-12-24 22:23：lab.ts 教学壳大清理——讲义面板（fab/panel/list）+ 自动导览（TOUR/tourGo/tourStart/End）+ FX 角标（chip 点击/fx-toggle/show-fx）+ 减少动效条（rm-bar/rm-force）+ N 快捷键全部删除，`reduce` 常量化为 false；lab.css 同步删对应样式（-75 行）；LandingLab.vue 删空 `.sec-chips` 容器与 unmount 的 show-fx/force-motion 清理；净 -218 行，Landing chunk 199KB→186.5KB。`vue-tsc` ✓ `build` ✓；headless 回归：默认纸白（hero/5 本封面流/38 逐字/通行码可开）、开关切整活（gala+mode=fun）与切回（day+mode=paper）、刷新记忆、手机 390 无溢出、全程 0 JS 错误。原型 landing-lab 保留教学壳不动（契约 id `#theme-btn/#funSwitch/#swContainer` 未受影响）。
- 2026-12-24 22:31：push 成功 `bb2a79b`；deploy-shorthand run 51604056487 success；线上复验发现 landing-fun/landing.css 还残留死的 `.fx-bar`（旧「开启全部特效」提示条样式，无 JS/模板引用）→ 删除并 build 通过（Landing chunk 186.5→185.3KB），待推送部署。
- 2026-12-24 22:36：push 成功 `54d8737`；deploy-shorthand run 51605479928 success；线上 `Landing-mvpkzg3e.js` 复验：lab-fab / lab-panel / tour-bar / fx-chip / rm-bar / toggleLab / tourGo / fx-flash / show-fx 九项全部为 False——教学壳清理闭环。教学壳清理累计净 -260 行，Landing chunk 199KB→185.3KB。
- 2026-12-24 23:54 | 【存档·明日继续】用户反馈手机端看不到黑色模式（整活卷）视频。排查进展：
  - 视频文件无问题：`hero.mp4` 1600×900、avc1 High Profile level 4.0、1.6MB、moov 在文件头（流式友好），线上 headless 390 视口下 readyState=4、currentTime 在走、无 404；
  - 真问题：`.frame` 实测塌缩为 3×2px（video 绝对定位随之为 1×0px），`.hero-art` 也只有 27×36px——祖先链宽度塌了；桌面 1440 下正常；
  - 疑点：980px 断点里 `.frame{aspect-ratio:4/3}` 依赖宽度撑高，宽度 0 时高度为 0；`.hero-grid` 单列后 `.hero-art` 的宽度来源待查；
  - 明日计划：从 `.hero` → `.hero-grid` → `.hero-art` 逐级 getBoundingClientRect 定位塌缩源头，修复 CSS 后 typecheck/build + 390 视口复测（frame 应为 ~358×269px）→ 部署。相关文件：`app/src/pages/landing-fun/landing.css`（980px 断点）、`LandingFun.vue`；对照桌面正常布局在 126/159/160 行。检查脚本可复用 `%TEMP%\mob-frame-check.cjs`。
- 2026-12-25 11:12 | 手机端视频修复完成。排查结论：视频文件、播放逻辑全正常（readyState=4、currentTime 在走）；塌缩根因是 980 断点单列 grid 下 `.hero-art` 神秘 shrink-to-fit 到 26px（grid item 拉伸失效，CDP matched styles 无 width 规则，强制 `style.width='100%'` 即恢复）→ 在 `landing.css` 980px 断点给 `.hero-art` 补 `width:100%`（398 行）。`vue-tsc` ✓ `build` ✓；390 视口复验：frame 329×248、视频 327×246 在播（time 3.8s）、scrollWidth 390 无横向溢出（mq-row 超宽是跑马灯被父级裁切的正常形态）、0 JS 错误。待 push 部署。
- 2026-12-25 11:17 | push 成功 `8bf5b8a`；deploy-shorthand run 51715382666 success（build-android 51715382658 同步）；线上 390 视口终验：frame 329×248、视频播放中（time 3.8s）、scrollW 390、0 错误——手机端视频问题闭环。踩坑记录已入 `AGENTS.md`（grid item 拉伸失效 → 显式 width:100%；Vite preview 只绑 IPv6；mq-row 超宽属正常）。
