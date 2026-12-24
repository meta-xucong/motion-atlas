const {sin,cos,abs,min,max,round,floor,ceil,hypot,PI,exp}=Math,tau=PI*2;
const clamp=x=>min(1,max(0,x)),rand=i=>(sin(i*12.9898)*43758.5453%1+1)%1;

export function controls({c,key:r,kind,id,item,t,p,y,x0,y0,a,seed,active,held,click,history,presses,pulse,tapped,k,
  W,H,left,top,s,box,txt,line,dot,haze,art,cursor,layer,crop,at,gradient,curve,color,white,ink,muted}){
  const has=re=>re.test(r),age=t-click,cycle=t*.39%1;
  const progress=held?clamp(age/.95):tapped?clamp(age*2):pulse;
  const on=tapped?presses%2:active?clamp((p-.25)*2):k;
  const rim=gradient(x0-121,0,245,63,color(40),white,color(62,1,70));
  const metal=gradient(0,90,0,68,'#828793','#f3f5f8','#a4aaba','#626773','#ebeef4');
  const chip=(text,x=200,yy=125,w=174,h=56,bg='#262637',fg=white)=>{
    box(x-w/2,yy-h/2,w,h,min(20,h/2),bg,'#fff5');txt(text,x,yy,18,fg);
  };
  const arc=(x,y,rad,v,stroke,l=5)=>{
    c.beginPath();c.arc(x,y,rad,-PI/2,tau*(v-.25));c.lineWidth=l;c.strokeStyle=stroke;c.lineCap='round';c.stroke();
  };
  const bars=(count,x,yy,w,h,mode)=>{
    for(let i=0;i<count;i++){
      const u=i/count,v=sin(t*3+i*.56),level=exp(-abs(u-p)*14),trim=u>p*.6&&u<.4+p*.6;
      const size=6+h*(mode==='wake'?level:abs(v*cos(i*.37+t)));
      box(x+i*w/count,yy-size/2,w/count*.6,size,2,color(74,mode==='trim'&&!trim?.27:1,u*64));
    }
  };
  if(kind==='button'){
    if(has(/electric|neon/)){
      c.shadowColor=color(70);c.shadowBlur=11;
      if(r==='electric-border'){
        box(83,74,234,102,14,ink);txt('Electric',200,125,27);
        for(let j=0;j<3;j++)curve(150,(u,i)=>{
          const d=u*tau,noise=rand(i*3+j+floor(t*18))*13-6;
          return [200+(119+noise)*Math.sign(cos(d))*abs(cos(d))**.32,125+(54+noise)*Math.sign(sin(d))*abs(sin(d))**.32];
        },j?color(67,.78):white,1.7);
      }else if(r==='electric-logo'){
        curve(135,(u,i)=>{const d=u*tau,rad=67+22*cos(6*d)+rand(i+floor(t*19))*12;return [200+rad*cos(d),125+rad*sin(d)]},white,3);
        for(let i=0;i<8;i++)curve(14,(u,j)=>[200+u*134*cos(i+t),125+u*117*sin(i+t)+rand(j+t)*13],color(64));
      }else{
        c.shadowBlur=28;txt('NEON',200,125,74,rim,'Arial Black');haze(x0,125,75,color(71,.84));
      }return;
    }
    if(has(/heart|icon-button/)){
      const v=tapped?age/1.6:cycle;
      const liked=tapped?on:v>.4;
      const z=.55+.45*abs(sin(PI*v));
      if(r==='icon-button')box(159,84,82,82,22,color(44));
      txt(liked?'♥':'♡',200,125,r==='icon-button'?44*z:83*z,liked?'#ff627d':white);
      if(r==='pulse-heart')txt(128+Number(liked),265,125,25);
      for(let i=0;i<25;i++){const q=tau*i/25,d=30+v*85;dot(200+d*cos(q),125+d*sin(q),3,color(69,1-v,i*9))}
      return;
    }
    if(has(/theme/)){
      box(left,top,W,H,0,'rgba(231,225,209,'+on+')');
      if(r.endsWith('button'))chip(on>.5?'☼   Day':'☾   Night',200,125,154,58,on>.5?ink:white,on>.5?white:ink);
      else {box(135,95,130,60,30,'#575878');dot(165+70*on,125,23,white);txt(on>.5?'☼':'☾',165+70*on,125,26,ink)}
      return;
    }
    if(has(/hold|commit|fuse|stateful|copy/)){
      const v=r==='slide-commit'&&active?p:progress;
      const done=tapped&&r==='copy-button'||v>.78;
      const title=r==='hold-button'?'Hold to confirm':r==='slide-commit'?'Slide  →':r==='fuse-button'?'Undo':r==='copy-button'?'Copy link':'Submit';
      box(90,95,220,60,30,'#232432','#fff5');
      crop(90,95,220,60,()=>{
        if(r==='hold-button')box(90,155-v*60,220,60,0,color(50));
        if(r==='slide-commit')dot(120+v*160,125,25,color(60));
        if(r==='fuse-button'){line(95,151,95+v*210,151,color(69),4);haze(95+v*210,151,19,'#ffe597')}
        if(r==='stateful-button')arc(124,125,10,v,white,2.4);
        if(r==='copy-button'&&!done){box(123,117,13,15,2,null,white);box(128,121,13,15,2,ink,white)}
        if(r==='copy-button'&&done)box(90,95,220,60,30,'#116148');
        txt(done?r==='copy-button'?'✓   Copied':'✓   Done':title,200,125,17);
      },30);return;
    }
    if(has(/beam|gradient|halo/)){
      const card=has(/card/),input=has(/input/),w=card||input?249:178,h=card?143:58;
      const g=c.createConicGradient(t*2,200,125);
      [white,color(65),color(21),color(34),white].forEach((v,i)=>g.addColorStop([0,.09,.32,.89,1][i],v));
      c.shadowBlur=r==='halo-button'?28:9;c.shadowColor=color(70);
      box(200-w/2,125-h/2,w,h,17,g);c.shadowBlur=0;box(203-w/2,128-h/2,w-6,h-6,14,ink);
      if(card){art(0,94,73,83,104);txt('Studio  ↗',249,126,19)}
      else if(input){txt('Search...',148,125,18,muted);txt('⌕',286,125,24)}
      else txt(r==='hover-border-gradient'?'Hover  ↗':r==='halo-button'?'✧  Create':'Explore  ↗',200,125);
      return;
    }
    if(r==='family-button'){
      const v=progress;box(165-v*82,90-v*52,70+v*164,70+v*104,31,color(37),'#fff5');
      if(v>.6){txt('New project',200,94,22);txt('＋  Add files',200,146,15)}
      else txt('+',200,125,33);return;
    }
    if(r==='fold-send'||r==='sling-button'){
      const sling=r==='sling-button',x=sling?200+(p-.5)*180:124+192*progress,yy=144-79*progress;
      if(sling){line(130,154,x,yy,color(76),4);line(270,154,x,yy,color(76),4)}
      else chip('Send',200,157,142,49);
      at(x,yy,-.4,()=>curve(4,(_,i)=>[[24,0],[-22,-19],[-12,0],[-22,19],[24,0]][i],white,1,rim));return;
    }
    if(has(/magnetic|dodge/)){
      const v=r==='magnetic'?.55:-.65;chip(r==='magnetic'?'Magnetic':'Catch me',200+(x0-200)*v,125+(y0-125)*v,151,55,color(49));cursor(x0,y0);return;
    }
    if(r==='github-stars'||r==='github-stars-button'){
      if(has(/button/))box(100,95,200,60,14,'#fff1','#fff3');
      txt('★',152,125,32+9*progress,'#ffe294');txt((12560+floor(t*5)).toLocaleString('en-US'),228,125,23);return;
    }
    if(r==='tailwind-css-buttons'){for(let i=0;i<3;i++)chip(['Edit','Share','Save'][i], 89+i*111,125-16*exp(-((i-2*p)**2)),98,48,i===0?ink:color(43,1,60*i));return}
    if(r==='neumorph-button'||r==='texture-button'){
      const light=r==='neumorph-button';
      if(light)box(left,top,W,H,0,'#dadfe9');
      c.shadowColor=light?'#778499':'#020107';c.shadowBlur=7+21*progress;c.shadowOffsetY=5+8*progress;
      c.translate(0,14*(progress-.5));
      chip(light?'Soft touch':'Texture',200,124,185,61,light?'#e2e7ef':metal,ink);
      if(!light)for(let i=0;i<31;i++)line(122+i*5,99,125+i*5,148,'#1112');return;
    }
    if(r==='metal-button'){c.shadowColor='#0c1016';c.shadowBlur=12;c.shadowOffsetY=5+6*p;c.translate(0,6*progress)}
    if(r==='flip-button')c.transform(1,0,0,.1+.9*abs(cos(PI*progress)),0,125*(.9-.9*abs(cos(PI*progress))));
    if(r==='click'||r==='button')c.translate(0,9*progress);
    if(r==='organic-button'){
      curve(74,u=>[200+(103+9*sin(u*26+t*3))*cos(u*tau),125+(37+7*cos(u*17+t*2))*sin(u*tau)],white,1.5,rim);
      txt('Explore',200,125,19,ink);return;
    }
    const solid=r==='metal-button'||r==='specular-button';
    chip(r==='flip-button'&&progress>.5?'Back ↑':r==='click'?'Click me':'Explore  ↗',200,125,185,59,
      solid?metal:r==='background-animate-button'?rim:r==='button'?color(41+16*progress):'#272635',solid?ink:white);
    if(has(/shine|specular|liquid|ripple/))crop(108,96,184,58,()=>{
      if(r==='liquid-button')curve(62,u=>[108+u*184,149-28*progress+11*sin(u*9+t*4)],color(69,.7),27);
      else if(r==='ripple-button')dot(200,125,cycle*113,color(68,1-cycle));
      else line(97+190*p,155,140+190*p,94,'#fffb',r==='shine'?21:7);
    },18);
    if(r==='click')cursor(243,134+10*progress);
    return;
  }
  if(kind==='toggle'){
    if(has(/switch/)){
      const stretch=r==='squish-switch'?24*sin(PI*on):0;
      if(r==='halo-switch'){c.shadowColor=color(69);c.shadowBlur=24}
      box(134,89,132,72,36,color(22+on*34),'#fff5');box(142+60*on-stretch/2,97,56+stretch,56,28,white);
    }else if(has(/radio|group/)){
      for(let i=0;i<3;i++){
        const focus=clamp(1-abs(on*2-i)),x=112+i*88;
        if(r==='radio-group'){dot(x,125,24,null,muted,2);dot(x,125,2+14*focus,color(71))}
        else chip(['S','M','L'][i],x,125,63+focus*(r==='jelly-radio'?29:9),48+14*focus,color(20+32*focus));
      }
    }else if(r==='bell-toggle'){chip(on>.5?'     Alerts on':'     Alerts off',200,125,174,56,color(24+26*on));at(147,125,.6*sin(t*14)*on,()=>{box(-8,-10,16,17,8,white);line(-11,7,11,7,white,3);dot(0,12,2,white)})}
    else if(r==='toggle')chip('B',200,125,69,62,color(21+42*on));
    else{
      const spring=r==='spring-check',x=spring?125:200;
      box(x-29,96,58,58,13,color(25+on*29),'#fff6');
      line(x-14,125,x-4,125+12*on,white,4);line(x-4,125+12*on,x+16,125-12*on,white,4);
      if(spring){txt('Ship design',223,125,19);line(168,125,168+111*on,125,white,2)}
    }return;
  }
  if(kind==='field'){
    if(r==='input-otp'){
      for(let i=0;i<5;i++){box(74+52*i,98,43,54,9,'#fff1',i===floor(p*5)?white:'#fff4');if(i<5*p)txt(String((i+3)*7%10),95+52*i,126,23)}return;
    }
    if(r==='curved-input'){
      const path=u=>[55+290*u,100+57*sin(PI*u)*p];
      curve(52,path,color(29),54);[...'Motion Atlas'].forEach((ch,i)=>at(...path(.09+i*.054),.49*cos(i*.14)*p,()=>txt(ch,0,0,21)));
      dot(...path(.92),20,white);txt('↑',...path(.92),21,ink);return;
    }
    if(r==='scrub-field'){chip('↔   '+floor(p*320)+' px',200,125,161,53);cursor(x0,147);return}
    if(has(/select|combobox|library/)){
      const v=active?1:.24+.76*k,idx=min(2,floor(y*3));
      const choices=r==='prompt-library'?['Write a brief','Make a plan','Edit a photo']:['Motion','Typography','Layout'];
      const x=r==='glide-select'?119:87,w=r==='glide-select'?162:226;
      if(r==='halo-select'){c.shadowColor=color(65);c.shadowBlur=23}
      box(x,43,w,43,11,'#18191d',color(74));c.shadowBlur=0;
      txt((r==='combobox'?'⌕   ':'')+choices[idx],x+17,65,16,white,'Arial','left');txt('⌄',x+w-23,65);
      crop(x,92,w,117*v,()=>{
        box(x,92,w,117,10,'#27282e');box(x+7,98+35*(r==='glide-select'?y*2:idx),w-14,33,6,color(35));
        choices.forEach((word,i)=>txt(word,x+17,115+35*i,15,white,'Arial','left'));
      },10);cursor(233,105+85*y);return;
    }
    if(r==='rewrite-diff'){
      box(48,80,304,90,14,'#fff1','#fff3');txt('Change',106,124,18);txt('large',182,124,18,'#ff8888');
      line(160,125,160+44*p,125,'#ff8080',3);
      box(214,106,76,37,7,'#57e19755');txt('bold',252,125,18);
      dot(321,125,16,p>.52?'#238865':'#653338');txt(p>.52?'✓':'×',321,125,18);
      cursor(163+156*p,146);return;
    }
    const wide=has(/prompt|instructions/),h=wide?107:58,w=r==='gooey-input'?62+225*progress:296;
    const start=200-w/2,yy=wide?99:125;
    if(has(/halo/)){c.shadowColor=color(71);c.shadowBlur=10+13*p}
    box(start,125-h/2,w,h,has(/search|gooey/)?30:13,'#171721',rim);c.shadowBlur=0;
    if(r==='ghost-complete'){
      const phrase='Make a poster',n=active?floor(p*phrase.length):4+floor(t*5%10);
      txt(phrase,74,yy,20,muted,'monospace','left');
      txt(phrase.slice(0,n),74,yy,20,white,'monospace','left');
      box(75+12*n,yy-14,2,28,1,color(78));box(278,108,42,34,8,'#fff2','#fff4');txt('⇥',299,125,21);return;
    }
    if(r==='label'||r==='halo-field')txt('Name',95,93-9*p,14);
    const phrase=r==='key-reveal'?'••••••••••'.split('').map((v,i)=>i<p*10?'ATLAS-2026'[i]:v).join(''):
      r==='ai-instructions'?'You are a designer':r==='halo-search'?'⌕   Search...':wide?'Ask Atlas...':'Motion Atlas';
    const value=r==='key-reveal'?phrase:phrase.slice(0,2+floor(t*6.5%(phrase.length+3)));
    c.font='500 17px Arial';
    const last=start+22+c.measureText(value).width;
    if(w>188){txt(value,start+19,yy,17,white,'Arial','left');box(last,yy-11,2,22,1,color(77,.55+.45*sin(8*t)))}
    if(r==='key-reveal')box(68,145,184*p,3,1,color(72));
    if(has(/vanish/))for(let i=0;i<69;i++)dot(85+i*2,yy+49*sin(i)*progress,1.8,color(77));
    if(wide)txt(r==='prompt-bar'?'@   /   +':r==='prompt-composer'?'＋    Auto':'✧  Save',119,152,15);
    if(r!=='label'&&r!=='input')txt(r==='gooey-input'?'⌕':r==='key-reveal'?'◇':'↑',200+w/2-30,wide?151:125,21);return;
  }
  if(kind==='slider'){
    if(has(/wheel/)){
      const time=r==='time-wheel';
      box(79,103,242,44,12,'#fff2','#fff3');
      for(let col=0;col<(time?2:1);col++){
        const pos=(col?y:p)*4;
        for(let i=-2;i<=6;i++){
          const v=i-pos;if(abs(v)>2.45)continue;
          c.globalAlpha=clamp(1-abs(v)*.37);
          txt(time?String(i+12+col*26):['Light','Dark','Auto','Soft','Bold','High','Low','Film','Glow'][i+2],time?157+86*col:200,125+v*38,23-abs(v)*3);
        }
      }
      if(time){c.globalAlpha=1;txt(':',200,125,24)}return;
    }
    if(r==='morph-slider'){
      art(0,49,36,302,178);for(let i=0;i<26;i++)crop(50,36+i*7,300*p+20*sin(i*.53+t),7.3,()=>art(1,49,36,302,178));
      dot(50+300*p,125,12,white);return;
    }
    if(r==='comet-dial'){
      const angle=active?Math.atan2(y0-125,x0-200):t*2;
      at(200,125,angle,()=>{for(let i=0;i<76;i++){c.rotate(-tau/76);line(62,0,i%5?78:86,0,color(74,.16+.84*exp(-i/17)),3)}dot(82,0,6,white)});
      txt(Math.round(p*100),200,125,31);return;
    }
    if(r==='slosh-gauge'){
      crop(157,34,86,182,()=>curve(44,u=>[157+86*u,216-182*p+96+10*sin(t*5+u*6)],color(58),192),23);
      box(157,34,86,182,23,null,white);for(let i=0;i<11;i++)line(250,45+16*i,261,45+16*i,white);return;
    }
    if(r==='peek-rating'){for(let i=0;i<5;i++)txt('★',88+i*56,125-24*exp(-((i-p*4)**2)),43,i<p*5?'#ffd76c':'#fff4');return}
    if(r==='wake-slider'||r==='trim-range'){
      bars(56,53,125,294,82,r==='trim-range'?'trim':'wake');
      if(r==='trim-range')box(51+176*p,72,119,106,9,'#fff1',white);return;
    }
    if(r==='color-picker'){box(65,98,270,54,9,gradient(65,0,270,0,...Array.from({length:7},(_,i)=>color(64,1,i*60))));dot(65+270*p,125,17,null,white,3);return}
    const w=r==='elastic-slider'?222+66*progress:238;
    box(200-w/2,123,w,9,4,'#fff3');box(200-w/2,123,w*p,9,4,color(65));dot(200-w/2+w*p,127,13,white);txt(floor(p*100)+'%',200-w/2+w*p,88,18);return;
  }
  if(kind==='gauge'){
    if(r==='activity-ribbon'){
      const path=u=>[50+300*u,147+sin(u*16)*33+cos(u*48)*9-55*u];
      curve(91,path,color(76),3);line(x0,46,x0,208,'#fff6');dot(...path(p),6,white);txt(floor(104*p),x0,42,17);return;
    }
    if(r==='lattice-loader'){for(let i=0;i<25;i++)box(116+i%5*12,97+floor(i/5)*12,9,9,2,color(60+27*sin(i-t*6)));
      txt('Thinking',232,125,20);return}
    if(r==='loaders'){for(let i=0;i<14;i++)dot(200+49*cos(i*tau/14),125+49*sin(i*tau/14),5,color(72,.56+.44*sin(i*.45-t*5)));return}
    if(r==='halo-badge'){
      c.shadowColor=color(68);c.shadowBlur=12+24*p;
      chip('    Online',200,125,141,51);
      dot(158,125,5,color(76));dot(158,125,8+13*p,null,color(73,1-p*.8),2);return;
    }
    if(has(/progress/)){
      if(r==='scroll-progress'){art(0,55,46,290,168,9,1+.27*p);box(54,46,p*292,5,2,white)}
      else{if(has(/halo/)){c.shadowColor=color(73);c.shadowBlur=21}box(70,118,260,14,7,'#fff2');box(70,118,260*p,14,7,rim);txt(round(100*p)+'%',200,85)}
      return;
    }
    dot(200,125,69,null,'#fff2',9);arc(200,125,69,r==='timer'?1-cycle:p,rim,10);
    txt(r==='timer'?'00:'+String(floor(60*(1-cycle))).padStart(2,'0'):round(100*p)+'%',200,125,27);
    return;
  }
  if(kind==='sound'){
    if(r==='call-chip'){chip('Tool  ·  '+floor(t)+' s');box(114,98,172*cycle,54,19,color(60,.36))}
    else if(r==='thought-line'){chip('Thinking   ·   '+floor(t)+' s',200,100,214,43);for(let i=0;i<3;i++)box(113,137+i*14*progress,158-i*31,5,3,color(71,.73))}
    else if(r==='voice-pill'){box(80,88,240,74,37,'#fff2','#fff5');bars(22,107,125,106,45);txt('0:'+String(floor(t%60)).padStart(2,'0'),267,125,16)}
    else if(r==='voice-ring'||r==='voice-glow'){
      haze(200,125,112,color(52,.83));
      for(let i=0;i<100;i++){
        const q=i*tau/100,d=69+18*sin(5*q+3*t)*sin(7*q+t)+pulse*10;
        if(r==='voice-ring')line(200+50*cos(q),125+50*sin(q),200+d*cos(q),125+d*sin(q),color(75,.9,60*cos(q)),2);
        else haze(200+d*cos(q),125+d*sin(q),20,color(63,.43,i));
      }
    }return;
  }
  if(kind==='upload'){
    if(r==='halo-dropzone'){c.shadowColor=color(65);c.shadowBlur=21}else c.setLineDash([5,5]);
    box(79,46,242,155,18,'#ffffff09',color(75));c.setLineDash([]);txt('↑',200,100-18*pulse,45);txt('Upload',200,144,18);
    box(120,167,160,4,2,'#fff2');box(120,167,160*cycle,4,2,color(64));return;
  }
  throw Error(r);
}
