// Original Motion Atlas visual studies. These are illustrative interpretations,
// not upstream component implementations.
const hosts=new Map();
let catalog;
const data=fetch('/resources.json').then(r=>r.json()).then(d=>{
  catalog=new Map(d.items.map(x=>[x.id,x]));
}).catch(()=>{catalog=new Map()});
const localIds=new Set(await fetch('/api/local-previews').then(r=>r.json()).then(x=>x.ids).catch(()=>[]));
export const getPreviewMode=id=>localIds.has(id)?'local':'illustration';
let localRuntime;
const hash=s=>Array.from(s).reduce((v,c)=>(v*31+c.charCodeAt(0))>>>0,7);
const tau=Math.PI*2;
const css=':host{display:block;width:100%;height:100%;position:relative;overflow:hidden;background:#101322}canvas{display:block;width:100%;height:100%}button{position:absolute;bottom:8px;right:8px;background:#141729d9;color:#e9e9ff;border:1px solid #ffffff40;border-radius:20px;font:11px system-ui;padding:4px 9px;cursor:pointer}button:focus-visible{outline:2px solid white}';
function mountIllustration(host){
  const shadow=host.shadowRoot||host.attachShadow({mode:'open'});
  shadow.innerHTML='<style>'+css+'</style><canvas aria-hidden="true"></canvas><button type="button">暂停</button>';
  const canvas=shadow.querySelector('canvas'), ctx=canvas.getContext('2d'), button=shadow.querySelector('button');
  const id=host.dataset.preview, seed=hash(id), hue=195+seed%95;
  const item=catalog?.get(id), name=item?.name || (id==='rb-aurora'?'Aurora':id.split('-').slice(1).join(' '));
  const category=item?.category || (id==='rb-aurora'?'background':'text');
  const kind=/particle|star|spark|snow|confetti|galaxy|dust/i.test(id+' '+name)?'particles':
    /orbit|sphere|orb|circle|ring|radar|ripple/i.test(id+' '+name)?'orbit':
    /beam|laser|light|ray|shine|glow/i.test(id+' '+name)?'beam':
    /wave|silk|aurora|plasma|fluid|gradient|flow/i.test(id+' '+name)?'wave':category;
  let w=1,h=1,frame=0,time=.4,last=0,visible=true,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let px=.5,py=.5,click=-10;
  const events=new AbortController(),opt={signal:events.signal};
  function resize(){
    w=Math.max(1,host.clientWidth);h=Math.max(1,host.clientHeight);
    const d=Math.min(devicePixelRatio||1,1.6);
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);draw();
  }
  const color=(l,a=1,shift=0)=>'hsla('+((hue+shift)%360)+',85%,'+l+'%,'+a+')';
  function draw(){
    const t=time, m=Math.min(w,h);
    const bg=ctx.createLinearGradient(0,0,w,h);
    bg.addColorStop(0,'#101221');bg.addColorStop(1,'hsl('+hue+',44%,12%)');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.lineWidth=1;
    if(kind==='wave'||kind==='background'||kind==='beam'){
      ctx.globalCompositeOperation='lighter';
      for(let j=0;j<46;j++){
        ctx.beginPath();
        for(let i=0;i<=75;i++){
          const x=i/75, y=.51+Math.sin(x*5+t*.65+j*.033)*.18+
            Math.cos(x*8-t*.48+j*.07)*.09+(j-23)*.006;
          const bend=Math.exp(-Math.pow(x-px,2)*22)*(py-.5)*.35;
          if(i===0)ctx.moveTo(x*w,(y+bend)*h);else ctx.lineTo(x*w,(y+bend)*h);
        }
        ctx.strokeStyle=color(52+j*.55,.13,Math.sin(j*.12+t*.3)*28);ctx.stroke();
      }
      ctx.globalCompositeOperation='source-over';
    }else if(kind==='particles'||kind==='loading'||kind==='ai'||kind==='icon'||kind==='orbit'){
      const count=kind==='particles'?140:64;
      for(let i=0;i<count;i++){
        const a=i*2.39996+t*(.22+(i%4)*.035), r=m*(.07+Math.sqrt(i/count)*.35);
        const x=w*.5+Math.cos(a)*r, y=h*.5+Math.sin(a)*r*.72;
        ctx.beginPath();ctx.arc(x,y,1+(i%5)*.48,0,tau);ctx.fillStyle=color(55+i%28,.65,i%36);ctx.fill();
        if(kind==='orbit'||kind==='ai'){ctx.beginPath();ctx.arc(w*.5,h*.5,r,0,tau);ctx.strokeStyle=color(58,.065);ctx.stroke();}
      }
    }else if(['card','layout','media','hero'].includes(kind)){
      for(let i=3;i>=0;i--){
        const cw=w*.38,ch=h*.46,x=w*.5-cw/2+(i-1.5)*w*.095,y=h*.5-ch/2+Math.sin(t+i*.7)*h*.035;
        ctx.save();ctx.translate(x+cw/2,y+ch/2);ctx.rotate((i-1.5)*.07);
        ctx.fillStyle=color(26+i*7,1,i*7);ctx.strokeStyle=color(72,.7);ctx.lineWidth=1;
        ctx.beginPath();ctx.roundRect(-cw/2,-ch/2,cw,ch,Math.min(12,m*.04));ctx.fill();ctx.stroke();
        ctx.restore();
      }
    }else if(['micro','navigation','form','transition'].includes(kind)){
      const bw=Math.min(w*.67,220),bh=Math.min(h*.31,48),x=(w-bw)/2,y=(h-bh)/2;
      ctx.fillStyle=color(23,1);ctx.beginPath();ctx.roundRect(x,y,bw,bh,bh/2);ctx.fill();
      ctx.fillStyle=color(50,.85);ctx.beginPath();ctx.roundRect(x+4+(.5+.5*Math.sin(t*1.3))*(bw/2-4),y+4,bw/2-8,bh-8,bh/2);ctx.fill();
    }else{
      const word=(name||'Motion').replace(/[-_]/g,' ').slice(0,20);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+Math.min(w/Math.max(5,word.length)*1.5,m*.34)+'px system-ui';
      ctx.shadowColor=color(60);ctx.shadowBlur=14;
      for(let i=0;i<word.length;i++){
        const size=ctx.measureText(word).width, char=ctx.measureText(word[i]).width;
        const start=w/2-size/2+ctx.measureText(word.slice(0,i)).width+char/2;
        ctx.fillStyle=color(70+Math.sin(t*2+i*.5)*12);ctx.fillText(word[i],start,h*.5+Math.sin(t*2+i*.55)*m*.045);
      }
      ctx.shadowBlur=0;
    }
    if(t-click<1){
      const r=(t-click)*m*.3;
      ctx.strokeStyle=color(80,1-(t-click));ctx.beginPath();ctx.arc(px*w,py*h,Math.max(1,r),0,tau);ctx.stroke();
    }
  }
  function tick(now){
    frame=0;if(!visible||document.hidden)return;
    if(!paused){if(last)time+=Math.min(.06,(now-last)/1000);last=now;draw();frame=requestAnimationFrame(tick);}
    else {last=0;draw();}
  }
  function sync(){cancelAnimationFrame(frame);frame=0;last=0;if(visible&&!document.hidden)frame=requestAnimationFrame(tick);}
  button.textContent=paused?'播放':'暂停';
  button.addEventListener('click',()=>{paused=!paused;button.textContent=paused?'播放':'暂停';sync()},opt);
  host.addEventListener('pointermove',e=>{const r=host.getBoundingClientRect();px=(e.clientX-r.left)/r.width;py=(e.clientY-r.top)/r.height;if(paused)draw()},opt);
  host.addEventListener('pointerdown',()=>{click=time;draw()},opt);
  document.addEventListener('visibilitychange',sync,opt);
  const ro=new ResizeObserver(resize);ro.observe(host);resize();sync();
  return {visibility(v){visible=v;sync()},dispose(){cancelAnimationFrame(frame);ro.disconnect();events.abort();shadow.innerHTML=''}};
}
function mount(host){
  if(!localIds.has(host.dataset.preview))return mountIllustration(host);
  const shadow=host.shadowRoot||host.attachShadow({mode:'open'});
  shadow.innerHTML='<style>:host{display:block;width:100%;height:100%;overflow:hidden;color:#eeeaff;font:600 24px system-ui}.local-stage{width:100%;height:100%;position:relative;overflow:hidden;display:grid;place-items:center}.atlas-sample-card{padding:20px 32px}</style><link rel="stylesheet" href="/local-motion/preview.css"><div class="local-stage"></div>';
  const stage=shadow.querySelector('.local-stage');
  let dispose,dead=false,fallback;
  function fail(){
    if(dead||fallback)return;
    dispose?.();dispose=null;
    fallback=mountIllustration(host);
    const notice=document.createElement('span');
    notice.textContent='组件加载失败 · 原创示意';
    notice.style.cssText='position:absolute;top:8px;left:8px;background:#141729e8;color:#e9e9ff;border-radius:12px;padding:4px 8px;font:11px system-ui;pointer-events:none';
    shadow.append(notice);
  }
  localRuntime ||= import('/local-motion/preview.js');
  localRuntime.then(runtime=>{
    if(dead)return;
    dispose=runtime.mount(stage,host.dataset.preview,()=>queueMicrotask(fail));
  }).catch(fail);
  return {
    visibility(v){fallback?.visibility(v)},
    dispose(){dead=true;dispose?.();fallback?.dispose();shadow.innerHTML=''}
  };
}
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting&&!hosts.has(target)&&target.isConnected)hosts.set(target,mount(target));
    else hosts.get(target)?.visibility(isIntersecting);
  }
},{rootMargin:'50px'});
export function mountPreviews(root){data.then(()=>root.querySelectorAll('[data-preview]').forEach(el=>observer.observe(el)))}
export function disposePreviews(root){root.querySelectorAll('[data-preview]').forEach(el=>{observer.unobserve(el);hosts.get(el)?.dispose();hosts.delete(el)})}

