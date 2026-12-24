const {sin,cos,abs,min,max,round,floor,ceil,hypot,PI,exp}=Math,tau=PI*2;
const clamp=x=>min(1,max(0,x)),rand=i=>(sin(i*12.9898)*43758.5453%1+1)%1;

export function typography({c,key:r,kind,id,item,t,p,y,x0,y0,a,seed,active,held,click,history,presses,pulse,tapped,k,
  W,H,left,top,s,box,txt,line,dot,haze,art,cursor,layer,crop,at,gradient,curve,color,white,ink,muted}){
  const has=re=>re.test(r),u=tapped?(t-click)*.66:t*.58%1,phase=.5-.5*cos(tau*u);
  const words=['MOTION','DESIGN','STUDIO'],word=words[floor(t*.58)%3];
  const paint=gradient(43,58,308,128,color(69),white,color(65,1,85));
  const mono='monospace',big='Arial Black, Arial';
  if(kind==='change'){
    const f=.06+.94*phase;
    if(r==='animated-group'){
      for(let i=0;i<4;i++){
        const v=clamp(.58+.5*sin(t*2-i*.68));
        c.globalAlpha=.27+.73*v;art(i,34+84*i,83-45*v,78,145,9);
      }
      return;
    }
    if(r==='page-transition'||r==='cover'||r==='highlight'){
      art(0,47,32,306,186,16);txt('STUDIO',200,125,39,white,big);
      if(r==='highlight')return box(114,94,172*f,62,5,'#ffd54d88');
      crop(47,32,306*f,186,()=>{art(1,47,32,306,186,16);txt('ATLAS',200,125,39,white,big)});
      if(r==='cover')for(let i=0;i<7;i++)line(47,76+i*16,47+306*f,76+i*16,color(75,.45),1.7);
      return;
    }
    at(200+(r==='slide'?160*(1-f):0),125+(r==='animated-content'?93*(1-f):0),r==='tilt'?.56*(f-.5):0,()=>{
      if(r==='blur'||r==='effect')c.filter='blur('+((1-f)*(r==='blur'?8:3))+'px)';
      c.globalAlpha=has(/fade|content|effect/)?(.17+.83*f):1;
      const z=r==='spring'?1+sin(t*9)*.55*exp(-3*u):r==='zoom'?.36+f*.82:r==='effect'?.68+.32*f:1;
      c.scale(z,z);
      if(r==='fade')txt('Fade',0,0,77,paint,'Georgia');
      else {art(0,-118,-79,236,158,12,1+.1*phase);txt('Form',0,0,46,white,'Georgia')}
    });
    return;
  }
  if(kind==='count'){
    const n=1234+(active?500*p:t*17.3),digits=String(floor(n)).split('');
    if(r==='counting-number')return txt(Math.round(10000*phase).toLocaleString('en-US'),200,125,68,paint,mono);
    crop(36,87,328,76,()=>digits.forEach((d,i)=>{
      const v=(n/10**(digits.length-1-i))%1;
      const f=r==='scrolling-number'?v:clamp((v-.8)*5);
      for(let j=0;j<2;j++){
        const dy=j-f;
        c.globalAlpha=1-.8*abs(dy);
        at(126+49*i+(r==='sliding-number'?dy*15:0),125+dy*78,0,()=>{
          if(r==='rolling-number')c.scale(1,cos(dy*1.3));
          txt((+d+j)%10,0,0,72,white,mono);
        });
      }
    }));
    return;
  }
  if(r==='code-slots'){
    for(let i=0;i<6;i++){
      const f=clamp(1+t*3%9-i);box(47+52*i,94,46,62,9,'#fff1',i===floor(t*3%9)?white:color(58));
      if(f)txt((i*3+7)%10,70+i*52,125-15*sin(f*PI),26*f,white,mono);
    }
    return;
  }
  if(kind==='glyph'&&has(/terminal|code/)){
    const terminal=has(/terminal/),fault=has(/faulty/);
    box(41,32,318,186,12,'#080b10','#fff3');
    for(let i=0;i<3;i++)dot(61+i*13,52,3.6,['#f28770','#edc766','#64db98'][i]);
    let count=floor(t*(r==='terminal-animation'?24:14)%80);
    const code=terminal?['$ motion init','> Loading layers...','> Rendering frames','✓ Ready to build']:['const light = {','  hue: 192,','  pulse: true','}'];
    code.forEach((l,i)=>{
      const hl=!terminal&&floor(4*p)===i;
      if(hl)box(50,74+i*32,300,28,4,color(40,.64));
      txt(terminal?l.slice(0,max(0,count)):l,60+(fault?10*sin(t*8+i*14):0),88+i*32,17,terminal?'#82f7ad':i===1?color(75):white,mono,'left');count-=l.length;
    });
    if(fault)for(let i=0;i<46;i++)line(43,34+i*4,357,34+i*4,'#5fe49644');
    if(!terminal)txt(r==='code-block'?'Copy':'Run  ↗',310,52+2*sin(t*4),13);
    return;
  }
  if(kind==='glyph'){
    if(r==='lightboard'){
      for(let j=0;j<9;j++)for(let i=0;i<26;i++)dot(37+13*i,73+j*13,4.4,abs(4+sin(i*.38+t*3)*3-j)<1?color(75):'#fff2');
      return;
    }
    const neon=r==='neon-glyphs',glitch=r==='letter-glitch';
    if(neon){c.shadowBlur=9;c.shadowColor=color(67)}
    for(let j=0;j<(neon?5:12);j++)for(let i=0;i<(neon?9:27);i++){
      const d=hypot(i-13,j-6),v=.5+.5*cos(d*.77-t*2);
      const n=glitch||neon?rand(i*12+j+floor(t*5)):v;
      txt(' .:*/+X#@'[floor(n*8)],neon?40+i*40:5+i*15,neon?42+j*42:14+j*20+(r==='gradient-ascii'?6*sin(t+i*.29):0),neon?27:15,
        r==='ascii-art'?'#efece4':color(47+v*34,.46+.54*v,r==='gradient-ascii'?7*i:j*5),mono);
    }
    return;
  }
  if(r==='spinning-text'){
    at(200,125,t*.7,()=>{for(const ch of 'MOTION • ATLAS • '){txt(ch,0,-78,25);c.rotate(tau/17)}});return;
  }
  if(r==='scroll-velocity'){
    for(let i=0;i<3;i++)for(let j=-2;j<=2;j++)
      txt('MOTION',200+238*j+(i%2?-1:1)*((t*(86+30*i)+x0)%238),63+i*62,54,i%2?white:paint,big);
    return;
  }
  if(has(/pixel|particle|ascii/)){
    // Five-column type, so the particles themselves form the letter instead of decorating it.
    const rows=[[17,27,21,17,17,17,17],[14,17,17,17,17,17,14],[31,4,4,4,4,4,4],[31,4,4,4,4,4,31],null,[17,25,25,21,19,19,17]];
    rows[4]=rows[1];
    if(has(/paragraph/)){
      const inv=has(/inverse/);
      for(let j=0;j<6;j++)for(let i=0;i<36-(j===5?14:0);i++){
        const v=clamp(.5+4*(p-i/36)+.2*sin(j));
        if((i+j*2)%7!==0)box(40+9*i,53+j*25,7,inv?7+9*(1-v):15,1,inv?color(73,.12+.88*(1-v)):color(76,.12+.88*v));
      }return;
    }
    rows.forEach((values,l)=>values.forEach((bits,j)=>{
      for(let i=0;i<5;i++)if(bits&(16>>i)){
        const x=47+54*l+i*9,yy=98+9*j,d=hypot(x-x0,yy-y0),v=clamp(1-d/124);
        if(r==='ascii-text')txt('•#@01'[floor((j+i+t*3)%5)],x,yy+11*sin(t*2+x*.02),11,white,mono);
        else if(r==='particle-text'){
          const angle=(i+5*j)*2.4;dot(x+42*v*cos(angle),yy+49*v*sin(angle),2+1.6*pulse,paint);
        }else box(x-4,yy-4+v*(r.endsWith('word')?sin(t*3+l)*38:45*rand(i+7*j)),8,8,1,color(82-21*v));
      }
    }));return;
  }
  if(has(/typewriter|typing/)){
    const phrase=r==='typewriter-effect'?'Build it.':r==='typing-text'?'Hello!':'Motion';
    const n=1+floor((r==='typing-text'?phase:t*.21%1)*(phrase.length+1)),part=phrase.slice(0,n);
    txt(part,61,125,46,white,mono,'left');
    box(65+c.measureText(part).width,100,3,53,1,color(78,.48+.52*sin(t*11)));return;
  }
  if(has(/mask|gif|canvas/)){
    if(r==='masked-heading'){
      const g=gradient(36+172*p-180,56,300,137,'#7760ed','#67edf5','#ff9076','#fcfbea');
      txt('STUDIO',200,125,77,g,big);
      crop(37,47,328*p,161,()=>txt('STUDIO',200,125,77,white,big));
    }else if(r==='canvas-text'){
      for(let i=0;i<6;i++)txt('CANVAS'[i],64+54*i,125+27*sin(i*.64+t*2),68,paint,big);
      for(let i=0;i<16;i++)dot(x0+29*sin(i*6+t),y0+24*cos(i+t),1+i%3,color(74));
    }else{
      const n=floor(t*5);
      for(let i=0;i<7;i++)crop(0,50+i*21,400,21,()=>txt('FRAME',200+16*sin(n+i),125,77,color(75,1,i*22+n*13),big));
    }
    return;
  }
  if(has(/highlight/)){
    const pointer=r==='pointer-highlight',scale=r==='hero-highlight'?1:0;
    box(51,89+scale*41,298*p,71-scale*41,5,pointer?null:color(50),pointer?white:null);
    if(pointer)cursor(51+298*p,155);
  }
  if(r==='text-reveal-card'){
    box(25,59,350,132,16,'#18171e','#fff3');txt('DESIGN',200,125,56,'#777480',big);
    crop(25,60,350*p,130,()=>{box(25,60,350,130,15,'#18171e');txt('MOTION',200,125,56,paint,big)});
    line(25+350*p,71,25+350*p,178,white);return;
  }
  if(r==='text-cursor'){for(let i=0;i<6;i++)txt('MOTION'[i],x0-50+i*24,y0+21*sin(t*3-i*.52),29,paint);cursor(x0,y0);return}
  const flip=has(/flap|flip|rotat|loop|morph|rolling|swapping|sliding/);
  const grid=has(/board|flap/),base=flip?word:'MOTION';
  if(r==='container-text-flip')box(37,76,326,98,21,'#fff2','#fff6');
  // A canvas gradient uses the current transform at paint time. Keep the
  // sweep in word coordinates, including when individual glyphs are moved.
  const shine=active?x0:200+159*sin(t*2.5-1.6);
  if(r==='gradient-text'){
    const grad=gradient(shine-162,117,324,16,'#9474ff','#fe64ce','#fff4ba','#48ede0','#8c8aff');
    txt('MOTION',200,125,66,grad,big);return;
  }
  for(let i=0;i<6;i++){
    const wave=sin(t*3-i*.56),x=75+i*50,d=abs(x-x0)/300,near=clamp(1-d*3);
    const f=clamp(.5+.65*sin(t*3-i*.34)),l=base[i];
    if(grid){box(x-23,86,46,78,6,'#302f37','#fff3');line(x-23,125,x+23,125,'#888')}
    at(x,125,0,()=>{
      const grad=gradient(shine-x-128,-26,252,54,color(61),white,color(69,1,98));
      if(has(/flip|flap/))c.scale(1,.09+.91*abs(sin(u*PI-(r==='flip-words'?.36:grid?.25:0)*i)));
      if(r==='text-loop'||r==='rolling-text'||r==='sliding-text')c.translate(r==='sliding-text'?48*sin(t*4):0,r==='sliding-text'?0:40*(r==='rolling-text'?wave:sin(u*tau)));
      if(r==='rotating-text')c.rotate(wave*.62);
      if(r==='layout-text-flip')c.translate((i-2.5)*8*phase,0);
      if(r==='swapping-text')c.translate((i%2?-1:1)*34*phase,0);
      if(has(/morph/)){c.scale(1-.17*phase,1+.42*phase);c.filter='blur('+(phase*(r==='text-morph'?3:5))+'px)'}
      if(r==='depth-text')for(let z=13;z>0;z--)txt(l,z*(p-.5)*2,z,58,color(62-z*3),big);
      if(r==='falling-text'){c.translate(0,87*(1-f)-42);c.rotate(.6*(1-f)*sin(i*2))}
      if(r==='warp-text'){c.translate(0,34*wave);c.transform(1,.4*cos(t*3-i*.56),0,1,0,0)}
      if(r==='squiggly-text')c.rotate(.21*sin(floor(t*11)+i*2.7));
      if(r==='splitting-text')c.translate(0,(i%2?-1:1)*55*phase);
      if(r==='variable-proximity')c.scale(.85+.3*near,.85+near*.79);
      if(r==='text-animate'||r==='scroll-float'){c.translate(0,49*(1-f));c.globalAlpha=.23+.77*f}
      if(r==='scroll-reveal')c.globalAlpha=.22+.78*clamp(1+7*(p-i/6));
      if(r==='shimmering-text')c.globalAlpha=.35+.65*near;
      if(r==='gradient-heading')c.translate(0,9*sin(t*2-i*.29));
      if(r==='colourful-text')c.rotate(.17*sin(i*3+t*3));
      if(r==='text-shimmer-wave')c.translate(0,19*wave);
      if(r==='tech-text'||r==='text-hover-effect'){
        c.textAlign='center';c.textBaseline='middle';c.font='800 60px Arial';c.lineWidth=1+near*2;
        c.strokeStyle=grad;if(r==='tech-text')c.setLineDash([3+near*6,4]);c.strokeText(l,0,0);
        c.globalAlpha=r==='tech-text'?1-near:near;
      }
      const scramble=has(/scrambled|encrypted|flipping-board/)&&(r==='encrypted-text'?i/6>phase:near>.18);
      const glyph=scramble?'0#/8X%35$'[floor((t*13+3*i)%9)]:l;
      txt(glyph,0,0,grid?43:56,r==='colourful-text'?color(70,1,i*58+t*42):has(/gradient|shimmer/)?grad:white,
        grid||scramble?mono:r==='gradient-heading'||r==='scroll-float'?'Georgia':big);
    });
  }
}
