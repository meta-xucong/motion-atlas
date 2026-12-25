import {readFile} from 'node:fs/promises';
import {collection} from './originals.mjs';
import {trackSearch} from './board-state.mjs';
import {workbenchRoot,previewIndex,installedKind} from './preview-index.mjs';
import {catalogWithStudies,searchResources,referenceLabels,materialSummary} from './resource-search.mjs';
import {annotatedMaterial} from './motion-profile.mjs';
import {preferenceWeights} from './preferences.mjs';
import {requestedCount} from './interview.mjs';
const args=process.argv.slice(2), opts={};
for(let i=0;i<args.length;i++){
  if(args[i]==='--help'){
    console.log('node search.mjs --query "需求" [--source rb,mp] [--type background,text] [--exclude id,id] [--limit 20]\nnode search.mjs --audit');
    process.exit(0);
  }
  if(args[i]==='--audit'&&args.length===1){opts.audit=true;continue}
  if(!['--query','--source','--type','--exclude','--limit'].includes(args[i])||!args[i+1]||args[i+1].startsWith('--')){
    console.error('参数无效，使用 --help 查看帮助。');process.exit(1);
  }
  opts[args[i].slice(2)]=args[++i];
}
if(!opts.query&&!opts.audit){console.error('请提供 --query。');process.exit(1)}
const index=JSON.parse(await readFile(new URL('../references/resources.json',import.meta.url),'utf8'));
const list=s=>new Set((s||'').split(',').filter(Boolean));
const sources=list(opts.source),types=list(opts.type),excluded=list(opts.exclude);
const limit=Math.max(1,Math.min(100,Number.parseInt(opts.limit||'20',10)||20));
const [local,formats]=await Promise.all([collection(),workbenchRoot().then(previewIndex).catch(()=>({}))]);
if(local.issues.length)console.error('有 '+local.issues.length+' 份本机原创清单未载入。');
if(opts.audit){
  console.log(JSON.stringify({public:materialSummary(index.items),personal:materialSummary(local.items)},null,2));
  process.exit(0);
}
const catalog=catalogWithStudies(index.items).concat(local.items).map(item=>({...item,material:annotatedMaterial(item,formats)}));
const pool=catalog.filter(x=>(!sources.size||sources.has(x.sourceId))&&
  (!types.size||x.types.some(t=>types.has(t)))&&!excluded.has(x.id));
const preferences=await preferenceWeights(catalog);
const results=searchResources(pool,opts.query,requestedCount(opts.query,limit),{preferences}).map(x=>({
  id:x.id,name:x.name,source:x.source,types:x.types,description:x.description,url:x.url,variants:x.variants,access:x.access,examples:x.demos,
  referenceKind:x.referenceKind,
  material:x.material,
  previewNote:formats.notes?.[x.id],
  previewKind:referenceLabels[x.referenceKind]||installedKind(formats,x.id)||(x.original?'本机原创':x.preview?'原创示意':x.sharedStudy===1?'专项示意':x.study?'同类示意':'官网文档'),
  previewUrl:x.preview||x.study?'http://127.0.0.1:4174/?case='+encodeURIComponent(x.id):null
}));
const board=process.env.NODE_TEST_CONTEXT?null:await trackSearch(results).catch(()=>{
  console.error('工作台未更新，检索结果仍可用。请运行 workbench.mjs status。');
});
if(board)for(const item of results)if(item.previewUrl)item.previewUrl=item.previewUrl.replace(':4174/',':'+board.port+'/');
console.log(JSON.stringify({updatedAt:index.updatedAt,workbench:board?.url,results},null,2));

