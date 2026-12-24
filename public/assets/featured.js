// Three original, self-running preview scenes. All coordinates are local to the card.
export const featured = ['rb-hyperspeed','ac-vortex','rb-liquid-ether'];
const {sin,cos,abs,max,min,pow,exp}=Math, tau=2*Math.PI;
const frac=x=>x-Math.floor(x);
const random=i=>frac(Math.sin(i*39.347+8.41)*31719.43);
const stars=Array.from({length:1750},(_,i)=>[random(3*i),random(3*i+1),random(3*i+2)]);

function glow(c,x,y,r,color,alpha=1,aspect=1){
  c.save();c.translate(x,y);c.scale(1,aspect);c.globalAlpha*=alpha;
  const wash=c.createRadialGradient(0,0,0,0,0,r);
  wash.addColorStop(0,color);wash.addColorStop(.32,color+'64');wash.addColorStop(1,color+'00');
  c.fillStyle=wash;c.fillRect(-r,-r,2*r,2*r);c.restore();
}
function stroke(c,width,ink,alpha=1){
  c.globalAlpha=alpha;c.lineWidth=width;c.strokeStyle=ink;c.stroke();
}

// A moving camera tracks the bend. Lane lights, poles and the horizon share
// one perspective projection, so the scene stays connected when the speed changes.
function road({ctx:c,w,h,t,px,py,click,held}){
  const m=min(w,h),scale=m/360;
  const burst=held?1:exp(-max(0,t-click)*2.1);
  const horizon=h*(.423+.045*sin(t*.95)+.11*(py-.5));
  const center=w*(.5+.14*sin(t*.87+.9)+.25*(px-.5));
  const vanishing=center+.028*w*cos(t*1.9);
  const curve=.18*w*sin(t*1.18-1.1)+.22*w*(px-.5);
  const width=max(m*1.15,w*.75);
  const roadX=z=>center+(w*.5-center)*z+curve*4*z*(1-z);
  const roadY=z=>horizon+(h-horizon)*z+.054*h*sin(z*5+t*1.1)*sin(Math.PI*z);
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#05030f');sky.addColorStop(.25,'#1e0824');sky.addColorStop(.47,'#951b27');
  sky.addColorStop(.75,'#1d0713');sky.addColorStop(1,'#09050d');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='lighter';
  glow(c,center,horizon,m*.73,'#f62911',.89,.58);
  glow(c,center,horizon,m*.5,'#ff6a18',1,.29);
  glow(c,center,horizon,m*.22,'#fff1aa',.92,.48);
  const fast=t;
  const drawLights=(j,start,end,n,altitude,width,ink,alpha=1)=>{
    c.beginPath();
    for(let k=0;k<=n;k++){
      const z=start+(end-start)*k/n;
      const x=roadX(z)+j*z,y=roadY(z)-altitude*z;
      if(k)c.lineTo(x,y);else c.moveTo(x,y);
    }
    stroke(c,width,ink,alpha);
  };
  for(let i=0;i<345;i++){
    const [a,b,d]=stars[i],f=frac(b+fast*(.23+d*.08));
    const z=.018+f*f;
    const x=vanishing+w*(a-.5)*2.4*z,y=horizon-h*z*(.25+1.16*d);
    const len=.07+.21*d*d+.38*burst;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+(x-vanishing)*len,y+(y-horizon)*len);
    stroke(c,(.35+1.5*d*d)*scale,d>.62?'#ff6b37':'#ffbc94',(.15+.68*f)*d);
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=1;
  // Asphalt and long reflections in the surface.
  c.beginPath();c.moveTo(center,horizon);
  for(let i=0;i<=50;i++){const z=i/50;c.lineTo(roadX(z)-z*width*1.24,roadY(z))}
  for(let i=50;i>=0;i--){const z=i/50;c.lineTo(roadX(z)+z*width*1.24,roadY(z))}
  c.closePath();c.fillStyle='#090310';c.fill();
  c.globalCompositeOperation='lighter';c.lineCap='round';
  for(const side of [-1,1]){
    for(let i=0;i<27;i++){
      const [a,b,r]=stars[10+i+(side+1)*30],q=side*width*(.045+a*.91);
      const tint=side>0?'#ff240c':a>.56?'#7343da':'#ff2847';
      drawLights(q,.001,1,34,0,scale*(2+10*r),tint,.042+.12*b);
    }
    for(const lane of [.024,.28,.55,.85]){
      const j=lane*side*width;
      drawLights(j,.002,1,54,0,1.2*scale,'#ff8150',.32);
      for(let i=0;i<17;i++){
        const z=1/(1+frac(i/17-fast*.53)*20);
        drawLights(j,z*.79,z,7,0,scale*(.5+z*4),'#ffbb7b',.4+z*.44);
      }
    }
    for(let i=0;i<33;i++){
      const z=1/(1+frac(i/33-fast*.25)*42);
      const x=roadX(z)+side*width*1.02*z,y=roadY(z),y2=y-z*h*(.75+.45*stars[i][0]);
      c.beginPath();c.moveTo(x,y);c.lineTo(x+side*z*m*.06,y2);
      stroke(c,scale*(.8+8*z),'#ff320d',.85);stroke(c,scale*(.5+2.7*z),'#fff398',.98);
      glow(c,x+side*z*m*.06,y2,m*z*.14,'#ff4a0c',.7);
    }
    for(let lane=0;lane<4;lane++){
      for(let i=0;i<7;i++){
        const [a,b,d]=stars[90+i+lane*19+(side+1)*53];
        const f=frac(i/7+fast*(.185+lane*.011)*side+.1*a);
        const z=.009+pow(f,2.6)*1.36;
        const end=z*(.38+.42*b)/(1+.84*burst);
        const col=side===1?['#ff2308','#ff740b','#ff163d','#ff3601'][lane]:['#ff1848','#b411ee','#395cff','#ff1693'][lane];
        const j=side*width*(.141+.227*lane+.048*(d-.5));
        for(const offset of [-.055,.055]){
          const q=j+offset*width;
          const ht=(.09+.12*a)*h;
          const line=(.28+z*5)*max(.65,scale);
          drawLights(q,end,z,14,ht*.65,line*7,col,.15);
          drawLights(q,end,z,14,ht,line*3.5,col,.42);
          drawLights(q,end,z,14,ht,line*1.4,col,1);
          drawLights(q,end,z,14,ht,line*.54,'#fff2ce',.92);
        }
      }
    }
  }
  c.globalAlpha=1;glow(c,center,horizon,m*.28,'#ff6a13',.92,.4);
  glow(c,center,horizon,m*(.115+.055*burst),'#fff9a0',1,.66);
  glow(c,center,horizon,m*.65,'#ff9124',.75,.013);
}

