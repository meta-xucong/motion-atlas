import React from 'react';
import {art,pictures,titles,Replay} from './shared.jsx';

export default function Sample({C,id}){
  switch(id){
    case 'ac-spotlight':return <Replay><div className="sample-night">
      <C.Spotlight className="sample-light" fill="#a7d5ff"/><strong>Spotlight</strong>
    </div></Replay>;
    case 'ac-background-beams':return <div className="sample-night"><C.BackgroundBeams/><strong>Beams</strong></div>;
    case 'ac-parallax-scroll':
    case 'ac-parallax-scroll-2':{
      const Grid=id==='ac-parallax-scroll'?C.ParallaxScroll:C.ParallaxScrollSecond;
      const images=Array.from({length:15},(_,i)=>pictures[(i+(id.endsWith('-2')?2:0))%4]);
      return <Grid className="sample-parallax" images={images}/>;
    }
    case 'ac-tracing-beam':return <C.TracingBeam className="sample-trace">
      {titles.map((title,i)=><section key={title}><h2>0{i+1}　{title}</h2>{art(i,'w-full h-56 object-cover rounded-xl')}</section>)}
    </C.TracingBeam>;
    case 'ac-text-generate-effect':return <Replay><C.TextGenerateEffect words="A new light falls across the horizon." className="sample-words" duration={.75}/></Replay>;
    case 'ac-moving-border':return <C.Button duration={2400} containerClassName="w-56 h-20 p-[3px]" className="text-xl">Moving border</C.Button>;
    case 'ac-lamp':return <Replay><C.LampContainer><strong className="sample-title text-cyan-100">Daybreak</strong></C.LampContainer></Replay>;
    case 'ac-card-hover-effect':return <C.HoverEffect className="grid-cols-3 w-full"
      items={['Matter','Form','Signal'].map((title,i)=>({title,description:['Material studies','Object design','Visual systems'][i],link:'#'+title}))}/>;
    case 'ac-3d-card':return <C.CardContainer containerClassName="py-0">
      <C.CardBody className="w-96 h-auto rounded-2xl border p-5 bg-white shadow-lg">
        <C.CardItem translateZ={50} className="text-2xl font-semibold mb-4">Materia</C.CardItem>
        <C.CardItem translateZ={90}>{art(0,'rounded-xl w-full h-44 object-cover')}</C.CardItem>
        <C.CardItem translateZ={38} className="text-sm tracking-widest mt-4">01　/　OBJECT STUDIES</C.CardItem>
      </C.CardBody>
    </C.CardContainer>;
    case 'ac-input':return <div className="w-80"><C.Input placeholder="Project name" aria-label="Project name" className="h-14 text-lg px-4" autoComplete="off"/></div>;
    case 'ac-label':return <div className="w-72">
      <C.Label htmlFor="project" className="text-lg cursor-pointer">Collection</C.Label>
      <input id="project" placeholder="Untitled" autoComplete="off" className="block mt-3 rounded-lg bg-white border p-3 w-full focus:ring-4 focus:ring-blue-200"/>
    </div>;
    case 'ac-aurora-background':return <C.AuroraBackground className="w-full" showRadialGradient={false}>
      <strong className="sample-title relative text-slate-900">Aurora</strong>
    </C.AuroraBackground>;
    case 'ac-wobble-card':return <C.WobbleCard className="p-0 sm:px-0" containerClassName="w-[30rem]">
      {art(3,'h-64 w-full object-cover')}<strong className="absolute bottom-6 left-8 text-white text-4xl drop-shadow-lg">Signal</strong>
    </C.WobbleCard>;
    case 'ac-text-hover-effect':return <div className="dark w-full h-72"><C.TextHoverEffect text="ATLAS" duration={.15}/></div>;
    case 'ac-magnetic-button':return <C.MagneticButton><button className="sample-button">Explore ↗</button></C.MagneticButton>;
    default:throw Error('Unknown component');
  }
}
