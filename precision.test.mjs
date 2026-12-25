import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {searchResources,userSearchText,inferFilters} from './resource-search.mjs';
import {annotatedMaterial,materialProfile,previewQuality} from './motion-profile.mjs';
import {completeMotion,motionPool,examplesForPlan,planPool} from './matching.mjs';
import {validateResult} from './codex.mjs';
import {requestedCount} from './interview.mjs';
import {designPool} from './design-engine.mjs';
import {createHandoff} from './handoff.mjs';
import {preferences,preferenceWeights} from './.agents/skills/motion-atlas/scripts/preferences.mjs';

const cat=JSON.parse(await readFile(new URL('./resources.json',import.meta.url))).items;
const byId=id=>cat.find(item=>item.id===id);
const find=q=>searchResources(cat,q);
const ids=q=>find(q).map(x=>x.id);
const conversation=(...turns)=>userSearchText(turns.map(content=>({role:'user',content})));
const cssAurora='ac-aurora-background';

test('negative chains, source exclusions and technology limits are intersected',()=>{
  for(const q of [
    '推荐 5 款极光背景，不要 WebGL，不要粒子','不要 WebGL 的极光背景',
    '不要粒子和WebGL的极光背景','极光背景，不要 WebGL、Canvas 和 3D',
    'aurora background without WebGL','只要纯 CSS 的极光背景，兼容手机',
    '不希望引入任何第三方依赖的极光背景','不想要3D效果 想要极光背景，排除 React Bits'
  ])assert.deepEqual(ids(q),[cssAurora],q);
  assert.deepEqual(ids('只看 React Bits 的极光背景，禁止 WebGL'),[]);
  assert.deepEqual(ids('排除 React Bits 和 Aceternity UI 的极光背景'),[]);
  assert.deepEqual(ids('既要 WebGL 又要纯 CSS 的背景'),[]);
  assert.deepEqual(ids('不要任何特效'),[]);
  assert.deepEqual(ids('推荐一款幻想火龙果喷泉动效'),[]);
  assert.ok(inferFilters('背景别用WebGL、Canvas和3D').tech.noCanvas);
});

test('separate objects share exclusions but a single object must match its required properties',()=>{
  const result=ids('极光背景 + 磁吸按钮，排除 WebGL、3D 和粒子');
  assert.equal(result[0],cssAurora);
  assert.match(result[1],/magnet/);
  assert.ok(result.every(id=>id===cssAurora||id.includes('magnet')));
  assert.deepEqual(ids('只要带磁吸和扫光的按钮'),[]);
  assert.deepEqual(ids('有极光又有粒子的背景'),[]);
  const layered=ids('VPS 仪表盘的科技感卡片，鼠标悬停有透视，不能有粒子，也不要 WebGL');
  assert.ok(layered.includes('ac-3d-card')&&!layered.includes('rb-card-nav'));
  const screen=find('VPS 监控仪表盘的科技首屏背景和折线图，不要粒子');
  assert.ok(screen[0].types.includes('background'));
  assert.ok(screen[1].types.includes('chart'));
  assert.ok(screen.every(x=>!x.referenceKind));
});

test('specific negative concepts keep unrelated types, generic source tags never imply particles',()=>{
  const charts=find('图表 不要饼图和柱状图');
  assert.ok(charts.some(x=>x.id.includes('line-chart')));
  assert.ok(charts.every(x=>!/\b(bar|pie|donut)\b/i.test(x.name)));
  assert.ok(planPool(cat,'为仪表盘选型，折线图').some(x=>x.id.includes('line-chart')));
  assert.ok(ids('粒子背景').includes('rb-particles'));
  assert.ok(!ids('粒子背景').includes('au-backgrounds-gradient'));
  const quiet=find('给我5个不要太花哨的按钮');
  assert.ok(quiet.length&&quiet.every(x=>x.types.includes('micro')));
  assert.ok(find('背景，不要鼠标交互').every(x=>!/悬停|指针/.test(materialProfile(x).trigger)));
});

