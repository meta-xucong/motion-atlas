import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {work,here,root,assets,hash} from './plan.mjs';
import {sourceTree,command,download,tools,storeAsset,put,has,retry,parallel,message,mkdir,load} from './storage.mjs';
import {captureProxy} from './capture.mjs';

const read=file=>fs.readFileSync(file,'utf8');
const dir=path.join(tools,'node_modules');
const helper=path.join(here,'helpers.jsx');
const runtime=path.join(here,'frame.jsx');
const localPath=p=>p.split(path.sep).join('/');
const extensions=['','.tsx','.ts','/index.tsx','/index.ts','.jsx','.js'];
// A direct fetch can fail on networks where the browser needs HTTPS_PROXY.
// Retry only pinned, public registry URLs in a disposable, signed-out context.
async function registryBytes(url,attempts,pinned=false){
  const proxy=pinned&&captureProxy();
  return retry(async attempt=>{
    if(!proxy||attempt%2)return download(url,1_000_000);
    const client=await load('playwright-core').request.newContext({proxy});
    try{
      const r=await client.get(url,{timeout:20000,maxRedirects:0});
      if(!r.ok())throw Error('HTTP '+r.status());
      const data=await r.body();
      if(data.length>1_000_000)throw Error('注册表资源过大');
      return data;
    }finally{await client.dispose()}
  },attempts);
}
async function shadcnEntry([name,component,demo],attempts,force){
  const style=name==='toast'?'new-york':'new-york-v4';
  const base=path.join(work,'registry','shadcn','registry',style);
  for(const [slug,checksum] of [[name,component],[name+'-demo',demo]]){
    if(!checksum)continue;
    const cache=path.join(work,'cache','shadcn-'+slug+'.json');
    let data=!force&&has(cache)?fs.readFileSync(cache):null;
    if(!data||hash(data)!==checksum){
      data=await registryBytes('https://ui.shadcn.com/r/styles/'+style+'/'+slug+'.json',attempts,name==='progress');
      if(hash(data)!==checksum)throw Error(slug+' 官方组件版本已变化');
      put(cache,data);
    }
    for(const file of JSON.parse(data).files){
      const relative=file.path.replace('registry/'+style+'/','');
      if(!/^(?:ui|hooks|examples)\/[a-z-]+\.tsx?$/.test(relative))throw Error('未知 shadcn/ui 资源');
      put(path.join(base,relative),file.content);
    }
  }
  const entry=path.join(base,'examples',name+'-demo.tsx');
  if(name==='toast')put(entry,[
    'import {Toaster} from "../ui/toaster";',
    'import {toast} from "../hooks/use-toast";',
    'export default function Demo(){return <><button className="rounded-md bg-primary px-5 py-3 text-white" onClick={()=>toast({title:"Saved",description:"Your draft is ready."})}>Show Toast</button><Toaster/></>}'
  ].join('\n'));
  return [entry,'default'];
}
// The checkpoint finishes during documentation hydration, the toast opens
// outside the stage and the default Stripe sweep takes over one minute.
async function cultEntry([name,checksum],attempts,force){
  const cache=path.join(work,'cache','cu-'+name+'.json');
  let data=!force&&has(cache)?fs.readFileSync(cache):null;
  if(!data||hash(data)!==checksum){
    data=await registryBytes('https://www.cult-ui.com/r/'+name+'.json',attempts,name==='halo-toast');
    if(hash(data)!==checksum)throw Error(name+' 官方组件版本已变化');
    put(cache,data);
  }
  const file=JSON.parse(data).files[0];
  if(file.path!=='registry/default/ui/'+name+'.tsx')throw Error('Cult UI 目录已变化');
  const dest=path.join(work,'registry','cu','components',name+'.tsx');
  put(dest,file.content);
  if(name==='security-checkpoint')return [dest,'SecurityCheckpoint'];
  const entry=path.join(path.dirname(dest),name+'-demo.tsx');
  if(name==='stripe-bg-guides')put(entry,[
    'import {StripeBgGuides} from "./stripe-bg-guides";',
    'export default function Demo(){return <div className="relative w-full h-full"><StripeBgGuides contained columnCount={7} randomize={false} animationDuration={2.2} animationDelay={0.1} glowColor="#635bff" glowSize="26vh" glowOpacity={0.94}/></div>}'
  ].join('\n'));
  else if(name==='halo-toast'){
    // The demo omits the optional custom close button.
    put(path.join(work,'registry','cu','components','ui','button.tsx'),'export const Button="button";');
    put(entry,[
      'import {PolishedToaster,showPolishedToast} from "./halo-toast";',
      'export default function Demo(){return <><button className="bg-black text-white rounded-full px-5 py-3" onClick={()=>showPolishedToast({title:"Project saved",description:"All changes are up to date.",closeButton:false})}>Push toast</button><PolishedToaster/></>}'
    ].join('\n'));
  }else throw Error('未知 Cult UI 组件');
  return [entry,'default'];
}
async function registry(row,attempts,force){
  if(row.item.sourceId==='cu')return cultEntry(row.rule.entry,attempts,force);
  if(row.item.sourceId==='shadcn')return shadcnEntry(row.rule.entry,attempts,force);
  const [name,checksum]=row.rule.entry;
  if(row.item.sourceId==='ac'){
    const file=path.join(work,'cache','ac-'+name+'.json');
    let data=!force&&has(file)?fs.readFileSync(file):null;
    if(!data||hash(data)!==checksum){
      data=await retry(()=>download('https://ui.aceternity.com/registry/'+name+'.json',1_000_000),attempts);
      if(hash(data)!==checksum)throw Error(name+' 官方组件版本已变化');
      put(file,data);
    }
    const dest=path.join(work,'registry','ac','components',name+'.tsx');
    let source=JSON.parse(data).files[0].content;
    // The offline sandbox uses the project's artwork for linked layers.
    if(name==='fey-cards')source=source.replace(/https:\/\/assets\.aceternity\.com\/labs\/([1-5])\.webp/g,
      (_,n)=>'/studio-v2/'+['studio','form','matter','signal'][Number(n)%4]+'.webp');
    if(name==='gta-vi-poster')source=source.replace(/src=\{.[$]\{ASSET_BASE_URL\}\/[$]\{layer.file\}.\}/,
      'src={"/studio-v2/"+["form","signal","matter","studio"][index%4]+".webp"}');
    put(dest,source);
    return [dest,'default'];
  }
  const jsonFile=path.join(work,'cache',name+'.json');
  const url='https://www.reactbits.dev/r/'+name+'-JS-CSS.json';
  if(force||!has(jsonFile)||checksum&&hash(fs.readFileSync(jsonFile))!==checksum){
    const data=checksum?await registryBytes(url,attempts,true):await retry(()=>download(url,4000000),attempts);
    if(checksum&&hash(data)!==checksum)throw Error(name+' 官方组件版本已变化');
    if(!Array.isArray(JSON.parse(data).files))throw Error('官方注册表返回无效');
    put(jsonFile,data);
  }
  const {files}=JSON.parse(read(jsonFile));
  const base=path.join(work,'registry',row.item.id);
  let entry;
  for(const {path:file,content} of files){
    if(typeof content!=='string'||typeof file!=='string'||!/^([\w-]+\/)*[\w.-]+\.(jsx?|css|tsx?)$/.test(file))throw Error('注册表资源需手动适配');
    const dest=path.join(base,file);
    put(dest,content);
    if(path.basename(file)===name+'.jsx')entry=[dest,/export\s+default\b/.test(content)?'default':name];
  }
  if(!entry)throw Error('官方组件入口不匹配');
  return entry;
}
const registryHosts={mp:'motion-primitives.com/c',cu:'www.cult-ui.com/r',ac:'ui.aceternity.com/registry'};
async function sampleRegistry(row,tree,options){
  const source=row.item.sourceId,[slug,digest]=row.rule.entry;
  const dest=path.join(tree,'components',slug+'.tsx');
  if(!options.refresh&&has(dest)&&hash(fs.readFileSync(dest))===digest)return [dest];
  const url='https://'+registryHosts[source]+'/'+slug+'.json';
  const bytes=await retry(()=>download(url,1_000_000),options.attempts);
  const files=JSON.parse(bytes).files;
  if(!Array.isArray(files)||files.length!==1||typeof files[0].content!=='string'||hash(files[0].content)!==digest)
    throw Error(slug+' 官方组件版本已变化，需复核');
  put(dest,files[0].content);
  return [dest];
}
async function theme(source,src,samples){
  const css=read(path.join(here,'frame.css'));
  if(['rb','recharts'].includes(source))return css;
  const paths=src?[path.join(src,'demos'),path.join(src,'registry'),path.join(src,'components')]:[path.join(here,'examples.jsx')];
  if(samples)paths.push(path.join(here,'samples'));
  // Keep upstream animations in the private build without importing a docs site.
  const globalStyle=source==='magic'?read(path.join(src,'styles/globals.css')):'';
  const animations=globalStyle.match(/@theme inline \{[\s\S]*?^\}/m)?.[0]||'';
  // Import just the animation declarations. The docs theme needs variables absent in a sandbox.
  const palette=globalStyle.match(/--color-[1-5]:[^;]+;/g)||[];
  const upstream=animations?'@theme inline {\n'+animations.slice(animations.indexOf('--animate-'))+
    '\n:root{--foreground:#17171a;--background:#fafafa;--radius:.6rem;'+palette.join('')+'}':'';
  const sheet=read(path.join(here,'theme.css'))+'\n'+(upstream||'')+'\n'+paths.map(p=>'@source "'+
    localPath(path.relative(tools,p))+'";').join('\n');
  const output=path.join(tools,source+'-style.css');
  put(path.join(tools,source+'.css'),sheet);
  await command(process.execPath,[path.join(dir,'@tailwindcss/cli/dist/index.mjs'),'-i',source+'.css','-o',output,'--minify'],{cwd:tools});
  return read(output)+'\n'+css+(samples?'\n'+read(path.join(here,'samples/stage.css')):'');
}
function dimensions(row){
  const {id,sourceId:s,series}=row.item;
  if(row.rule.sample){
    if(id==='ac-lamp')return [820,600];
    if(id==='magic-safari')return [800,540];
    if(/tweet-card$/.test(id))return [572,454];
    if(/(button|moving-border|border-(beam|trail)|disclosure|glow-effect|input|label|dialog|orbs|gooey)$/.test(id))return [480,300];
    return [660,410];
  }
  if(id.startsWith('ac-labs-'))return [850,540];
  if(id==='recharts-tiny-line-chart')return [146,90];
  if(id.startsWith('recharts-')&&id.endsWith('-responsive-container'))return [720,486];
  if(id==='magic-kinetic-text')return [730,314];
  if(id==='magic-dot-pattern')return [520,340];
  if(id==='magic-smooth-cursor')return [840,490];
  if(id==='au-primitives-animate-ui-bottom-navigation')return [480,532];
  if(id==='au-primitives-radix-ui-dropdown-menu')return [510,804];
  if(/^au-primitives-.*-(context-menu|dropdown-menu|menubar)$/.test(id))return [480,568];
  if(id.startsWith('au-icon-'))return [288,222];
    if(id==='rb-liquid-ether')return [448,320];
  if(s==='rb')return [670,370];
  // Below the mobile breakpoint Sonner intentionally collapses all three
  // horizontal positions. Render position examples above that breakpoint.
  if(s==='sonner')return /^sonner-(top|bottom)-/.test(id)?[700,412]:[520,340];
  if(s==='tailwind')return [420,285];
  if(s==='recharts')return [830,492];
  if(s==='magic'&&/button|text|badge/.test(id))return [384,250];
  if(series==='backgrounds'||s==='magic')return [780,490];
  return [650,410];
}
function plugins(entries,source,tree){
  const lookup=new Map(entries.map(({row,entry})=>[row.item.id,entry]));
  const samples=entries[0].row.rule.sample;
  const roots=[dir,path.join(root,'node_modules'),here,tree||path.join(work,'registry')];
  return [{name:'atlas-local',setup(b){
    b.onResolve({filter:/^atlas:demos$/},()=>({namespace:'atlas',path:'index'}));
    b.onLoad({filter:/.*/,namespace:'atlas'},()=>({
      contents:'export const demos={'+[...lookup].map(([id,[f,name]])=>
        JSON.stringify(id)+':()=>import('+JSON.stringify(samples?'atlas:sample/'+id:localPath(f))+').then(m=>m['+JSON.stringify(samples?'default':name)+'])').join(',')+'}',resolveDir:here
    }));
    b.onResolve({filter:/^atlas:sample\//},args=>({namespace:'sample',path:args.path.slice(13)}));
    b.onLoad({filter:/.*/,namespace:'sample'},({path:id})=>({
      contents:'import * as C from '+JSON.stringify(localPath(lookup.get(id)[0]))+';\n'+
        'import Sample from "./samples/'+source+'.jsx";\n'+
        'export default function Demo(){return <Sample id={'+JSON.stringify(id)+'} C={C}/>}',
      loader:'jsx',resolveDir:here
    }));
    b.onResolve({filter:/^@recharts\/devtools$/},()=>({path:path.join(here,'charts.jsx')}));
    b.onResolve({filter:/^next-themes$/},()=>({path:helper}));
    b.onResolve({filter:/^atlas:chart-data$/},()=>({path:path.join(dir,'@recharts/devtools/dist/index.js')}));
    b.onResolve({filter:/^(next\/(link|image|navigation)|cn|@\/lib\/utils|@\/hooks\/use-mobile)$/},()=>({path:helper}));
    b.onResolve({filter:/^@\//},({path:p})=>{
      if(!tree)return;
      for(const ext of extensions){
        const dest=path.join(tree,p.slice(2)+ext);
        if(has(dest))return {path:dest};
      }
    });
    // Resolve optional packages from the isolated lockfile before looking up parent projects.
    b.onResolve({filter:/^[a-z@]/},async args=>{
      if(args.pluginData?.insideTools||path.isAbsolute(args.path)||args.importer.startsWith(dir+path.sep))return;
      const name=args.path.split('/').slice(0,args.path.startsWith('@')?2:1).join('/');
      if(!has(path.join(dir,name,'package.json')))return;
      return b.resolve(args.path,{kind:args.kind,resolveDir:tools,pluginData:{insideTools:true}});
    });
    b.onLoad({filter:/.*/,namespace:'file'},args=>{
      const {path:file}=args;
      if(file!==path.join(here,'../react-bits-samples.mjs')&&!roots.some(r=>file.startsWith(r+path.sep)))
        throw Error('禁止从预览目录外导入 '+path.relative(root,file));
      if(tree&&file.startsWith(tree+path.sep)&&/\.tsx?$/.test(file)){
        let code=read(file);
        // The beams normally start after a random 0–10 s wait. Keep their
        // original speed and start at staggered points in the same cycle.
        if(source==='ac'&&path.basename(file)==='background-beams.tsx')
          code=code.replace('delay: Math.random() * 10,','delay: -(index % 12),');
        if(source==='ac'&&path.basename(file)==='wobble-card.tsx')
          code=code.replace('url(/noise.webp)','url(/studio-v2/matter.webp)');
        // The default preview requests an external screenshot API that
        // cannot run in the sandbox. Use the component's own src prop.
        if(source==='au'&&path.basename(file)==='preview-link-card.tsx'){
          code=code.replace('<PreviewLinkCard href={href}', '<PreviewLinkCard src="/studio-v2/matter.webp" href={href}')
            .replaceAll('Animate UI Docs','Studio preview');
        }
        // Use the upstream demo props for small canvases. The sandbox blocks blob workers.
        if(source==='magic'){
          const example=path.basename(file);
          if(example==='confetti-demo.tsx')code=code.replace('<Confetti\n','<Confetti globalOptions={{useWorker:false}}\n');
          if(example==='dot-pattern-with-glow-effect.tsx')code=code.replace('glow={true}','glow={true} width={32} height={32} cr={3}');
          if(example==='dotted-map-demo-3.tsx')code=code.replace(/size: 0\.3/g,'size: 1.25');
          if(example==='animated-grid-pattern-demo.tsx')code=code.replace('maxOpacity={0.1}','maxOpacity={0.36}').replace('duration={3}','duration={1.4}');
          if(example==='warp-background-demo.tsx')code=code.replace('<WarpBackground','<WarpBackground beamDelayMax={0.7} beamDuration={1.6} beamsPerSide={5}');
          if(example==='light-rays-demo.tsx')code=code.replace('<LightRays />','<LightRays speed={5} color="rgba(124,182,255,0.64)" />');
        }
        // The website also demonstrates an unreleased zoom control. Keep the synced charts.
        if(source==='recharts'&&/Synchronized(Area|Line)Chart\.tsx$/.test(file))
          code=code.replace(/^\s*ZoomAndPan,\s*$/gm,'').replace(/<ZoomAndPan\s*\/>/g,'');
        if(source==='recharts'&&file.endsWith('SunburstChartThemeColors.tsx')){
          code="import {RechartsThemeProvider,lightTheme} from 'recharts';\n"+code
            .replace('<SunburstChart ', '<RechartsThemeProvider value={lightTheme}><SunburstChart ')
            .replace('</SunburstChart>','</SunburstChart></RechartsThemeProvider>');
        }
        // Local examples use the repository's own imagery when a remote image is needed.
        code=code.replace(/(['"])(?:\/demos\/[\w./-]+|https:\/\/(?:images\.unsplash\.com|avatar\.vercel\.sh|avatars\.githubusercontent\.com)\/[^'"]+)\1/g,'"/studio-v2/matter.webp"');
        return {contents:code,loader:file.endsWith('.tsx')?'tsx':'ts'};
      }
    });
  }}];
}
// Tree shaking can leave an imported side-effect chunk with no code. Emit a
// valid empty module so integrity checks still reject a truncated cache file.
export function moduleBody(name,contents){
  return name.startsWith('p-chunk-')&&contents.length===0?'export {};\n':contents;
}
async function compile(entries,source,tree,css){
  const result=await build({
    entryPoints:[runtime],bundle:true,splitting:true,format:'esm',platform:'browser',outdir:assets,
    entryNames:'p-entry-[hash]',chunkNames:'p-chunk-[hash]',minify:true,write:false,jsx:'automatic',logLevel:'silent',
    plugins:plugins(entries,source,tree),nodePaths:[dir,path.join(root,'node_modules')],
    alias:{'react-dom/server':path.join(root,'node_modules/react-dom/server.browser.js'),
      ...Object.fromEntries(['react','react-dom','motion','lucide-react','tailwind-merge','clsx'].map(name=>[name,path.join(root,'node_modules',name)]))},
    loader:{'.svg':'dataurl','.webp':'dataurl','.png':'dataurl','.jpg':'dataurl','.woff2':'dataurl'},
    define:{'process.env.NODE_ENV':'"production"'},external:['/studio-v2/*']
  });
  let script;
  const styles=[css];
  for(const file of result.outputFiles){
    const name=path.basename(file.path);
    if(name.endsWith('.css'))styles.push(file.text);
    else{
      if(!/^p-(entry|chunk)-[\w-]+\.js$/.test(name))throw Error('意外构建输出');
      put(path.join(assets,name),moduleBody(name,file.contents));
      if(name.startsWith('p-entry-'))script=name;
    }
  }
  if(!script)throw Error('缺少启动脚本');
  const sheet=storeAsset(styles.join('\n'),'css');
  const page=storeAsset('<!doctype html><meta charset="utf-8"><link rel="stylesheet" crossorigin="anonymous" href="'+sheet+'"><main></main><script type="module" src="'+script+'"></script>','html');
  return entries.map(({row})=>({row,record:{mode:'native',file:page,size:dimensions(row)}}));
}

export async function buildComponents(group,options,problem){
  const source=group[0].item.sourceId,{kind,sample}=group[0].rule;
  const tree=kind==='source'?await sourceTree(source,group.map(row=>row.rule.entry[0]),options):
    sample&&kind==='registry'?path.join(work,'registry','samples',source):
    ['cu','shadcn'].includes(source)?path.join(work,'registry',source):null;
  const entries=[];
  await parallel(group,Math.min(4,options.jobs+1),async row=>{
    try{
      let entry;
      if(kind==='source'){
        const [file,name='default']=row.rule.entry;
        const dest=path.resolve(tree,file);
        if(!dest.startsWith(tree+path.sep)||!has(dest))throw Error('示例路径失效');
        entry=[dest,name];
      }else if(sample)entry=kind==='registry'?await sampleRegistry(row,tree,options):row.rule.entry;
      else if(kind==='registry')entry=await registry(row,options.attempts,options.refresh);
      else entry=[path.join(here,'examples.jsx'),'default'];
      entries.push({row,entry});
    }catch(e){problem(row,message(e),e)}
  });
  entries.sort((a,b)=>a.row.item.id.localeCompare(b.row.item.id));
  if(!entries.length)return [];
  const css=await theme(source,!sample&&source==='ac'?path.join(work,'registry','ac'):tree,sample);
  const output=[];
  // Keep working exports even if one demo requires a framework-specific dependency.
  async function bundle(part){
    if(!part.length)return;
    try{output.push(...await compile(part,source,tree,css))}
    catch(e){
      const files=e.errors?.map(error=>error.location?.file).filter(Boolean)||[];
      const rejected=part.filter(({entry})=>files.some(f=>path.resolve(f)===entry[0]));
      if(rejected.length&&rejected.length<part.length){
        for(const obj of rejected)problem(obj.row,message(e));
        return bundle(part.filter(x=>!rejected.includes(x)));
      }
      if(part.length===1||e.message.includes('禁止从预览目录外')||!e.errors||files.some(file=>path.resolve(file)===runtime)){
        for(const obj of part)problem(obj.row,message(e));return;
      }
      const middle=Math.ceil(part.length/2);
      await bundle(part.slice(0,middle));await bundle(part.slice(middle));
    }
  }
  mkdir(assets);
  await bundle(entries);
  return output;
}
