import {controls} from './controls.js';
import {typography} from './lettering.js';

const {sin,cos,abs,floor,min,max,round,exp,PI}=Math,tau=PI*2;
const clamp=x=>min(1,max(0,x));
function letters(s){
  const {c,item,t,p,pulse,box,txt,art,at,curve,color,white,gradient,dot,layer}=s;
  const q=item.demo,has=r=>r.test(q);
  if(has(/number|counter|stats|remaining|speed|state-update/)){
    const n=round(p*9674);
    const text=has(/price|format/)?'$'+n.toLocaleString('en-US'):has(/speed/)?round(248*p)+' km/h':has(/remaining/)?(280-round(p*280))+' / 280':n.toLocaleString('en-US');
    txt(text,200,117,has(/remaining/)?50:63,white,'monospace');
    if(has(/trend|stats/))curve(33,u=>[83+234*u,198-47*u+sin(t*2+u*12)*11],color(75),4);
    else{box(75,177,250,6,3,'#fff4');box(75,177,250*p,6,3,color(72));dot(75+p*250,180,9,white)}
    return;
  }
  if(has(/spinning/)){
    const str='MOTION   /   ATLAS   /   ';
    Array.from(str).forEach((l,i)=>{const a=i*tau/str.length+t*.93+p;at(200+sin(a)*84,125-cos(a)*84,a,()=>txt(l,0,0,24))});
    dot(200,125,28,color(62));return;
  }
  if(has(/typing|typewriter|morph|word-rotate|flip|highlight|3d-flip/))return typography({...s,key:q,kind:'type'});
  const word=has(/japanese/)?'モーション':has(/languages/)?'动效设计':has(/comic/)?'POW!':has(/aurora/)?'Aurora':'Motion';
  const spacing=min(47,304/word.length);
  if(has(/video/)){art(0,28,43,344,164,10,1.12+p*.56);box(28,43,344,164,10,'#10101c66')}
  if(has(/line-shadow/))for(let i=0;i<12;i++)txt(word,200+i,125+i*2,77,color(62,.15+.54*pulse));
  const g=gradient(32+189*p,61,136,99,color(69),white,color(70,1,135),color(65,1,210));
  [...word].forEach((l,i)=>{
    const d=has(/center/)?abs(i-word.length/2):i;
    const f=clamp((sin(t*2.5-d*.45)+1)*.72);
    const glyph=has(/scramble|hyper/)&&f<.65?'#@IX07AB'[floor(t*17+i*3)%8]:l;
    const x=200+(i-(word.length-1)*.5)*spacing;
    const flip=has(/scatter|kinetic|comic/)?1-f:0;
    at(x+sin(i*34)*flip*34,125+(1-f)*(has(/scatter/)?sin(i+1)*78:has(/reveal|split|wavy/)?39:9),flip*sin(i)*.72,()=>{
      const zoom=has(/resize|comic/)?1+f*.28:1;c.scale(zoom,zoom);
      c.globalAlpha=has(/reveal|split/)?.2+.8*f:1;
      if(has(/aurora|gradient|shiny|sparkles/)){c.shadowColor=color(62);c.shadowBlur=13+8*f}
      txt(glyph,0,0,has(/japanese|language/)?43:67,has(/gradient|shiny|aurora|comic/)?gradient(-26,-45,46,82,color(73,1,t*80+i*23),white,color(64,1,i*43+t*72)):white,'Arial Black, sans-serif');
    });
  });
  if(has(/sparkles/))for(let i=0;i<14;i++)txt('✦',36+(i*97)%320,125+sin(i)*73,6+16*abs(sin(i+t*2)),g);
}
function transition(s){
  const {c,item,t,p,pulse,active,art,box,txt,dot,line,color,white,layer,at,crop,gradient,curve,ink,haze}=s;
  const q=item.demo,has=r=>r.test(q),f=active?p:.5-.47*cos(t*2.12),a=f*PI;
  if(s.kind==='mask'||has(/clip-path|pixel-image|blur-fade|page|overlay/)){
    art(0,13,12,374,226,8);
    const paint=()=>art(1,13,12,374,226,8,1.16-.16*f);
    if(has(/iris|scope/))layer(()=>{dot(active?s.x0:200,active?s.y0:125,8+212*f,white);c.clip();paint()});
    else if(has(/fade|overlay/))layer(()=>{c.globalAlpha=f;paint()});
    else if(has(/pixel/)){
      for(let i=0;i<13;i++)for(let j=0;j<8;j++)if(((i*29+j*13)%97)/97<f)crop(13+i*29,12+j*29,29,29,paint);
    }else if(has(/doors/)){crop(13,12,187*f,226,paint);crop(387-187*f,12,187*f,226,paint)}
    else if(has(/blinds|shutter|stagger|mixed/)){
      for(let j=0;j<10;j++){
        const k=clamp(f*1.4-.04*j);
        if(has(/shutter/))crop(13,12+j*22.6,374,22.6*k,paint);
        else crop(13+j*37.4,12,has(/stagger/)?37.6:37.6*k,has(/stagger/)?k*226:226,paint);
      }
    }else layer(()=>{c.beginPath();c.moveTo(13,12);c.lineTo(12+400*f,12);c.lineTo(13+371*f-(has(/clip/)?91:0),238);c.lineTo(13,238);c.clip();paint()});
    return;
  }
  if(has(/color|colours/)){
    for(let j=0;j<6;j++)box(44+j*53,55+21*sin(j+t*2),47,132,23,color(65,1,j*35+f*180));
    return;
  }
  if(has(/stagger|variants|layout|activity|shared|folder|presence|options/)){
    for(let j=0;j<12;j++){
      const phase=has(/random/)?j*41%13:has(/edges/)?abs(j-6):j;
      const z=.5+.5*sin(t*2-phase*.4);
      const x=77+j%4*82,y=57+floor(j/4)*68;
      const flow=has(/layout|folder|shared/);
      at(flow?x+(5-j)*4*z:x,y+(1-z)*19,flow?z*.27:0,()=>{
        const scale=.42+z*.58;c.scale(scale,scale);
        box(-32,-28,64,56,flow?11+16*z:13,color(62,.3+.7*z,j*14));
        if(flow)txt(String(j+1),0,0,15);
      });
    }
    return;
  }
  if(has(/press|tap|hold|bobble|hover|tab-select|arrow-link|gestures/)){
    const u=s.tapped?1:s.held?clamp(t-s.click):f;
    box(108+8*u,92+5*u,184-16*u,66-10*u,32,color(51+19*u),white);
    txt(has(/arrow/)?'Explore   ↗':has(/tap/)?'Tap twice':has(/hover/)?'Hover':'Press',200,125,22-3*u);
    s.cursor(128+104*p,154-22*u);return;
  }
  if(has(/pinch|rack-focus|correction|zoom|enter|exit|feature-expand|aspect/)){
    const z=has(/exit/)?1-f:f;
    at(200,125,has(/rotate/)?z*PI:0,()=>{
      if(has(/rack/))c.filter='blur('+(1-z)*7+'px)';
      c.globalAlpha=.25+.75*z;
      art(0,-(73+80*z),-78,146+160*z,156,12,has(/pinch/)?1+z*.8:1);
    });
    return;
  }
  const bounce=has(/bounce|keyframe/);
  for(let i=has(/blur|time|values/)?13:3;i>=0;i--){
    const b=a-i*.09,dist=has(/rotate|spin/)?0:105;
    at(200-cos(b)*dist,bounce?175-126*abs(sin(3*b)):125-sin(2*b)*42,b*1.5,()=>{
      c.globalAlpha=1/(1+i*1.32);box(-37,-37,74,74,10+f*23,gradient(-36,-31,72,60,white,color(57),color(43,1,71)));
      dot(17,-14,6,ink);
    });
  }
}
function feedback(s){
  const {item,c,t,p,y,pulse,active,x0,y0,at,art,haze,txt,dot,line,box,cursor,color,curve,white,ink,gradient,crop,layer}=s;
  const q=item.demo,has=r=>r.test(q),d=p*2-1;
  if(s.kind==='wait'){
    if(has(/fill-text|line-reveal/)){
      txt('Loading',200,125,59,'#454656');crop(65,45,270*p,155,()=>txt('Loading',200,125,59,white));return;
    }
    if(has(/dots|bounce/)){
      for(let j=0;j<3;j++){const z=abs(sin(t*4-j*.78));dot(144+56*j,146-37*z,12+9*z,color(72,1,j*45))}
    }else if(has(/skeleton|suspense|infinite|blur/)){
      for(let j=0;j<3;j++){
        const yy=51+j*60;
        const g=gradient(p*360-85,0,154,40,'#343640','#a6b2cb','#343640');
        box(62,yy-4,47,47,11,g);box(122,yy,209,14,6,g);box(122,yy+24,134,9,4,g);
      }
    }else if(has(/ping|pulse/)){
      const z=(t*.84)%1;dot(200,125,25+65*z,color(65,1-z));dot(200,125,has(/pulse/)?32+p*23:27,color(80));
    }else if(has(/circular|spin|circle/)){
      dot(200,125,66,null,'#fff2',11);c.beginPath();c.arc(200,125,66,3*t,3*t+1+p*5);c.strokeStyle=color(76);c.lineWidth=11;c.lineCap='round';c.stroke();
      if(has(/progress/))txt(round(p*100)+'%',200,125,27);
    }else return controls({...s,kind:'gauge',key:'progress'});
    return;
  }
  if(has(/transition-/)){
    at(has(/transform|all/)?98+204*p:200,125,has(/transform/)?p*1.24:0,()=>{
      if(has(/opacity|discrete/))c.globalAlpha=has(/discrete/)?(p>.5?1:.15):p;
      if(has(/shadow|all/)){c.shadowColor=white;c.shadowBlur=p*34}
      box(-57,-57,114,114,14+p*36,color(65,1,p*185));
    });return;
  }
  if(has(/lens|image-links|image-wave|glare/)){
    art(1,44,24,312,202,10);
    if(has(/glare/)){crop(44,24,312,202,()=>box(44,24,312,202,0,gradient(x0-115,0,176,80,'transparent','#fff9','transparent')))}
    else layer(()=>{dot(x0,y0,64,null,white,4);c.clip();art(1,44-166*p,24-116*y,478,318)});
    return;
  }
  if(has(/beam/)){
    if(has(/border/)){
      box(67,57,266,136,18,ink,'#fff5');txt('Studio',200,125,35,white,'Georgia');
      curve(92,u=>{const l=(t*.33+u*.28)%1*804;return l<266?[67+l,57]:l<402?[333,57+l-266]:l<668?[333-(l-402),193]:[67,193-l+668]},color(77),4);
    }else for(let i=-1;i<=1;i++){
      const path=u=>[57+284*u,125+i*73*cos(u*PI)];
      curve(64,path,'#fff6',2);dot(...path((t*.66+i*.22+1)%1),7,color(78,1,i*52));dot(...path(0),14,white);dot(...path(1),14,white);
    }
  }else if(has(/morph|drawing|motion-path|bezier|offset-loop|spring|plane/)&&!has(/cursor|pointer/)){
    const path=u=>has(/morph/)?[200+sin(u*tau)*(77+d*21*sin(u*tau*4)),125+cos(u*tau)*(77+d*21*sin(u*tau*4))]:
      [48+u*304,125+67*sin(u*tau+(has(/spring/)?u*16+t:0))];
    curve(107,u=>path(has(/drawing/)?p*u:u),color(75),4);
    if(has(/plane/))txt('➤',...path(p),30);else dot(...path(p),10,white);
  }else if(has(/ripple/)){
    if(has(/button/))box(84,87,232,76,36,color(46));
    const x=active?x0:200,v=active?y0:125;
    for(let j=0;j<4;j++){const r=(j/4+t*.47)%1;dot(x,v,7+105*r,color(69,.25*(1-r)),color(90,1-r),3)}
    if(has(/button/))txt('Continue',200,125,24);
  }else if(has(/grid|matrix/)){
    for(let x=52;x<355;x+=32)for(let v=31;v<228;v+=32){
      const a=Math.atan2(v-y0,x-x0),r=Math.hypot(v-y0,x-x0),shift=28*exp(-r*r/5000);
      at(x+cos(a)*shift,v+sin(a)*shift,shift*.05,()=>has(/matrix/)?txt(r<56?'1':'0',0,0,19,color(57+shift)):box(-12,-12,24,24,6,color(46+shift)));
    }
  }else{
    if(has(/magnet/))box(107+d*45,91+(y-.5)*64,186,68,31,color(58));
    if(has(/conic/)){for(let j=0;j<92;j++)line(x0,y0,x0+cos(j*tau/92)*333,y0+sin(j*tau/92)*333,color(65,.8,j*4+t*53),16)}
    if(has(/follow|trail|smooth|pointer|cursor/))for(let i=18;i>0;i--){
      const f=i/18,dx=active?x0+(200-x0)*f:200+134*sin((t-.024*i)*1.68-.82);
      dot(dx,active?y0+(125-y0)*f:125+73*cos((t-.024*i)*1.86),12*(1-f)+1,color(68,1-f,i*6));
    }
    haze(x0,y0,63,color(73,.66));dot(x0,y0,22+11*p,null,white,2);cursor(x0,y0);
  }
}
export function motionDemo(s){
  if(s.kind==='letters')return letters(s);
  if(s.kind==='motion'||s.kind==='mask')return transition(s);
  return feedback(s);
}
