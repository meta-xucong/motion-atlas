// A Catmull–Rom spine carries a moving, pleated silk surface. Each knot stores
// (x,y,z) of the centre and (dx,dy,dz) of its selvedge in the camera frame.
const paths = [
  [
    [ .06,1.22, .2,  .17,.07,.05], [.41,.919, .16, .09,.12,.04],
    [.68,.767,.04, .055,.139,-.06], [.81,.583,.00, -.090,.126,-.08],
    [.688,.452,.08, -.142,.135,.05], [.608,.297,.18, -.064,-.036,.18],
    [.76,.161,.21, .116,.136,.06], [.985,.073,.08, .05,.292,-.09],
    [1.29,-.23,-.2, -.092,.23,.09],
  ],
  [
    [ .26,1.28,.08,.18,.02,.11], [.53,.838,.05,.14,.08,.19],
    [.584,.437,-.03,.097,.005,.03], [.785,.188,.08,-.034,.168,-.12],
    [.935,.402,.15,-.116,.08,.04], [.79,.69,.1,-.045,-.139,.17],
    [.576,.569,.04,.114,-.083,.01], [.694,.289,-.07,.12,.117,-.11],
    [1.27,.58,.05,-.04,.29,.25],
  ],
  [
    [ .07,.885,.03,.04,.125,-.04], [.39,.687,.13,.03,.149,.14],
    [.557,.495,.08,.075,.255,-.06], [.653,.315,-.07,.053,.083,.12],
    [.733,.474,.03,-.16,.135,.08], [.817,.675,.06,-.10,.128,-.07],
    [.914,.538,.22,.097,.096,.04], [1.00,.28,.09,.13,.222,.11],
    [1.3,-.12,.04,.19,.07,.05]
  ]
];

function sample(knots, t) {
  let s = t * (knots.length - 1);
  const i = Math.min(knots.length - 2, Math.floor(s));
  s -= i;
  const a = knots[Math.max(0,i-1)], b = knots[i], c = knots[i+1], d = knots[Math.min(knots.length-1,i+2)];
  return b.map((v,j) => v + .5*s*((c[j]-a[j]) + s*((2*a[j]-5*v+4*c[j]-d[j]) + s*(-a[j]+3*v-3*c[j]+d[j]))));
}

