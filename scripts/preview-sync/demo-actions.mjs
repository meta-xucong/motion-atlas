// These public demos need a specific control, a stable crop, or a scrollable
// viewport. Keep this list separate from the library-wide gesture heuristics.
const actions=new Map([
  ['ac-block-navbar-pill','pill-links'],
  ['ac-interactions-pixel-prompt-button','pixel-hover'],
  ['ac-interactions-paper-plane-send','plane-hover'],
  ['shadcn-message-scroller','message-scroll'],
  ['ac-block-background-with-lines','trail-hero'],
  ['ac-block-background-with-shooting-stars','trail-hero'],
  ['ac-block-faqs-with-dashed-lines','dashed-faq'],
  ['ac-dither-shader','dither'],
  ['ac-interactions-gooey-waitlist','waitlist'],
  ['motion-vgpu-colours','colours'],
  ['ac-shooting-stars','shooting-star'],
  ['ac-stars-background','star-field'],
  ['ac-block-hero-section-with-noise-background','noise-hero'],
  ['ac-block-hero-with-background-and-navbar','nav-hero'],
  ['ac-block-inline-icon-illustration','inline-icon'],
  ['ac-block-text-highlight-illustration','highlight'],
  ['ac-pixelated-canvas','pixel-canvas'],
  ['ac-floating-navbar','floating-nav'],
  ['ac-apple-cards-carousel','apple-carousel'],
  ['ac-block-features-with-sticky-scroll','sticky-panels'],
  ['ac-block-hero-section-with-tabs','hero-tabs'],
  ['cu-marketing-hero-analytics','analytics'],
  ['ac-macbook-scroll','macbook'],
  ['ac-block-multi-level-features-with-illustrations','feature-tour'],
  ['motion-components-sparkline','sparkline'],
  ['ac-link-preview','link-preview'],
  ['ac-notch','notch'],
  ['ac-stateful-button','stateful'],
  ['ac-block-navbar-with-children','navigation-menu'],
  ['ac-block-simple-navbar-with-hover-effects','navigation-links'],
  ['ac-block-ribbon-gradient-shader','ribbon'],
  ['ac-block-collapsible-sidebar','collapse-sidebar'],
  ['ac-block-stats-for-changelog','changelog'],
  ['cu-grid-beam','grid-beam'],
  ['motion-vgpu-camera','camera'],
  ['motion-components-scroll-zoom-reveal','zoom-reveal']
]);
export const demoAction=id=>actions.get(id);

// A fast image can finish before the gallery has attached its load handler.
// Decoding alone can leave a sharp file behind the site's loading blur.
// Replay only the missed load notification, never change source or styles.
export async function prepareCards(nodes){
  const cards=nodes.slice(0,3);
  if(cards.length<3)throw Error('轮播需三张图片');
  await Promise.all(cards.map(async image=>{
    image.loading='eager';
    await image.decode();
    if(!image.complete||image.naturalWidth<160||image.naturalHeight<120)
      throw Error('轮播原图未解码');
    if(image.classList.contains('blur-sm'))image.dispatchEvent(new Event('load'));
  }));
  const clear=image=>{
    const filter=image.ownerDocument.defaultView.getComputedStyle(image).filter;
    return image.isConnected&&image.complete&&image.naturalWidth>0&&
      !image.classList.contains('blur-sm')&&(filter==='none'||filter==='blur(0px)');
  };
  for(let n=0;n<30;n++){
    if(cards.every(clear))return;
    await new Promise(resolve=>setTimeout(resolve,75));
  }
  throw Error('轮播图仍处于加载模糊状态');
}
const entrances=['noise-hero','nav-hero','highlight'];
export const hasEntrance=id=>entrances.includes(demoAction(id));

// A last pass for unhandled, one-shot entrances. A loading placeholder,
// transition of the docs shell or a detached instance cannot be replayed.
export function recoverEntrance(node,clip){
  const pending=[];
  for(const a of window.__atlasEntrances||[]){
    const target=a.effect?.target;
    if(!target||!node.contains(target)||target===node||target.closest('[aria-busy="true"],[role="progressbar"],[class*="animate-pulse"]'))continue;
    const b=target.getBoundingClientRect();
    if(b.width<24||b.height<16||b.right<=clip.x||b.left>=clip.x+clip.width||b.bottom<=clip.y||b.top>=clip.y+clip.height)continue;
    const frames=a.effect.getKeyframes();
    if(!(a.effect.getTiming().duration>=120&&Number(frames.at(-1)?.opacity)>Number(frames[0]?.opacity)))continue;
    a.pause();
    a.currentTime=0;
    pending.push(a);
  }
  delete window.__atlasEntrances;
  return pending;
}

