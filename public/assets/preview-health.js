// Shared by the live preview and the batch checker. A mounted wrapper is not
// sufficient evidence of a rendered background or readable interactive content.
export const canvasBackgrounds=new Set(['rb-aurora','rb-beams','rb-dot-grid','rb-floating-lines','rb-galaxy','rb-gradient-waves',
  'rb-grid-scan','rb-lightning','rb-light-rays','rb-orb','rb-pixel-snow','rb-plasma','rb-silk','rb-soft-aurora','rb-waves','rb-hyperspeed','rb-liquid-ether']);
const backgrounds={
  'ac-aurora-background':'.demo-aurora > div:first-child',
  'ac-background-beams':'svg',
  'ac-lamp':'.demo-lamp',
  'cu-distorted-glass':'.glass-art'
};
const content={
  'ac-card-hover-effect':'.demo-hover h4, .demo-hover p',
  'ac-wobble-card':'.demo-wobble p',
  'ac-lamp':'.foreground-demo',
  'cu-expandable':'[data-demo-action]',
  'rb-text-pressure':'.text-pressure-title span',
  'rb-true-focus':'.focus-word',
  'mp-animated-background':'button',
  'au-tabs':'[role=tab]',
};
export function coverage(frame,layer){
  const width=Math.max(0,Math.min(frame.right,layer.right)-Math.max(frame.left,layer.left));
  const height=Math.max(0,Math.min(frame.bottom,layer.bottom)-Math.max(frame.top,layer.top));
  return width*height/Math.max(1,frame.width*frame.height);
}
export function frameProblem(id,stage){
  const frame=stage.getBoundingClientRect();
  if(frame.width<4||frame.height<4)return '预览区域没有尺寸';
  const layer=canvasBackgrounds.has(id)?stage.querySelector('canvas'):backgrounds[id]&&stage.querySelector(backgrounds[id]);
  if(canvasBackgrounds.has(id)&&(!layer||layer.width<2||layer.height<2))return '找不到背景画布';
  if(backgrounds[id]&&!layer&&stage.querySelector('.stage-content'))return '缺少背景图层';
  if(layer&&coverage(frame,layer.getBoundingClientRect())<.78)return '动效图层没有铺满预览区';
  if(id==='ac-aurora-background'&&layer){
    const light=layer.firstElementChild;
    if(!light||getComputedStyle(light).backgroundImage==='none'||coverage(frame,light.getBoundingClientRect())<.8)return '极光渐变未显示';
  }
  if(content[id])for(const el of stage.querySelectorAll(content[id])){
    const rect=el.getBoundingClientRect();
    if(rect.width<1||rect.height<1)continue;
    if(coverage(rect,frame)<.86)return '主要内容超出预览区';
    for(let p=el.parentElement;p&&p!==stage;p=p.parentElement){
      if(getComputedStyle(p).overflow==='hidden'&&coverage(rect,p.getBoundingClientRect())<.78)return '文字或控件被容器裁切';
    }
  }
  return '';
}
let ctx;
export function samplePixels(pixels){
  let signature=0,low=765,high=0,visible=0,hasPixels=false;
  for(let i=0;i<pixels.length;i+=4){
    const alpha=pixels[i+3];
    if(alpha)hasPixels=true;
    const sum=Math.round((pixels[i]+pixels[i+1]+pixels[i+2])*alpha/255);
    low=Math.min(low,sum);high=Math.max(high,sum);
    if(sum>80)visible++;
    signature=Math.imul(signature,31)+sum+alpha;
  }
  return {signature,contrast:high-low,visible:visible*4/pixels.length,high,hasPixels};
}
// At 84 × 48, a short stroke should affect several samples. Exclude faint
// colour jitter and alpha noise, while retaining real movement in small icons.
export function visiblyChanged(start,end){
  if(!start||!end)return false;
  if(!start.pixels||!end.pixels)return start.signature!==end.signature;
  let count=0;
  for(let i=0;i<start.pixels.length;i+=4){
    const a=start.pixels,b=end.pixels;
    const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3]);
    if(d>32&&++count>=8)return true;
  }
  return false;
}
export function sampleCanvas(canvas,{keepPixels=false}={}){
  if(!(canvas?.videoWidth||canvas?.width)||!(canvas?.videoHeight||canvas?.height))return null;
  try{
    if(!ctx){
      const sampler=document.createElement('canvas');
      sampler.width=84;sampler.height=48;
      ctx=sampler.getContext('2d',{willReadFrequently:true});
    }
    ctx.clearRect(0,0,84,48);
    ctx.drawImage(canvas,0,0,84,48);
    const pixels=ctx.getImageData(0,0,84,48).data;
    const result=samplePixels(pixels);
    if(keepPixels)result.pixels=pixels;
    return result;
  }catch{ctx=null;return null}
}
export function blankBackground(id,samples){
  // Browser compositors may discard a WebGL back buffer immediately after a frame.
  const frames=samples.filter(s=>s?.hasPixels);
  if(!frames.length)return false;
  return frames.every(s=>s.contrast<22 || s.high<66 || (id==='rb-floating-lines'&&s.visible<.012));
}

