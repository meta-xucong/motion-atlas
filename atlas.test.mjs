import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {searchResources,userSearchText,types} from './resource-search.mjs';
import {sources} from './ui-kit.js';
import {localInterview} from './interview.mjs';
import {server,localMatch} from './server.mjs';
const json=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
const index=await json('./resources.json');
test('all six sources and unique IDs are present',()=>{
  assert.equal(new Set(index.items.map(x=>x.id)).size,index.items.length);
  assert.equal(new Set(index.items.map(x=>x.sourceId)).size,6);
  for(const x of index.items)assert.ok(new URL(x.url).protocol==='https:');
});
test('filters and option answers are shared with search',()=>{
  const q=userSearchText([{role:'user',content:'品牌官网'},{role:'assistant',options:['React / Next.js','Vue / Nuxt']},{role:'user',content:'2'}]);
  assert.match(q,/Vue/);
  assert.ok(searchResources(index.items,'只看 Motion Primitives 的按钮',20).every(x=>x.sourceId==='mp'));
});
test('interview asks one question then respects direct recommendation',()=>{
  const ask=localInterview([{role:'user',content:'想做点动效'}],index.items,localMatch);
  assert.equal(ask.phase,'ask');assert.ok(ask.question);assert.ok(ask.options.length>=2);
  const rec=localInterview([{role:'user',content:'品牌官网背景，直接推荐'}],index.items,localMatch);
  assert.equal(rec.phase,'recommend');assert.ok(rec.matches.length);
});
test('portable skill matches the web catalog and runs without dependencies',async()=>{
  assert.deepEqual(await json('./.agents/skills/motion-atlas/references/resources.json'),index);
  assert.equal(await readFile(new URL('./.agents/skills/motion-atlas/scripts/resource-search.mjs',import.meta.url),'utf8'),await readFile(new URL('./resource-search.mjs',import.meta.url),'utf8'));
  const p=spawnSync(process.execPath,['.agents/skills/motion-atlas/scripts/search.mjs','--query','背景','--source','mp','--limit','3'],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  const {results}=JSON.parse(p.stdout);assert.ok(results.length>0&&results.length<=3);
  assert.ok(results.every(x=>x.source==='Motion Primitives'));
});
async function serve(t) {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  return 'http://127.0.0.1:'+server.address().port;
}
test('local routes serve the workbench, demo and preview',async t=>{
  const base=await serve(t);
  for(const url of ['/','/resources.json','/chat.js','/chat.css','/style.css','/ui-kit.js',
    '/assets/preview.js','/assets/loom.js','/assets/gallery.js','/assets/studies.js','/assets/results.js',
    '/assets/atlas-song.woff2','/assets/icons.svg','/studio-v2/','/studio-v2/Refract-Studio.html',
    ...['form','signal','matter','studio'].map(image=>'/studio-v2/'+image+'.webp')]){
    const res=await fetch(base+url);
    assert.equal(res.status,200,url);
    assert.ok((await res.arrayBuffer()).byteLength>0,url);
  }
  const res=await fetch(base+'/api/interview',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://example.com'},body:'{}'});
  assert.equal(res.status,403);
});

test('index links return the advertised scope, lead with previews and paginate without repeats',async t=>{
  const base=await serve(t);
  const browse=async transcript=>{
    const res=await fetch(base+'/api/interview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({transcript})});
    assert.equal(res.status,200);
    const page=await res.json();
    assert.equal(page.mode,'browse');
    return page;
  };
  const scopes=[
    ...Object.entries(types).map(([id,[name]])=>[id==='other'?'其他类型':name,x=>x.types.includes(id)]),
    ...sources.map(([id,name])=>[name,x=>x.sourceId===id])
  ];
  for (const [name,predicate] of scopes) {
    const matches=index.items.filter(predicate);
    const page=await browse([{role:'user',content:'浏览全部 '+name}]);
    assert.equal(page.total,matches.length,name);
    const previews=matches.filter(x=>x.preview);
    assert.equal(page.matches.length,Math.min(20,matches.length),name);
    assert.ok(page.matches.every(({id},i)=>(i<previews.length?previews:matches).some(x=>x.id===id)),name);
  }
  let page=await browse([{role:'user',content:'浏览全部案例'}]);
  const seen=new Set();
  while(true) {
    assert.ok(page.matches.length);
    for(const {id} of page.matches){assert.ok(!seen.has(id),id);seen.add(id)}
    assert.equal(seen.size,page.nextOffset);
    if(page.nextOffset>=page.total)break;
    page=await browse([{role:'assistant',mode:page.mode,browseQuery:page.browseQuery,nextOffset:page.nextOffset},
      {role:'user',content:'更多'}]);
  }
  assert.deepEqual(seen,new Set(index.items.map(x=>x.id)));
});

