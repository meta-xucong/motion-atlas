import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {materialProfile,materialSummary,searchResources,userSearchText,inferFilters} from './resource-search.mjs';
import {preferenceDetails,preferenceWeights,preferences} from './.agents/skills/motion-atlas/scripts/preferences.mjs';

const items=JSON.parse(await readFile(new URL('./resources.json',import.meta.url),'utf8')).items;
const stats=materialSummary(items);
const find=(q,prefs)=>searchResources(items,q,Infinity,{preferences:prefs});
const refine=(...steps)=>userSearchText(steps.map(content=>({role:'user',content})));
const skill=(name,...args)=>JSON.parse(execFileSync(process.execPath,['.agents/skills/motion-atlas/scripts/'+name+'.mjs',...args],{
  encoding:'utf8',env:{...process.env,CODEX_THREAD_ID:'',MOTION_CODEX_THREAD_ID:'unbound'}}));

async function sandbox(t){
  const dir=await mkdtemp(join(tmpdir(),'atlas-preference-test-'));
  const env={MOTION_ATLAS_PREFERENCES:dir,MOTION_ATLAS_ORIGINALS:join(dir,'empty'),MOTION_ATLAS_MEMORY:'on',MOTION_DIAGNOSTICS:'off',
    MOTION_ATLAS_BOARDS:join(dir,'boards'),MOTION_CODEX_THREAD_ID:'unbound',CODEX_THREAD_ID:''};
  const old=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]));
  Object.assign(process.env,env);
  t.after(async()=>{
    for(const [key,value]of Object.entries(old))if(value===undefined)delete process.env[key];else process.env[key]=value;
    await rm(dir,{recursive:true,force:true});
  });
  return join(dir,'choices.json');
}

test('live coverage, Skill audit and individual directory facet counts agree',async t=>{
  await sandbox(t);
  const audit=skill('search','--audit');
  assert.deepEqual(audit.public,stats);
  assert.equal(audit.personal.total,0);
  assert.equal(stats.motion+stats.references+stats.guides,stats.total);
  assert.equal(stats.motion,2451);
  for(const id of ['cu-dither-image','cu-gradient-heading','cu-hero-static-radial-gradient','shadcn-typography']){
    assert.ok(find('静态参考').some(item=>item.id===id),id);
  }
  assert.equal(stats.ungraded.length,0);
  assert.equal(stats.unknownWebgl.length,3);
  for(const [field,attr,prefix]of [['levels','level','幅度'],['engines','engine','绘制方式 ']]){
    for(const [key,n]of Object.entries(stats[field])){
      const query='浏览全部 '+prefix+key;
      const result=find(query);
      assert.equal(result.length,n,query);
      assert.ok(result.every(x=>!x.guide&&!x.referenceKind&&materialProfile(x)[attr]===key),query);
    }
  }
  assert.deepEqual(find('WebGL 待核实').map(x=>x.id).sort(),stats.unknownWebgl.toSorted());
});

test('graphics restrictions work before and after the API name, including multi-turn exclusions',()=>{
  for(const q of ['排除掉 WebGL','WebGL 不能用','不依赖于 WebGL','禁止使用WebGL','无法用 WebGL','避免使用 3D WebGL',
    'WebGL 已禁用','不需要开启 web-gl','没有WebGL环境','别用到 WebGL','不要任何依赖 WebGL 的效果',
    '去掉需要WebGL的','WebGL 不要，背景要华丽','WebGL 不需要','do not use WebGL','WebGL disabled','WebGL is not supported']){
    const found=find(q);
    assert.ok(found.length&&found.every(item=>materialProfile(item).webgl===false),q);
    assert.ok(!inferFilters(q).tech.noDeps,q);
  }
  for(const q of ['WebGL 和 WebGPU 都不能用','不依赖 WebGL 或 WebGPU','不使用 WebGL/WebGPU 的背景',
    '禁用 GPU 加速的动效',refine('文字，不要 WebGL 和 WebGPU','换成背景','只看轻微的')]){
    const found=find(q);
    assert.ok(found.length&&found.every(item=>['CSS','DOM','SVG','Canvas 2D'].includes(materialProfile(item).engine)),q);
  }
  assert.equal(find('禁用 WebGL，改用 WebGPU').length,11);
  assert.deepEqual(find('WebGL 待核实，不要 WebGL'),[]);
  assert.deepEqual(find('不依赖 WebGL 的极光背景').map(x=>x.id),['ac-aurora-background']);
});