// These demos play their entrance during hydration and release it before
// the docs finish positioning. Keep the browser's original animation objects,
// including their keyframes, delay and easing, in the disposable page only.
export function observeEntrances(){
  const seen=window.__atlasEntrances=new Set();
  const end=performance.now()+45000;
  function collect(){
    for(const stage of document.querySelectorAll('.preview')){
      for(const a of stage.getAnimations({subtree:true})){
        if(a.constructor.name==='Animation'&&a.effect?.target&&a.effect.getTiming().iterations===1)seen.add(a);
      }
    }
    if(performance.now()<end&&window.__atlasEntrances)requestAnimationFrame(collect);
  }
  requestAnimationFrame(collect);
}

// A visible canvas may still be the browser's untouched 300 x 150 surface.
// Decoding this demo's source image changes both the buffer and the layout.
export function pixelCanvasReady(canvas){
  if(!canvas?.isConnected||!canvas.width||!canvas.height||canvas.width===300&&canvas.height===150)return false;
  const rect=canvas.getBoundingClientRect();
  return rect.width>=100&&rect.height>=100;
}

export async function waitForPixelCanvas(stage){
  const canvas=stage.locator('canvas:visible').first();
  const deadline=Date.now()+18000;
  let previous;
  while(Date.now()<deadline){
    if(await canvas.evaluate(pixelCanvasReady)){
      const b=await canvas.boundingBox();
      if(b&&previous&&Math.abs(b.width-previous.width)<1&&Math.abs(b.height-previous.height)<1)return;
      previous=b;
    }else previous=undefined;
    await stage.page().waitForTimeout(200);
  }
  throw Error('像素画布仍在等待原图解码');
}