const common = '#version 300 es\nprecision highp float;\n';
const vertex = common + `
  layout(location=0) in vec3 i_uv;
  layout(location=1) in vec3 a;
  layout(location=2) in vec3 aw;
  layout(location=3) in vec3 b;
  layout(location=4) in vec3 bw;
  layout(location=5) in vec3 c;
  layout(location=6) in vec3 cw;
  uniform float time, layer, dpr;
  uniform vec3 weights, mouse, pulse;
  uniform vec2 scale, offset;
  out vec3 pos;
  out vec2 uv;
  out float light;

  void main() {
    float t = time * .54;
    bool dust = layer > 1.5;
    float u = i_uv.x;
    float v = i_uv.y * 2. - 1.;
    float seed = i_uv.z;
    vec3 p = a*weights.x + b*weights.y + c*weights.z;
    vec3 w = aw*weights.x + bw*weights.y + cw*weights.z;
    float g = dust ? 0. : layer;
    float f = u * 12. - t;
    p.x += .033*sin(f + v*.8) + .015*sin(u*21.+2.*t) + g*.028*sin(f+4.);
    p.y += .042*cos(1.26*f + v*.63) + .018*sin(24.*u-t*1.31) + g*.046*cos(.66*f);
    p.z += .055*cos(1.3*f + v);
    float tw = .65*sin(13.*u + t) + .43*sin(20.*u - t*.7) + g*.57;
    w.xy += vec2(sin(tw),cos(tw)-.9)*w.z*.62;
    w *= 1. + .16*sin(f+3.) + g*.33;
    float bow = (1.-v*v) * (.047 + .025*cos(f*1.82+v*2.3));
    float crease = .033*sin(5.3*v + 11.*u + sin(18.*u-v) + t)
                 + .016*sin(9.5*v + 13.*u + t*1.3)
                 + .004*sin(24.*v - 10.*u + .72*sin(f * 2.2));
    float fan = weights.z;
    p += w*v;
    p.xy += bow*vec2(sin(f+.5*v),cos(f*.7));
    p.xy += crease*vec2(sin(f+t*.74),cos(f+t*.74))*(.46+fan*.85);
    p.z += crease + .095*sin(v*2.9+u*18.+t) + .011*fan*cos(41.*v+7.*u);
    p.xy += .12 * (p.xy-vec2(.73,.5))*p.z;
    if (dust) {
      float r = .018 + seed*seed*.55;
      p.xy += r*vec2(sin(513.*seed+t*.46+u*4.),cos(211.*seed+t*.64+u*2.));
      p.y += .026*sin(seed*13.+u*6.-2.*t);
    }
    vec2 pt = (p.xy - vec2(.73,.5)) * scale + offset;
    vec2 delta = pt - mouse.xy;
    float force = exp(-dot(delta,delta)*21.)*mouse.z;
    pt += delta * force * (.41+.19*sin(v*4.+t));
    pt += (mouse.xy - vec2(.63,.5)) * vec2(.21,.24) * (p.z+.16) * mouse.z;
    float rad = length((pt-pulse.xy)*vec2(1.23,1.));
    float front = rad - pulse.z*.46;
    float ripple = sin(43.*front)*exp(-front*front*44.-pulse.z*1.35);
    pt += (pt-pulse.xy) * ripple*.32;
    p.z += .042*ripple + .05*force;
    pos = p;
    uv = i_uv.xy;
    light = dust ? (.14 + .86*pow(.5+.5*sin(seed*213.+t*2.3), 3.)) * (.9-seed*.51)
                 : 1. + force*.51 + abs(ripple)*1.6;
    gl_Position = vec4(pt.x*2.-1.,1.-pt.y*2.,0.,1.);
    gl_PointSize = (1.15+1.94*pow(seed,6.))*dpr;
  }
`;
const fragment = common + `
  in vec3 pos;
  in vec2 uv;
  in float light;
  uniform float time, layer;
  uniform vec3 weights;
  out vec4 color;
  float hash(float n){return fract(sin(n*133.18)*4243.3);}
  void main(){
    float u=uv.x, v=uv.y;
    vec3 shade = vec3(1.,.47,.177)*weights.x + vec3(.23,.47,1.)*weights.y + vec3(1.,.132,.074)*weights.z;
    vec3 pearl = vec3(1.,.87,.69)*weights.x + vec3(.72,.96,1.)*weights.y + vec3(1.,.69,.46)*weights.z;
    if (layer>1.5) {
      float m = max(1.-length(gl_PointCoord-.5)*2.,0.);
      color = vec4(m*light*mix(shade,pearl,.57),1.);
      return;
    }
    vec3 norm = normalize(cross(dFdx(pos), dFdy(pos)));
    float t = time*.54;
    float edge = pow(1.-abs(norm.z),2.);
    float spec = abs(dot(norm,normalize(vec3(.34+.24*sin(t),.37,.89))));
    float rim = abs(dot(norm,normalize(vec3(-.63,.58,.46))));
    float face = pow(spec,9.)*.55 + pow(spec,75.)*1.34 + pow(rim,24.)*.9 + edge*1.3;
    float phase = 20.*u-2.1*t + 3.4*v + sin(6.*v + 1.2*t);
    float flow = pow(.5+.5*cos(phase),3.);
    float bands = .57+.43*sin(39.*v + sin(11.*v+u*7.+t)*2.6 + u*8.);
    // Subpixel anti-aliasing keeps the illuminated individual yarns apart.
    float lane = v * (148. + 50.*weights.z) + 1.5*sin(17.*v+5.*u-t*.28);
    float aa = smoothstep(.23,1.6,fwidth(lane));
    float thread = pow(.5+.5*cos(lane*6.283),5.);
    float noise = hash(floor(lane+.5));
    float filament = mix(.35+thread*(.61+2.2*noise*noise) + .41*noise, .89, aa);
    float dazzle = (1.-aa)*pow(noise,12.)*pow(.5+.5*cos(54.*u-4.*t+noise*19.),6.);
    float hem = exp(-min(v,1.-v)*240.);
    float fade = smoothstep(.0,.115,u)*(1.-smoothstep(.89,1.,u));
    float lum = (.071 + .28*face + .22*flow + .11*bands*bands + hem*.53 + dazzle*1.62);
    lum *= (.52 + .48*bands) * (.47+.53*flow) * (.82+.18*sin(88.*v+phase));
    lum *= filament * fade * light * (1.0-layer*.56);
    lum *= .44 + .56*smoothstep(0.,.055,min(v,1.-v));
    vec3 tint = mix(shade,pearl,clamp(.36*face + .35*flow + dazzle*.78,0.,1.));
    color = vec4(tint*lum*1.34,1.);
  }
`;

