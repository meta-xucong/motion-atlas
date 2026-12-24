// Glyphs are bundled locally by scripts/build-icons.mjs.
const icon = name => '<svg class="icon" aria-hidden="true"><use href="/assets/icons.svg#'+name+'"></use></svg>';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sources = [
  ['rb','React Bits','#a78bfa'],['ac','Aceternity UI','#60a5fa'],
  ['mp','Motion Primitives','#50c9a8'],['cu','Cult UI','#f3a86c'],
  ['au','Animate UI','#ec86b9'],['ld','Libraries.dev','#66cddd'],
  ['magic','Magic UI','#bb96ee'],['motion','Motion','#ccdb4b'],
  ['shadcn','shadcn/ui','#c5c2b9'],['tailwind','Tailwind CSS','#47abed'],
  ['embla','Embla Carousel','#6abbba'],['dnd','dnd kit','#a6acf1'],
  ['sonner','Sonner','#f5bd82'],['recharts','Recharts','#89e6ae']
];
const categories = [
  ['all','全部','grid'],['hero','品牌首屏','hero'],['text','文字动效','text'],
  ['background','背景氛围','background'],['card','卡片展示','card'],
  ['micro','微交互','cursor'],['ai','AI 界面','bot']
];
const color = id => sources.find(s => s[0] === id)?.[2] || '#a78bfa';
const licenses = {
  rb:['MIT + Commons Clause','可用于个人和商业产品，组件本身的出售、再许可和再分发受限。','https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md'],
  ac:['免费组件 / 付费内容','免费组件可用于商业项目。付费区块和模板需购买授权，源码再分发受限。','https://ui.aceternity.com/licence'],
  mp:['MIT','公开仓库使用 MIT。保留版权和许可声明，Pro 内容另有条款。','https://github.com/ibelick/motion-primitives/blob/main/LICENCE.md'],
  cu:['MIT','公开仓库使用 MIT。保留版权和许可声明，Pro 内容另有条款。','https://github.com/nolly-studio/cult-ui/blob/main/LICENSE.md'],
  au:['MIT + Commons Clause','可用于个人和商业产品，组件本身的出售和再分发受限。','https://github.com/imskyleen/animate-ui/blob/main/LICENSE.md'],
  ld:['MIT / 独立模型许可','npm 效果库使用 MIT。端侧模型商业上线需要相应付费计划。','https://libraries.dev/terms']
};
const categoryName = id => categories.find(c => c[0] === id)?.[1] || '';

export { icon, esc, sources, categories, color, licenses, categoryName };
