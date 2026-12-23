import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {searchResources,userSearchText} from './resource-search.mjs';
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
test('local routes serve the workbench, demo and preview',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  for(const url of ['/','/resources.json','/assets/preview.js','/studio-v2/','/studio-v2/Refract-Studio.html']){
    const res=await fetch(base+url);assert.equal(res.status,200,url);await res.arrayBuffer();
  }
  const res=await fetch(base+'/api/interview',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://example.com'},body:'{}'});
  assert.equal(res.status,403);
});