test('questions and repeated exclusions retain the intended subject and scoped motion levels',()=>{
  for(const q of ['有没有纯 CSS 的极光背景','不要 WebGL，也不要 Canvas，有没有极光背景']){
    assert.deepEqual(find(q).map(x=>x.id),['ac-aurora-background'],q);
  }
  const particles=find('粒子背景').filter(x=>['DOM','CSS','Canvas 2D','SVG'].includes(materialProfile(x).engine));
  assert.ok(particles.length);
  assert.deepEqual(new Set(find('无 WebGL、无 WebGPU 的粒子背景')),new Set(particles));
  const scoped=new Set([...find('背景幅度轻微'),...find('卡片幅度突出')].filter(x=>materialProfile(x).webgl===false));
  assert.ok(scoped.size);
  for(const q of ['背景幅度轻微，卡片幅度突出，不用 WebGL','轻微的背景和突出的卡片，WebGL 不要']){
    assert.deepEqual(new Set(find(q)),scoped,q);
  }
});

test('amplitude filters respect the current subject, overrides and separate static reference category',()=>{
  for(const [q,levels] of [['只看轻微的',['轻微']],['动效比较明显',['明显']],['幅度大',['突出']],
    ['排除轻微的动效',['明显','突出']],['动效幅度明显或突出',['明显','突出']],['动效至少明显',['明显','突出']]]){
    const result=find(q);
    assert.deepEqual(new Set(result.map(x=>materialProfile(x).level)),new Set(levels),q);
  }
  const result=find(refine('背景，不要 WebGL','只看幅度轻微','换成动效突出'));
  assert.ok(result.length&&result.every(x=>x.types.includes('background')&&materialProfile(x).level==='突出'&&materialProfile(x).webgl===false));
  assert.ok(find('轻微反馈').every(x=>x.referenceKind==='feedback'));
  assert.ok(!inferFilters('突出品牌的网站').tech.levels);
});

test('old ID-only history migrates safely, limit changes need explicit confirmation, storage stays bounded',async t=>{
  const file=await sandbox(t),ids=Array.from({length:80},(_,i)=>'sample-'+i);
  await writeFile(file,JSON.stringify({enabled:true,ids}));
  assert.equal((await preferences()).limit,80);
  await preferences('limit',200);
  await preferences('choose','sample-80',{repeat:true});
  await assert.rejects(preferences('limit',80));
  assert.equal((await preferences()).count,81);
  await preferences('limit',80,{confirm:true});
  assert.deepEqual((await preferences('list')).recent.at(-1),{id:'sample-1',count:1});
  assert.equal((await preferences('list')).recent[0].id,'sample-80');
  await preferences('limit',500);
  await assert.rejects(preferences('limit',100000));
  await preferences('level','轻微');
  await preferences('off');
  assert.equal((await preferenceWeights(items)).size,0);
  await preferences('forget','sample-2');
  assert.equal((await preferences()).count,79);
  await preferences('clear');
  assert.equal((await preferences()).count,0);
  assert.equal((await preferences()).level,'轻微');
  assert.equal((await preferences()).limit,500);
});

