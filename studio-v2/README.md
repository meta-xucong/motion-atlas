# 折光创意 Refract Studio

在项目根目录运行 `npm run build:studio-v2` 和 `npm start`，打开 [新版官网](http://127.0.0.1:4174/studio-v2/)。[初版](http://127.0.0.1:4174/studio-demo/) 与 [素材匹配平台](http://127.0.0.1:4174/) 有各自独立的入口。

可直接用浏览器打开 `public/studio-v2/Refract-Studio.html`。页面把四张 WebP、展示字体、样式、脚本和第三方许可打包到同一文件。在线预览使用同一目录的 `index.html`，可以按需加载图片。两者都在本地生成合作简报，未连接外部收件服务。

## 互动

- 在首屏移动指针、点击光束、按左右方向键，或在触摸屏上横滑换幕。右下角可暂停。开启系统减少动态效果偏好后，首屏默认静止。
- 播放短片可观看 15 秒无声作品集。进度条支持定位，播放结束可以重播。
- 点击作品查看详情，再点图片切换完整构图。左右方向键连看，Esc 关闭。讨论类似项目会带入参考项目和项目方向。
- 展开创作方法的各项，观察线稿随之变形。

## 实现和素材

- `loom.js` 实现了自定义 WebGL 2 曲面、光纤材质、粒子、泛光、交互和三种曲线之间的插值。无 WebGL 2 时使用 Canvas 2D 曲线。灵感取自 React Bits 的 [Ghost Fibers](https://www.reactbits.dev/backgrounds/ghost-fibers)、[Floating Lines](https://www.reactbits.dev/backgrounds/floating-lines) 与 [Ripple Distortion](https://www.reactbits.dev/animations/ripple-distortion)。首屏画面由本项目代码实时绘制。
- `main.jsx` 使用仓库中 Motion Primitives 的 Magnetic 和 TextEffect，保留 [MIT 许可](../vendor/mp/LICENSE.md)。其余页面交互动效由 Motion for React、浏览器和 CSS 共同实现。
- 品牌、工作室与三个案例均为概念演示。项目图片和室内场景由 AI 生成。标题为 Noto Serif SC 子集，扩展标题时请检查字形覆盖。分发文件含字体和依赖的许可声明。
- `npm test` 检查预览服务资源、原页面入口和单文件打包。浏览器实测记录见 [设计验收](../design-qa.md)。

