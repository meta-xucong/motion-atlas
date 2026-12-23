import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AnimatePresence, motion, MotionConfig, useScroll, useTransform, useReducedMotion, useMotionValue, useSpring, useIsPresent} from 'motion/react';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Check, Copy, Menu, Minus, Pause, Play, Plus, RotateCcw, X, Maximize2, Minimize2} from 'lucide-react';
import {Magnetic} from '../vendor/mp/magnetic/magnetic.tsx';
import {TextEffect} from '../vendor/mp/text-effect/text-effect.tsx';
import {mountLoom} from './loom.js';
import './styles.css';

const scenes = ['流金织影','镜海涟漪','赤焰星尘'];
const ease = [.22,1,.36,1];
const projects = [
  {id:'form', zh:'形态研究', en:'FORM STUDIES', kind:'品牌视觉', scope:'视觉识别 / 字体设计 / 书籍装帧',
   alt:'日光下的朱红色布面书封，圆弧形压纹从书脊向外延伸',
   text:'一本讨论几何形态的书，怎样让手指也能读懂？我们将字母 O 的曲线拆成一组同心圆，压进朱红色的布面。光线掠过时，凹下去的部分像翻动的书页一样，一层一层显出来。'},
  {id:'signal',zh:'信号之间',en:'SIGNAL FIELD',kind:'数字体验',scope:'空间概念 / 交互设计 / 动态视觉',
   alt:'两名观众站在暗色展厅里，仰望由蓝色光线构成的波浪',
   text:'让一束光听见脚步。我们为一座黑暗的展厅构想了一片声场，脚步的间隔决定波峰的疏密，观众的位置决定光线的走向。不同的人走进来，便有了不同的合奏。'},
  {id:'matter',zh:'物质漫游',en:'MATTER LAB',kind:'动态影像',scope:'产品造型 / 艺术指导 / 影像创意',
   alt:'琥珀色香水瓶立在火山岩上，金属瓶盖反射暖色光线',
   text:'香气看不见，光却能描出它的轮廓。我们把玻璃、金属和火山岩放在同一束斜光下，让明亮的反射先经过瓶盖，再落进温暖的琥珀色液体，最后停在粗粝的石面上。'}
];
const nav = [['work','精选作品'],['method','创作方法'],['about','关于我们']];
const two = n => String(n).padStart(2,'0');
const asset = id => window.refractImages?.[id] || './'+id+'.webp';

function Brand(){
  return <a href="#top" className="brand" aria-label="折光创意，返回首页">
    <svg viewBox="0 0 40 36" fill="currentColor" aria-hidden="true">
      <path d="M0 33 13 3h7L7 33Zm11 0L24 3h7L18 33Zm11 0 9.5-22L40 33h-7.4l-2.1-6.6L28 33Z"/>
    </svg>
    <span>Refract<sup>®</sup></span><strong>折光创意</strong>
  </a>;
}

function Header({contact}){
  const [menu,setMenu]=useState(false);
  const [solid,setSolid]=useState(window.scrollY>50);
  const toggle=useRef();
  useEffect(()=>{
    function scroll(){setSolid(window.scrollY>50)}
    function keys(e){
      if(e.key==='Escape'&&menu){setMenu(false);toggle.current?.focus()}
    }
    window.addEventListener('scroll',scroll,{passive:true});
    window.addEventListener('keydown',keys);
    return ()=>{window.removeEventListener('scroll',scroll);window.removeEventListener('keydown',keys)};
  },[menu]);
  return <>
    {menu && <div className="scrim" onClick={()=>setMenu(false)} aria-hidden="true"/>}
    <header className={'mast'+(solid||menu?' solid':'')} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) setMenu(false)}}>
      <div className="shell bar" onClick={e=>{if(e.target.closest('a'))setMenu(false)}}>
        <Brand/>
        <button className="hamburger circle" ref={toggle} aria-label={menu?'收起菜单':'展开菜单'} aria-controls="nav" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
        <nav className={menu?'open':''} id="nav" aria-label="主导航">
          {nav.map(([id,word])=><a key={id} href={'#'+id}>{word}</a>)}
        </nav>
        <button className="contact" onClick={()=>{setMenu(false); contact()}}>发起合作 <ArrowUpRight size={17}/></button>
      </div>
    </header>
  </>;
}

