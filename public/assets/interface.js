const {sin,cos,abs,min,max,round,floor,ceil,hypot,PI,exp}=Math,tau=PI*2;
const clamp=x=>min(1,max(0,x)),rand=i=>(sin(i*12.9898)*43758.5453%1+1)%1;

export function interfaceScene({c,key:r,kind,id,item,t,p,y,x0,y0,a,seed,active,held,click,history,presses,pulse,tapped,k,
  W,H,left,top,s,box,txt,line,dot,haze,art,cursor,layer,crop,at,gradient,curve,color,white,ink,muted}){
  const has=re=>re.test(r),v=tapped?(presses%2):active?clamp(.25+p):.13+.87*k;
  const idx=min(2,floor(3*p)),step=active?idx:1+sin(1.68*t-.82);
  const nav=['Home','Work','About'];
  const surface=(x,y,w,h)=>box(x,y,w,h,14,'#22222b','#ffffff42');
  const ghost=(x,y,w,n=2)=>{for(let i=0;i<n;i++)box(x,y+13*i,i===n-1?w*.68:w,5,2,'#fff6')};
  const avatar=(x,y,i,d=18)=>{dot(x,y,d,color(52,1,i*61),ink,3);txt(['A','K','S','+3'][i],x,y,d*.76)};
  if(kind==='bar'){
    if(has(/dock|toolbar|bottom-navigation/)){
      const expand=has(/expandable/)?max(.21,v):1,w=66+250*expand;
      surface(200-w/2,99,w,65);
      for(let i=0;i<5;i++){
        const focus=exp(-2*(i-4*p)**2),x=200+(i-2)*61*expand;
        const size=has(/dock/)?41+20*focus:41,yy=131-focus*(r==='dock'?31:r==='floating-dock'?22:9);
        if(i!==2)c.globalAlpha=expand;
        if(r==='collab-toolbar')avatar(x,yy,i%4,21+focus*4);
        else{
          box(x-size/2,yy-size/2,size,size,13,color(40+16*focus,1,i*25));
          txt(['✧','⌕','+','♡','✎'][i],x,yy,23+10*focus);
        }
        if(r==='bottom-navigation'&&focus>.5)txt(nav[i%3],x,149,12);
      }
      c.globalAlpha=1;cursor(80+240*p,152);return;
    }
    if(r==='bubble-menu'){
      dot(200,189,26,color(55));txt('+',200,189,30);
      nav.forEach((l,i)=>{const x=200+(i-1)*99*v,yy=189-(i===1?121:83)*v;dot(x,yy,32,color(43,1,i*28));txt(l,x,yy,15)});return;
    }
    if(r==='chapter-rail'){
      for(let i=0;i<12;i++)box(52+25*i,169,21,5,2,i<12*p?color(73):'#fff5');
      art(idx,58+172*p,51,111,87);line(113+172*p,138,113+172*p,178,white,2);return;
    }
    if(r==='mention-deck'){
      surface(80,39,240,174);txt('@  Team',106,65,17,muted,'Arial','left');
      nav.forEach((l,i)=>{avatar(119,104+i*39,i);txt(['Alex','Kai','Sam'][i],173,104+i*39,16)});
      box(95,85+step*39,209,37,12,color(62,.32));return;
    }
    if(has(/sidebar|flowing|staggered|branched/)){
      const flow=r==='flowing-menu',branch=r==='branched-menu',side=r==='sidebar';
      if(side)surface(96,35,208,180);
      if(branch)line(112,54,112,190,muted,2);
      if(flow)box(left,47+step*52,W,54,0,color(55));
      nav.forEach((title,i)=>{
        const focus=exp(-((step-i)**2)*3),x=r==='staggered-menu'?124+92*sin(t*2-i*.37):branch?160+v*i*12:r==='line-sidebar'?121+43*focus:144,yy=72+i*53;
        if(side)box(107,yy-21,186,43,9,color(46,.11+.7*focus));
        if(branch)line(112,yy,x-11,yy,white);
        if(r==='line-sidebar')line(x-44,yy,x-12,yy,color(74),2);
        txt(title,x,yy,flow?35:20,white,'Arial','left');
        if(flow&&focus>.52)art(i,250,yy-20,73,40);
      });return;
    }
    if(r==='sticky-banner'){box(left,51,W,53,1,color(45));txt('New collection  ↗',200,77,18);ghost(77,124+17*p,245,5);return}
    if(has(/card-nav|navigation-menu|navbar-menu|menubar/)){
      surface(38,42,324,52);
      nav.forEach((l,i)=>txt(l,100+100*i,68,16,i===idx?white:muted));
      if(r==='card-nav')for(let i=0;i<3;i++)art(i,41+107*i,103,102,98*v,9);
      else{
        const w=r==='menubar'?122:r==='navbar-menu'?216:275,x=clamp(idx*.5)*(316-w)+43;
        crop(x,99,w,107*v,()=>{
          surface(x,99,w,107);
          if(w>200)art(idx,x+9,108,w-127,88);
          ['Open','Edit','Share'].forEach((l,i)=>txt(l,x+w-62,122+i*30,15));
        },14);
      }return;
    }
    const w=r==='resizable-navbar'?214+109*p:310,yy=r==='floating-navbar'?88+38*p:125;
    if(has(/halo/)){c.shadowColor=color(73);c.shadowBlur=16}
    const pills=has(/pill|gooey|rubber|segmented/);
    box(200-w/2,yy-29,w,58,pills?29:14,'#fff1','#fff3');
    const pos=200+(step-1)*w/3;
    const names=r==='pagination'?['01','02','03']:r==='toggle-group'?['B','I','U']:nav;
    if(has(/tabs/)){
      const band=r==='halo-tabs'?62:r==='tabs-illustration-vercel'?74:r==='animated-tabs'?103:53;
      if(r==='halo-tabs'){
        c.shadowColor=color(65);c.shadowBlur=17;
        const glow=gradient(pos,yy-22,0,48,color(49,.12),color(50,.42),color(65,.86));
        box(pos-45,yy-21,90,45,11,glow,color(75,.83));
        haze(pos,yy+11,44,color(63,.6));
      }
      box(pos-band/2,yy+22,band,3,1,color(77));
    }else if(r==='pill-nav')box(pos-48,yy+21-44*p,96,46*p,20,color(47));
    else{
      const stretch=r==='rubber-segment'?30*abs(sin(PI*step)):0;
      const g=r==='gradient-button-group'?gradient(pos-54,yy,100,0,color(58),color(40,1,67)):color(44);
      box(pos-46-stretch/2,yy-22,92+stretch,44,pills?22:10,g);
      if(r==='gooey-nav')for(let i=0;i<15;i++)dot(pos+62*sin(i*5+2*t),yy+32*cos(i+t),6*rand(i),color(59));
    }
    c.shadowBlur=0;names.forEach((l,i)=>txt(l,200+(i-1)*w/3,yy,17));return;
  }
  if(kind==='tooltip'){
    if(has(/toast|notification/)){
      const x=r==='halo-notification'?85+68*(1-v):68,yy=r==='swipe-toast'?71+116*(1-v):115-41*v;
      if(has(/halo/)){c.shadowColor=color(68);c.shadowBlur=24}
      surface(x,yy,265,72);dot(x+32,yy+36,16,color(52));txt('✓',x+32,yy+36);txt('Saved changes',x+131,yy+35,18);txt('×',x+240,yy+34,19);
      if(has(/swipe/))box(x+9,yy+65,248*p,3,2,color(71));return;
    }
    if(has(/island|notch|eyebrow/)){
      const w=118+162*v,h=r==='dynamic-island'?38+68*v:49;
      box(200-w/2,78,w,h,r==='notch'?11:29,ink,'#fff4');dot(225-w/2,78+h/2,7,color(72));
      txt(r==='neumorph-eyebrow'?'Available':v>.62?'Playing now':'Play',200,78+h/2,15);
      if(r==='dynamic-island')for(let i=0;i<7;i++){const z=9+16*abs(sin(i+t*4));box(160+w/2+3*i,78+h/2-z/2,2,z,2,color(73))}return;
    }
    if(has(/context-menu|dropdown-menu/)){
      const x=r==='context-menu'?min(208,x0):123,yy=r==='context-menu'?min(83,y0):87;
      if(r==='dropdown-menu'){surface(122,37,156,40);txt('Options   ↓',200,57)}
      surface(x,yy,154,126);box(x+6,yy+7+38*step,142,36,8,color(42));
      ['Open','Duplicate','Remove'].forEach((l,i)=>txt(l,x+73,yy+24+38*i,16));
      cursor(x+129,yy+23+38*step);return;
    }
    if(has(/link|hover-card|tooltip-card/)){
      const w=r==='tooltip-card'?152:206,yy=29+41*(1-v);
      surface(200-w/2,yy,w,132);
      if(r==='hover-card'){avatar(151,yy+37,1,22);txt('Kai',203,yy+37,19);ghost(126,yy+78,147,3)}
      else{art(idx,209-w/2,yy+9,w-18,r==='link-preview'?111:83,8);if(r!=='link-preview')txt('View project',200,yy+111,16)}
      txt('Studio ↗',200,201,18);cursor(221+50*p,197);return;
    }
    if(has(/popover/)){
      const w=r==='morphing-popover'?105+149*v:235,h=r==='popover-form'?146:116;
      surface(200-w/2,89-49*v,w,h);
      if(r==='popover-form'){txt('Email',139,112-49*v);box(112,133-49*v,175,36,7,'#fff1','#fff4');txt('Submit ↗',198,206-49*v)}
      else{txt('Edit',200,119-49*v);ghost(224-w/2,151-49*v,w-48,3)}
      txt('+',200,206,26);return;
    }
    const many=has(/warm|animated/),x=many?117+step*83:200,yy=88-29*v;
    if(many)for(let i=0;i<3;i++){if(has(/animated/))avatar(117+i*83,145,i,31);else{surface(88+i*83,116,58,58);txt(['+','✧','♡'][i],117+i*83,145,23)}}
    else{surface(143,124,114,44);txt('Preview',200,146)}
    box(x-63,yy,126,41,r==='speech-bubble'?21:8,white);
    curve(2,(_,i)=>[[x-8,yy+39],[x+(r==='speech-bubble'?22:0),yy+50],[x+8,yy+39]][i],null,0,white);
    txt(many?nav[idx]:'Details',x,yy+21,16,ink);cursor(75+240*p,152);return;
  }
  if(kind==='panel'){
    if(has(/dialog|modal/)){
      art(0,46,35,308,180,14);box(46,35,308,180,14,'rgba(0,0,0,'+(.25+.48*v)+')');
      const alert=has(/alert/),morph=has(/morph/);
      at(200,125+(r==='animated-modal'?76:16)*(1-v),0,()=>{
        const z=.76+.24*v;c.scale(z,z);
        const w=morph?96+134*v:230,h=morph?42+90*v:132;
        box(-w/2,-h/2,w,h,14,white);
        if(w<183){txt('Details',0,0,15,ink);return}
        txt(alert?'Discard changes?':'Project details',-95,-36,18,ink,'Arial','left');
        box(-95,-11,170,6,3,'#c7c2bd');box(-95,2,122,6,3,'#c7c2bd');
        txt('Cancel',-56,37,14,ink);box(4,21,91,31,8,alert?'#a54239':ink);txt(alert?'Discard':'Open',49,37,14);
      });return;
    }
    if(has(/drawer|sheet|side-panel/)){
      art(0,42,29,316,194,14);
      crop(42,29,316,194,()=>{
        const x=r==='sheet'?290-117*v:r==='side-panel'?-66+115*v:43,yy=has(/drawer/)?193-104*v:30;
        const w=has(/drawer/)?314:173;
        surface(x,yy,w,194);box(x+w/2-28,yy+7,56,4,2,'#fff5');txt('Details',x+59,yy+39,19);ghost(x+27,yy+69,w-55,4);
        if(r==='family-drawer')avatar(x+251,yy+41,2,20);
      },14);return;
    }
    if(has(/onboarding|wizard|disclosure|transition/)){
      const w=r==='wizard-expandable'?210+v*100:249;
      surface(200-w/2,28,w,194);art(idx,213-w/2,40,w-26,98,9,1+.28*p);
      txt(r==='onboarding'?'Welcome':r==='intro-disclosure'?'Quick start':nav[idx],200,165,20);
      for(let i=0;i<3;i++)dot(183+17*i,198,4,i===idx?white:'#fff4');return;
    }
    if(r==='accordion'){
      for(let i=0;i<3;i++){
        const yy=35+45*i+(i===0?0:i===1?42*v:42),f=i===0?v:i===1?1-v:0;
        surface(68,yy,264,42+42*f);txt(['Overview','Details','Usage'][i],86,yy+21,16,white,'Arial','left');
        txt(f>.5?'−':'+',309,yy+21,20);if(f>.5)ghost(87,yy+43,181);
      }return;
    }
    const w=r==='morph-surface'?104+161*v:r==='expandable-screen'?166+171*v:242,h=59+(r==='auto-height'?133:89)*v;
    const yy=r==='floating-panel'?42+43*p:125-h/2;
    surface(200-w/2,yy,w,h);txt('Overview',200,yy+27,18);if(h>76)crop(200-w/2,yy,w,h,()=>ghost(224-w/2,yy+55,w-48,5));
    return;
  }
  if(kind==='list'){
    if(r==='stepper'){
      line(81,104,319,104,'#fff4',5);line(81,104,81+238*p,104,color(66),5);
      for(let i=0;i<3;i++){dot(81+i*119,104,23,i<=step?color(52):ink,'#fff4');txt(String(i+1),81+i*119,104)}
      txt(['Start','Configure','Publish'][idx],200,166,21);return;
    }
    if(r==='swipe-row'){
      box(64,94,272,62,14,'#aa4554');txt('Delete',290,125);
      surface(64-p*125,94,272,62);txt('Draft',174-p*125,125);return;
    }
    const vote=has(/vote|voting|poll/),options=vote||r==='questionnaire'?['Design','Product','Research']:['Select files','Style','Export'];
    const poll=['choice-poll','feature-poll','feature-voting','poll-widget','vote-tally'].indexOf(r);
    options.forEach((name,i)=>{
      const focus=clamp(1-abs(2*y-i)),yy=66+56*i+(r==='animated-list'?28*sin(i+t*2):0),x=76+13*focus;
      const value=clamp(.23+.36*focus+.21*sin(t+i+poll));
      surface(x,yy-22,236,45);box(x,yy-22,236*(vote?value:focus),45,11,color(50,.59));
      txt(name,x+18,yy,16,white,'Arial','left');
      txt(vote?(r==='vote-tally'?'↑ ':'')+floor(100*value)+(poll===2?'':'%'):r==='questionnaire'?'○':focus>.5?'✓':String(i+1),x+202,yy,16);
    });return;
  }
  if(kind==='graph'){
    if(r==='agent-gate'){surface(77,56,246,138);txt('Allow access?',200,92,19);box(91+111*p,126,106,45,12,color(44));txt('Deny',144,148);txt('Allow',255,148);return}
    if(has(/chart|analytics|graph/)){
      const path=u=>[55+291*u,135+43*sin(6*u+t)+19*cos(12*u-t)-26*u];
      if(r==='analytics-chart')for(let i=0;i<11;i++){const h=33+80*rand(i+2)+22*sin(a*2+i*.55);box(62+26*i,196-h,18,h,4,color(52+19*sin(t-i*.4)))}
      else{curve(64,path,color(74),4);dot(...path(p),6,white);if(has(/marketing/))txt('+ 38.2%',114,55,24)}
      line(55,200,346,200,muted);return;
    }
    const total={'gateway-endpoint-illustration':2,'gateway-route-illustration':3,'gateway-svg-illustration':5,'agent-relay':4,'circuit-board':12,'fluid-ai-workloads':8,'security-checkpoint':6,'illustration-fluid-rendering':9}[r];
    if(!total)throw Error(r);
    for(let i=0;i<total;i++){
      const q=tau*i/total,x=200+139*cos(q),yy=125+85*sin(q),progress=(t*.53+i*.25)%1;
      const path=u=>[200+(x-200)*u,125+(yy-125)*(r==='circuit-board'?clamp(u*2-1):u)+(has(/fluid/)?17*sin(u*PI)*cos(t+i):0)];
      curve(19,path,color(70,.65),2);dot(...path(progress),4,white);dot(x,yy,12,ink,color(70),1.3);
    }
    haze(200,125,58,color(55,.6));dot(200,125,24,color(48),white);txt(has(/security/)?'✓':'✦',200,125,21);return;
  }
  if(kind==='avatar'){
    for(let i=0;i<4;i++){
      const x=200+(i-1.5)*(39+19*p),yy=125+8*sin(t*2+i);
      if(r==='bot-avatars'){surface(x-24,yy-24,48,48);dot(x-8,yy,4,color(68));dot(x+8,yy,4,color(68))}
      else avatar(x,yy,i,30);
      if(r==='collab-avatar')dot(x+15,yy+23,6,'#72efa9',ink,2);
    }return;
  }
  if(kind==='icon'){
    if(r==='squiggle-arrow'){
      curve(68,u=>[84+220*u,125+24*sin(PI*u)*sin(u*13+t*3)],white,4);
      line(304,125,276,100,white,4);line(304,125,276,150,white,4);return;
    }
    const glyphs={'file-icons':'▧▤▥',hugeicons:'✧☼↻','lucide-icons':'⌕✎♡','status-mark':'○◔✓',
      'svg-shapes':'○△◇','svg-shapes-animated':'♡✦◇','get-started':'✧+↗'}[r];
    for(let i=0;i<3;i++){
      const x=114+i*86,focus=1-clamp(abs(p*2-i));
      at(x,125-14*focus,r==='hugeicons'?tau*focus:sin(t*2+i)*(.15+.24*focus),()=>{
        box(-33,-33,66,66,18,color(30+15*focus),color(65,.4));txt(glyphs[i],0,0,31+7*focus);
      });
    }return;
  }
  throw Error(r);
}
