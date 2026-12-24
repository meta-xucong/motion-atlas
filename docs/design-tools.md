# 设计工具与页面验收

Motion Atlas 可以同时推荐设计工具与 14 个来源的案例。想看效果时说「给我 6 个卡片悬停动效」。想选工具时说「Vue 3 看板要拖拽和图表，不能新增依赖，给我设计方案」。也可以打开[设计工具目录](http://127.0.0.1:4174/#tools)按用途试玩全部 17 个项目的原创交互示例。展开工具名可看技术要求与许可。网页和独立 Skill 使用同一份目录，AI 会结合对话决定具体采用哪些工具。

## 让选型符合实际项目

1. 明确首要任务。品牌主页需要读者认识产品并行动，工作空间需要用户迅速定位对象、执行操作、理解结果。缺少关键信息时先问一题，信息充分时给方案。等待和追问期间隐藏推荐。
2. 确定视觉方向。用真实内容、字阶、图像、密度和主操作决定排版。交互说明状态变化，检查能否打断、撤销和用键盘完成。删去不能帮助任务的装饰与重复模块。
3. 检查已有实现，区分可借鉴的设计原则、需进入产物的依赖和仅用于开发的工具。网页只知道对话里提供的约束。点「选用」缩小范围，或点「交给 Codex」查看本批清单。也可以在工具示例下点「用这个」。核对任务、项目和接收会话。默认点「填入聊天框」后由你在 Codex 发送，也可取消「手动发送」后点「直接发送」。`$motion-atlas` 只在勾选清单内挑选。没有绑定时可以复制原文，详见[绑定接收会话](../README.md#绑定接收会话)。试玩不会安装第三方项目或替目标网站执行验收。
4. 网页方案将检查项标为「待执行」。实际实现时，按[验收流程](../.agents/skills/motion-atlas/references/workflow.md)走通关键路径，检查异常与恢复，修复后在相同条件下复测。附真实桌面与手机视口截图，说明模拟环境和未验证的功能。只做选型时可停在建议阶段。

### 在 Codex 中直接使用

> 用 $motion-atlas 改版这个摄影作品集。优先展示作品，保留现有框架，不增加运行依赖。信息不够时每次只问一个问题。完成后验证手机和电脑的浏览、键盘切换与联系入口，修复问题并给出两端实测截图。

从 Motion Atlas 仓库根目录可以运行下面的只读命令。指定 `--project` 时检查目标目录的依赖声明，缺少清单时尝试识别原生 HTML。脚本不加载目标代码，也不会检查所有传递依赖。运行时另行核对锁文件、实际安装版本和系统要求。

```sh
node .agents/skills/motion-atlas/scripts/design.mjs --all
node .agents/skills/motion-atlas/scripts/design.mjs --group quality
node .agents/skills/motion-atlas/scripts/design.mjs --query "为数据看板选图表和拖拽工具" --project .
node .agents/skills/motion-atlas/scripts/design.mjs --query "Vue 3 后台图表和拖拽，不要安装依赖"
```

## 项目目录

表内为审阅样例。版本用于复核当次检查，使用时需按目标项目重新选定。链接均指向项目维护者公开的仓库及授权文件。网页在[本地接口](http://127.0.0.1:4174/api/design-tools)提供相同的元数据。

### 审美规范

| 项目 | 主要用途 | 接入提醒 | 仓库许可 | 核对过的示例包 |
| --- | --- | --- | --- | --- |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | 视觉方向 | 设计方法可独立采用。下载示例前核对图片权利与脚本。 | [MIT](https://github.com/Leonxlnx/taste-skill/blob/main/LICENSE) | 未选包 |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 设计规范 | 方法跨技术栈。使用上游数据检索脚本前检查 Python 3 与文件来源。 | [MIT](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/LICENSE) | `ui-ux-pro-max-cli@2.15.0` |
| [Impeccable](https://github.com/pbakaus/impeccable) | 界面审校 | 可直接按原则审阅。运行检测命令前核对 Node 版本、扫描范围和写入行为。 | [Apache-2.0](https://github.com/pbakaus/impeccable/blob/main/LICENSE) | `impeccable@4.13.20` |
| [Emil Kowalski Skills](https://github.com/emilkowalski/skills) | 动效手感 | 设计方法通用。先用现有 CSS 或动画库验证，另测触屏和减少动态效果。 | [MIT](https://github.com/emilkowalski/skills/blob/main/LICENSE) | 未选包 |

### 基础组件

| 项目 | 主要用途 | 接入提醒 | 仓库许可 | 核对过的示例包 |
| --- | --- | --- | --- | --- |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | 组件基础 | 常用 React 与 Tailwind。生成器会写项目文件，先核对差异及注册表来源。 | [MIT](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md) | `shadcn@4.24.1` |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | 布局与响应式 | 优先沿用已有样式方案。v4 要求现代浏览器，旧内核需核对兼容表。 | [MIT](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE) | `tailwindcss@4.3.5` |
| [Lucide](https://github.com/lucide-icons/lucide) | 图标系统 | 有原生 JS 和多框架入口。沿用已有图标集，保留对应的许可声明。 | [ISC / 部分图标 MIT](https://github.com/lucide-icons/lucide/blob/main/LICENSE) | `lucide-react@1.96.0` |
| [Fontsource](https://github.com/fontsource/fontsource) | 字体自托管 | 仓库代码和各字体许可分开核对。示例包 Inter 不提供中文字形。 | [MIT / 字体单独授权](https://github.com/fontsource/fontsource/blob/main/LICENSE) | `@fontsource-variable/inter@5.3.2` |

### 动效交互

| 项目 | 主要用途 | 接入提醒 | 仓库许可 | 核对过的示例包 |
| --- | --- | --- | --- | --- |
| [Magic UI](https://github.com/magicuidesign/magicui) | 首屏表现 | 面向 React 与 Tailwind。核对组件依赖和公开版本范围，付费模板另查许可。 | [MIT](https://github.com/magicuidesign/magicui/blob/main/LICENSE.md) | 未选包 |
| [Motion](https://github.com/motiondivision/motion) | 过渡与手势 | 原生 JS 可用 motion，React 入口为 motion/react，核对框架版本。 | [MIT](https://github.com/motiondivision/motion/blob/main/LICENSE.md) | `motion@15.0.3` |
| [Embla Carousel](https://github.com/davidjerleke/embla-carousel) | 轮播与滑动 | 有原生核心和多框架封装。先检查项目是否已有轮播或原生滚动吸附。 | [MIT](https://github.com/davidjerleke/embla-carousel/blob/master/LICENSE) | `embla-carousel@8.6.0` |
| [dnd kit](https://github.com/clauderic/dnd-kit) | 拖放排序 | 按栈选择 DOM 核心或框架适配。新旧包的 API 有区别，先检查锁文件。 | [MIT](https://github.com/clauderic/dnd-kit/blob/main/LICENSE) | `@dnd-kit/react@0.5.4` |
| [Sonner](https://github.com/emilkowalski/sonner) | 操作反馈 | React 通知组件。确认页面只有必要的通知宿主，测试读屏和焦点。 | [MIT](https://github.com/emilkowalski/sonner/blob/main/LICENSE.md) | `sonner@2.0.8` |
| [Recharts](https://github.com/recharts/recharts) | 数据可视化 | 用于 React。检查 react-is 与 React 版本，确认父容器有实际宽高。 | [MIT](https://github.com/recharts/recharts/blob/main/LICENSE) | `recharts@3.11.3` |

### 测试验收

| 项目 | 主要用途 | 接入提醒 | 仓库许可 | 核对过的示例包 |
| --- | --- | --- | --- | --- |
| [Storybook](https://github.com/storybookjs/storybook) | 组件状态 | 单独的开发工具。检查 Node、框架与构建器版本，已有组件预览可复用。 | [MIT](https://github.com/storybookjs/storybook/blob/next/LICENSE) | `storybook@11.1.0` |
| [axe-core](https://github.com/dequelabs/axe-core) | 无障碍检查 | 浏览器检测引擎。自动规则覆盖有限，扫描结果不能单独证明合规。 | [MPL-2.0](https://github.com/dequelabs/axe-core/blob/develop/LICENSE) | `axe-core@4.14.1` |
| [Playwright](https://github.com/microsoft/playwright) | 多端验收 | 需要测试运行时和对应浏览器。可复用已有浏览器能力，截图先检查敏感内容。 | [Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE) | `@playwright/test@1.66.1` |

## 安全与兼容性记录

2026-12-24 本机审阅包含 17 个仓库的公开说明与许可，另检查表中 14 个示例包版本的 npm 元数据、安装阶段脚本声明及已知安全通报。该批版本未检出已知通报。UI UX Pro Max 的包名另按仓库 CLI 清单核对，Fontsource 字体包与工具仓库分开维护。未执行这些候选的安装脚本，未逐行审计第三方源码，也未模拟所有候选的完整依赖树。后续使用需核对实际版本与来源。

- 本机为 Windows，Node 24.14.1、npm 11.11、Python 3.12。原工作台已有 React、Motion 和 Lucide。本次扩展使用原生模块，无新增项目依赖。对主项目和已有本地预览的锁文件分别运行 [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/)，当次均报告 0 项已知漏洞。该结果仅覆盖当次环境与可获得的通报。
- 使用 [Motion 的 React 入口](https://motion.dev/docs/react-installation)需 React 18.2 或更新版本。[Tailwind CSS v4 兼容表](https://tailwindcss.com/docs/compatibility)列出 Chrome 111、Safari 16.4、Firefox 128 及更新版本。当前 [Storybook 安装要求](https://storybook.js.org/docs/get-started/install)包含 Node 22.12+。工作台本身可运行的 Node 版本不保证满足所有候选工具的要求。
- 核对[字体授权](https://github.com/fontsource/fontsource#license)与 [Lucide 图标授权](https://lucide.dev/license)。具体字体、图标、示例图片、商业模板与生成器引入的外部文件可能另有条款。要保留相应声明，使用付费材料前核对授权。
- 生成器可能新增或覆盖项目文件。执行前检查 npm 来源、同伴依赖、安装钩子、生成器写入范围与网络请求，执行后审阅文件差异、锁文件与构建结果。对静态网页、不可安装依赖的托管空间，优先使用平台能力和原生控件。
- 参考 [Playwright 的无障碍测试指南](https://playwright.dev/docs/accessibility-testing)，自动化检查只能覆盖部分问题。看板应验证键盘移动、撤销、刷新后顺序和保存失败恢复。轮播还要检查垂直滚动与水平手势冲突。交付前人工查看两端界面和截图，避免泄露真实数据。