const screenVertex = common + `
  out vec2 uv;
  void main() {
    uv = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
    gl_Position = vec4(uv*2.-1.,0.,1.);
  }
`;
const finish = common + `
  in vec2 uv;
  uniform sampler2D field;
  uniform vec3 weights;
  out vec4 color;
  void main(){
    vec3 silk = texture(field,uv).rgb;
    vec3 bloom = textureLod(field,uv,2.).rgb*.21 + textureLod(field,uv,4.).rgb*.23 + textureLod(field,uv,6.).rgb*.26;
    vec3 warmth = weights.x*vec3(.084,.046,.021) + weights.y*vec3(.012,.033,.086) + weights.z*vec3(.097,.016,.008);
    float g = fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y));
    vec3 ambient = vec3(.035,.033,.032) + warmth*exp(-4.*length(uv-vec2(.794,.53)));
    vec3 result = silk + bloom + ambient + (g-.5)*.026;
    color = vec4(result,1.);
  }
`;


const dims = (width,height) => {
  const portrait = width <= 660 && height > width;
  return portrait ? [1.43, .69, .70, .318] :
    [Math.max(.96,Math.min(1.08,1.23*height/width)),1,.736,.49];
};

function program(gl, vert, frag) {
  const p=gl.createProgram();
  for (const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const uniforms={};
  for (let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const {name}=gl.getActiveUniform(p,i);
    uniforms[name]=gl.getUniformLocation(p,name);
  }
  return {p,uniforms};
}

function weave(gl) {
  const cloth=program(gl,vertex,fragment), screen=program(gl,screenVertex,finish);
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  const across=96, along=212, specks=2950;
  const size=(along+1)*(across+1);
  const vertices=new Float32Array((size+specks)*21);
  let k=0;
  function vertexData(u,v,seed,knots){
    vertices[k++]=u; vertices[k++]=v; vertices[k++]=seed;
    vertices.set(knots,k);k+=18;
  }
  for (let i=0;i<=along;i++){
    const u=i/along;
    const knots=paths.flatMap(path=>sample(path,u));
    for(let j=0;j<=across;j++) vertexData(u,j/across,0,knots);
  }
  let seed=1497;
  const rand=()=> (seed=(seed*16807)%2147483647)/2147483647;
  for (let i=0;i<specks;i++){
    const u=rand();
    vertexData(u,rand(),rand(),paths.flatMap(path=>sample(path,u)));
  }
  const indices=new Uint16Array(along*across*6);
  k=0;
  for(let i=0;i<along;i++) for(let j=0;j<across;j++) {
    const s=i*(across+1)+j, n=s+across+1;
    indices.set([s,n,s+1,s+1,n,n+1],k); k+=6;
  }
  const array=gl.createBuffer(), index=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,array);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  for(let i=0;i<7;i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,84,i*12);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  const field=gl.createTexture(), fbo=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,field);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.blendFunc(gl.ONE,gl.ONE);
  return {
    resize(w,h){
      gl.viewport(0,0,w,h);
      gl.bindTexture(gl.TEXTURE_2D,field);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,field,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer unavailable');
    },
    draw({time,weights,mouse,pulse,frame,dpr}){
      const un=cloth.uniforms;
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.useProgram(cloth.p);
      gl.bindVertexArray(vao);
      gl.uniform1f(un.time,time);
      gl.uniform1f(un.dpr,dpr);
      gl.uniform3fv(un.weights,weights);
      gl.uniform3fv(un.mouse,mouse);
      gl.uniform3fv(un.pulse,pulse);
      gl.uniform2f(un.scale,frame[0],frame[1]);
      gl.uniform2f(un.offset,frame[2],frame[3]);
      for(let i=0;i<2;i++){
        gl.uniform1f(un.layer,i);
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      }
      gl.uniform1f(un.layer,2);
      gl.drawArrays(gl.POINTS,size,specks);
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.disable(gl.BLEND);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(screen.p);
      gl.uniform3fv(screen.uniforms.weights,weights);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    dispose(){
      gl.deleteTexture(field);gl.deleteFramebuffer(fbo);
      gl.deleteBuffer(array);gl.deleteBuffer(index);gl.deleteVertexArray(vao);
      gl.deleteProgram(cloth.p);gl.deleteProgram(screen.p);
    }
  };
}

