// Original interactive swatches, drawn in the preview's logical CSS pixels.
const tau = Math.PI * 2;
const sample = i => (Math.sin(i*301.77)*29143.7 % 1 + 1) % 1;
const clamp = n => Math.min(1, Math.max(0,n));

function points({ctx,w,h,t,px,py,color,id}) {
  const grid = id==='rb-dot-grid' || id==='rb-grid-scan';
  const m=Math.min(w,h);
  const pitch=Math.max(9,m/15);
  if(grid) {
    const scan=h*((t*.32)%1);
    for(let x=pitch*.5;x<w;x+=pitch) for(let y=pitch*.5;y<h;y+=pitch) {
      const d=Math.hypot(x-w*px,y-h*py);
      if(id==='rb-grid-scan'){
        const focus=Math.exp(-Math.abs(y-scan)/pitch);
        ctx.strokeStyle=color(65,.22+.78*focus);
        ctx.strokeRect(x,y,pitch,pitch);
        ctx.fillStyle=color(65,focus*.6);
        ctx.fillRect(x,y,pitch,pitch);
      }else{
        const radius=(2+2*Math.sin(t*2-d*.02))*Math.exp(-d/m*2);
        ctx.beginPath();
        ctx.arc(x,y,pitch*.12+radius,0,tau);
        ctx.fillStyle=color(65+radius*8,.5+radius*.12);ctx.fill();
      }
    }
    return;
  }
  for(let i=0;i<380;i++){
    const depth=sample(i+201);
    const drift=(t*.04+depth*2)%1;
    const a=i*2.4+drift*.44;
    const r=m*Math.sqrt(sample(i))*drift;
    const snow=id==='rb-pixel-snow';
    const x=snow?sample(i)*w+Math.sin(t+depth*4)*10 : w*(.42+.16*px)+Math.cos(a)*r;
    const y=snow?(h*(sample(i+35)+t*.09*(1+depth)))%h:h*(.42+.16*py)+Math.sin(a)*r*.57;
    const size=1+depth*2;
    ctx.fillStyle=color(72+depth*25,.42+depth*.57,i%80);
    ctx.fillRect(x,y,size,size);
  }
}

