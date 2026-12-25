// The application owns the player. Third-party scripts run in an opaque, isolated frame.
export function mount(host,shadow,item,prefix,notify,record){
  const src=prefix+'synced/'+record.file;
  const ctrl=new AbortController(),{signal}=ctrl;
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal});
  shadow.innerHTML='<style>:host{display:block;position:relative;overflow:hidden;background:#171619}iframe,video,img{position:absolute;border:0;inset:0;width:100%;height:100%;object-fit:contain}iframe{transform-origin:0 0;max-width:none}button{position:absolute;bottom:9px;right:9px;border-radius:18px;border:1px solid #ffffff42;background:#161518e6;padding:7px 12px;color:#fff;cursor:pointer}</style>';
  const fail=()=>notify('error');
  let observer,video;
  if(record.mode==='native'){
    const frame=document.createElement('iframe');
    frame.setAttribute('sandbox','allow-scripts');
    frame.referrerPolicy='no-referrer';
    frame.title=item.name;
    const [w,h]=record.size;
    frame.style.width=w+'px';frame.style.height=h+'px';
    const resize=()=>{
      const fit=item.id==='rb-hyperspeed'&&host.closest('.piece')?Math.max:Math.min;
      const s=fit(host.clientWidth/w,host.clientHeight/h);
      frame.style.transform='translate('+((host.clientWidth-w*s)/2)+'px,'+((host.clientHeight-h*s)/2)+'px) scale('+s+')';
    };
    on(window,'message',event=>{
      const m=event.data;
      if(event.source!==frame.contentWindow||event.origin!=='null'||m?.type!=='atlas-preview'||m.id!==item.id)return;
      if(m.state==='ready')notify('native');
      if(m.state==='error')fail();
      if(m.state==='close')host.closest('dialog')?.close();
    });
    on(frame,'error',fail);
    frame.src=src+'#'+item.id;
    shadow.append(frame);
    observer=new ResizeObserver(resize);observer.observe(host);resize();
  }else if(record.mode==='reference'){
    const img=new Image();
    img.alt=item.name;on(img,'load',()=>notify('reference'));on(img,'error',fail);
    img.src=src;shadow.append(img);
  }else{
    video=document.createElement('video');
    if(item.id==='rb-liquid-ether'&&host.closest('.piece'))video.style.objectFit='cover';
    video.muted=video.autoplay=video.loop=video.playsInline=true;
    on(video,'error',fail);on(video,'loadeddata',()=>notify(record.mode==='adapted'?'adapted':'reel'));
    video.src=src;shadow.append(video);
    const control=document.createElement('button');
    control.type='button';control.textContent='暂停';
    on(video,'play',()=>{control.textContent='暂停'});
    on(video,'pause',()=>{control.textContent='播放'});
    on(control,'click',ev=>{ev.stopPropagation();if(video.paused)video.play().catch(fail);else video.pause()});
    if(host.id==='expandedPreview'){
      const replay=document.createElement('button');
      replay.type='button';replay.textContent='重播';replay.style.right='76px';
      on(replay,'click',ev=>{ev.stopPropagation();video.currentTime=0;video.play().catch(fail)});
      shadow.append(control,replay);
    }
    video.play().catch(()=>{if(!signal.aborted)shadow.append(control)});
  }
  return ()=>{
    ctrl.abort();observer?.disconnect();
    if(video){video.pause();video.removeAttribute('src');video.load()}
    shadow.replaceChildren();
  };
}