// Use the same splines as an animated, lower-cost filament renderer on browsers
// where WebGL is disabled or no longer available.
function threadDrawing(ctx){
  const samples=Array.from({length:105},(_,i)=>paths.map(p=>sample(p,i/104)));
  return {
    resize(){},dispose(){},
    draw({time,weights,mouse,pulse,frame:[sx,sy,x0,y0],dpr}){
      const {width,height}=ctx.canvas;
      ctx.globalCompositeOperation='source-over';
      ctx.fillStyle='#0b0a09';ctx.fillRect(0,0,width,height);
      ctx.globalCompositeOperation='lighter';
      const knots=samples.map(coords=>coords[0].map((_,j)=>coords.reduce((s,row,i)=>s+weights[i]*row[j],0)));
      const base = [[251,159,79],[102,187,255],[255,78,40]];
      const rgb=base[0].map((_,i)=>base.reduce((s,row,j)=>s+weights[j]*row[i],0));
      for (let i=0;i<360;i++){
        const v=i/180-1;
        const glint=.5+.5*Math.sin(v*39+Math.sin(12*v+time)*1.4);
        const hue=rgb.map(c=>Math.round(c+(248-c)*glint*.53));
        ctx.lineWidth=(i%9?.69:4.8)*dpr;
        ctx.strokeStyle='rgba('+hue.join(',')+','+((.08+.42*glint**3)*(i%9?1:.43))+')';
        ctx.beginPath();
        for(let j=0;j<knots.length;j++){
          const [x,y,z,a,b,c]=knots[j];
          const f=j*.116-time*.54, w=.032*Math.sin(j*.12+v*6+time*.53)+.013*Math.cos(v*13-j*.16);
          let px=(x-.73 + a*v + (.046+w)*Math.sin(f+v*.75) + c*.32*Math.cos(f*1.6)*v)*sx+x0;
          let py=(y-.5 + b*v + .046*Math.cos(f*1.26+v*.7) + w*Math.cos(j*.18) + z*.1*Math.cos(f*2.))*sy+y0;
          const dist=(px-mouse[0])**2+(py-mouse[1])**2;
          const f1=mouse[2]*.44*Math.exp(-23*dist);
          const r=Math.hypot(px-pulse[0],py-pulse[1])-pulse[2]*.46;
          const f2=.28*Math.sin(42*r)*Math.exp(-r*r*44-pulse[2]*1.35);
          px+=(px-mouse[0])*f1+(px-pulse[0])*f2;
          py+=(py-mouse[1])*f1+(py-pulse[1])*f2;
          ctx.lineTo(px*width,py*height);
        }
        ctx.stroke();
      }
    }
  };
}

