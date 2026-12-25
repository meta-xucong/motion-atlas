import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {audit} from './scripts/scene-audit.mjs';
import {catalogWithStudies,searchResources} from './resource-search.mjs';
import {visiblyChanged} from './public/assets/preview-health.js';
import {createHandoff} from './handoff.mjs';
import {collect,collection,reviewKey} from './.agents/skills/motion-atlas/scripts/originals.mjs';
import {materialProfile} from './motion-profile.mjs';

const catalog=JSON.parse(await readFile(new URL('./resources.json',import.meta.url),'utf8')).items;
test('legacy homonyms and the expanded series have accurate, explicit sharing labels',()=>{
  const items=catalogWithStudies(catalog);
  const result=audit(items);
  assert.deepEqual(audit(items.filter(x=>!x.demo)).aliases,[]);
  for(const row of result.sets)for(const item of row){
    assert.equal(item.studyGroup,row.length>1?row[0].id:undefined,item.id);
  }
  assert.equal(result.shared+result.unique,items.filter(x=>x.study).length);
  assert.ok(result.unique>=482);
  for(const row of result.sets)for(const item of row)assert.equal(item.sharedStudy,row.length,item.id);
});

test('an isolated pixel or tiny variations in ambient light do not count as motion',()=>{
  const sample=(size,n)=>({pixels:new Uint8Array(84*48*4).fill(n,0,size*4)});
  assert.equal(visiblyChanged(sample(10,0),sample(1,251)),false);
  assert.equal(visiblyChanged(sample(10,0),sample(84*48,3)),false);
  assert.equal(visiblyChanged(sample(10,0),sample(12,150)),true);
  assert.equal(visiblyChanged({signature:'abc'},{signature:'abd'}),true);
});

const entry={key:'flux',renderer:'flux',name:'芯片光流',description:'一圈蓝光沿电路亮起。',types:['background','hero'],
  tags:['ESP32','光流','电路'],images:['art.webp'],source:['private.css'],hook:'.trace'};