test('initial choice and per-category learning affect similar results only, explicit style and hard constraints win',async t=>{
  await sandbox(t);
  const exemplar=items.find(x=>x.id==='ac-aurora-background');
  const make=(id,level,topic='background')=>({...exemplar,id,types:[topic],material:{...materialProfile(exemplar),level}});
  const list=[make('vivid','突出'),...['a1','a2','a3'].map(id=>make(id,'轻微'))];
  const best=async q=>searchResources(list,q,1,{preferences:await preferenceWeights(list)})[0].material.level;
  assert.equal(await best('极光背景'),'突出');
  await preferences('level','轻微');
  assert.equal(await best('极光背景'),'轻微');
  assert.equal(await best('华丽的极光背景'),'突出');
  assert.equal(await best('只看幅度突出 的极光背景'),'突出');
  await preferences('level','自动');
  await preferences('choose','a1');
  assert.equal(await best('极光背景'),'突出');
  await preferences('choose','a2');await preferences('choose','a3');
  assert.equal(await best('极光背景'),'轻微');
  const detail=await preferenceDetails(new Map(list.map(x=>[x.id,x])));
  assert.deepEqual(detail.patterns,[{type:'背景氛围',level:'轻微'}]);
  await preferences('off');
  assert.equal(await best('极光背景'),'突出');
  await preferences('on');
  const prefs=await preferenceWeights(list);
  assert.deepEqual(find('浏览全部 文字动效',prefs),find('浏览全部 文字动效'));
  assert.deepEqual(find('不使用 WebGL 的极光背景',prefs).map(x=>x.id),['ac-aurora-background']);
});

test('web and CLI share explicit votes, ignore retries and AI preselection, and protect private history',async t=>{
  const file=await sandbox(t);
  const {server}=await import('./server.mjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  const post=async(path,body,code=200,origin=base)=>{
    const r=await fetch(base+'/api/'+path,{method:'POST',headers:{origin,'content-type':'application/json','x-motion-atlas':'selection'},body:JSON.stringify(body)});
    assert.equal(r.status,code,path+' '+body.action);
    assert.equal(r.headers.get('cache-control'),'no-store');
    return r.json();
  };
  const vote=(action,ticket,id,code)=>post('handoff/preferences',{action,ticket,id},code);
  const ask=()=>post('interview',{transcript:[{role:'user',content:'极光背景'}],local:true,direct:true});
  const id='ac-aurora-background',one=await ask(),two=await ask();
  assert.deepEqual((await (await fetch(base+'/api/status')).json()).audit.public,stats);
  await post('handoff/preferences',{action:'list'},403,'https://example.invalid');
  await vote('choose',one.ticket,'outside',409);
  assert.equal((await vote('undo',one.ticket,id)).count,0);
  await vote('choose',one.ticket,id);await vote('choose',one.ticket,id);
  assert.deepEqual((await preferences('list')).recent,[{id,count:1}]);
  await vote('choose',two.ticket,id);
  assert.equal(skill('preferences','list').recent[0].count,2);
  await vote('undo',two.ticket,id);await vote('undo',two.ticket,id);
  assert.deepEqual((await preferences('list')).recent,[{id,count:1}]);
  assert.deepEqual(JSON.parse(await readFile(file,'utf8')),{enabled:true,ids:[id]});
  assert.equal(skill('preferences','level','轻微').level,'轻微');
  assert.equal((await vote('list')).level,'轻微');
  assert.equal((await vote('forget',null,id)).count,0);
  assert.equal(skill('preferences','remember',id).count,1);
  assert.equal((await vote('list')).recent[0].id,id);
  await vote('clear');
  assert.equal(skill('preferences','status').count,0);
});

test('local history is absent from public status, static files and Codex handoff',async t=>{
  await sandbox(t);
  const {server}=await import('./server.mjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  const post=async(path,data)=>{
    const r=await fetch(base+'/api/'+path,{method:'POST',headers:{origin:base,'content-type':'application/json','x-motion-atlas':'selection'},body:JSON.stringify(data)});
    assert.equal(r.status,200);
    return r.json();
  };
  const other='ac-3d-card';
  await preferences('choose',other);
  const status=await (await fetch(base+'/api/status')).json();
  assert.ok(!JSON.stringify(status).includes(other));
  assert.ok(!('preferences' in status));
  for(const path of ['/choices.json','/preferences/choices.json','/.motion-atlas/preferences/choices.json']){
    assert.equal((await fetch(base+path)).status,404);
  }
  const answer=await post('interview',{transcript:[{role:'user',content:'极光背景'}],local:true,direct:true});
  for(const mode of ['send','fill']){
    const draft=await post('handoff/prepare',{ticket:answer.ticket,ids:['ac-aurora-background'],mode});
    assert.match(draft.message,/ac-aurora-background/);
    assert.ok(!draft.message.includes(other));
  }
  assert.deepEqual((await preferences('list')).recent,[{id:other,count:1}]);
});
