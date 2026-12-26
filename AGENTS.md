# Motion Atlas 开发与部署

## Codex 安装部署指令

普通安装先执行 `npm ci` 和 `npm start`，独立工作台启动后会自动在后台增量补齐本地预览。用户限定范围、要求离线或关闭自动补齐时，改用 `npm start -- --no-sync`。只有要求完整安装验收或定向补齐时才执行以下流程。

1. 先阅读 README.md 和 docs/local-previews.md，运行 npm ci，检查 Node 和本机 Codex CLI。
2. 运行 `npm run setup:local -- --dry-run`。按用户限定的范围处理，未指定范围时使用整个 resources.json。检查来源许可与使用范围。不要把 preview 字段当成全库过滤条件。
3. 运行 `npm run setup:local`。用户只指定部分案例或来源时追加 `-- --ids ID1,ID2` 或 `-- --sources rb,au`。即使已有 entries.jsx 也要运行增量补齐。工具自动下载独立依赖、构建组件、按需录制公开演示并验收。保留已有定制组件、官网实拍和个人收藏。不要更改登录状态，不获取受限内容，不把下载或录制的文件移入公共目录。
4. 等待命令完成，查看 `.local-motion/sync/report.json`。遇到中断或临时网络故障，排除问题后按原范围重跑。有缺口时核对官方示例和触发动作，修好后用 `--ids` 定向重试。未通过检查的项目保留原创示意。只有手工修改 entries.jsx 或 components.json 后才需要 `npm run build:local`。
5. 执行 `npm test`，启动 `npm start` 或复用已运行的工作台。在浏览器中抽查代表性案例，确认卡片、放大预览和实际交互，必要时用 `npm run audit:local -- --ids ID1,ID2` 复验。向用户提供启动地址、保留数、新增数、跳过与需复查原因、报告路径。检查 git status，确保 .local-motion/ 不会进入提交。不要把计划数量或编译数量当作验收通过数量。

全量安装已优先处理 77 项补录。用户只要求补录这批时，安装计划和执行命令都追加 `--recovery`。全量或本批安装后运行 `npm run audit:local -- --recovery`，按 docs/local-previews.md 核对 73 个可切换组件、3 个官网实录与 1 个静态参考。用户限制了其他范围时只复验指定范围。新装抽查 Cool Mode 的粒子和「试用组件」切换。已有手工预览按实际模式报告，保留用户文件。代码更新后重启旧版工作台。

普通部署只需 `npm ci` 和 `npm start`。独立工作台启动后自动在后台增量补齐，先提供可用地址，进度在「使用指南 → 官网预览」、`/api/preview-sync` 和 `.local-motion/sync/background.json`。用户只要求启动时无需等待全量结束。用户要求完整验收时按上面的流程核对，若后台任务已在执行，复用其结果，不要重复运行。手动安装和复验前应暂停后台任务或停止服务。用户限定范围或要求离线时，用 `npm start -- --no-sync` 保持该限制，不得自动扩大范围。

独立工作台启动后会自动识别本机 Codex CLI 的新会话模型，启用常驻、预热和流式访谈。安装时无需询问模型 ID，也不要创建或覆盖 `.local-motion/grill-service.json`。保留用户已有设置。查看本机 `/api/status` 的 `codex.grill` 核实模型与预热状态。预热只创建空会话，无需为了检测而发送问题。若无法启用，按 README 说明报告兼容模式或 CLI 问题。

普通部署还会自动处理 Hyperspeed、Liquid Ether、Halo Toast 和 Progress 的自动播放和本机试用入口。单独复验可用 `npm run audit:local -- --ids rb-hyperspeed,rb-liquid-ether,cu-halo-toast,shadcn-progress`。按 docs/local-previews.md 分别核对播放、交互和切回实录，勿用播放成功代替组件验收。保留旧官网原片和用户定制组件。

## 修改项目

更新 resources.json、resource-search.mjs、design-tools.mjs 或 design-engine.mjs 后运行 npm run sync:skill。运行 npm test。设计工具目录用于选型，按目标项目需要检查和配置依赖。公共仓库中的预览须保持原创实现，第三方许可见 NOTICE.md。