const manifest=effects=>({project:'atlasfixture',ownership:'original',effects});
async function fixture(t){
  const root=await mkdtemp(path.join(tmpdir(),'atlas-fixture-'));
  const project=path.join(root,'project'),store=path.join(root,'library'),file=path.join(root,'test.json');
  t.after(async()=>{
    if(path.dirname(root)===path.resolve(tmpdir())&&/^atlas-fixture-[\da-z]+$/i.test(path.basename(root)))
      await rm(root,{force:true,recursive:true});
  });
  await mkdir(project);
  await writeFile(path.join(project,'private.css'),'.trace {color: red}');
  await copyFile(new URL('./public/studio-v2/form.webp',import.meta.url),path.join(project,'art.webp'));
  const ingest=async data=>{await writeFile(file,JSON.stringify(data));return collect(project,file,store)};
  return {root,project,store,ingest};
}
test('private review binds to one saved version and exposes only verified labels',async t=>{
  const {store,ingest}=await fixture(t);
  await ingest(manifest([entry]));
  const file=path.join(store,'.reviews.json');
  const {project,rows}=JSON.parse(await readFile(path.join(store,'atlasfixture.json'),'utf8'));
  const key=reviewKey(project,rows[0]);
  const read=async()=> (await collection(store)).items[0];
  assert.equal(materialProfile(await read()).webgl,null);
  await writeFile(file,JSON.stringify({[key]:{engine:'Canvas 2D',level:'明显',extra:'private.css'}}));
  const item=await read(),profile=materialProfile(item);
  assert.equal(profile.level,'明显');
  assert.equal(profile.webgl,false);
  assert.equal(profile.engine,'Canvas 2D');
  assert.ok(!JSON.stringify(item).includes('private.css'));
  await ingest(manifest([{...entry,hook:'.other'}]));
  assert.equal(materialProfile(await read()).level,'待评估');
  await writeFile(file,'{');
  assert.equal(materialProfile(await read()).webgl,null);
});
test('collection validates ownership, paths and previews, preserves old entries, deduplicates and keeps refs private',async t=>{
  const {project,store,ingest}=await fixture(t);
  const empty=await collection(store);
  assert.equal(empty.items.length,0);
  const first=manifest([entry]);
  for(const invalid of [{...first,ownership:'unknown'},manifest([entry,entry]),manifest([{...entry,source:['../private.css']}]),
    manifest([{...entry,images:['file:///D:/art.png']}]),manifest([{...entry,images:['.env']}]),
    manifest([{...entry,renderer:'frames',images:['art.webp','art.webp']}]),manifest([{...entry,renderer:'javascript'}])]){
    await assert.rejects(ingest(invalid));
  }
  await writeFile(path.join(project,'fake.png'),'<svg></svg>');
  await assert.rejects(ingest(manifest([{...entry,images:['fake.png']}])));
  await ingest(first);await ingest(first);
  await ingest(manifest([{...entry,key:'sweep',name:'芯片扫光',renderer:'sweep'}]));
  const {items,assets,refs}=await collection(store,{images:true});
  assert.equal(items.length,2);assert.equal(assets.size,1);assert.equal(refs.size,0);
  assert.doesNotMatch(JSON.stringify(items),/private\.css|\.trace|art\.webp|atlas-fixture-/);
  assert.equal((await collection(store,{privateRefs:true})).refs.get(items[0].id).hook,'.trace');
  assert.equal(searchResources([...catalog,...items],'芯片扫光')[0].id,items[0].id);
  assert.equal(searchResources([...catalog,...items],'浏览全部 我的原创').length,2);
  assert.ok(searchResources([...catalog,...items],'ESP32').every(x=>x.original));
  assert.ok(searchResources([...catalog,...items],'背景，不要我的原创').every(x=>!x.original));
  const run=(script,args)=>spawnSync(process.execPath,['.agents/skills/motion-atlas/scripts/'+script+'.mjs',...args],
    {env:{...process.env,MOTION_ATLAS_ORIGINALS:store},encoding:'utf8'});
  const results=JSON.parse(run('search',['--query','ESP32','--source','own']).stdout).results;
  assert.equal(results.length,2);assert.equal(results[0].previewKind,'本机原创');
  assert.ok(JSON.parse(run('originals',['--show',items[0].id]).stdout).files[0].endsWith('private.css'));
  const handoff=createHandoff(items,{target:async()=>null});
  const {ticket}=handoff.issue({phase:'recommend',matches:[{id:items[0].id}]},'做一个芯片首屏');
  const {message}=await handoff.prepare({ticket,ids:[items[0].id]});
  handoff.updateCatalog([...items,...catalog.slice(0,7)]);
  assert.equal((await handoff.prepare({ticket,ids:[items[0].id]})).message,message);
  assert.match(message,/originals\.mjs --show/);assert.doesNotMatch(message,/private\.css|atlas-fixture-|\.trace/);
  assert.doesNotMatch(message,new RegExp(items[1].id));
  await assert.rejects(handoff.prepare({ticket,ids:[items[1].id]}));
  handoff.updateCatalog([items[1]]);
  await assert.rejects(handoff.prepare({ticket,ids:[items[0].id]}));
  await writeFile(path.join(store,'bad.json'),'{');
  const refreshed=await collection(store,{images:true});
  assert.equal(refreshed.items.length,2);assert.equal(refreshed.issues.length,1);
});

test('local server picks up collections on refresh and serves only their approved image bytes',async t=>{
  const {store,ingest}=await fixture(t);
  process.env.MOTION_ATLAS_ORIGINALS=store;
  const {server}=await import('./server.mjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const url='http://127.0.0.1:'+server.address().port;
  const api=async pathname=>(await fetch(url+pathname)).json();
  assert.equal((await api('/api/status')).count,catalog.length);
  await ingest(manifest([entry]));
  const index=await api('/resources.json');
  const local=index.items.find(x=>x.original);
  assert.equal(index.counts.own,1);assert.equal(local.name,entry.name);
  const media=await fetch(url+'/original-media/'+local.original.images[0]);
  assert.equal(media.headers.get('content-type'),'image/webp');
  assert.deepEqual(Buffer.from(await media.arrayBuffer()),await readFile(new URL('./public/studio-v2/form.webp',import.meta.url)));
  assert.equal((await fetch(url+'/original-media/private.css')).status,404);
  const response=await fetch(url+'/api/interview',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({transcript:[{role:'user',content:'浏览全部 我的原创'}]})});
  const page=await response.json();
  assert.equal(page.mode,'browse');assert.ok(page.ticket);
  assert.deepEqual(page.matches.map(x=>x.id),[local.id]);
  for(const name of ['atmosphere','composition','controls','interface','lettering','original-scene'])
    assert.equal((await fetch(url+'/assets/'+name+'.js')).status,200);
});
