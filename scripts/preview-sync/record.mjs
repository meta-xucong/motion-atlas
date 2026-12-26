import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {work} from './plan.mjs';
import {actionFor,framing,perform} from './gestures.mjs';
import {observePair,checkInteraction} from './pairs.mjs';
import {load,command,storeAsset} from './storage.mjs';

// Compare actual sampled pixels at display resolution, including colour-only transitions.
export function difference(first,next){
  if(first.width!==next.width||first.height!==next.height)throw Error('录制画面尺寸发生变化');
  const a=first.data,b=next.data;
  let pixels=0;
  for(let j=0;j<a.length;j+=4){
    if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]))>=22)pixels++;
  }
  return pixels;
}
export async function recordComponent(row,record,{browser,encoder},base,{inspect,original,probe=false}={}){
  const id=row.item.id,mode=actionFor(id);
  if(!mode||record?.mode!=='native'||!probe&&!original&&!encoder)throw Error('组件录制条件不满足');
  const clip=framing(id,record.size);
  const [width,height]=record.size;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:clip.width<420?2:1,
    hasTouch:id==='rb-liquid-ether',serviceWorkers:'block',permissions:[],acceptDownloads:false,reducedMotion:'no-preference'});
  const tmp=path.join(work,randomUUID()+'.webm');
  const close=()=>page.context().close().catch(()=>{});
  // Software WebGL can take several seconds to warm up on a busy desktop.
  const fluid=id==='rb-liquid-ether'||id==='rb-hyperspeed';
  const timer=setTimeout(close,fluid?105000:45000);
  try{
    page.setDefaultTimeout(fluid?30000:8500);
    if(row.rule.pair)await page.addInitScript(observePair,id);
    const preview=base+'inspect';
    await page.route(preview,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0}iframe{display:block;border:0;width:100vw;height:100vh}</style><iframe sandbox="allow-scripts"></iframe>'}));
    await page.goto(preview);
    await page.evaluate(({file,id})=>{
      const f=document.querySelector('iframe');
      window.addEventListener('message',e=>{
        if(e.source===f.contentWindow&&e.data?.id===id&&e.data.type==='atlas-preview')document.body.dataset.status=e.data.state;
      });
      f.src=file+'#'+id;
    },{file:base+'synced/'+record.file,id});
    await page.waitForFunction(()=>document.body.dataset.status);
    if(await page.getAttribute('body','data-status')!=='ready')throw Error('组件无法挂载');
    const f=page.frames().find(frame=>frame.url().endsWith('#'+id));
    if(!f)throw Error('组件未在隔离页面中打开');
    if(mode!=='enter')await page.waitForTimeout(['point','sector','dock'].includes(mode)?1550:320);
    const tick=await perform(f,page,mode,record.size);
    let interaction;
    const start=Date.now(),frames=[],interval=mode==='gradient'?154:mode==='rays'?195:84;
    // Software WebGL can take over a second per frame. When checking an
    // existing film, sample key points of the same press, move and release
    // instead of encoding a second film. Real recordings keep every frame.
    const ticks=fluid&&(original||probe)?[0,3,4,6,9,12,15,18,21,23,25,28,31,33]:Array.from({length:34},(_,i)=>i);
    for(const i of ticks){
      await tick(i);
      if(id==='cu-halo-toast'&&i===11)interaction=await checkInteraction(id,page,f,record.size);
      if(row.rule.sample&&(i===2||i===16)){
        const visible=await f.evaluate(()=>[...document.querySelectorAll('main button,main input,main [role="button"],main [role="tab"]')].every(el=>{
          const b=el.getBoundingClientRect();
          return !b.width||!b.height||b.x>=-1&&b.y>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
        }));
        if(!visible)throw Error('组件的交互控件超出预览边界');
      }
      frames.push(await page.screenshot({type:'jpeg',quality:92,clip,timeout:fluid?12000:4500}));
      const delta=start+interval*(i+1)-Date.now();
      if(delta>0)await page.waitForTimeout(delta);
    }
    const duration=Date.now()-start;
    const decode=data=>load('jpeg-js').decode(data,{useTArray:true});
    const first=decode(frames[0]);
    const diffs=frames.map((shot,i)=>i===0||i%2===1?0:difference(first,decode(shot)));
    const changed=Math.max(...diffs);
    const evidence={mode,changed,width:first.width,height:first.height,duration,frames:frames.length,peak:diffs.indexOf(changed)};
    if(row.rule.pair)evidence.interaction=interaction||await checkInteraction(id,page,f,record.size);
    await inspect?.({frames,evidence,frame:f});
    if(diffs.filter(n=>n>=32).length<2)throw Error('目标区域未检测到持续变化');
    // Only reuse a verified film after the new component itself has moved.
    // The film will be decoded and checked again before publishing the pair.
    if(probe)return evidence;
    if(original)return {mode:'reel',file:original.file,live:record,note:original.note,liveEvidence:evidence,
      ...(original.officialVideo?{officialVideo:true}:{}),
      ...(original.evidence?{evidence:original.evidence}:{})};
    const fps=Math.max(3,Math.min(14,Math.round(1000*frames.length/duration)));
    await command(encoder,['-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
      '-an','-threads','2','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v',encoder.includes('ffmpeg-1011')?'libvpx':'libvpx-vp9',
      '-b:v','2100k','-deadline','realtime','-cpu-used','5','-pix_fmt','yuv420p',tmp],{input:Buffer.concat(frames),timeout:30000});
    const ownArt=/-preview-link-card$|^ac-labs-(fey-cards|gta-vi-poster)$/.test(id);
    return {mode:'adapted',file:storeAsset(fs.readFileSync(tmp),'webm'),evidence,live:record,
      ...(row.rule.sample?{note:'官方组件实录 · 本机示例内容'}:ownArt?{note:'官方组件实录 · 使用本机示例配图'}:{})};
  }finally{clearTimeout(timer);await close();if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
