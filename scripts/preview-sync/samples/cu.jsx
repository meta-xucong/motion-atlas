import React,{useState} from 'react';
import {art,palette,titles} from './shared.jsx';
import {Clip} from './clip.jsx';
import {Camera,Compass,Heart,Music,Play} from 'lucide-react';

function Glass({C}){
  const [large,set]=useState(false);
  return <button className="relative overflow-hidden rounded-2xl" onClick={()=>set(v=>!v)} aria-pressed={large} aria-label="切换玻璃覆盖范围">
    {art(2,'h-72 w-[32rem] object-cover')}
    <C.DistortedGlass className={'sample-glass transition-[height] duration-500 '+(large?'h-56':'h-20')}/>
  </button>;
}

export default function Sample({C,id}){
  switch(id){
    case 'cu-bg-media':return <Clip><C.BackgroundMedia type="video" variant="none"/></Clip>;
    case 'cu-canvas-fractal-grid':return <C.CanvasFractalGrid dotSize={7} dotOpacity={.95} dotSpacing={12} waveIntensity={46} enableGradient gradientAnimationDuration={6}/>;
    case 'cu-cosmic-button':return <C.CosmicButton as="button" className="scale-125">Cosmic button</C.CosmicButton>;
    case 'cu-direction-aware-tabs':return <div className="w-96"><C.DirectionAwareTabs tabs={titles.slice(0,3).map((label,i)=>({
      label,id:i,content:art(i,'rounded-2xl mt-3 h-52 w-full object-cover')
    }))}/></div>;
    case 'cu-distorted-glass':return <Glass C={C}/>;
    case 'cu-dock':return <C.Dock className="left-1/2 bottom-[42%]">
      {[Camera,Compass,Heart,Music,Play].map((Icon,i)=><C.DockCard id={String(i)} key={i}>
        <span className="flex rounded-lg w-full h-full items-center justify-center text-white" style={{background:palette[i]}}><Icon size="60%"/></span>
      </C.DockCard>)}
    </C.Dock>;
    case 'cu-expandable':return <C.Expandable>
      <C.ExpandableCard collapsedSize={{width:320,height:76}} expandedSize={{width:320,height:248}} className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <C.ExpandableTrigger className="p-6 text-xl font-bold flex justify-between">Studio <span>＋</span></C.ExpandableTrigger>
        <C.ExpandableContent>{art(2,'h-40 px-4 w-full object-cover')}</C.ExpandableContent>
      </C.ExpandableCard>
    </C.Expandable>;
    default:throw Error('Unknown component');
  }
}
