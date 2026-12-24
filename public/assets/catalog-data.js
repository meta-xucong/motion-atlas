// Original charts, sortable collections, carousel variations and toast states.
const {sin,cos,abs,floor,min,max,round,PI}=Math,tau=PI*2,clamp=x=>min(1,max(0,x));
function chart({item,c,p,t,pulse,active,haze,gradient,box,txt,dot,line,layer,at,crop,color,curve,white,ink}){
  const q=item.demo,has=r=>r.test(q),area=has(/area|banded/),bar=has(/bar|waterfall|pyramid|candle|box-plot|timeline|tooltip/),
    stacked=has(/stack|composed|multi|mix|compare|biaxial|synchron|two|custom/),negative=has(/negative|sign|waterfall|price/),
    vertical=has(/vertical|horizontal|pyramid|layout|timeline/),count=has(/tiny/)?5:has(/series|scroll|brush|zoom|performance|price/)?22:has(/month/)?12:9,
    index=round(p*(count-1)),shift=has(/series|scroll|animated|custom-animation/)?t*2.4:0;
  const val=(i,j=0)=>.5+.225*sin(i*1.4+t*1.6+j*2+shift)+.22*cos(i*.72-t*2.1+j+.23*count);
  function sector(inner,outer,a,b,col){
    c.beginPath();c.arc(200,125,outer,a,b);c.arc(200,125,inner,b,a,true);c.closePath();c.fillStyle=col;c.fill();
  }
  const wheel=has(/radial|pie|sunburst|needle|nightingale/);
  if(has(/legend|icons|label-list/)){
    const right=wheel||has(/radar/);
    for(let j=0;j<3;j++){
      const x=right?322:64+j*97,v=right?90+j*32:22;
      dot(x,v,j===index%3?6:4,color(74,1,j*61));
      txt(has(/icons/)?['✦','◎','◆'][j]:['East','West','North'][j],x+11,v,12,white,'Arial','left');
    }
  }
  if(has(/axes|axis|interval|ticks|domain|responsive|height|padding/)&&!wheel){
    for(let j=0;j<5;j++)txt(String(100-j*25),18,45+j*40,10);
    for(let j=0;j<6;j++)txt(['Jan','Feb','Mar','Apr','May','Jun'][j],47+j*60,225,11);
    if(has(/multi|biaxial/))for(let j=0;j<5;j++)txt(String(80-j*20),383,45+j*40,10);
  }
  if(has(/interactive|zoom|brush|scroll|synchron/)){
    box(44,223,312,7,4,'#fff3');box(44+167*p,223,145,7,4,color(71));dot(44+167*p,226,6,white);
  }
  if(wheel){
    const radial=has(/radial/),two=has(/two-level|sunburst|stacked/),n=radial?5:has(/needle|straight|half/)?4:7;
    const split=has(/straight|half|needle/),range=split?PI:tau;
    const focus=round(p*(n-1)),r=has(/donut|inner|label|legend|padding|gradient/)?53:4;
    let turn=split?PI:-PI/2;
    const sizes=Array.from({length:n},(_,i)=>.25+val(i,1)),sum=sizes.reduce((a,b)=>a+b);
    for(let i=0;i<n;i++){
      const extent=sizes[i]/sum*range;
      const outer=(two?70:90)+(focus===i?12:0)+(has(/nightingale/)?16*sin(t+i):0);
      if(radial){
        const begin=has(/start/)?PI/2:-PI/2;
        if(has(/grid/))dot(200,125,39+i*16,null,'#fff5');
        if(has(/label/))txt(round(val(i)*100)+'%',190,95-i*16,11,white,'Arial','right');
        sector(24+i*16,36+i*16,0,tau,'#fff2');
        sector(24+i*16,36+i*16,begin,begin+(.08+val(i)*.83)*tau,color(focus===i?79:61,1,i*46));
      }else{
        const gap=has(/separator-none/)?0:has(/padding|gap/)?.053:.012;
        sector(r,outer,turn,turn+extent-gap,color(focus===i?80:60,.98,i*44));
        if(two)for(let j=0;j<3;j++)sector(84,98+j*3,turn+j*extent/3,turn+(j+1)*extent/3-.02,color(69,.93,i*44+12*j));
        if(has(/label|legend/))txt(Math.round(100*extent/range)+'%',200+121*cos(turn+extent/2),125+103*sin(turn+extent/2),13);
      }
      turn+=extent;
    }
    if(has(/needle/)){line(200,125,200-87*cos(p*PI),125-87*sin(p*PI),white,4);dot(200,125,8,white)}
    if(has(/text|active|needle/))txt(Math.round(val(focus)*100),200,125,radial?20:29);
  }else if(has(/radar|wind-rose/)){
    const count=has(/rose/)?12:has(/radius|shape/)?5:7;
    const point=(u,r)=>[200+sin(u*tau)*r,125-cos(u*tau)*r];
    if(!has(/grid-none|no-lines/))for(let i=0;i<count;i++)line(200,125,...point(i/count,100),'#fff4');
    if(has(/grid-fill|circle-fill/))dot(200,125,100,color(42,.46));
    if(has(/dots|label-custom/))for(let i=0;i<count;i++)txt(has(/label/)?String(i+1):'•',...point(i/count,112),14);
    if(!has(/grid-none/))
    for(let r=20;r<=100;r+=20)curve(has(/circle/)?56:count,u=>point(u,r),'#fff4');
    for(let j=0;j<(has(/range|multiple|stack|opacity/)?2:1);j++){
      const position=(u,i)=>point(u,31+val(i%count,j)*76);
      curve(count,position,color(79,1,j*135),3,has(/lines-only/)?null:color(54,.4,j*135));
      for(let i=0;i<count;i++)dot(...position(i/count,i),i===round(p*count)?6:3,white);
    }
  }else if(has(/treemap/)){
    let x=32;
    for(let i=0;i<4;i++){
      let y=34,w=i===3?368-x:55+val(i)*49;
      for(let j=0;j<3;j++){
        const h=j===2?216-y:36+39*val(i+j,1);
        box(x,y,w-4,h-4,has(/gap/)?9:4,color(43+i*7,.86,j*31));
        if(h>33)txt(Math.round(h*w/110),x+w/2,y+h/2,14);
        y+=h;
      }
      x+=w;
    }
  }else if(has(/scatter|bubble/)){
    for(let i=0;i<(has(/performance/)?280:46);i++){
      const x=43+316*((i*.618)%1),y=36+178*val(i);
      dot(x,y,has(/bubble|dim/)?4+val(i,1)*14:has(/performance/)?2:5,color(72,.76,i%3*54));
      if(has(/label/)&&i<7)txt(i+1,x,y-16,13);
    }
    if(has(/line/))line(33,174,367,53+90*p,white,2);
  }else{
    const base=negative?129:205,dx=312/(count-1),vx=i=>44+i*dx,vy=(i,j=0)=>base-(negative?val(i,j)-.5:val(i,j))*(negative?155:159);
    if(!has(/tiny/))for(let i=0;i<5;i++)line(31,45+i*40,370,45+i*40,'#fff2');
    if(has(/reference|price/))line(30,125,369,125,'#ffba77',1.8);
    if(area||!bar||has(/composed|line/)){
      const n=stacked||has(/range/)?2:1;
      for(let j=0;j<n;j++){
        const pts=Array.from({length:count},(_,i)=>[vx(i),vy(i,j)]);
        if(has(/dashed/))c.setLineDash([6,5]);
        const path=()=>{
          c.beginPath();c.moveTo(...pts[0]);
          for(let i=1;i<count;i++){
            const [x,y]=pts[i],[ax,ay]=pts[i-1];
            if(has(/step/))c.lineTo(x,ay);
            if(has(/linear|step|straight/))c.lineTo(x,y);
            else c.bezierCurveTo(ax+dx*.48,ay,x-dx*.48,y,x,y);
          }
        };
        if(area){path();c.lineTo(356,base);c.lineTo(44,base);c.closePath();c.fillStyle=gradient(0,41,0,162,color(64,.72,j*122),color(54,.04,j*122));c.fill()}
        path();c.strokeStyle=color(74,1,j*122);c.lineWidth=3;c.stroke();
        if(has(/dot|point|label|custom|simple/))pts.forEach((pt,i)=>{
          dot(...pt,has(/custom/)?5:3.3,has(/colors/)?color(71,1,i*42):white);
          if(has(/label/))txt(round(val(i)*100),pt[0],pt[1]-12,12);
        });
        c.setLineDash([]);
      }
    }
    if(bar){
      for(let i=0;i<count;i++){
        const v=val(i),height=vertical?272*v:base-vy(i),width=dx*(has(/width/)?(.18+.58*pulse):.64);
        const x=vx(i)-width/2,clr=color(i===index?82:61,.89,height<0?160:i*4);
        if(vertical){
          const y=34+i*178/count;
          box(37,y,height,138/count,3,clr);
          if(has(/pyramid/)){box(200,y,-v*145,138/count,3,color(81));box(200,y,v*145,138/count,3,color(58))}
        }else{
          if(has(/background/))box(x,41,width,164,3,'#fff2');
          if(has(/candle|box-plot/))line(vx(i),vy(i)-16,vx(i),vy(i)+39,white);
          const h=has(/candle|box-plot|range/)?24:height;
          box(x,vy(i),width,h,has(/radius|round/)?9:3,clr);
          if(stacked)box(x,vy(i),width,h*.39,3,color(72,.91,124));
          if(has(/label/))txt(round(v*100),vx(i),vy(i)-10,12);
          if(has(/pattern/))crop(x,vy(i),width,h,()=>{for(let j=0;j<25;j++)line(x,36+j*8,x+width,46+j*8,'#fff8',1.4)});
        }
      }
    }
    if(!vertical){
      const x=vx(index),yy=vy(index);
      if(!has(/indicator-none/))line(x,33,x,205,'#fff8',has(/indicator-line/)?3:1.3);
      dot(x,yy,has(/active/)?9:5,white);
      const u=min(315,max(32,x-28)),v=max(8,yy-40);
      const detail=has(/custom|advanced|formatter|tooltip-default/);
      box(u,v,56,detail?42:26,6,white);
      txt((has(/formatter/)?'$':'')+round(val(index)*100)+(has(/formatter/)?'':'%'),u+28,v+13,14,ink);
      if(detail)txt(has(/advanced/)?'↑ '+(index+1)+'%':'Q'+(index%4+1),u+28,v+30,11,ink);
    }
  }
}
function sortable({item,t,p,y,active,held,layer,at,box,haze,txt,line,dot,cursor,color,white,ink,art}){
  const q=item.demo,has=r=>r.test(q),grid=has(/grid/),wide=has(/horizontal/),multi=has(/multiple|kanban|nested|tree|table/),
    n=grid?4:wide?5:multi?3:1,m=grid?3:wide?1:5,ww=328/n,hh=wide?96:193/m,top=wide?77:29;
  const stage=active?p:(.5-.5*cos(t*2.24)),lift=active?(held?1:.68):sin(stage*PI);
  const tile=(x,y,i,drag=false)=>{
    const w=ww-(has(/margin/)?20:8),h=hh-(has(/variable/)?6+7*(i%2):6);
    box(x,y,w,h,7,drag?color(65):'#ffffff1a',drag?white:'#ffffff35');
    if(has(/handle|dual|tree/))for(let b=0;b<3;b++)dot(x+10,y+h/2+(b-1)*4,1.3,white);
    if(grid||wide){art(i,x+3,y+3,w-6,h-6,6);txt(String(i+1),x+17,y+16,14)}
    else{
      txt(String(1+i).padStart(2,'0'),x+27,y+h/2,13,white);
      box(x+44,y+h/2-3,(w-60)*(.46+.48*abs(cos(i))),6,3,drag?ink:'#ffffff74');
      if(has(/disabled/) && i===2)txt('×',x+w-19,y+h/2,19);
      if(has(/debug|collision/))box(x+3,y+3,w-6,h-6,4,null,'#ffbb66');
      if(has(/anchor/))txt('↗',x+w-18,y+h/2,14);
      if(has(/table/))line(x+w*.72,y+3,x+w*.72,y+h-3,'#fff8');
    }
  };
  if(has(/nested|container|iframe|window|overlay/))box(23,12,354,226,12,'#ffffff09',color(66));
  const start=multi?1:0,anchorX=39,anchorY=top+start*hh;
  for(let col=0;col<n;col++)for(let row=0;row<m;row++){
    let x=39+col*ww,yy=top+row*hh;
    if(has(/tree/))x+=row%3*11;
    if(col===0&&row===start&&!has(/clone|overlay/)){box(x,yy,ww-8,hh-6,8,color(52,.2),color(76));continue}
    if(has(/sortable/)){
      if(n===1&&row>0)yy-=hh*clamp(stage*m-row+.48);
      if(wide&&col>0)x-=ww*clamp(stage*n-col+.5);
      if(grid&&row===1)x-=ww*.4*lift;
    }
    tile(x,yy,col*m+row);
  }
  let x=anchorX+(n-1)*ww*stage+(n===1&&!has(/vertical-axis/)?(active?p-.5:lift)*38:0);
  let v=anchorY+(active?y:stage)*(m-start-1)*hh+(wide?-27*lift:0);
  if(has(/scroll|virtual|variable-height/))v=top+hh*(1.8+1.7*sin(t*2.4));
  if(has(/horizontal-axis/)){v=anchorY;if(n===1)x=anchorX-39+80*stage}
  if(has(/transition/))v=has(/disabled/)?top+hh*round(stage*(m-1)):top+hh*(m-1)*(1-cos(stage*PI))/2;
  if(has(/transformed|iframe/))x+=16*sin(t*4);
  if(has(/droppable/)){box(23,166,354,59,11,color(63,.27),color(68));txt('Drop here',200,197,16)}
  if(has(/sensor|pointer|popup/))dot(x+44,v+24,11+18*stage,null,color(74),3);
  if(has(/snap/)){x=round(x/20)*20;v=round(v/20)*20}
  if(has(/right-to-left/))x=400-ww-x;
  haze(x+ww/2,v+hh/2,65,color(61,.55));
  at(x+ww/2,v+hh/2,has(/overlay|transformed/)?-.12*lift:-.035*lift,()=>tile(-ww/2,-hh/2,start,true));
  cursor(x+ww*.58,v+hh*.53);
}
function carousel({item,t,p,y,pulse,active,layer,at,crop,box,txt,art,line,dot,curve,color,white,ink,c}){
  const q=item.demo,has=r=>r.test(q),vert=has(/vertical|y-axis/),rtl=has(/rtl|right-to-left/);
  const rate=has(/free|auto-scroll|marquee/)?1.16:has(/auto/)?1:has(/loop/)?.87:has(/wheel/)?1.29:.64;
  const clock=t*rate;
  const z=active?(vert?y:p)*3:has(/snap|autoplay|slides-to-scroll/)?floor(clock)+clamp((clock%1)*3):clock,progress=rtl?-z:z;
  if(has(/picker|exposure/)){
    box(59,104,282,43,10,color(57,.56));
    for(let i=-4;i<=4;i++){
      const a=i-z%1;
      if(has(/exposure/))line(200+a*40,96,200+a*40,151,white,1.6);
      else txt(String((floor(z)+i+60)%60).padStart(2,'0'),200,125+43*a,31-abs(a)*3,'rgba(255,255,255,'+clamp(1-abs(a)*.31)+')');
    }
    if(has(/exposure/))txt((p*6-3).toFixed(1)+' EV',200,67,21);
  }else if(has(/ticker|marquee/)){
    for(let j=-1;j<=1;j++)for(let i=-3;i<=3;i++){
      const u=200+i*135-z%1*135*(j?1:-1),v=125+j*65;
      const x=vert?200+j*91:u,yy=vert?125+i*68-z%1*68:v;
      const k=((i+(j?1:-1)*floor(z)+j+12)%4);
      if(has(/logo/))dot(x,yy,24,color(73,.76,k*74));
      else{box(x-58,yy-26,116,52,11,color(36,.74,k*55));txt(['Form','Orbit','Sonic','Field'][k],x,yy,22,white,'Georgia')}
    }
  }else if(has(/compare|image-reveal-slider/)){
    art(0,30,24,340,202);crop(30,24,340*p,202,()=>art(1,30,24,340,202));const u=30+340*p;line(u,24,u,226,white,2);dot(u,125,14,white);txt('↔',u,125,16,ink);
  }else if(has(/helix|ring|sphere|barrel/)){
    const n=has(/sphere/)?22:12;
    for(let j=0;j<n;j++){
      const a=j*tau/n+t*.65+p,scale=.7+.3*sin(a);
      const x=200+cos(a)*142,yy=125+sin(a)*(has(/helix/)?90:61)+(has(/sphere/)?40*sin(a*4):0);
      at(x,yy,has(/fan|dial/)?a-PI/2:cos(a)*.24,()=>art(j,-37*scale,-33*scale,74*scale,66*scale,5));
    }
  }else if(has(/grid|archive|wall|scatter|staircase|arrangement|filter/)){
    for(let i=0;i<12;i++){
      const offset=has(/scatter/)?(1-p)*32:8;
      at(68+88*(i%4)+offset*sin(i+t),54+71*floor(i/4)+offset*cos(i+t)+(has(/stair/)?(i%4)*10-15:0),.06*sin(t+i),()=>{
        const s=.84+.22*sin(i+3*t);art(i,-42*s,-32*s,84*s,64*s,6);
      });
    }
  }else if(has(/stack|cards|card-stack/)){
    for(let j=3;j>=0;j--)at(200+j*12-(j===0?155*(z%1)**3:0),125-j*9,(j-1)*.12-(j===0?.48*(z%1)**3:0),()=>art(j+floor(z),-103,-76,206,152,10));
  }else if(has(/fade|lightbox|liquid|burn|disintegrat/)){
    const f=z%1;
    art(floor(z),41,26,318,192,11,1+f*.14);
    layer(()=>{if(has(/fade|lightbox/)){c.globalAlpha=f;art(floor(z)+1,41,26,318,192,11,1.1-f*.1)}
      else for(let i=0;i<30;i++){const edge=(f*1.2-.1)*318+sin(i*.36+t*4)*24;crop(41,26+i*6.4,max(0,edge),7,()=>art(floor(z)+1,41,26,318,192));dot(41+edge,29+i*6.4,2,color(83,1,i*4))}
    });
  }else{
    const pitch=vert?105:has(/variable|film|slides-per|list/)?117:has(/thumbnail|hero|scale/)?227:174;
    for(let i=-3;i<=3;i++){
      const u=i-(progress-floor(progress)),j=i+floor(progress),f=clamp(1-abs(u));
      const width=vert?211:pitch*(has(/variable/)?(.73+.19*sin(j)):.94);
      const h=vert?96:has(/height/)?98+62*f:has(/film/)?146:152;
      const x=(has(/align/)?124:200)+(vert?0:u*pitch),yy=116+(vert?u*pitch:has(/diagonal|ripple/)?sin(u*1.25)*50:0);
      at(x,yy,has(/film|tilt/)?sin(u)*.24:0,()=>{
        const depth=has(/scale|coverflow|depth|offset/)?(.69+f*.31):1;
        c.scale(depth,depth);if(has(/opacity|lazy|reveal|class-names|accessibility/))c.globalAlpha=.2+.8*f;
        if(has(/coverflow/))c.transform(.65+f*.35,.19*sin(u),0,1,0,0);
        if(has(/parallax/))crop(-width/2,-h/2,width,h,()=>art(j,-width*.8-u*31,-h/2,width*1.6,h),9);
        else art(j,-width/2,-h/2,width,h,9,1+.07*f);
      });
    }
    if(has(/progress|scroll-bar|scrubber|infinite/)){box(77,218,246,5,3,'#fff4');box(77,218,246*(z%3)/3,5,3,white)}
    else if(has(/thumbnail/))for(let i=0;i<4;i++)art(i,115+i*45,203,38,26,4);
    else for(let j=0;j<4;j++)dot(174+j*17,225,j===round(z)%4?5:3,j===round(z)%4?white:'#fff4');
    if(has(/pagination|controls/))txt(has(/count/)?(round(z)%4+1)+' / 4':'‹                         ›',200,115,26);
  }
}
function toast({item,t,p,active,dot,box,txt,color,white,ink,layer,c}){
  const q=item.demo,has=r=>r.test(q),bottom=has(/bottom/),top=has(/top/),stack=has(/expand|stack|list/),
    x=has(/left/)?24:has(/right/)?128:76,base=bottom?166:top?22:88,phase=active?p:t*.48%1,
    z=sin(PI*phase),rise=(bottom?1:-1)*32*(1-z),glow=has(/success/)?'#40e5a5':has(/warning/)?'#ffcb72':has(/error/)?'#fc627e':'#87bbff';
  for(let j=stack?2:0;j>=0;j--){
    const v=base+rise+(stack?(j-1)*(-12-55*z):0),xv=x+j*5,w=248-10*j;
    layer(()=>{
      c.globalAlpha=.54+.45*z-.12*j;
      box(xv,v,w,62,12,has(/rich/)?glow:'#fbfaf4','#fff8');
      const pending=has(/loading|promise/)&&phase<.64;
      dot(xv+25,v+30,10,has(/rich/)?ink:glow);
      txt(pending?'·':has(/error|cancel/)?'×':has(/info/)?'i':has(/warning/)?'!':'✓',xv+25,v+30,16,has(/rich/)?white:ink);
      txt(pending?'Uploading…':has(/error/)?'Upload failed':has(/warning/)?'Almost full':has(/info/)?'New message':has(/cancel/)?'Cancelled':stack?['Published','Synced','Saved'][j]:'Changes saved',xv+47,v+26,16,ink,'Arial','left');
      if(has(/action|close|cancel/))txt(has(/action/)?'Undo':'×',xv+w-29,v+29,15,ink);
      if(has(/description|custom|headless/))txt('Just now  ·  Workspace',xv+47,v+44,12,'#645e58','Arial','left');
      box(xv+10,v+54,(w-20)*(1-phase),3,2,has(/rich/)?ink:glow);
    });
  }
}
export function collectionDemo(s){
  if(s.kind==='plot')return chart(s);
  if(s.kind==='drag')return sortable(s);
  if(s.kind==='swipe')return carousel(s);
  return toast(s);
}