function Silk({scene,paused,hidden}){
  const box=useRef(), loom=useRef();
  useEffect(()=>{
    loom.current=mountLoom(box.current,scene,paused,hidden);
    return ()=>loom.current.destroy();
  },[]);
  useEffect(()=>loom.current.update(scene,paused,hidden),[scene,paused,hidden]);
  return <div className="silk" aria-hidden="true" ref={box}/>;
}

function Magnet({children}){
  return useReducedMotion()? <div>{children}</div>:<Magnetic intensity={.22} range={135} springOptions={{stiffness:130,damping:15,mass:.49}}>{children}</Magnetic>;
}

function Hero({open,hidden}){
  const reduced=useReducedMotion();
  const [paused,setPaused]=useState(!!reduced);
  const [scene,setScene]=useState(0);
  const root=useRef(), start=useRef();
  const {scrollYProgress}=useScroll({target:root,offset:['start start','end start']});
  const drift=useTransform(scrollYProgress,[0,.85],[0,98]);
  const dim=useTransform(scrollYProgress,[0,.68],[1,.03]);
  const move=d=>setScene(i=>(i+d+scenes.length)%scenes.length);
  useEffect(()=>{
    const keys=e=>{
      if(hidden || root.current.getBoundingClientRect().bottom<window.innerHeight*.45 ||
         e.metaKey || e.altKey || e.ctrlKey || e.target.closest('nav,header')) return;
      if(e.key==='ArrowRight')move(1);
      if(e.key==='ArrowLeft')move(-1);
    };
    window.addEventListener('keydown',keys);
    return ()=>window.removeEventListener('keydown',keys);
  },[hidden]);
  const gesture=e=>{
    if(!start.current)return;
    const dx=e.changedTouches[0].clientX-start.current.clientX,dy=e.changedTouches[0].clientY-start.current.clientY;
    if(Math.abs(dx)>54 && Math.abs(dx)>Math.abs(dy)*1.7)move(dx<0?1:-1);
    start.current=null;
  };
  return <section ref={root} className={'hero s'+scene+(paused?' still':'')} aria-label="折光创意首页" onTouchStart={e=>{start.current=e.touches.length===1?e.touches[0]:null}} onTouchEnd={gesture}>
    <Silk scene={scene} paused={paused} hidden={hidden}/>
    <div className="shade"/>
    <motion.div className="shell intro" style={reduced?{}:{y:drift,opacity:dim}}>
      <div className="eyebrow enter">Independent Creative Studio</div>
      <h1 aria-label="让创意，折射出光。">{['让创意，','折射出光。'].map((line,j)=>
        <span className="row" key={line} aria-hidden="true">{[...line].map((c,i)=>
          <span key={i} style={{'--delay':(.08+j*.22+i*.061)+'s'}}>{c}</span>)}</span>)}</h1>
      <p className="enter">我们是折光创意，一家专注于品牌视觉、<br className="wide"/>动态影像与数字体验的独立创意工作室。</p>
      <div className="actions enter">
        <Magnet><a href="#work" className="pill">探索作品 <ArrowDown size={18}/></a></Magnet>
        <button className="watch" onClick={()=>open({kind:'reel'})}><span><Play size={14} fill="currentColor"/></span>播放短片</button>
      </div>
    </motion.div>
    <div className="shell footline enter">
      <a href="#work" className="scroll">Scroll<i/></a>
      <div className="controls" role="group" aria-label="光影场景">
        <div className="chapter" aria-live="polite" aria-atomic="true">
          <span className="scene-name"><span className="sr-only">{scenes[scene]}</span><span aria-hidden="true">
            {reduced?scenes[scene]:<TextEffect per="char" as="span" key={scene} preset="slide" speedSegment={1.2}>{scenes[scene]}</TextEffect>}
          </span></span>
          <div className="ticks"><span>{two(scene+1)}</span><i><b style={{transform:'translateX('+scene*100+'%)'}}/></i>03</div>
        </div>
        <button className="circle" aria-label="上一幕" title="上一幕（←）" onClick={()=>move(-1)}><ArrowLeft size={19}/></button>
        <button className="circle" aria-label="下一幕" title="下一幕（→）" onClick={()=>move(1)}><ArrowRight size={19}/></button>
        <button className="circle pause" title={paused?'播放动效':'暂停动效'} aria-label={paused?'播放动效':'暂停动效'} onClick={()=>setPaused(!paused)}>{paused?<Play size={14} fill="currentColor"/>:<Pause size={14} fill="currentColor"/>}</button>
      </div>
    </div>
  </section>
}


