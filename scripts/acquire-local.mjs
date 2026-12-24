import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const local=path.join(root,'.local-motion');
const args=process.argv.slice(2);
const usage='npm run setup:registry -- [--ids rb-blur-text,rb-aurora] [--dry-run]';
if(args.includes('--help')){console.log(usage);process.exit(0)}
if(args.some((x,i)=>x.startsWith('--')&&!['--ids','--dry-run'].includes(x))){throw new Error(usage)}
const at=args.indexOf('--ids');
const selected=at<0?null:new Set((args[at+1]||'').split(',').filter(Boolean));
if(selected?.size===0)throw new Error(usage);
const catalog=JSON.parse(await readFile(path.join(root,'resources.json'),'utf8')).items;
const items=catalog.filter(x=>x.sourceId==='rb' && x.preview && (!selected||selected.has(x.id)));
if(selected && items.length!==selected.size)throw new Error('自动安装目前支持目录中有预览标记的 React Bits 案例。其他来源请按 docs/local-previews.md 配置。');
const componentName=id=>id.slice(3).split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join('');
const urlFor=id=>'https://www.reactbits.dev/r/'+componentName(id)+'-JS-CSS.json';
if(args.includes('--dry-run')){console.log(JSON.stringify(items.map(x=>({id:x.id,registry:urlFor(x.id)})),null,2));process.exit(0)}
try{await access(path.join(local,'entries.jsx'));throw new Error('本地 entries.jsx 已存在。为保留自定义配置，自动安装已停止。请按文档手动合并。')}
catch(e){if(e.code!=='ENOENT')throw e}
await mkdir(local,{recursive:true});
const readRemote=async url=>{
  const res=await fetch(url,{signal:AbortSignal.timeout(25000),redirect:'error'});
  if(!res.ok)throw new Error('HTTP '+res.status);
  return res.json();
};
const installed=[],failed=[],deps={};
function dependency(spec){
  const p=spec.lastIndexOf('@');
  const name=p>0?spec.slice(0,p):spec, version=p>0?spec.slice(p+1):'*';
  if(!/^(@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(name) || !/^[\w.*^~<>=| +\-]+$/.test(version))
    throw new Error('不支持的依赖规格 '+spec);
  return [name,version];
}
async function acquire(item){
  try{
    const registry=await readRemote(urlFor(item.id));
    if(!Array.isArray(registry.files)||!registry.files.length || registry.registryDependencies?.length)
      throw new Error('需要手动解析的注册表依赖');
    const name=componentName(item.id);
    const entry=registry.files.find(f=>path.basename(f.path).toLowerCase()===(name+'.jsx').toLowerCase());
    if(!entry || typeof entry.content!=='string')throw new Error('找不到组件入口');
    const hasDefault=/export\s+default\b/.test(entry.content);
    const hasNamed=new RegExp('export\\s+(?:const|function|class)\\s+'+name+'\\b').test(entry.content);
    if(!hasDefault&&!hasNamed)throw new Error('需要手动适配导出');
    const dependencies=(registry.dependencies||[]).map(dependency);
    const base=path.join(local,'registry',item.id);
    for(const f of registry.files){
      if(typeof f.path!=='string'||typeof f.content!=='string'||path.isAbsolute(f.path)||f.path.split(/[\\/]/).includes('..'))
        throw new Error('无效文件路径');
      const dest=path.resolve(base,f.path);
      if(!dest.startsWith(base+path.sep))throw new Error('文件超出本地目录');
      await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,f.content);
    }
    for(const [pkg,version] of dependencies){
      if(pkg!=='react'&&pkg!=='react-dom'&&!deps[pkg])deps[pkg]=version;
    }
    installed.push({id:item.id,name,category:item.category,entry:path.relative(local,path.join(base,entry.path)).split(path.sep).join('/'),hasDefault,source:urlFor(item.id)});
  }catch(e){failed.push({id:item.id,error:e.message})}
}
for(let i=0;i<items.length;i+=5)await Promise.all(items.slice(i,i+5).map(acquire));
installed.sort((a,b)=>a.id.localeCompare(b.id));
if(!installed.length)throw new Error('没有可安装的案例，请检查网络和官方注册表。');
const imports=installed.map((x,i)=>'import '+(x.hasDefault?'C'+i:'{'+x.name+' as C'+i+'}')+' from '+JSON.stringify('./'+x.entry)+';');
const entries=installed.map((x,i)=>JSON.stringify(x.id)+': () => renderSample(React,C'+i+','+JSON.stringify(x.id)+')');
await writeFile(path.join(local,'entries.jsx'),"import React from 'react';\nimport {renderSample} from '../scripts/react-bits-samples.mjs';\n"+imports.join('\n')+'\nexport const components = {\n'+entries.join(',\n')+'\n};\n');
await writeFile(path.join(local,'components.json'),JSON.stringify(installed,null,2));
await writeFile(path.join(local,'acquisition-report.json'),JSON.stringify({installed:installed.map(x=>x.id),failed},null,2));
await writeFile(path.join(local,'package.json'),JSON.stringify({name:'motion-atlas-local',private:true,type:'module',dependencies:deps},null,2));
const npm=process.env.npm_execpath;
if(!npm)throw new Error('请通过 npm run setup:registry 执行，再运行 npm run build:local。');
execFileSync(process.execPath,[npm,'install','--prefix',local,'--ignore-scripts','--no-audit','--no-fund'],{stdio:'inherit',cwd:root});
console.log('已下载 '+installed.length+' 个官方组件，跳过 '+failed.length+' 个。请运行 npm run build:local。');
