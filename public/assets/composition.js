const {sin,cos,abs,min,max,round,floor,ceil,hypot,PI,exp}=Math,tau=PI*2;
const clamp=x=>min(1,max(0,x)),rand=i=>(sin(i*12.9898)*43758.5453%1+1)%1;

export function composition({c,key:r,kind,id,item,t,p,y,x0,y0,a,seed,active,held,click,history,presses,pulse,tapped,k,
  W,H,left,top,s,box,txt,line,dot,haze,art,cursor,layer,crop,at,gradient,curve,color,white,ink,muted}){
  const has=re=>re.test(r),d=p-.5,phase=tapped?clamp((t-click)*2):pulse;
  const chrome=gradient(x0-155,0,310,128,'#101925','#e8f4ff','#506078','#f3e4c8','#565f74');
  const glass=gradient(63,18,220,184,'#ffffff65','#fff1','#ffffff38');
  const full=(i=0,z=1)=>art(i,left,top,W,H,0,z);
  const poster=(i,x,y,w,h,a=0)=>at(x,y,a,()=>{art(i,-w/2,-h/2,w,h,9);box(-w/2,-h/2,w,h,9,null,'#fff6')});
  if(kind==='movie'||kind==='split'){
    full(0,1+.2*p);
    if(kind==='movie'){
      const hover=r==='hover-video-player';
      box(left,top,W,H,0,'#17142155');box(170,102,60,42,hover?24:10,hover?'#12131999':'#f12435');
      txt(active&&!tapped?'Ⅱ':'▶',201,123,22);
      box(29,213,342,4,2,'#fff5');box(29,213,342*(t*.18%1),4,2,hover?white:'#f12435');
    }else{
      const x=left+W*p;
      crop(left,top,p*W,H,()=>full(1));line(x,top,x,top+H,white,2);
      dot(x,125,16,white);txt('↔',x,124,18,ink);
      if(r==='compare')for(let i=0;i<13;i++)dot(x+10*sin(t+i),21+i*17,2,white);
    }return;
  }
  if(kind==='photo'){
    if(r==='metallic-paint'||r==='shape-blur'){
      if(r==='shape-blur')c.filter='blur('+(p*8)+'px)';
      at(200,125,t*.21,()=>{for(let i=0;i<12;i++){c.rotate(PI/6);box(25,-11,75,22,9,r==='shape-blur'?white:chrome)}});return;
    }
    if(r==='shredder'){
      for(let i=0;i<14;i++)crop(95+15*i,137,14,145,()=>art(0,95,61+95*phase+18*sin(i*3+t),210,141,1));
      crop(90,0,230,145,()=>art(0,95,21+87*phase,210,140));
      box(72,127,256,26,9,'#292932','#fff6');line(98,139,302,139,ink,6);dot(313,139,3,color(74));return;
    }
    if(r==='tear-ticket'){
      box(48,70,220,110,10,white);txt('ATLAS',138,115,36,ink,'Georgia');txt('ADMIT ONE',126,151,14,ink);
      at(269+41*p,125+33*p,p*.51,()=>{
        box(0,-55,68,110,6,color(69));
        for(let i=0;i<16;i++){line(12+i*3,-35,12+i*3,35,ink,1+rand(i));dot(0,i*7-52,2.5,ink)}
      });return;
    }
    if(r==='sticker-peel'){
      at(200+44*d,124,.22*d,()=>{
        box(-89,-87,178,174,40,white);art(0,-83,-81,166,162,35);
        const v=28+p*110;curve(3,(_,i)=>[[89-v,87],[89,87-v],[89,87],[89-v,87]][i],ink,1,ink);
        curve(3,(_,i)=>[[89-v,87],[89,87-v],[89-v,87-v],[89-v,87]][i],white,1,chrome);
      });return;
    }
    if(r==='paper-crumple'){
      for(let i=0;i<16;i++){
        const v=held?1:p;
        at(200+(i-7.5)*(17-9*v),125+22*v*sin(i*4),.12*v*cos(i),()=>{
          c.scale(1-.42*v,1-.6*v);crop(-9,-83,18,166,()=>art(0,-i*17-9,-83,272,166,1));
          box(-9,-82,18,164,0,i%2?'#0004':'#fff2');
        });
      }return;
    }
    if(r==='holo-card'||r==='reflective-card'){
      at(200,125,d*.46,()=>{
        c.transform(1,(y-.5)*.3,d*.21,1,0,0);
        art(0,-78,-104,156,208,14);box(-78,-104,156,208,14,r==='holo-card'?gradient(-169+185*p,-35,161,87,'#f467af66','#fffa','#7effca4d','#af76fb80'):chrome,white);
        if(r==='holo-card')for(let i=0;i<90;i++)dot(142*rand(i)-71,190*rand(i+1)-95,.8+sin(i+t)*.6,white);
        txt(r==='holo-card'?'✧  001':'ID / 08',0,78,18,ink);
      });return;
    }
    if(has(/generation/)){
      const v=t*.29%1;
      c.filter='blur('+((1-v)*9)+'px)';poster(0,200,125,264,176);c.filter='none';
      if(has(/loader/))line(69,38+174*v,331,38+174*v,white,2);
      else{
        // Reveal a sharp frame through a scattered mosaic of square apertures.
        layer(()=>{
          c.beginPath();
          for(let i=0;i<18;i++)for(let j=0;j<12;j++){
            const z=clamp(1.7*v-rand(i*13+j)*.66);
            c.rect(69+i*14.6,38+j*14.5,15*z,15*z);
          }
          c.clip();art(0,68,37,264,176,9);
        });
      }
      box(75,200,250*v,4,2,white);return;
    }
    if(r==='decay-card'||r==='fluted-glass'||r==='ripple-distortion'||r==='chromatic-image'){
      const flute=r==='fluted-glass',decay=r==='decay-card';
      if(r==='chromatic-image'){
        full();c.globalCompositeOperation='screen';
        for(let j=0;j<2;j++)layer(()=>{c.globalAlpha=.48;c.filter='hue-rotate('+(j*170)+'deg)';c.translate((j?1:-1)*d*98,0);full()});return;
      }
      for(let i=0;i<36;i++){
        const pitch=W/36,x=left+pitch*i;
        crop(x,top,pitch+.45,H,()=>{
          const v=sin(i*.62-t*1.8);
          c.translate(flute?9*sin(i*5+t):decay?0:8*v,decay?71*exp(-abs(x-x0)/53)*rand(i):flute?0:v*14);
          if(decay)art(0,56,44,288,162,9);else full(0,1.17);
          if(flute)box(x-9*sin(i*5+t),top,pitch,H,0,gradient(x,0,pitch,0,'#fff6','#0003'));
        });
      }return;
    }
    if(has(/gradual-blur|progressive-blur|edge-blur/)){
      full();
      for(let i=0;i<7;i++){
        const v=(i+1)/7,len=(r==='edge-blur'?W:H)*(.032+.087*p);
        const x=r==='edge-blur'?left+i*len:left,yy=r==='progressive-blur'?top+i*len:r==='gradual-blur'?top+H-i*len-len:top;
        crop(x,yy,r==='edge-blur'?len+.4:W,r==='edge-blur'?H:len+.4,()=>{c.filter='blur('+((1-v)*14*(.4+p))+'px)';full(0,1.04+.18*p)});
      }return;
    }
    if(has(/pixel|halftone|dither|canvas-reveal/)){
      full(0);
      const swap=r==='pixel-swap'||r==='pixel-transition',pitch=swap?22:13;
      layer(()=>{
        c.beginPath();
        for(let i=left;i<left+W;i+=pitch)for(let j=top;j<top+H;j+=pitch){
          const v=clamp(2.35*p+rand(i*7+j)*.39-1.8*(i-left)/W),k=clamp(1-hypot(i-x0,j-y0)/136);
          if(swap&&v>.58)c.rect(i,j,pitch+.4,pitch+.4);
          if(r==='halftone-reveal'){c.moveTo(i+v*10,j);c.arc(i,j,v*10,0,tau)}
          if(r==='canvas-reveal-effect'&&k>rand(i*3+j))c.rect(i,j,pitch-2,pitch-2);
        }
        c.clip();full(1);
      });
      if(r!=='halftone-reveal'&&r!=='canvas-reveal-effect'&&r!=='pixel-swap')
        for(let i=left;i<left+W;i+=pitch)for(let j=top;j<top+H;j+=pitch){
          const v=clamp(1-abs(i-x0)/120),n=rand(i*5+j);
          if(r==='dither-image')dot(i,j,8*v*n,ink);
          if(r==='webcam-pixel-grid'){
            const size=5+7*clamp(v+n*.31);
            box(i,j,size,size,0,color(70,.17+.79*v,j*.21));
          }
          if(r==='pixelated-canvas'||r==='pixel-transition')box(i,j,pitch*v,pitch*v,0,r==='pixel-transition'?ink:color(52,n,j));
        }
      return;
    }
    full(0,r==='image-zoom'?1+1.5*p:1);
    if(r==='image-zoom')return;
    if(has(/texture/)){
      const lines=r==='background-image-texture';
      for(let i=0;i<(lines?80:1500);i++){
        if(lines)line(left+i*7+30*p,top,left+i*7-43+30*p,top+H,'#fff6',2+sin(i+t));
        else dot(left+W*rand(i),top+H*rand(i+floor(8*t)),1.8,'#fffb');
      }return;
    }
    if(r==='direction-aware-hover'){
      box(left,top,0.98*p*W,H,0,'#111827bb');txt('Explore ↗',left+W*p-83,125,21);return;
    }
    if(r==='cutout-card'){crop(116,35,168,180,()=>full(1,1+.35*p),76);return}
    if(r==='svg-mask-effect'){box(left,top,W,H,0,'#16172199');txt('OPEN',200,125,50);crop(x0-67,y0-67,134,134,()=>full(1),67);return}
    const radius=r==='glass-surface'?95:r==='focus-lens'?77:r==='lens'?61:55+13*pulse;
    const wide=r==='glass-surface'||r==='liquid-glass',bh=wide?81:2*radius;
    if(r==='shader-lens-blur'){c.filter='blur(6px)';full(0,1.16);c.filter='none'}
    const x=wide?200+132*d:x0,yy=wide?125:y0;
    crop(x-radius,yy-bh/2,2*radius,bh,()=>{
      const z=r==='shader-lens-blur'?1:wide?1.21:1.68;
      c.translate(x*(1-z),yy*(1-z));c.scale(z,z);full();
    },wide?24:radius);
    box(x-radius,yy-bh/2,2*radius,bh,wide?24:radius,has(/glass/)?glass:null,white);
    if(r==='fluid-glass')dot(x-16,yy-24,13,'#fff9');
    if(r==='focus-lens')line(x+54,yy+54,x+85,yy+85,white,7);
    return;
  }
  if(kind==='device'){
    if(has(/keyboard/)){
      const light=r==='apple-keyboard';
      box(33,54,334,141,14,light?'#d6d7dd':'#1d1e29','#fff6');
      if(light)box(143,178,116,11,4,'#f8f9ff');
      ['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].forEach((row,j)=>[...row].forEach((ch,i)=>{
        const x=200+(i-(row.length-1)/2)*32,yy=79+30*j,on=hypot(x-x0,yy-y0)<37;
        box(x-14,yy-13,28,26,5,on?color(61):light?white:'#484a58');txt(ch,x,yy,13,light?ink:white);
      }));return;
    }
    const watch=has(/watch/),phone=has(/iphone/),browser=has(/browser/);
    const w=watch?118:phone?99:267,h=watch?135:phone?209:152;
    at(200,117,d*.16,()=>{
      if(watch){box(-40,-143,80,286,8,color(51));box(55,-23,14,24,7,chrome)}
      box(-w/2-6,-h/2-6,w+12,h+12,phone||watch?22:9,chrome);
      art(0,-w/2,-h/2,w,h,phone||watch?18:6,1+.23*y);
      if(phone)box(-16,-h/2+5,32,8,5,ink);
      if(watch)txt('10:09',0,0,31);
      if(browser){box(-133,-76,266,23,4,'#292832');for(let i=0;i<3;i++)dot(-120+i*12,-64,3.5,color(73,1,i*50))}
      if(r==='mac-screen')box(-151,80,302,8,4,chrome);
      if(has(/display/)){box(-29,81,58,24,1,chrome);box(-46,104,92,4,2,white)}
    });return;
  }
  if(kind==='grid'){
    if(r==='glass-icons'){
      for(let i=0;i<6;i++){
        const dx=102+(i%3)*98,dy=82+86*floor(i/3),focus=1-clamp(hypot(dx-x0,dy-y0)/144);
        at(dx,dy,-.27-.36*focus,()=>box(-29,-33-15*focus,55,56,14,color(54,.96,i*55)));
        box(dx-26,dy-21+focus*4,61,57,14,'#ffffff47','#ffffffa3');
        txt(['✦','◎','↗','♡','☼','⌁'][i],dx+5,dy+6,28+8*focus);
      }return;
    }
    if(has(/kanban|list|tweet/)){
      const cols=r==='kanban-board'?3:r==='tweet-grid'?2:1;
      for(let i=0;i<cols;i++)for(let j=0;j<(cols>1?3:4);j++){
        const w=300/cols,x=50+i*w,yy=34+j*(cols>1?61:46);
        if(!i&&j===1)continue;
        box(x,yy,w-6,40,8,'#fff2','#fff3');dot(x+16,yy+20,7,color(74));box(x+32,yy+17,w-49,5,2,'#fff8');
      }
      const xx=cols>1?50+198*p:50,yy=r==='pinned-list'?45+phase*53:y0;
      box(xx,yy,300/cols-6,40,8,color(43),'#fff7');txt(r==='pinned-list'?'↑ Pinned':cols===2?'Message':'Move',xx+40,yy+21,15);cursor(xx+62,yy+27);return;
    }
    if(r==='masonry'||r==='chroma-grid'||r==='illustration-card-grid'){
      for(let i=0;i<4;i++)for(let j=0;j<2;j++){
        const v=r==='masonry'?42*sin(i*4+t):8*sin(t+i),x=34+i*84,yy=j?129+v:29;
        c.filter=r==='chroma-grid'&&abs(x+39-x0)>67?'grayscale(1)':'none';art(i+j,x,yy,79,(j?92:95)+(j?-v:v),6);
      }return;
    }
    const col=r==='layout-grid'?94+170*p:168+23*d;
    art(0,42,34,col,182,10);art(1,50+col,34,308-col,76+16*y,10);art(2,50+col,118+16*y,308-col,98-16*y,10);
    if(r==='magic-bento'){haze(x0,y0,105,color(66,.95));for(let i=0;i<25;i++)dot(x0+65*cos(i+t),y0+50*sin(i*7+t),1.7,white)}
    return;
  }
  if(kind==='tilt'){
    if(has(/folder/)){
      box(90,83,220,123,14,color(34));box(90,59,98,49,13,color(34));
      for(let i=0;i<3;i++)poster(i,200+(i-1)*(r==='folder'?38:112)*p,125-p*(i%2?82:54),80,95,(i-1)*p*.63);
      box(85,103+46*p,230,104-46*p,13,color(61,.81),'#fff6');return;
    }
    if(has(/pin/)){
      for(let i=0;i<12;i++){line(i*36,36,i*36-28,218,'#fff3');line(34,36+i*16,366,53+i*16,'#fff3')}
      for(let i=0;i<(r==='pin-cluster'?4:1);i++){
        const dx=r==='pin-cluster'?74+i*83:200,dy=157+24*cos(i*5+t),focus=clamp(1-abs(dx-x0)/149);
        dot(dx,dy,12,color(66));line(dx,dy,dx,dy-66,white,1.8);poster(i,dx,dy-69,57+50*focus,46+30*focus);
      }return;
    }
    const flip=r==='flip-card',profile=r==='profile-card',b=has(/organic|halo|texture|shadow|minimal|shift/);
    at(200+(r==='shift-card'?74*d:0),125,d*.33,()=>{
      c.transform(1,(y-.5)*.18,d*.25,1,0,0);
      if(flip)c.scale(.05+.95*abs(cos(p*PI)),1);
      const w=profile?157:has(/small/)?137:238,h=profile?207:has(/small/)?98:158;
      if(has(/shadow|halo|glowing/)){c.shadowColor=r==='shadow-card'?'#080815':color(75);c.shadowBlur=25;c.shadowOffsetX=29*d;c.shadowOffsetY=19}
      box(-w/2,-h/2,w,h,has(/organic/)?41:14,r==='minimal-card'?white:ink,has(/glowing/)?chrome:'#fff6');
      c.shadowBlur=0;c.shadowOffsetX=c.shadowOffsetY=0;
      if(!b&&!has(/evervault|comment|spotlight/))art(flip&&p>.5?1:0,-w/2,-h/2,w,h,14,r==='refine-frame'?1+floor(phase*4)*.07:1);
      if(r==='tilted-card'){c.shadowColor=ink;c.shadowBlur=7;box(-96,27,95,32,15,'#171421cc');txt('Explore',-49,43,15);c.shadowBlur=0}
      if(has(/profile|glare|tilted/))box(-w/2,-h/2,w,h,14,gradient(230*d-82,-46,149,100,'transparent','#fff9','transparent'));
      if(profile)txt('Sora  ↗',0,76,20);
      if(has(/texture|evervault/))for(let i=0;i<180;i++)txt(r==='texture-card'?'·':'012345'[floor(rand(i+floor(t*5))*6)],-106+i%18*12,-65+floor(i/18)*14,12,'#fff6');
      if(r==='folded-card')curve(3,(_,i)=>[[119,-79],[49,-79],[119,-9],[119,-79]][i],white,1,chrome);
      if(r==='card-spotlight'||r==='halo-card')haze(d*205,106*(y-.5),102,color(65,.89));
      if(r==='illustration-comment-bubble'){dot(-69,0,20,color(62));txt('Great work!',25,0,18)}
      if(r==='refine-frame')line(-116,76,230*phase-116,76,white,4);
      if(b||has(/evervault|spotlight/))txt(r==='organic-card-small'?'✧':'Atlas  ↗',0,0,25,r==='minimal-card'?ink:white,'Georgia');
    });return;
  }
  const shift=active?(p-.5)*3:t*.56%4;
  if(r==='accordion-gallery'){
    const weights=Array.from({length:5},(_,i)=>1+5*exp(-3*(i-4*p)**2));let x=19;
    for(let i=0;i<5;i++){const w=weights[i]*342/weights.reduce((sum,v)=>sum+v,0);art(i,x,39,w,172,10);x+=w+5}return;
  }
  if(r==='lanyard'){
    at(200,-14,.53*d,()=>{box(-9,0,18,88,4,color(56));poster(0,0,150,124,148);dot(0,78,9,null,white,4);txt('STUDIO',0,191,17)});return;
  }
  if(r==='model-viewer'){
    at(200,125,.21,()=>{for(let i=0;i<40;i++){const v=i*tau/40+t;line(91*cos(v),-73+27*sin(v),91*cos(v+.67),73+27*sin(v+.67),chrome,3)}});return;
  }
  if(r==='source-stack'||r==='images-badge'||r==='animated-testimonials'){
    const quote=r==='animated-testimonials';
    for(let i=2;i>=0;i--)poster(i,(quote?112:200)+(i-1)*p*(r==='source-stack'?125:57),125+12*cos(i+t),quote?113:88,quote?141:r==='images-badge'?79:110,(i-1)*.22*p);
    if(quote){txt('“',221,84,47);txt('Made to move.',278,125,18);txt('←    →',253,171,21)}
    return;
  }
  if(has(/marquee|infinite-moving|infinite-slider|logo|drift/)){
    const logo=has(/logo/);
    if(has(/3d|drift/))c.transform(1,.14,-.17,1,28,-22);
    for(let j=0;j<(logo?1:r==='drift-wall'?3:2);j++)for(let i=-9;i<10;i++){
      const dx=(i+(j%2?1:-1)*shift)*106;if(abs(dx)>W/2+114)continue;
      if(logo){if(r==='logo-carousel')box(155+dx,84,90,82,14,'#fff1','#fff4');txt(['✧','◎','✳','◉'][(i+12)%4],200+dx,125,47,color(85))}
      else if(r==='infinite-moving-cards'){box(151+dx,37+j*95,99,81,12,'#fff2');txt('“  Atlas',200+dx,75+j*95,17)}
      else poster(j+i,200+dx,75+j*95,99,88,r==='3d-marquee'?.08:0);
    }return;
  }
  if(has(/orbit|circular-carousel|spiral|dome|infinite-menu/)){
    const count=has(/dome|menu/)?24:10;
    const cards=Array.from({length:count},(_,i)=>({i,v:i*tau/10+shift})).sort((a,b)=>sin(a.v)-sin(b.v));
    for(const {i,v} of cards){
      const z=1+sin(v)*.37,spiral=r==='infinite-spiral',row=floor(i/8)-1;
      const yy=spiral?24+i*22:count===24?125+row*72+(r==='dome-gallery'?32:14)*sin(v):125+(r==='orbit-images'?65:33)*sin(v);
      poster(i,200+135*cos(v)*(count===24?1-.17*abs(row):1),yy,(count===24?46:75)*z,(count===24?55:86)*z,r==='circular-carousel'?.18*cos(v):0);
    }return;
  }
  if(has(/stack|bounce|card-swap|posters/)){
    for(let i=3;i>=0;i--){
      const fan=r==='bounce-cards',fly=r==='flying-posters',v=fan?abs(cos(t*3+i*.38)):phase;
      const x=200+(fan?(i-1.5)*(45+58*p):fly?(i-1.5)*104:r==='card-swap'?i*27-33:!i?142*d:0);
      const yy=fan?118+26*v:fly?125+52*sin(i+t):r==='scroll-stack'?125-i*29+104*v:125-i*12-(i?0:v*28);
      if(r==='agent-suggest-card-stack'||r==='card-stack'){
        box(x-111,yy-52,222,113,15,i?color(23+i*6):ink,'#fff6');txt(r==='card-stack'?'“ Selected work ”':'✧  Try a new style',x,yy,20);
      }else poster(i,x,yy,fly?91:149,144,fan?(i-1.5)*.31*p:fly?.48*sin(t+i):r==='stack'?(i-1)*.14:0);
    }return;
  }
  if(has(/slider|background-media|draggable|comet/)){
    if(r==='images-slider'||r==='background-media'){
      full(floor(t*.45),1+.2*p);c.globalAlpha=phase;full(floor(t*.45)+1);c.globalAlpha=1;
      if(r==='images-slider')txt('‹                     ›',200,125,32);return;
    }
    poster(0,r==='draggable-card'?x0:200,r==='draggable-card'?y0:125,182,176,d*.47);
    if(r==='comet-card')haze(x0,y0,66,'#fff9');return;
  }
  for(let i=-6;i<=8;i++){
    const dx=(i-shift)*135;if(abs(dx)>401)continue;
    const z=clamp(1-abs(dx)/(r==='depth-carousel'?404:858)),arc=r==='circular-gallery';
    const v=abs(dx)/200;
    layer(()=>{
      if(r==='focus-cards')c.filter='blur('+v*4+'px)';
      if(r==='3d-carousel')c.transform(1,0,-.2*d,1,0,0);
      if(r==='loading-carousel')c.globalAlpha=.24+.76*phase;
      poster(i,200+dx,125+(arc?dx*dx*.0015:r==='depth-carousel'?-v*53:0),128*z,(r==='apple-cards-carousel'?198:161)*z,arc?dx*.0022:r==='flex-carousel'?sin(i+t)*.17:0);
      if(r==='feature-carousel')txt('0'+(i+1),200+dx,147,26);
    });
  }
  if(r==='carousel')for(let i=0;i<4;i++)dot(176+i*16,222,3.7,abs(i-shift)<.55?white:'#fff5');
}
