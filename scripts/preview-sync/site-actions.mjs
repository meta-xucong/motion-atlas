// Curated public demo gestures. Positions are relative to the actual mounted
// stage, not the document. Never submit a form, grant device access or navigate.
import {demoAction,demoGesture,focusArea} from './demo-actions.mjs';
const actions=new Map([
  ['dnd-draggable-popup-example','drag-popup'],
  ['ac-sidebar','sidebar'],['ac-tooltip-card','tooltip'],
  ['ac-background-ripple-effect','ripple'],
  ['ac-keyboard','keys'],['cu-apple-keyboard','press-keys'],
  ['cu-copy-button','copy-hover'],['cu-organic-button','button-hover'],
  ['cu-marketing-feature-code','copy-hover'],['shadcn-ai-chat','chat-demo'],
  ['cu-texture-card','fields'],['cu-texture-button','texture-hover'],
  ['cu-prompt-composer','compose'],['cu-halo-search','search'],
  ['cu-halo-tabs','tab'],
  ['cu-expandable-screen','expand'],['cu-expandable','expand-card'],
  ['cu-family-button','family'],['cu-bg-image-texture','pattern'],
  ['cu-color-picker','color'],['cu-fluted-glass','glass'],
  ['cu-feature-sticky-section','details'],['cu-edge-blur','edge'],
  ['cu-pixel-heading-word','pixel'],['cu-pixel-paragraph-words','pixel'],
  ['cu-pixel-paragraph-words-inverse','pixel'],['cu-bg-media','video'],
  ['ac-block-keyboard-illustration','illustration'],['ac-block-expandable-card-on-click','tiles'],
  ['ac-block-frequently-asked-questions-with-accordion','faq'],
  ['ac-block-simple-faqs-with-background','faq'],
  ['ac-block-hero-with-fluid-gradient-and-planner','planner'],
  ['ac-block-dither-features','dither'],['ac-block-features-with-accordion-and-image','feature'],
  ['ac-block-features-with-stacked-isometric-boxes','layers'],
  ['ac-block-footer-with-big-text','footer'],
  ['ac-block-testimonials-photo-carousel','next'],['ac-block-testimonials-photo-carousel-tall','next'],
  ['ac-block-login-signup-minimal','fields'],['ac-block-login-with-socials-and-email','fields'],
  ['ac-block-simple-login-with-grid-lines','fields'],
  ['ac-block-premium-auth-split','fields'],['ac-block-registration-form-with-images','fields'],
  ['ac-block-signup-with-guide-lines','fields'],['ac-block-simple-centered-contact-form','fields'],
  ['ac-block-contact-with-dither-image','fields'],
  ['motion-components-mask-wipe','motion-tabs'],['motion-components-page-curtain','motion-tabs'],
  ['motion-components-parallax-layers','motion-scroll'],['motion-components-scroll-spotlight','motion-scroll'],
  ['motion-components-overlay','demo-dialog'],['motion-components-sheet','demo-dialog'],
  ['shadcn-chart-pie-donut','polar'],
  ['shadcn-button','focus-control'],['shadcn-button-group','focus-control'],
  ['shadcn-field','fields'],['shadcn-input','focus-control'],['shadcn-hover-card','hover-card'],
  ['shadcn-tabs','tab'],['shadcn-toggle-group','tab'],['shadcn-form','fields'],
  ['shadcn-item','focus-control'],['shadcn-table','rows'],['shadcn-pagination','focus-control'],
  ['shadcn-dialog','dialog'],['shadcn-native-select','select'],['shadcn-resizable','resize'],
  ['shadcn-questionnaire','choice'],['shadcn-ai-model-selector','model'],
  ['shadcn-ai-confirmation','focus-control'],['shadcn-ai-file-tree','disclose']
]);
export const siteAction=id=>demoAction(id)||actions.get(id)||
  (/^shadcn-(login|signup)-\d+$/.test(id)?'fields':
   /^shadcn-chart-rad(ar|ial)-/.test(id)?'polar':
   /^shadcn-ai-(plan|queue|reasoning|sources|subagent|test-results|tool)$/.test(id)?'disclose':undefined);
export const useGraphics=id=>id.startsWith('motion-vgpu-')||id==='ac-interactions-gooey-waitlist'||/^cu-(ai-blob-warp|hero-|halo-|prompt-composer|bg-media)/.test(id)||
  /^ac-.*(shader|dither|scales|ascii-art|chromatic-image|vortex|canvas|3d-globe|background-boxes|wavy-background|glowing-effect|background-cubes-grid|bento-grid)/.test(id);

