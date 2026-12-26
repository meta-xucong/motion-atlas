# Motion Atlas

从一句想法开始，逐题梳理网站、视频和其他项目的需求，确认后再交接。前端任务还可按需选择设计工具和动效案例。支持 Codex 对话、浏览器工作台和独立官网 Demo。

## 快速开始

使用 Node.js 20 或更新版本。在仓库目录运行

```sh
npm ci
npm start
```

**打开工作台就能选材。** 首次启动先显示原创示意，后台自动下载可用的公开组件、录制演示并逐批验收。通过后卡片会自动更新。下次启动只处理缺失、损坏或需要更新的项目，保留已有手工适配。

在[使用指南 → 官网预览](http://127.0.0.1:4174/#guide)查看进度、暂停、继续或重试。首次全量补齐需要联网，可能使用数 GB 空间、耗时数小时。请只获取有权在本机使用的内容。只想使用现有预览，运行 `npm start -- --no-sync`。详见[范围、限制与验收报告](docs/local-previews.md)。

打开 [Motion Atlas](http://127.0.0.1:4174/)，在首页描述页面想法。已安装并登录兼容的 Codex CLI 时，工作台会自动识别模型、启动常驻服务并预热，无需创建配置文件。选择「逐步提问」后可以边生成边阅读，点击选项、输入序号或自由回答。选择「直接推荐」会跳过追问。点击灯泡可以填入示例需求。按 Enter 发送，按 Shift + Enter 换行。

在[分类索引](http://127.0.0.1:4174/#explore)中按类型或来源浏览，也可以输入「浏览全部 React Bits 的背景」。输入「更多」或点击「下一批案例」翻页，展开「此前对话」查看上轮结果。返回首页后可点击「继续对话」。使用「新对话」或输入「重新开始」清空当前对话。

### 精准选材

网页和 Motion Atlas Skill 共用检索规则。试试「极光背景和磁吸按钮，不要 WebGL、Canvas 和粒子」。检索会分别找背景和按钮，每类都遵守限制。「同一个按钮同时带磁吸和扫光」则要求一个组件同时满足。数量是上限，没有合适的可以返回空结果。完整目录仍可按分类浏览。

展开卡片里的动效幅度，可查看触发方式、已知依赖、绘制方式、预估开销和移动端提示。「可用纯 CSS」指动画可单独提取，原组件仍可能使用框架。幅度根据预览画面变化或已核对的特征分级，预览形式另列。技术不明时保留待核实，性能与触控还需在实际项目里验证。交给 Codex 的清单只包含勾选项，并区分切换过的预览、默认版本和加载失败。

在「分类索引 → 按特征」查看各档动效幅度和绘制方式，点击数字所在的行即可浏览。输入「只看动效轻微的卡片」或「幅度至少明显的背景，WebGL 不能用」可组合筛选。静态参考、入门文档与待核实的技术条件分开处理。

运行 `npm run audit:materials` 可核对当前已安装标签的统计和缺口。公共目录与本机原创分开计数。此命令只读本机数据，网页服务的 `/api/status` 也会返回同样的 `audit` 统计。

### 选材偏好

点击输入框或会话工作台旁的心形按钮。首次使用就可以选择优先推荐的幅度，或用「自动」让系统分别学习不同类别的选材倾向。本次需求的风格与技术限制优先。点历史名称查看预览，点右侧的 × 忘记单项。暂停后，记录和个性化排序都会停用。清空记录会保留手动设置。

网页与 Skill 共用本机的 `~/.motion-atlas/preferences/choices.json`。默认保存最近 80 个主动选用的不同动效 ID，可改为 200 或 500。跨次选用同一项会累计次数。缩小容量时，如需删掉早期记录，页面会先确认。仅保存 ID、重复次数、幅度和容量设置及开关，不保存搜索词、聊天、时间、会话号或预览文件。浏览、整页全选和 AI 自动选用不计入偏好。可用 `MOTION_ATLAS_MEMORY=off` 停用，或通过 `MOTION_ATLAS_PREFERENCES` 指定独立目录。

技术标签和幅度数据已随库提供，运行时查询无需下载组件。详见[逐项复核方法与待确认清单](docs/motion-review.md)。如需同时排除两种 GPU 绘制方式，可输入「不要 WebGL 和 WebGPU」。

维护者有完整的本机验收档案时可运行 `node scripts/build-motion-evidence.mjs`，按需追加 `--react-bits` 或 `--ui-registries` 更新公开组件分析。脚本只提取技术特征和分档，不将第三方源码、截图或录制文件写入公开库。更新后运行 `npm run sync:skill` 和 `npm test`。

[精选动效](http://127.0.0.1:4174/#gallery)展示三款原创交互示意。按住 Hyperspeed 加速穿行，点击 Vortex Background 释放粒子脉冲，在 Liquid Ether 上移动指针搅动流体。三款都可以暂停、放大和重播。提交需求后，页面只显示当前分析进度或一个追问。收到最终结果后才展示推荐卡片。分类浏览、本地匹配、Codex 推荐分别标明来源。

点击标题或放大按钮查看预览。可重播、用左右方向键切换案例，按 Esc 关闭。有本地组件时可切换到原创示意。组件加载失败会显示提示并切换示意，放大后可以重试。首页光影支持暂停、切换和触屏滑动，默认尊重系统的减少动态效果设置。

点击案例的放大按钮查看交互示意，点击官方链接查看原组件。升级版官网演示位于 http://127.0.0.1:4174/studio-v2/ ，含实时光影、作品画廊、短片和合作简报。独立 HTML 位于 `public/studio-v2/Refract-Studio.html`，可直接用浏览器打开。

## 从设计工具到网页验收

打开[设计工具](http://127.0.0.1:4174/#tools)，在动效交互、排版配色、页面组件、检查验收四组里直接试玩。17 项均有原创用途示例。试着翻卡片、拖动列表、切换图表周期或提高文字对比度。展开项目名能看说明、仓库和许可。喜欢某项就点「用这个」。想让 AI 搭配就点「帮我选」，修改需求后发送。

> 为 React 数据看板选设计工具。需要图表、拖拽排序和保存反馈，手机上也能操作。

1. 网页按需求筛选工具和多来源动效。混合需求可同时看到可操作的设计工具和配套案例。输入「只要工具」可以省略案例。按名称、编号、来源、类型或效果查找，支持「极光背景和卡片悬停，排除 React Bits」等组合。
2. 点「选用」后打开「交给 Codex」，核对项目、会话和已选项。悬停名称或点「预览」查看效果，点「修改选择」可从本批中增减素材。编辑「任务说明」，点「查看原文」可检查或复制完整任务。
3. 默认勾选「手动发送」。点「填入聊天框」会复制原文，并请求 Codex 打开绑定会话、预填草稿，由你在聊天框发送。取消勾选后点「直接发送」才会入队。浏览器记住你上次选择的方式。两种方式都只允许本批勾选的条目。

> 用 $motion-atlas 改版当前看板。先检查已有组件，按需选工具。完成后在桌面和手机视口验证排序、刷新及保存失败，修复后交付实测截图。

网页示例用于选材。安装、修改和验收发生在目标项目。详见[全部项目、环境检查与验收流程](docs/design-tools.md)。

### 绑定接收会话

从 Codex 发起网页任务时，直接说「$motion-atlas 给当前网站改版」。Skill 会为本次会话启动独立的本机工作台，提供链接，并在客户端允许时打开右侧浏览器。客户端仅允许文件面板时，右侧显示带链接的选材清单。已有工作台的同一任务会沿用地址。一般无需手动指定端口。

在对话里回答问题，工作台会显示已定需求和当前问题。进入选材后，工作台分别列出检索候选和本次选用。选用卡显示具体位置、理由和实施状态。点「调整选材」可改变勾选项，再点「交给 Codex」核对并发送。单纯浏览和调整不会发送。应用和验收状态由 Skill 在实际执行后更新。已收录的本机原创可以在「实际效果」中与最初的参考案例对照。

服务仅监听本机。Skill 通过命令写入摘要和选材，不会订阅整段聊天。会话文件放在 `~/.motion-atlas/workbenches/`，包含本机访问链接，请勿对外分享。服务闲置约两小时后退出。关闭后可以在原对话说「用 $motion-atlas 重新打开本次工作台」。更多细节见[会话工作台](.agents/skills/motion-atlas/references/workbench.md)。

### 手动启动独立目录

在希望接收任务的 Codex 对话里，让 Codex 从 Motion Atlas 仓库启动工作台。服务进程继承启动会话的 `CODEX_THREAD_ID`，不会随切换标签页或打开另一段对话而改变。默认端口已有其他项目在用时，请在目标会话中另开一个端口。例如在 PowerShell 中运行

```powershell
$env:PORT = '4175'
node server.mjs
```

也可在启动时设置 `MOTION_CODEX_THREAD_ID` 为明确指定的本机目标 UUID。浏览器不接受任意目标。工作台通过 [Codex App Server](https://learn.chatgpt.com/docs/app-server) 的 `thread/read` 核对会话信息，使用 `includeTurns: false`。仅直接发送时调用本机 [`codex queue --thread … --message …`](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-queue)。当 `codex app-server daemon version` 确认后台服务可用时追加 `--resume`。工作台不会启动额外服务或重复入队。若消息已入队但尚未处理，请打开目标会话核对。未连接时可点「复制原文」。

手动发送使用 [Codex 桌面深层链接](https://learn.chatgpt.com/docs/reference/commands) 请求打开绑定的本机会话。Windows 使用已安装的 OpenAI.Codex 包，macOS 指定应用包。预填时用代码块保护清单里的引号、反斜杠和链接，避免富文本解析改写 JSON。剪贴板和直接入队保留原文。部分版本或忙碌会话可能忽略 [已有会话的预填参数](https://github.com/avivsinai/agent-message-queue/pull/647)。桌面端没有草稿写入回执，「已打开 Codex」只指系统接受了打开请求。若聊天框为空，可粘贴剪贴板中的同一份原文。手动模式不会模拟按键，也不会回退到自动入队。

工作台只在服务内存保存最近的推荐凭据和确认记录，每种最多 200 份。推荐凭据有效 6 小时，发送确认有效 10 分钟。服务重启后请重新搜索。某次提交状态不明时先检查会话，避免重复发送。

## 用 Codex 安装并补齐预览

下载并解压仓库，在 Codex 中打开包含 `AGENTS.md` 的项目目录，发送下面这句话。

> 安装 Motion Atlas，按 AGENTS.md 自动补齐所有可用且允许本机使用的官网预览，检查效果并启动工作台，列出仍需处理的案例。

全量部署优先处理这批 **76 段动效和 1 项静态参考**，再继续其余目录。首次补齐要下载依赖、浏览器和官方示例，并逐批录制公开演示，可能耗时数小时。中断后再次启动工作台即可续跑。官网素材只保存在本机，未通过检查的案例保留原有预览或原创示意。详见[安装范围、命令与验收报告](docs/local-previews.md)。

### 自动播放与试用组件

执行 `npm ci` 和 `npm start` 后，后台还会自动处理 [Hyperspeed](http://127.0.0.1:4174/?case=rb-hyperspeed)、[Liquid Ether](http://127.0.0.1:4174/?case=rb-liquid-ether)、[Halo Toast](http://127.0.0.1:4174/?case=cu-halo-toast) 和 [Progress](http://127.0.0.1:4174/?case=shadcn-progress)。安装完成后卡片自动播放，放大并点「试用组件」即可操作，点「播放实录」返回。更新时保留本机的 `.local-motion/`，重启独立工作台即可。见[四项验收和重试](docs/local-previews.md#四项自动播放与交互验收)。

### 只补录这 77 项

更新或解压仓库后，在项目根目录运行以下命令。已安装的用户请保留原来的 `.local-motion/` 目录。

```sh
npm ci
npm run setup:local -- --recovery
npm run audit:local -- --recovery
npm start -- --no-sync
```

已启动旧版工作台时，先停止旧服务。限定范围安装时使用 `--no-sync`，避免启动后继续补齐其余目录。打开 [Cool Mode](http://127.0.0.1:4174/?case=magic-cool-mode)，实录会自动循环。点「试用组件」并按住按钮可触发彩色粒子，点「播放实录」返回。若有缺口，联网后重跑补录命令即可。

## 从命令行补齐预览

后台补齐和手动安装共用进度与任务锁。先在「使用指南」暂停后台任务或停止服务，再运行 `npm run setup:local -- --dry-run` 查看计划。运行 `npm run setup:local` 补齐全目录，或用 `npm run setup:local -- --ids rb-aurora,ac-aurora-background` 试装两项。只处理指定范围时，用 `npm start -- --no-sync` 启动。

本地组件和实录只写入被 Git 忽略的 `.local-motion/`。工具保留已有手工适配，跳过受限项，检查自动播放、空白和画面变化。只有实际通过的条目才会登记。后台报告为 `.local-motion/sync/background.json`，手动安装报告为 `.local-motion/sync/report.json`。

## 从一个想法开始

在 Codex 里只需使用 `$motion-atlas`。例如「$motion-atlas 我想做个网站」或「$motion-atlas 我想剪个视频」。打开工作台，选择「逐步提问」，输入同一句想法即可，无需输入 Skill 名称。

两端共用 [Grill Me 访谈规则](.agents/skills/grill-me/SKILL.md)。每轮问一件事，接受序号、选项和自由回答。可以随时改口或要求「先看需求单」。核对范围、限制、待定事项和验收标准之后再确认。网页确认不会自动发送或执行。网站可继续匹配素材，其他任务可复制需求单，或用「交给 Codex」衔接相应工具。网页不会扫描本机素材或直接剪辑视频。

查找指定案例、浏览分类和直接推荐仍可走选材流程。网页的本地模式能按基础问题记录回答，完整的动态访谈使用本机 Codex。独立使用通用访谈时也可以直接输入「$grill-me 我想策划一场读书会」。

如需在其他项目中使用，在本仓库运行

```sh
npm run install:skill -- --global
```

两个 Skill 将一同安装到 `~/.agents/skills/` 下。全局安装会为 Motion Atlas 写入本机仓库位置，请保留工作台目录。重新打开 Codex 对话以刷新 Skill。已有同名目录时脚本会在复制前停止，核对本机改动后可追加 `--replace`。只装通用访谈可追加 `--grill-only`。非前端任务照常在对话中进行。

手动查询示例

```sh
node .agents/skills/motion-atlas/scripts/search.mjs --query "品牌官网 金色流动背景" --limit 20
```

支持 `--source rb,mp`、`--type background,text` 和 `--exclude id,id`。类型与来源名称见脚本输出和目录。

## 在网页中边生成边阅读

启动 `npm start` 后，工作台会通过 [Codex App Server](https://learn.chatgpt.com/docs/app-server) 读取生效的配置，并用一个临时只读会话确认本机 Codex CLI 为新会话选择的模型。没有指定模型时，由 Codex 选择默认值。单个桌面聊天窗口临时选择的模型可能不同。自动识别不会写入配置文件或读取历史聊天。

预热只准备空会话，不会发送问题。打开网页时会复用已准备的会话。每轮访谈使用独立的临时会话，服务闲置 30 分钟后退出，后续使用时按需启动。工作台会在下次启动时重新识别模型。

选择「逐步提问」，输入「我想做个网站」或「我想剪个视频」。问题、选项和需求单随生成进度显示。生成时可以先写下一条回答，选项和确认按钮在整轮校验通过后开放。长需求单会跟随最新内容，向上翻阅时暂停跟随。网络或 CLI 集中返回正文时，内容可能一次出现。

可在[状态接口](http://127.0.0.1:4174/api/status)查看 `codex.grill`。自动识别时 `source` 为 `auto`，`model` 显示已确认的模型，`prewarm.state` 为 `ready` 表示空会话已就绪。完成一次访谈后，`last` 为 `resident` 表示使用了常驻服务。预热会话被取用后状态可回到 `idle`。

若 CLI 不支持常驻模式，工作台会尝试兼容模式 `codex exec`，此时答复校验完再一起显示。已识别模型时沿用该模型。若已检测到自定义服务且无法继续使用该服务，工作台会停止访谈并提示错误，避免转发给其他提供商。未安装或未登录 Codex CLI 时仍可浏览公开目录和使用本地模式。

### 可选设置

已有的 `.local-motion/grill-service.json` 会继续生效。只在需要覆盖默认行为时编辑这个本机文件，修改后重启工作台。请勿在其中填写密钥。

- 关闭预热但保留流式问答可写入 `{"prewarm":false}`。
- 关闭常驻服务可写入 `{"transport":"exec"}`。
- 如已设置 `model`，该模型优先，状态中 `source` 为 `override`。移除该字段即可恢复自动识别。环境变量 `MOTION_GRILL_MODEL` 和 `MOTION_GRILL_TRANSPORT` 优先于同名设置。

## AI 与隐私

网页调用本机已登录的 Codex CLI。Windows 自动查找 npm 安装路径，也可用 `CODEX_CLI_JS` 指向 codex.js，或用 `CODEX_BIN` 指定可执行文件。其他系统默认从 PATH 查找 codex。CLI 会将对话和候选目录发送给模型服务，可能消耗用量。工作台仅监听 127.0.0.1。

单次分析默认最多等待 120 秒，可用 `MOTION_CODEX_TIMEOUT_MS` 调整。连接中断、服务繁忙、超时或结果无效时自动重试一次，可能消耗额外用量。登录失效、额度不足或缺少 CLI 时直接提示。点击「停止分析」可保留需求。失败或停止后，选择「重新分析」再次调用模型，选择「本轮使用本地匹配」直接按目录返回结果。本地结果的「下一批案例」沿用本地匹配。分类浏览也无需调用模型。

[状态接口](http://127.0.0.1:4174/api/status)展示本机 CLI 是否可找到、超时设置及最近一次尝试的状态。CLI 存在并不保证登录和网络可用。`codex-diagnostics.log` 仅记录时间、尝试次数、耗时和状态码，不记录需求、模型回复或原始错误。设置 `MOTION_DIAGNOSTICS=off` 可关闭该日志文件。对话保存在当前标签页的会话存储中。

## 目录与授权

[目录核对记录](docs/catalog/README.md)覆盖 23 个来源。14 个来源提供 2,551 条案例与指南，其余 9 个项目作为设计、基础资源和验收工具单独展示。入门指南保留在分类目录中，默认不参与推荐。文档条目不等同于免费授权。公开版不打包这些来源中限制再分发的组件源码。

| 预览标记 | 展示内容 |
| --- | --- |
| 本地官方组件 | 运行当前机器已安装的组件，演示参数可能与官网不同 |
| 原创示意 | 82 项针对具体案例制作的原创演示 |
| 专项示意 | 1,505 项有独立的绘制过程，含动态图标 |
| 同类示意 | 964 项共用 242 组演示，放大时会显示共用数量 |
| 本机原创 | 用户本机收藏的原创项目快照，单独计数，不写入公开目录 |

运行 `node scripts/scene-audit.mjs` 检查后两类公共示意。固定配色种子、图片尺寸、时间点和输入后，2,469 条有 1,747 组绘制指令。测试会报告共用数量和标注缺失。它无法代替人工的相似度评估。

## 我的原创

在首页「我的原创」或「分类索引 → 按来源」查看本机收藏。点击「查看全部」选用后可以交给 Codex。使用 Motion Atlas 完成页面时，按[原创收录说明](.agents/skills/motion-atlas/references/originals.md)自动选取合适的原创效果。收录在交付环节执行，工作台不会后台扫描电脑。仅安装本项目时原创库为空，首次收藏后刷新即可出现。

网页与 Skill 共享用户目录中的 `.motion-atlas/originals`。只将文字元数据和用于演示的图片提供给本机浏览器，原项目源码位置仅由本机命令查询。按键盘、鼠标或触屏实际测试预览后再复用。收录和更新不影响原始工程。

请用官方链接确认具体实现、参数和许可。[预览检查](http://127.0.0.1:4174/preview-check)可以用常规或 240 像素宽的卡片分批检查本地组件和全部公开预览。检测项包括未挂载、资源加载失败、组件回退、图层覆盖、内容裁切、画布亮度和动画变化。用「逐页复查」可直接观察并操作每个案例。画面有变化不能证明与官网完全一致。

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

- `server.mjs` 提供本地服务，`codex.mjs` 管理模型进程、超时和重试。
- `resource-search.mjs` 与 `resources.json` 保存 Web 与 Skill 的共有检索规则和目录。`matching.mjs` 处理多类结果、去重和分页。
- `public/assets/tool-lab.js` 实现原创交互演示。`handoff.mjs` 与 `public/assets/handoff.js` 负责核对清单和发送。自动化测试用隔离的模拟 CLI 接收消息。
- `design-tools.mjs` 与 `design-engine.mjs` 保存设计工具目录、技术栈筛选和方案交接规则。
- `interview.mjs` 提供本地问答与目录匹配。
- `public/assets/preview.js` 管理预览挂载、重播和回退，`preview-health.js` 检测预览异常，`featured.js`、`studies.js` 与 `scenes.js` 绘制交互示意。
- `.agents/skills/motion-atlas` 是主入口，包含选材目录和脚本。`.agents/skills/grill-me` 提供可独立使用的需求访谈。
- `studio-v2` 保存官网 Demo 源码，`public/studio-v2` 保存可直接运行的构建结果。

更新目录或检索规则后运行 `npm run sync:skill`。第三方许可见 [NOTICE.md](NOTICE.md) 和 Demo 的 `credits.txt`。