function curtains({ctx:c,w,h,t,px,py,id}){
  const soft=id==='rb-soft-aurora',angled=id==='ac-aurora-background';
  c.fillStyle='#04041a';c.fillRect(0,0,w,h);
  c.globalCompositeOperation='lighter';
  const bands=angled?['#3046ee','#47a4ff','#976bff']:['#008ac9','#0ee592','#903cfd'];
  for(let k=0;k<3;k++){
    const phase=t*(.78+k*.16)+2.4*k,offset=(px-.5)*1.5;
    for(let i=0;i<155;i++){
      const u=i/154;
      const wave=Math.sin(6*u+phase+offset)+.55*Math.cos(10*u-t+k);
      const x=angled?w*(-.32+1.64*u+.083*Math.sin(phase+u*3+offset)):u*w;
      const y=h*(.47+.16*wave+.42*(py-.5)+.035*k);
      const a=.55+.44*Math.sin(22*u+phase+wave*1.4);
      const length=angled?h*(1.39+.16*wave):soft?h*.32:h*.85;
      const bottom=angled?h*(1.14+.09*wave+.17*(py-.5)):y+length*.22;
      const g=c.createLinearGradient(x,bottom-length,x,bottom);
      g.addColorStop(0,bands[k]+'00');g.addColorStop(angled?.35:.72,bands[k]);
      g.addColorStop(angled?.55:.79,soft?'#ff8ada':bands[k]);g.addColorStop(1,bands[k]+'00');
      c.fillStyle=g;c.globalAlpha=(angled?.07:.108)*a;
      c.beginPath();c.moveTo(x,bottom);c.lineTo(x+w*.052,bottom);
      const drift=angled?h*(.38+.12*Math.cos(phase+u*2+offset)):.05*h*Math.sin(phase+u*3);
      c.lineTo(x+drift+w*.14,bottom-length);c.lineTo(x+drift,bottom-length);c.fill();
    }
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  if(angled){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';
    c.font='700 '+Math.min(w*.116,h*.2)+'px system-ui';c.shadowColor='#0007';c.shadowBlur=12;
    c.fillText('Aurora',w/2,h/2);
  }
}
function lightThreads({ctx:c,w,h,t,px,py}){
  c.fillStyle='#06071e';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
  for(let k=0;k<3;k++)for(let i=0;i<12;i++){
    const s=i/12,tint=['#44dcff','#654bff','#ff71db'][k];
    c.beginPath();
    for(let j=0;j<=90;j++){
      const x=j/90,d=x-px;
      const y=.5+.23*Math.sin(4*x+t+k*2+s*.79)+.14*Math.cos(6*x+t*.66+k+s*.65)+
        .62*(py-.5)*Math.exp(-d*d*17);
      if(!j)c.moveTo(0,h*y);else c.lineTo(x*w,h*y);
    }
    c.strokeStyle=tint;c.globalAlpha=.16;c.lineWidth=5;c.stroke();
    c.globalAlpha=.76;c.lineWidth=Math.max(.65,h*.004);c.stroke();
  }
}

function sky({ctx,w,h,t,px,py,color,id}) {
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  if(id==='rb-lightning'){
    const jitter=Math.floor(t*7);
    ctx.strokeStyle=color(83);ctx.lineWidth=2;
    ctx.shadowColor=color(54);ctx.shadowBlur=15;
    ctx.beginPath();ctx.moveTo(w*.5,0);
    for(let j=1;j<=45;j++)ctx.lineTo(w*(.5+.08*Math.sin(j*.34)+.08*sample(j+jitter)+.3*(px-.5)),j*h/45);
    ctx.stroke();
  } else if(/beam|rays|lamp/.test(id)) {
    for(let i=0;i<26;i++){
      const offset=.5+.35*Math.cos(i*.55+t*.42);
      const from=id==='rb-light-rays'? .18 : offset;
      const to=id==='ac-lamp'?1-offset:offset+.23*(px-.5)+.1*Math.sin(t+i);
      const stripe=ctx.createLinearGradient(0,0,0,h);
      stripe.addColorStop(0,color(58,.26));stripe.addColorStop(1,color(53,.003));
      ctx.fillStyle=stripe;ctx.beginPath();ctx.moveTo(from*w,0);
      ctx.lineTo(to*w,h);ctx.lineTo(to*w+w*.105,h);ctx.closePath();ctx.fill();
    }
    if(id==='ac-lamp'){
      ctx.fillStyle='#fcf3dc';ctx.font='400 '+Math.min(w/7,h/4)+'px Georgia';
      ctx.textAlign='center';ctx.fillText('Motion',w/2,h*.6);
    }
  } else {
    for(let i=0;i<6;i++){
      const x=w*(i/5+.17*Math.sin(t*.33+i*3)+.13*(px-.5));
      const y=h*(.36+.22*Math.cos(t*.49+i)+.16*(py-.5));
      const glow=ctx.createRadialGradient(x,y,0,x,y,w*(id==='rb-plasma'?.34:.45));
      glow.addColorStop(0,color(49,.72,i*22));glow.addColorStop(.48,color(38,.32,i*30));glow.addColorStop(1,color(25,0));
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    }
  }
  ctx.restore();
}

function controls({ctx,w,h,t,px,py,color,id,click,active}) {
  const m=Math.min(w,h);
  const label=(word,x,y,size,fill='#faf2eb')=>{
    ctx.font='500 '+size+'px Arial';ctx.fillStyle=fill;
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(word,x,y);
  };
  const plate=(x,y,width,height,r,fill)=>{
    ctx.beginPath();ctx.roundRect(x,y,width,height,r);ctx.fillStyle=fill;ctx.fill();
  };
  const center=active ? px : .5+.44*Math.sin(t*1.8);
  const mid=w*.5, base=h*.5;
  if(/number|counter/.test(id)){
    const v=t*.55;
    ctx.save();ctx.beginPath();ctx.rect(0,base-m*.14,w,m*.28);ctx.clip();
    for(const j of [0,1]){
      const value=420+Math.floor(v)+j;
      label(String(value),mid,base+(j-(v%1)**4)*m*.28,m*.26);
    }
    ctx.restore();
  }else if(/tabs|animated-background/.test(id)){
    const size=Math.min(w*.74,390);
    const unit=size/3;
    plate(mid-size/2,base-unit*.31,size,unit*.62,unit*.31,'#ffffff19');
    const index=Math.min(2,Math.floor(clamp(center)*3));
    const left=active?index:1+Math.sin(t*1.8);
    plate(mid-size/2+unit*left+4,base-unit*.31+4,unit-8,unit*.62-8,unit*.31,color(42,.92));
    ['Home','Work','About'].forEach((s,i)=>label(s,mid+unit*(i-1),base,unit*.16));
  }else if(/disclosure|accordion|expandable|dialog/.test(id)){
    const size=Math.min(w*.7,380);
    const k=active?clamp(py*1.5):.5+.5*Math.sin(t*2);
    const ht=m*(.22+.31*k);
    plate(mid-size/2,base-ht/2,size,ht,12,'#f5f2ec');
    label('Motion Atlas',mid,base-ht/2+.11*m,m*.09,'#271c15');
    if(k>.38) label('Explore effects',mid,base+ht/2-.09*m,m*.07,'rgba(90,65,45,'+k+')');
  }else if(id==='rb-click-spark'){
    const p=(t-click<1?t-click:t%2);
    const x=t-click<1?px*w:mid,y=t-click<1?py*h:base;
    label('Click',mid,base,m*.105);
    if(p<1)for(let i=0;i<14;i++){
      const a=tau*i/14, r=m*(.14+.36*p);
      ctx.strokeStyle=color(80,1-p);ctx.lineWidth=2;ctx.beginPath();
      ctx.moveTo(x+r*Math.cos(a),y+r*Math.sin(a));
      ctx.lineTo(x+(r+12)*Math.cos(a),y+(r+12)*Math.sin(a));ctx.stroke();
    }
  }else if(/dock|gooey|thinking-orbs/.test(id)){
    const gooey=id==='ld-liquid-gooey';
    const n=/dock/.test(id)?5:3;
    for(let i=0;i<n;i++){
      const u=(i+.5)/n;
      const focus=Math.exp(-Math.abs(u-center)*10);
      const d=m*(.14+.09*focus);
      const x=mid+(u-.5)*w*(gooey?.23+.14*Math.sin(t*2):.72);
      const y=base-m*.05*focus;
      plate(x-d/2,y-d/2,d,d,d*(n===3?.5:.27),color(51+focus*24,.94,i*19));
      if(n===5)label('0'+(i+1),x,y,d*.35);
    }
  }else{
    const magnet=/magnet/.test(id);
    const x=mid+(magnet?(center-.5)*w*.38:0);
    const y=base+(magnet&&active?(py-.5)*h*.38:0);
    const width=Math.min(w*.58,290), height=Math.min(m*.29,84);
    const radius=/card|border-glow/.test(id)?13:height/2;
    const gradient=ctx.createConicGradient(active?Math.atan2(py-.5,px-.5):t*1.65,x,y);
    gradient.addColorStop(0,'#fff6ea');gradient.addColorStop(.18,color(54));gradient.addColorStop(.62,'#ffffff23');gradient.addColorStop(.93,color(36));
    ctx.save();
    ctx.shadowColor=color(51,.56);ctx.shadowBlur=m*.07;
    plate(x-width/2-2,y-height/2-2,width+4,height+4,radius+2,gradient);
    ctx.restore();
    plate(x-width/2,y-height/2,width,height,radius,magnet?'#f5f2ec':'#151413');
    label(magnet?'Magnetic':'Explore',x,y,height*.32,magnet?'#171411':'#f7f2e8');
  }
}

export function studyFor(id,category) {
  if(/aurora/.test(id))return curtains;
  if(id==='rb-floating-lines')return lightThreads;
  if(/dot-grid|grid-scan|galaxy|pixel-snow/.test(id)) return points;
  if(/lightning|light-rays|beams|lamp|plasma/.test(id)) return sky;
  if(['micro','ai'].includes(category) || /border|glow-effect|expandable/.test(id))return controls;
}
