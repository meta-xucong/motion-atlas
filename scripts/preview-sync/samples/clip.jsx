import React,{useEffect,useRef} from 'react';

// Feed the real video elements a local, silent test pattern. The offline
// frame needs no external movie, media permission or CSP exception.
export function Clip({children}){
  const box=useRef(null);
  useEffect(()=>{
    const video=box.current.querySelector('video');
    const canvas=document.createElement('canvas');
    canvas.width=660;canvas.height=410;
    const ctx=canvas.getContext('2d');
    const stream=canvas.captureStream(25);
    video.muted=true;
    video.srcObject=stream;
    let raf;
    function render(now){
      const t=now/1100;
      const fill=ctx.createLinearGradient(0,0,600,400);
      fill.addColorStop(0,'#3342df');fill.addColorStop(1,'#fe6224');
      ctx.fillStyle=fill;ctx.fillRect(0,0,660,410);
      for(const [i,c] of ['#2bfaff','#ff25cb','#fff494','#4415c5'].entries()){
        const x=330+265*Math.sin(t+i*1.6),y=205+142*Math.cos(1.5*t+i*2);
        const light=ctx.createRadialGradient(x,y,20,x,y,258);
        light.addColorStop(0,c);light.addColorStop(1,c+'00');
        ctx.fillStyle=light;ctx.fillRect(0,0,660,410);
      }
      raf=requestAnimationFrame(render);
    }
    render(0);
    video.play().catch(()=>{});
    return ()=>{cancelAnimationFrame(raf);stream.getTracks().forEach(track=>track.stop());video.srcObject=null};
  },[]);
  return <div style={{display:'contents'}} ref={box}>{children}</div>;
}