function Reveal({children,className='',delay=0}){
  const reduce=useReducedMotion();
  return <motion.div className={className} initial={reduce?false:{opacity:0,y:28}}
    whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.08}}
    transition={{duration:.8,delay,ease}}>{children}</motion.div>
}

function Work({project,index,show}){
  const box=useRef(), reduce=useReducedMotion();
  const {scrollYProgress}=useScroll({target:box,offset:['start end','end start']});
  const y=useTransform(scrollYProgress,[0,1],['-3.25%','3.25%']);
  const x=useMotionValue(0), ty=useMotionValue(0);
  const options={stiffness:340,damping:30,mass:.55};
  const sx=useSpring(x,options),sy=useSpring(ty,options);
  const pointer=e=>{
    const rect=e.currentTarget.getBoundingClientRect();
    x.set(e.clientX-rect.left);ty.set(e.clientY-rect.top);
  };
  return <motion.button ref={box} type="button" className={'piece piece-'+project.id} aria-label={'查看作品 '+project.zh} onClick={show}
    initial={reduce?false:'hidden'} whileInView="shown" variants={{hidden:{opacity:0,y:45},shown:{opacity:1,y:0}}} viewport={{once:true,amount:.08}} transition={{duration:1,delay:index*.09,ease}}>
      <motion.span className="frame" onPointerMove={pointer} onPointerEnter={pointer}
        variants={{hidden:{clipPath:'inset(0 0 100% 0)'},shown:{clipPath:'inset(0 0 0% 0)'}}}
        transition={{duration:1.15,delay:index*.095,ease}}>
        <motion.span className="parallax" style={reduce?{}:{y}}><img src={asset(project.id)} alt={project.alt} loading="lazy"/></motion.span>
        {!reduce && <motion.span className="lens-position" style={{x:sx,y:sy}} aria-hidden="true"><span>查看 <ArrowUpRight size={16}/></span></motion.span>}
      </motion.span>
      <span className="caption"><span><span className="cn">{project.zh}</span><small>{project.en}</small></span><span className="tag">{project.kind}</span><ArrowUpRight size={23}/></span>
  </motion.button>
}

function Works({open}){
  return <section id="work" aria-labelledby="selected" className="works">
    <div className="shell">
      <Reveal className="sectionhead"><div><div className="kicker">Selected Works</div><h2 id="selected">精选作品</h2></div>
        <p>概念项目 <span>/</span> 01 — 03</p>
      </Reveal>
      <div className="collection">
        {projects.map((project,index)=><Work key={project.id} {...{project,index}} show={()=>open({kind:'project',index})}/>)}
      </div>
    </div>
  </section>
}

const process = [
  ['理解与研究','先听品牌的故事，再走进使用场景。把访谈和观察浓缩成一句话，明确这次设计要让谁记住什么。'],
  ['建立视觉语言','从一张纸的触感、一种字的骨架开始，尝试不同的颜色和比例，把选定的方向延伸到屏幕与实物。'],
  ['让体验流动','在原型中编排出现、停顿与转场。用鼠标、触控和键盘逐一体验，直到每个动作都自然地接上下一步。']
];

// Thirty-two sections of one light study, from converging rays to a twist.
// Each ellipse tracks its own depth in the study and interpolates on selection.
function Study({index}){
  const reduced=useReducedMotion();
  return <svg className="study" viewBox="0 0 424 168" aria-hidden="true" fill="none" stroke="currentColor">
    {Array.from({length:32},(_,i)=>{
      const z=i/31, a=z*Math.PI*2;
      const profiles=[
        [64+281*z,84,52-34*Math.sin(a/2),74-54*Math.sin(a/2),-30+60*z],
        [76+254*z,84+22*Math.cos(a),33+17*Math.cos(a),55,118*z-59],
        [70+270*z,84+24*Math.sin(a),22+10*Math.cos(a),56+5*Math.sin(a),90*Math.cos(a+.35)]
      ];
      const [cx,cy,rx,ry,rotate]=profiles[index];
      return <motion.ellipse key={i} initial={false} animate={{cx,cy,rx,ry,rotate}}
        transition={reduced?{duration:0}:{delay:i*.012,duration:.83,ease}} style={{transformOrigin:'center',transformBox:'fill-box'}} opacity={.36+.54*z} strokeWidth=".94"/>
    })}
  </svg>;
}

