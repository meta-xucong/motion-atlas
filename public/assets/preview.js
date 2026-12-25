// Original Motion Atlas visual studies. These are illustrative interpretations,
// not upstream component implementations.
import { studyFor } from './studies.js';
import {iconFor} from './catalog-art.js';
import { loadOriginal } from './original-scene.js';
import { drawScene } from './scenes.js';
import { createFeature,featured } from './featured.js';
import { canvasBackgrounds,frameProblem,sampleCanvas,blankBackground } from './preview-health.js';
const hosts=new Map();
export const previewCatalog = new Map();
const localIds=new Set(await fetch('/api/local-previews',{signal:AbortSignal.timeout(4000)}).then(r=>r.json()).then(x=>x.ids).catch(()=>[]));
const readPreviews=()=>fetch('/api/official-previews',{signal:AbortSignal.timeout(4500)}).then(r=>r.json());
const validManifest=data=>typeof data?.prefix==='string'&&/^\/local-motion\/real\/[a-f0-9-]+\/$/.test(data.prefix);
let official=await readPreviews().catch(()=>({}));
let enabled=validManifest(official);
export const recoveredIds=new Set(official.recovered||[]);
const realMode=id=>enabled&&official.modes?.[id];
export const previewNote=id=>realMode(id)&&typeof official.notes?.[id]==='string'?official.notes[id]:'';
export const installed=id=>Boolean(realMode(id)||localIds.has(id));
export const hasLiveComponent=id=>Boolean(realMode(id)&&official.synced?.[id]?.live);
export const getPreviewMode=id=>realMode(id)|| (localIds.has(id)?'local':previewCatalog.get(id)?.original?'own':previewCatalog.get(id)?.study?'study':'illustration');
let localRuntime,importAttempt=0;
function loadLocal(){
  if(!localRuntime){
    const src='/local-motion/preview.js'+(importAttempt?'?attempt='+importAttempt:'');
    localRuntime=import(src).catch(error=>{
      localRuntime=null;
      importAttempt++;
      throw error;
    });
  }
  return localRuntime;
}
const hash=s=>Array.from(s).reduce((v,c)=>(v*31+c.charCodeAt(0))>>>0,7);
const tau=Math.PI*2;
const css=`
  :host{display:block;width:100%;height:100%;position:relative;overflow:hidden;background:#100f0e}
  canvas{display:block;width:100%;height:100%}
  button{position:absolute;bottom:12px;right:12px;background:#0b0a09ab;color:#fff9f0;border:1px solid #fff7ea66;border-radius:30px;font:12px system-ui;padding:6px 12px;cursor:pointer}
  button:focus-visible{outline:2px solid white}
  button.compact{width:32px;height:32px;padding:0;display:grid;place-items:center;border-color:#ffffff55;backdrop-filter:blur(8px)}
  button[hidden]{display:none}
  button.compact:after{content:"";display:block;height:10px;width:4px;border-inline:2px solid currentColor}
  button.compact[data-paused=true]:after{width:0;height:0;border:6px solid transparent;border-left:9px solid currentColor;border-right:0;margin-left:2px}
`;