// Orbiting particles follow logarithmic arms. Radius changes give near particles
// longer streaks and drag the core gently towards the pointer.
function vortex({ctx:c,w,h,t,px,py,click}){
  const m=min(w,h),pulse=exp(-max(0,t-click)*1.95);
  const x=w*(.5+.05*sin(t*1.1)+.42*(px-.5)),y=h*(.5+.065*cos(t*.91)+.42*(py-.5));
  const tilt=.62+.13*sin(t*1.3);
  c.fillStyle='#010611';c.fillRect(0,0,w,h);
  c.translate(x,y);c.rotate(-.5+.22*cos(t*.89)+.34*(px-.5));
  c.globalCompositeOperation='lighter';
  glow(c,0,0,m*.86,'#084c96',.8,.78);
  glow(c,-.22*m,.08*m,m*.48,'#035a9c',.7,.73);
  glow(c,.24*m,.06*m,m*.57,'#3531be',.66,.68);
  for(let i=0;i<550;i++){
    const [a,b,d]=stars[i],size=(.32+1.13*d)*m/355;
    c.globalAlpha=.14+.65*d*d;c.fillStyle=i%3?'#83cdfc':'#57fbff';
    c.fillRect((a-.5)*w*1.9,(b-.5)*h*1.9,size,size);
  }
  c.scale(1,tilt);
  const spin=t*1.42,inner=m*(.126+.018*cos(t*2)+.042*pulse);
  const angle=(u,j)=>spin+j*2.0944-5.9*Math.log(1+u*4.5)+.17*sin(13*u-t*1.3+2*j);
  const radius=u=>inner+m*(.032+.96*u);
  const colors=['#24ffff','#14b9ff','#5b62ff'];
  for(let j=0;j<3;j++){
    for(let k=0;k<23;k++){
      const [a,b,d]=stars[k+56*j];
      const offset=(a-.5)*.97;
      c.beginPath();
      for(let i=0;i<102;i++){
        const u=.94*pow(i/101,1.65);
        const r=radius(u)+m*.025*sin(u*7+b*9+t*.8);
        const th=angle(u,j)+offset*(.6+u)+.23*cos(10*u+4*a+t);
        const x=cos(th)*r,y=sin(th)*r;
        if(i)c.lineTo(x,y);else c.moveTo(x,y);
      }
      stroke(c,m*(k<6?.045:.00135+ d*.0014),colors[j],k<6?.037:.08);
    }
  }
  // Batch by brightness and colour so hundreds of trails only need a few strokes.
  for(let j=0;j<3;j++)for(let group=0;group<5;group++){
    c.beginPath();
    for(let k=group;k<550;k+=5){
      const [a,b,d]=stars[k+550*j];
      const life=frac(a+t*(.065+.034*b));
      const u=life*life*.97,r=radius(u)*(1+.16*(b-.5))+.36*m*pulse*life;
      const th=angle(u,j)+(.62+u)*(b-.5)+.22*sin(9*u+d*4+t);
      const arc=(.005+.038*d*d+.027*pulse)/(u+.45);
      const r2=r+m*.0022*b;
      c.moveTo(cos(th)*r,sin(th)*r);c.lineTo(cos(th-arc)*r2,sin(th-arc)*r2);
    }
    stroke(c,m/395*(.52+group*.32),group===4?'#baffff':colors[j],.2+group*.116);
  }
  for(let i=0;i<28;i++){
    const r=inner*(1+.8*stars[i][0]),a=spin*1.5+i*tau/28;
    c.beginPath();c.arc(0,0,r,a,a+2.9);
    stroke(c,m*(i%3?.0038:.048),i%2?'#009aff':'#08e6ff',.09);
  }
  c.globalAlpha=1;
  glow(c,-inner*cos(spin),-inner*sin(spin),m*.15,'#4ddfff',.9);
  glow(c,inner*cos(spin),inner*sin(spin),m*.19,'#296eff',.74);
  c.globalCompositeOperation='source-over';
  const shade=c.createRadialGradient(0,0,0,0,0,inner*1.26);
  shade.addColorStop(0,'#01010c');shade.addColorStop(.63,'#050320');shade.addColorStop(.8,'#0d1e50ef');shade.addColorStop(1,'#10085600');
  c.fillStyle=shade;c.fillRect(-inner*1.3,-inner*1.3,inner*2.6,inner*2.6);
  c.globalCompositeOperation='lighter';
  c.beginPath();c.arc(0,0,inner*1.04,0,tau);
  stroke(c,m*.044,'#0a72ff',.25);stroke(c,m*.01,'#11beff',.8);stroke(c,m*.003,'#8efbff',.9);
  c.globalAlpha=1;
}

