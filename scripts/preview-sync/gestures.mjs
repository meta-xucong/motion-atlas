import {sampleGestures} from './samples.mjs';
import {pairs} from './pairs.mjs';
// Drive only known, isolated component demos. Never interact with arbitrary pages.
const actions={
  'rb-click-spark':'spark','tailwind-transition-all':'automatic',
  'au-backgrounds-gradient':'gradient','au-backgrounds-hexagon':'sweep',
  'au-icon-hugeicons-wifi-zero':'pulse','au-icon-lucide-wifi-zero':'pulse',
  'au-icon-lucide-signal-zero':'pulse','au-icon-lucide-battery-low':'pulse',
  'au-primitives-animate-ui-bottom-navigation':'navigation',
  'au-primitives-animate-ui-button':'press','au-primitives-animate-ui-click':'spark',
  'au-primitives-animate-ui-fade':'replay','au-primitives-animate-ui-gradient-text':'gradient',
  'au-primitives-animate-ui-highlight':'highlight','au-primitives-animate-ui-icon-button':'press',
  'au-primitives-animate-ui-liquid-button':'hover','au-primitives-animate-ui-scroll-fade':'wheel',
  'au-primitives-animate-ui-scroll-progress':'wheel','au-primitives-animate-ui-sliding-text':'slide',
  'au-primitives-animate-ui-spring':'drag','au-primitives-animate-ui-theme-toggler':'theme',
  'recharts-area-responsive-container':'chart','recharts-composed-responsive-container':'chart',
  'recharts-pie-responsive-container':'enter','recharts-tiny-line-chart':'enter',
  'recharts-scatter-chart-performance':'point','recharts-scatter-chart-with-cells':'point',
  'recharts-sunburst-chart-example':'sector','recharts-sunburst-chart-theme-colors':'sector',
  'magic-animated-beam':'automatic','magic-border-beam':'automatic',
  'magic-confetti':'hover','magic-cool-mode':'particles','magic-dock':'dock',
  'magic-dot-pattern':'automatic','magic-dotted-map':'automatic','magic-highlighter':'enter',
  'magic-icon-cloud':'sweep','magic-interactive-grid-pattern':'sweep','magic-kinetic-text':'kinetic',
  'magic-light-rays':'rays','magic-neon-gradient-card':'automatic','magic-pointer':'sweep',
  'magic-progressive-blur':'wheel','magic-rainbow-button':'automatic','magic-ripple':'automatic',
  'magic-scroll-progress':'wheel','magic-smooth-cursor':'sweep','magic-text-reveal':'wheel'
};
const primitives={
  'context-menu':'context','dropdown-menu':'menu','menubar':'menu','pagination':'pagination',
  'progress':'enter','radio-group':'radio','slider':'slider','switch':'switch','toggle':'toggle','toggle-group':'toggle-group'
};
function recoveryAction(id){
  const match=id.match(/^au-primitives-(base-ui|radix-ui|react-aria)-(.+)$/);
  if(!match)return actions[id];
  // The other library variants of these controls already play in the live preview.
  if(match[1]!=='radix-ui'&&['dropdown-menu','menubar','switch'].includes(match[2]))return;
  return primitives[match[2]];
}
export const recoveryPages=new Set(['magic-android','magic-iphone','magic-avatar-circles','magic-code-comparison']);
// Keep --recovery scoped to the original 77 cases as new gestures are added.
export const isRecovery=id=>Boolean(recoveryAction(id)||recoveryPages.has(id));
// These need a longer observation window, a precise hover target or a
// high-resolution recording. Keep the original recovery group stable.
const extra=new Map([
  ['au-icon-lucide-headphones','pulse'],['ac-moving-line','wheel'],
  ['ac-labs-fey-cards','sweep'],['ac-labs-gooey-dropdown','menu'],
  ['ac-labs-interface-crafts-cards','menu'],['ac-labs-svg-path-morphing','play'],
  ['ac-labs-gta-vi-poster','enter'],['ac-labs-wispr-flow-text-animation','replay'],
  ['shadcn-toast','menu'],['shadcn-skeleton','automatic'],
  ['cu-security-checkpoint','enter'],['cu-stripe-bg-guides','automatic'],
  ['au-primitives-radix-ui-navigation-menu','menu'],
  ['au-primitives-base-ui-preview-link-card','preview-link'],
  ['au-primitives-radix-ui-preview-link-card','preview-link'],
  ['au-primitives-react-aria-preview-link-card','preview-link'],
  ['au-primitives-react-aria-switch','switch'],
  ['au-primitives-animate-ui-highlight-text','replay'],
  ['magic-animated-grid-pattern','automatic'],['magic-warp-background','automatic'],
  ['tailwind-transition-colors','automatic'],['tailwind-transition-opacity','automatic']
]);
export const actionFor=id=>pairs.get(id)?.action||sampleGestures.get(id)||extra.get(id)||recoveryAction(id);
// Crop around small controls before scaling. Never substitute a different animation.
export function framing(id,size){
  const [width,height]=size;
  const action=actionFor(id);
  const pair=({
    pulse:[206,164],press:[206,142],slide:[356,206],highlight:[368,156],theme:[242,166],
    radio:[230,156],slider:[400,156],switch:[232,136],toggle:[222,136],
    'toggle-group':id.includes('react-aria')?[230,212]:[220,134],pagination:[398,140],gradient:id.includes('text')?[362,168]:size,
    particles:[540,370]
  })[action]||({
    'magic-rainbow-button':[306,162],'magic-animated-beam':[494,286],
    'magic-border-beam':[468,390],'magic-kinetic-text':[648,280],
    'magic-highlighter':[740,216],'magic-neon-gradient-card':[514,338],
    'au-primitives-animate-ui-liquid-button':[256,150],
    'au-primitives-animate-ui-fade':[408,244]
  })[id]||(/-ui-progress$/.test(id)?[418,100]:size);
  return {x:Math.floor((width-pair[0])/2),y:Math.floor((height-pair[1])/2),width:pair[0],height:pair[1]};
}
export async function perform(frame,page,action,size){
  const [w,h]=size,cx=w/2,cy=h/2;
  const id=frame.url().split('#').at(-1);
  const radix=id.includes('radix-ui-'),aria=id.includes('react-aria-');
  const mouse=page.mouse;
  const targets=await frame.evaluate(action=>{
    const coords=(el,x=.5,y=.5)=>{const b=el.getBoundingClientRect();return [b.x+b.width*x,b.y+b.height*y]};
    const find=sel=>[...document.querySelectorAll('main '+sel)].filter(e=>e.getBoundingClientRect().width>2);
    const center=([x,y])=>x>14&&y>14&&x<innerWidth-14&&y<innerHeight-14;
    if(action==='point'||action==='sector'){
      const samples=[];
      const sel=action==='point'?'.recharts-scatter-symbol path, main .recharts-scatter-symbols path, main .recharts-scatter-symbol, main .recharts-scatter circle':'.recharts-sector';
      for(const el of find(sel)){
        const b=el.getBoundingClientRect();
        for(const p of [[.5,.5],[.25,.33],[.7,.7],[.5,.22],[.83,.4],[.25,.72],[.43,.8],[.1,.5]]){
          const pt=coords(el,...p),hit=document.elementFromPoint(...pt);
          if(!center(pt)||!hit||!el.contains(hit)||b.height<1)continue;
          if(!samples.some(v=>Math.hypot(v[0]-pt[0],v[1]-pt[1])<50))samples.push(pt);
          break;
        }
        if(samples.length>=12)break;
      }
      return samples;
    }
    const selectors={trigger:'[role=button],main button',dialog:'button',input:'input',label:'label',tweet:'[data-post] a',pagination:'a',radio:'[role=radio],main label',menu:'button',navigation:'button',highlight:'button',replay:'button',
    'toggle-group':'button',slider:'[data-slot=slider-thumb]',switch:'[role=switch]',dock:'[role=toolbar] a, main a, main button',slide:'[data-slot=sliding-text], main .cursor-pointer',context:'[role=button], main > div'};
    if(action==='dock'&&document.querySelector('main[data-id=mp-dock]'))return find('[role=toolbar] [role=button]').map(el=>coords(el));
    if(action==='preview-link')return find('p .underline').map(el=>coords(el)).filter(center);
    return selectors[action]?find(selectors[action]).map(el=>coords(el)).filter(center):[];
  },action);
  const go=(point,click=false)=>{if(!point)throw Error('找不到交互目标 '+action);return click?mouse.click(...point):mouse.move(...point)};
  return async i=>{
    const t=Math.min(1,Math.max(0,(i-3)/26));
    const two=i===4||i===20;
    if(action==='boost'){
      if(i===3){await mouse.move(cx,cy);await mouse.down()}
      if(i>3&&i<23)await mouse.move(cx+w*.18*Math.sin(t*6),cy);
      if(i===23)await mouse.up();
    }
    if(action==='across')await mouse.move(cx-w*.34*Math.cos(2*Math.PI*t),cy+Math.sin(7*t)*10);
    if(action==='glass'&&two)await mouse.click(cx,cy);
    if(action==='trigger'&&two)await go(targets[0],true);
    if(action==='dialog'&&i===4)await go(targets[0],true);
    if(action==='dialog'&&i===23)await frame.locator('[role=dialog] button').click();
    if(action==='input'||action==='label'){
      if(i===4)await go(targets[0],true);
      if(i===7&&!await frame.locator('input:focus').count())throw Error('表单未获得焦点');
      if(i>=8&&i<14)await page.keyboard.insertText('Studio'[i-8]);
      if(action==='input'&&i>=14&&i<=24)await mouse.move(cx+(i-19)*28,cy-26);
      if(i===25)await mouse.click(12,12);
    }
    if(action==='tweet'&&two){
      const strip=frame.locator('[data-post] .snap-x');
      await strip.hover();
      await mouse.wheel(i===4?410:-410,0);
    }
    if(action==='tweet'&&i===15&&!await frame.locator('[data-post] .snap-x').evaluate(el=>el.scrollLeft>0))
      throw Error('卡片图片未滚动');
    if(action==='media'&&i===16&&!await frame.locator('video').evaluate(v=>v.videoWidth>0&&v.currentTime>0&&!v.paused))throw Error('组件视频未播放');
    if(id==='cu-bg-media'&&(i===19||i===25)){
      const paused=i===19;
      await frame.locator(paused?'[aria-label="Pause video"]':'[aria-label="Play video"]').click();
      if(await frame.locator('video').evaluate(v=>v.paused)!==paused)throw Error('播放控件未响应');
    }
    if(action==='spark'&&(two||i===12))await mouse.click(cx+(i===12?1:-1)*(i===4?0:w*.09),cy-(i===12?h*.1:0));
    if(action==='press'){
      if(two){await mouse.move(cx,cy);await mouse.down()}
      if(i===11||i===27){await mouse.up();await mouse.move(0,0)}
    }
    if(action==='particles'){
      if(i===3){await mouse.move(cx,cy);await mouse.down()}
      if(i>3&&i<24)await mouse.move(cx+24*Math.sin(i*.36),cy);
      if(i===18&&!await frame.locator('#_coolMode_effect svg').count())throw Error('未触发按住按钮的粒子效果');
      if(i===24){await mouse.up();await mouse.move(0,0)}
    }
    if(action==='theme'&&two)await mouse.click(cx,cy);
    if(action==='hover'||action==='slide'){
      if(two)await go(action==='slide'?targets[0]:[cx,cy]);
      if(i===14||i===30)await mouse.move(2,2);
    }
    if(action==='replay'&&two)await go(targets.at(-1),true);
    if(action==='play'&&i===3){
      const play=frame.locator('button[aria-label="Play"]');
      if(await play.count())await play.click({timeout:1300});
    }
    if(action==='preview-link'){
      // React Aria checks the current input modality on pointer entry.
      if(i===1)await mouse.move(42,54,{steps:3});
      if(i===3)await go(targets[0]);
      if(i===22&&!await frame.locator('img').evaluateAll(imgs=>imgs.some(img=>img.naturalWidth>0&&img.getBoundingClientRect().width>30)))
        throw Error('链接预览未弹出或配图未载入');
      if(i===27)await mouse.move(2,2);
    }
    if(action==='navigation'&&two)await go(targets[i===4?1:2],true);
    if(action==='highlight'&&[4,14,23].includes(i))await go(targets[i===4?1:i===14?2:0],true);
    if(action==='wheel'&&i>=3&&i<=30){await mouse.move(cx,cy);await mouse.wheel(0,(i<18?1:-1)*Math.round(h*.096))}
    if(action==='drag'||action==='slider'){
      const start=action==='slider'?targets[0]||[cx+80,cy]:[cx,cy];
      if(i===3){await go(start);await mouse.down()}
      const dx=radix?-115*Math.sin(t*Math.PI*2)*.65-50:aria?-225*t:-190*Math.sin((i-3)*.116);
      if(i>3&&i<23)await mouse.move(start[0]+(action==='slider'?dx:131*Math.sin((i-3)*.116)),start[1]+(action==='drag'?82*Math.cos((i-4)*.21):0));
      if(i===23)await mouse.up();
    }
    if(action==='context'&&i===4)await mouse.click(cx+(radix?-86:aria?8:-32),targets[0]?.[1]||152,{button:'right'});
    if(action==='context'&&(radix||aria)&&i===12){
      const item=frame.locator('[role="menuitemcheckbox"]').nth(aria?1:0);
      if(await item.count())await item.click({timeout:1000});
    }
    if(action==='menu'&&i===4)await go(targets[0],true);
    if(action==='menu'&&targets.length>1&&i===14)await go(targets[1]);
    if((action==='context'||action==='menu')&&i===25)await mouse.click(6,6);
    if(action==='pagination'&&two)await go(targets[radix?0:aria?targets.length-1:i===4?4:2],true);
    if(action==='radio'&&two)await go(targets[radix?(i===4?targets.length-1:0):i===4?0:targets.length-1],true);
    if(action==='toggle-group'&&two){await go(i===4?targets[0]:targets.at(-1),true);await mouse.move(0,0)}
    if(action==='switch'&&two)await go(targets[0],true);
    if(action==='toggle'&&two)await mouse.click(cx,cy);
    if(action==='chart')await mouse.move(w*(.2+.6*t),h*.43);
    if((action==='point'||action==='sector')&&[4,12,21,28].includes(i))await go(targets[Math.floor((i-4)/8)%targets.length]);
    if(action==='sweep'||action==='kinetic'||action==='dock'){
      const amp=action==='dock'?.215:action==='kinetic'?.245:.37;
      const y=action==='dock'?targets[0]?.[1]||h*.63:cy+(action==='kinetic'?0:Math.sin(7*t)*h*.25);
      await mouse.move(cx-amp*w*Math.cos(2*Math.PI*t),y);
    }
  };
}
