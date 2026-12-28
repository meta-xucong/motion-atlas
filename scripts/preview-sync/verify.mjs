import fs from 'node:fs';
import path from 'node:path';
import {hash,work} from './plan.mjs';
import {command,has,load,tools} from './storage.mjs';
import {difference} from './record.mjs';
import {carouselGesture,exerciseCarousel} from './carousel.mjs';

export async function browserTools(capture){
  // Do not prune other Playwright installations when preparing a new runtime.
  process.env.PLAYWRIGHT_SKIP_BROWSER_GC='1';
  const cache=process.env.PLAYWRIGHT_BROWSERS_PATH||path.join(work,'browsers');
  process.env.PLAYWRIGHT_BROWSERS_PATH=cache;
  const pw=load('playwright-core');
  const cli=path.join(tools,'node_modules/playwright-core/cli.js');
  const ffmpeg=()=>{
    if(process.env.ATLAS_FFMPEG)return process.env.ATLAS_FFMPEG;
    const bin=process.platform==='win32'?'ffmpeg-win64.exe':process.platform==='darwin'?'ffmpeg-mac':'ffmpeg-linux';
    for(const file of fs.existsSync(cache)?fs.readdirSync(cache).sort().reverse():[]){
      if(/^ffmpeg-\d+$/.test(file)&&has(path.join(cache,file,bin)))return path.join(cache,file,bin);
    }
  };
  const launch=()=>pw.chromium.launch({headless:true,executablePath:process.env.ATLAS_CHROMIUM||undefined,
    args:['--autoplay-policy=no-user-gesture-required','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  let browser;
  try{browser=await launch()}catch(e){
    if(process.env.ATLAS_CHROMIUM||!e.message.includes('exist'))throw e;
    console.log('准备 Chromium…');
    await command(process.execPath,[cli,'install','chromium','--only-shell'],{timeout:1200000});
    browser=await launch();
  }
  if(capture&&!ffmpeg()){
    try{await command(process.execPath,[cli,'install','ffmpeg'])}catch{console.warn('FFmpeg 不可用，实录会单列缺口。')}
  }
  // Some headless shells expose navigator.gpu but have no hardware adapter.
  // Use a separate, disposable browser for the affected public demos only.
  let accelerated;
  async function gpuBrowser(){
    if(process.env.ATLAS_CHROMIUM||!capture)return browser;
    for(const channel of process.platform==='win32'?['msedge','chrome']:['chrome']){
      try{return await pw.chromium.launch({channel,headless:true,args:['--autoplay-policy=no-user-gesture-required']})}
      catch{}
    }
    return browser;
  }
  return {browser,encoder:ffmpeg(),graphics:()=>accelerated??=gpuBrowser(),
    async close(){
      if(accelerated&&await accelerated!==browser)await (await accelerated).close();
      await browser.close();
    }};
}

// Sample decoded pixels, not load events or running timers.
export function signature(image,x=0,y=0,width=image.width,height=image.height){
  const pixels=[];
  let min=255,max=0;
  for(let j=0;j<36;j++)for(let i=0;i<56;i++){
    const pos=4*((y+Math.floor((j+.5)*height/36))*image.width+x+Math.floor((i+.5)*width/56));
    const r=image.data[pos],g=image.data[pos+1],b=image.data[pos+2];
    const value=Math.round(.3*r+.55*g+.15*b);
    pixels.push(value);min=Math.min(min,value);max=Math.max(max,value);
  }
  return {pixels,range:max-min};
}
export function measure(frames){
  const {pixels:first}=frames[0];
  let changed=0;
  for(const frame of frames.slice(1)){
    let count=0;
    for(let i=0;i<first.length;i++)if(Math.abs(first[i]-frame.pixels[i])>17)count++;
    changed=Math.max(changed,count);
  }
  return {visible:frames.some(f=>f.range>26),moved:changed>=5,changed,
    fingerprint:hash(Buffer.from(frames.flatMap(f=>f.pixels.map(p=>p>>4)))).slice(0,32)};
}
const tile={width:320,height:208};
export async function inspector(browser){
  const {checkVideoPixels}=await import('../../public/assets/preview-health.js');
  process.env.MOTION_CODEX_THREAD_ID='unbound';
  process.env.MOTION_DIAGNOSTICS='off';
  const {server,inspectionPreviews,previewPrefix}=await import('../../server.mjs');
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',()=>{server.off('error',reject);resolve()});
  });
  const url='http://127.0.0.1:'+server.address().port;
  async function newPlayer(timeout=12500){
    const page=await browser.newPage({viewport:{width:960,height:624},reducedMotion:'no-preference'});
    page.setDefaultTimeout(timeout);
    return page;
  }
  let page=await newPlayer();
  const jpeg=load('jpeg-js');
  async function inspect(group){
    inspectionPreviews.clear();
    for(const {record,row} of group)if(record)inspectionPreviews.set(row.item.id,record);
    const single=group.length===1&&(group[0].record||group[0].row.previous)?.mode==='native';
    if(single)await page.mouse.move(955,620);
    await page.goto(url+'/preview-check',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('原创预览'));
    await page.evaluate(async entries=>{
      const {mountPreviews,previewCatalog}=await import('/assets/preview.js');
      history.replaceState(null,'','/');
      document.body.replaceChildren();
      document.body.style='margin:0;padding:0;width:960px;max-width:none;display:grid;grid-template-columns:repeat(3,320px);background:#252323';
      for(const item of entries){
        previewCatalog.set(item.id,item);
        const box=document.createElement('div');
        box.dataset.preview=item.id;box.style='display:block;position:relative;width:320px;height:208px;overflow:hidden';
        document.body.append(box);
      }
      mountPreviews(document.body);
    },group.map(x=>x.row.item));
    const frames=group.map(()=>[]);
    const detailed=[];
    const sample=async()=>{
      const snap=jpeg.decode(await page.screenshot(single?
        {type:'jpeg',quality:96,clip:{x:0,y:0,...tile}}:{type:'jpeg',quality:82}),{useTArray:true});
      if(single)detailed.push(snap);
      frames.forEach((bucket,i)=>bucket.push(signature(snap,i%3*tile.width,Math.floor(i/3)*tile.height,tile.width,tile.height)));
    };
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-preview]')].every(el=>el.dataset.mode&&el.dataset.mode!=='loading'),null,{timeout:9500}).catch(()=>{});
    // In a full grid the last decoder can still be starting when the player
    // reports its mode. Measure playback only after it has a decoded frame.
    const awaitDecoders=()=>page.waitForFunction(()=>[...document.querySelectorAll('[data-preview]')].every(el=>{
      const video=el.shadowRoot?.querySelector('video');
      return !video||video.error||video.readyState>=2&&video.videoWidth&&!video.paused;
    }),null,{timeout:4000}).catch(()=>{});
    await awaitDecoders();
    await sample();
    const states=()=>page.evaluate(()=>[...document.querySelectorAll('[data-preview]')].map(el=>{
      const video=el.shadowRoot?.querySelector('video');
      return {mode:el.dataset.mode,paused:!!video?.paused,video:!!video,decoded:video?.getVideoPlaybackQuality?.().totalVideoFrames,
        time:video?.currentTime,valid:!video||video.videoWidth&&video.readyState>=2&&video.loop&&video.muted};
    }));
    const before=await states();
    await page.waitForTimeout(270);await sample();
    await page.waitForTimeout(510);await sample();
    const playing=await states();
    // Utility toggles on a 1.4 s timer with a 500 ms transition. A click
    // during that timer can cancel the shadow before it reaches full size.
    if(group.some(({row},i)=>row.item.sourceId==='tailwind'&&!before[i].video)){
      await page.waitForTimeout(1300);
      await sample();
    }
    const decoded=before.some(v=>v.video)?await page.evaluate(checkVideoPixels,group.map(({row,record})=>{
      const e=(record||row.previous)?.evidence;
      return e?.frames?e.peak/e.frames:0;
    })):[];
    const gestureErrors=[];
    for(let i=0;i<group.length;i++){
      const gesture=carouselGesture(group[i].row.item.id);
      if(gesture&&before[i].mode==='native'&&!group[i].row.previous?.protected){
        const frame=page.locator('[data-preview]').nth(i).frameLocator('iframe');
        try{await exerciseCarousel(page,frame,gesture,sample)}
        catch(error){gestureErrors[i]='轮播交互未通过 '+error.message.slice(0,180)}
        continue;
      }
      if(group[i].row.rule.static||measure(frames[i]).moved||before[i].video)continue;
      const x=i%3*tile.width,y=Math.floor(i/3)*tile.height;
      const row=group[i].row;
      await page.mouse.move(x+40,y+90);
      await page.mouse.move(x+160,y+104,{steps:5});
      if(row.item.sourceId==='recharts')await page.mouse.move(x+110,y+146,{steps:4});
      if(/click|spark|ripple/.test(row.item.id))await page.mouse.click(x+160,y+104);
      await page.waitForTimeout(115);
      await sample();
      // A short hover sweep or a sparse grid can pass between the usual
      // samples. Observe the transition before a click can interrupt it.
      if(single)for(const ms of [90,140,180]){
        await page.waitForTimeout(ms);await sample();
      }
      if(!measure(frames[i]).moved){
        const frame=page.locator('[data-preview]').nth(i).frameLocator('iframe');
        const button=frame.locator(row.item.sourceId==='embla'?'button[aria-label="Next"]':
          'button:visible:not(:disabled):not([aria-selected=true]),[role=tab]:visible:not([aria-selected=true]),[role=switch]:visible').first();
        if(await button.count().catch(()=>0))await button.evaluate(b=>b.click(),undefined,{timeout:650}).catch(()=>{});
        else await page.mouse.click(x+160,y+104);
        await page.waitForTimeout(165);await sample();
      }
    }
    if(frames.some((bucket,i)=>!before[i].video&&!group[i].row.rule.static&&!measure(bucket).moved)){
      await page.waitForTimeout(740);await sample();
    }
    let current=await states();
    // A sub-second trailer can roll over to frame zero just as the pixel
    // probe restores playback. Require a decoded frame again after the seek.
    if(current.some(v=>v.video&&!v.valid)){
      await awaitDecoders();
      current=await states();
    }
    return group.map(({row,record},i)=>{
      const v=current[i],m=measure(frames[i]);
      const mode=record?.mode||row.previous.mode;
      const video=decoded[i];
      if(single&&m.visible&&!m.moved){
        const changes=detailed.slice(1).map(image=>difference(detailed[0],image));
        if(changes.filter(pixels=>pixels>=64).length>=2){
          m.moved=true;
          m.changed=Math.max(...changes);
          m.fingerprint=hash(Buffer.concat(detailed.map(image=>Buffer.from(image.data)))).slice(0,32);
        }
      }
      if(video){
        m.visible=video.range>26;
        m.moved=video.hits>=2;
        m.changed=video.changed;
        m.fingerprint=hash(Buffer.from(video.digest)).slice(0,32);
      }
      const staticRef=row.rule.static||['reference','short','still'].includes(mode);
      // A grid cannot reproduce every gesture (e.g. horizontal swipes).
      // Component-only installs also run a full-size multi-frame probe.
      if(mode==='native'&&!m.moved&&row.liveCheck?.changed>=32){
        m.moved=true;
        m.changed=row.liveCheck.changed;
      }
      const issue=(!v||v.mode!==mode&&!(v.mode==='adapted'&&mode==='native'))?'预览未挂载或已回退':
        !v.valid||v.paused||v.video&&(!video||playing[i].paused||playing[i].time===before[i].time||playing[i].decoded<=before[i].decoded)?'视频解码或自动播放失败':!m.visible?'画面空白或对比度过低':
        !staticRef&&!m.moved?'未检测到有效变化':'';
      return {row,record,issue:gestureErrors[i]||issue,...m};
    });
  }
  async function inspectWithRemount(group){
    try{return await inspect(group)}catch(error){
      // A timed-out workbench navigation or screenshot invalidates the whole
      // sample. Discard it and rerun all checks once, without redownloading.
      if(error.name!=='TimeoutError'||!browser.isConnected())throw error;
      await page.close().catch(()=>{});
      page=await newPlayer(30000);
      return inspect(group);
    }
  }
  async function batch(group){
    const results=await inspectWithRemount(group);
    // Retry an isolated remount when multiple decoders or frames compete for
    // resources. Every test, including autoplay and pixel checks, runs again.
    if(group.length>1)for(let i=0;i<results.length;i++){
      if(results[i].issue)[results[i]]=await inspectWithRemount([group[i]]);
    }
    return results;
  }
  return {batch,base:url+previewPrefix,async close(){
    inspectionPreviews.clear();
    await page.close().catch(()=>{});
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }};
}
