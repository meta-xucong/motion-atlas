import path from 'node:path';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {work,sources} from './plan.mjs';
import {load,command,storeAsset,retry} from './storage.mjs';
import {signature,measure} from './verify.mjs';
import {officialClip,publicTrailer,routeMovie} from './media.mjs';
import {difference} from './record.mjs';
import {galleryArea,publicGesture,siteAction,useGraphics} from './site-actions.mjs';
import {hasEntrance,observeEntrances,recoverEntrance,waitForPixelCanvas} from './demo-actions.mjs';
import {retryRounds} from './retries.mjs';

const stages={
  rb:'.preview-panel > .demo-container, .preview-stage:not(:has(+ .demo-container))',ac:'.preview',mp:'[role="tabpanel"][id$="content-preview"]',
  cu:'.preview',au:'main .not-prose.my-6.text-foreground,[data-component-preview]',
  ld:'.detail-panel .detail-examples,.detail-panel .example-row-full,.detail-body > .detail-panel',
  magic:'[data-slot="preview"],.preview,[role="tabpanel"][id$="content-preview"]',
  shadcn:'.preview,[data-slot="preview"]',recharts:'.recharts-wrapper',
  dnd:'#storybook-root',motion:'body',embla:'main .embla',sonner:'main',tailwind:'main [data-example]'
};
export function selector(item,view){
  // The snap story positions the button absolutely. Its root has zero height.
  if(item.id==='dnd-draggable-modifiers-snap-modifier-example')return 'body';
  if(item.id==='magic-code-comparison')return '.preview:has(pre)';
  if(item.id==='shadcn-message-scroller')return '.preview:has([data-slot="card-title"]:text-is("Scroll Status")):has([data-slot="message-scroller-viewport"])';
  if(item.id==='ac-dither-shader')return '.preview:has(select):has(canvas[aria-label="Dithered image"])';
  if(['magic-android','magic-iphone'].includes(item.id))return '.preview:has(video)';
  if(item.id==='magic-avatar-circles')return '.preview:has(img[alt^="Avatar"])';
  if(view.startsWith('https://ui.shadcn.com/view/'))return 'body';
  if(item.sourceId==='ac'&&item.series==='interactions')return 'main .relative.flex.items-center.justify-center.overflow-hidden.rounded-xl';
  return stages[item.sourceId];
}
// Aim at the visual center of tall demos, below the fixed documentation header.
export function crop(area,viewport,pad=0,top=0){
  const left=Math.ceil(Math.max(0,area.x+pad));
  const bottom=Math.floor(Math.min(viewport.height,area.y+area.height-pad));
  const first=Math.ceil(Math.max(top,area.y+pad));
  const width=Math.floor((Math.min(viewport.width,area.x+area.width-pad)-left)/2)*2;
  const height=Math.floor(Math.min(bottom-first,Math.max(400,width*.94))/2)*2;
  const center=Math.round(area.y+(area.height-height)/2);
  return {x:left,y:Math.min(bottom-height,Math.max(first,center)),width,height};
}
export function inFrame(area,clip,centered=false){
  if(!area)return false;
  const x=clip.x+clip.width/2,y=clip.y+clip.height/2;
  if(centered&&(Math.abs(y-area.y-area.height/2)>32||Math.abs(x-area.x-area.width/2)>32))return false;
  return area.y<=clip.y+16&&area.y+area.height>=clip.y+clip.height-16&&
    area.x<=clip.x+16&&area.x+area.width>=clip.x+clip.width-16;
}
async function positionDemo(stage,page,centered){
  for(let n=0;n<6;n++){
    await stage.evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));
    await page.waitForTimeout(360);
    if(!centered)return;
    const rect=await stage.boundingBox();
    if(rect&&Math.abs(rect.y+rect.height/2-page.viewportSize().height/2)<24)return;
  }
  throw Error('演示尚未稳定居中，请重试');
}
export function permitted(url,item){
  try{
    const u=new URL(url);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return false;
    const hosts=[sources[item.sourceId]];
    if(item.sourceId==='motion')hosts.push('examples.motion.dev');
    if(item.sourceId==='dnd')hosts.push('main--5fc05e08a4a65d0021ae0bf2.chromatic.com');
    return hosts.includes(u.hostname)&&!/(?:^|\/)(?:login|sign-in|checkout|auth)(?:\/|$)/i.test(u.pathname);
  }catch{return false}
}
async function prepare(page,row,attempt){
  const {item,rule}=row;
  if(!permitted(rule.view,item))throw Error('非官方预览地址');
  // On retries a slow auxiliary script should not block a working demo.
  // Require the actual stage, access checks and pixel verification either way.
  const early=item.sourceId==='ac';
  const res=await page.goto(rule.view,{waitUntil:early?'commit':'domcontentloaded',timeout:attempt>1?35000:24000});
  if(!res?.ok())throw Object.assign(Error('官方演示 HTTP '+res?.status()),{permanent:[401,403,404,410].includes(res?.status())});
  const full=selector(item,rule.view)==='body'||item.sourceId==='dnd';
  const stage=page.locator(selector(item,rule.view)).filter({visible:true}).first();
  if(early)await stage.waitFor({state:'visible',timeout:attempt>1?35000:16000});
  if(!permitted(page.url(),item)||/not found|just a moment|^404|sign in|^error\b|access denied/i.test(await page.title()))
    throw Object.assign(Error('演示不可公开访问'),{permanent:true});
  if(!early)await stage.waitFor({state:'visible',timeout:8500});
  // Reserve space on the outer documentation stage so an accordion can
  // collapse or expand without exposing documentation in its recording.
  if(item.sourceId==='shadcn'&&!full&&siteAction(item.id)==='disclose')
    await stage.evaluate(el=>el.style.minHeight='700px');
  if(!full)await stage.evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));
  if(item.sourceId==='dnd')await page.locator('#storybook-root > *').first().waitFor({state:'attached'});
  if(item.series==='charts'){
    await page.locator('.recharts-wrapper svg.recharts-surface').first().waitFor({state:'visible',timeout:attempt>1?18000:8000});
    if(siteAction(item.id)==='polar')await page.locator('svg.recharts-surface path').first().waitFor({state:'attached'});
  }
  // Polar charts without tooltips only animate when the first data path
  // mounts. Start there, before the entry transition has completed.
  if(siteAction(item.id)==='polar'){
    await stage.locator('svg.recharts-surface .recharts-radar-polygon path,svg.recharts-surface .recharts-radial-bar-sectors path,svg.recharts-surface .recharts-pie-sector path').first().waitFor({state:'attached',timeout:3200}).catch(()=>{});
  }else if(siteAction(item.id)!=='analytics'){
    if(item.sourceId!=='rb')await page.waitForLoadState('load',{timeout:8500}).catch(()=>{});
    if(item.sourceId==='shadcn')await page.waitForTimeout(850);
    await page.waitForTimeout(650);
  }
  // Hydrating docs can reset scroll position after the first scrollIntoView.
  const centered=item.sourceId==='ac'&&item.series!=='interactions';
  if((centered&&attempt>1)||hasEntrance(item.id)||['stateful','navigation-menu','floating-nav','apple-carousel','hero-tabs','sticky-panels','feature-tour','macbook','waitlist'].includes(siteAction(item.id))||
      item.id==='ac-block-simple-login-with-grid-lines'){
    await page.waitForLoadState('networkidle',{timeout:6500}).catch(()=>{});
    await stage.waitFor({state:'visible'});
  }
  if(centered&&attempt>1)await page.waitForTimeout(850);
  // Leave room below the navigation for the full flyout. Hydration replaces
  // the initial preview wrapper, so size only the mounted demo stage.
  if(item.id==='ac-block-navbar-with-children'){
    await stage.evaluate(node=>{
      node.style.setProperty('min-height','518px','important');
      node.style.setProperty('align-items','flex-start','important');
    });
  }
  if(siteAction(item.id)==='pixel-canvas')await waitForPixelCanvas(stage);
  if(!full)await positionDemo(stage,page,centered);
  const form=siteAction(item.id)==='fields';
  if(form)await stage.locator('input:visible,textarea:visible').first().waitFor({timeout:6000}).catch(()=>{});
  const text=await stage.evaluate(el=>el.innerText.slice(0,360));
  // The Tool example intentionally renders a mock terminal error.
  const sample=item.id==='shadcn-ai-tool'&&page.url()==='https://ui.shadcn.com/docs/ai-elements/radix/tool'
    ?text.replace('command not found: pnpm',''):text;
  const publicForm=form&&item.series==='login-and-signup-sections'&&page.url()===item.url&&
    /^https:\/\/ui\.aceternity\.com\/blocks\/login-and-signup-sections\//.test(item.url)&&
    /sign in to (?:your account|continue)/i.test(sample)&&await stage.locator('input:visible').count()>0;
  if(/unlock (this|with)|buy now to|access denied|enable javascript|captcha|not found|application error/i.test(sample)||
    /sign in to/i.test(sample)&&!publicForm)
    throw Object.assign(Error('需要授权或演示未加载'),{permanent:true});
  let area=await stage.boundingBox();
  const {width:w,height:h}=page.viewportSize();
  if(!area)throw Error('演示区不可见');
  if(item.id==='ac-block-navbar-with-children'&&area.height<500)throw Error('导航菜单还没有足够的展开空间');
  // Some demos display a single small animated SVG inside a much larger frame.
  const detail=await galleryArea(stage,item.id);
  if(detail){
    area=detail;
  }else if(item.id==='magic-code-comparison'){
    await stage.locator('.focused').first().waitFor({state:'visible'});
    await positionDemo(stage,page,false);
    area=await stage.boundingBox();
  }else if(['magic-android','magic-iphone','magic-avatar-circles'].includes(item.id)){
    const phones=item.id!=='magic-avatar-circles';
    if(phones){
      const video=stage.locator('video').first();
      await video.evaluate(el=>{el.muted=true;el.play().catch(()=>{})});
      await page.waitForFunction(()=>[...document.querySelectorAll('.preview video')].some(el=>el.videoWidth&&el.readyState>=2&&!el.paused&&el.currentTime>0),null,{timeout:12000});
    }else{
      await page.waitForFunction(()=>{const faces=[...document.querySelectorAll('.preview img[alt^="Avatar"]')];return faces.length>1&&faces.every(el=>el.naturalWidth>0)});
    }
    const box=await stage.locator(phones?'video':'img').first().locator('../..').boundingBox();
    if(!box)throw Error('演示主体不可见');
    const margin=phones?20:24;
    area={x:box.x-margin,y:box.y-margin,width:box.width+2*margin,height:box.height+2*margin};
  }else if(item.id==='cu-svg-shapes-animated'){
    // The long gallery draws each figure only once when scrolled into view.
    const figure=stage.getByText('Flower of life',{exact:true}).first().locator('..');
    await positionDemo(figure,page,true);
    area=await figure.boundingBox();
    if(!area||!await figure.locator('svg').count())throw Error('未找到图形绘制示例');
  }else if(item.sourceId==='cu'){
    const svg=await stage.locator('svg, :scope > div').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().toJSON())
      .filter(b=>b.width>180&&b.height>80).sort((a,b)=>b.width*b.height-a.width*a.height)[0]);
    if(svg&&svg.width<area.width*.82)area={x:svg.x-14,y:svg.y-14,width:svg.width+28,height:svg.height+28};
  }
  if(item.id==='ac-hover-border-gradient'){
    const focus=await stage.locator('button').first().boundingBox().catch(()=>null);
    if(focus&&focus.width>60&&focus.height>20&&focus.width<area.width*.7){
      area={x:focus.x-52,y:focus.y-42,width:focus.width+104,height:focus.height+84};
    }
  }
  const pad=['ac-notch','ac-block-ribbon-gradient-shader'].includes(item.id)?2:centered?24:2;
  const device=['magic-android','magic-iphone'].includes(item.id);
  const clip=full&&!detail?{x:0,y:0,width:w,height:h}:crop(device?{...area,x:area.x-180,width:area.width+360}:area,{width:w,height:h},pad,item.sourceId==='ac'?110:52);
  if(clip.width<80||clip.height<48)throw Error('演示区域过小');
  if(!full&&!await stage.evaluate((node,b)=>node.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),clip))
    throw Error('演示区域被遮挡');
  if(centered&&!inFrame(area,clip,true))throw Error('演示区被裁切');
  // An accordion's height changes while it opens. Require containment, not
  // a fixed midpoint, for expanding demos and intentionally offset crops.
  return {stage,clip,centered:centered&&!detail&&siteAction(item.id)!=='faq'&&item.id!=='ac-hover-border-gradient'};
}
async function film(page,row,stage,clip,attempt,centered,recover){
  const {x,y,width:w,height:h}=clip;
  const mouse=page.mouse;
  const frames=[];
  const replay=row.item.id==='cu-svg-shapes-animated'?stage.getByRole('button',{name:'Replay animations',exact:true}).first():null;
  const slide=/card-stack|slider|swipe|carousel|compare|gallery/.test(row.item.id);
  const drag=row.item.sourceId==='dnd'||slide||/drag|sortable/.test(row.item.id);
  const documentScroll=/^ac-(macbook-scroll|block-features-with-sticky-scroll|tracing-beam|google-gemini-effect|timeline|resizable-navbar|parallax-scroll(?:-2)?|hero-parallax|container-scroll-animation|block-blog-content-with-toc)$/.test(row.item.id)&&
    (await stage.boundingBox())?.height>h+350;
  const scroll=!documentScroll&&/scroll|parallax|wheel/.test(row.item.id)&&await stage.evaluate(el=>
    [el,...el.querySelectorAll('*')].some(n=>n.scrollHeight>n.clientHeight+50&&/scroll|auto/.test(getComputedStyle(n).overflowY)));
  const gesture=await publicGesture(page,stage,row.item.id,clip);
  const nested=row.item.id.startsWith('dnd-sortable-collision-reproductions-nested-');
  const handle=row.item.id==='dnd-draggable-drag-handles-drag-handle';
  const controls=nested?stage.locator('button').filter({hasText:'⠿'}):
    handle?stage.locator('button').filter({hasNotText:/\S/}).last():
    stage.locator(drag?'[aria-roledescription], [draggable=true], [role=slider], [role=button], button':
      'button, [role=tab], [role=switch], [role=checkbox], summary, input[type=checkbox]');
  let control;
  for(const element of gesture?[]:(await controls.all()).slice(0,24)){
    const rect=await element.boundingBox({timeout:450}).catch(()=>null);
    if(!rect||rect.width<3||rect.height<3||rect.x<x||rect.y<y||rect.y+rect.height>y+h||rect.x+rect.width>x+w)continue;
    const safe=await element.evaluate(el=>!el.closest('a,form,[disabled]')&&!/pay|buy|log in|sign in|sign up|subscribe|delete|remove|download|copy|share|send|install|open in|checkout|debug|sign out|publish/i.test(el.innerText+' '+el.getAttribute('aria-label'))).catch(()=>false);
    if(safe){control={x:rect.x+rect.width/2,y:rect.y+rect.height/2};break}
  }
  if(documentScroll||/-3d-card|-aurora-background|^ac-vortex$|hover|parallax|code-comparison/.test(row.item.id))control=null;
  const menu=row.item.id==='ac-navbar-menu'?await stage.locator('p.cursor-pointer').evaluateAll(nodes=>nodes.map(el=>{
    const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];
  })):[];
  const start=slide?{x:x+w*.5,y:y+h*.5}:control||{x:x+w*.35,y:y+h*.48};
  const input=stage.locator('input[type="text"]:visible,input:not([type]):visible,textarea:visible').first();
  const type=/input|search|placeholder|textarea/.test(row.item.id)&&await input.count();
  // This entrance can finish during hydration. Replay the upstream keyframes
  // in the demo only, without animating the document or its loading state.
  if(row.item.id==='ac-spotlight')await stage.evaluate(el=>{
    for(const a of el.getAnimations({subtree:true})){
      if(a.animationName==='spotlight'){a.currentTime=0;a.play()}
    }
  });
  // Keep the success checkmark in view after the spinner. Sample the slow
  // shader over seven seconds at its natural speed rather than a short loop.
  const ribbon=row.item.id==='ac-block-ribbon-gradient-shader';
  const interval=ribbon?125:85;
  // Sparkline updates about every 2.8 seconds. Include two real data changes.
  const action=siteAction(row.item.id);
  const total=action==='sparkline'?82:['shooting-star','inline-icon'].includes(action)?26:
    ['feature-tour','sticky-panels','hero-tabs','star-field','colours'].includes(action)?60:
    ribbon?56:row.item.id==='ac-stateful-button'?74:row.item.sourceId==='cu'?54:34;
  const pending=recover?await stage.evaluateHandle(recoverEntrance,clip):null;
  let begin;
  for(let i=0;i<total;i++){
    if(i===1&&pending)await pending.evaluate(group=>{for(const a of group)a.play()});
    if(gesture)await gesture(i);
    else{
      if(replay&&(i===4||i===20||i===36))await replay.evaluate(el=>el.click());
      if(i===3)await mouse.move(start.x,start.y);
      if(i===4&&type)await input.pressSequentially('Motion Atlas',{delay:24,timeout:1600}).catch(()=>{});
      if(i===5&&row.item.id.endsWith('context-menu'))await mouse.click(x+w*.5,y+h*.5,{button:'right'});
      if(i===6&&drag)await mouse.down();
      if(i===7&&!drag&&control)await mouse.click(start.x,start.y);
      if(i===6&&row.item.id==='ac-layout-grid')await mouse.click(x+w*.28,y+h*.26);
      if(i===7&&!drag&&!control&&/spark|click|drag|accordion|suggest-card|ripple/.test(row.item.id))await mouse.click(x+w*.5,y+h*.49);
      if(i===10&&scroll)await mouse.wheel(0,Math.min(h/2,185));
      if(documentScroll&&i>=3&&i<=30){
        const free=((await stage.boundingBox()).height-h)/2;
        await mouse.wheel(0,Math.max(4,Math.floor((free-68)/15))*(i<17?-1:1));
      }else if(menu.length&&i>=4&&i<=30){
        await mouse.move(...menu[Math.min(menu.length-1,Math.floor((i-4)/9))]);
      }else if(i>=9&&i<=26){
        const t=(i-9)/17;
        if(slide)await mouse.move(start.x-w*.31*t,start.y);
        else if(drag)await mouse.move(start.x+Math.min(w*.28,185)*(start.x>x+w*.6?-1:1)*t,
          start.y+Math.min(h*.37,150)*(start.y>y+h*.6?-1:1)*t);
        else if(row.item.id==='ac-glowing-stars')await mouse.move(x+w*(.42+.16*t),y+h*.46);
        else if(row.item.series==='charts')await mouse.move(x+w*(.18+.66*t),y+h*(attempt===1?.54:.67));
        else if(!scroll)await mouse.move(x+w*(.5-.33*Math.cos(t*Math.PI*2)),y+h*(.51+.18*Math.sin(t*Math.PI*2+(attempt-1))));
      }
      if(i===27&&drag)await mouse.up();
      if(i===28&&scroll)await mouse.wheel(0,-Math.min(h/2,185));
    }
    // Waiting for the first visible frame (e.g. a random meteor) isn't playback time.
    if(i===0)begin=Date.now();
    if((centered||i%11===0)&&selector(row.item,row.rule.view)!=='body'&&row.item.sourceId!=='dnd'){
      if(!inFrame(await stage.boundingBox(),clip,centered&&!documentScroll)){
        if(documentScroll)throw Error('滚动超出演示区域');
        await positionDemo(stage,page,centered);
        if(!inFrame(await stage.boundingBox(),clip,centered))throw Error('录制中演示区位置变化，请重试');
      }
    }
    const shot=await page.screenshot({type:'jpeg',quality:88,clip,timeout:5500});
    if(centered&&!inFrame(await stage.boundingBox(),clip,!documentScroll))throw Error('取景时页面发生偏移');
    frames.push(shot);
    const pause=begin+interval*(i+1)-Date.now();
    if(pause>0)await page.waitForTimeout(pause);
  }
  return {frames,fps:Math.max(6,Math.min(13,Math.round(1000*frames.length/(Date.now()-begin))))};
}
// Only the temporary public-site context uses the user's HTTPS proxy. The local
// renderer and workbench never need a network proxy or a saved browser profile.
export function captureProxy(env=process.env){
  const raw=env.https_proxy||env.HTTPS_PROXY;
  const bypass=(env.no_proxy||env.NO_PROXY||'').split(',').map(s=>s.trim()).filter(Boolean);
  if(!raw||bypass.includes('*'))return;
  try{
    const url=new URL(raw);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||
      url.pathname!=='/'||url.search||url.hash)return;
    return {server:url.origin,bypass:['localhost','127.0.0.1',...bypass].join(',')};
  }catch{return}
}
export async function capture(row,runtime,options){
  const {encoder}=runtime;
  const {item,rule}=row;
  if(rule.skip||item.referenceKind==='restricted'||item.id.startsWith('au-icon-'))throw Error('无单独可录制的公开演示');
  if(['sonner','tailwind'].includes(item.sourceId))throw Error('共享文档不能代表单个示例');
  if(!options.recordOnly){
    const film=await officialClip(row,options,captureProxy()).catch(()=>null);
    if(film)return film;
  }
  if(!encoder&&!rule.static)throw Error('未找到 FFmpeg');
  return retry(async n=>{
    // Give entrance-only demos one early pass as well as slower, fully
    // hydrated attempts when retrying in the alternate graphics browser.
    const last=options.round===retryRounds;
    const early=last||(options.round===2&&item.sourceId==='ac'&&n===1);
    const attempt=early?n:n+(options.round||0);
    const recover=last&&!rule.static&&item.id.startsWith('ac-block-')&&!siteAction(item.id);
    const gpu=useGraphics(item.id)||(options.round===2||last&&n>1)&&item.sourceId==='ac';
    const browser=gpu&&runtime.graphics?await runtime.graphics():runtime.browser;
    const full=selector(item,rule.view)==='body'||item.sourceId==='dnd';
    const shapes=item.id==='cu-svg-shapes-animated';
    const contrast=/^ac-(background-ripple-effect|block-keyboard-illustration|block-footer-with-big-text|block-navbar-pill)$/.test(item.id);
    const heroTrail=siteAction(item.id)==='trail-hero';
    const stars=heroTrail||item.id==='ac-shooting-stars'||item.id==='ac-stars-background';
    const fine=contrast||stars||['sparkline','inline-icon','waitlist','plane-hover','pixel-hover'].includes(siteAction(item.id))||/^cu-(texture-button|fluted-glass|marketing-feature-code|grid-beam)$/.test(item.id)||['ac-hover-border-gradient','ac-stateful-button','ac-block-simple-navbar-with-hover-effects'].includes(item.id);
    const dark=shapes||contrast||item.id==='ac-block-background-with-shooting-stars'||item.id==='cu-grid-beam'||/^shadcn-(button|button-group|input|item|table|toggle-group|pagination|ai-confirmation)$/.test(item.id)||
      /^cu-(texture-card|marketing-feature-code)$/.test(item.id)&&attempt>1;
    const viewport=item.id==='motion-components-scroll-zoom-reveal'?{width:1072,height:482}:
      siteAction(item.id)==='nav-hero'?{width:1680,height:1160}:
      item.id==='ac-block-ribbon-gradient-shader'||siteAction(item.id)==='feature-tour'?{width:1840,height:1060}:
      item.id==='ac-link-preview'||stars?{width:960,height:960}:
      full?{width:840,height:526}:{width:1220,height:960};
    const page=await browser.newPage({viewport,deviceScaleFactor:shapes||rule.static||fine?2:full||item.sourceId==='magic'?1:.8,
      colorScheme:dark?'dark':'light',proxy:captureProxy(),
      acceptDownloads:false,serviceWorkers:'block',permissions:[],locale:'en-US',reducedMotion:'no-preference'});
    const close=()=>page.context().close().catch(()=>{});
    const extended=attempt>1||stars||siteAction(item.id)==='pixel-canvas';
    const timer=setTimeout(close,item.id==='cu-bg-media'?390000:extended?105000:52000);
    page.setDefaultTimeout(8000);
    const tmp=path.join(work,randomUUID()+'.webm');
    try{
      // No persistent browser profile, login, form submission or links out of the demo.
      await page.context().route('**/*',async route=>{
        const r=route.request(),u=new URL(r.url());
        // These tracking scripts can block hydration of the Aceternity docs.
        if(item.sourceId==='ac'&&['analytics.aceternity.com','files.tlt-cdn.com','us-assets.i.posthog.com','us.i.posthog.com','widget.intercom.io','static.cloudflareinsights.com'].includes(u.hostname))return route.abort();
        if(!['GET','HEAD'].includes(r.method())||u.protocol!=='https:'||
          /^(localhost$|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[)/i.test(u.hostname)||
          r.isNavigationRequest()&&r.frame()===page.mainFrame()&&!permitted(u,item))return route.abort();
        if(item.id==='cu-bg-media'&&page.url()===rule.view&&r.resourceType()==='media')return routeMovie(route,page);
        return route.continue();
      });
      await page.addInitScript(()=>{
        window.addEventListener('submit',e=>e.preventDefault(),true);
        window.addEventListener('click',e=>{if(e.target.closest?.('a,form'))e.preventDefault()},true);
      });
      page.on('dialog',d=>d.dismiss().catch(()=>{}));
      page.on('popup',p=>p.close().catch(()=>{}));
      if(hasEntrance(item.id)||recover)await page.addInitScript(observeEntrances);
      const {stage,clip,centered}=await prepare(page,row,attempt);
      if(item.id.startsWith('motion-vgpu-')&&!await page.evaluate(async()=>!!(await navigator.gpu?.requestAdapter())))
        throw Error('没有可用的 WebGPU 设备');
      if(item.sourceId==='motion'&&item.series==='sections')return await publicTrailer(page,row);
      if(rule.static){
        const still=await page.screenshot({type:'jpeg',quality:95,clip});
        if(centered&&!inFrame(await stage.boundingBox(),clip,true))throw Error('取景时页面发生偏移');
        return {mode:'reference',file:storeAsset(still,'jpg')};
      }
      const {frames,fps}=await film(page,row,stage,clip,attempt,centered,recover);
      const metrics=measure(frames.filter((_,i)=>shapes||i%5===0).map(buffer=>signature(load('jpeg-js').decode(buffer,{useTArray:true}))));
      if(!metrics.visible||!metrics.moved){
        // Sparse star fields and thin strokes can fall between sample points.
        // Require two full-resolution RGB changes, then verify the encoded
        // video independently in the actual player as for every other clip.
        const decode=b=>load('jpeg-js').decode(b,{useTArray:true});
        const first=decode(frames[0]);
        let hits=0;
        for(let n=4;n<frames.length&&hits<2;n+=4)if(difference(first,decode(frames[n]))>=32)hits++;
        if(hits<2)throw Error('官网演示空白或未动');
      }
      await command(encoder,['-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
        '-an','-threads','2','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v',encoder.includes('ffmpeg-1011')?'libvpx':'libvpx-vp9','-b:v','1600k','-deadline','realtime','-cpu-used','6','-pix_fmt','yuv420p',tmp],{input:Buffer.concat(frames),timeout:30000});
      const note=heroTrail?'官网实录 · 两款背景共用流星首屏 · 细线增亮':
        ['plane-hover','pixel-hover'].includes(siteAction(item.id))?'官网实录 · 仅展示悬停':
        stars?'官网实录 · 分层展示 · 细线增亮':
        item.id==='ac-background-ripple-effect'?'官网组件实录 · 高对比度配色':'官网公开演示实录 · 静音循环';
      return {mode:'reel',file:storeAsset(fs.readFileSync(tmp),'webm'),note};
    }finally{clearTimeout(timer);await close();if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
  },options.attempts);
}
