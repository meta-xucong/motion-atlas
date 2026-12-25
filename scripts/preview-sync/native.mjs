import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
import {work,here,root,assets} from './plan.mjs';
import {sourceTree,command,download,tools,storeAsset,put,has,retry,parallel,message,mkdir} from './storage.mjs';

const read=file=>fs.readFileSync(file,'utf8');
const dir=path.join(tools,'node_modules');
const helper=path.join(here,'helpers.jsx');
const runtime=path.join(here,'frame.jsx');
const localPath=p=>p.split(path.sep).join('/');
const extensions=['','.tsx','.ts','/index.tsx','/index.ts','.jsx','.js'];
async function registry(row,attempts,force){
  const [name]=row.rule.entry;
  const jsonFile=path.join(work,'cache',name+'.json');
  const url='https://www.reactbits.dev/r/'+name+'-JS-CSS.json';
  if(force||!has(jsonFile)){
    const data=await retry(()=>download(url,4000000),attempts);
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
async function theme(source,src){
  const css=read(path.join(here,'frame.css'));
  if(['rb','recharts'].includes(source))return css;
  const paths=src?[path.join(src,'demos'),path.join(src,'registry'),path.join(src,'components')]:[path.join(here,'examples.jsx')];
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
  return read(output)+'\n'+css;
}
function dimensions(row){
  const {id,sourceId:s,series}=row.item;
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
  if(s==='sonner')return [520,340];
  if(s==='tailwind')return [420,285];
  if(s==='recharts')return [830,492];
  if(s==='magic'&&/button|text|badge/.test(id))return [384,250];
  if(series==='backgrounds'||s==='magic')return [780,490];
  return [650,410];
}
function plugins(entries,source,tree){
  const lookup=new Map(entries.map(({row,entry})=>[row.item.id,entry]));
  const roots=[dir,path.join(root,'node_modules'),here,tree||path.join(work,'registry')];
  return [{name:'atlas-local',setup(b){
    b.onResolve({filter:/^atlas:demos$/},()=>({namespace:'atlas',path:'index'}));
    b.onLoad({filter:/.*/,namespace:'atlas'},()=>({
      contents:'export const demos={'+[...lookup].map(([id,[f,name]])=>
        JSON.stringify(id)+':()=>import('+JSON.stringify(localPath(f))+').then(m=>m['+JSON.stringify(name)+'])').join(',')+'}',resolveDir:here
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
        // Use the upstream demo props for small canvases. The sandbox blocks blob workers.
        if(source==='magic'){
          const example=path.basename(file);
          if(example==='confetti-demo.tsx')code=code.replace('<Confetti\n','<Confetti globalOptions={{useWorker:false}}\n');
          if(example==='dot-pattern-with-glow-effect.tsx')code=code.replace('glow={true}','glow={true} width={32} height={32} cr={3}');
          if(example==='dotted-map-demo-3.tsx')code=code.replace(/size: 0\.3/g,'size: 1.25');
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
      put(path.join(assets,name),file.contents);
      if(name.startsWith('p-entry-'))script=name;
    }
  }
  if(!script)throw Error('缺少启动脚本');
  const sheet=storeAsset(styles.join('\n'),'css');
  const page=storeAsset('<!doctype html><meta charset="utf-8"><link rel="stylesheet" crossorigin="anonymous" href="'+sheet+'"><main></main><script type="module" src="'+script+'"></script>','html');
  return entries.map(({row})=>({row,record:{mode:'native',file:page,size:dimensions(row)}}));
}

export async function buildComponents(group,options,problem){
  const source=group[0].item.sourceId,kind=group[0].rule.kind;
  const tree=kind==='source'?await sourceTree(source,group.map(row=>row.rule.entry[0]),options):null;
  const css=await theme(source,tree);
  const entries=[];
  await parallel(group,Math.min(4,options.jobs+1),async row=>{
    try{
      let entry;
      if(tree){
        const [file,name='default']=row.rule.entry;
        const dest=path.resolve(tree,file);
        if(!dest.startsWith(tree+path.sep)||!has(dest))throw Error('示例路径失效');
        entry=[dest,name];
      }else if(kind==='registry')entry=await registry(row,options.attempts,options.refresh);
      else entry=[path.join(here,'examples.jsx'),'default'];
      entries.push({row,entry});
    }catch(e){problem(row,message(e))}
  });
  entries.sort((a,b)=>a.row.item.id.localeCompare(b.row.item.id));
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