test('refining technology keeps the subject and later explicit changes replace conflicts',()=>{
  assert.deepEqual(ids(conversation('我想找极光背景','只看纯 CSS')),[cssAurora]);
  const renewed=find(conversation('极光背景，不要WebGL','改为 WebGL'));
  assert.ok(renewed.length&&renewed.every(x=>x.id.includes('aurora')&&materialProfile(x).webgl));
  assert.ok(find(conversation('极光背景，禁用 WebGL','换成粒子背景')).every(x=>materialProfile(x).webgl===false));
  assert.deepEqual(ids(conversation('背景，不要粒子','极光背景','只看 React Bits')).sort(),['rb-aurora','rb-soft-aurora']);
});

test('model decisions may be empty or short, unknown IDs and silent padding are rejected',()=>{
  const pool=motionPool(cat,'背景'),one=pool[0].id;
  const empty=validateResult({phase:'recommend',matches:[]},pool);
  assert.deepEqual(completeMotion(empty,pool,'推荐10款背景').matches,[]);
  assert.equal(completeMotion(empty,pool,'背景').hasMore,false);
  assert.throws(()=>validateResult({phase:'recommend',matches:[{id:'not-from-this-pool'}]},pool));
  const answer={phase:'recommend',mode:'codex',matches:[{id:one},{id:one},{id:'outside'}]};
  assert.deepEqual(completeMotion(answer,pool,'推荐 8 款背景').matches,[{id:one}]);
  assert.deepEqual(examplesForPlan(answer,cat,'背景',[],pool).matches,[{id:one}]);
  assert.deepEqual(examplesForPlan(empty,cat,'背景',[],pool).matches,[]);
  assert.equal(requestedCount('只给一两个案例'),2);
  assert.equal(requestedCount('做一个网站，最多两款动效'),2);
  assert.deepEqual(designPool('没有任何相符关键词').selected,[]);
  assert.ok(designPool('选图表和通知工具，不要 Recharts 和 Sonner').candidates.every(x=>!['recharts','sonner'].includes(x.id)));
});

test('material facts make unknowns explicit, exclude uncertain technology and avoid mobile claims',()=>{
  const gl=materialProfile(byId('rb-particles')),css=materialProfile(byId(cssAurora));
  assert.equal(gl.webgl,true);
  assert.equal(gl.cost,'高');
  assert.equal(css.engine,'CSS');
  assert.ok(css.cssOnly&&css.deps.includes('react'));
  assert.equal(materialProfile(byId('ac-3d-card')).mobile,'需触控替代');
  assert.ok(!materialProfile(byId('ac-3d-card')).cssOnly);
  const unknown={...byId(cssAurora),id:'unknown-case',sourceId:'unknown'};
  assert.equal(materialProfile(unknown).webgl,null);
  assert.deepEqual(searchResources([unknown],'不要 WebGL 的极光背景'),[]);
  assert.ok(find('只要低开销的按钮').every(x=>materialProfile(x).cost==='低'));
  assert.ok(cat.every(x=>{const t=materialProfile(x);return t.engine&&t.mobile&&t.level&&t.cost&&Array.isArray(t.deps)}));
  assert.equal(previewQuality(byId(cssAurora),'local'),'清晰');
  assert.equal(previewQuality(byId(cssAurora),'illustration'),'原创示意');
  assert.equal(previewQuality(byId(cssAurora),'unavailable'),'需复核');
  assert.equal(previewQuality(cat.find(x=>x.referenceKind),'local'),'独立参考');
});

const sample=level=>({...byId(cssAurora),name:'Aurora Background',id:'example-'+(level==='突出'?'z':'a'),
  material:{...annotatedMaterial(byId(cssAurora),{}),level}});
