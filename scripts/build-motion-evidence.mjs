// Optional maintainer task. Export classifications and measurement bands only.
// The local source archive, exact measurements, paths and private media stay local.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)), base=path.join(root,'.local-motion');
const read=file=>{try{return fs.readFileSync(file,'utf8')}catch{return ''}};
const json=f=>JSON.parse(read(path.join(base,f))||'null');
const catalog=JSON.parse(read(path.join(root,'resources.json'))).items;
const listed=new Map((json('components.json')||[]).filter(x=>x.entry).map(x=>[x.id,x.entry]));
const ac=new Map((json('audit23/ac-index.json')?.items||[]).map(row=>[(row.type==='registry:block'?'ac-block-':'ac-')+row.name,row]));
const existing=JSON.parse(read(path.join(root,'motion-evidence.json'))||'{}');
const registries=new Map();
if(process.argv.includes('--ui-registries')){
  const dir=await fetch('https://www.cult-ui.com/r/registry.json',{redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!dir.ok)throw Error('Cult UI registry unavailable');
  const cu=new Map((await dir.json()).items.map(row=>['cu-'+row.name,row]));
  const entries=new Map([...ac,...cu]);
  const queue=catalog.filter(x=>!x.access&&!x.referenceKind&&!listed.has(x.id)&&
    ['registry:ui','registry:component'].includes(entries.get(x.id)?.type)&&/^[a-z0-9-]+$/.test(entries.get(x.id).name));
  await Promise.all(Array.from({length:4},async()=>{
    while(queue.length){
      const x=queue.shift(),key=entries.get(x.id).name;
      const base=x.sourceId==='ac'?'https://ui.aceternity.com/registry/':'https://www.cult-ui.com/r/';
      try{
        const r=await fetch(base+key+'.json',{redirect:'error',signal:AbortSignal.timeout(14000)});
        if(!r.ok)throw Error(String(r.status));
        const row=await r.json();
        if(row.name!==key||!row.files?.length)throw Error('unexpected entry');
        registries.set(x.id,row.files.map(f=>f.content).join('\n'));
      }catch(e){console.warn(x.id,e.message)}
    }
  }));
  console.log('UI registries',registries.size);
}
// Opt-in refresh of the public React Bits JS/CSS registry. Inspect as text only.
if(process.argv.includes('--react-bits')){
  const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
  const names=new Map((json('real/rb-tree.json')?.tree||[]).flatMap(x=>{
    const found=x.path.match(/^public\/r\/(\w+)-JS-CSS\.json$/);
    return found?[[normalize(found[1]),found[1]]]:[];
  }));
  const queue=catalog.filter(x=>x.sourceId==='rb'&&names.has(normalize(x.id.slice(3))));
  await Promise.all(Array.from({length:4},async()=>{
    while(queue.length){
      const x=queue.shift(),key=names.get(normalize(x.id.slice(3)))+'-JS-CSS';
      try{
        const r=await fetch('https://www.reactbits.dev/r/'+key+'.json',{redirect:'error',signal:AbortSignal.timeout(16000)});
        if(!r.ok)throw Error(String(r.status));
        const row=await r.json();
        if(row.name!==key||!row.files?.length)throw Error('unexpected entry');
        registries.set(x.id,row.files.map(f=>f.content).join('\n'));
      }catch(e){console.warn(x.id,e.message)}
    }
  }));
  console.log('React Bits registry',registries.size);
}
const suite=json('real/suite-audit.json'),formats=json('real/public/catalog.json')?.modes;
if(!suite||!formats||!listed.size)throw Error('缺少原始验收档案，保留已有的公开标签。');
const directFiles=x=>{
  if(listed.has(x.id))return listed.get(x.id);
  if(x.sourceId==='magic')return 'real/vendor/magic/registry/magicui/'+x.demo+'.tsx';
  if(x.sourceId==='mp')return 'real/vendor/mp/components/core/'+x.id.slice(3)+'.tsx';
  if(x.sourceId==='au'){
    const part=x.study==='symbol'?(x.series==='hugeicons'?'hugeicons':'icons')+'/'+x.demo:x.id.slice(3).replace('-','/');
    return 'real/vendor/animate/registry/'+part+'/index.tsx';
  }
};
const allowed=/^(?:motion|framer-motion|ogl|gsap|three|@react-three\/(?:drei|fiber)|postprocessing|lucide-react|@hugeicons\/(?:react|core-free-icons)|@tsparticles\/(?:react|slim)|simplex-noise|embla-carousel-react|canvas-confetti|cobe|lenis|react-spring|@react-spring\/web|@radix-ui\/react-[a-z-]+|react-use-measure|animejs|maath|next|react-aria-components)$/;
const result={};
for(const x of catalog){
  const file=directFiles(x),src=file&&read(path.join(base,file))||registries.get(x.id);
  const entry=!src&&existing[x.id]?.registry?{...existing[x.id]}:{};
  if(!src&&!entry.registry&&ac.has(x.id)){
    const deps=(ac.get(x.id).dependencies||[]).map(dep=>dep.replace(/(.)@[^/]*$/,'$1')).filter(d=>allowed.test(d)||['@tsparticles/engine','three-globe'].includes(d));
    if(deps.length)entry.deps=[...new Set(deps)].sort();
    if(deps.some(d=>['three','three-globe','@react-three/fiber','cobe','ogl'].includes(d)))entry.engine='WebGL';
  }
  if(src){
    if(src===registries.get(x.id))entry.registry=true;
    const imports=[...src.matchAll(/(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g)].map(m=>m[1].replace(/^(motion|next)\/.*/,'$1'));
    const packages=[...new Set(imports.filter(x=>allowed.test(x)))].sort();
    const nested=imports.some(s=>/^\.|^@\/(?!lib\/utils)/.test(s)&&!s.endsWith('.css'));
    const engine=/webgl|['"](?:three|ogl|cobe|@react-three\/fiber)['"]|shaderMaterial|GLSL/i.test(src.replace(/data:[^'"\s]+/g,''))?'WebGL':
      /getContext\(['"]2d/.test(src)?'Canvas 2D':/<svg|<motion\.(?:svg|path)/.test(src)?'SVG':
      /(?:motion|framer-motion|gsap)/.test(packages.join(' '))?'DOM':/\banimate-|\banimation:|transition-/.test(src)?'CSS':
      entry.registry&&/className|style=/.test(src)&&!/canvas|shader/i.test(src)?'DOM':null;
    if(engine)entry.engine=engine;
    if(packages.length)entry.deps=packages;
    if(!nested&&engine&&!/['"](?:@tsparticles\/|canvas-confetti|@paper-design\/|pixi\.js)/.test(src))entry.direct=true;
    if(/onPointerMove|onMouseMove|['"](?:mouse|pointer)move['"]/.test(src))entry.pointer=true;
    if(/onTouch|touchstart|touchmove/.test(src))entry.touch=true;
    if(/prefers-reduced-motion|useReducedMotion/.test(src))entry.reduced=true;
  }
  const measured=json('real/ready/'+x.id+'.json')||json('real/metrics/'+x.id+'.json');
  const native=suite[x.id];
  if(!x.referenceKind){
    const clip=measured&&formats[x.id]&&['film','reel','clip','adapted'].includes(formats[x.id]);
    const pct=clip?measured.fullArea??measured.area:native&&native.m===formats[x.id]?native.change/115.92:null;
    if(Number.isFinite(pct)&&pct>0){
      entry.change=pct>=15?3:pct>=2?2:1;
      if(clip&&measured.issues?.some(k=>['blank','small','still','duplicate'].includes(k)))entry.change=1;
    }
  }
  if(Object.keys(entry).length)result[x.id]=entry;
}
if(Object.keys(result).length<1000)throw Error('验收档案不完整，保留已有标签。');
fs.writeFileSync(path.join(root,'motion-evidence.json'),'{\n'+Object.entries(result).map(([id,data])=>'  '+JSON.stringify(id)+': '+JSON.stringify(data)).join(',\n')+'\n}\n');
for(const key of ['engine','deps','direct','change','touch','pointer'])console.log(key,Object.values(result).filter(x=>x[key]).length);
