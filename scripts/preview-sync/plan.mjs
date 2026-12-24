import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {actionFor,isRecovery,recoveryPages} from './gestures.mjs';

export const here=path.dirname(fileURLToPath(import.meta.url));
export const root=path.resolve(here,'../..');
export const local=path.join(root,'.local-motion');
export const work=path.join(local,'sync');
export const assets=path.join(work,'assets');
export const hash=data=>createHash('sha256').update(data).digest('hex');
const demos=JSON.parse(readFileSync(path.join(here,'demos.json')));
export const items=JSON.parse(readFileSync(path.join(root,'resources.json'))).items;
export const sources={
  rb:'www.reactbits.dev',ac:'ui.aceternity.com',mp:'motion-primitives.com',cu:'www.cult-ui.com',
  au:'animate-ui.com',ld:'libraries.dev',magic:'magicui.design',motion:'motion.dev',
  shadcn:'ui.shadcn.com',recharts:'recharts.github.io',embla:'www.embla-carousel.com',
  dnd:'examples.dndkit.com',sonner:'sonner.emilkowal.ski',tailwind:'tailwindcss.com'
};
export const archives={
  au:['imskyleen/animate-ui','43ac1f4d356eb0c2fd162a45d0b4e735a948a5fb','apps/v2','63953def260cba222f88059612d0802d64d50c4fd8e25845c4e04c3ff331a6ff'],
  magic:['magicuidesign/magicui','d14087cfba7c74ad9ac8d2bc5a4f161292269578','apps/www','0841361b03c716350a4f97904903a6418ea575e537b947bccec9126d34aa7f48'],
  recharts:['recharts/recharts','03ebfb4e0c1c946111235d28b6cd6ad2f8c131dc','www/src','96920628e6365a18b12c8f46e13b0c19d128a19186ab86c93b983bb5b160f89d']
};
const pascal=slug=>slug.split('-').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join('');
export function recipe(item){
  const {sourceId:source,id,url,series,demo,referenceKind}=item;
  if(!Object.hasOwn(sources,source)||!/^[a-z0-9-]+$/.test(id))throw Error('目录 ID 或来源不受支持');
  const u=new URL(url);
  if(u.origin!=='https://'+sources[source]||u.username||u.password)throw Error('请核对官方域名');
  if(id==='au-icons-get-started')return {skip:'安装指南，无独立演示'};
  if(referenceKind==='restricted')return {skip:'需要授权，保留原创示意'};
  let entry=demos.exports[id],view=url,kind='page';
  // The device demos have real video variants. AvatarCircles is a static illustration.
  if(recoveryPages.has(id))entry=undefined;
  if(source==='au'&&id.startsWith('au-icon-')&&!entry){
    if(!/^[a-z0-9-]+$/.test(demo))throw Error('无效图标名');
    entry=['registry/'+(series==='lucide'?'icons':'hugeicons')+'/'+demo+'/index.tsx',pascal(demo)];
  }
  if(entry)kind='source';
  if(['sonner','embla','tailwind'].includes(source))kind='package';
  if(source==='rb'&&item.preview){
    kind='registry';
    entry=[pascal(id.slice(3))];
  }
  if(source==='motion'&&/^[a-z0-9-]+$/.test(demo)&&['examples','components','sections'].includes(series))
    view='https://examples.motion.dev/'+(series==='examples'?'react/':'ui/'+series+'/')+demo+'?chrome=hidden';
  if(source==='shadcn'&&demos.views[id])view='https://ui.shadcn.com/view/'+demos.views[id];
  if(source==='dnd'){
    const story=u.searchParams.get('path')?.split('/story/')[1];
    if(!story||!/^[a-z0-9-]+$/.test(story))throw Error('无效 Storybook 案例');
    view='https://main--5fc05e08a4a65d0021ae0bf2.chromatic.com/iframe.html?id='+story+'&viewMode=story';
  }
  return {kind,entry,view,static:referenceKind==='static'};
}

export function argumentsFor(argv){
  const parsed={jobs:2,attempts:3};
  for(let k=0;k<argv.length;k++){
    const name=argv[k].slice(2);
    if(!argv[k].startsWith('--'))throw Error('未知参数 '+argv[k]);
    if(['dry-run','audit','refresh','no-capture','help','recovery'].includes(name))parsed[name]=true;
    else if(['sources','ids'].includes(name)){
      const values=(argv[++k]||'').split(',');
      const valid=new Set(items.map(x=>name==='ids'?x.id:x.sourceId));
      for(const value of values)if(!valid.has(value))throw Error('目录中找不到 '+(value||name));
      parsed[name]=new Set(values);
    }else if(['limit','jobs','attempts'].includes(name)){
      const n=Number(argv[++k]);
      if(!Number.isSafeInteger(n)||n<1||n>({jobs:4,attempts:5,limit:100000})[name])throw Error('无效参数 '+name);
      parsed[name]=n;
    }else throw Error('未知参数 --'+name);
  }
  if(parsed.audit&&parsed.refresh)throw Error('验收和刷新不能同时使用');
  return parsed;
}
export function plan(options,existing={},catalog=items){
  const rows=catalog.filter(x=>(!options.recovery||isRecovery(x.id))&&
    (!options.ids||options.ids.has(x.id))&&(!options.sources||options.sources.has(x.sourceId))).map(item=>{
    let rule;
    try{rule=recipe(item)}catch(e){rule={skip:e.message}}
    const previous=existing[item.id];
    const recording=rule.kind!=='page'&&actionFor(item.id);
    const version=hash(JSON.stringify([recording?4:3,item.id,item.url,rule,archives[item.sourceId]?.[1]]));
    // A prior --no-capture run has a working component, but no autoplay recording.
    const needsVideo=recording&&!options['no-capture']&&previous?.mode!=='adapted';
    const keep=previous&&(previous.protected||(!options.refresh&&!needsVideo&&previous.version===version&&previous.intact));
    const action=options.audit?(previous?'audit':'missing'):keep?'keep':rule.skip?'skip':
      options['no-capture']&&rule.kind==='page'?'skip':rule.kind;
    return {item,rule,version,action,previous};
  });
  if(!rows.length)throw Error('筛选范围为空');
  if(!options.audit)rows.sort((a,b)=>Number(isRecovery(b.item.id))-Number(isRecovery(a.item.id)));
  if(!options.limit)return rows;
  return rows.filter(r=>!['skip','keep','missing'].includes(r.action)).slice(0,options.limit);
}
export const countBy=(rows,key)=>rows.reduce((counts,row)=>{
  const name=key(row);counts[name]=(counts[name]||0)+1;return counts;
},{});
