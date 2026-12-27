import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {actionFor,isRecovery,recoveryPages} from './gestures.mjs';
import {sampleEntries} from './samples.mjs';
import {pairs} from './pairs.mjs';
import {demoAction} from './demo-actions.mjs';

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
// Explicitly reviewed public registry exports. Labs pages embed Sandpack
// editors, while Moving Line links to the general component directory.
const acRegistry=new Map([
  ['ac-moving-line','042912d7feedda3fcabcade4ffea54625b3ce5790b505549e658405ca7cdc856'],
  ['ac-labs-fey-cards','7051e82ca65bf866280a2c0aa613b000f72e5272bae557f205c44f240aee37be'],
  ['ac-labs-gooey-dropdown','4da164ecc5ccab3062d846bf5637f8b9c85530e8a145c54380d9799e20c44f70'],
  ['ac-labs-interface-crafts-cards','e96efcbf7a89017b89c21ca746b042948ede9b665de1431fa53caaaad35172d9'],
  ['ac-labs-svg-path-morphing','797bccda4736edba446b745d25a9468f0afe3c76e686bc1e3f2b37b7588b3976'],
  ['ac-labs-gta-vi-poster','f1d1b188c38e2ce2a2865f5b5db80cbeb2cbdc4d292b3a11d696e2f156934494'],
  ['ac-labs-wispr-flow-text-animation','cbe28ccb030d51947483a4a34f6c21633d6979ed59ac8f3515da379555a59de7']
]);
const cultRegistry=new Map([
  ['cu-security-checkpoint','17dc6ae35cb599208bca73f0b724edfc33877403df0b98fe9ce9c508d02e2e87'],
  ['cu-stripe-bg-guides','3625631dde7920954a71ad88ee10429be9224cda391469a6dc4ecaf43dd04e93'],
  ['cu-halo-toast','cfabd8db7b32ed0c2f5975cc897db8404099d3f225735e3dad4ea22fce4c8a94']
]);
const shadcnRegistry=new Map([
  ['shadcn-skeleton',['skeleton','1ed4d99f9d632d9697a054eefcd19932abd68cef7808407986f6e14da401edf7','3619b91aa2e19e2d2e8bdde23be935ca2a87a9f68c41eda3b0278f73130a132e']],
  ['shadcn-progress',['progress','ca0c7ae4d88b8039a9ee64653569cf8be6a058070d9f719d2294c9d49d56bcab','8783d4491c888ba2263f7803f7fc8e250d93273fc1548b98daf1525f67a470e3']],
  ['shadcn-toast',['toast','495a89e86909ce2e1e06004e315b984979f4245f9712296229c2a4a7aeb9a968']]
]);
export function recipe(item){
  const {sourceId:source,id,url,series,demo,referenceKind}=item;
  if(!Object.hasOwn(sources,source)||!/^[a-z0-9-]+$/.test(id))throw Error('目录 ID 或来源不受支持');
  const u=new URL(url);
  if(u.origin!=='https://'+sources[source]||u.username||u.password)throw Error('请核对官方域名');
  if(id==='au-icons-get-started')return {skip:'安装指南，无独立演示'};
  if(referenceKind==='restricted')return {skip:'需要授权，保留原创示意'};
  if(sampleEntries.has(id)&&id.startsWith(source+'-'))return {...sampleEntries.get(id),view:url,static:referenceKind==='static'};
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
  if(source==='cu'&&cultRegistry.has(id)){
    kind='registry';
    entry=[id.slice(3),cultRegistry.get(id)];
  }
  if(source==='ac'&&acRegistry.has(id)){
    kind='registry';
    entry=[id.replace(/^ac-(?:labs-)?/,''),acRegistry.get(id)];
  }
  if(source==='motion'&&/^[a-z0-9-]+$/.test(demo)&&['examples','components','sections'].includes(series)){
    const route=u.pathname.match(/^\/examples\/(react|js|vue|svelte)-([a-z0-9-]+)$/);
    if(series==='examples'&&route?.[2]!==demo)throw Error('无法匹配演示框架和名称');
    view='https://examples.motion.dev/'+(series==='examples'?route[1]+'/':'ui/'+series+'/')+demo+'?chrome=hidden';
  }
  if(source==='shadcn'&&demos.views[id])view='https://ui.shadcn.com/view/'+demos.views[id];
  if(source==='shadcn'&&shadcnRegistry.has(id)){
    kind='registry';
    entry=shadcnRegistry.get(id);
  }
  if(source==='dnd'){
    const story=u.searchParams.get('path')?.split('/story/')[1];
    if(!story||!/^[a-z0-9-]+$/.test(story))throw Error('无效 Storybook 案例');
    view='https://main--5fc05e08a4a65d0021ae0bf2.chromatic.com/iframe.html?id='+story+'&viewMode=story';
  }
  const pair=kind==='registry'&&id.startsWith(source+'-')&&pairs.get(id);
  if(pair?.registry)entry.push(pair.registry);
  return {kind,entry,view,static:referenceKind==='static',...(pair&&{pair})};
}

