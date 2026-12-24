import fs from 'node:fs';
import path from 'node:path';
import {hash,work} from './plan.mjs';
import {command,has,load,tools} from './storage.mjs';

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
    await command(process.execPath,[cli,'install','chromium','--only-shell'],{timeout:600000});
    browser=await launch();
  }
  if(capture&&!ffmpeg()){
    try{await command(process.execPath,[cli,'install','ffmpeg'])}catch{console.warn('FFmpeg 不可用，实录会单列缺口。')}
  }
  return {browser,encoder:ffmpeg()};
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
  process.env.MOTION_CODEX_THREAD_ID='unbound';
  process.env.MOTION_DIAGNOSTICS='off';
  const {server,inspectionPreviews}=await import('../../server.mjs');
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const url='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:960,height:624},reducedMotion:'no-preference'});
  page.setDefaultTimeout(12500);
  const jpeg=load('jpeg-js');
  async function batch(group){
    inspectionPreviews.clear();
    for(const {record,row} of group)if(record)inspectionPreviews.set(row.item.id,record);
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
    const sample=async()=>{
      const snap=jpeg.decode(await page.screenshot({type:'jpeg',quality:82}),{useTArray:true});
      frames.forEach((bucket,i)=>bucket.push(signature(snap,i%3*tile.width,Math.floor(i/3)*tile.height,tile.width,tile.height)));
    };
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-preview]')].every(el=>el.dataset.mode&&el.dataset.mode!=='loading'),null,{timeout:9500}).catch(()=>{});
    await sample();
    await page.waitForTimeout(270);await sample();
    await page.waitForTimeout(510);await sample();
    const states=()=>page.evaluate(()=>[...document.querySelectorAll('[data-preview]')].map(el=>{
      const video=el.shadowRoot?.querySelector('video');
      return {mode:el.dataset.mode,paused:!!video?.paused,video:!!video,decoded:video?.getVideoPlaybackQuality?.().totalVideoFrames,
        valid:!video||video.videoWidth&&video.readyState>=2&&video.loop&&video.muted};
    }));
    const before=await states();
    // A demo may be still for several seconds before its main interaction.
    if(before.some(v=>v.video)){
      for(const fraction of [.25,.5,.8]){
        await page.evaluate(f=>Promise.all([...document.querySelectorAll('[data-preview]')].map(el=>{
          const video=el.shadowRoot?.querySelector('video');
          if(!video||!Number.isFinite(video.duration))return;
          return new Promise(resolve=>{
            video.addEventListener('seeked',resolve,{once:true});setTimeout(resolve,550);
            video.currentTime=video.duration*f;
          });
        })),fraction);
        await page.waitForTimeout(90);await sample();
      }
    }
    for(let i=0;i<group.length;i++){
      if(group[i].row.rule.static||measure(frames[i]).moved||before[i].video)continue;
      const x=i%3*tile.width,y=Math.floor(i/3)*tile.height;
      const row=group[i].row;
      await page.mouse.move(x+40,y+90);
      await page.mouse.move(x+160,y+104,{steps:5});
      if(row.item.sourceId==='recharts')await page.mouse.move(x+110,y+146,{steps:4});
      if(/click|spark|ripple/.test(row.item.id))await page.mouse.click(x+160,y+104);
      await page.waitForTimeout(115);
      await sample();
      if(!measure(frames[i]).moved){
        const frame=page.locator('[data-preview]').nth(i).frameLocator('iframe');
        const button=frame.locator(row.item.sourceId==='embla'?'button[aria-label="Next"]':
          'button:visible:not(:disabled):not([aria-selected=true]),[role=tab]:visible:not([aria-selected=true]),[role=switch]:visible').first();
        if(await button.count().catch(()=>0))await button.evaluate(b=>b.click(),undefined,{timeout:650}).catch(()=>{});
        else await page.mouse.click(x+160,y+104);
        await page.waitForTimeout(165);await sample();
      }
    }
    if(frames.some((bucket,i)=>!group[i].row.rule.static&&!measure(bucket).moved)){
      await page.waitForTimeout(740);await sample();
    }
    const current=await states();
    return group.map(({row,record},i)=>{
      const v=current[i],m=measure(frames[i]);
      const mode=record?.mode||row.previous.mode;
      const staticRef=row.rule.static||['reference','short','still'].includes(mode);
      const issue=(!v||v.mode!==mode&&!(v.mode==='adapted'&&mode==='native'))?'预览未挂载或已回退':
        !v.valid||v.paused||v.video&&v.decoded<=before[i].decoded?'视频解码或自动播放失败':!m.visible?'画面空白或对比度过低':
        !staticRef&&!m.moved?'未检测到有效变化':'';
      return {row,record,issue,...m};
    });
  }
  return {batch,async close(){
    inspectionPreviews.clear();
    await page.close().catch(()=>{});
    server.closeAllConnections();server.close();
  }};
}
