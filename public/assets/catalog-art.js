// Original motion studies in the shared 400 × 250 drawing space.
// Categories show the interaction model, not code from a third-party demo.
import { shapes } from './icon-shapes.js';
const {sin,cos,atan2,abs,round,hypot,floor,max,min,pow,PI,exp}=Math, tau=PI*2;
const clamp=x=>min(1,max(0,x)),noise=i=>((sin(i*91.715+193.1)*4157.91)%1+1)%1;
const vectors=new Map();
export function iconFor(id){
  if(!vectors.has(id)){
    const img=new Image();
    const shape=shapes[id];
    if(!shape)throw Error('Missing icon '+id);
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 24 24" color="#fff">'+shape+'</svg>');
    if(vectors.size>=96)vectors.delete(vectors.keys().next().value);
    vectors.set(id,img);
  }
  const current=vectors.get(id);
  vectors.delete(id);vectors.set(id,current);
  return current;
}
function symbol({c,item,t,p,y,active,layer,at,box,dot,haze,color,white,txt}){
  const q=item.demo,img=iconFor(item.id),angle=t*3.1,s=sin(angle),f=.5+.5*cos(angle),has=re=>re.test(q);
  const arrow=has(/arrow|chevron|move-|send|upload|download/), rotate=has(/rotate|refresh|cog|settings|fan|loader|compass|sun|clock|orbit|recycle|repeat|sync|spinner/);
  const tilt=has(/bell|shake|music|phone|ring|alert|notification|alarm|hand|key|lock|flag|swing|megaphone/),beat=has(/heart|activity|like|pulse|favorite|star|thumb/);
  const dx=has(/left|back|previous/)?-1:has(/right|send|next|forward/)?1:0,dy=has(/up|send|upload/)?-1:has(/down|download/)?1:0;
  const phase=active?(p-.5)*1.45:s,amp=beat?sin(2*angle)*(.5+.5*s):phase;
  const tx=200+(arrow?14*phase*dx:active?(p-.5)*34:0),ty=117+(arrow?14*phase*(dy||!dx):active?(y-.5)*32:6*amp);
  const size=88+(beat?27:rotate?7:14)*amp;
  haze(tx,ty,115,color(56,.36+.17*f));
  if(beat||has(/signal|wifi|radio|sound|scan|cast|circle|volume|mic/)){
    for(let i=0;i<3;i++){const z=(t*.68+i/3)%1;dot(tx,ty,48+53*z,null,color(73,(1-z)*.62),2)}
  }
  at(tx,ty,rotate?(active?p*tau:t*2.2):tilt?sin(8*t)*.43*f:arrow?0:phase*.13,()=>{
    c.shadowColor=color(56);c.shadowBlur=14;
    if(img.naturalWidth)c.drawImage(img,-size/2,-size/2,size,size);
    if(has(/battery|progress|chart|bar|sliders|align/)){
      for(let j=0;j<5;j++)box(-38+j*16,59,12,4,2,j<1+f*5?white:'#fff3');
    }
  });
  if(has(/download|upload|arrow|chevron/))dot(200+dx*71,117+(dy||!dx)*71,2+3*f,color(84));
  if(has(/spark|light|magic|star|bolt|zap/))for(let j=0;j<8;j++)dot(tx+cos(j*3.1+t)*68,ty+sin(j*3.1+t)*68,1+f*3,white);
  // Keep the actual glyph name readable even at thumbnail scale.
  const text=item.tags[0];
  txt(text,200,212,min(16,518/text.length),white);
}
function ambient({c,item,t,p,y,pulse,x0,y0,active,W,H,left,top,line,box,art,dot,haze,at,gradient,curve,layer,white,color}){
  const q=item.demo,has=r=>r.test(q),cx=active?x0:200+cos(t)*35,cy=active?y0:118+sin(t)*22;
  c.fillStyle='#080a16';c.fillRect(left,top,W,H);haze(cx,cy,256,color(38,.46));
  if(has(/full-video/)){art(0,left,top,W,H,0,1.2+.18*pulse);return}
  if(has(/fireworks|meteors|shooting/)){
    for(let z=0;z<5;z++){
      const age=(t*.57+z*.4+floor(z/2)*.16)%1,r=118*pow(age,.53);
      const x=active?cx:54+284*noise(z+6),yy=active?cy:45+126*noise(z+2);
      for(let i=0;i<53;i++){
        const angle=i*2.387,rad=r*(.44+.56*noise(i)),fire=q==='fireworks';
        const dx=fire?cos(angle)*rad:190,dy=fire?sin(angle)*rad+43*age*age:-120;
        const xx=fire?x+dx:left+((noise(i*6+z)*1.3+t*.51*(1+noise(i%6)))%1.3)*W;
        const v=fire?yy+dy:top+((noise(i+z)-t*.51*(1+noise(i%6))+10000)%1.3)*H;
        if(!fire&&i>5)break;
        const l=fire?.17:.48;
        line(xx, v,xx+dx*l,v+dy*l,gradient(xx,v,dx*l,dy*l,color(72,fire?1-age:.78,z*62),'transparent'),fire?1.8:2.6);
        dot(xx,v,fire?2*(1-age)+.4:2.5,white);
      }
    }
  }else if(has(/gravity|stars|hole|warp/)){
    const well=has(/gravity|hole/),warp=has(/warp/);
    for(let i=0;i<480;i++){
      const z=(noise(i)+t*(well?.18:.39))%1,r=12+pow(well?1-z:z,1.65)*max(W,H)*.77;
      const a=i*2.399+(well?220/r-t*.47:warp?t*.24:0),u=cos(a),v=sin(a);
      const x=cx+u*r,vv=cy+v*r*(well?.74:1),size=well?z+.6:z*1.7+.35;
      if(warp||well)line(x,vv,x+(warp?u*r*.18:sin(a)*6),vv+(warp?v*r*.18:-cos(a)*6),color(63+noise(i)*24,.45,i%98),size);
      dot(x,vv,size,color(93,.96));
    }
    if(q==='hole'){haze(cx,cy,81,color(62,.9));dot(cx,cy,33+4*pulse,'#030308',white,2)}
  }else if(has(/bubble/)){
    for(let j=0;j<42;j++){
      const r=5+noise(j)*24,x=left+noise(j+9)*W+9*sin(t+j),yy=top+H+30-((noise(j+2)+t*(.1+r/225))%1)*(H+60);
      dot(x,yy,r,gradient(x-r,yy-r,r*2,r*2,color(87,.6,j*8),'transparent',color(61,.56,j*8)),color(84,.55,j*8));
      dot(x-r*.38,yy-r*.45,r*.13,'#fff9');
    }
  }else if(has(/glyph|matrix/)){
    c.font='14px monospace';c.textAlign='center';
    for(let i=-15;i<=15;i++)for(let j=-10;j<=10;j++){
      const u=200+17*i,v=125+j*17,d=hypot(u-cx,v-cy),z=(1000+t*(.66+noise(i)*.5)+noise(i)-j/16)%1;
      c.fillStyle=color(87,min(1,.04+.8*exp(-z*6)+.68*exp(-d*d/3400)),i*6);c.fillText('01X<>/{}'[floor(8*noise(j+i*16+floor(t*8)))],u,v);
    }
  }else if(has(/light|backlight|rays/)){
    c.globalCompositeOperation='lighter';
    for(let j=0;j<31;j++){
      const x=left+W*noise(j),dx=180*sin(t*.9+noise(j))+(p-.5)*170;
      c.beginPath();c.moveTo(x,top);c.lineTo(x+dx+22,H+top);c.lineTo(x+dx-22,H+top);c.closePath();
      c.fillStyle=gradient(x,top,dx,H,color(84,.44),color(54,.046,64),'transparent');c.fill();
    }
    haze(cx,cy,121,color(64,.7));
  }else if(has(/gradient$|gradient-shader|ribbon|topography/)){
    if(q==='gradient')for(let j=0;j<7;j++)haze(200+cos(t+j)*159,125+sin(1.72*t+j)*105,189,color(62,.9,j*63));
    else for(let i=-36;i<=36;i++)curve(88,u=>{
      const x=left+W*u,yy=i*5;
      return [x,125+yy+47*sin(u*7+t+i*.029)+27*sin(4*u-t*1.4)+48*exp(-pow((x-cx)/69,2)-pow(yy/90,2))*sin(t*2+i*.06)];
    },color(63+20*cos(i*.12+t),.67,i*3),q==='topography'?1.18:3.35);
  }else if(has(/retro/)){
    haze(200,107,105,'#ff3e96b0');dot(200,107,50,gradient(0,57,0,98,'#ffdf8a','#fd3388'));
    box(left,119,W,H,0,'#1a1029');
    for(let i=-16;i<=16;i++){line(cx,119,200+i*59,top+H,'#a063ff',1.4);const yy=119+pow((i+16+t*4)%16/16,3)*H;line(left,yy,left+W,yy,'#bf84ff',1.25)}
  }else{
    const step=has(/dither|noise/)?6:has(/hexagon/)?26:has(/stripe|lines/)?18:21;
    for(let j=-Math.ceil(H/step/2)-1;j<=Math.ceil(H/step/2)+1;j++){
      for(let i=-Math.ceil(W/step/2)-1;i<=Math.ceil(W/step/2)+1;i++){
        const u=200+i*step+(has(/hexagon/)?j%2*step/2:0),v=125+j*step;
        const dist=hypot(u-cx,v-cy),amp=.5+.5*sin(dist*.05-t*3+sin(i*.32+j*.15+t));
        const strength=has(/masked/)?clamp(1-(has(/vertical/)?abs(u-cx):dist)/198):1;
        const alpha=(.18+.79*amp)*strength,col=color(58+29*amp,alpha,dist*.32);
        if(has(/hexagon/))curve(6,q=>[u+12*cos(tau*q+PI/6),v+12*sin(tau*q+PI/6)],col,1.7,color(43,amp**6));
        else if(has(/stripe|lines/)){if(j===0)line(u-68,top,u+68,top+H,col,2+6*amp)}
        else if(has(/dot|dither|noise/))dot(u+(/distortion/.test(q)?10*sin(t*3+v*.03):0),v,step*(.051+.24*amp),col);
        else box(u,v,step-3,step-3,has(/rectangles/)?4:1,amp>.89?col:null,col);
      }
    }
  }
}
function spatial({c,item,t,p,y,active,x0,y0,pulse,layer,at,art,box,haze,line,dot,color,gradient,curve,white}){
  const q=item.demo,has=r=>r.test(q),x=active?x0:200,v=active?y0:125;
  if(has(/confetti|cool-mode/)){
    for(let i=0;i<139;i++){
      const f=(t*.52+noise(i))%1,a=i*2.4,r=f*210;
      at(x+r*cos(a),v+25+f*f*315-f*(170+noise(3*i)*210),t*5+i,()=>box(-5,-2,10,4+3*sin(i+t*5),1,color(67,1-f*.53,i*51)));
    }
  }else if(has(/map/)){
    for(let i=0;i<48;i++)for(let j=0;j<24;j++){
      const u=i/48,w=j/24;
      if(sin(u*18+w*5)+cos(w*15-u*2)+sin(w*8+u*16)*.48>.42)
        dot(35+i*7,38+j*7,1.2+1.42*(.5+.5*sin(i/3-t*3+j*.26)),color(78,.8));
    }
    for(let i=0;i<4;i++){
      const bx=63+79*i,by=68+27*(i%3);
      dot(bx,by,4,white);dot(bx,by,6+15*pulse,null,color(73,1-pulse),2);
      if(i<3)curve(26,u=>[bx+79*u,by-42*sin(u*PI)+27*((i+1)%3-i%3)*u],color(85),1.4);
    }
  }else if(has(/filings|image-particles/)){
    for(let i=0;i<33;i++)for(let j=0;j<20;j++){
      const u=i*12+7,w=j*12+9,a=atan2(y0-w,x0-u),r=hypot(x0-u,y0-w);
      if(has(/filings/))line(u,w,u+10*cos(a),w+10*sin(a),color(55+32*sin(t+r*.02),1,r*.5),2.8);
      else{const d=70*exp(-r*r/2600);dot(u-d*cos(a),w-d*sin(a),2+2*abs(sin(j*.32+i*.4+t)),color(59+.16*w,.94,u*.44))}
    }
  }else if(has(/three|vgpu|intelligence|orb/)){
    const wave=has(/shader|watercolour|vectors|uniform/);
    for(let i=-18;i<=18;i++){
      const z=i/19,r=88*Math.sqrt(1-z*z);
      curve(85,u=>{
        const a=tau*u+t*.9,offset=14*sin(a*4+z*3+t*2)+6*cos(t*2.2+6*a);
        const d=wave?1.5:1;
        return [x+cos(a)*(r+offset*d),v+z*78+sin(a)*(r*.45+offset)+offset*d*.75];
      },color(64+sin(i*.16+t)*18,.65,i*5+t*24),has(/material|colours/)?4:1.65);
    }
    haze(x,v,92,color(67,.38,65));
    if(has(/orbit|camera/)){const bx=cos(t)*130,by=sin(t)*37;dot(x+bx,v+by,12,white);haze(x+bx,v+by,31,white)}
  }else{
    const big=has(/icon-cloud|apple-watch/),count=big?26:has(/orbiting/)?13:670;
    for(let i=0;i<count;i++){
      const z=1-(i+.5)/count*2,r=Math.sqrt(1-z*z),a=i*2.4+t*.83+p*1.4;
      let dx=cos(a)*r,dy=z,dz=sin(a)*r;
      if(has(/globe/) && (dz<-.3 || sin(dx*7+z*6+t)+cos(i*.7+z*4)<-.45))continue;
      if(has(/orbiting/)){dx=cos(a)*(.4+i*.05);dy=sin(a)*(.4+i*.05)}
      const spread=has(/particles/)?177:102,bx=x+dx*spread,by=v+dy*98+dz*13;
      const size=(big?14:count<20?8:2.1)*(.84+.46*dz);
      if(big){box(bx-size,by-size,size*2,size*2,6,color(56,.94,i*47));dot(bx,by,size*.45,null,white,2)}
      else dot(bx,by,size,color(80,.6+.4*dz,i%72));
    }
  }
}
export function atmosphereDemo(s){
  if(s.kind==='symbol')return symbol(s);
  if(s.kind==='auras')return ambient(s);
  if(s.kind==='particles')return spatial(s);
  const {item,t,p,y,dot,curve,color,white,haze,box,line,txt}=s;
  const x=200+(p-.5)*200,yy=125+(y-.5)*110;
  if(item.demo==='mood-recognition'){
    dot(200,122,75,color(64,1,160*p));for(const dx of [-31,31])dot(200+dx,106,7,'#151627');
    curve(22,u=>[168+64*u,151+(p-.5)*37*sin(u*PI)],'#151627',5);
  }else if(item.demo==='voice-position'){
    for(let j=0;j<10;j++)dot(x,yy,(j*16+t*47)%160,null,color(75,.56),1.65);
    dot(x,yy,14,white);box(184,164,32,58,6,'#141824',white);line(193,215,207,215,white,2);
  }else{
    for(let i=0;i<9;i++)for(let j=0;j<5;j++){
      const u=48+i*38,v=49+j*38,z=exp(-((x-u)**2+(yy-v)**2)/3900);
      box(u-12+z*.72*(x-u),v-12+z*.72*(yy-v),24,24,7,color(40+45*z),color(80));
    }
    dot(x,yy,19,'#ffac81');haze(x,yy,37,'#ff764b');
  }
}
