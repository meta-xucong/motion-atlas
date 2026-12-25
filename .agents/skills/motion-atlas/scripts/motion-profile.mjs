import {readFileSync} from 'node:fs';
const evidence=JSON.parse(readFileSync(new URL('./motion-evidence.json',import.meta.url),'utf8'));
const review=JSON.parse(readFileSync(new URL('./motion-review.json',import.meta.url),'utf8'));
const checks={canvas:'官网示例绘图上下文',stage:'官网示例实测',source:'组件源码',component:'本机组件实测',
  docs:'官方技术说明',unresolved:'仅见实录，渲染方式待核实',guide:'入门文档'};
const measures={movie:'实录逐帧测量',live:'预览帧变化',action:'操作前后帧变化',scroll:'滚动目标区域帧变化'};
function reviewedLevel(row){
  if(!row.measure||row.frames<2||!(row.area>0||row.subtle>0))return;
  // A slow low-contrast tint or a single state change must not outrank sustained movement.
  if(row.subtle||row.area<2||row.steps===0)return '轻微';
  // A dialog backdrop or a switch of theme can change the whole frame in one step.
  if(row.control||row.steps===1||row.measure==='scroll')return '明显';
  return row.area>=15?'突出':'明显';
}
const family={
  motion:['DOM','motion'],embla:['DOM','embla-carousel'],sonner:['DOM','sonner'],
  recharts:['SVG','recharts'],dnd:['DOM','@dnd-kit/core'],tailwind:['CSS','tailwindcss']
};
// CSS here describes a transferable effect, not the framework of its example page.
const cssMotion=new Set(['ac-aurora-background','magic-shimmer-button','magic-pulsating-button',
  'magic-animated-gradient-text','magic-animated-shiny-text','magic-aurora-text','magic-shine-border',
  'magic-rainbow-button','magic-meteors','magic-marquee','magic-ripple','magic-interactive-hover-button',
  'cu-cosmic-button']);
