# Motion Atlas 开发与部署

## Codex 安装部署指令

当用户要求 Codex 安装、配置或部署 Motion Atlas 时，自动执行本地高保真预览配置。无需用户逐个提供组件地址。

1. 先阅读 README.md 和 docs/local-previews.md，运行 npm ci，检查 Node 和本机 Codex CLI。
2. 新部署且尚无 .local-motion/entries.jsx 时，运行 npm run setup:local 下载 React Bits 官方注册表组件。已有配置时保留现有文件并合并新增案例。根据 resources.json 的 preview=true 条目及用户指定范围，从每条记录的官方文档查找安装方式、示例参数和许可。优先处理公开可用且允许本地使用的组件。只从官方源或官方包安装，付费组件仅在用户已有授权时安装。
3. 在被 Git 忽略的 .local-motion/ 中建立独立的本地组件适配。按官方示例配置真实组件，生成 entries.jsx 和 components.json。不要把受限源码、依赖或编译产物复制到公共目录。
4. 执行 npm run build:local，再运行 npm test 和 npm start。打开工作台，检查案例预览是否实际运行、交互是否与官网示例一致。按需修正适配。失败时保留原创示意并记录原因。
5. 在完成说明中列出已接入的案例、未接入的原因、启动地址。检查 git status，确保 .local-motion/ 不会进入提交。不要自动提交本地第三方源码。

普通的 npm ci 或 npm start 保持可用。没有本地组件时工作台继续展示原创示意。用户可以随时要求补装指定案例或重建本地预览。

## 修改项目

更新 resources.json、resource-search.mjs、design-tools.mjs 或 design-engine.mjs 后运行 npm run sync:skill。运行 npm test。设计工具目录用于选型，按目标项目需要检查和配置依赖。公共仓库中的预览须保持原创实现，第三方许可见 NOTICE.md。