export function argumentsFor(argv){
  const parsed={jobs:2,attempts:3};
  for(let k=0;k<argv.length;k++){
    const name=argv[k].slice(2);
    if(!argv[k].startsWith('--'))throw Error('未知参数 '+argv[k]);
    if(['dry-run','audit','refresh','no-capture','help','recovery','interactive'].includes(name))parsed[name]=true;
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
// Keep the four pairs in the same standalone bundles for a full deployment
// and for targeted retries, ahead of large unrelated source queues.
export const installBatch=row=>isRecovery(row.item.id)?0:row.rule.pair?1:2;
export function plan(options,existing={},catalog=items){
  const rows=catalog.filter(x=>(!options.recovery||isRecovery(x.id))&&(!options.interactive||sampleEntries.has(x.id))&&
    (!options.ids||options.ids.has(x.id))&&(!options.sources||options.sources.has(x.sourceId))).map(item=>{
    let rule;
    try{rule=recipe(item)}catch(e){rule={skip:e.message}}
    const previous=existing[item.id];
    const recording=rule.kind!=='page'&&actionFor(item.id);
    const trailer=item.sourceId==='motion'&&item.series==='sections';
    const revision=demoAction(item.id)?7:trailer?6:item.sourceId==='sonner'||recording&&item.id.endsWith('-preview-link-card')?5:recording?4:3;
    const version=hash(JSON.stringify([revision,item.id,item.url,rule,archives[item.sourceId]?.[1]]));
    // A prior --no-capture run has a working component, but no autoplay recording.
    const needsLive=rule.sample||rule.pair;
    const paired=needsLive&&previous?.mode==='reel'&&previous.live?.mode==='native';
    const needsVideo=recording&&!options['no-capture']&&previous?.mode!=='adapted'&&!paired;
    // A component-only run must not replace an already working film.
    const preserve=needsLive&&options['no-capture']&&(previous?.legacy||previous?.intact&&['reel','adapted'].includes(previous.mode));
    const missingLive=needsLive&&previous?.mode!=='native'&&previous?.live?.mode!=='native';
    // Retry the bundled carousel if an earlier player check left only a
    // web recording. Never replace hand-maintained or working native demos.
    const missingCarousel=item.sourceId==='embla'&&previous?.mode==='reel';
    const keep=previous&&(previous.protected||preserve||(!options.refresh&&!missingLive&&!missingCarousel&&!needsVideo&&previous.version===version&&previous.intact));
    const action=options.audit?(previous?'audit':'missing'):keep?'keep':rule.skip?'skip':
      options['no-capture']&&rule.kind==='page'?'skip':rule.kind;
    return {item,rule,version,action,previous};
  });
  if(!rows.length)throw Error('筛选范围为空');
  if(!options.audit)rows.sort((a,b)=>installBatch(a)-installBatch(b));
  if(!options.limit)return rows;
  return rows.filter(r=>!['skip','keep','missing'].includes(r.action)).slice(0,options.limit);
}
export const countBy=(rows,key)=>rows.reduce((counts,row)=>{
  const name=key(row);counts[name]=(counts[name]||0)+1;return counts;
},{});
