# 本地高保真预览

公开仓库自带原创示意。要补齐本机预览，在 Codex 打开项目根目录，发送以下指令。

> 安装 Motion Atlas，按 AGENTS.md 自动补齐所有可用且允许本机使用的官网预览，检查效果并启动工作台，列出仍需处理的案例。

## 命令行安装

在项目根目录使用 Node.js 20 或更新版本运行以下命令。仅运行 `npm ci` 与 `npm start` 就能使用公开版。补齐官网预览需要联网，并会在本机下载组件、Chromium 和编解码工具。首次全量任务可能耗时数小时，预留数 GB 空间。可随时按 Ctrl+C 中断，重新执行相同命令时保留已验收的批次。

```sh
npm ci
npm run setup:local -- --dry-run
npm run setup:local
npm start
```

打开 [Motion Atlas](http://127.0.0.1:4174/)。已运行的工作台刷新页面即可。仅使用有权在本机下载、运行和录制的内容。遇到登录、购买或访问限制时保留原创示意。安装器使用独立浏览器，无法替你登录或取得授权。

| 目的 | 命令 |
| --- | --- |
| 先试装少量案例 | `npm run setup:local -- --ids rb-aurora,ac-aurora-background` |
| 只处理部分来源 | `npm run setup:local -- --sources au,magic` |
| 只构建组件，关闭官网录制 | `npm run setup:local -- --no-capture` |
| 分批续跑，降低机器负载 | `npm run setup:local -- --limit 30 --jobs 1` |
| 重做指定自动预览 | `npm run setup:local -- --refresh --ids rb-aurora` |
| 复验已安装的案例 | `npm run audit:local` |

`--dry-run` 仅读取计划。普通补齐按缺口增量执行，官网并发默认 2，范围 1 至 4。临时失败默认最多尝试 3 次，`--attempts` 可设为 1 至 5。一次只运行一个任务。Linux 上 Chromium 若提示缺少系统库，请按终端提示安装。已有兼容环境可设置 `ATLAS_CHROMIUM`、`ATLAS_FFMPEG` 指向对应可执行文件。

## 处理范围

| 来源 | 获取方式 |
| --- | --- |
| React Bits（rb） | 使用官方注册表和已配置的演示参数，其余尝试录制公开示例 |
| Animate UI（au）、Magic UI（magic）、Recharts（recharts） | 校验官方仓库快照，按案例导入组件，在隔离页面中运行。图标按名称分别构建 |
| Embla Carousel（embla）、Sonner（sonner）、Tailwind CSS（tailwind） | 用上游库运行本项目编写的交互示例。示例内容、样式和数据可能与官网不同 |
| Aceternity UI（ac）、Motion Primitives（mp）、Cult UI（cu）、Libraries.dev（ld）、Motion（motion）、shadcn/ui（shadcn）、dnd kit（dnd） | 定位公开演示区域，按案例触发悬停、点击、输入、拖动或滚动，在本机生成静音循环预览 |

只对目录已有来源和公开入口尝试获取。组件运行与官网实录会分别标注。静态参考单独保留，安装指南及标为受限的条目跳过。目录覆盖不等于每项都能安装，播放变化也不能证明和官网逐帧一致。

## 验收与恢复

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
