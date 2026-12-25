import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {searchResources,userSearchText} from './resource-search.mjs';
import {motionPool,completeMotion,examplesForPlan,planPool} from './matching.mjs';

const catalog=JSON.parse(await readFile(new URL('./resources.json',import.meta.url),'utf8')).items;
const ids=rows=>rows.map(r=>r.id);
const query=q=>ids(motionPool(catalog,q));
const user=content=>({role:'user',content});

test('every source item can be found by name and by ID, including guides',()=>{
  for(const item of catalog){
    assert.deepEqual(query(item.id),[item.id],item.id);
    assert.ok(searchResources(catalog,item.name,10).includes(item),item.name);
  }
  assert.deepEqual(query('Liquid Ether'),['rb-liquid-ether']);
  assert.deepEqual(motionPool(catalog,'Liquid Ether',['rb-liquid-ether']),[]);
  assert.deepEqual(query('qzxqz9876'),[]);
});

test('negations, literal objects and source restrictions survive branching',()=>{
  const auroras=new Set(['rb-aurora','ac-aurora-background','rb-soft-aurora']);
  for(const q of ['不要粒子，科技官网要极光背景','不要粒子的极光背景','科技官网首屏要极光背景，不要粒子。只给我最匹配的案例。']){
    assert.deepEqual(new Set(query(q)),auroras,q);
  }
  assert.deepEqual(query('只看 Aceternity UI 的极光背景'),['ac-aurora-background']);
  const fromOthers=query('悬停卡片和极光背景，排除 React Bits');
  assert.ok(fromOthers.includes('ac-aurora-background')&&fromOthers.includes('ac-card-hover-effect'));
  assert.ok(!fromOthers.some(id=>id.startsWith('rb-')));
  assert.deepEqual(new Set(query('浏览全部极光背景')),auroras);
  assert.deepEqual(query('科技感鼠标粒子拖尾'),['rb-swarm-cursor']);
  assert.ok(query('收起侧栏导航').every(x=>x.includes('sidebar')));
  assert.ok(!query('星空').some(x=>x.includes('github-stars')));
  const buttons=query('磁吸按钮');
  assert.ok(buttons.includes('ac-magnetic-button')&&!buttons.includes('rb-magnet-lines'));
  assert.ok(!query('鼠标悬停卡片').includes('mp-magnetic'));
});

test('features share the first page, even when their type and concept tags differ',()=>{
  const top=motionPool(catalog,'科技官网的背景和标题以及卡片悬停').slice(0,3);
  for(const type of ['background','text','card'])assert.ok(top.some(t=>t.types.includes(type)),type);
  const plan=examplesForPlan({phase:'recommend',mode:'local',toolMatches:[{id:'dnd'}]},catalog,
    'React 看板，需要图表、卡片拖拽排序和操作反馈，帮我选设计工具');
  const got=ids(plan.matches);
  for(const good of ['cu-analytics-chart','cu-sortable-list','cu-kanban-board','rb-swipe-toast'])assert.ok(got.includes(good),good);
  for(const bad of ['mp-image-comparison','ac-file-upload','rb-scrub-field','ac-draggable-card','cu-marketing-hero-analytics'])assert.ok(!got.includes(bad),bad);
  assert.ok(plan.matches.every(x=>x.related));
  const toolsOnly=examplesForPlan({phase:'recommend',mode:'local',toolMatches:[{id:'dnd'}],matches:[]},catalog,'拖拽排序，只看工具');
  assert.deepEqual(toolsOnly.matches,[]);
});

test('follow-up answers preserve or replace scopes and pagination is disjoint',()=>{
  const first=user('背景，不要粒子');
  const q=userSearchText([first,{role:'assistant',options:['极光背景','粒子背景']},user('1'),user('只看 React Bits'),user('换一批')]);
  assert.deepEqual(new Set(query(q)),new Set(['rb-aurora','rb-soft-aurora']));
  const changed=userSearchText([user('只看 Cult UI 的按钮'),user('换成极光背景'),user('只看 Aceternity UI')]);
  assert.deepEqual(query(changed),['ac-aurora-background']);
  const next=userSearchText([user('排除 React Bits，背景'),user('只看极光背景')]);
  assert.deepEqual(query(next),['ac-aurora-background']);
  const refined=userSearchText([user('不要粒子，推荐科技风'),user('只看背景')]);
  assert.ok(!query(refined).some(id=>id==='rb-particles'));
  const page=query('酷炫的科技官网背景').slice(0,12);
  const remaining=motionPool(catalog,'酷炫的科技官网背景',page);
  assert.equal(page.length,12);
  assert.ok(remaining.length&&remaining.every(x=>!page.includes(x.id)));
});

test('model results are bounded and deduplicated, without padding short or empty answers',()=>{
  const pool=motionPool(catalog,'科技官网背景');
  const answer={phase:'recommend',mode:'codex',matches:[{id:'not-offered'},{id:pool[1].id},{id:pool[1].id}]};
  const out=completeMotion(answer,pool,'科技官网背景');
  assert.equal(out.matches.length,1);
  assert.deepEqual(ids(out.matches),[pool[1].id]);
  assert.ok(out.matches.every(m=>pool.some(p=>p.id===m.id)));
  assert.equal(out.matches[0].id,pool[1].id);
  assert.deepEqual(completeMotion({...answer,matches:[]},pool,'推荐十二款背景').matches,[]);
  assert.equal(completeMotion(answer,pool,'只给我最匹配的背景').matches.length,1);
  assert.equal(completeMotion(answer,pool,'推荐三个背景').matches.length,1);
  const ask={phase:'ask',matches:[]};
  assert.equal(completeMotion(ask,pool,'背景'),ask);
});

test('reference directories stay out of suggestions and design alternatives',()=>{
  const grid=catalog.find(item=>item.id==='ac-grid');
  assert.equal(grid.referenceKind,'static');
  for(const q of ['浏览全部案例','不要静态参考，只要背景动效','浅色网格背景和卡片悬停','Magic UI','Aceternity UI','首屏要炫酷，配滚动动画']){
    const pool=motionPool(catalog,q);
    assert.ok(pool.length,q);
    assert.ok([...pool,...planPool(catalog,q)].every(item=>!item.referenceKind),q);
    const ranked=completeMotion({mode:'codex',phase:'recommend',matches:[{id:grid.id}]},pool,q);
    assert.ok(!ids(ranked.matches).includes(grid.id));
  }
  const explicit=motionPool(catalog,'静态背景');
  assert.ok(explicit.some(item=>item.id===grid.id));
  assert.ok(explicit.every(item=>item.referenceKind==='static'&&item.types.includes('background')));
  assert.deepEqual(planPool(catalog,'静态背景'),[]);
  const next=userSearchText([user('静态参考'),{role:'assistant',mode:'browse',browseQuery:'静态参考'},user('极光背景')]);
  assert.equal(next,'极光背景');
  assert.ok(motionPool(catalog,next).every(item=>!item.referenceKind));
});