function Method(){
  const [active,set]=useState(0);
  const [profile,setProfile]=useState(0);
  const reduced=useReducedMotion();
  return <section className="method shell" id="method" aria-labelledby="process-title">
    <Reveal className="method-head">
      <div className="kicker">Our Process</div><h2 id="process-title">创作方法</h2>
      <Study index={profile}/>
    </Reveal>
    <div className="steps">
      {process.map(([title,desc],i)=><Reveal key={title} className="step" delay={i*.09}>
        <h3><button type="button" id={'step'+i} aria-expanded={active===i} aria-controls={'body'+i} onClick={()=>{set(active===i?null:i);setProfile(i)}}>
          <span>{two(i+1)}</span>{title}
          {active===i?<Minus size={22}/>:<Plus size={22}/>}
        </button></h3>
        <motion.div id={'body'+i} aria-hidden={active!==i} role="region" aria-labelledby={'step'+i} className="answer"
          initial={false} animate={{height:active===i?'auto':0,opacity:active===i?1:0}} transition={{duration:reduced?0:.54,ease}}>
          <p>{desc}</p>
        </motion.div>
      </Reveal>)}
    </div>
  </section>
}

function About({contact}){
  const target=useRef();
  const reduce=useReducedMotion();
  const {scrollYProgress}=useScroll({target,offset:['start end','end start']});
  const y=useTransform(scrollYProgress,[0,1],['-9%','9%']);
  return <>
    <section id="about" ref={target} className="about" aria-labelledby="studio-title">
      <motion.img style={reduce?{}:{y}} src={asset('studio')} alt="斜阳穿过长虹玻璃，在工作室的样书和材料上投下光影" loading="lazy"/>
      <div className="shell">
        <Reveal><div className="kicker">The Studio</div><h2 id="studio-title">关于折光</h2>
          <p>折光创意由设计师、影像创作者和创意开发者组成。我们在纸张、镜头与代码之间来回试验，让人们在书页上、屏幕里和展厅中都能一眼认出同一个品牌。</p></Reveal>
      </div>
    </section>
    <section className="closing shell" aria-label="合作邀请">
      <Reveal><div className="kicker">Get in touch</div><h2>一起创造下一个作品。</h2></Reveal>
      <Magnet><button className="pill" onClick={contact}>发起合作 <ArrowUpRight size={19}/></button></Magnet>
    </section>
  </>;
}

function Footer(){
  return <footer className="shell"><span>© Refract Studio <i>/</i> 概念演示</span><a className="back" href="#top">回到顶部 <ArrowUp size={17}/></a></footer>;
}