// The card grid can miss a one-pixel stroke or a fast entry animation. Compare
// decoded RGB pixels in the player before scaling, without its buttons or labels.
export async function checkVideoPixels(peaks,hosts=document.querySelectorAll('[data-preview]')){
  return Promise.all([...hosts].map(async (host,i)=>{
    const video=host.shadowRoot?.querySelector('video');
    if(!video||!video.videoWidth||!Number.isFinite(video.duration)||video.videoWidth*video.videoHeight>4000000)return null;
    const canvas=document.createElement('canvas');
    canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const oldTime=video.currentTime,playing=!video.paused;
    video.pause();
    const seek=time=>new Promise(done=>{
      const ready=()=>{clearTimeout(timeout);video.removeEventListener('seeked',ready);done(!video.seeking)};
      const timeout=setTimeout(ready,1250);
      video.addEventListener('seeked',ready);video.currentTime=time;
    });
    try{
      let first,changed=0,hits=0,range=0;
      const digest=[];
      const swatches=[];
      const times=new Set([0,.07,.15,.24,.36,.52,.68,.84,.94]);
      if(peaks[i]>0&&peaks[i]<1)times.add(peaks[i]);
      for(const time of times){
        if(!await seek(video.duration*time))continue;
        ctx.drawImage(video,0,0);
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        digest.push(...new Uint8Array(await crypto.subtle.digest('SHA-256',pixels)));
        let delta=0,min=255,max=0,minR=255,maxR=0,minG=255,maxG=0,minB=255,maxB=0;
        for(let p=0;p<pixels.length;p+=4){
          const r=pixels[p],g=pixels[p+1],b=pixels[p+2],v=.3*r+.55*g+.15*b;
          min=Math.min(min,v);max=Math.max(max,v);
          minR=Math.min(minR,r);maxR=Math.max(maxR,r);
          minG=Math.min(minG,g);maxG=Math.max(maxG,g);
          minB=Math.min(minB,b);maxB=Math.max(maxB,b);
          if(first&&Math.max(Math.abs(r-first[p]),Math.abs(g-first[p+1]),Math.abs(b-first[p+2]))>=22)delta++;
        }
        first??=pixels;range=Math.max(range,max-min,maxR-minR,maxG-minG,maxB-minB);changed=Math.max(changed,delta);
        if(delta>=32)hits++;
        // VGPU Colours fills the entire viewport with one cycling colour.
        // An error message or a page going from blank to a still is not a cycle.
        if(host.dataset.preview==='motion-vgpu-colours'&&
          Math.max(maxR-minR,maxG-minG,maxB-minB)<24&&Math.max(maxR,maxG,maxB)-Math.min(minR,minG,minB)>64){
          const rgb=[maxR,maxG,maxB];
          if(swatches.every(prev=>rgb.some((value,k)=>Math.abs(value-prev[k])>=32)))swatches.push(rgb);
        }
      }
      if(host.dataset.preview==='motion-vgpu-colours'){
        if(swatches.length<3||changed<canvas.width*canvas.height*.95)return null;
        range=Math.max(...[0,1,2].map(k=>Math.max(...swatches.map(s=>s[k]))-Math.min(...swatches.map(s=>s[k]))));
      }
      return {changed,hits,range,digest};
    }catch{return null}
    finally{video.currentTime=oldTime;if(playing)await video.play().catch(()=>{})}
  }));
}
