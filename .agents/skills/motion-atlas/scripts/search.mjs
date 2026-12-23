import {readFile} from 'node:fs/promises';
import {searchResources} from './resource-search.mjs';
const args=process.argv.slice(2), opts={};
for(let i=0;i<args.length;i++){
  if(args[i]==='--help'){
    console.log('node search.mjs --query "需求" [--source rb,mp] [--type background,text] [--exclude id,id] [--limit 20]');
    process.exit(0);
  }
  if(!['--query','--source','--type','--exclude','--limit'].includes(args[i])||!args[i+1]||args[i+1].startsWith('--')){
    console.error('参数无效，使用 --help 查看帮助。');process.exit(1);
  }
  opts[args[i].slice(2)]=args[++i];
}
if(!opts.query){console.error('请提供 --query。');process.exit(1)}
const index=JSON.parse(await readFile(new URL('../references/resources.json',import.meta.url),'utf8'));
const list=s=>new Set((s||'').split(',').filter(Boolean));
const sources=list(opts.source),types=list(opts.type),excluded=list(opts.exclude);
const limit=Math.max(1,Math.min(100,Number.parseInt(opts.limit||'20',10)||20));
const pool=index.items.filter(x=>(!sources.size||sources.has(x.sourceId))&&
  (!types.size||x.types.some(t=>types.has(t)))&&!excluded.has(x.id));
const results=searchResources(pool,opts.query,limit).map(x=>({
  id:x.id,name:x.name,source:x.source,types:x.types,description:x.description,url:x.url,
  previewUrl:x.preview?'http://127.0.0.1:4174/?case='+encodeURIComponent(x.id):null
}));
console.log(JSON.stringify({updatedAt:index.updatedAt,results},null,2));

