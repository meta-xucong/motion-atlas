import React from 'react';
import {createRoot} from 'react-dom/client';
import {renderSample} from '../react-bits-samples.mjs';
import {demos} from 'atlas:demos';

const id=location.hash.slice(1);
const stage=document.querySelector('main');
const report=state=>parent.postMessage({type:'atlas-preview',state,id},'*');
const fail=()=>report('error');
addEventListener('error',event=>{if(event.message&&!event.message.startsWith('ResizeObserver'))fail()});
addEventListener('submit',event=>event.preventDefault(),true);
addEventListener('click',event=>{if(event.target.closest('a'))event.preventDefault()},true);
addEventListener('keydown',event=>{if(event.key==='Escape')report('close')});
async function show(){
  if(!document.querySelector('link[rel=stylesheet]')?.sheet)throw Error('Missing stylesheet');
  const Icon=id.startsWith('au-icon-');
  const Component=await demos[id]();
  if(!Component)throw Error('No export');
  const props={
    'au-primitives-animate-ui-button':{tapScale:.86},
    'au-primitives-radix-ui-toggle':{size:'lg'},
    'au-primitives-react-aria-toggle':{size:'default'},
    'au-primitives-radix-ui-toggle-group':{multiple:false,variant:'default'},
    'au-primitives-react-aria-toggle-group':{orientation:'vertical'},
    'au-primitives-react-aria-context-menu':{checkAnimation:'pop'}
  }[id]||{};
  const sample=Icon?<Component size={138} strokeWidth={1.7} animate animateOnHover loop loopDelay={420}/>:
    id==='rb-liquid-ether'?<Component resolution={.24} maxDevicePixelRatio={1} cursorSize={68}
      intensity={1.25} autoDemo autoResumeDelay={500}/>:
    id==='rb-click-spark'?React.cloneElement(renderSample(React,Component,id),
      {sparkRadius:82,sparkSize:36,sparkWidth:4,sparkCount:12,duration:710}):
    id.startsWith('rb-')?renderSample(React,Component,id):<Component id={id} {...props}/>;
  stage.className=Icon?'symbol':id.startsWith('rb-')?'bits':'demo';
  stage.setAttribute('data-id',id);
  createRoot(stage,{onUncaughtError:fail,onCaughtError:fail}).render(sample);
  let tries=0;
  const ready=setInterval(()=>{
    const rendered=[...document.body.querySelectorAll('main *,[data-sonner-toast]')].some(n=>n.clientWidth>2&&n.clientHeight>2||n.localName==='svg'&&n.getBoundingClientRect().width>2);
    if(rendered||++tries>35){clearInterval(ready);report(rendered?'ready':'error')}
  },100);
}
show().catch(fail);
