# 本地高保真预览

公开仓库默认展示 Motion Atlas 原创交互示意。需要查看官方组件时，在 Codex 中打开仓库并发送

> 按 AGENTS.md 安装和部署 Motion Atlas，自动配置可用的官方高保真预览，启动工作台并验证效果。优先覆盖各来源中允许本地使用的案例，报告未接入项。

Codex 会在本机的 .local-motion/ 配置组件。这个目录已被 Git 忽略，公开仓库和后续提交不会包含本地组件。仅在适用许可允许时使用源码和素材。需要付费授权或登录的内容由用户通过官方渠道取得。

## 手动配置

需要 Node.js 20 或更新版本。在仓库根目录运行

```sh
npm ci
npm run setup:local
npm run build:local
npm test
npm start
```

打开 http://127.0.0.1:4174/ 。已成功接入的案例显示“本地官方组件”，其余继续显示“原创示意”或官方文档链接。安装需要网络，也会安装官方注册表列出的依赖。可以先查看计划

```sh
npm run setup:local -- --dry-run
```

也可以在尚未创建本地配置时只安装指定案例

```sh
npm run setup:local -- --ids rb-blur-text,rb-aurora
npm run build:local
```

自动脚本目前支持 React Bits 目录中有预览标记的案例。组件参数先使用通用示例值，Codex 应对照官网检查并按需调整。下载失败的案例记录在 .local-motion/acquisition-report.json。已有 entries.jsx 时脚本会停止，保留现有适配。可让 Codex 在现有配置上合并新增案例。

## 接入其他来源

Aceternity UI、Motion Primitives、Cult UI、Animate UI 和 Libraries.dev 的安装入口与授权各不相同。让 Codex 根据案例的官方文档获取允许使用的组件，安装其依赖，复制到 .local-motion/ 下，并按官方示例补齐参数、样式和容器尺寸。Libraries.dev 的条目可能指向其他作者，需核对原始来源。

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
