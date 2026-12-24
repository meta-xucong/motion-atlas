# 动效目录核对记录

2026-12-24 核对最初的 6 个站点和后续的 17 个项目。公开索引从 661 条增至 2,551 条，含组件、区块、示例及保留的原有指南。14 个来源有可单独检索的动效或交互，另外 9 个保留为设计工具。原始入口、采集时间和分项统计见 [sources.json](sources.json)。

## 官方目录与计数

同一种视觉效果的语言、框架和文档版本合并到一个案例，保留变体链接或可检索的示例名称。目录中的 Pro 条目只收录公开信息和自制示意，授权范围以原站为准。

| 来源 | 条目 | 本轮新增 | 核对范围 |
| --- | ---: | ---: | --- |
| [React Bits](https://reactbits.dev/sitemap.xml) | 239 | 0 | 5 类交互与动效 |
| [Aceternity UI](https://ui.aceternity.com/sitemap.xml) | 331 | 216 | 185 个区块、21 个交互、6 个实验和 4 个组件。交叉核对[注册表](https://ui.aceternity.com/registry/index.json)和[组件列表](https://ui.aceternity.com/api/components)，修正旧链接 |
| [Motion Primitives](https://motion-primitives.com/docs) | 33 | 0 | 排除安装等说明页 |
| [Cult UI](https://www.cult-ui.com/sitemap.xml) | 134 | 0 | 组件与交互示例 |
| [Animate UI](https://animate-ui.com/sitemap.xml) | 913 | 782 | 新增 9 个背景、392 个 [Lucide 动态图标](https://animate-ui.com/docs/icons/lucide-icons)与 381 个 [Hugeicons 动态图标](https://animate-ui.com/docs/icons/hugeicons)。合并 Vue 变体，保留原有入门指南 |
| [Libraries.dev](https://libraries.dev/llms.txt) | 12 | 3 | 磁力、情绪识别、语音定位。涉及传感器时用模拟输入演示 |
| [Motion](https://motion.dev/examples) | 377 | 377 | 559 个示例链接归并为 303 组，另含 74 个 [Motion UI](https://motion.dev/ui) 组件与区块 |
| [Magic UI](https://github.com/magicuidesign/magicui/blob/main/registry.json) | 80 | 80 | 216 个示例名按组件归并，可用示例名检索 |
| [shadcn/ui](https://ui.shadcn.com/sitemap.xml) | 186 | 186 | 67 个基础组件、21 个 AI 元素、表单、70 个图表和 27 个区块，合并同类实现 |
| [Recharts](https://recharts.github.io/en-US/examples/) | 112 | 112 | 图表和交互示例，合并语言版本 |
| [Embla Carousel](https://www.embla-carousel.com/docs/examples/predefined) | 27 | 27 | 预设轮播与滚轮操作，排除纯渲染环境说明 |
| [dnd kit](https://examples.dndkit.com/) | 73 | 73 | 官方 Storybook 的拖放与排序示例 |
| [Sonner](https://sonner.emilkowal.ski/) | 24 | 24 | 通知类型与交互状态 |
| [Tailwind CSS](https://tailwindcss.com/docs/animation) | 10 | 10 | 4 个默认关键帧和 6 类[过渡](https://tailwindcss.com/docs/transition-property)，不穷举任意属性组合 |

## 工具和示意的边界

[设计工具](../design-tools.md)中 17 个项目均有可操作示例。Taste Skill、UI UX Pro Max、Impeccable、Emil Kowalski Skills、Lucide、Fontsource、Storybook、axe-core、Playwright 以设计指导、静态资产或验收工具的形式参与选型。[Lucide](https://lucide.dev/sitemap.xml) 的 2,213 个静态图标页面与 [Fontsource](https://api.fontsource.org/v1/fonts) 的 2,381 个字体家族不计入动效数量。

公开版展示原创交互示意。图标形状的出处和许可见 [NOTICE](../../NOTICE.md)。相同运动方式可共用一组绘制逻辑，本次有 964 条使用 242 组共用示意，标注为「同类示意」。预览用于理解交互方向，实际外观、参数和授权请到官方链接核对。本机可另行[接入已获授权的组件](../local-previews.md)。

## 如何再核对

1. 使用 Python 3.10 或以上版本，在仓库根目录运行 `python scripts/catalog-refresh.py`。它读取官方目录并比较条目，检查重复、来源域名、目录结构和旧条目遗漏。上游结构发生变化时先人工复查。原始响应只保存在被忽略的 `.local-motion/audit23/`。
2. 用 `python scripts/catalog-refresh.py --cached` 复核同一批数据。确认变更后才加 `--write` 更新公开文件。检查新增效果的绘制方式，再执行 `npm run sync:skill` 计算共用分组并同步检索数据。
3. 执行 `npm test` 和 `node scripts/scene-audit.mjs`。后者在固定输入下比较绘图指令，帮助发现意外重复。
4. `npm start` 后打开[预览检查](http://127.0.0.1:4174/preview-check)，保持页面可见。分别用标准宽度和「窄卡片（240px）」运行「检查原创预览」。若已安装本地组件，同样运行两遍「检查本地组件」。本机额外素材会计入检查总数。
5. 复查加载错误、异常亮度、裁切和画面是否随时间变化。用「逐页复查」检查具体效果。自动检查无法判断与原站的视觉相似程度。回到工作台，沿预览、说明和选用按钮移动鼠标，确认边框连续、按钮位置稳定，选中后再悬停相邻卡片。用键盘和手机宽度复测选用、放大和重播。
