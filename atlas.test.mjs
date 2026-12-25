import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {searchResources,userSearchText,referenceLabels,types} from './resource-search.mjs';
import {sources} from './ui-kit.js';
import {localInterview, requestedCount} from './interview.mjs';
import {drawScene,sceneNames} from './public/assets/scenes.js';
import {server,localMatch} from './server.mjs';
const json=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),'utf8'));
const index=await json('./resources.json');
test('all fourteen effect sources and unique IDs are present',()=>{
  assert.equal(new Set(index.items.map(x=>x.id)).size,index.items.length);
  assert.equal(sources.length,14);
  assert.deepEqual(new Set(index.items.map(x=>x.sourceId)),new Set(sources.map(([id])=>id)));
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
  assert.ok(results.every(x=>x.previewUrl.endsWith('?case='+x.id)));
});
async function serve(t) {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  return 'http://127.0.0.1:'+server.address().port;
}
test('private previews stay outside the public distribution',async t=>{
  assert.match(await readFile(new URL('./.gitignore',import.meta.url),'utf8'),/^\.local-motion\/\r?$/m);
  // Check the index too. An ignore rule alone cannot prevent an accidental force-add.
  if(existsSync(new URL('./.git',import.meta.url))){
    const tracked=spawnSync('git',['ls-files','--','.local-motion/'],{cwd:new URL('.',import.meta.url),encoding:'utf8'});
    assert.equal(tracked.status,0,tracked.stderr);
    assert.equal(tracked.stdout,'');
  }
  const base=await serve(t);
  for(const path of ['/.local-motion/real/public/catalog.json','/local-motion/real/unknown/player.js']){
    assert.equal((await fetch(base+path)).status,404,path);
  }
  assert.deepEqual(await (await fetch(base+'/api/official-previews',{headers:{'Sec-Fetch-Site':'cross-site'}})).json(),{});
});

test('an embedded server never starts a download and only the local workbench can control it',async t=>{
  const base=await serve(t),url=base+'/api/preview-sync';
  const {state}=await (await fetch(url)).json();
  assert.equal(state,'disabled');
  for(const action of ['pause','resume']){
    const control=headers=>fetch(url+'/'+action,{method:'POST',headers});
    const local={Origin:base,'X-Motion-Atlas':'preview-sync'};
    assert.equal((await control({Origin:base})).status,403);
    assert.equal((await control({...local,Origin:'https://example.org'})).status,403);
    assert.equal((await control(local)).status,409);
  }
  for(const privatePath of ['/.local-motion/sync/background.json','/.local-motion/sync/index.json']){
    assert.equal((await fetch(base+privatePath)).status,404);
  }
});

