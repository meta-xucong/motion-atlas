import {controls} from './controls.js';
import {interfaceScene} from './interface.js';
const {sin,cos,abs,exp,floor,min,max,round,PI}=Math;
function ui(s){
  const {item,p,y,t,pulse,k,active,box,haze,line,dot,txt,color,cursor,art,at,layer,crop,c,gradient,white,ink,muted}=s;
  const q=item.demo.replace(/^(base|radix|clerk)-/,''),has=r=>r.test(q),f=active?p:pulse;
  const role=(kind,key=q)=>interfaceScene({...s,kind,key});
  const control=(kind,key=q)=>controls({...s,kind,key});
  if(has(/contact|login|signup|registration|auth|sign-in/)){
    const split=has(/split|social|image|02|04/),x=split?170:75,w=split?191:250;
    if(split)art(0,24,20,131,210);
    box(x,20,w,210,14,'#1b202d','#fff5');
    txt(has(/contact/)?'Contact':has(/login|sign-in/)?'Sign in':'Join studio',x+19,55,22,white,'Georgia','left');
    for(let i=0;i<2;i++){
      box(x+17,82+i*44,w-34,35,7,'#fff1',f<.5===!i?color(80):'#fff4');
      txt(i?'••••••••'.slice(0,round(f*8)):'hello@studio.io'.slice(0,3+round(f*12)),x+26,100+i*44,14,white,'Arial','left');
    }
    box(x+17,176,w-34,36,9,color(52+12*f));txt('Continue  →',x+w/2,194,15);return;
  }
  if(has(/slider|resizable|direction|aspect-ratio/))return control('slider');
  if(has(/checkbox|switch|radio|toggle/)&&!has(/group/))return control('toggle');
  if(has(/tooltip|hover-card|popover/))return role('tooltip');
  if(has(/avatar|user-button/))return role('avatar');
  if(has(/input|text.?area|conditional-field|label|field|command|form|code-block/))return control('field');
  if(has(/theme/))return control('toggle','theme-toggler');
  if(has(/dialog|modal|sheet|drawer|alert|notch|island/)){
    const wide=has(/notch|island/),drawer=has(/sheet|drawer/),w=wide?94+166*f:drawer?192:243,h=wide?36+58*f:drawer?214:138;
    if(!wide){art(2,29,19,342,212,11);box(29,19,342,212,11,'rgba(0,0,0,'+(.18+f*.54)+')')}
    const x=drawer?321-f*149:200-w/2,v=drawer?18:wide?39:99-49*f;
    box(x,v,w,h,wide?23:12,'#161822','#fff8');
    if(wide){dot(x+23,v+19,8,color(75));for(let i=0;i<10;i++)box(x+w-59+i*4,v+16+5*cos(i+t*5),2.5,8+f*8,1,white)}
    else{
      txt(has(/video/)?'Watch film':has(/alert/)?'Confirm change':'New project',x+21,v+30,19,white,'Arial','left');
      for(let j=0;j<(drawer?6:2);j++)box(x+21,v+55+j*15,w-65-(j%3)*21,5,2,'#fff5');
      box(x+19,v+h-48,w-38,32,7,color(48+12*f));txt(has(/video/)?'▶   Play':'Continue',x+w/2,v+h-33,14);
    }return;
  }
  if(has(/dropdown|select|context-menu|combobox|accordion|faq|collaps|questionnaire|calendar|date-picker/)){
    const a=has(/faq|accordion|collaps/),idx=min(2,floor(p*3));
    for(let i=0;i<3;i++){
      const ex=a?42*max(0,1-abs(2*p-i)):0;
      const v=a?31+i*48+max(0,min(1,i-2*p))*38:51+i*(41+13*f);
      box(77,v,246,42+ex,8,idx===i?color(43):'#242632','#fff3');
      txt((a?['How it works','Getting started','Examples']:has(/calendar|date/)?['Today','Tomorrow','Next week']:['Studio','Gallery','Archive'])[i],96,v+21,16,white,'Arial','left');
      txt(a?(ex>20?'−':'+'):idx===i?'✓':'',300,v+21,17);
      if(ex>18)box(97,v+46,146,5,3,'#fff8');
    }
    cursor(228+43*p,58+113*p);return;
  }
  if(has(/navbar|nav-|navigation|menu|tabs|dock|group|bar|pagination|breadcrumb|tab|button-group/))return role('bar',has(/dock/)?'dock':q);
  if(has(/button|hold|press|basket/)){
    const scale=has(/pulsat/)?1+.13*f:1;
    at(200,125,0,()=>{
      c.scale(scale,scale);
      const g=gradient(-160+160*f,-20,172,10,color(50),has(/rainbow/)?color(68,1,117):white,color(60,1,has(/rainbow/)?240:12));
      box(-109,-34,218,68,34,g);
      if(has(/shiny|shimmer|rainbow|pixel/))box(-106,-31,212,62,32,'#161621');
      if(has(/hold|multi-state|basket|copy|create/))box(-103,-28,f*206,56,27,ink);
      const text=has(/hold/)?'Hold to confirm':has(/basket/)?'Add to bag':has(/copy/)?'Copy link':has(/create/)?'New file':'Explore   →';
      crop(-98,-21,196,42,()=>{
        const dy=has(/rolling/)?f*40:0;
        txt(f>.84&&has(/hold|multi-state|basket|create|copy/)?'✓  Done':text,0,-dy,19,white);
        if(dy)txt(text,0,40-dy,19,white);
      });
    });cursor(130+p*134,156-12*f);return;
  }
  if(has(/kbd|badge|item|empty|card|separator|attachment|marker/)){
    const x=113+24*f;box(x,70,153,111,18,'#fff2','#fff5');
    if(has(/card|empty|item/))art(0,x+7,77,139,97,11,1+.22*f);
    else{txt(has(/kbd/)?'⌘  K':has(/attachment/)?'＋   File':'Active',x+77,125,26);dot(x+132,90,5+4*f,color(76))}
    cursor(x+108,144-31*f);return;
  }
  return role('list');
}
function web(s){
  const {item,p,t,active,y,x0,y0,pulse,box,txt,at,art,haze,c,layer,crop,line,dot,curve,color,white,ink,cursor,gradient}=s;
  const q=item.demo,g=item.series,has=r=>r.test(q+' '+g),f=active?p:pulse;
  if(s.kind==='tree'||has(/file-tree|sidebar|terminal|code-comparison|live-panel/)){
    const terminal=has(/terminal|code/),w=terminal?0:54+84*p;
    box(30,24,340,202,12,'#101320','#fff4');
    for(let j=0;j<3;j++)dot(48+j*13,40,3,color(71,1,j*91));
    if(w){box(35,55,w,165,7,'#ffffff14');
      for(let j=0;j<6;j++){
        const dx=has(/tree|folder/)?(j%3)*7:0;
        if(j===floor(f*6)%6)box(39+dx,62+j*25,w-12-dx,20,5,color(47));
        dot(51+dx,72+j*25,3.5,white);box(62+dx,69+j*25,w-33-dx,6,3,'#fff6');
      }
    }
    if(has(/dashboard/)){for(let j=0;j<10;j++){const h=40+87*abs(sin(t+j));box(48+w+j*(302-w)/10,192-h,(302-w)/10-4,h,4,color(65,1,j*7))}}
    else if(terminal){
      ['> studio init','✓  Building assets','✓  Ready in 142ms','> start preview'].forEach((str,i)=>{
        txt(str.slice(0,max(0,floor(t*16%83)-i*18)),58,77+i*36,18,i===1?color(81):white,'monospace','left');
      });
      box(55+130*f,205,64,3,1,color(75));
    }else for(let i=0;i<7;i++){
      box(51+w,65+i*22,(209-w*.54)*(.79+.17*sin(i+f)),8,3,i===floor(p*7)?color(76):'#fff5');
      if(has(/table/))txt(20+i*4,329,69+i*22,12);
    }
  }else if(s.kind==='chat'){
    const code=has(/tool|terminal|stack|test|code|trace/);
    box(50,21,300,207,13,'#151622','#fff3');
    for(let i=0;i<3;i++){
      const xx=i===1?156:65,v=39+i*48-p*8;
      box(xx,v,178,39,11,i===1?color(42):'#fff1');
      if(i===0)txt(code?'Run check':titleFor(q),xx+13,v+20,15,white,'Arial','left');
      else if(i===1)txt(code?'Build complete':'Show details',xx+16,v+20,14);
      else for(let j=0;j<3;j++)dot(xx+21+j*17,v+19+5*sin(t*5+j),4,color(76));
    }
    box(66,185,268,31,15,'#fff1','#fff5');box(80,197,36+133*f,6,3,'#fff6');txt('↑',314,201,17);
  }else if(s.kind==='light'){
    const glare=has(/glare|shine|magic|neon|flare/),ww=has(/expand/)?191+125*f:229;
    at(200,125,(p-.5)*.23,()=>{
      c.transform(.95+.05*f,.05*(p-.5),.13*(p-.5),1,0,0);
      if(glare){c.shadowBlur=29;c.shadowColor=color(66);box(-ww/2-4,-83,ww+8,166,18,gradient(-120+120*p,-62,129,88,color(67),white,color(63,1,126)));c.shadowBlur=0}
      if(has(/depth|cards/))for(let i=2;i>0;i--)art(i,-ww/2+(p-.5)*i*74,-79-i*8,ww,158,15);
      if(has(/tweet/)){box(-ww/2,-79,ww,158,15,'#222431');dot(-78,-43,17,color(74));txt('Studio',-23,-43,17);for(let i=0;i<3;i++)box(-90,-6+i*21,153+12*sin(i),6,3,'#fff6')}
      else art(0,-ww/2,-79,ww,158,15,1+.14*f);
      crop(-ww/2,-79,ww,158,()=>haze((p-.5)*ww,(y-.5)*135,112,'#ffffffaf'),15);
    });
  }else if(s.kind==='depth'){
    const v=active?y:.5+.47*sin(t*1.56-.84);
    if(has(/progress|hide-header|footer|sticky|pinning|shrink/)){
      txt(has(/footer/)?'Contact':'Portfolio',200,182,42,white,'Georgia');
      art(1,35,48-v*123,330,164,9);
      box(30,18-23*v,340,44-12*v,8,ink,'#fff6');txt('Studio      Work      About',200,40-29*v,14);box(30,13,340*v,4,2,color(77));
    }else if(has(/text|word|highlight|velocity/)){
      ['Shape','moving','letters'].forEach((w,i)=>txt(w,200+(i%2?1:-1)*(v-.5)*117,72+i*56,51,color(54+29*abs(sin(i+v*4))), 'Georgia'));
    }else if(has(/zoom|poster|screenshot|spotlight|image-reveal/)){
      art(2,25,15,350,220,9,1+.95*v);
      txt('FORM',200,125+65*(v-.5),43+26*v);
    }else for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const offset=(j===0?-1:1)*(v-.5)*205;
      const horizontal=has(/horizontal/);
      art(i+j,141+i*125+(horizontal?offset:0),75+j*108+(horizontal?0:(i===0?offset:-offset)),116,99,8);
    }
  }else if(has(/android|iphone|ipad|safari|macbook|app-store|keyboard/)){
    const phone=has(/android|iphone/),w=phone?106:268,h=phone?210:166;
    at(200,125,(f-.5)*.12,()=>{
      box(-w/2,-h/2,w,h,15,'#0c0d12','#fff9');art(1,-w/2+6,-h/2+16,w-12,h-22,9,1+.48*f);
      if(phone)box(-15,-h/2+8,30,6,3,'#333');
      else for(let j=0;j<3;j++)dot(-w/2+14+9*j,-h/2+9,2.3,color(74,1,73*j));
    });
  }else if(has(/hero|cta|footer|landing|banner|empty|pricing/)){
    const center=has(/center|big-text|banner|empty/),text=has(/footer/)?'Get in touch':has(/cta/)?'Start today':has(/pricing/)?'$'+round(f*80+12):'Monument';
    box(18,18,364,214,12,'#15161c','#fff3');
    crop(18,18,364,214,()=>{
      if(has(/grid|line|scales/))for(let j=0;j<14;j++)line(20+j*28,18,20+j*28,232,'#fff2');
      if(has(/beam|gradient|shadow|noise|color|mesh|mousemove|fluid/)){
        haze(x0,y0,156,color(62,.84));
        if(has(/fluid|mesh|color/))haze(400-x0,250-y0,140,color(62,.91,147));
      }
      if(has(/dither|noise|flicker|shader/))for(let j=0;j<28;j++)for(let i=0;i<42;i++)dot(i*9,j*9,1+.8*sin(t*3+i*.3+j*.1),color(78,.59));
      if(has(/beam|hub/))for(let i=0;i<4;i++)curve(42,u=>[20+356*u,124+sin(u*7+i+t)*63],color(68,.6,i*24),1.4);
      if(center||has(/full-background/)){art(2,18,18,364,214,10,1.12+f*.3);box(18,18,364,214,7,'#0006')}
      else for(let i=has(/images|cards|masonry|stack|gallery/)?2:0;i>=0;i--)at(291+i*17,125+sin(t*2+i)*12,(i-1)*.065,()=>art(i,-72,-81,144,162,8,1+.06*f));
      txt('S T U D I O',42,43,11,white,'Arial','left');
      if(has(/nav|tabs/)){box(164,28,194,24,12,ink);box(170+110*f,31,67,18,9,color(52));txt('Studio    Work    About',259,40,12)}
      if(has(/logo|marquee/)){for(let i=0;i<6;i++)dot(34+(i*65+t*38)%340,212,7,color(78,1,i*43))}
      if(has(/frame|shadow|huge/))box(25,25,350,200,10,null,white);
      if(has(/morph|playful/)){for(let j=0;j<3;j++)at(295,125,t+j*2.1,()=>box(-25,39,50,50,6+18*f,color(62,.81,j*87)))}
      if(has(/scroll|parallax/))for(let j=-2;j<=2;j++)art(j,215+(j%2)*45,47+j*81+(t*51)%81,88,75,5);
      txt(text,center?200:122,113+sin(t*2)*6,center?48:32,white,'Georgia');
      if(has(/chat|prompt|planner/)){box(52,153,289,44,14,ink,white);txt('Design a new page'.slice(0,3+round(14*f)),72,175,16,white,'Arial','left');txt('↑',318,175,18);return}
      const x=center?149:44;box(x,158,94+10*f,28,16,white);txt('Explore  ↗',x+49,172,13,ink);
    });
   }else if(has(/isometric|box-illustration/)){
    for(let j=2;j>=0;j--)at(200,109+j*(19+9*p),0,()=>{
      c.scale(1,.52);c.rotate(PI/4+(p-.5)*.45);
      box(-78,-78,156,156,12,color(48+j*12,1,j*38),white);
      for(let k=0;k<4;k++)for(let i=0;i<4;i++)box(-67+i*35,-67+k*35,30,30,6,'#fff3',white);
    });
  }else if(has(/skeleton|accordion|sticky|inline-icon|dither|level|square-edges|hover-and-text/)){
    const vertical=has(/vertical|large|centered|dither/);
    if(!vertical)art(0,214,35,151,180,9,1+.2*f);
    for(let j=0;j<3;j++){
      const x=vertical?45+j*106:32,v=vertical?47+16*sin(t*2+j):34+j*66;
      const w=vertical?94:160,h=vertical?151:55;
      const g=gradient(x-51+f*111,v,87,24,'#fff2','#fff9','#fff2');
      box(x,v,w,h,has(/square/)?0:12,color(36,.64,j*26),'#fff5');
      if(has(/icon/))dot(x+18,v+26,12,white);
      if(vertical)box(x+10,v+12,w-20,76,7,g);
      box(x+w*.23,v+h-37,w*.53,7,4,g);box(x+w*.23,v+h-23,w*.34,5,2,g);
    }
  }else if(has(/list|testimon|logo|team|stack|feature|stats/)&&!has(/grid|bento/)){
    for(let j=0;j<4;j++){const amp=exp(-((p*3-j)**2)),x=54+15*amp,yy=28+49*j;
      box(x,yy,269+16*amp,41,10,color(31+amp*24,.7,j*15),'#fff3');art(j,x+7,yy+5,31,31,15);box(x+52,yy+12,124+amp*48,6,3,white);box(x+52,yy+25,83,4,2,'#fff6')}
  }else{
    const cols=has(/three|columns|blog|vertical|grid-wall/)?3:2;
    if(has(/tabs/))box(27,5,56+155*p,5,2,white);
    for(let i=0;i<cols;i++)for(let j=0;j<2;j++){
      const gap=cols===2?169:114,w=gap-8,shift=(has(/symmetric|centered/)?8:has(/masonry|illustration/)?34:23)*sin(t*2+i*1.35),h=j===0?99+shift:99-shift;
      const x=34+i*gap,v=j===0?23:130+shift;
      art(i+j*cols,x,v,w,h,9);
      if(has(/workspace|dashboard|illustration|contact|stats/))for(let k=0;k<6;k++)box(x+11+k*12,v+h-16,8,-(8+22*abs(sin(t+k))),2,color(77));
      if(has(/grid|feature|bento/))box(x+12,v+h-17,38+f*25,5,2,white);
    }
  }
}
function titleFor(s){return s.split('-').join(' ').slice(0,21)}
export function interfaceDemo(s){
  if(s.kind==='ui')return ui(s);
  return web(s);
}