function CaseStudy({index,open}){
  const p=projects[index], reduce=useReducedMotion();
  const [expanded,expand]=useState(false);
  const slide=d=>open({kind:'project',index:(index+d+projects.length)%projects.length});
  useEffect(()=>{
    const key=e=>{if(!e.altKey&&!e.metaKey&&!e.ctrlKey){
      if(e.key==='ArrowLeft')slide(-1);if(e.key==='ArrowRight')slide(1);
    }};
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[index]);
  return <div className={'case'+(expanded?' uncropped':'')}>
    <button type="button" className={'case-art case-'+p.id} onClick={()=>expand(!expanded)} aria-label={expanded?'返回作品介绍':'查看完整图片'} aria-expanded={expanded}>
      <AnimatePresence initial={false}>
        <motion.img key={p.id} alt={p.alt} src={asset(p.id)} initial={reduce?{opacity:0}:{clipPath:'inset(100% 0 0 0)',scale:1.13}} animate={{opacity:1,clipPath:'inset(0% 0 0 0)',scale:1}} exit={{opacity:0}} transition={{duration:reduce?0:.72,ease}}/>
      </AnimatePresence>
      <span className="circle zoom">{expanded?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</span>
    </button>
    <div className="case-copy">
      <motion.div hidden={expanded} key={index} initial={reduce?false:{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{duration:.64,ease}} aria-live="polite">
        <div className="kicker">{two(index+1)} &nbsp; / &nbsp; {p.en}</div>
        <h2>{p.zh}</h2>
        <p className="scope">{p.scope}</p>
        <p>{p.text}</p>
        <button className="case-contact" onClick={()=>open({kind:'brief',project:p})}>讨论类似项目 <ArrowUpRight size={18}/></button>
      </motion.div>
      <div className="case-switch">
        <button className="circle" aria-label="上一件作品" onClick={()=>slide(-1)}><ArrowLeft size={19}/></button>
        <button onClick={()=>slide(1)}>下一件作品 <ArrowRight size={19}/></button>
      </div>
    </div>
  </div>;
}

function Brief({project}){
  const [draft,setDraft]=useState('');
  const [kind,setKind]=useState(project?.kind||'品牌视觉');
  const [preview,setPreview]=useState(false);
  const [status,setStatus]=useState('');
  const output=useRef(),title=useRef();
  const brief=['折光创意 · 合作简报','项目方向　'+kind,project?'参考作品　'+project.zh:null,'','项目需求',draft.trim()].filter(x=>x!==null).join('\n');
  async function copy(){
    try {
      await navigator.clipboard.writeText(brief);
      setStatus('ok');
    }catch{
      output.current?.select();setStatus('manual');
    }
  }
  function change(value){setStatus('');setPreview(value);title.current?.focus()}
  return <div className="brief">
    <div className="kicker">Project Enquiry</div>
    <h2 tabIndex={-1} ref={title}>{preview?'合作简报':'发起合作'}</h2>
    <p>仅在本页生成简报，内容不会自动发送。</p>
    {preview?<div className="preview enter">
      <textarea aria-label="合作简报内容" ref={output} readOnly rows={8} value={brief}/>
      {status==='manual'&&<p role="status">请使用系统复制功能保存已选中的简报。</p>}
      <div className="brief-actions"><button className="pill" onClick={copy} aria-live="polite">{status==='ok'?<>已复制 <Check size={17}/></>:<>复制简报 <Copy size={17}/></>}</button>
        <button onClick={()=>change(false)}>返回编辑</button></div>
    </div>:<form onSubmit={e=>{e.preventDefault();if(draft.trim())change(true)}}>
      <label htmlFor="kind">项目方向{project&&<small>参考作品 · {project.zh}</small>}</label>
      <select id="kind" value={kind} onChange={e=>setKind(e.target.value)}>{[...projects.map(p=>p.kind),'综合项目','其他'].map(k=><option key={k}>{k}</option>)}</select>
      <label htmlFor="needs">项目需求 <small>{draft.length} / 1200</small></label>
      <textarea id="needs" placeholder="想做什么？希望谁看到？有什么特别的时间要求？" rows={4} value={draft} onChange={e=>setDraft(e.target.value)} required maxLength={1200}/>
      <button type="submit" className="pill" disabled={!draft.trim()}>生成简报 <ArrowRight size={17}/></button>
    </form>}
  </div>
}


// The reel is a seekable 15-second typographic montage. Every visual is
// derived from a single playhead so scrubbing and pausing also freeze wipes.
const duration=15;
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>1-Math.pow(1-clamp(n),4);
function Reel(){
  const [time,seek]=useState(0);
  const [playing,play]=useState(true);
  const present=useIsPresent();
  const reduce=useReducedMotion();
  const ended=time>=duration;
  const toggle=()=>{if(ended)seek(0);play(ended||!playing)};
  useEffect(()=>{
    if(!playing || !present || ended)return;
    let previous,frame;
    function tick(now){
      if(previous!==undefined){
        const elapsed=Math.min(.1,(now-previous)/1000);
        seek(t=>Math.min(duration,t+elapsed));
      }
      previous=now;
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[playing,present,ended]);
  useEffect(()=>{
    const key=e=>{
      if(e.target.matches('input,button'))return;
      if(e.key===' '){e.preventDefault();toggle()}
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        seek(t=>Math.min(duration,Math.max(0,t+(e.key==='ArrowRight'?1:-1))));
      }
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[playing,ended]);
  const index=Math.min(2,Math.floor(time/5));
  const elapsed=time-index*5, project=projects[index];
  const entry=reduce?1:smooth((elapsed-.11)*.86);
  const exit=reduce?1:clamp((5-elapsed)*2.5);
  return <div className="reel">
    <div className="movie" aria-hidden="true" onClick={toggle}>
      {projects.map((p,i)=>{
        const t=clamp((time-i*5)/5);
        const wipe=i===0 || reduce?100:100*smooth(t*5.2);
        const windowStyle=[
          'inset(0 0 0 0)','inset(0 '+(100-wipe)+'% 0 0)','inset('+(100-wipe)+'% 0 0 0)'
        ][i];
        const zoom=t<.52?1.08+(1.12-t)*.46:1+(1-t)*.21;
        return <div key={p.id} className="shot" style={{visibility:time<i*5?'hidden':'visible',clipPath:windowStyle}}>
          <img src={asset(p.id)} style={reduce?{}:{transform:'scale('+zoom+') translate3d('+((i%2?1:-1)*(t-.5)*11)+'%, 0, 0)',transformOrigin:['39% 46%','65% 35%','45% 43%'][i]}} alt=""/>
        </div>;
      })}
      <div className="titles" style={{opacity:Math.min(entry,exit),transform:'translateY('+((1-entry)*55)+'px)'}}>
        <span>{two(index+1)} &nbsp; / &nbsp; {project.zh} · {project.kind}</span>
        <strong>{project.en}</strong>
      </div>
      {ended&&<div className="endmark enter">Refract<sup>®</sup><small>折光创意</small></div>}
    </div>
    <div className="movie-label kicker">Refract &nbsp; / &nbsp; Studio Reel</div>
    <div className="transport">
      <button className="circle" aria-label={ended?'重新播放':playing?'暂停短片':'继续播放'} onClick={toggle}>{ended?<RotateCcw size={18}/>:playing?<Pause size={16} fill="currentColor"/>:<Play size={16} fill="currentColor"/>}</button>
      <span>00:{two(Math.floor(time))}</span>
      <input type="range" min="0" max={duration} step=".1" aria-label="短片进度" aria-valuetext={Math.floor(time)+' 秒，共 15 秒'} value={time} onChange={e=>seek(+e.target.value)} style={{'--played':time/duration*100+'%'}}/>
      <span>00:15</span>
    </div>
  </div>
}

function Overlay({modal,open}){
  const ref=useRef();
  const reduce=useReducedMotion();
  useLayoutEffect(()=>{
    const dialog=ref.current, before=document.documentElement.style.overflow;
    document.documentElement.style.overflow='hidden';
    dialog.showModal();
    return ()=>{dialog.close();document.documentElement.style.overflow=before};
  },[]);
  useLayoutEffect(()=>{
    ref.current.scrollTop=0;
    ref.current.querySelector('.dismiss')?.focus({preventScroll:true});
  },[modal.kind]);
  const close=()=>open(null);
  const title=modal.kind==='project'?('作品详情 · '+projects[modal.index].zh):modal.kind==='reel'?'折光创意作品短片':'发起合作';
  return <motion.dialog ref={ref} className={'overlay dialog-'+modal.kind} aria-label={title}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}
    initial={reduce?false:{opacity:0,y:22}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduce?0:10}} transition={{duration:reduce?0:.26,ease}}>
    <button className="dismiss circle" aria-label="关闭弹窗" onClick={close}><X size={20}/></button>
    {modal.kind==='reel'?<Reel/>:modal.kind==='project'?<CaseStudy index={modal.index} open={open}/>:<Brief project={modal.project}/>}
  </motion.dialog>
}

function App(){
  const [modal,open]=useState(null);
  const contact=()=>open({kind:'brief'});
  return <MotionConfig reducedMotion="user">
    <Header contact={contact}/>
    <main id="top">
      <Hero open={open} hidden={!!modal}/>
      <Works open={open}/>
      <Method/>
      <About contact={contact}/>
    </main>
    <Footer/>
    <AnimatePresence>{modal&&<Overlay key="detail" modal={modal} open={open}/>}</AnimatePresence>
  </MotionConfig>
}
createRoot(document.getElementById('root')).render(<App/>);

