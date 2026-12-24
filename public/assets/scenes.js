import {atmosphereDemo} from './catalog-art.js';
import {collectionDemo} from './catalog-data.js';
import {interfaceDemo} from './catalog-interface.js';
import {motionDemo} from './catalog-motion.js';
import { typography } from './lettering.js';
import { atmosphere } from './atmosphere.js';
import { composition } from './composition.js';
import { controls } from './controls.js';
import { interfaceScene } from './interface.js';
import { originalScene } from './original-scene.js';
// Interactive studies by motion family. These do not embed the upstream code.
const tau=Math.PI*2,{sin,cos,abs,min,max,floor}=Math;
const clamp=x=>min(1,max(0,x));
const rand=i=>(sin(i*12.9898)*43758.5453%1+1)%1;
const photos=new Map();
function photo(i){
  const key=['form','signal','matter','studio'][(i%4+4)%4];
  if(!photos.has(key)){
    const image=new Image();
    image.src='/studio-v2/'+key+'.webp';
    photos.set(key,image);
  }
  return photos.get(key);
}
export const sceneNames={
  symbol:'动态图标',auras:'光影背景',deviceInput:'设备输入',plot:'动态图表',swipe:'滑动画面',drag:'拖放反馈',notice:'通知状态',
  letters:'文字变化',web:'区块编排',ui:'组件交互',motion:'运动过渡',mask:'遮罩转场',light:'光影卡片',touch:'指针反馈',
  wait:'等待状态',depth:'滚动变化',particles:'空间粒子',chat:'对话反馈',tree:'层级与分栏',
  type:'文字编排',path:'指针追踪',mesh:'动态图案',flow:'流动纹理',lights:'流光',
  orbit:'空间旋转',stars:'粒子运动',glyph:'字符动画',photo:'图像变化',media:'图片编排',
  grid:'布局切换',tilt:'卡片交互',split:'拖动对比',scroll:'滚动叙事',device:'设备展示',
  movie:'媒体播放',button:'按钮反馈',bar:'导航切换',panel:'面板展开',tooltip:'浮层提示',
  toggle:'状态切换',field:'输入反馈',slider:'数值调节',list:'分步选择',gauge:'进度变化',
  sound:'声音可视化',graph:'节点连接',icon:'图标运动',upload:'文件上传',avatar:'头像组合',
  change:'入场过渡',count:'数字变化'
};
export function drawScene({ctx:c,w,h,t,px,py,active,click,held,history,presses=0,id,seed,item}){
  const key=item.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
  const kind=item.study,hue=[28,197,236,168,345,265,14][seed%7];
  const color=(l=62,alpha=1,shift=0)=>'hsla('+((hue+shift+360)%360)+',86%,'+l+'%,'+alpha+')';
  const white='#fff8ef',ink='#101015',muted='#b9b5b1';
  const s=min(w/400,h/250);
  c.translate(w*.5,h*.5);c.scale(s,s);c.translate(-200,-125);
  const W=w/s,H=h/s,left=200-W/2,top=125-H/2;
  const p=active?clamp(px):.5+.42*sin(t*1.68-.82),y=active?clamp(py):.5+.36*cos(t*1.86);
  const a=t*.75+seed%20,pulse=.5+.5*sin(t*2.1),tapped=t-click<1.6;
  const k=tapped?1:clamp(.5+sin(t*2.3-.98)*.56),x0=p*320+40,y0=y*204+23;
  function box(x,y,width,height,r,fill,stroke){
    c.beginPath();c.roundRect(x,y,width,height,r);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=1.25;c.stroke()}
  }
  function txt(value,x,y,size=17,fill=white,face='Arial',align='center'){
    c.textBaseline='middle';c.textAlign=align;c.font='500 '+size+'px '+face;
    c.fillStyle=fill;c.fillText(value,x,y);
  }
  function line(x1,y1,x2,y2,stroke,width=1){
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=stroke;c.stroke();
  }
  function dot(x,y,r,fill,stroke,width=1){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function haze(x,y,r,fill){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,fill);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function art(i,x,y,width,height,r=8,z=1){
    const img=photo((seed%4)+i);
    c.save();box(x,y,width,height,r,color(29,.86,i*65));c.clip();
    if(img.naturalWidth){
      const v=max(width/img.naturalWidth,height/img.naturalHeight)*z;
      const dw=img.naturalWidth*v,dh=img.naturalHeight*v;
      c.drawImage(img,x+(width-dw)*.5,y+(height-dh)*.5,dw,dh);
    }else{
      haze(x+width*.25,y+height*.45,width*.7,color(65,.86,70));
      for(let q=0;q<15;q++)line(x,y+q*13,x+width,y+q*8+48,color(87,.4));
    }
    c.restore();
  }
  function cursor(x,y){
    c.beginPath();c.moveTo(x,y);c.lineTo(x+5,y+26);c.lineTo(x+11,y+18);c.lineTo(x+22,y+16);c.closePath();
    c.strokeStyle=ink;c.lineWidth=3;c.stroke();c.fillStyle=white;c.fill();
  }
  // Keep the common light still so it cannot make a frozen subject pass the motion check.
  haze(200,138,236,color(34,.35));

  // Work in a common 400 × 250 design space, with a full-bleed background.
  function layer(fn){c.save();try{fn()}finally{c.restore()}}
  function crop(x,y,w,h,fn,r=0){layer(()=>{box(x,y,w,h,r);c.clip();fn()})}
  function at(x,y,angle,fn){layer(()=>{c.translate(x,y);c.rotate(angle);fn()})}
  function gradient(x,y,dx,dy,...colors){
    const g=c.createLinearGradient(x,y,x+dx,y+dy);
    colors.forEach((value,i)=>g.addColorStop(i/(colors.length-1),value));return g;
  }
  function curve(count,fn,stroke,width=1,fill){
    c.beginPath();
    for(let i=0;i<=count;i++){const [x,y]=fn(i/count,i);if(i)c.lineTo(x,y);else c.moveTo(x,y)}
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  const state={c,key,kind,id,item,t,p,y,x0,y0,a,seed,active,held,click,history,presses,pulse,tapped,k,
    W,H,left,top,s,box,txt,line,dot,haze,art,cursor,layer,crop,at,gradient,curve,color,white,ink,muted};
  if(item.original)return originalScene(state);
  if(item.demo){
    switch(kind){
      case 'deviceInput':case 'symbol':case 'particles':case 'auras':return atmosphereDemo(state);
      case 'plot':case 'drag':case 'swipe':case 'notice':return collectionDemo(state);
      case 'letters':case 'motion':case 'mask':case 'touch':case 'wait':return motionDemo(state);
      case 'web':case 'ui':case 'tree':case 'chat':case 'light':case 'depth':return interfaceDemo(state);
      default:throw Error('Unknown catalog renderer '+kind);
    }
  }
  switch(kind){
    case 'type':case 'glyph':case 'count':case 'change':return typography(state);
    case 'path':case 'mesh':case 'stars':case 'orbit':case 'flow':case 'lights':return atmosphere(state);
    case 'grid':case 'photo':case 'movie':case 'split':case 'device':case 'tilt':case 'media':return composition(state);
    case 'button':case 'field':case 'slider':case 'toggle':case 'gauge':case 'sound':case 'upload':return controls(state);
    case 'bar':case 'tooltip':case 'panel':case 'list':case 'graph':case 'icon':case 'avatar':return interfaceScene(state);
    case 'scroll':{
        const progress=active?y:.5+.48*sin(t*.86-1.1);
        const d=progress-.5;
        if(key==='parallax-grid-scroll'||key==='parallax-scroll-2'){
          const diagonal=key.endsWith('-2');
          const count=diagonal?3:2;
          const cw=min(W/count-13,diagonal?131:182);
          c.translate(200,125);
          if(diagonal)c.rotate(-.15+.22*d);
          for(let i=0;i<count;i++){
            const sign=i%2?-1:1;
            const x=(i-(count-1)/2)*(cw+9)-cw/2+(diagonal?(i-1)*72*d:0);
            for(let j=-3;j<=3;j++){
              const yy=j*116-53+sign*d*238;
              if(abs(yy+53)>H/2+114)continue;
              art(i+2*j,x,yy,cw,107,7);
            }
          }
        }else if(key==='hero-parallax'){
          c.translate(200,125);
          c.rotate(.05-.43*d);
          c.transform(1,0,-.13+.18*progress,.62+.38*progress,0,0);
          for(let j=-1;j<=1;j++)for(let i=-4;i<=4;i++){
            const x=155*i+(j===0?-1:1)*222*d;
            if(abs(x)>W/2+150)continue;
            c.globalAlpha=j===0?1:.65+.34*progress;
            art(i+2*j,x-72,j*109-49,144,98,6);
          }
        }else if(key==='parallax-hero-images'){
          for(let i=0;i<4;i++){
            const depth=25+i*11;
            const dx=(p-.5)*depth;
            const dy=d*depth;
            art(i,(i%2?252:24)+dx,(i>1?148:13)+dy,121,89,9);
          }
          c.shadowColor='#111';c.shadowBlur=11;
          txt('Portfolio',200,125-d*44,51,white,'Georgia');
        }else if(key==='scroll-expand'){
          const width=167+(W-167)*progress,height=111+(H-111)*progress;
          art(0,200-width/2,125-height/2,width,height,34*(1-progress),1.26-.25*progress);
          txt('Form',200,125,32+29*progress,white,'Georgia');
        }else if(/container-scroll|macbook/.test(key)){
          const laptop=key.includes('macbook');
          const width=227+103*progress,height=96+92*progress;
          const yy=192-height+26*progress;
          box(195-width/2,yy-5,width+10,height+10,13,ink,'#c9c9cf');
          art(0,200-width/2,yy,width,height,8,1.22-.2*progress);
          if(laptop){
            box(179-width/2,196+26*progress,width+42,8,5,'#b8b9c3');
            art(1,145,yy+20-41*progress,110,76,5);
          }else{
            box(168,182+26*progress,64,3,2,'#fffc');
            txt('Gallery',200,yy+height/2,33,white,'Georgia');
          }
        }else if(key==='timeline'||/scroll-fade/.test(key)){
          const timeline=key==='timeline';
          if(timeline){line(56,23,56,227,'#fff5',2);line(56,23,56,23+204*progress,color(67),3)}
          for(let i=0;i<6;i++){
            const yy=54+82*i-265*progress;
            if(yy<-45 || yy>295)continue;
            c.globalAlpha=clamp((147-abs(yy-125))/53);
            if(timeline)dot(56,yy,6,color(79));
            art(i,83,yy-31,89,62,6);
            txt(timeline?'Chapter 0'+(i+1):'Frame 0'+(i+1),188,yy-9,18,white,'Arial','left');
            box(188,yy+11,94+36*rand(i),4,2,'#fff6');
          }
        }else{
          const index=min(2,floor(progress*3));
          if(key==='feature-sticky-section'){
            art(index,30,32,180,185,13,1+.3*progress);
            for(let i=0;i<4;i++){
              const yy=45+i*78-110*progress;
              txt('0'+(i+1),238,yy,22,color(75));box(231,yy+19,98,4,2,'#fffa');box(231,yy+32,69,4,2,'#fff7');
            }
            break;
          }
          art(index,185,29,188,192,13,1+.2*progress);
          ['Form','Signal','Matter'].forEach((v,i)=>{
            const yy=81+i*45;
            txt(v,53,yy,i===index?26:21,i===index?white:muted,'Georgia','left');
          });
          box(32,64,2,125,1,'#ffffff44');dot(33,64+125*progress,5,color(80));
        }
        break;
    }
    default:throw new Error('没有对应示意 '+item.name);
  }
}
