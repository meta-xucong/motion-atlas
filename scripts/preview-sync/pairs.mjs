// Reviewed registry demos with both an autoplay film and an independent
// local interaction. Only identity and verification data belong in git.
export const pairs=new Map([
  ['rb-hyperspeed',{
    action:'boost',registry:'6f7a83d409de8c3044b2f1d02c75281f8b73cd9d2cabe830932bdffcaa4a84cd',
    movie:'hyperspeed',digest:'f03965e2cc7472162043056108b4a5d1e26a477927e6d655f705a49a3ffcacf5'
  }],
  ['rb-liquid-ether',{
    action:'sweep',registry:'d814cbb59f0c6c3c6e467ef74f6357b52f75e34040d34684bf50ee948d421946',
    movie:'liquidether',digest:'65ab343351c3b0971502ae613caa6a001bd0da35695775be82c0c26e9ac0799c'
  }],
  ['cu-halo-toast',{action:'menu'}],
  ['shadcn-progress',{action:'enter'}]
]);

// Observe the official demos only inside the temporary test page. In
// particular, idle WebGL animation cannot prove that a gesture worked.
export function observePair(id){
  if(window===top)return;
  const seen=window.atlasInteraction={};
  if(id==='shadcn-progress'){
    const sample=()=>{
      const el=document.querySelector('[role=progressbar]');
      if(el?.firstElementChild&&el.clientWidth){
        const offset=new DOMMatrix(getComputedStyle(el.firstElementChild).transform).m41;
        const value=Math.round(100*(1+offset/el.getBoundingClientRect().width));
        seen.start??=value;
        seen.end=value;
      }
      if(seen.end!==66)requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }
  if(id==='rb-hyperspeed'){
    // Read the actual stretch uniform without changing the shader or its inputs.
    const proto=WebGL2RenderingContext.prototype,lookup=proto.getUniformLocation;
    proto.getUniformLocation=function(program,name){
      const location=lookup.call(this,program,name);
      if(location&&name==='uStretch'){
        const sample=()=>{
          if(!this.isProgram(program))return;
          seen.current=this.getUniform(program,location);
          seen.peak=Math.max(seen.peak||0,seen.current);
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
        proto.getUniformLocation=lookup;
      }
      return location;
    };
  }
}

export async function checkInteraction(id,page,frame,[width,height]){
  if(id==='cu-halo-toast'){
    const toast=frame.locator('[data-sonner-toast]').first();
    if(!await toast.isVisible()||!(await toast.innerText()).includes('Project saved'))throw Error('通知未弹出');
    return {toast:true};
  }
  if(id==='rb-liquid-ether'){
    // Chrome may cancel a drag after its first move to start page scrolling.
    // Check actual touch delivery separately from the pointer recording.
    await frame.evaluate(()=>{
      const state=window.atlasInteraction;
      state.moves=0;
      window.addEventListener('pointermove',e=>{if(e.pointerType==='touch')state.moves++});
      window.addEventListener('pointercancel',()=>{state.cancelled=true});
    });
    const session=await page.context().newCDPSession(page);
    try{
      const send=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x*width,y:height*.5}]});
      await send('touchStart',.2);
      for(let n=1;n<=12;n++)await send('touchMove',.2+n*.05);
      await send('touchEnd');
      const {moves,cancelled}=await frame.evaluate(()=>window.atlasInteraction);
      if(cancelled||moves<6)throw Error('流体触控滑动中断');
      return {touchMoves:moves};
    }finally{await session.detach()}
  }
  const {start,end,peak,current}=await frame.evaluate(()=>window.atlasInteraction);
  if(id==='shadcn-progress'){
    if(start!==13||end!==66)throw Error('进度条未从 13% 推进到 66%');
    return {start,end};
  }
  if(!(peak>.4&&current<peak*.9))throw Error('按住加速或松开恢复未生效');
  return {peakStretch:peak,releasedStretch:current};
}