test('local routes serve the workbench, demo and preview',async t=>{
  const base=await serve(t);
  for(const url of ['/','/resources.json','/chat.js','/chat.css','/style.css','/ui-kit.js',
    '/assets/tool-lab.js','/assets/handoff.js','/assets/preview.js','/assets/loom.js','/assets/gallery.js','/assets/studies.js','/assets/results.js',
    '/assets/scenes.js','/assets/featured.js','/assets/preview-health.js','/assets/preview-sync.js','/preview-check',
    '/assets/atlas-song.woff2','/assets/icons.svg','/studio-v2/','/studio-v2/Refract-Studio.html',
    ...['form','signal','matter','studio'].map(image=>'/studio-v2/'+image+'.webp')]){
    const res=await fetch(base+url);
    assert.equal(res.status,200,url);
    assert.ok((await res.arrayBuffer()).byteLength>0,url);
  }
  const res=await fetch(base+'/api/interview',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://example.com'},body:'{}'});
  assert.equal(res.status,403);
});

test('every indexed record has a dedicated preview or a known study family',async t=>{
  for(const item of index.items){
    assert.ok(item.preview || Object.hasOwn(sceneNames,item.study),item.id);
    assert.ok(!(item.preview && item.study),item.id);
  }
  const base=await serve(t);
  const {count,liveCount}=await (await fetch(base+'/api/status')).json();
  assert.equal(count,index.items.length);
  assert.equal(liveCount,count);
  for(const url of ['/api/quick','/codex-diagnostics.log','/.local-motion/components.json']){
    assert.equal((await fetch(base+url)).status,404);
  }
});

test('all studies draw finite coordinates at rest and under pointer input, including narrow previews',t=>{
  const prior=globalThis.Image;
  t.after(()=>{if(prior)globalThis.Image=prior;else delete globalThis.Image});
  globalThis.Image=class {naturalWidth=640;naturalHeight=480};
  const gradient={addColorStop(offset){assert.ok(offset>=0&&offset<=1)}};
  const ctx={measureText:text=>({width:text.length*8})};
  let id,operations;
  for(const name of ['createLinearGradient','createRadialGradient','createConicGradient','moveTo','lineTo','scale',
    'rotate','translate','transform','arc','ellipse','roundRect','rect','fillRect','fillText','strokeText','drawImage',
    'bezierCurveTo','quadraticCurveTo','fill','stroke','beginPath','closePath','save','restore','clip','setLineDash']){
    ctx[name]=(...values)=>{
      if(values.some(v=>typeof v==='number'&&!Number.isFinite(v)))assert.fail(id+' '+name+' has an invalid coordinate');
      if(name==='arc')assert.ok(values.length>=5,id+' must supply the center, radius and both arc angles');
      if(name==='arc'&&values[2]<0)assert.fail(id+' has a negative radius');
      if(name.startsWith('create'))return gradient;
      if(name==='drawImage')operations.push(values.slice(1));
      if(['fill','fillText','fillRect','stroke'].includes(name))operations.push(name);
    };
  }
  const scrollLayouts=new Set();
  for(const item of index.items.filter(x=>x.study)){
    id=item.id;
    for(const [w,h,active,py] of [[350,224,false,.5],[240,344,true,0],[1000,370,true,1]]){
      operations=[];
      drawScene({ctx,w,h,t:1.4,px:1-py,py,active,click:active?1.1:-5,id,seed:19,item});
      // The background haze plus a single foreground glyph is a valid animation.
      assert.ok(operations.length>1,id);
      if(!active&&['ac-parallax-scroll','ac-parallax-scroll-2','ac-hero-parallax'].includes(id)){
        scrollLayouts.add(JSON.stringify(operations));
      }
    }
  }
  assert.equal(scrollLayouts.size,3);
});

test('local recovery directly recommends, honours requested count and stops when exhausted',async t=>{
  assert.equal(requestedCount('做一个漂亮的网站'),20);
  assert.equal(requestedCount('给我二十款'),20);
  assert.equal(requestedCount('3款 再来两款'),2);
  assert.equal(requestedCount('只要十六个'),16);
  const base=await serve(t);
  const transcript=[{role:'user',content:'用 Animate UI 给我推荐三款图标动效'}];
  const next=async()=>{
    const r=await fetch(base+'/api/interview',{method:'POST',headers:{Accept:'application/x-ndjson'},
      body:JSON.stringify({transcript,local:true})});
    assert.equal(r.status,200);
    return r.json();
  };
  const first=await next();
  assert.equal(first.phase,'recommend');
  assert.equal(first.mode,'local');
  assert.equal(first.matches.length,3);
  assert.equal(first.hasMore,true);
  transcript.push({role:'assistant',shownIds:first.matches.map(x=>x.id)},{role:'user',content:'更多'});
  const second=await next();
  const scope=new Set(index.items.filter(x=>x.sourceId==='au' && x.types.includes('icon') && !x.guide).map(x=>x.id));
  const all=[...first.matches,...second.matches].map(x=>x.id);
  assert.equal(second.hasMore,all.length<scope.size);
  assert.ok(second.matches.length>0 && all.every(id=>scope.has(id)));
  assert.ok(scope.size>=773);
  assert.equal(all.length,new Set(all).size);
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
    const matches=index.items.filter(item=>!item.referenceKind&&predicate(item));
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
  assert.deepEqual(seen,new Set(index.items.filter(x=>!x.referenceKind).map(x=>x.id)));
  // Each excluded item must still be reachable exactly once from its own directory.
  for(const [kind,label] of Object.entries(referenceLabels)){
    const expected=index.items.filter(item=>item.referenceKind===kind);
    let current=await browse([{role:'user',content:label}]);
    assert.equal(current.total,expected.length,label);
    const found=new Set();
    while(current.matches.length){
      assert.equal(current.referenceKind,kind);
      for(const {id} of current.matches){
        assert.ok(!found.has(id)&&!seen.has(id),id);
        found.add(id);
        seen.add(id);
      }
      if(current.nextOffset>=current.total)break;
      current=await browse([{role:'assistant',mode:'browse',browseQuery:current.browseQuery,nextOffset:current.nextOffset},
        {role:'user',content:'更多'}]);
    }
    assert.deepEqual(found,new Set(expected.map(item=>item.id)),label);
  }
  assert.deepEqual(seen,new Set(index.items.map(x=>x.id)));
});