test('motion amplitude breaks ties while calm direction takes precedence',()=>{
  const vivid=sample('突出'),quiet=sample('轻微');
  assert.equal(searchResources([quiet,vivid],'极光背景')[0],vivid);
  assert.equal(searchResources([quiet,vivid],'柔和的极光背景')[0],quiet);
  assert.equal(searchResources([quiet,vivid],'极光背景，不要太花哨')[0],quiet);
});

test('only selected entries and verified view modes survive a handoff, including the switched illustration',async()=>{
  const desk=createHandoff(cat,{target:async()=>null,formats:()=>({[cssAurora]:'local',notes:{[cssAurora]:'原预览说明'}})});
  const {ticket}=desk.issue({phase:'recommend',matches:[{id:cssAurora},{id:'rb-aurora'}]},'极光');
  const view=async mode=>{
    const {message}=await desk.prepare({ticket,ids:[cssAurora],views:{[cssAurora]:mode,'rb-aurora':'illustration'}});
    const rows=JSON.parse(message.split('\n').find(line=>line.startsWith('{'))).候选;
    assert.equal(rows.length,1);
    return rows[0];
  };
  const local=await view('local'),manual=await view('illustration'),fake=await view('pretend-official');
  assert.equal(local.preview,'本地官方组件');
  assert.equal(local.画面,'原预览说明');
  assert.equal(manual.preview,'原创示意');
  assert.equal(manual.预览依据,'页面反馈');
  assert.equal(manual.技术.绘制,'CSS');
  assert.equal(manual.技术.WebGL,false);
  assert.notEqual(manual.画面,local.画面);
  assert.match(fake.预览依据,/未确认/);
  assert.equal((await view('unavailable')).preview,'未能加载');
  await assert.rejects(desk.prepare({ticket,ids:['rb-particles']}),/只能发送/);
});

test('taste learns from manual IDs, never bypasses a restriction and can pause, undo or erase',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'atlas-taste-'));
  const old=process.env.MOTION_ATLAS_PREFERENCES;
  process.env.MOTION_ATLAS_PREFERENCES=dir;
  t.after(async()=>{
    if(old===undefined)delete process.env.MOTION_ATLAS_PREFERENCES;
    else process.env.MOTION_ATLAS_PREFERENCES=old;
    await rm(dir,{recursive:true,force:true});
  });
  const a=sample('轻微'),b={...a,id:'example-z'};
  const list=[a,b],first=async()=>searchResources(list,'极光背景',1,{preferences:await preferenceWeights(list)})[0];
  assert.equal(await first(),a);
  assert.equal((await preferences()).count,0);
  await preferences('choose',b.id);
  await preferences('choose',b.id);
  assert.equal(await first(),b);
  assert.deepEqual(JSON.parse(await readFile(join(dir,'choices.json'))),{enabled:true,ids:[b.id]});
  await preferences('off');
  await preferences('choose',a.id);
  assert.equal((await preferences()).count,1);
  assert.equal(await first(),a);
  await preferences('on');
  await preferences('undo',b.id);
  assert.equal((await preferences()).count,0);
  await preferences('choose','rb-aurora');
  const prefs=await preferenceWeights(cat);
  assert.deepEqual(motionPool(cat,'极光背景，不要 WebGL',[],false,prefs).map(x=>x.id),[cssAurora]);
  await preferences('clear');
  assert.equal((await preferenceWeights(cat)).size,0);
});

test('portable Skill respects the same strict criteria and returns material tags',()=>{
  const result=JSON.parse(execFileSync(process.execPath,['.agents/skills/motion-atlas/scripts/search.mjs',
    '--query','推荐 5 款极光背景，不要 WebGL，不要粒子'],{encoding:'utf8',env:{...process.env,MOTION_ATLAS_MEMORY:'off'}}));
  assert.deepEqual(result.results.map(x=>x.id),[cssAurora]);
  assert.equal(result.results[0].material.engine,'CSS');
});
