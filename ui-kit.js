const paths = {
  expand:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  bookmark:'<path d="M6 4.5h12v16l-6-4-6 4z"/>',
  history:'<path d="M3 12a9 9 0 1 0 2.4-6.1L3 8m0-5v5h5"/><path d="M12 7v5l3 2"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  sparkles:'<path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Zm7 13 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  sliders:'<path d="M4 7h10m4 0h2M4 17h3m4 0h9"/><circle cx="16" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  hero:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 13h8m-8 3h5"/>',
  text:'<path d="M4 6V4h16v2M12 4v16m-4 0h8"/>',
  background:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 15c4-7 7 6 11-2s5-4 7-6"/>',
  card:'<rect x="5" y="6" width="15" height="14" rx="2"/><path d="M3 16V5a2 2 0 0 1 2-2h11"/>',
  cursor:'<path d="m5 3 14 10-7 2-3 6Z"/>',
  bot:'<rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 3v4m-4 5v2m8-2v2m-6 3h4"/><circle cx="12" cy="3" r="1"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  external:'<path d="M13 4h7v7m0-7L10 14"/><path d="M10 5H5v15h15v-5"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  cube:'<path d="m12 3 9 5v8l-9 5-9-5V8l9-5Zm0 9 9-4m-9 4L3 8m9 4v9"/>',
  check:'<path d="m4 12 5 5L20 6"/>'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || '') + '</svg>';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sources = [
  ['rb','React Bits','#a78bfa'],['ac','Aceternity UI','#60a5fa'],
  ['mp','Motion Primitives','#50c9a8'],['cu','Cult UI','#f3a86c'],
  ['au','Animate UI','#ec86b9'],['ld','Libraries.dev','#66cddd']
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
