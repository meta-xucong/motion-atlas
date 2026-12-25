# 绘制方式与动效幅度

工作台、命令行检索和 Codex 交接共用 `motion-profile.mjs`。展开案例的「动效」或「技术信息」查看判断依据。预览类型对应当前安装，未安装官网素材时显示原创示意。

## 本次复核

| 范围 | 结果 |
| --- | --- |
| 457 项 WebGL 使用情况 | 39 项使用 WebGL，11 项使用 WebGPU，403 项在核对的示例中未见 WebGL，3 项待核实，1 项为文档 |
| 312 项幅度 | 73 项突出，158 项明显，80 项轻微，1 项为文档 |

两组重叠 100 项，合计 669 个 ID。[图标入门文档](https://animate-ui.com/docs/icons/get-started)不参与动效分级。

### 如何判断 WebGL

优先核对示例的绘图上下文、可读的组件源码或官方技术说明。对公开演示还会检查实际演示区域、嵌入页与画布，区分站点背景和案例自身。只在当前示例、设备和触发路径上观察到的结果标为实测。切换浏览器、设备、主题或依赖版本可能走其他渲染路径。

[Apple Watch Home Screen](https://motion.dev/examples/react-apple-watch-home-screen)、[Confetti](https://motion.dev/examples/react-confetti) 和 [Three.js 水彩场景](https://motion.dev/examples/react-threejs-ocarina-watercolour) 的公开信息可确认交互方式，尚不足以确认绘图上下文。播放视频、使用 Three.js 或出现粒子都不能单独证明使用了 WebGL。三项保留 `webgl: null`，明确要求使用或禁用 WebGL 时都会排除。若还要排除 WebGPU，请在需求中一并写明。

### 如何划分幅度

对实录采样解码帧，对运行中的组件比较多个时刻。静止时再检查入场、悬停、点击、拖动和滚动等触发过程。滚动案例只测目标区域，控件需观察操作前后。幅度描述当前演示中的可见变化，不等同于运行成本或推荐优先级。

以采样期内任一 RGB 通道极差超过 16 的像素占比为 `area`，单位为百分比。微弱的色调变化另以阈值 5 复查。变化面积低于 2%、仅低阈值可辨或没有连续变化步的归入「轻微」。面积达到 15% 且存在多步变化的归入「突出」，其余为「明显」。单次切换、操作引起的整屏遮罩和局部滚动测量至多计为「明显」。采样时长、取景和触发路径都会影响结果。

## 维护记录

- `motion-evidence.json` 保存基础技术特征和分档。`scripts/build-motion-evidence.mjs` 只更新这份基础数据。
- `motion-review.json` 按案例 ID 补充复核结论。只填写本次验证的维度。绘制依据 `check` 分为绘图上下文、示例实测、源码、本机组件、官方说明、待核实和文档。幅度记录 `measure`、采样帧数 `frames` 和 `area`。仅在适用时记录低阈值占比 `subtle`、少于两次的变化步数 `steps` 或控件切换标志 `control`。
- 上游更新时可以先按[本机验收说明](local-previews.md)复测指定 ID，再核对官网示例的技术路径。仅更新有证据的字段，变更复核范围时同步调整测试和本页统计。运行 `npm run sync:skill` 和 `npm test`。
- 公开仓库保留分类和数值。官网预览、录屏、截图、临时源码与个人偏好留在本机。
- 「我的原创」可在本机收藏目录另存 `.reviews.json`。键由 `originals.mjs` 的 `reviewKey(project, row)` 对已保存的记录计算，值仅识别 `engine` 和 `level`。核对原项目代码与预览帧后再填写。重新收藏时若图片、演示方式或来源引用改变，旧标签会自动失效。原项目在相同路径内修改后仍需重新核对。
