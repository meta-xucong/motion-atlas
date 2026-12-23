# Motion Atlas

前端动效对话选材工作台。描述页面目标，逐轮回答一个关键问题，再浏览匹配案例。支持 Codex 对话内的同名 Skill、浏览器工作台和独立官网 Demo。

## 快速开始

需要 Node.js 20 或更新版本。克隆仓库后运行

```sh
npm ci
npm start
```

打开 [Motion Atlas](http://127.0.0.1:4174/)，在首页描述页面想法。选择「逐步提问」后可以点击选项、输入序号或自由回答。选择「直接推荐」会跳过追问。点击灯泡可以填入示例需求。按 Enter 发送，按 Shift + Enter 换行。

在[分类索引](http://127.0.0.1:4174/#explore)中按类型或来源浏览，也可以输入「浏览全部 React Bits 的背景」。输入「更多」或点击「下一批案例」翻页，展开「此前对话」查看上轮结果。返回首页后可点击「继续对话」。使用「新对话」或输入「重新开始」清空当前对话。

[精选动效](http://127.0.0.1:4174/#gallery)用三个案例展示扫光、聚光和透视倾斜。结果按可预览案例和官网文档分区，保留各项在本批次中的序号。点击标题或放大按钮查看预览，用左右方向键切换同组案例，按 Esc 关闭。首页光影支持暂停、切换和触屏滑动，默认尊重系统的减少动态效果设置。

点击案例的放大按钮查看交互示意，点击官方链接查看原组件。升级版官网演示位于 http://127.0.0.1:4174/studio-v2/ ，含实时光影、作品画廊、短片和合作简报。独立 HTML 位于 `public/studio-v2/Refract-Studio.html`，可直接用浏览器打开。

## 让 Codex 配置官方高保真预览

在 Codex 中打开仓库并发送

> 按 AGENTS.md 安装和部署 Motion Atlas，自动配置允许本地使用的官方高保真预览，启动工作台并验证效果。

根目录的 [AGENTS.md](AGENTS.md) 提供部署指令。Codex 会优先自动安装 React Bits 预览，并根据其他来源的官方文档配置可用案例。公开仓库继续提供原创交互示意，下载的组件仅保存在被 Git 忽略的本地目录。安装需要网络，部分案例可能需要授权或手动适配。详见 [本地高保真预览](docs/local-previews.md)。

## 在 Codex 中使用 Grill 问答

仓库的 `.agents/skills/motion-atlas/SKILL.md` 已随项目提供。在 Codex 中打开仓库，使用 `$motion-atlas`，或直接说「用 Motion Atlas 帮我 grill 一下这个页面的动效需求」。

Codex 会结合当前对话，每轮提出一个问题，等待你的回答。选材时查询同一份目录并给出官方链接、理由、位置和注意事项。需要看示意时，先启动网页工作台，再打开推荐中的本地预览链接。网页与对话共用目录和检索规则，模型生成的最终排序可能不同。

如需在其他项目中使用，在本仓库运行

```sh
npm run install:skill -- --global
```

安装到 `~/.agents/skills/motion-atlas`。重新打开 Codex 对话以刷新 Skill。已有同名目录时脚本会停止。确认要替换现有文件后可追加 `--replace`。无需启动网页也能查询目录和获得官方链接。

手动查询示例

```sh
node .agents/skills/motion-atlas/scripts/search.mjs --query "品牌官网 金色流动背景" --limit 20
```

支持 `--source rb,mp`、`--type background,text` 和 `--exclude id,id`。类型与来源名称见脚本输出和目录。

## AI 与隐私

网页优先调用本机已登录的 Codex CLI。需要先安装并登录 CLI。Windows 自动查找 npm 安装路径，也可用 `CODEX_CLI_JS` 指向 codex.js，或用 `CODEX_BIN` 指定可执行文件。其他系统默认从 PATH 查找 codex。CLI 调用会将对话和候选目录发送给所配置的模型服务，可能消耗用量。不可用时页面明确标记为本地规则匹配。服务仅监听 127.0.0.1，适合本机使用。

## 目录与授权

目录为公开文档的元数据快照，包含 661 条记录。来源为 React Bits、Aceternity UI、Motion Primitives、Cult UI、Animate UI 和 Libraries.dev。文档条目不等同于免费授权。目录中标记预览的项目提供 Motion Atlas 原创交互示意，帮助比较运动方向，实际组件效果和参数以官方页面为准。公开版不打包这些来源中限制再分发的组件源码。

- [React Bits 许可](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md)
- [Aceternity UI 许可](https://ui.aceternity.com/licence)
- [Motion Primitives 许可](https://github.com/ibelick/motion-primitives/blob/main/LICENCE.md)
- [Cult UI](https://www.cult-ui.com/)
- [Animate UI](https://animate-ui.com/)
- [Libraries.dev 条款](https://libraries.dev/terms)

使用前核对具体组件、字体、图片及付费内容的授权。官网链接随每条记录提供。访谈方法参考 [grill-me-skill](https://github.com/RobMitt/grill-me-skill) 的逐题澄清思路，Skill 文本为本项目编写。

## 开发与验证

```sh
npm run build:studio
npm run sync:skill
npm test
```

- `server.mjs` 提供本地服务和 Codex 调用。
- `resource-search.mjs` 与 `resources.json` 保存检索规则和目录。
- `interview.mjs` 提供 CLI 不可用时的逐题访谈。
- `public/assets/preview.js` 绘制原创交互示意。
- `.agents/skills/motion-atlas` 包含可独立使用的 Skill 和目录快照。
- `studio-v2` 保存官网 Demo 源码，`public/studio-v2` 保存可直接运行的构建结果。

更新目录或检索规则后运行 `npm run sync:skill`。第三方许可见 [NOTICE.md](NOTICE.md) 和 Demo 的 `credits.txt`。

