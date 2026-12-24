// A snapshot contains passive raster assets only. Never load code from the source project.
const pending=new WeakMap(),images=new WeakMap(),buffers=new WeakMap();
export function loadOriginal(item){
  if(!pending.has(item)){
    const task=Promise.all(item.original.images.map(key=>{
      const image=new Image();
      image.src='/original-media/'+key;
      return image.decode().then(()=>image);
    })).then(loaded=>images.set(item,loaded)).catch(err=>{pending.delete(item);throw err});
    pending.set(item,task);
  }
  return pending.get(item);
}

export function originalScene({item,c,t,p,y,active,held,tapped,click,W,H,left,top,s,box,txt,at,haze,gradient}){
  const {renderer}=item.original,art=images.get(item);
  if(!art)return;
  const dur=tapped?t-click:t;
  const image=art[renderer==='frames'?Math.floor(dur*10)%art.length:0];
  const {sin,cos,min,max,PI}=Math;
  const w=image.naturalWidth,h=image.naturalHeight;
  if(renderer==='frames'){
    const z=min(W/w,H/h);
    c.drawImage(image,200-w*z/2,125-h*z/2,w*z,h*z);return;
  }
  const bg=gradient(left,top,W,H,'#050919','#101c38','#050915');
  box(left,top,W,H,0,bg);
  if(renderer==='edge'||renderer==='glass'){
    const solo=renderer==='edge';
    const colors=['#ff547e','#9979ff','#37ffd2','#71c6ff'];
    const n=art.length,spacing=min(122,373/n);
    for(let i=0;i<n;i++){
      const x=200+(i-(n-1)*.5)*spacing;
      const focus=solo?1:max(0,1-Math.abs(x-(25+350*p))/130);
      const width=solo?273:spacing-9,height=solo?145:154;
      const hue=solo?colors[1]:colors[i];
      const pic=art[i];
      at(x,125+(solo?0:10-focus*19),solo?(p-.5)*.14:0,()=>{
        c.transform(1,(y-.5)*.13,(p-.5)*.06,1,0,0);
        c.shadowColor=hue+'55';c.shadowBlur=12+21*focus;
        const edge=c.createConicGradient(t*1.94,0,0);
        for(const [offset,tint] of [[0,'#fff'],[.044,hue],[.19,hue+'50'],[.83,hue+'36'],[.964,hue],[1,'#fff']])edge.addColorStop(offset,tint);
        box(-width/2,-height/2,width,height,19,edge);
        c.shadowBlur=0;
        const rim=solo?2.5:1.7;
        box(-width/2+rim,-height/2+rim,width-2*rim,height-2*rim,18,gradient(-width/2,-74,width,154,'#242b4a','#0b1227','#141533'));
        haze(0,17,88,hue+(solo?'38':'2d'));
        const z=(solo?109:width*(held?.8:.79+focus*.17))/max(pic.naturalWidth,pic.naturalHeight);
        at(solo?65:0,solo?0:-10*focus-5,-focus*.081,()=>{
          // Match the emissive artwork's screen blend in the source project.
          c.globalCompositeOperation='screen';
          c.drawImage(pic,-pic.naturalWidth*z/2,-pic.naturalHeight*z/2,pic.naturalWidth*z,pic.naturalHeight*z);
        });
        if(solo){txt('Music',-71,-12,26,'#eeeafa','Arial');txt('01   ──   ↗',-70,17,15,'#b7a6ff')}
        else box(-15,53,30,2,1,hue);
      });
    }
    return;
  }
  // Use the actual circuit artwork twice. A moving mask lifts the highlights
  // in the metal and traces without drawing unrelated particles over it.
  const z=max(W/w,H/h),dw=w*z,dh=h*z,dx=200-dw*.5,dy=top+(H-dh)*.33;
  c.drawImage(image,dx,dy,dw,dh);
  let buf=buffers.get(c);
  if(!buf){buf=document.createElement('canvas');buffers.set(c,buf)}
  const scale=min(2,max(.8,s*1.3)),bw=Math.ceil(W*scale),bh=Math.ceil(H*scale);
  if(buf.width!==bw||buf.height!==bh){buf.width=bw;buf.height=bh}
  const b=buf.getContext('2d');b.setTransform(scale,0,0,scale,-left*scale,-top*scale);
  b.globalCompositeOperation='source-over';b.clearRect(left,top,W+1,H+1);
  b.drawImage(image,dx,dy,dw,dh);
  b.globalCompositeOperation='destination-in';
  const x=left+p*W,yy=top+y*H;
  let mask;
  if(renderer==='flux'){
    const f=dur%3.8/3.8,rad=42+W*.65*(1-(1-f)**2);
    const cx=dx+dw*.55,cy=dy+dh*.49;
    mask=b.createRadialGradient(cx,cy,0,cx,cy,rad);
    for(const [o,v] of [[0,.02],[.25,.03],[.46,.83],[.54,.08],[.74,.07],[.86,1],[1,0]])mask.addColorStop(o,'rgba(255,255,255,'+v+')');
  }else if(renderer==='sweep'){
    const pos=active?x:200-sin(t*1.6)*W*.55;
    mask=b.createLinearGradient(pos-94,82,pos+94,168);
    mask.addColorStop(0,'transparent');mask.addColorStop(.46,'white');mask.addColorStop(1,'transparent');
  }else{
    mask=b.createRadialGradient(x,yy,1,x,yy,119);mask.addColorStop(0,'white');mask.addColorStop(1,'transparent');
  }
  b.fillStyle=mask;b.fillRect(left,top,W,H);
  c.globalCompositeOperation='screen';
  c.drawImage(buf,left,top,W,H);c.drawImage(buf,left,top,W,H);
  if(renderer==='reflection')haze(x,yy,94,'#87d5ff65');
  if(renderer==='flux')haze(dx+dw*.55,dy+dh*.49,68+21*cos(dur*PI),'#448aff52');
}
