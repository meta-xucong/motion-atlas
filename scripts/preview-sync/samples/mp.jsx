import React,{useEffect,useRef,useState} from 'react';
import {Aperture,Globe,Music2,PenTool,Sun} from 'lucide-react';
import {art,palette,titles,Replay} from './shared.jsx';

function Counter({Number}){
  const [amount,set]=useState(1736);
  const update=()=>set(n=>n===1736?4928:1736);
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const first=setTimeout(update,740),timer=setInterval(update,2450);
    return ()=>{clearTimeout(first);clearInterval(timer)};
  },[]);
  return <button className="text-8xl font-semibold tabular-nums cursor-pointer" aria-label="切换数值" onClick={update}><Number value={amount}/></button>;
}
function Gallery({C,progress}){
  const scroll=useRef(null);
  return <div ref={scroll} className="relative w-full h-full overflow-y-auto">
    {progress&&<C.ScrollProgress className="sticky z-10 h-2 bg-indigo-500" containerRef={scroll}/>}
    {titles.map((title,i)=>{
      const content=<figure className="my-8 mx-auto w-96">{art(i,'rounded-2xl h-60 w-full object-cover')}<figcaption className="text-xl mt-2 font-semibold">{title}</figcaption></figure>;
      return progress?<React.Fragment key={title}>{content}</React.Fragment>:
        <C.InView key={title} variants={{hidden:{opacity:0,y:64,scale:.8},visible:{opacity:1,y:0,scale:1}}}
          transition={{duration:.65}} viewOptions={{amount:.26}}>{content}</C.InView>;
    })}
  </div>;
}

export default function Sample({C,id}){
  switch(id){
    case 'mp-animated-background':return <div className="flex gap-2 p-2 border rounded-2xl bg-white">
      <C.AnimatedBackground className="rounded-lg bg-indigo-200" defaultValue="Matter" enableHover>
        {titles.map(name=><button key={name} data-id={name} className="px-6 py-3 text-lg font-medium">{name}</button>)}
      </C.AnimatedBackground>
    </div>;
    case 'mp-animated-number':return <Counter Number={C.AnimatedNumber}/>;
    case 'mp-sliding-number':return <Counter Number={C.SlidingNumber}/>;
    case 'mp-border-trail':return <div className="relative bg-zinc-900 rounded-2xl px-12 py-8 text-xl text-white">
      <C.BorderTrail size={75} className="bg-sky-300" transition={{duration:2.8,repeat:Infinity,ease:'linear'}}/>Border trail
    </div>;
    case 'mp-disclosure':return <C.Disclosure className="bg-white border rounded-xl px-6 w-80">
      <C.DisclosureTrigger><button className="py-4 text-left w-full cursor-pointer text-lg font-bold">Project files　＋</button></C.DisclosureTrigger>
      <C.DisclosureContent><div className="flex items-center gap-4 pb-4">{art(1,'rounded-lg h-14 w-20 object-cover')}Form.webp</div></C.DisclosureContent>
    </C.Disclosure>;
    case 'mp-dock':return <C.Dock className="bg-zinc-200">
      {[Globe,Music2,Aperture,PenTool,Sun].map((Icon,i)=><C.DockItem key={i}>
        <C.DockIcon><span className="grid place-items-center aspect-square rounded-xl text-white w-full" style={{background:palette[i]}}><Icon size="58%"/></span></C.DockIcon>
        <C.DockLabel>{['Web','Sound','Photo','Draw','Light'][i]}</C.DockLabel>
      </C.DockItem>)}
    </C.Dock>;
    case 'mp-glow-effect':return <div className="relative rounded-2xl"><C.GlowEffect colors={palette} duration={2.4} scale={1.14} blur="strong"/>
      <div className="relative bg-zinc-950 rounded-2xl px-12 py-7 text-2xl text-white">Afterglow</div></div>;
    case 'mp-in-view':
    case 'mp-scroll-progress':return <Gallery C={C} progress={id==='mp-scroll-progress'}/>;
    case 'mp-magnetic':return <C.Magnetic range={240} actionArea="global" intensity={.7}><button className="sample-button">Magnetic</button></C.Magnetic>;
    case 'mp-spotlight':return <div className="sample-night"><C.Spotlight size={330} className="from-indigo-200 via-blue-600 to-transparent"/><strong>Illuminate</strong></div>;
    case 'mp-text-effect':return <Replay><C.TextEffect className="sample-title" per="char" preset="blur">Motion study</C.TextEffect></Replay>;
    case 'mp-text-roll':return <Replay><C.TextRoll className="sample-title">Revolve</C.TextRoll></Replay>;
    case 'mp-text-scramble':return <Replay><C.TextScramble className="font-mono text-6xl font-bold" duration={1.7}>DECODE</C.TextScramble></Replay>;
    case 'mp-text-shimmer':return <C.TextShimmer className="sample-title" duration={1.8}>Shimmer</C.TextShimmer>;
    case 'mp-tilt':return <C.Tilt rotationFactor={26}>{art(1,'shadow-xl rounded-2xl h-64 w-96 object-cover')}</C.Tilt>;
    default:throw Error('Unknown component');
  }
}