// Large demo galleries often have controls in the first section, well above
// the centre of the full page. Keep controls and what they change together.
export async function galleryArea(stage,id){
  if(demoAction(id))return focusArea(stage,demoAction(id));
  const hero=/^cu-hero-(color-panels|dithering|heatmap|liquid-metal|static-radial-gradient)$/.test(id);
  const top=/^cu-(color-picker|bg-image-texture|expandable|feature-sticky-section|dither-image|gradient-heading)$/.test(id);
  const corner=id==='cu-family-button';
  const ring=/^ld-(voice-ring|voice-position|mood-recognition)$/.test(id);
  const bento=id==='ac-block-bento-grid'||id==='ac-feature-sections-free';
  if(!hero&&!top&&!corner&&!ring&&!bento)return;
  return stage.evaluate((el,{corner,ring,hero,bento})=>{
    const r=el.getBoundingClientRect();
    const width=corner?398:r.width;
    const height=corner?318:Math.min(r.height,hero?720:ring?620:700);
    const offset=corner?r.height-height:bento?Math.max(0,r.height-height-105):0;
    window.scrollBy({top:r.top+offset+height/2-innerHeight/2,behavior:'instant'});
    const b=el.getBoundingClientRect();
    return {x:corner?b.right-width:b.x,y:b.top+offset,width,height};
  },{corner,ring,hero,bento});
}
export async function publicGesture(page,stage,id,clip){
  const action=siteAction(id);
  if(!action)return;
  if(action==='ripple'){
    // The default neutral fill varies by only a few levels after WebM
    // compression. Use the component's palette variables, preserving its
    // actual click handler, mask, ripple keyframes, timing and grid.
    await stage.locator('[class*="--cell-border-color:"]').first().evaluate(el=>{
      el.style.setProperty('--cell-fill-color','#344967');
      el.style.setProperty('--cell-border-color','#8abaff');
      el.style.setProperty('--cell-shadow-color','#2e5481');
    });
  }
  const selectors={
    'drag-popup':'button',footer:'a',ripple:'.cell',
    sidebar:'a',tooltip:'strong,b,.font-bold', 'copy-hover':'button',
    'button-hover':'a', 'texture-hover':'button',tab:'button','press-keys':'button',
    search:'input',compose:'textarea',pixel:'textarea,input[type=text],input:not([type])',
    'expand-card':'[role=button]',expand:'div.cursor-pointer',family:'div.cursor-pointer',
    pattern:'button',color:'button',glass:'button',details:'button',
    layers:'div.cursor-pointer',tiles:'div.cursor-pointer',faq:'div.cursor-pointer',planner:'button',dither:'button',
    feature:'button',next:'button',fields:'input:not([type=hidden]),textarea,button',
    'motion-tabs':'button','hover-card':'[data-slot=hover-card-trigger],a,button',
    rows:'tbody tr',disclose:'button'
  };
  const targets=await stage.evaluate((el,{sel,b})=>{
    if(!sel)return [];
    return Array.from(el.querySelectorAll(sel)).flatMap(n=>{
      const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      if(!r.width||!r.height||x<b.x||x>b.x+b.width||y<b.y||y>b.y+b.height||n.matches(':disabled'))return [];
      return [{x,y,text:(n.innerText||n.getAttribute('aria-label')||'').trim().slice(0,65)}];
    });
  },{sel:selectors[action],b:clip});
  const pt=(a,b)=>({x:clip.x+clip.width*a,y:clip.y+clip.height*b});
  const move=p=>page.mouse.move(p.x,p.y);
  const click=async p=>{
    if(!p)throw Error('找不到案例控件 '+action);
    const valid=await stage.evaluate((el,{x,y})=>{
      const target=document.elementFromPoint(x,y);
      return !!target&&el.contains(target)&&!target.closest('a,form,input[type=file],[disabled]');
    },p);
    if(!valid)throw Error('控件未就绪或超出演示区域');
    await page.mouse.click(p.x,p.y);
  };
  const text=re=>targets.find(t=>re.test(t.text));
  if(demoAction(id))return demoGesture(page,stage,action,clip,click);
  const polar=action==='polar'?await stage.locator('svg.recharts-surface').first().boundingBox():null;
  const handle=action==='resize'?await stage.locator('[data-slot=resizable-handle],[role=separator]').first().boundingBox():null;
  // These standalone documentation buttons open example dialogs. Disable
  // networking for the gesture and dismiss with Escape, never confirm.
  if(action==='demo-dialog'){
    if(page.url()!=='https://examples.motion.dev/ui/components/'+id.slice('motion-components-'.length)+'?chrome=hidden')
      throw Error('演示地址已改变');
    await page.context().setOffline(true);
  }
  if(action==='video'){
    const video=stage.locator('video').first();
    await video.evaluate(v=>{v.muted=true;v.preload='auto';v.pause()});
    const node=await video.elementHandle();
    await page.waitForFunction(v=>v.error||v.videoWidth>0&&v.readyState>=2&&v.buffered.length&&
      v.buffered.start(0)<.1&&v.buffered.end(0)>=Math.min(6,v.duration-.05),node,{timeout:330000});
    await video.evaluate(async v=>{if(v.error)throw Error('无法解码官网视频');v.currentTime=0;await v.play()});
    await page.waitForFunction(v=>!v.paused&&v.currentTime>0,node,{timeout:8000});
  }
  let origin;
  return async i=>{
    if(action==='footer'){
      if(i>=3&&i<27&&(i-3)%6===0)await move(targets[(i-3)/6]||pt(.05,.21));
      if(i===28)await move(pt(.57,.94));
    }
    if(action==='drag-popup'){
      if(i===3)await click(text(/^Toggle popup$/i));
      if(i===9){
        const button=stage.locator('button[aria-roledescription=draggable]').filter({hasText:'Drag me'}).first();
        const b=await button.boundingBox({timeout:3000});
        if(!b||!await button.evaluate(el=>!el.closest('a,form,[disabled]')))throw Error('未找到可拖拽按钮');
        origin={x:b.x+b.width/2,y:b.y+b.height/2};
        await move(origin);await page.mouse.down();
      }
      if(i>9&&i<27)await move({x:origin.x+(i-9)*12,y:origin.y+Math.sin((i-9)/17*Math.PI)*64});
      if(i===27)await page.mouse.up();
    }
    if(action==='keys'){
      const key=['a','s','d','f','g','h'][Math.floor((i-3)/5)];
      if(key&&(i-3)%5===0)await page.keyboard.down(key);
      if(key&&(i-3)%5===3)await page.keyboard.up(key);
    }
    if(action==='illustration'&&i>=4&&i<28){
      await move(pt(.31+(i-4)*.016,.5+Math.sin(i*.35)*.09));
    }
    if(action==='press-keys'&&i>=3&&i<43){
      const key=text(new RegExp('^'+['A','S','D','F','G'][Math.floor((i-3)/8)]+'$','i'));
      if(!key)throw Error('演示键盘未就绪');
      if((i-3)%8===0){await move(key);await page.mouse.down()}
      if((i-3)%8===5)await page.mouse.up();
    }
    if(action==='ripple'&&[4,14,23].includes(i)){
      // Only the grid above the heading accepts a click.
      const desired=pt(i===4?.32:i===14?.71:.5,.11);
      if(!targets.length)throw Error('未找到官网涟漪网格');
      const p=targets.reduce((p,t)=>Math.hypot(t.x-desired.x,t.y-desired.y)<Math.hypot(p.x-desired.x,p.y-desired.y)?t:p);
      await move(p);await click(p);
      if(i===4)await page.waitForFunction(el=>el.getAnimations({subtree:true}).some(a=>a.animationName==='cell-ripple'),
        await stage.elementHandle(),{timeout:1500});
    }
    if(action==='chat-demo'&&i===5){
      const input=stage.locator('textarea:visible,[contenteditable=true]:visible').first();
      await page.context().setOffline(true);
      await input.fill('');
      await input.pressSequentially('Add a dark mode toggle',{delay:24});
    }
    if(polar&&i>=3&&i<31){
      const angle=(i-3)/27*Math.PI*2-Math.PI/2;
      const radius=Math.min(polar.width,polar.height)*(.18+.13*Math.sin(angle*2)**2);
      await page.mouse.move(polar.x+polar.width/2+Math.cos(angle)*radius,polar.y+polar.height/2+Math.sin(angle)*radius);
    }
    if(handle){
      const cx=handle.x+handle.width/2,cy=handle.y+handle.height/2;
      if(i===4){await page.mouse.move(cx,cy);await page.mouse.down()}
      if(i>4&&i<26)await page.mouse.move(cx+Math.sin((i-4)/22*Math.PI*2)*83,cy);
      if(i===26)await page.mouse.up();
    }
    if(action==='select'&&(i===4||i===18)){
      const select=stage.locator('select:not([disabled])').first();
      await select.selectOption({index:i===4?1:2});
    }
    if(action==='dialog'||action==='model'||action==='choice'){
      if(i===5){
        const selector=action==='dialog'?'button[type=button]':action==='model'?'[data-slot=dropdown-menu-trigger]':'[data-slot=questionnaire-choice-input]';
        const el=stage.locator(selector).filter({visible:true}).first();
        if(action!=='dialog'||(await el.innerText()).trim()==='Open Dialog')await el.click({timeout:2200});
      }
      if(i===25)await page.keyboard.press('Escape');
    }
    if(action==='disclose'&&i===6)await click(text(/^Used \d+ sources/i)||text(/^Replay$/i)||targets[0]);
    if((action==='focus-control'||id==='shadcn-toggle-group')&&[5,13,22,29].includes(i)){
      // Keyboard focus exposes the official focus-visible ring. Never type,
      // activate a link, submit an API key, or confirm a message.
      await page.keyboard.press('Shift');
      await stage.evaluate((el,i)=>{
        const items=[...el.querySelectorAll('button:not(:disabled),input:not([type=hidden]),a[href]')].filter(n=>n.getBoundingClientRect().width);
        if(i===29){if(el.contains(document.activeElement))document.activeElement.blur();return}
        items[(i===5?0:i===13?1:2)%Math.max(1,items.length)]?.focus({preventScroll:true});
      },i);
    }
    if(action==='rows'&&targets.length&&[4,11,18,25].includes(i))
      await move(targets[Math.min((i-4)/7,targets.length-1)]);
    if(action==='edge'&&i===3){
      const point=await stage.evaluate(el=>{
        const n=[el,...el.querySelectorAll('*')].find(e=>e.clientHeight>70&&e.scrollHeight-e.clientHeight>30&&/auto|scroll/.test(getComputedStyle(e).overflowY));
        const b=n?.getBoundingClientRect();
        return b&&[b.x+b.width/2,b.y+b.height/2];
      });
      if(point)await page.mouse.move(...point);
    }
    if(action==='edge'&&i>=5&&i<42)await page.mouse.wheel(0,i<23?25:-25);
    if(['compose','search','pixel'].includes(action)&&i===4){
      const input=stage.locator(selectors[action]).filter({visible:true}).first();
      if(!await input.evaluate(n=>!['password','file','email','tel'].includes(n.type)))throw Error('输入框不适用');
      await input.fill('');
      await input.pressSequentially('Motion Atlas',{delay:26});
      if(action==='search')await input.press('Enter');
    }
    if(['sidebar','tooltip','copy-hover','button-hover','texture-hover','hover-card'].includes(action)){
      if(i===4||i===17){
        const fallback=action==='sidebar'?pt(.052,.31):action==='tooltip'?pt(.51,.18):pt(.48,.5);
        await move(targets[i===4?0:1]||targets[0]||fallback);
      }
      if(i===28)await page.mouse.move(2,2);
    }
    if(action==='tab'&&[5,17,29].includes(i))await click(targets[i===5?1:i===17?2:0]);
    if(action==='expand'&&i===5)await click(text(/get early access/i)||pt(.5,.64));
    if(action==='expand-card'&&i===5)await click(targets[0]);
    if(action==='family'&&(i===5||i===32))await click(targets[0]||pt(.88,.86));
    if(action==='pattern'&&[4,19,33].includes(i))await click(targets[i===4?1:i===19?2:0]);
    if(action==='color'&&i===4)await click(text(/^Generate/i));
    if(action==='glass'&&i===5)await click(text(/^Mountains/i));
    if(action==='details'&&i===5)await click(text(/^Details/i));
    if(action==='tiles'&&i===5)await click(targets[0]);
    if(action==='faq'&&i===5)await click(targets[1]||targets[0]);
    if(action==='next'&&i===5)await click(text(/^Show next/i));
    if(action==='feature'&&i===5)await click(targets.find((t,k)=>k>2&&!/book|explore|buy|request|start/i.test(t.text)));
    if(action==='planner'&&i===5)await click(text(/^Guide/i));
    if(action==='dither'&&i===5)await click(text(/^Connected/i));
    if(action==='layers'&&i===5)await click(text(/^Smart Refactoring/i));
    if(action==='motion-tabs'&&i===4)await click(text(/^Funnels$/i));
    if(action==='motion-scroll'&&i>=3&&i<=29){
      if(i===3)await move(pt(.5,.5));
      await page.mouse.wheel(0,(i<18?1:-1)*(id.endsWith('layers')?47:19));
    }
    if(action==='demo-dialog'){
      if(i===5&&await stage.locator('button:visible').count()===1){
        const button=stage.locator('button:visible').first();
        const b=await button.boundingBox();
        if(b&&await button.evaluate(n=>!n.closest('a,form')))await click({x:b.x+b.width/2,y:b.y+b.height/2});
      }
      if(i===24)await page.keyboard.press('Escape');
    }
    // Public form showcases: only focus visible fields. Never fill or submit.
    if(action==='fields'&&(i===4||i===16||i===26)){
      const inputs=stage.locator('input:not([type=hidden]):not([type=file]):not([type=password]),textarea').filter({visible:true});
      const n=await inputs.count();
      if(n&&i!==26)await inputs.nth(i===4?0:n-1).evaluate(el=>el.focus({preventScroll:true}));
      else await stage.evaluate(el=>{if(el.contains(document.activeElement))document.activeElement.blur()});
      if(targets.length)await move(targets[i===4?0:i===16?targets.length-1:Math.floor(targets.length/2)]);
    }
  };
}
