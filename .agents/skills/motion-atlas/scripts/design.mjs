import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {groups,tools} from './design-tools.mjs';
import {designPool,localDesign,toolDetails,stackOf} from './design-engine.mjs';

const args=process.argv.slice(2),opts={};
const help='node scripts/design.mjs --query "项目需求" [--project 目标项目路径] [--group direction|foundation|interaction|quality] [--all]';
function fail(message){console.error(message+'\n'+help);process.exit(1)}
for(let i=0;i<args.length;i++){
  const arg=args[i];
  if(arg==='--help'){console.log(help);process.exit(0)}
  if(arg==='--all'){opts.all=true;continue}
  if(!['--query','--project','--group'].includes(arg)||!args[i+1]||args[i+1].startsWith('--'))fail('参数无效');
  opts[arg.slice(2)]=args[++i];
}
if(opts.group&&!Object.hasOwn(groups,opts.group))fail('分组无效');
if(!opts.all&&!opts.query?.trim()&&!opts.group)fail('请提供设计需求或指定 --all。');
const env={node:process.versions.node,stack:'unknown',declared:[]};
if(opts.project){
  const dir=path.resolve(opts.project);
  let data;
  try{data=JSON.parse((await readFile(path.join(dir,'package.json'),'utf8')).replace(/^\uFEFF/,''))}
  catch(error){
    if(error.code!=='ENOENT')fail('无法解析指定项目的 package.json。');
    try{await readFile(path.join(dir,'index.html'),'utf8');env.stack='原生 HTML'}
    catch{fail('指定目录缺少 package.json 或 index.html，无法确定项目环境。')}
  }
  if(data){
    const deps={...data.dependencies,...data.devDependencies,...data.peerDependencies};
    const frameworks=['next','nuxt','vue','@angular/core','svelte','solid-js','astro','react'].filter(k=>Object.hasOwn(deps,k));
    env.stack=frameworks[0]||'unknown';
    env.declared=Object.keys(deps).filter(k=>frameworks.includes(k)||tools.some(t=>t.pkg===k)||
      /^(?:@fontsource(?:-variable)?\/|@dnd-kit\/|@storybook\/|@axe-core\/|lucide(?:-|$)|embla-carousel|framer-motion$|playwright$)/.test(k));
    env.note='只读取清单中的已声明名称，需在目标项目核对实际安装、锁文件及版本。';
  }
}
const query=opts.query||'';
const context=(stackOf(query)==='unknown'&&env.stack!=='unknown'?env.stack+' ':'')+query;
const directory=opts.all||!query;
const pool=designPool(context,{directory,group:opts.group});
const plan=localDesign(context,pool,directory?'browse':'local');
const results=toolDetails(plan.toolMatches).map(({id,name,url,license,licenseUrl,role,stage,group,reason,caution,pkg,stack})=>{
  const hidePackage=pool.noDeps||group==='direction'||(pool.stack!=='react'&&['dnd','lucide'].includes(id));
  const examplePackage=hidePackage?undefined:pkg;
  return {id,name,stage,role,reason,caution,stack,url,license,licenseUrl,examplePackage};
});
console.log(JSON.stringify({environment:env,mode:directory?'directory':'suggestions',direction:directory?undefined:plan.summary,
  results,skipped:pool.skipped.map(m=>({name:tools.find(t=>t.id===m.id)?.name,reason:m.reason})),checks:plan.checks},null,2));
