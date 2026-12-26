import React,{useState} from 'react';

function Droplets({Liquid}){
  const [apart,set]=useState(false);
  return <div className="grid place-items-center gap-4">
    <div className="relative grid place-items-center h-32 w-72">
      <Liquid fill="#6e55fa" blur={10}>
        {[-1,0,1].map(i=><Liquid.Item key={i} x={apart?i*78:i*12} y={apart?i*i*18:0} transition="bouncy">
          <span className="block w-16 h-16 bg-indigo-500 rounded-full"/>
        </Liquid.Item>)}
      </Liquid>
    </div>
    <button className="sample-button" onClick={()=>set(v=>!v)}>{apart?'Merge':'Split'}</button>
  </div>;
}
export default function Sample({C,id}){
  if(id==='ld-border-beam')return <C.BorderBeam colorVariant="ocean"><div className="px-10 py-7 text-2xl text-white bg-slate-950 rounded-xl">Border beam</div></C.BorderBeam>;
  if(id==='ld-thinking-orbs')return <div className="sample-night"><C.ThinkingOrb state="working" size={64} className="scale-150" dots={1.45} dotSize={1.6} theme="dark" color="#b5ccff"/></div>;
  if(id==='ld-liquid-gooey')return <Droplets Liquid={C.Liquid}/>;
  throw Error('Unknown component');
}