export async function focusArea(stage,action){
  if(action==='dashed-faq'){
    // Keep the clicked rows in a fixed crop. The stage below them grows
    // when the answer opens, so its midpoint is not a stable reference.
    const first=stage.getByRole('button',{name:'What can AI agents automate?',exact:true});
    await first.evaluate(n=>window.scrollBy({top:n.getBoundingClientRect().top-275,behavior:'instant'}));
    await stage.page().waitForTimeout(380);
    const b=await first.boundingBox();
    if(!b||b.y<232||b.y>320)throw Error('FAQ 取景未稳定');
    return {x:b.x-42,y:b.y-110,width:b.width+84,height:500};
  }
  if(action==='dither'){
    const b=await stage.locator('canvas[aria-label="Dithered image"]').boundingBox();
    if(!b||b.width<260||b.height<150)throw Error('抖色示例未就绪');
    return {x:b.x-25,y:b.y-25,width:b.width+50,height:b.height+50};
  }
  if(action==='waitlist'){
    const b=await stage.getByRole('button',{name:'Join the waitlist',exact:true}).boundingBox();
    if(!b)throw Error('候补按钮未就绪');
    return {x:b.x+b.width/2-235,y:b.y+b.height/2-110,width:470,height:220};
  }
  if(action==='inline-icon'){
    const title=stage.locator('h2:has(> div > svg)').first();
    const b=await title.locator('..').boundingBox();
    if(!b||b.width<180||b.height<90)throw Error('内嵌图标示例尚未就绪');
    return {x:b.x-52,y:b.y-54,width:b.width+104,height:b.height+108};
  }
  if(action==='nav-hero'){
    // The fixed docs toolbar hides the navigation in a centered recording.
    const link=stage.getByRole('link',{name:'Features',exact:true}).first();
    await link.evaluate(n=>window.scrollBy({top:n.getBoundingClientRect().top-198,behavior:'instant'}));
    await stage.page().waitForTimeout(360);
    const b=await stage.boundingBox(),nav=await link.boundingBox();
    if(!b||!nav||nav.y<165||nav.y>235||!await link.evaluate(n=>{
      const r=n.getBoundingClientRect();
      return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }))throw Error('导航栏被遮挡');
    return {...b,y:nav.y-58,height:Math.min(b.height-20,stage.page().viewportSize().height-nav.y+48,b.width*.93)};
  }
  if(action==='floating-nav'){
    const b=await stage.boundingBox();
    return {...b,y:b.y+18,height:490};
  }
  if(action==='hero-tabs'){
    const bar=stage.getByRole('button',{name:'Portfolio',exact:true}).first();
    await bar.waitFor({state:'visible'});
    await bar.evaluate(n=>window.scrollBy({top:n.getBoundingClientRect().top-200,behavior:'instant'}));
    await stage.page().waitForTimeout(360);
    const b=await bar.boundingBox(),outer=await stage.boundingBox();
    if(!b||!outer)throw Error('标签栏尚未就绪');
    return {...outer,y:b.y-48,height:780};
  }
  if(action==='feature-tour'){
    // The docs center a 2,500px block in an overflow-hidden wrapper. Give
    // that wrapper a viewport so the demo's own sticky nav can track scroll.
    await stage.locator('#one-api').waitFor({state:'visible'});
    await stage.evaluate(node=>{
      node.style.display='block';
      node.style.height='770px';
      node.style.setProperty('overflow-y','auto','important');
      node.style.scrollbarWidth='none';
      node.scrollIntoView({block:'center',behavior:'instant'});
      node.scrollTop+=node.querySelector('#one-api').getBoundingClientRect().top-node.getBoundingClientRect().top-44;
    });
    await stage.page().waitForTimeout(500);
    const b=await stage.boundingBox();
    if(!b||b.height>780||b.height<700)throw Error('分层插图视口未就绪');
    return b;
  }
  if(action==='sparkline'){
    const chart=stage.locator('svg:has(path[stroke][d])').first();
    await chart.waitFor({state:'visible'});
    const b=await chart.boundingBox();
    if(!b||b.width<100||b.height<30)throw Error('折线图尚未就绪');
    return {x:b.x-54,y:b.y-80,width:b.width+108,height:b.height+156};
  }
  if(action==='stateful'){
    const b=await stage.getByRole('button',{name:'Send message',exact:true}).boundingBox();
    if(!b)throw Error('示例按钮不可见');
    return {x:b.x-100,y:b.y-92,width:b.width+200,height:b.height+184};
  }
  if(action==='grid-beam'){
    const grid=stage.locator('section').filter({hasText:'Composed'}).first();
    const b=await grid.boundingBox();
    if(!b)throw Error('网格光束示例尚未就绪');
    return {x:b.x-12,y:b.y-6,width:b.width+24,height:b.height+18};
  }
  if(action==='notch'){
    const bar=stage.getByRole('button',{name:/Background/}).first();
    const b=await bar.boundingBox();
    if(!b)throw Error('底部颜色选择器不可见');
    // Include the notch itself, which sits below a centered square crop.
    const outer=await stage.boundingBox();
    const h=Math.min(790,Math.floor(b.y+b.height+22-110));
    return {x:outer.x,y:b.y+b.height+22-h,width:outer.width,height:h};
  }
  if(action==='collapse-sidebar'||action==='ribbon'){
    const ribbon=action==='ribbon';
    const target=stage.locator(ribbon?'canvas':'[class~="group/sidebar-btn"]').first();
    await target.waitFor({state:'visible'});
    // The docs can scroll back to their header during hydration. Position the
    // actual shader or the top of the sidebar before the first recorded frame.
    for(let attempt=0;attempt<4;attempt++){
      await target.evaluate((node,shader)=>{
        const b=node.getBoundingClientRect();
        window.scrollBy({top:b.top-(shader?155:164),behavior:'instant'});
      },ribbon);
      await stage.page().waitForTimeout(410);
      const b=await target.boundingBox(),outer=await stage.boundingBox();
      if(b&&outer&&Math.abs(b.y-(ribbon?155:164))<16){
        return {x:outer.x,y:b.y-34,width:outer.width,height:Math.min(806,b.height+30)};
      }
    }
    throw Error('未能稳定定位演示主体');
  }
}