// A continuous pigment field transported by two eddies. Rather than depending on
// WebGL extensions or textures, the shader evaluates the flow at each pixel.
const pigment=`
precision highp float;
uniform float time;
uniform vec2 size;
uniform vec2 mouse;
uniform float touch;
uniform float pulse;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
vec2 eddy(vec2 p,vec2 center,float amount,float decay){
  vec2 d=p-center;
  return center+rot(amount*exp(-decay*dot(d,d)))*d;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*size)/min(size.x,size.y);
  vec2 uv=p;
  float t=time*.59;
  p=eddy(p,mouse,(touch*3.2+pulse*3.)*sin(t*2.+1.),15.);
  p=eddy(p,vec2(.23*cos(t),.21*sin(t*1.3)),2.1+.83*sin(t*1.6),7.);
  p=eddy(p,vec2(-.3*sin(t*.9),-.26*cos(t*.8)),-2.7+.64*cos(t),6.);
  p=rot(.44*sin(t*.85))*p*2.52;
  vec2 q=p;
  float volume=0.;
  float s=1.;
  for(int i=0;i<6;i++){
    float f=float(i);
    vec2 v=sin(q.yx*1.7+f*1.4+vec2(t,-t)+cos(q.xy+f+t*.5));
    q+=.42*v;
    volume+=s*(sin(q.x+.26*t)+.54*cos(q.y+.87*t));
    p+=.12*v*s;
    q=rot(1.13)*q*1.76;
    s*=.43;
  }
  float v=1.85*p.y+1.04*volume+sin(2.46*p.x+t*.6);
  float u=.65*volume-1.28*p.x+.46*cos(t);
  float bands=.5+.5*cos(3.2*v+u);
  float fine=.5+.5*sin(v*27.+.5*u);
  vec3 velvet=vec3(.018,.003,.065);
  vec3 blue=vec3(.16,.042,1.);
  vec3 pink=vec3(1.,.019,.46);
  vec3 amber=vec3(1.,.35,.043);
  float temp=.5+.5*sin(u*1.73+.42*v+t*.68);
  vec3 base=mix(blue,pink,smoothstep(.05,.72,temp));
  base=mix(base,amber,smoothstep(.68,.99,temp));
  vec3 body=mix(velvet,base,pow(bands,1.68)*.88+.07);
  body+=base*pow(bands,6.)*.21;
  float edge=pow(.5+.5*cos(3.2*v+u-.94),12.);
  body+=mix(vec3(.65,.55,1.),vec3(1.,.86,.49),temp)*edge*(.33+.22*fine);
  body+=vec3(.8,.47,.82)*.095*pow(fine,6.)*bands;
  body+=.018*fract(sin(dot(gl_FragCoord.xy,vec2(22.82,5.73)))*4312.);
  body*=1.12-.47*min(1.,dot(uv,uv));
  gl_FragColor=vec4(body,1.);
}`;
function liquidRenderer(){
  const surface=document.createElement('canvas');
  const gl=surface.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  function compile(type,code){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      gl.deleteShader(shader);return false;
    }
    gl.attachShader(program,shader);gl.deleteShader(shader);
    return true;
  }
  const buffer=gl.createBuffer();
  const uniforms={};
  const dispose=()=>{gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()};
  if(!compile(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')||
      !compile(gl.FRAGMENT_SHADER,pigment)){dispose();return null}
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){dispose();return null}
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'p');
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  for(const id of ['size','time','mouse','touch','pulse'])uniforms[id]=gl.getUniformLocation(program,id);
  return {dispose,paint({ctx:c,t,w,h,px,py,active,click}){
    if(gl.isContextLost())return false;
    const scale=min(devicePixelRatio||1,1.45,Math.sqrt(280000/(w*h)));
    const W=max(1,Math.round(w*scale)),H=max(1,Math.round(h*scale));
    if(surface.width!==W||surface.height!==H){surface.width=W;surface.height=H;gl.viewport(0,0,W,H)}
    gl.uniform1f(uniforms.time,t);gl.uniform2f(uniforms.size,W,H);
    gl.uniform2f(uniforms.mouse,(px-.5)*W/min(W,H),(.5-py)*H/min(W,H));
    gl.uniform1f(uniforms.touch,active?1:0);gl.uniform1f(uniforms.pulse,exp(-2*(t-click)));
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(gl.isContextLost())return false;
    c.drawImage(surface,0,0,w,h);return true;
  }};
}
function fluidRibbons({ctx:c,w,h,t,px,py}){
  c.fillStyle='#100625';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';
  for(let k=0;k<5;k++){
    const ink=['#ff4308','#ae0cff','#4424ff','#ee1256','#ff821d'][k];
    const y=h*(.45+.25*sin(t*1.05+k*2.5)+.35*(py-.5));
    glow(c,w*(.5+.4*cos(t*.6+k*7)),y,w*.57,ink,.6);
    for(let i=0;i<68;i++){
      const a=k*3.2+t*.96+i*.012,r=.4*sin(a);
      c.beginPath();c.moveTo(-.15*w,y+h*r);
      c.bezierCurveTo(w*(.57+.38*cos(a)),h*(-.35+sin(a*1.62)),w*(px-.32*sin(a)),h*(1.3+.31*cos(a)),w*1.25,y-h*.54*cos(a));
      stroke(c,h*(i>60?.002:.014),i>60?'#ffdbc7':ink,.048);
    }
  }
}
export function createFeature(id){
  if(!featured.includes(id))return;
  let shader;
  if(id==='rb-liquid-ether'){
    try{shader=liquidRenderer()}catch{shader=null}
  }
  return {
    paint(state){
      if(id==='rb-hyperspeed')return road(state);
      if(id==='ac-vortex')return vortex(state);
      if(shader){
        try{if(shader.paint(state))return}catch{}
        shader.dispose();shader=null;
      }
      fluidRibbons(state);
    },
    dispose(){shader?.dispose()}
  };
}