const vivid=/^(?:rb-(?:hyperspeed|liquid-ether|galaxy|lightning|light-tunnel|pixel-blast|sliced-waves|plasma|laser-flow|prism|faulty-terminal|liquid-chrome|iridescence)|ac-vortex|au-backgrounds-fireworks)$/;
const quiet=/^(?:ac-block-background-with-shooting-stars|au-backgrounds-stars|rb-soft-aurora|magic-particles)$/;
const clear=/^(?:ac-aurora-background|rb-aurora|ac-3d-card|rb-magnet)$/;
// The public descriptions document these interactions, even when the graphics API is unknown.
const documented={
  'motion-apple-watch-home-screen':{trigger:'拖动或滑动'},
  'motion-confetti':{trigger:'点击'},
  'motion-threejs-ocarina-watercolour':{trigger:'指针视差与点击聚焦',pointer:true,deps:['three']}
};
const appearance={
  'motion-apple-watch-home-screen':'拖动应用图标网格，图标随位置变化而缩放。',
  'motion-confetti':'按下按钮会有弹簧反馈，彩纸从按钮附近向外飞散。',
  'motion-threejs-ocarina-watercolour':'笔刷逐步显露水彩场景，指针带动分层视差，点击切换焦点。',
  'ac-aurora-background':'多层斜向渐变光带缓慢平移，边缘柔化，无粒子。',
  'ac-3d-card':'指针移入时卡片随位置倾斜，图像与文字在不同深度前移，离开后复位。',
  'rb-stroke-text':'线条沿字形轮廓依次绘出，保留描边和字形内部的留白。',
  'rb-hyperspeed':'透视车道和两侧光轨向视野边缘延伸，按住时加速。',
  'rb-magnet':'指针靠近时元素被吸向指针，离开后弹回原位。',
  'ac-magnetic-button':'按钮在指针靠近时跟随偏移，移出后回到原位。'
};
const cache=new WeakMap();
// Distinguish how much an effect moves from the evidence available to this viewer.
export function previewQuality(item,mode){
  if(item.guide)return '入门文档';
  if(item.referenceKind)return '独立参考';
  if(item.original)return '本机原创';
  if(['fallback','unavailable','short','blocked','still','manual','site','pending','theme','parameters','reference'].includes(mode))return '需复核';
  if(!mode||['study','illustration'].includes(mode))return item.sharedStudy>1?'同类示意':'原创示意';
  if(!['native','local','clip','film','adapted','reel','layout','live'].includes(mode))return '需复核';
  const {level}=materialProfile(item);
  return level==='突出'?'突出':level==='明显'?'清晰':level==='轻微'?'细微':'待评估';
}
export function annotatedMaterial(item,modes){
  return {...materialProfile(item),quality:previewQuality(item,modes?.[item.id])};
}
export function materialProfile(item){
  if(item.material)return item.material;
  if(cache.has(item))return cache.get(item);
  const {id,sourceId:src,types=[],study,variants}=item;
  const data=evidence[id]||{},row=review[id]||{},info=documented[id]||{},chart=src==='shadcn'&&types.includes('chart');
  const standardControl=src==='shadcn'&&item.series==='components'&&types.some(t=>['form','navigation','loading'].includes(t));
  const primitive=/^au-(?:primitives|components)-(?:base-ui|radix-ui|react-aria)-/.test(id);
  const familyInfo=chart?family.recharts:primitive?['DOM','motion']:standardControl?['DOM','tailwindcss']:family[src];
  const transferable=src==='tailwind'||cssMotion.has(id);
  const motion3d=src==='motion'&&/shader|webgl|three\b|three[\s.-]?js|\b3d\b|canvas|webgpu|场景空间与粒子交互/i.test(item.name+' '+item.description);
  const own=item.original,react=['rb','ac','mp','cu','au','magic','shadcn','recharts','sonner','dnd'].includes(src);
  const personal=own?.review;
  let engine=personal?.engine||row.engine||data.engine||(!motion3d&&familyInfo?.[0])||'待核实';
  if(transferable)engine='CSS';
  if(id==='rb-magnet'||id==='rb-border-glow')engine='DOM';
  if(/^(rb-click-spark|ac-vortex)$/.test(id))engine='Canvas 2D';
  if(item.guide)engine='不适用';
  const identified=personal||row.engine||data.direct||transferable||(familyInfo&&!motion3d)||
    ['rb-click-spark','ac-vortex','rb-magnet','rb-border-glow'].includes(id);
  const webgl=item.guide||row.check==='unresolved'?null:engine==='WebGL'?true:identified?false:null;
  const gpu=engine==='WebGL'||engine==='WebGPU';
  const stack=own?'原项目':src==='tailwind'?'CSS':src==='embla'?'原生 JS':src==='motion'?
    [...new Set([/\/js-/.test(item.url)?'JavaScript':/\/vue-/.test(item.url)?'Vue':'React',...['React','JavaScript','Vue'].filter(t=>variants?.[t])])].join(' / '):react?'React':'待核实';
  const deps=[...new Set([...(react?['react']:[]),...(familyInfo?[familyInfo[1]]:[]),...(data.deps||[]),...(info.deps||[]),
    ...(['magic','ac','shadcn'].includes(src)&&transferable?['tailwindcss']:[])])];
  const title=item.name.toLowerCase();
  const pointer=data.pointer||info.pointer||/cursor|pointer|magnet|tilt|glare|spotlight|hover|mouse follow|鼠标|光标|指针|悬停/i.test(title+' '+(item.description||''));
  const hover=/magnet|tilt|glare|spotlight|hover|cursor|pointer|3d card|wobble/.test(title)||study==='tilt';
  const touch=data.touch||src==='embla';
  const trigger=info.trigger||(types.includes('drag')||src==='embla'?'拖动或滑动':
    types.includes('scroll')&&/scroll|parallax|sticky|视差/.test(title)?'滚动':
    types.includes('chart')?'悬停读数':
    types.includes('background')&&!hover&&pointer?'自动播放与指针互动':
    /click|spark button|ripple button|toggle|dialog|tap|触发/.test(title)||id==='magic-cool-mode'?'点击':
    hover||study==='symbol'?'悬停或移动指针':
    /button|tabs|accordion|toast|menu/.test(title)||types.includes('form')?'操作控件':
    pointer?'自动播放与指针互动':types.some(t=>['background','text','loading','hero'].includes(t))?'自动播放或入场':'按示例交互');
  const mobile=touch?'有触控处理':hover||info.pointer||study==='symbol'?'需触控替代':gpu?'需低端机降级':
    transferable&&!/hover/.test(title)||src==='sonner'||trigger.startsWith('自动播放')&&['DOM','SVG','Canvas 2D'].includes(engine)?'可无鼠标展示':'待实测';
  const cost=gpu||/hyperspeed|particle|shader|liquid ether|galaxy|3d globe|vortex/.test(title)?'高':
    (transferable&&!/aurora|blur|shimmer|shadow|marquee|gradient/.test(title))||study==='symbol'||src==='sonner'?'低':
    engine!=='待核实'?'中':'未知';
  const measured=reviewedLevel(row);
  const level=item.guide?'不适用':item.referenceKind?'参考':personal?.level||measured||(quiet.test(id)?'轻微':vivid.test(id)?'突出':clear.test(id)?'明显':
    data.change?['','轻微','明显','突出'][data.change]:'待评估');
  const result={engine,webgl,cssOnly:transferable,stack,deps,cost,mobile,trigger,appearance:appearance[id],
    reduced:data.reduced?'有减弱动效处理':'待核实',
    basis:personal?'本机原创源码':checks[row.check]||(data.engine&&data.direct?'组件源码':familyInfo&&!motion3d?'库与示例类型':transferable?'CSS 动画规则':own?'本机原创':'部分信息待核实'),
    level,levelBasis:item.guide?'入门文档':item.referenceKind?'独立参考':personal?'本机原创预览帧变化':measured?measures[row.measure]:
      quiet.test(id)||vivid.test(id)||clear.test(id)?'视觉特征':data.change?'预览帧变化':'缺少测量'};
  cache.set(item,result);
  return result;
}
