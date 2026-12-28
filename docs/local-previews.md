# 本地高保真预览

公开仓库自带原创示意。使用 Node.js 20 或更新版本，执行 `npm ci` 和 `npm start` 即可打开[工作台](http://127.0.0.1:4174/)。安装依赖时不会采集官网素材。独立工作台开始监听后，后台会自动检查本地缓存，按需下载独立依赖、Chromium 和编解码工具，构建组件、录制可公开访问的演示并逐批验收。首次全量任务可能耗时数小时，请预留数 GB 空间。

### 查看进度和续跑

- 打开[使用指南 → 官网预览](http://127.0.0.1:4174/#guide)。进度按保留和新通过的条目计算，分母不含跳过项。验收完成的卡片自动更新，已打开的预览在关闭后再更新。未通过的保留现有预览或原创示意。
- 工作台在独立进程里单路录制。可以随时暂停、继续或重试。暂停仅对本次服务生效。关闭网页后服务仍可继续运行。停止服务会中断任务，再启动时复用已通过验收的批次，重做尚未保存的部分。更新代码时保留 `.local-motion/`。
- 同一目录只能运行一个安装或复验任务。打开第二个独立工作台时会等待已有任务。Codex 会话专用工作台只读取本地预览，不另起采集进程。
- 普通队列跑完后，安装器会自动重试未通过的组件和公开网页演示，通常最多三轮。若网页因连接故障未加载，恢复连接后仍需复验的案例可以补回错过的次数，合计最多六轮。持续离线不会无限循环。每轮重开隔离浏览器，按原计划重建组件、录制和复验。通过的项目不再排队。需要登录或额外授权、永久不可访问的页面不参与重试。已保护的本地预览保持原样。
- GitHub 固定版本的源码下载中断时会在系统 curl 和 Node 之间切换。文件与完整快照都必须通过预设的 SHA-256 校验才会使用。
- 流星与星空背景共用一个官网演示。安装器分别录制原站的 SVG 和画布图层，增亮细线以方便在卡片中观看。噪点首屏、带导航栏的背景首屏和文字高亮使用浏览器捕获并重放原站的一次性入场动画。最后一轮也会为未通过的普通 Aceternity 区块检查取景范围内的原生淡入。若无法取得所需图层或原动画，仍需复查。
- Dither Shader 使用官网交互示例的动画开关、图案和阈值控制。Gooey Waitlist 在断网后只展开并输入示例文字，不提交表单。Motion 的 VGPU 示例在需要录制时检查 WebGPU 适配器，其中整屏换色的 Colours 必须实测到至少三种不同的鲜明色彩和全屏变化。
- Message Scroller 选用官网 Scroll Status 的预填消息，在断网后用滚轮向下和向上滚动，分别检查列表的实际位移。Background Lines 和 Background With Shooting Stars 两个官网页面共用相似的流星首屏，分别按浅色和深色偏好录制，增强细线对比，并要求流星在取景范围内移动。
- Apple Cards Carousel 等前三张原图解码且加载模糊滤镜消失后再滚动。Navbar Pill 逐个悬停导航项，环形图从入场开始录制。Paper Plane Send 和 Pixel Prompt Button 只演示悬停，不触发表单提交或复制。
- 工作台显示「自动重录和复验」时仍在处理。可在 `.local-motion/sync/background.json` 查看 `retries` 中每轮的 ID 与上轮原因。等任务结束后，以 `entries` 里的最终状态为准，仍需处理的项目标为 `review`。只读进度接口为 `GET /api/preview-sync`。
- 后台每录制 120 个网页就重开隔离浏览器。连续 8 分钟没有录制或重录进展时，工作台会停止自己的录制进程，等待退出后从已验收的位置继续。长视频可等待 25 分钟，依赖和源码下载使用各自的超时设置。
- 后台进程中断后分别在 1、5、15 分钟后重试。仅新增通过验收的素材会重置连续中断计数。缓存所在磁盘可用空间低于 1 GiB 时会在检查点停止，腾出空间后点「重试」。
- 使用 `npm start -- --no-sync` 或设置环境变量 `MOTION_PREVIEW_SYNC=off` 关闭本次自动补齐，仍可使用已有本地预览。可用 `MOTION_PREVIEW_IDS=rb-aurora,ac-aurora-background` 或 `MOTION_PREVIEW_SOURCES=rb,ac` 限制启动范围，两者同时设置时取交集。

需要 Codex 核对安装结果时，在项目根目录发送以下指令。

> 安装 Motion Atlas，按 AGENTS.md 自动补齐所有可用且允许本机使用的官网预览，检查效果并启动工作台，列出仍需处理的案例。

## 手动安装与复验

若需前台查看详细输出，先在工作台暂停后台任务或停止服务，再运行以下命令。可按 Ctrl+C 中断，重新执行相同命令会复用已验收的批次。

```sh
npm ci
npm run setup:local -- --dry-run
npm run setup:local
npm start -- --no-sync
```

打开 [Motion Atlas](http://127.0.0.1:4174/)。已运行的工作台刷新页面即可。仅使用有权在本机下载、运行和录制的内容。遇到登录、购买或访问限制时保留原创示意。安装器使用独立浏览器，无法替你登录或取得授权。

| 目的 | 命令 |
| --- | --- |
| 只补录这批 77 项 | `npm run setup:local -- --recovery` |
| 只复验这批 77 项 | `npm run audit:local -- --recovery` |
| 补齐 51 项本机组件 | `npm run setup:local -- --interactive` |
| 复验这 51 项的画面与操作 | `npm run audit:local -- --interactive` |
| 先试装少量案例 | `npm run setup:local -- --ids rb-aurora,ac-aurora-background` |
| 只处理部分来源 | `npm run setup:local -- --sources au,magic` |
| 只构建组件，关闭官网录制 | `npm run setup:local -- --no-capture` |
| 分批续跑，降低机器负载 | `npm run setup:local -- --limit 30 --jobs 1` |
| 重做指定自动预览 | `npm run setup:local -- --refresh --ids rb-aurora` |
| 复验已安装的案例 | `npm run audit:local` |

`--dry-run` 仅读取计划。普通补齐按缺口增量执行，官网并发默认 2，范围 1 至 4。每轮临时请求失败默认最多尝试 3 次，`--attempts` 可设为 1 至 5。设为 1 时关闭队列结束后的额外重录。`--audit` 与 `--no-capture` 也不会发起重录。一次只运行一个任务。Linux 上 Chromium 若提示缺少系统库，请按终端提示安装。已有兼容环境可设置 `ATLAS_CHROMIUM`、`ATLAS_FFMPEG` 指向对应可执行文件。

## 怎样判断全量补齐

对照 `.local-motion/sync/background.json`（自动补齐）、`report.json`（手动补齐）和 `audit.json`（独立复验）。先看 `total` 和 `pending`，再按 ID 检查 `review` 与 `skipped` 的原因。复验时，尚未安装、无独立演示、授权受限都会列为跳过。发现缺失时重新执行补齐，再复验一次。两次都处理了全目录，也可能还有未通过的案例。

- React Bits 和 Motion 优先匹配官网公开演示视频。Motion 按框架和名称匹配。部分区块只提供官网公开播放的预告片，交互内容需要另行授权。没有匹配时保留示意或录制公开演示区。
- 自动录制只使用独立浏览器环境。部分需要图形加速的页面会尝试使用已安装的 Edge 或 Chrome。若两者均不可用，仍可用随工具安装的 Chromium。实际效果取决于硬件、浏览器编解码支持及官网状态。
- 组件演示可以使用项目自带配图。静态样式单独归入静态参考。切换主题、滚动文档不计为组件自身的动效。
- 复验会挂载本机播放器，检查自动播放、解码、多帧像素变化和重复画面。并发加载出错的案例会单独重新挂载并执行同样的检查。相同指纹可提示重复，检查结果无法证明所有画面都与官网完全一致。

## 四项自动播放与交互验收

首次使用或从旧版更新后，正常启动独立工作台就会处理以下四项。全量部署在首批 77 项后单独构建这四项，原来的 `--recovery` 和 `--interactive` 仍分别只处理 77 项和 51 项。打开卡片，点「试用组件」操作，再点「播放实录」返回。可在「使用指南 → 官网预览」查看进度。

| 案例 | 自动播放 | 本机操作与验收 |
| --- | --- | --- |
| [Hyperspeed](http://127.0.0.1:4174/?case=rb-hyperspeed) | 优先使用经校验的 React Bits 视频 | 按住加速，松开后光轨拉伸量回落 |
| [Liquid Ether](http://127.0.0.1:4174/?case=rb-liquid-ether) | 优先使用经校验的 React Bits 视频 | 移动指针或连续滑动搅动流体，滑动不会被页面滚动打断 |
| [Halo Toast](http://127.0.0.1:4174/?case=cu-halo-toast) | 录制官方组件弹出通知的过程 | 点 Push toast，看到 Project saved 通知 |
| [Progress](http://127.0.0.1:4174/?case=shadcn-progress) | 保留有效的旧实录，缺少时录制官方示例 | 从 13% 前进到 66%，可点重播 |

安装器只为能确认来源的旧版视频预览增加入口。已配对的手工预览和定制组件保持原样。旧版 Halo Toast 可能没有拍到通知，原文件保留，本机改播新实录。官方视频不可用或画面未通过时尝试录制已校验的官方组件。无法取得组件、缺少 WebGL 或验收失败时保留已有预览或原创示意，问题记入 `review`，可重试。公开仓库中不含这些第三方组件和录制文件。

如需单独修复或复验，先暂停后台任务或停止工作台。在仓库目录运行下列命令。只复验时执行第二条即可。

```sh
npm run setup:local -- --ids rb-hyperspeed,rb-liquid-ether,cu-halo-toast,shadcn-progress
npm run audit:local -- --ids rb-hyperspeed,rb-liquid-ether,cu-halo-toast,shadcn-progress
```

普通新装通过后，`.local-motion/sync/audit.json` 中四项应均为 `verified`。`changed` 记录播放画面的变化，`liveChanged` 和 `interaction` 记录独立运行组件的变化和实际操作结果。视频能播放但组件无响应时不会通过。上述命令遇到待复查项会返回非零退出码。

## 试用 51 项本机组件

普通启动会自动处理这 51 项。单独升级时，保留已有的 `.local-motion/`，暂停后台补齐，再依次执行表中的两条 `--interactive` 命令。可用 `--sources` 或 `--ids` 进一步限制范围。原来的 `--recovery` 仍只选中 77 项。

| 来源 | 数量 | 本机检查 |
| --- | ---: | --- |
| Aceternity UI | 16 | 两款视差滚动、3D 卡片、输入框与标签聚焦等 |
| Motion Primitives | 16 | 磁吸、工具栏、数字变化、进入视口等 |
| Cult UI | 7 | 视频播放与暂停、玻璃覆盖范围、展开与标签页等 |
| Animate UI | 3 | 手风琴、对话框、标签页 |
| Libraries.dev | 3 | 光束边框、思考球、液滴分合 |
| Magic UI | 6 | 背光、渐显、两种推文卡片、视频文字、Safari 静态外框 |

新装完成后，50 项默认播放本机组件实录（`adapted`）。打开 [3D Card](http://127.0.0.1:4174/?case=ac-3d-card)，点「试用组件」并移动指针，再点「播放实录」。升级时，已有且通过检查的官网实录（`reel`）可直接配上本机组件，手工适配仍优先保留。[Safari](http://127.0.0.1:4174/?case=magic-safari) 直接显示本机组件（`native`），点击可切换外框样式，归类为静态参考。

下载的组件仅保存在本机。注册表内容按文件摘要验证，其他组件使用固定版本的官方快照或 npm 包。示例使用项目配图、离线生成的视频流和本地演示数据。推文卡片使用官方渲染组件，客户端版本通过 SWR 缓存提供数据，均不请求社交账号。部分演示调整了尺寸、起始时刻或配色，以便在卡片内辨认。

查看 `audit.json` 的 `entries`。新装时应有 51 项 `verified`，其中 50 项同时有录制画面的 `changed` 和实际组件的 `liveChanged`。复验会重新挂载本机组件并操作，检查控件边界与多帧变化。若出现 `review` 或未安装项，定向复验会以状态码 2 退出。已有手工版本保留其原有模式和检查方式。

## 补录与复验 77 项

全量命令已包含这批案例。只想升级这批时，在项目根目录执行 `npm ci`，再执行上表的补录和复验命令。`--recovery` 可与 `--sources` 或 `--ids` 组合取交集。保留原来的 `.local-motion/`。更新工作台代码后需重启服务并刷新页面。

首次安装成功时，复验报告中应有 77 项 `verified`，没有 `review`、`skipped` 或待处理项。终端的「预览模式」和报告的 `modes` 会列出三类数量。专用复验命令发现遗漏或失败时以状态码 2 退出。

| 模式 | 预期数量 | 验收方法 |
| --- | ---: | --- |
| `adapted` | 73 | 本机运行组件并录制交互。放大 [Cool Mode](http://127.0.0.1:4174/?case=magic-cool-mode)，点「试用组件」，按住按钮看粒子，再切回实录 |
| `reel` | 3 | [Android](http://127.0.0.1:4174/?case=magic-android)、[iPhone](http://127.0.0.1:4174/?case=magic-iphone) 和 [Code Comparison](http://127.0.0.1:4174/?case=magic-code-comparison) 使用官网演示区实录 |
| `reference` | 1 | [Avatar Circles](http://127.0.0.1:4174/?case=magic-avatar-circles) 仅显示静态参考，不参与动效推荐 |

已有手工适配和个人实拍会优先保留，模式分布可能不同。以前用 `--no-capture` 生成的单独组件会在正常补齐时尝试录制。若缺少 FFmpeg、官网不可达或交互未触发，查看报告中的原因，解决后重跑同一命令。仅下载仓库不会发起录制。安装结果只写入本机，公开仓库不包含官网素材。

录制官网时，独立浏览器会读取 `HTTPS_PROXY` 和 `NO_PROXY`（也支持小写）。仅接受不带账号、密码和路径的 HTTP 或 HTTPS 代理地址。本地预览不使用该代理。大文件下载期间每分钟显示进度。112 个 Recharts 图表优先按需获取固定版本的示例、共用控件与许可文件，逐个校验。单文件下载失败时再尝试完整快照。

## 定向复验交互实录

轮播组件单独运行 `npm run audit:local -- --sources embla` 可复验全部 27 项。滚轮、拖动、键盘、进度条和无限滚动示例会分别检查对应行为。已有的自动录制如果只有轮播视频，普通启动会重新尝试构建本机组件。用户手工维护的预览仍会保留。

普通启动已包含下列案例。更新后保留 `.local-motion/`，重启独立工作台即可重试缺失或过期的自动录制。已有的手工实录和定制组件会保留。需要单独检查时，先暂停后台补齐，在项目根目录运行以下命令。

笔记本滚动需出现屏幕展开，分层插图需在滚动时同步切换三段导航，折线图需随数据更新。录制器会检查对应的尺寸、高亮状态或路径变化，再验收编码后的实际播放。

```sh
npm run setup:local -- --ids ac-macbook-scroll,ac-block-multi-level-features-with-illustrations,motion-components-sparkline
npm run audit:local -- --ids ac-macbook-scroll,ac-block-multi-level-features-with-illustrations,motion-components-sparkline
```

其余交互实录可用下面的命令单独复验。

```sh
npm run setup:local -- --ids ac-link-preview,ac-notch,ac-stateful-button,ac-block-navbar-with-children,ac-block-simple-navbar-with-hover-effects,ac-block-ribbon-gradient-shader,ac-block-collapsible-sidebar,ac-block-stats-for-changelog,cu-grid-beam,motion-vgpu-camera,motion-components-scroll-zoom-reveal
npm run audit:local -- --ids ac-link-preview,ac-notch,ac-stateful-button,ac-block-navbar-with-children,ac-block-simple-navbar-with-hover-effects,ac-block-ribbon-gradient-shader,ac-block-collapsible-sidebar,ac-block-stats-for-changelog,cu-grid-beam,motion-vgpu-camera,motion-components-scroll-zoom-reveal
```

复核时留意链接浮窗和导航子菜单是否完整展开，侧栏是否收起，颜色和月份是否切换，状态按钮是否从加载转为成功。录制器只在指定的独立示例里触发状态按钮，点击前拦截网络请求。网格光束和渐变色带保留原速播放。相机需要浏览器提供可用的 WebGPU 设备，滚动缩放示例需要原站图片正常加载。

这批案例提供可自动播放的官网实录。真实媒体只生成在本机。原站不可访问、设备不支持或画面验收失败时，查看本地报告，解决问题后重试。公开仓库继续提供原创示意。

## 处理范围

| 来源 | 获取方式 |
| --- | --- |
| React Bits（rb） | 使用官方注册表和已配置的演示参数，其余尝试录制公开示例 |
| Animate UI（au）、Magic UI（magic）、Recharts（recharts） | 校验官方仓库快照，按案例导入组件，在隔离页面中运行。图标按名称分别构建 |
| Embla Carousel（embla）、Sonner（sonner）、Tailwind CSS（tailwind） | 用上游库运行本项目编写的交互示例。示例内容、样式和数据可能与官网不同 |
| Aceternity UI（ac）、Motion Primitives（mp）、Cult UI（cu）、Libraries.dev（ld）、Motion（motion）、shadcn/ui（shadcn）、dnd kit（dnd） | 定位公开演示区域，按案例触发悬停、点击、输入、拖动或滚动，在本机生成静音循环预览 |

只对目录已有来源和公开入口尝试获取。组件运行与官网实录会分别标注。静态参考单独保留，安装指南及标为受限的条目跳过。目录覆盖不等于每项都能安装，播放变化也不能证明和官网逐帧一致。

## 验收与恢复

对仅在按住、拖动、悬停或滚动时出现变化的部分示例，安装器会在隔离页面中操作本机运行的组件，保存静音循环实录和可操作版本。放大后点「试用组件」亲自操作，点「播放实录」返回。部分示例选用了官方提供的动态变体，或调整了字号、对比度、粒子尺寸与按钮参数。不同技术栈下的同一控件可能具有相近的外观。

工作台区分「官方组件实录」和「官网实录」。前者在本机运行组件后录制，后者来自官网的公开演示区。静态头像等没有独立动画的示例归入「静态参考」。安装器先检查播放器是否自动推进，再比对解码后不同时间点的彩色像素。

工具用工作台播放器检查挂载、解码、实际画面变化和疑似重复。通过后才登记新预览。缺失或损坏的缓存会在下次运行时尝试修复。新预览不覆盖原有的手工适配及本机实拍。网站更新、显卡差异、直接交互和示例参数都可能导致漏检。建议打开实际卡片再放大检查。

- `.local-motion/sync/report.json` 记录本轮安装状态，`audit.json` 记录单独复验结果，包括案例 ID、来源、官方链接和未通过原因。
- `kept` 表示保留已有内容，`installed` 表示本轮通过验收并登记。单独验收通过标为 `verified`。查看 `skipped`、`review` 和 `pending` 了解跳过、需复查和未完成的范围。单独验收失败的自动预览会在下次安装时重试。
- 目标网站失效时用报告中的链接核对原始示例，调整对应演示入口或交互后用 `--ids` 重试。不要为了通过检查而放宽授权范围或用同一段演示填充不同案例。
- 依赖、原始资料、录屏和报告保存在被 Git 忽略的 `.local-motion/`。请勿提交或公开分发这些内容。工具默认使用独立的浏览器缓存，常规安装不改动目标项目的依赖。

## 手工适配

保留传统的 `npm run setup:registry -- --ids rb-blur-text,rb-aurora` 供需要编辑 React Bits 组件的人使用。它只在尚无 entries.jsx 时创建配置，之后运行 `npm run build:local`。已有配置时手工合并。其他来源请核对官网示例、依赖与许可。

在 .local-motion/entries.jsx 导出 components 对象，每个键使用 resources.json 中的案例 ID，值为无必填属性的 React 组件。示意结构如下

```jsx
import React from 'react';
// 从本地官方组件文件导入 Component
export const components = {
  'example-id': () => <Component />
};
```

在 .local-motion/components.json 中保存记录数组，每条至少包含 id 和 source，例如

```json
[{"id":"example-id","source":"官方组件地址"}]
```

示例 ID 需替换为目录中的真实 ID。若组件依赖 Tailwind，先在本地编译包含组件类名的 CSS，并从适配文件导入。样式会加载到预览的 Shadow DOM。需要图片或其他资源时，使用获授权的本地资源并检查浏览器能否加载。构建后逐项检查交互和官网参数，遇到不兼容或缺少授权时保留原创示意。

完成修改后运行 `npm run build:local` 并刷新页面。编译结果保存在 `.local-motion/build/`。工作台优先运行本地组件。初次加载时显示进度，脚本或样式加载失败、组件渲染错误、WebGL 上下文丢失时自动切换到示意。放大预览后可以重试。没有本地适配的条目默认使用原创示意、专项示意或同名案例共用的同类示意。本机原创收藏见[操作说明](../.agents/skills/motion-atlas/references/originals.md)。

## 检查预览

启动工作台并打开[预览检查](http://127.0.0.1:4174/preview-check)，也可以从首页「使用指南」进入。

1. 点击「检查本地组件」，保持页面可见，等待各批次加载。组件清单由本机安装情况决定。
2. 点击「检查原创预览」检查完整目录。该检查会跳过本地组件，直接测试随仓库提供的示意。
3. 勾选「窄卡片（240px）」后再跑两轮。可从报告直接打开对应版本，复查加载异常和未检测到变化的案例。
4. 使用「逐页复查」切换本地组件与原创预览。逐页观察，再点案例名称放大，尝试重播、悬停、滚动和点击。对照官方示例核对具体交互。

检测会比较多帧画布采样、SVG 和 DOM 属性、滚动位置以及动画进度，并针对已知组件检查背景覆盖率、渐变、亮度和文字裁切。例如 Aurora Background 的光带应铺满卡片和放大窗口，不能只包住标题。适配样式集中在 `scripts/preview-fit.css`，根据预览容器尺寸调整。修改后运行 `npm run build:local` 并刷新页面。

启用系统「减少动态效果」时跳过动态检查。交互型组件可能需要手动触发。浏览器可能清空 WebGL 绘制缓冲区，无法取样时仍需目视复查。跨帧变化也无法判断与官网的视觉一致性。