// Three studies on the same objects as the Studio gallery. Light is driven by
// pointer position, while Tilt rotates the whole card in perspective.
const photos = {
  'rb-glare-hover': ['form','glare'], 'ac-spotlight': ['signal','spot'], 'mp-tilt': ['matter','tilt'],
  'ac-3d-card': ['form','tilt'], 'ac-wobble-card': ['studio','tilt'], 'mp-spotlight': ['matter','spot'],
  'rb-spotlight-card': ['studio','spot'], 'ac-card-hover-effect': ['signal','glare']
};
function mountPhoto(host,shadow,[file,effect]){
  shadow.innerHTML = `<style>
    :host{display:block;position:relative;overflow:hidden;width:100%;height:100%;perspective:950px;background:#1a1512;container-type:size}
    figure{margin:0;position:absolute;inset:0;transition:transform .55s cubic-bezier(.22,1,.36,1)}
    img{width:100%;height:100%;object-fit:cover;object-position:${file==='form'?'24%':'50%'} center;display:block}
    .glare:after,.spot:after{content:"";position:absolute;inset:0;pointer-events:none}
    .glare:after{background:linear-gradient(115deg,transparent 39%,#fff3 46%,#fff9 50%,#fff1 56%,transparent 62%) center/330% 100%;background-position:110% 0;mix-blend-mode:screen}
    .active .glare:after{animation:sweep 1.25s cubic-bezier(.2,.65,.35,1) forwards}
    .spot:after{background:radial-gradient(ellipse 60% 78% at var(--x,50%) var(--y,40%),#ffffff3d,transparent 55%,#03041b6e);transition:opacity .4s;opacity:.46}
    .active .spot:after{opacity:1}
    .active .tilt{transform:rotateX(var(--rx)) rotateY(var(--ry)) scale(1.135);transition-duration:.18s}
    :host([data-size=large]) .tilt{width:min(85cqw,111cqh);height:min(66cqw,86cqh);margin:auto;box-shadow:0 22px 45px #07060687}
    :host([data-size=large]) .active .tilt{transform:rotateX(var(--rx)) rotateY(var(--ry))}
    @keyframes sweep{to{background-position:-10% 0}}
    @keyframes pass{0%{background-position:110% 0}44%,100%{background-position:-10% 0}}
    @keyframes tilt{0%,100%{transform:scale(1.09) rotateX(5deg) rotateY(-8deg)}50%{transform:scale(1.09) rotateX(-5deg) rotateY(8deg)}}
    @keyframes glow{from{transform:translate(-17%,6%)}to{transform:translate(17%,-6%)}}
    @media(prefers-reduced-motion:no-preference){
      .playing:not(.active) .glare:after{animation:pass 4s ease-in-out infinite}
      .playing:not(.active) .tilt{animation:tilt 5s ease-in-out infinite}
      .playing:not(.active) .spot:after{inset:-30%;opacity:1;animation:glow 2.4s ease-in-out infinite alternate}
    }
    @media(prefers-reduced-motion:reduce){figure,.active .tilt,:host([data-size=large]) .active .tilt{transition:none;transform:none}.active .glare:after{animation:none;background-position:50%}}
  </style><div><figure class="${effect}"><img alt="" draggable="false" src="/studio-v2/${file}.webp"></figure></div>`;
  const panel=shadow.querySelector('div');
  const events=new AbortController(), opt={signal:events.signal};
  function point(e){
    const rect=host.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
    panel.classList.add('active');
    panel.style.setProperty('--x',x*100+'%');
    panel.style.setProperty('--y',y*100+'%');
    panel.style.setProperty('--rx',(0.5-y)*22+'deg');
    panel.style.setProperty('--ry',(x-0.5)*24+'deg');
  }
  const reset=()=>panel.classList.remove('active');
  for(const event of ['pointerenter','pointerdown','pointermove'])host.addEventListener(event,point,opt);
  for(const event of ['pointerleave','pointercancel'])host.addEventListener(event,reset,opt);
  panel.classList.add('playing');
  return {visibility(v){panel.classList.toggle('playing',v);if(!v)reset()},dispose(){events.abort();shadow.replaceChildren()}};
}
function mountScroll(host,shadow,id){
  const large=host.dataset.size==='large';
  const enter=id==='mp-in-view', trace=id==='ac-tracing-beam';
  const projects=[['form','Form Studies'],['signal','Signal Field'],['matter','Matter Lab']];
  shadow.innerHTML=`<style>
    :host{display:block;width:100%;height:100%;background:#100f0e;position:relative;overflow:hidden;color:#fff8f0;container-type:size}
    .pages{position:absolute;inset:0;overflow:auto;scrollbar-width:none}
    .frame{position:relative;height:100cqh;display:flex;align-items:center;justify-content:center;gap:4cqw;overflow:hidden}
    img{width:100%;height:100%;object-fit:cover;filter:brightness(.68)}
    .title{position:absolute;font:400 min(9cqw,17cqh) Georgia,serif;text-shadow:0 1px 18px #0008}
    .enter img{position:absolute;inset:0}
    .progress{left:46%}
    .progress img{filter:none}
    .progress .title{display:none}
    .trace .frame{height:52cqh;justify-content:flex-start;padding-left:22cqw}
    .trace img{width:26cqw;height:41cqh;filter:none}
    .trace .title{font-size:min(5cqw,9cqh);position:relative}
    .rail{position:absolute;pointer-events:none;left:6%;top:61%;background:#fff5;height:3px;width:34%}
    .rail b{display:block;background:#fff2cf;box-shadow:0 0 12px #ffbd63;width:100%;height:100%;transform-origin:top left}
    .trace+.rail{top:8%;left:12%;width:2px;height:84%}
    .trace+.rail b:after{content:'';position:absolute;bottom:-5px;left:-4px;width:10px;height:10px;border-radius:50%;background:#fff6dc;box-shadow:0 0 8px 5px #ff9b3677}
    output{position:absolute;top:37%;left:6%;font:500 min(11cqw,19cqh)/1 Arial;letter-spacing:-.055em;pointer-events:none}
    button{position:absolute;bottom:12px;right:12px;background:#0b0a09ab;color:#fff9f0;border:1px solid #fff7ea66;border-radius:30px;font:12px system-ui;padding:6px 12px;cursor:pointer}
  </style><div class="pages ${enter?'enter':trace?'trace':'progress'}" ${large?'tabindex="0" aria-label="上下滚动查看效果"':''}>
    ${projects.map(([img,title])=>'<div class="frame"><img alt="" src="/studio-v2/'+img+'.webp"><span class="title">'+title+'</span></div>').join('')}
  </div>${enter?'':'<div class="rail"><b></b></div>'}${enter||trace?'':'<output aria-live="off"></output>'}<button type="button"></button>`;
  const pages=shadow.querySelector('.pages'),button=shadow.querySelector('button');
  const fill=shadow.querySelector('b'),percent=shadow.querySelector('output');
  const frames=Array.from(pages.children);
  if(!large) pages.style.overflow='hidden';
  let frame=0, paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time=trace ? 2 : enter ? .5 : 3, last=0, visible=true;
  const events=new AbortController(),opt={signal:events.signal};
  function paint(){
    const h=pages.clientHeight;
    const t=pages.scrollTop/Math.max(1,pages.scrollHeight-h);
    if(fill)fill.style.transform=trace?'scaleY('+(.11+t*.88)+')':'scaleX('+t+')';
    if(percent)percent.textContent=Math.round(t*100)+'%';
    if(enter && h)frames.forEach(el=>{
      const offset=(el.offsetTop-pages.scrollTop)/h;
      const reveal=Math.max(0,1-Math.abs(offset)*1.32);
      el.style.opacity=.16+.84*reveal;
      el.lastElementChild.style.transform='translateY('+offset*75+'px)';
    });
  }
  function tick(now){
    if(last)time+=Math.min(75,now-last)/1000;
    last=now;
    const value=.5-.5*Math.cos(time*.62);
    pages.scrollTop=(pages.scrollHeight-pages.clientHeight)*value;
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    button.textContent=paused?'播放':'暂停';
    button.hidden=!large&&!paused;
    cancelAnimationFrame(frame);last=0;
    if(!paused&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function manual(){
    if(paused)return;
    paused=true;sync();
  }
  if(large)for(const type of ['wheel','pointerdown','keydown'])pages.addEventListener(type,manual,{...opt,passive:true});
  pages.addEventListener('scroll',paint,opt);
  button.addEventListener('click',()=>{
    if(paused)time=Math.acos(1-2*pages.scrollTop/Math.max(1,pages.scrollHeight-pages.clientHeight))/.62;
    paused=!paused;sync();
  },opt);
  document.addEventListener('visibilitychange',sync,opt);
  const ro=new ResizeObserver(paint);ro.observe(pages);paint();sync();
  return {visibility(v){visible=v;sync()},dispose(){cancelAnimationFrame(frame);events.abort();ro.disconnect();shadow.replaceChildren()}};
}
function mountIllustration(host){
  const shadow=host.shadowRoot||host.attachShadow({mode:'open'});
  if(photos[host.dataset.preview])return mountPhoto(host,shadow,photos[host.dataset.preview]);
  if(['mp-in-view','mp-scroll-progress','ac-tracing-beam'].includes(host.dataset.preview))
    return mountScroll(host,shadow,host.dataset.preview);
  shadow.innerHTML='<style>'+css+'</style><canvas aria-hidden="true"></canvas><button type="button">暂停</button>';
  const canvas=shadow.querySelector('canvas'), ctx=canvas.getContext('2d'), button=shadow.querySelector('button');
  const id=host.dataset.preview, seed=hash(id), hue=[32,198,226,13,268,166][seed%6];
  const feature=createFeature(id);
  const item=previewCatalog.get(id), name=item?.name || (id==='rb-aurora'?'Aurora':id.split('-').slice(1).join(' '));
  const compact=feature||item?.study||item?.original;
  if(compact)button.className='compact';
  const category=item?.category || (id==='rb-aurora'?'background':'text');
  const kind=/particle|star|spark|snow|confetti|galaxy|dust/i.test(id+' '+name)?'particles':
    /orbit|sphere|orb|circle|ring|radar|ripple/i.test(id+' '+name)?'orbit':
    /beam|laser|light|ray|shine|glow/i.test(id+' '+name)?'beam':
    /wave|silk|aurora|plasma|fluid|gradient|flow/i.test(id+' '+name)?'wave':category;
  const letters=category==='text'&&!item?.study&&!item?.original;
  // Start in the middle of the action, not the long rest between cycles.
  const startTime=id==='rb-rotating-text' ? .08 : id==='rb-click-spark' ? .15 :
    item?.study==='button' ? .16 : item?.study ? .43 : letters ? .42 : 1.25;
  let w=1,h=1,frame=0,time=startTime,last=0,visible=true,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let px=.5,py=.5,click=-10,active=false,held=false;
  const history=[];
  let presses=0;
  const study=item?.study||item?.original ? drawScene : studyFor(id,category);
  const events=new AbortController(),opt={signal:events.signal};
  function resize(){
    w=Math.max(1,host.clientWidth);h=Math.max(1,host.clientHeight);
    const d=Math.min(devicePixelRatio||1,1.6,Math.sqrt(950000/(w*h)));
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);draw();
  }
  const color=(l,a=1,shift=0)=>'hsla('+((hue+shift)%360)+',85%,'+l+'%,'+a+')';
  function draw(){
    const t=time, m=Math.min(w,h);
    if(feature){
      ctx.save();
      try{feature.paint({ctx,w,h,t,px,py,click,held,active})}finally{ctx.restore()}
      return;
    }
    const bg=ctx.createLinearGradient(0,0,w,h);
    bg.addColorStop(0,'#0b0a09');bg.addColorStop(1,'hsl('+hue+',36%,14%)');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.lineWidth=1;
    if (study) {
      ctx.save();
      try {study({ctx,w,h,t,px,py,color,id,click,active,held,history,presses,item,seed})} finally {ctx.restore()}
    }else if(category==='text' && !id.includes('circular')){
      ctx.textAlign='center';ctx.textBaseline='middle';
      const value=id==='rb-count-up'?Math.round(2400*(1-(1-(t%5)/5)**3)).toLocaleString() :
        id==='rb-rotating-text'?['Motion','Design','Atlas'][Math.floor(t/2.5)%3]:name;
      const size=Math.min(w/Math.max(5,value.length)*1.54,m*.34);
      ctx.font='500 '+size+'px Georgia,serif';
      const shine=/shiny|shimmer|gradient/.test(id);
      const spacing=ctx.measureText(value).width;
      let offset=(w-spacing)/2;
      for(let i=0;i<value.length;i++){
        const char=ctx.measureText(value[i]).width;
        const phase=id==='rb-rotating-text'?t/2.5%1:(t*.34-i*.026+5)%1;
        const lift=Math.sin(phase*tau);
        const opacity=paused||shine ? 1 : Math.min(1,phase*7,(1-phase)*9);
        if(!paused && id==='rb-text-type' && i>=1+t*5%(value.length+5))continue;
        ctx.fillStyle=color(shine?70+25*lift:87,opacity);
        ctx.save();ctx.translate(offset+char/2,h*.5);
        if(/fold/.test(id))ctx.scale(1,opacity);
        if(/roll|rotating/.test(id)){
          ctx.rotate((1-opacity)*.26);
          ctx.translate(0,(1-opacity)*size*(phase<.5?1:-1));
        }
        if(/split-text|text-effect/.test(id))ctx.translate((1-opacity)*(i%2?-1:1)*size*.7,0);
        if(id==='rb-text-pressure')ctx.scale(1,1+Math.exp(-.5*Math.abs(px*value.length-i)));
        if(id==='rb-curved-loop')ctx.translate(0,Math.cos(t+i*.45)*size*.48);
        if(id==='rb-echo-text'){
          for(let k=5;k>0;k--){ctx.globalAlpha=.08;ctx.fillText(value[i],k*size*.18*Math.sin(t),k*4)}
          ctx.globalAlpha=1;
        }
        if(/glitch|fuzzy/.test(id) && !paused){
          ctx.translate(Math.sin(Math.floor(t*20)*i)*2,Math.cos(i+t*27)*2);
          ctx.shadowColor='#ff6055';ctx.shadowOffsetX=3;
        }
        if(id==='rb-true-focus' && (i<5)!==(Math.floor(t*.84)%2===0))ctx.filter='blur(4px)';
        if(/blur|text-effect/.test(id) && opacity<1)ctx.filter='blur('+((1-opacity)*7)+'px)';
        const scramble=/scramble|shuffle|decrypted/.test(id)&&opacity<.9;
        if(id==='rb-stroke-text'){
          ctx.strokeStyle=color(76);ctx.setLineDash([size*.54,size*.09]);ctx.lineDashOffset=t*22;
          ctx.strokeText(value[i],0,0);
        }else ctx.fillText(scramble?String.fromCharCode(65+(i+Math.floor(t*15))%26):value[i],0,
          shine?0:(1-opacity)*size*(phase>.5?-1:1));
        ctx.restore();offset+=char;
      }
    }else if(id==='rb-circular-text'){
      const phrase='MOTION ATLAS · MOTION ATLAS · ';
      ctx.save();ctx.translate(w/2,h/2);ctx.rotate(t*.4);
      ctx.font='600 '+m*.077+'px Arial';ctx.fillStyle=color(84);
      for(const ch of phrase){ctx.fillText(ch,0,-m*.32);ctx.rotate(tau/phrase.length)}
      ctx.restore();
    }else if(kind==='wave'||kind==='background'||kind==='beam'){
      ctx.globalCompositeOperation='lighter';
      for(let j=0;j<46;j++){
        ctx.beginPath();
        for(let i=0;i<=75;i++){
          const x=i/75, y=.51+Math.sin(x*5+t*.65+j*.033)*.18+
            Math.cos(x*8-t*.48+j*.07)*.09+(j-23)*.006;
          const bend=Math.exp(-Math.pow(x-px,2)*22)*(py-.5)*.35;
          if(i===0)ctx.moveTo(x*w,(y+bend)*h);else ctx.lineTo(x*w,(y+bend)*h);
        }
        ctx.strokeStyle=color(52+j*.55,.29,Math.sin(j*.12+t*.3)*28);ctx.stroke();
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
    if(!paused){
      if(!last||now-last>=(feature?1000/50:item?.study&&host.dataset.size!=='large'?1000/36:0)){
        if(last)time+=Math.min(item?.study||item?.original?.renderer||id==='rb-click-spark' ? .32 : .095,(now-last)/1000)*(held&&id==='rb-hyperspeed'?2.8:1);
        last=now;draw();
      }
      frame=requestAnimationFrame(tick);
    }
    else {last=0;draw();}
  }
  function sync(){cancelAnimationFrame(frame);frame=0;last=0;if(visible&&!document.hidden)frame=requestAnimationFrame(tick);}
  function label(){
    button.hidden=host.dataset.size!=='large'&&!paused;
    button.title=paused?'播放':'暂停';button.setAttribute('aria-label',button.title);
    button.dataset.paused=String(paused);button.textContent=compact?'':button.title;
  }
  label();
  button.addEventListener('click',()=>{paused=!paused;label();sync()},opt);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{paused=e.matches;label();sync()},opt);
  function point(e){
    const r=host.getBoundingClientRect();
    active=true;px=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));py=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
    if(item?.study==='path'){history.push({x:px,y:py});if(history.length>42)history.shift()}
    if(paused)draw();
  }
  canvas.addEventListener('pointermove',point,opt);
  if(host.dataset.size==='large'&&['slider','split','path','drag','swipe','plot'].includes(item?.study))canvas.style.touchAction='none';
  if(item?.original&&host.dataset.size==='large')canvas.style.touchAction='none';
  if(['depth','scroll'].includes(item?.study) && host.dataset.size==='large'){
    canvas.style.touchAction='none';
    canvas.addEventListener('wheel',e=>{
      e.preventDefault();
      const from=active?py:.5+.48*Math.sin(time*.86-1.1);
      active=true;
      py=Math.min(1,Math.max(0,from+e.deltaY*(e.deltaMode===1?16:1)/Math.max(h,260)));
      draw();
    },{...opt,passive:false});
  }
  function leave(){history.length=0;active=held=false;px=py=.5;if(paused)draw()}
  canvas.addEventListener('pointerleave',leave,opt);
  canvas.addEventListener('pointercancel',leave,opt);
  canvas.addEventListener('pointerup',()=>{held=false},opt);
  canvas.addEventListener('pointerdown',e=>{held=true;click=time;presses++;point(e);draw()},opt);
  document.addEventListener('visibilitychange',sync,opt);
  const ro=new ResizeObserver(resize);ro.observe(host);resize();sync();
  return {visibility(v){visible=v;sync()},dispose(){cancelAnimationFrame(frame);ro.disconnect();events.abort();feature?.dispose();shadow.innerHTML=''}};
}
function setState(host,mode){
  host.dataset.mode=mode;
  host.dispatchEvent(new CustomEvent('previewstate',{bubbles:true,detail:mode}));
}
const observed=new WeakSet();
function hasContent(stage){
  if(!stage?.firstElementChild || /预览(暂)?不可用/.test(stage.textContent))return false;
  for(const el of stage.querySelectorAll('*')){
    const rect=el.getBoundingClientRect();
    if(rect.width<3||rect.height<3)continue;
    const style=getComputedStyle(el);
    if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)continue;
    if(el.localName==='canvas' && el.width>1 && el.height>1)return true;
    if(el.matches('.stage-viewport,.stage-content,.stage-hint'))continue;
    if(el.localName==='svg'||(el.localName==='img'&&el.naturalWidth) || style.backgroundImage!=='none' ||
      [...el.childNodes].some(n=>n.nodeType===3 && n.textContent.trim()))return true;
  }
  return false;
}
function mount(host){
  const id=host.dataset.preview;
  const shadow=host.shadowRoot||host.attachShadow({mode:'open'});
  const lifecycle=new AbortController();
  let release,example,deadline,probe,healthFrame;
  const disposeLocal=()=>{
    clearTimeout(deadline);
    clearTimeout(probe);
    cancelAnimationFrame(healthFrame);
    lifecycle.abort();
    release?.();release=null;
  };
  function illustrate(failed=false){
    if(lifecycle.signal.aborted)return;
    disposeLocal();
    try{
      example=mountIllustration(host);
      setState(host,failed?'fallback':previewCatalog.get(id)?.original?'own':previewCatalog.get(id)?.study?'study':'illustration');
    }catch{
      shadow.innerHTML='<span style="color:#efe6db;display:grid;place-items:center;height:100%">预览加载失败，请打开官方案例</span>';
      setState(host,'unavailable');
    }
  }
  const fail=()=>illustrate(true);
  const item=previewCatalog.get(id);
  if(realMode(id)&&host.dataset.original!=='true'){
    setState(host,'loading');
    shadow.innerHTML='<style>:host{display:grid;place-items:center;color:#eee7da;background:#161413;font:13px system-ui}</style><span>正在载入官方演示…</span>';
    deadline=setTimeout(fail,18000);
    const entry=official.synced?.[id];
    const synced=host.dataset.interactive==='true'&&entry?.live?entry.live:entry;
    const player=synced?import('./synced.js'):import(official.prefix+'player.js');
    player.then(mod=>{
      if(lifecycle.signal.aborted)return;
      release=mod.mount(host,shadow,item,official.prefix,mode=>{
        if(lifecycle.signal.aborted)return;
        if(mode==='error'){queueMicrotask(fail);return}
        clearTimeout(deadline);
        setState(host,mode);
      },synced);
    }).catch(fail);
  }else if(item?.original || item?.study==='symbol'){
    setState(host,'loading');
    const ready=item.original?loadOriginal(item):iconFor(id).decode();
    ready.then(()=>illustrate()).catch(()=>{
      if(lifecycle.signal.aborted)return;
      shadow.innerHTML='<span style="color:#efe6db;display:grid;place-items:center;height:100%">图像未载入，刷新后重试</span>';
      setState(host,'unavailable');
    });
  }else if(!localIds.has(id)||host.dataset.original==='true')illustrate();
  else {
    setState(host,'loading');
    shadow.innerHTML='<style>:host{display:block;position:relative;overflow:hidden;width:100%;height:100%;color:#eeeaff;font:600 24px system-ui}.local-stage{width:100%;height:100%;position:relative;overflow:hidden;display:grid;place-items:center}.atlas-sample-card{padding:20px 32px}.startup{position:absolute;inset:0;display:grid;place-items:center;background:#100f0e;color:#ddc9b5;font:13px system-ui;pointer-events:none}</style><div class="local-stage"></div><div class="startup">正在载入动效…</div>';
    const stage=shadow.querySelector('.local-stage');
    if(id==='rb-blur-text')stage.style.background='#1c1929';
    const link=document.createElement('link');
    link.rel='stylesheet';
    link.href='/local-motion/preview.css';
    const styles=new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=reject});
    shadow.prepend(link);
    deadline=setTimeout(fail,7500);
    const onGpuError=()=>queueMicrotask(fail);
    stage.addEventListener('webglcontextlost',onGpuError,{capture:true,signal:lifecycle.signal});
    stage.addEventListener('webglcontextcreationerror',onGpuError,{capture:true,signal:lifecycle.signal});
    stage.addEventListener('error',e=>{if(e.target.localName==='img')fail()},{capture:true,signal:lifecycle.signal});
    Promise.all([loadLocal(),styles]).then(([runtime])=>{
      if(lifecycle.signal.aborted)return;
      release=runtime.mount(stage,id,()=>queueMicrotask(fail));
      if(host.dataset.size!=='large'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const card=host.closest('article')||host;
        const replay=e=>{
          if(e.pointerType!=='mouse')return;
          if(['mp-disclosure','cu-expandable','au-tabs','cu-direction-aware-tabs','ld-liquid-gooey'].includes(id)){
            const buttons=[...stage.querySelectorAll('button,[role=tab],[data-demo-action]')];
            const tab=buttons.find(b=>b.getAttribute('aria-selected')==='false');
            const target=tab||buttons[buttons.length-1];
            if(id==='au-tabs')target?.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,button:0}));
            target?.click();
          }
          if(id==='rb-click-spark'){
            const t=stage.querySelector('button')||stage.firstElementChild;
            const r=t?.getBoundingClientRect();
            if(r)t.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2}));
          }
        };
        card.addEventListener('pointerenter',replay,{signal:lifecycle.signal});
      }
      let tries=0;
      function check(){
        if(lifecycle.signal.aborted)return;
        const gpu=canvasBackgrounds.has(id);
        const visible=hasContent(stage)&&!frameProblem(id,stage);
        if(!visible && ++tries<(id==='rb-shuffle'?32:16)){probe=setTimeout(check,180);return}
        if(!visible)return fail();
        clearTimeout(deadline);
        shadow.querySelector('.startup')?.remove();
        setState(host,'local');
        if(gpu){
          const frames=[];
          const inspect=()=>{
            if(lifecycle.signal.aborted||document.hidden||!host.isConnected)return;
            const sample=sampleCanvas(stage.querySelector('canvas'));
            if(sample)frames.push(sample);
            if(sample?.high>0&&!blankBackground(id,[sample]))return;
            if(frames.length>=6){if(blankBackground(id,frames))fail();return}
            if(!sample)return;
            probe=setTimeout(()=>{healthFrame=requestAnimationFrame(inspect)},270);
          };
          probe=setTimeout(()=>{healthFrame=requestAnimationFrame(inspect)},540);
        }
      }
      probe=setTimeout(check,100);
    }).catch(fail);
  }
  return {
    visibility(v){example?.visibility(v)},
    dispose(){disposeLocal();example?.dispose();shadow.replaceChildren();delete host.dataset.mode}
  };
}
function unmount(el){
  hosts.get(el)?.dispose();
  hosts.delete(el);
}
const onScreen=new Set();
let focused;
function syncPreview(target){
  const visible=onScreen.has(target)&&(!focused||focused===target)&&!document.hidden;
  if(visible&&!hosts.has(target))hosts.set(target,mount(target));
  else if(!visible&&(installed(target.dataset.preview)||(!onScreen.has(target)&&featured.includes(target.dataset.preview))))unmount(target);
  else hosts.get(target)?.visibility(visible);
}
export function focusPreview(target){
  focused=target;
  for(const el of onScreen)syncPreview(el);
}
document.addEventListener('visibilitychange',()=>{for(const el of onScreen)syncPreview(el)});
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!observed.has(target)||!target.isConnected)continue;
    if(isIntersecting)onScreen.add(target);else onScreen.delete(target);
    syncPreview(target);
  }
},{rootMargin:'80px'});
export function mountPreviews(root){
  for(const el of root.querySelectorAll('[data-preview]')){
    observed.add(el);observer.observe(el);
  }
}
export function disposePreviews(root){
  for(const el of root.querySelectorAll('[data-preview]')){
    observed.delete(el);onScreen.delete(el);observer.unobserve(el);unmount(el);
  }
}

// Keep an open demo and its controls together. Never rebuild the search,
// handoff selection or composer just to pick up newly verified cards.
export async function refreshPreviews(){
  const active=()=>focused||document.querySelector('dialog[open]');
  if(active())return false;
  const next=await readPreviews();
  if(!validManifest(next)||active())return false;
  const changed=new Set();
  for(const [id,row] of Object.entries(next.synced||{})){
    const old=official.synced?.[id];
    const item=previewCatalog.get(id);
    if(item?.material&&row.quality)item.material.quality=row.quality;
    if(old&&old.file===row.file&&old.mode===row.mode&&old.live?.file===row.live?.file&&next.prefix===official.prefix)continue;
    changed.add(id);
  }
  official=next;
  enabled=true;
  if(changed.size){
    for(const el of [...hosts.keys()]){
      if(!changed.has(el.dataset.preview)||el.dataset.original==='true')continue;
      unmount(el);
      if(el.isConnected&&observed.has(el))syncPreview(el);
    }
    document.dispatchEvent(new CustomEvent('previewsynced',{detail:changed}));
  }
  return true;
}
