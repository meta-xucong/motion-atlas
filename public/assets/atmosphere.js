const {sin,cos,abs,min,max,round,floor,ceil,hypot,PI,exp}=Math,tau=PI*2;
const clamp=x=>min(1,max(0,x)),rand=i=>(sin(i*12.9898)*43758.5453%1+1)%1;

export function atmosphere({c,key:r,kind,id,item,t,p,y,x0,y0,a,seed,active,held,click,history,presses,pulse,tapped,k,
  W,H,left,top,s,box,txt,line,dot,haze,art,cursor,layer,crop,at,gradient,curve,color,white,ink,muted}){
  const has=re=>re.test(r),shift=t*1.8,glow=(x,y,d=32)=>{haze(x,y,d,color(68,.7));dot(x,y,2.3,white)};
  const metal=gradient(35,31,230,178,'#121722','#e8f8ff','#404c6c','#141827','#ffe9d8','#38465b');
  const ring=(x,y,rx,ry,angle,stroke,l=1)=>{
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.lineWidth=l;c.strokeStyle=stroke;c.stroke();
  };
  if(kind==='path'){
    const trail=n=>{
      if(active&&history?.length){
        const pt=history[max(0,history.length-1-floor(n*.68))];return [left+pt.x*W,top+pt.y*H];
      }
      return active?[x0-n*1.4,y0+n*.62]:[200+124*sin(t*1.56-n*.056),125+66*cos(t*2.1-n*.074)];
    };
    const [x,y]=trail(0);
    if(r==='crosshair'){line(left,y,left+W,y,white);line(x,top,x,top+H,white);dot(x,y,21,null,color(73))}
    else if(r==='target-cursor'){
      for(let i=0;i<3;i++){
        const dx=96+i*104,dy=125+40*sin(i*3.9),on=abs(x-dx)<55;
        box(dx-42,dy-23,84,46,9,'#fff1',on?color(65):'#fff3');txt(['Open','Play','Read'][i],dx,dy);
        if(on)for(let j of [-1,1])for(let l of [-1,1]){
          line(dx+j*49,dy+l*30,dx+j*33,dy+l*30,white,2);
          line(dx+j*49,dy+l*30,dx+j*49,dy+l*18,white,2);
        }
      }
    }else if(r==='image-trail'){
      for(let i=5;i>=0;i--){const [x,y]=trail(i*7);at(x,y,.14*sin(t+i),()=>art(i,-31,-39,62,78,4))}
    }else if(has(/following|illustration|^cursor$/)){
      box(x+10,y+21,r==='cursor'?54:83,29,10,color(44));
      txt(r==='cursor'?'Lou':r==='following-pointer'?'Partner':'Studio',x+(r==='cursor'?37:51),y+36,14);
      if(has(/illustration/))for(let i=0;i<3;i++)dot(70+i*119,118,31,'#fff1','#fff3');
    }else if(r==='cursor-grid'){
      for(let i=left;i<left+W;i+=24)for(let j=top;j<top+H;j+=24)box(i,j,22,22,2,color(68,.06+.92*exp(-hypot(x-i,y-j)/51)));
    }else if(r==='ribbons'){
      for(let i=0;i<6;i++)curve(42,(_,n)=>{const [dx,dy]=trail(n);return [dx,dy+n*.62*sin(i+n*.13+shift)]},color(71,.95,i*24),3.7);
    }else if(r==='glow-cursor'){haze(x,y,117,color(67));haze(x,y,51,white)}
    else for(let i=52;i>=0;i--){
      const [dx,dy]=trail(i),v=1-i/54;
      if(r==='pixel-trail')box(round(dx/11)*11,round(dy/11)*11,11,11,1,color(69,v,i));
      if(r==='ghost-cursor'&&i%8===0)layer(()=>{c.globalAlpha=v*.56;cursor(dx,dy)});
      if(r==='swarm-cursor')dot(dx+31*cos(shift+i*31),dy+23*sin(i+shift),1.4+v*2,color(72,v,i*2));
      if(r==='splash-cursor')haze(dx+23*sin(i+shift),dy+i*.57*cos(i*3+t),12+29*v,color(57,.8*v,i*4+t*50));
      if(r==='blob-cursor')dot(dx,dy,4+v*v*26,color(60,.94,i));
    }
    if(tapped)dot(x,y,13+(t-click)*49,null,color(83,clamp(1-(t-click))),2);
    cursor(x,y);return;
  }
  if(kind==='stars'){
    c.globalCompositeOperation='lighter';
    for(let i=0;i<(r==='ballpit'?72:218);i++){
      const z=rand(i+31),f=(z+t*.22)%1,angle=i*2.4+t*.09;
      let x=left+W*((rand(i+6)+t*.025)%1),dy=top+H*rand(i+400);
      const twinkle=.5+.5*sin(i*93+t*3.6);
      if(r==='ballpit'){
        const dy=top+H-12-(floor(i/12)*30+abs(sin(t*2+z*3))*31);
        dot(x,dy,10+11*z,color(48,.75,i*12));dot(x-4,dy-4,4,'#fff9');continue;
      }
      if(has(/meteor|shooting/)){
        const slope=r==='meteor-effect'?1.5:-.46,dx=left+W*((z+t*.29)%1),yy=dy+(dx-200)*slope;
        const len=29+68*rand(i+4);
        line(dx-len,yy-slope*len,dx,yy,gradient(dx-len,yy-slope*len,len,slope*len,'transparent',color(79)),1.5);
        dot(dx,yy,1.5,white);continue;
      }
      if(r==='particle-rays'){
        x=x0+W*.75*cos(angle)*f;dy=y0+H*.79*sin(angle)*f;
        line(x,dy,x+31*f*cos(angle),dy+31*f*sin(angle),color(72,f),2);
      }else if(r==='antigravity'){
        const radius=25+z*88;at(x0+cos(angle)*radius,y0+sin(angle)*radius*.8,angle,()=>box(-6,-1,12,3,1,color(68,.9,i%60)));
      }else if(r==='sparkles'){
        const d=2+twinkle*5;line(x-d,dy,x+d,dy,color(80,twinkle),1.4);line(x,dy-d,x,dy+d,color(80,twinkle),1.4);
      }else{
        if(r==='glowing-stars'){x=left+24*(i%18);dy=top+23*floor(i/18);if(twinkle>.8)haze(x,dy,22,color(68,twinkle*.54))}
        if(r==='particles'){x+=21*sin(i+t)+35*(p-.5);dy+=32*cos(i*2+t)}
        dot(x,dy,1+twinkle*(r==='stars-background'?1:2),color(80,.35+.65*twinkle));
      }
    }return;
  }
  if(kind==='mesh'){
    const pitch=has(/dither|fractal/)?9:has(/cube|shard|mosaic|panels|motion|boxes/)?37:20;
    if(r==='grid-motion'){c.translate(200,125);c.rotate(-.22);c.translate(-200,-125)}
    for(let i=left-42;i<left+W+42;i+=pitch)for(let j=top-42;j<top+H+42;j+=pitch){
      const d=hypot(i-x0,j-y0),theta=Math.atan2(y0-j,x0-i);
      const wave=sin(i*.032+shift+j*.016),v=.5+.5*cos(d*.044-t*2.4),amp=.14+.86*v;
      const tint=color(38+37*v,amp,j*.18),n=rand(i*3+j*.76);
      if(has(/cubes/)){
        const h=r==='cubes'?13+v*10:11+v*24,fill=r!=='cubes';
        at(i,j-h*.5,.1*wave,()=>{
          curve(4,(_,i)=>[[-17,0],[0,-10],[17,0],[0,10],[-17,0]][i],tint,1,fill?tint:null);
          for(const l of [-1,1])curve(3,(_,i)=>[[0,10],[0,h],[l*17,h-10],[l*17,0]][i],tint,1,fill?color(23+12*l,.84):null);
        });
      }else if(has(/magnet|slats/)){
        const angle=r==='magnet-lines'?theta:1.3+.7*wave;
        line(i,j,i+16*cos(angle),j+16*sin(angle),tint,r==='magnet-lines'?2.3:6);
      }else if(has(/dither/)){
        const level=r==='dither-veil'?sin(wave+j*.01+t):r==='hero-dithering'?sin(d*.033+t):r==='dither-shader'?cos(i*.034+t)*sin(j*.06+t):wave;
        if(level>n*1.6-1)box(i,j,7,7,0,color(70,.86,level*35));
      }else if(has(/dot|fractal|pixel-blast/)){
        let rad=r==='pixel-blast'?8*v*n:r==='dot-field'?5+3*wave:4*amp;
        if(has(/fractal/))rad=4*abs(sin(wave*5+j*.05+(r==='fractal-dot-grid'?t:v*3)));
        if(has(/glow/)&&v>.81)haze(i,j,19,tint);
        if(has(/blast|canvas/))box(i,j,2*rad,2*rad,1,tint);else dot(i,j,rad,tint);
      }else if(has(/shard|scales|shape|pattern/)){
        const angle=has(/waves/)?wave:theta;
        at(i,j+(/waves/.test(r)?wave*10:0),angle,()=>{
          if(r==='scales'){c.beginPath();c.arc(0,0,14,0,PI);c.strokeStyle=tint;c.stroke()}
          else if(r==='shape-grid')box(-7,-7,14,14,3,null,tint);
          else if(r==='pattern-waves')line(-8,0,8,0,tint,4);
          else curve(3,(_,i)=>[[0,-10],[has(/shards/)?17:9,10],[-9,10],[0,-10]][i],tint,1,tint);
        });
      }else if(r==='stripe-background-guides'){
        if(i===left-42)line(left,j,left+W,j+55,color(74,.18+.47*v),3);
      }else{
        const motion=has(/motion/),dx=motion?45*sin(t+j*.02):has(/distortion/)?25*wave:0;
        const size=pitch*(has(/acid/)?amp:.94),fill=has(/mosaic|panels|boxes|motion|background-ripple/);
        const shade=has(/mosaic/)?color(57+22*v,1,i+j+shift*30):has(/panels/)?color(50,.32+.65*n,wave*70):tint;
        const dy=r==='ripple-grid'?9*v:r==='background-ripple-effect'?13*v:r==='grid-motion'?n*8:r==='holo-mosaic'?sin(shift+i*.04)*9:0;
        box(i+dx,j+dy,size,size,has(/boxes/)?7:1,fill?shade:null,r==='grid'?'#fff4':shade);
        if(r==='grid'&&d<47)box(i,j,size,size,1,tint);
      }
    }return;
  }
  if(kind==='lights'){
    c.globalCompositeOperation='lighter';
    if(r==='light-tunnel'){
      for(let i=0;i<16;i++){const v=(t*.39+i/16)%1;ring(x0,y0,32+v*v*366,19+v*v*225,v*.27,color(72,1-v,i*4),1+4*v)}return;
    }
    if(r==='google-gemini-effect'||r==='background-lines'){
      for(let i=0;i<12;i++)curve(60,u=>[left+u*W,125+(r==='background-lines'?65*sin(u*4+t+i*.5):((i-6)*19+25*sin(t+i))*cos(PI*u)+32*sin(u*6+t))],color(67,.87,i*22),1.9);
      glow(x0,125,87);return;
    }
    if(r==='grid-beam'||r==='moving-line'){
      if(r==='grid-beam')for(let i=-10;i<11;i++){line(200+i*34,top,200+i*34,top+H,'#fff2');line(left,125+i*34,left+W,125+i*34,'#fff2')}
      const x=left+W*(t*.48%1);line(x-140,125,x,125,gradient(x-140,125,140,0,'transparent',white),3);glow(x,125,63);
      if(r==='grid-beam')line(200,top,200,y0,color(75),3);return;
    }
    for(let i=0;i<17;i++){
      const v=(t*.44+i*.214)%1,mid=left+W*(i/16);
      if(has(/collision|lightfall/)){
        const yy=top+H*v;
        line(mid,yy-94,mid,yy,gradient(mid,yy-94,0,94,'transparent',color(75)),2);glow(mid,yy,21);
        if(has(/collision/)&&v>.76)for(let j=0;j<14;j++)dot(mid+(v-.76)*262*sin(j*4),top+H-95*(1-v)*(1+rand(j)*2),1.5,white);
      }else{
        const laser=r==='laser-flow',pillar=r==='light-pillar',side=r==='side-rays',spot=r==='spotlight-new';
        const x=side?left:pillar?x0+(i-8)*5:spot?x0:mid;
        const end=laser?x0:side?left+W:pillar?x+72*sin(t):mid;
        const yy=side?mid*.65:laser?y0:top+H;
        line(x,side?y0:top,end,yy,gradient(x,top,end-x,H,color(68,spot?.1:.31),color(76,.16),'transparent'),spot?53:pillar?12:5);
      }
    }
    haze(x0,y0,85,color(69,.51));return;
  }
  if(kind==='orbit'){
    if(r==='liquid-drag'){
      for(let i=-1;i<=1;i++)at(200+i*175+(p-.5)*115,122,sin(t+i)*.13,()=>{
        c.transform(1,0,(p-.5)*.5,1,0,0);art(i,-80,-85,160,170,22,1+.2*p);txt('0'+(i+2),0,0,39);
      });return;
    }
    if(r==='ferrofluid'){
      for(let j=0;j<8;j++)curve(155,(u,i)=>[left+u*W,125+j*18-abs(sin(i*.4+j))**5*(30+86*exp(-abs(400*u-x0)/85))+23*sin(9*u+shift+j*.4)],metal,4);
      return;
    }
    if(r==='world-map'){
      for(let i=0;i<940;i++){
        const x=32+335*rand(i),yy=45+152*rand(i+62);
        if([[95,88,58,28],[137,147,20,47],[207,129,35,44],[256,79,79,29],[319,176,27,14]].some(([cx,cy,w,h])=>hypot((x-cx)/w,(yy-cy)/h)<1))dot(x,yy,1.8,color(72,.75));
      }
      for(let i=0;i<3;i++){const path=u=>[78+u*(105+58*i),88-56*sin(PI*u)+u*29*i];curve(50,path,color(71),1.7);glow(...path((t*.43+i/3)%1))}
      return;
    }
    c.translate(200,125);c.rotate(.32*(p-.5));
    if(has(/globe/)){
      dot(0,0,97,color(16),color(72));haze(-42,-35,91,color(64,.53));
      if(!has(/cobe/))for(let i=0;i<8;i++)ring(0,0,abs(95*sin(i*.41+t*.5)),96,0,color(70,.42));
      for(let i=0;i<910;i++){
        const l=Math.acos(1-2*i/910),u=i*2.4+t*.49,z=sin(l)*cos(u);
        if(z>0&&(!has(/cobe/)||sin(l*8+sin(u*4))+cos(u*7)>0))dot(94*sin(l)*sin(u),94*cos(l),.7+z*1.5,color(84));
      }
      if(r==='3d-globe')ring(0,0,148,43,-.36,white,2);
      if(has(/vercel/))for(let i=0;i<5;i++)glow(82*sin(t+i),50*cos(t+i));
    }else if(has(/bubbles|meta-balls/)){
      const d=24+42*pulse;
      for(let i=-24;i<=24;i++)dot(i*d/24,0,43-(1-abs(i)/24)**2*(d-23),metal);
      for(const j of [-1,1]){dot(d*j,0,42,metal);haze(j*d-13,-14,23,'#fff8');if(has(/bubbles/))txt(j===1?'✧':'+',j*d,0,26)}
    }else if(r==='line-spiral')curve(580,u=>[109*u*cos(u*72+shift),109*u*sin(u*72+shift)],color(76),2.8);
    else if(r==='scanner'){
      art(0,-108,-88,216,176,16);line(-109,-88+176*p,109,-88+176*p,white,3);haze(0,-88+176*p,71,color(63,.85));
    }else if(r==='magic-rings'){
      for(let i=0;i<13;i++)ring(0,0,38+i*6,17+i*3,t+i*.17,color(74,.82,i*9),1.8);
    }else if(r==='radar'){
      for(let i=1;i<=5;i++)dot(0,0,19*i,null,color(72,.64));
      c.rotate(t*1.5);for(let i=0;i<40;i++)line(0,0,95*cos(-i*.03),95*sin(-i*.03),color(72,1-i/40),2);
      glow(66,0);
    }else if(has(/prism/)){
      const burst=r==='prismatic-burst';
      for(let i=0;i<84;i++){
        const angle=burst?i*tau/84+t*.27:(i-42)*.012+.3*sin(t);
        line(0,0,340*cos(angle),340*sin(angle),color(63,.76,i*4),burst?1.2+5*rand(i):2);
      }
      if(!burst){line(-200,25,0,0,white,3);curve(3,(_,i)=>[[0,-81],[85,62],[-85,62],[0,-81]][i],white,2,'#fff2')}
      haze(0,0,66,white);
    }else if(r==='crystalized-ball'){
      for(let i=0;i<36;i++){const q=i*tau/36;curve(2,(_,j)=>j===1?[26*cos(3*q+t),36*sin(5*q+t)]:[94*cos(q+j*.09),94*sin(q+j*.09)],'#fff7',1,color(55+22*cos(i+shift),.86,i*6))}
    }else if(r==='signal-orb'){
      dot(0,0,92,metal);dot(0,0,88,'#131829');haze(0,0,99,color(63,.72));
      for(let i=0;i<10;i++)curve(52,u=>[166*u-83,sin(u*7+shift+i*.27)*sin(PI*u)*44],color(78,.83,i*5),2);
    }else if(r==='ai-blob-warp'){
      for(let j=0;j<33;j++)curve(82,u=>{const d=65+19*sin(u*tau*3+t+j*.08)+10*cos(u*tau*5-shift)+j*.5;return [d*cos(u*tau),d*sin(u*tau)]},color(65,.75,j*2),1.6);
    }else throw Error(r);
    return;
  }
  if(kind!=='flow')throw Error(r);
  const noisy=has(/noise|grainient|crt/);
  if(noisy||has(/gradient|heatmap|cloud|color-bends/)){
    const count=r==='hero-heatmap'?22:r==='noise'?0:r==='hero-static-radial-gradient'?1:r==='cloud-shader'?40:7;
    for(let i=0;i<count;i++){
      const x=200+172*sin(i*4+t*.52),yy=123+85*cos(i*5+t*.79);
      if(r==='background-gradient'){box(65,41,270,168,21,gradient(66,41,270,168,color(65,1,t*60),white,color(57)));box(70,46,260,158,17,ink);txt('Gradient',200,125,29,white,'Georgia');break}
      if(r==='color-bends')at(x,yy,t*.5+i,()=>box(-222,-50,444,100,50,gradient(0,-50,0,100,'transparent',color(60,.95,i*54),'transparent')));
      else haze(x,yy,count===1?268:count>10?74:159,r==='cloud-shader'?'#cedfff55':color(55,.86,r==='hero-heatmap'?i*4:i*55));
    }
    if(noisy)for(let i=0;i<2000;i++){
      const step=r==='noise'?3:r==='grainient'?1.6:2.7;
      box(left+W*rand(i),top+H*rand(i+floor(t*14)),step,step,0,i%2?'#fff6':'#0006');
    }
    if(r==='crt-warp')for(let i=0;i<56;i++)curve(33,u=>[left+u*W,top+i*H/56+17*(i/28-1)*cos(u*6+t*.4)],'#0009',2);
    if(r==='gradient-blinds')for(let x=left;x<W+left;x+=24)box(x,top,24,H,0,gradient(x,0,24,0,'#fff4','#15142999'));
    return;
  }
  if(r==='raindrop-shader'){
    art(0,left,top,W,H,0);for(let i=0;i<45;i++){
      const x=left+rand(i)*W,yy=top+H*((rand(i+23)+t*(.03+rand(i)*.26))%1);
      dot(x,yy,4+rand(i)*10,'#ffffff29','#fffb');dot(x-2,yy-3,1.6,white);
    }return;
  }
  const lines={
    strands:[56,1,7,2],balatro:[60,4,12,3], 'dark-veil':[80,5,5,1],'flux-lines':[37,1.7,6,7],
    'ghost-fibers':[88,1,12,6],heatwave:[40,6,11,2],iridescence:[57,7,3,4],'line-waves':[28,2,6,4],
    'liquid-chrome':[89,6,7,4],'molten-metal':[71,7,6,7],'plasma-wave':[46,2,9,2],
    'sliced-waves':[28,5,7,1],threads:[48,1.4,5,2],topography:[35,1.3,9,3],'web-threads':[60,1,4,7],
    'wavy-background':[6,11,5,1],'hero-liquid-metal':[64,6,5,6],'svg-bands':[9,12,9,4],
    'liquid-metal':[78,6,8,2],'distortion-waves':[34,3,7,4]
  };
  const [count,l,f,g]=lines[r];
  for(let j=0;j<count;j++){
    const v=j/count;
    const path=u=>{
      const d=hypot(u-p,v-y),a=sin(f*u+g*v+t),b=cos(7*u-v*5-t*.51);
      if(r==='topography'||r==='balatro'){
        const rad=(14+v*294)*(1+.13*sin(tau*u*4+t+v*7)+.07*cos(tau*u*7-shift));
        return [x0+cos(u*tau+v*2)*rad,y0+sin(u*tau+v*2)*rad*.75];
      }
      if(r==='web-threads')return [200+W*(u-.5),125+H*(v-.5)*cos(PI*u+t*.31)];
      const amp=has(/threads|strands|plasma|fibers/)?(v-.5)*.34:v-.5;
      const yy=125+H*(amp+.16*a+.08*b+.06*sin(d*17-t*2));
      if(r==='heatwave')return [200+(yy-125)*1.45,top+H*u];
      if(r==='flux-lines')return [left+W*u,yy+150*(u-.5)];
      return [left+W*u,yy];
    };
    const silver=has(/metal|chrome/),hot=r==='molten-metal';
    const paint=silver?gradient(left,0,W,0,...Array.from({length:11},(_,i)=>'hsl('+(hot?25:214)+','+(hot?94:25)+'%,'+(52+44*sin(i*1.74+t+v*13))+'%)')):
      color((r==='dark-veil'?23:57)+18*sin(v*9+t),l<3?.75:.81,(r==='iridescence'?340:105)*v);
    curve(68,path,paint,l);
    if(r==='plasma-wave')glow(...path((v+t*.35)%1),13);
  }
  if(r==='sliced-waves')for(let i=left;i<W+left;i+=30)box(i,top,6,H,0,ink);
}
