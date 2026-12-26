import React,{useEffect,useRef,useState} from 'react';
import {Toaster,toast} from 'sonner';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import AutoScroll from 'embla-carousel-auto-scroll';
import AutoHeight from 'embla-carousel-auto-height';
import Fade from 'embla-carousel-fade';
import ClassNames from 'embla-carousel-class-names';
import {WheelGesturesPlugin} from 'embla-carousel-wheel-gestures';

function Notification({variant}){
  const placed=/^(top|bottom)-/.test(variant);
  const position=placed?variant:'bottom-center';
  const rich=variant.startsWith('rich-colors-');
  function play(){
    const type=variant.replace('rich-colors-','');
    const msg=placed?'Saved · '+position.replace('-',' '):'Your draft is ready';
    toast.dismiss();
    if(type==='expand'){
      for(const title of ['Draft saved','Files synced','Ready to preview'])toast(title);
    }else if(type==='custom')toast(<div style={{display:'flex',gap:12,alignItems:'center'}}>
      <img width="52" height="40" alt="" src="/studio-v2/matter.webp" style={{borderRadius:6}}/>
      <div><strong>Artwork saved</strong><div>Cover image · WebP</div></div>
    </div>);
    else if(type==='headless')toast.custom(t=><button onClick={()=>toast.dismiss(t)}
      style={{borderRadius:14,padding:24,background:'#262136',color:'white'}}>{msg} · Close</button>);
    else if(type==='promise')toast.promise(new Promise(done=>setTimeout(done,1300)),{loading:'Preparing preview…',success:msg});
    else if(['success','error','info','warning','loading'].includes(type))toast[type](({error:'Unable to save',loading:'Saving draft…',warning:'Check your changes'})[type]||msg);
    else toast(msg,{description:type==='description'?'Edited a moment ago':undefined,
      action:type==='action'?{label:'Open',onClick:()=>{}}:undefined,cancel:type==='cancel'?{label:'Cancel',onClick:()=>{}}:undefined});
  }
  useEffect(()=>{const t=setTimeout(play,180);return ()=>clearTimeout(t)},[]);
  return <><button className="rounded-xl bg-neutral-900 px-6 py-3 text-white" onClick={play}>{placed?position.replace('-',' '):'Show notification'}</button>
    <Toaster position={position} richColors={rich} expand={variant==='expand'} closeButton={variant==='close-button'}/></>;
}
function Utility({variant}){
  const [on,toggle]=useState(false);
  useEffect(()=>{const timer=setInterval(()=>toggle(x=>!x),1400);return ()=>clearInterval(timer)},[]);
  const effect={
    'animate-spin':'animate-spin rounded-full border-8 border-indigo-200 border-t-indigo-600',
    'animate-bounce':'animate-bounce rounded-full bg-indigo-500','animate-ping':'animate-ping rounded-full bg-violet-500',
    'animate-pulse':'animate-pulse rounded-xl bg-indigo-500','transition-colors':'transition-colors '+(on?'bg-pink-600':'bg-indigo-500'),
    'transition-opacity':'transition-opacity bg-indigo-500 '+(on?'opacity-15':'opacity-100'),
    'transition-shadow':'transition-shadow bg-white '+(on?'shadow-2xl':'shadow-sm'),
    'transition-transform':'transition-transform bg-indigo-500 '+(on?'scale-125 rotate-45':'scale-100'),
    'transition-discrete':'transition-all transition-discrete bg-indigo-500 '+(on?'hidden opacity-0':'block opacity-100 starting:opacity-0'),
    'transition-all':'transition-all '+(on?'bg-violet-600 scale-125 rotate-45':'bg-indigo-500')
  }[variant];
  return <button aria-label={variant} onClick={()=>toggle(!on)} className="grid size-64 place-items-center"><i className={'size-24 duration-500 '+effect}/></button>;
}
function Slider({variant:v}){
  const [count,extend]=useState(9),[selected,select]=useState(0),[progress,update]=useState(0);
  const picker=v.startsWith('ios-'),vertical=picker||v==='y-axis',rtl=v==='right-to-left';
  const plugins={'autoplay':Autoplay,'auto-scroll':AutoScroll,'auto-height':AutoHeight,fade:Fade,'class-names':ClassNames,'wheel-gestures':WheelGesturesPlugin};
  const [viewport,api]=useEmblaCarousel({axis:vertical?'y':'x',loop:['loop','ios-style-picker-loop','auto-scroll','autoplay'].includes(v),
    direction:rtl?'rtl':'ltr',align:v==='align'?'start':'center',dragFree:v==='drag-free',skipSnaps:v==='drag-free-snap',
    slidesToScroll:v==='slides-to-scroll'?2:1,containScroll:picker?false:'trimSnaps'},
    plugins[v]?[plugins[v]({delay:1900})]:[]);
  const container=useRef();
  useEffect(()=>{
    if(!api)return;
    const move=()=>{select(api.selectedScrollSnap());update(api.scrollProgress());
      api.slideNodes().forEach((node,i)=>{
        const distance=Math.min(1,Math.abs(api.scrollSnapList()[i]-api.scrollProgress())*api.scrollSnapList().length);
        if(picker||v==='scale')node.style.scale=1-.23*distance;
        if(picker||v==='opacity'||v==='class-names')node.style.opacity=1-.68*distance;
        if(v==='parallax')node.firstChild.style.transform='translateX('+((api.scrollSnapList()[i]-api.scrollProgress())*130)+'%)';
      });
    };
    const next=()=>{if(!api.canScrollNext()&&v==='infinite-scroll')extend(n=>Math.min(n+6,90))};
    api.on('scroll',move).on('select',next).on('reInit',move);move();
    return ()=>{api.off('scroll',move).off('select',next).off('reInit',move)};
  },[api]);
  const bar=['progress','scroll-bar'].includes(v),thumb=v==='thumbnails';
  return <section style={{width:'95%'}} ref={container} role="region" aria-label="Slides" dir={rtl?'rtl':'ltr'}>
    <div ref={viewport} style={{overflow:'hidden',height:vertical?266:'auto'}}>
      <div style={{display:'flex',flexDirection:vertical?'column':'row',height:vertical?'100%':'auto',touchAction:vertical?'pan-x':'pan-y',alignItems:v==='auto-height'?'flex-start':'stretch'}}>
        {Array.from({length:count},(_,i)=><div key={i} style={{flex:'0 0 '+(picker?24:v==='slides-per-view'?33:v==='variable-widths'?38+16*(i%3):v==='fade'?100:67)+'%',padding:6,minHeight:0,minWidth:0,overflow:'hidden'}}>
          <div style={{height:vertical?'100%':v==='auto-height'?160+(i%3)*44:238,display:'grid',placeItems:'center',borderRadius:20,fontSize:picker?28:64,color:'white',background:'linear-gradient(125deg,hsl('+(205+i*23)+' 76% 65%),#372960)'}}>
            {v==='lazy-load'?<img loading="lazy" src={'/studio-v2/'+['matter','form','signal','studio'][i%4]+'.webp'} style={{width:'100%',height:238}}/>:String(i+1).padStart(2,'0')}
          </div></div>)}
      </div></div>
    <div style={{display:'flex',justifyContent:'center',gap:16,marginTop:12}}>
      <button aria-label="Previous" onClick={()=>api?.scrollPrev()}>←</button>
      {thumb?Array.from({length:count},(_,i)=><button onClick={()=>api.scrollTo(i)} key={i} style={{borderBottom:i===selected?'2px solid':''}}>{i+1}</button>):
        bar?<input type="range" aria-label="Scroll" value={Math.round(progress*100)} onChange={e=>api.scrollTo(Math.round(e.target.value*(api.scrollSnapList().length-1)/100))}/>:<span aria-live="polite">{selected+1} / {api?.scrollSnapList().length||count}</span>}
      <button aria-label="Next" onClick={()=>api?.scrollNext()}>→</button>
    </div></section>;
}
export default function Example({id}){
  const variant=id.slice(id.indexOf('-')+1);
  return id.startsWith('embla-')?<Slider variant={variant}/>:id.startsWith('sonner-')?<Notification variant={variant}/>:<Utility variant={variant}/>;
}