export async function demoGesture(page,stage,action,clip,click){
  const center=async node=>{
    const b=await node.boundingBox({timeout:3000});
    if(!b||!b.width||!b.height)throw Error('未找到可见演示控件 '+action);
    const x=b.x+b.width/2,y=b.y+b.height/2;
    if(x<clip.x||x>=clip.x+clip.width||y<clip.y||y>=clip.y+clip.height)throw Error('控件超出录制范围 '+action);
    return {x,y};
  };
  const move=async node=>{
    const {x,y}=await center(node);
    await page.mouse.move(x,y);
    // Link Preview follows pointermove relative to the hit anchor.
    await page.mouse.move(x+3,y,{steps:3});
  };
  const button=name=>stage.getByRole('button',{name,exact:true});
  if(action==='pill-links'){
    const labels=['Team','Projects','Calendar','Reports','Team'];
    const nav=stage.locator('nav');
    return async i=>{
      if(i>=4&&i<29&&(i-4)%5===0)await move(nav.getByRole('link',{name:labels[(i-4)/5],exact:true}));
    };
  }
  if(action==='plane-hover'||action==='pixel-hover'){
    // Hover only. Do not click a submit or clipboard button.
    const plane=action==='plane-hover';
    const target=plane?stage.locator('form button[type=submit]'):button('Generate & copy prompt');
    const {x,y}=await center(target);
    const width=(await target.boundingBox()).width;
    return async i=>{
      if(i===3||i===21)await page.mouse.move(x-width*.35,y);
      if(i>3&&i<16)await page.mouse.move(x+width*((i-4)/11-.5)*.8,y);
      if(i===16||i===30)await page.mouse.move(clip.x+20,clip.y+20);
    };
  }
  if(action==='message-scroll'){
    // The empty chat's reset tooltip can pass a pixel check. Use the site's
    // prefilled, read-only Scroll Status demo, never its message form.
    const list=stage.locator('[data-slot="message-scroller-viewport"]');
    const top=()=>list.evaluate(n=>n.scrollTop);
    await page.context().setOffline(true);
    const origin=await top();
    if(!await list.evaluate(n=>n.scrollHeight-n.clientHeight-n.scrollTop>=420))
      throw Error('消息列表没有足够的可滚动内容');
    await move(list);
    let end;
    return async i=>{
      if(i>=4&&i<18)await page.mouse.wheel(0,40);
      if(i===21){
        end=await top();
        if(end-origin<320)throw Error('消息列表未向下滚动');
      }
      if(i>=22&&i<31)await page.mouse.wheel(0,-40);
      if(i===33&&(!Number.isFinite(end)||end-(await top())<160))throw Error('消息列表未向上滚动');
    };
  }
  if(action==='trail-hero'){
    // The two block URLs share a hero. Follow the real one-pixel SVG
    // trail across the crop. A pulsing halo alone is not a visible pass.
    const svg=stage.locator('svg:has(rect[fill="url(#gradient)"])');
    await svg.evaluate(n=>{
      const ink=matchMedia('(prefers-color-scheme: dark)').matches?'#69caff':'#4633c4';
      n.style.filter='drop-shadow(0 0 .5px '+ink+') drop-shadow(0 0 1px '+ink+') drop-shadow(0 0 2px #8b5cf6)';
    });
    const meteor=svg.locator('rect[fill="url(#gradient)"]');
    let initial,moved=false;
    return async i=>{
      if(!i)await page.waitForFunction(b=>{
        const r=document.querySelector('.preview svg rect[fill="url(#gradient)"]')?.getBoundingClientRect();
        return r&&r.width>8&&r.left>b.x+90&&r.right<b.x+b.width-90&&r.top>b.y+90&&r.bottom<b.y+b.height-90;
      },clip,{timeout:25000});
      if(!moved){
        const b=await meteor.boundingBox({timeout:1500});
        if(b&&b.x>=clip.x&&b.y>=clip.y&&b.x+b.width<=clip.x+clip.width&&b.y+b.height<=clip.y+clip.height){
          initial??=b;
          moved=Math.hypot(b.x-initial.x,b.y-initial.y)>18;
        }
        if(i===25&&!moved)throw Error('未捕捉到首屏中的流星移动');
      }
    };
  }
  if(action==='dashed-faq'){
    const first=button('What can AI agents automate?');
    const after=button('Can agents make autonomous decisions?');
    const gap=async()=>(await after.boundingBox()).y-(await first.boundingBox()).y;
    const start=await gap();
    return async i=>{
      if(i===6)await click(await center(first));
      if(i===30&&await gap()<start+18)throw Error('FAQ 答案未展开');
    };
  }
  if(action==='waitlist'){
    const open=button('Join the waitlist');
    // Only the non-submit expander in this public demo may be clicked. The
    // newly revealed submit control is intentionally never activated.
    if(page.url()!=='https://ui.aceternity.com/interactions/gooey-waitlist'||
      !await open.evaluate(n=>n.type==='button'&&!n.closest('a')&&!n.disabled))
      throw Error('候补框展开按钮已改变');
    await page.waitForTimeout(1150);
    await page.context().setOffline(true);
    const input=stage.locator('input[type="email"]');
    return async i=>{
      if(i===3)await open.click();
      if(i===11)await input.waitFor({state:'visible'});
      if(i>=12&&i<=23)await input.pressSequentially('motion-atlas'[i-12]);
      if(i===28&&await input.inputValue()!=='motion-atlas')throw Error('候补框未展开或输入未生效');
    };
  }
  if(action==='dither'){
    // The first preview on this page is a still. Record the interactive
    // example's own canvas and exercise its real pattern and threshold controls.
    const canvas=stage.locator('canvas[aria-label="Dithered image"]');
    const slider=stage.locator('input[type=range][step="0.05"]');
    await button('Animate').click();
    await button('Animating').waitFor({state:'visible'});
    await page.waitForFunction(el=>{
      const ctx=el.getContext('2d');
      if(!ctx||!el.width||!el.height)return false;
      const data=ctx.getImageData(0,0,el.width,el.height).data;
      for(let i=3;i<data.length;i+=256)if(data[i]>128)return true;
      return false;
    },await canvas.elementHandle(),{timeout:16000});
    const initial=await slider.inputValue();
    return async i=>{
      if(i>=4&&i<10)await slider.press('ArrowRight');
      if(i===11&&await slider.inputValue()===initial)throw Error('抖色阈值未改变');
      if(i===13)await stage.locator('select').first().selectOption({label:'Noise'});
      if(i>=16&&i<23)await slider.press('ArrowLeft');
      if(i===24)await stage.locator('select').nth(1).selectOption({label:'Duotone'});
    };
  }
  if(action==='colours'){
    await stage.locator('canvas[aria-label*="cycling through hues"]').waitFor({state:'visible'});
    return async()=>{};
  }
  if(action==='inline-icon'){
    // This 20px icon moves for less than a second and then rests for
    // several seconds. Sync the first frame to its own next transform.
    const icon=stage.locator('h2 > div:has(> svg)').first();
    return async i=>{
      if(i!==0)return;
      await icon.evaluate(el=>new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>{observer.disconnect();reject(Error('未等到内嵌图标摆动'))},16000);
        const observer=new MutationObserver(()=>{
          if(!el.isConnected||!el.style.transform?.includes('rotate('))return;
          clearTimeout(timeout);
          observer.disconnect();
          resolve();
        });
        observer.observe(el,{attributes:true,attributeFilter:['style']});
      }));
    };
  }
  if(entrances.includes(action)){
    if(action==='noise-hero')await stage.locator('img:visible').first().evaluate(n=>n.decode());
    if(action==='nav-hero')await stage.locator('img:visible').last().evaluate(n=>n.decode());
    const replay=await stage.evaluateHandle((node,kind)=>{
      const animations=[...window.__atlasEntrances].filter(a=>a.effect?.target&&node.contains(a.effect.target));
      delete window.__atlasEntrances;
      const target=kind==='nav-hero'?[...node.querySelectorAll('img')].find(n=>n.naturalWidth&&n.clientWidth>300):
        node.querySelector(kind==='noise-hero'?'h2':'button');
      if(!target||!animations.some(a=>a.effect.target.contains(target)&&a.effect.getKeyframes().some(k=>'opacity' in k)))
        throw Error('未捕获官网入场动画');
      for(const a of animations){
        a.pause();
        a.currentTime=kind==='noise-hero'?85:0;
      }
      return animations;
    },action);
    return async i=>{
      if(i===1)await replay.evaluate(animations=>{for(const a of animations)a.play()});
      if(action==='nav-hero'&&[14,21,28].includes(i)){
        const link=name=>stage.getByRole('link',{name,exact:true}).first();
        await move(i===28?button('Try for free').first():link(i===14?'Features':'Pricing'));
      }
      if(action==='highlight'&&[13,19,25].includes(i))await move(button(i===13?'B':i===19?'I':'U').first());
      if(i===32)await replay.dispose();
    };
  }
  if(action==='shooting-star'||action==='star-field'){
    // The site combines both demos into one stage. Isolate the selected
    // original layer and title, and keep its fine strokes visible at card
    // size. The site's canvas and SVG still supply every animation frame.
    await stage.evaluate((node,trail)=>{
      const svg=node.querySelector('svg'),canvas=node.querySelector('canvas');
      const title=node.querySelectorAll('h2 > span');
      if(!svg||!canvas||title.length!==3||!title[0].textContent.includes('Shooting Star')||
          !title[2].textContent.includes('Star Background'))throw Error('星空演示图层尚未就绪');
      for(const part of [title[1],title[trail?2:0],trail?canvas:svg])part.style.display='none';
      const layer=trail?svg:canvas;
      layer.style.filter=trail?'brightness(1.5) drop-shadow(0 0 1px #8b5cf6) drop-shadow(0 0 3px #69caff)':
        'drop-shadow(0 0 .5px white) drop-shadow(0 0 1px white)';
    },action==='shooting-star');
    if(action==='star-field')return async()=>{};
    // A randomly generated trail can spend its entire lifetime outside the
    // clipped demo. Wait for a real, visible pass rather than an empty SVG.
    return async i=>{
      if(i!==0)return;
      await page.waitForFunction(b=>[...document.querySelectorAll('.preview svg rect')].some(n=>{
        const r=n.getBoundingClientRect();
        const x=r.x+r.width/2,y=r.y+r.height/2;
        return r.width>8&&x>b.x+65&&x<b.x+b.width-65&&y>b.y+65&&y<b.y+b.height-65&&Math.abs(y-b.y-b.height/2)>42;
      }),clip,{timeout:25000});
    };
  }
  if(action==='pixel-canvas'){
    const canvas=stage.locator('canvas:visible').first();
    const b=await canvas.boundingBox();
    if(!b||!await canvas.evaluate(pixelCanvasReady))throw Error('像素画布未就绪');
    await center(canvas);
    return async i=>{
      if(i<3||i>30)return;
      const t=(i-3)/27;
      await page.mouse.move(b.x+b.width*(.5-.36*Math.cos(2*Math.PI*t)),
        b.y+b.height*(.5+.24*Math.sin(4*Math.PI*t)));
    };
  }
  if(action==='floating-nav'){
    const link=stage.getByRole('link',{name:'About',exact:true}).first();
    await page.mouse.move(clip.x+clip.width/2,clip.y+clip.height*.65);
    const visible=()=>link.evaluate(n=>{
      for(let p=n;p;p=p.parentElement){
        const style=getComputedStyle(p);
        if(style.position==='fixed')return Number(style.opacity)>.8;
      }
      return false;
    });
    return async i=>{
      if(i>=3&&i<8)await page.mouse.wheel(0,16);
      if(i===12&&await visible())throw Error('浮动导航没有隐藏');
      if(i>=13&&i<18)await page.mouse.wheel(0,-16);
      if(i===25){
        if(!await visible())throw Error('回滚时浮动导航没有显示');
        await move(link);
      }
    };
  }
  if(action==='apple-carousel'){
    const card=stage.locator('button:has(img)').first();
    const image=card.locator('img').first();
    const cards=stage.locator('button:has(img) img');
    await cards.nth(2).waitFor({state:'attached'});
    await cards.evaluateAll(prepareCards);
    const initial=(await image.boundingBox()).x;
    await page.mouse.move(clip.x+clip.width*.48,clip.y+clip.height*.55);
    return async i=>{
      if(i>=4&&i<20)await page.mouse.wheel(25,0);
      if(i===30){
        if((await image.boundingBox()).x>initial-200)
          throw Error('横向滚动未切换卡片');
        await stage.locator('button:has(img)').nth(1).locator('img').first().evaluate(n=>n.decode());
      }
    };
  }
  if(action==='sticky-panels'){
    const images=stage.locator('img:visible');
    for(let i=0;i<3;i++)await images.nth(i).evaluate(n=>n.decode());
    await page.mouse.move(clip.x+clip.width/2,clip.y+clip.height/2);
    await page.mouse.wheel(0,-630);
    await page.waitForTimeout(480);
    const transform=()=>images.first().evaluate(n=>getComputedStyle(n.parentElement.parentElement).transform);
    const first=await transform();
    return async i=>{
      if(i>=6&&i<48)await page.mouse.wheel(0,30);
      if(i===54&&first===await transform())throw Error('粘性滚动未触发插图转场');
    };
  }
  if(action==='hero-tabs'){
    const current=()=>stage.locator('img:visible').evaluateAll(nodes=>nodes.filter(n=>n.width>280&&n.naturalWidth).map(n=>n.currentSrc).join('|'));
    const first=await current();
    let second;
    return async i=>{
      if(i===4||i===30)await click(await center(button(i===4?'Portfolio':'Pricing').first()));
      if(i===28||i===55){
        const src=await current();
        if(!src||src===first||src===second)throw Error('标签页没有切换到新示例');
        second=src;
      }
    };
  }
  if(action==='analytics'){
    // Start at the native reveal, not an empty loading grid. Do not press
    // either of the sales buttons or scroll a static screenshot.
    await stage.getByRole('button',{name:'Deploy Now'}).first().evaluate(async button=>{
      const end=performance.now()+6500;
      while(performance.now()<end){
        if(Number(getComputedStyle(button.parentElement).opacity)>.05)return;
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
      throw Error('数据面板未开始显示');
    });
    return async()=>{};
  }
  if(action==='feature-tour'){
    const panels=['one-api','failover','load-balancing'];
    const offsets=[];
    for(const id of panels){
      const panel=stage.locator('#'+id);
      const image=panel.locator('img:visible').first();
      await image.evaluate(img=>img.decode());
      offsets.push((await panel.boundingBox()).y);
    }
    const colors=()=>stage.locator('nav a').evaluateAll(links=>links.map(a=>getComputedStyle(a).color));
    const [active,inactive]=await colors();
    if(!active||!inactive||active===inactive)throw Error('未找到分层插图导航');
    await page.mouse.move(clip.x+clip.width*.7,clip.y+clip.height/2);
    return async i=>{
      const part=i<30?0:1;
      const step=i-(part?33:6);
      if(step>=0&&step<16){
        const distance=offsets[part+1]-offsets[part];
        const position=t=>Math.round(distance*(1-Math.cos(t*Math.PI/16))/2);
        await page.mouse.wheel(0,position(step+1)-position(step));
      }
      if(i===29||i===59){
        const nav=await colors();
        if(nav[part+1]!==active||nav[part]===active)throw Error('分层插图导航未跟随滚动');
      }
    };
  }
  if(action==='macbook'){
    const screen=stage.locator('img:visible').first();
    await screen.evaluate(n=>n.decode());
    await page.mouse.move(clip.x+clip.width/2,clip.y+clip.height/2);
    await page.mouse.wheel(0,-420);
    await page.waitForTimeout(450);
    const folded=await screen.boundingBox();
    if(!folded||folded.width<200)throw Error('笔记本屏幕尚未就绪');
    return async i=>{
      if(i>=3&&i<30)await page.mouse.wheel(0,20);
      if(i===33){
        const open=await screen.boundingBox();
        // Document movement alone is not evidence that the lid opened.
        if(!open||open.width<folded.width+40||open.height<folded.height+60)
          throw Error('滚动未触发屏幕展开');
      }
    };
  }
  if(action==='sparkline'){
    const line=stage.locator('svg path[stroke][d]').first();
    const first=await line.getAttribute('d');
    let changed=false;
    return async i=>{
      if(i%6===0&&!changed){
        const current=await line.getAttribute('d');
        changed=!!(first&&current&&first!==current);
      }
      if(i===81&&!changed)throw Error('折线图数据没有更新');
    };
  }
  if(action==='stateful'){
    // This is an isolated state transition demo, not a messaging form.
    // Never apply this exception to generic controls or allow network traffic.
    const demo=button('Send message');
    const check=async()=>{
      if(page.url()!=='https://ui.aceternity.com/components/stateful-button'||
        !await demo.evaluate(n=>n.tagName==='BUTTON'&&!n.form&&!n.closest('a,form')&&!n.disabled))
        throw Error('未找到独立状态按钮示例');
    };
    await check();
    await move(demo);
    await page.waitForLoadState('networkidle',{timeout:4800}).catch(()=>{});
    return async i=>{
      if(i!==5)return;
      // Block every request before the click without triggering the site's
      // offline navigation, which would replace the demo with a blank page.
      await page.context().route('**/*',route=>route.abort());
      await check();
      const point=await center(demo);
      if(!await demo.evaluate((n,p)=>n.contains(document.elementFromPoint(p.x,p.y)),point))
        throw Error('状态按钮被遮挡');
      await click(point);
    };
  }
  if(action==='link-preview'||action==='navigation-menu'||action==='navigation-links'){
    const links=action==='link-preview';
    const selector=links?'p a':action==='navigation-menu'?'nav p.cursor-pointer':'a';
    const labels=links?['Framer Motion','Aceternity UI']:action==='navigation-menu'?['Services','Products']:['Work','Services','Pricing','Contact'];
    return async i=>{
      const n=(labels.length===2?[3,16]:[3,10,17,24]).indexOf(i);
      if(n>=0)await move(stage.locator(selector).filter({hasText:new RegExp('^'+labels[n]+'$')}).filter({visible:true}).first());
      if(i===30)await page.mouse.move(clip.x+12,clip.y+10);
    };
  }
  if(action==='notch')return async i=>{
    if(i===3||i===19)await click(await center(stage.getByRole('button',{name:/Background/}).first()));
    if(i===11||i===27)await click(await center(stage.locator('button').filter({hasText:i===11?/Emerald/:/Rose/}).first()));
  };
  if(action==='changelog')return async i=>{
    if(i===4||i===19)await click(await center(button(i===4?'Aug 2024':'June 2024')));
  };
  if(action==='collapse-sidebar'){
    const sidebar=stage.locator('[class~="group/sidebar-btn"]').first();
    const initial=await sidebar.boundingBox();
    return async i=>{
      if(i===4){
        await page.mouse.move(initial.x+32,initial.y+88);
        const toggle=sidebar.locator('[class~="absolute"][class~="-right-2"]:visible').first();
        await toggle.waitFor({timeout:2600});
        await click(await center(toggle));
      }
      if(i===18&&(await sidebar.boundingBox()).width>initial.width-50)throw Error('侧栏没有收起');
    };
  }
  if(action==='camera'){
    const canvas=stage.locator('canvas').first();
    const b=await canvas.boundingBox();
    if(!b||!await page.evaluate(async()=>!!(await navigator.gpu?.requestAdapter())))throw Error('没有可用的 WebGPU 设备');
    return async i=>{
      if(i===3)await click(await center(button('Camera')));
      if(i>=5&&i<31){
        const t=(i-5)/25;
        await page.mouse.move(b.x+b.width*(.5+.32*Math.sin(2*Math.PI*t)),b.y+b.height*(.52+.29*Math.cos(2*Math.PI*t)));
        if(i===5)await page.mouse.down();
        if(i===30)await page.mouse.up();
      }
    };
  }
  if(action==='zoom-reveal'){
    const img=stage.locator('picture img').first();
    await img.evaluate(n=>n.decode());
    const initial=await img.boundingBox();
    const room=await page.evaluate(()=>document.scrollingElement.scrollHeight-innerHeight);
    if(!initial||room<30)throw Error('示例缺少滚动空间');
    return async i=>{
      if(i===3)await page.mouse.move(clip.width/2,clip.height/2);
      if(i>=4&&i<=18)await page.mouse.wheel(0,Math.max(4,Math.round(room/18)));
      if(i===30&&Math.abs((await img.boundingBox()).width-initial.width)<20)throw Error('仪表盘没有缩放');
    };
  }
  if(action==='ribbon'||action==='grid-beam'){
    // Preserve the native animation. No clicking unrelated site controls or
    // changing themes while filming.
    return async()=>{};
  }
  throw Error('未知演示动作 '+action);
}