// The controller owns exactly one frame request. No render loop behind a
// dialog, in a background tab, below the fold, or while explicitly paused.
export function mountLoom(host, initial, paused, obscured) {
  const canvas=document.createElement('canvas');
  host.replaceChildren(canvas);
  let renderer;
  try{
    const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'low-power'});
    if(gl) renderer=weave(gl);
  }catch(error){console.warn('Silk renderer unavailable',error);}
  let surface=canvas;
  if (!renderer){
    surface=document.createElement('canvas');
    host.replaceChildren(surface);
    renderer=threadDrawing(surface.getContext('2d'));
  }
  const hero=host.parentElement;
  const unit=n=>[0,1,2].map(i=>Number(i===n));
  const state={time:.32,weights:unit(initial),mouse:[.69,.54,0],pulse:[0,0,9]};
  let target=state.weights, from=target, mix=1, visible=true, raf=0, last=0;
  const aim=[.69,.54,0];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const awake=()=>visible && !obscured && !document.hidden;
  function tick(now){
    raf=0;
    if(!awake()) return;
    const dt=last ? Math.min(.075,(now-last)*.001) : .016;
    last=now;
    if(!paused){
      state.time+=dt;
      state.pulse[2]+=dt;
      for(let i=0;i<3;i++) state.mouse[i]+=(aim[i]-state.mouse[i])*(1-Math.exp(-dt*7.7));
    }
    if(mix<1){
      mix=Math.min(1,mix+dt/1.14);
      const w=mix*mix*(3-2*mix);
      state.weights=from.map((value,i)=>value+(target[i]-value)*w);
    }
    renderer.draw(state);
    if(!paused || mix<1) raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);last=0;
    if(awake()) raf=requestAnimationFrame(tick);
  }
  function resize(){
    const w=host.clientWidth, h=host.clientHeight;
    if(!w||!h) return;
    const dpr=state.dpr=Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(2400000/(w*h)));
    state.frame=dims(w,h);
    surface.width=Math.round(w*dpr);
    surface.height=Math.round(h*dpr);
    renderer.resize(surface.width,surface.height);
    sync();
  }
  function point(e){
    const box=surface.getBoundingClientRect();
    aim[0]=(e.clientX-box.left)/box.width;
    aim[1]=(e.clientY-box.top)/box.height;
    aim[2]=1;
  }
  function pulse(e){
    if(e.target.closest('button,a') || e.button!==0 || paused) return;
    point(e);
    state.pulse=[aim[0],aim[1],0];
  }
  function leave(){aim[2]=0;}
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
  const ro=new ResizeObserver(resize);
  resize();io.observe(host);ro.observe(host);
  const events=new AbortController(), opt={signal:events.signal};
  document.addEventListener('visibilitychange',sync,opt);
  hero.addEventListener('pointermove',point,opt);
  hero.addEventListener('pointerdown',pulse,opt);
  hero.addEventListener('pointerleave',leave,opt);
  hero.addEventListener('pointercancel',leave,opt);
  surface.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    const fallback=document.createElement('canvas');
    host.replaceChildren(fallback);
    surface=fallback;
    renderer=threadDrawing(surface.getContext('2d'));
    resize();
  },opt);
  return {
    update(n,stop,hidden){
      paused=stop; obscured=hidden;
      if(target[n]!==1){
        from=state.weights.slice();target=unit(n);
        if(paused || reduced.matches){state.weights=target;mix=1;} else mix=0;
      }
      if(paused && mix<1){state.weights=target;mix=1;}
      sync();
    },
    destroy(){
      cancelAnimationFrame(raf);io.disconnect();ro.disconnect();events.abort();renderer.dispose();surface.remove();
    }
  };
}

