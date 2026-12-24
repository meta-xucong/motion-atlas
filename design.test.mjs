import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tools,groups} from './design-tools.mjs';
import {designIntent,designPool,localDesign,briefText,projectGoal} from './design-engine.mjs';

process.env.CODEX_BIN='motion-atlas-tests-no-codex';
delete process.env.CODEX_CLI_JS;
process.env.MOTION_DIAGNOSTICS='off';
const {validateDesign}=await import('./codex.mjs');
const {server}=await import('./server.mjs');
const ids=items=>items.map(item=>item.id);
const user=content=>({role:'user',content});
const design=extra=>({role:'assistant',kind:'design',...extra});
const dashboard='帮我的 React 数据看板选设计工具，需要图表、拖拽排序和操作反馈。';

test('the 17 official design repositories have distinct IDs, first-party links and review notes',()=>{
  assert.equal(tools.length,17);
  assert.equal(new Set(ids(tools)).size,17);
  assert.equal(new Set(tools.map(t=>t.url)).size,17);
  assert.deepEqual(Object.keys(groups).map(g=>tools.filter(t=>t.group===g).length),[4,4,6,3]);
  for(const t of tools){
    assert.match(t.url,/^https:\/\/github\.com\/[\w-]+\/[\w-]+$/);
    assert.ok(t.licenseUrl.startsWith(t.url+'/'),t.id);
    for(const key of ['license','practice','caution','role','description'])assert.ok(t[key],t.id+' '+key);
    assert.equal(designIntent(t.name),'design',t.name);
    assert.equal(designPool(t.name).selected[0].id,t.id);
  }
});
test('conversation routes preserve effect searches and distinguish follow-ups and tool browsing',()=>{
  for(const source of ['React Bits','Motion Primitives','Animate UI','Cult UI','Libraries.dev','Aceternity UI']){
    assert.equal(designIntent(source+' 的拖拽排序效果','design'),'motion');
  }
  for(const q of ['找三款背景动效','浏览全部案例','Motion Atlas 帮我找动效','作品集的滚动视差']){
    assert.equal(designIntent(q,'design'),'motion',q);
  }
  for(const q of [dashboard,'2','只看字体','为我的官网选型','验收方案','直接推荐'])assert.equal(designIntent(q,'design'),'design');
  assert.equal(designIntent('2','motion'),'motion');
  assert.equal(designIntent('作品集的滚动视差','design',true),'design');
  assert.equal(designIntent('查看全部 17 项设计工具'),'directory');
  assert.equal(designIntent('浏览全部设计工具'),'directory');
});
test('choose only suitable tools and preserve explicit exclusions and dependency restrictions',()=>{
  assert.deepEqual(ids(designPool('给我3个设计工具，'+dashboard).selected).sort(),['dnd','recharts','sonner']);
  assert.ok(!ids(designPool(dashboard+' 不用 Sonner').candidates).includes('sonner'));
  assert.ok(!ids(designPool('从 React 换成 Vue 3，后台图表').candidates).includes('recharts'));
  assert.ok(!ids(designPool('原生 HTML 商品轮播').candidates).includes('shadcn'));
  assert.ok(ids(designPool('原生 HTML 商品轮播').selected).includes('embla'));
  for(const constraint of ['不要新增依赖','别安装依赖','不要安装依赖','不能新增依赖','不增加运行依赖','不装新库','零依赖','no new dependencies']){
    const p=designPool('Vue 3 看板，图表和拖拽排序，'+constraint);
    assert.equal(p.noDeps,true,constraint);
    assert.ok(p.candidates.every(x=>x.group==='direction'));
    assert.deepEqual(ids(p.skipped).sort(),['dnd','recharts']);
    assert.match(p.skipped.find(x=>x.id==='recharts').reason,/SVG/);
  }
});
test('a question never exposes early selections, model output must stay inside the allowed set',()=>{
  const p=designPool('Vue 3 项目配色和图表');
  const pick=id=>({id,reason:'审阅标题与操作层次'});
  const ask={phase:'ask',focus:'style',question:'主要给谁用？',options:['客户','员工'],toolMatches:[pick('taste')],checks:['提前验收']};
  const response=validateDesign(ask,p);
  assert.deepEqual(response.toolMatches,[]);
  assert.deepEqual(response.matches,[]);
  assert.deepEqual(response.checks,[]);
  assert.throws(()=>validateDesign(ask,p,{direct:true}),{code:'invalid'});
  const rec={phase:'recommend',summary:'突出核心数据。',checks:['键盘可操作','键盘可操作'],
    toolMatches:[pick('unknown'),pick('recharts'),pick('taste'),pick('taste'),{id:'axe',reason:' '}]};
  const validated=validateDesign(rec,p);
  const mixed=validateDesign({...rec,matches:[pick('taste'),pick('rb-hyperspeed'),pick('cu-analytics-chart'),pick('cu-analytics-chart')]},
    {...p,examples:[{id:'cu-analytics-chart'}]});
  assert.deepEqual(ids(mixed.matches),['cu-analytics-chart']);
  assert.deepEqual(ids(mixed.toolMatches),['taste']);
  assert.deepEqual(ids(validated.toolMatches),['taste']);
  assert.equal(validated.checks.length,1);
  assert.throws(()=>validateDesign({...rec,toolMatches:[pick('recharts')]},p),{code:'invalid'});
  assert.throws(()=>validateDesign({...rec,checks:[]},p),{code:'invalid'});
});
test('handoff brief retains the user goal, substitutions, pending checks and real screenshot requirement',()=>{
  const q='Vue 3 图表后台，不新增依赖';
  const text=briefText(localDesign(q,designPool(q)),q);
  for(const v of ['$motion-atlas',q,'跳过 Recharts','SVG','实际截图','待执行','https://github.com/'])assert.ok(text.includes(v),v);
  const goal=projectGoal([user('之前的动效'),{role:'assistant',response:{phase:'recommend'}},user('网站选型'),
    {role:'assistant',response:{kind:'design',phase:'ask',question:'采用什么框架？',options:['React','Vue 3']}},user('2。不要安装依赖')]);
  assert.equal(goal,'网站选型\n采用什么框架？　Vue 3。不要安装依赖');
});
test('portable skill uses the exact same catalog, inspects only declared dependencies and respects the framework',async()=>{
  for(const name of ['design-tools.mjs','design-engine.mjs']){
    assert.equal(await readFile('.agents/skills/motion-atlas/scripts/'+name,'utf8'),await readFile(name,'utf8'));
  }
  const cli=(...args)=>JSON.parse(execFileSync(process.execPath,['.agents/skills/motion-atlas/scripts/design.mjs',...args],{encoding:'utf8'}));
  assert.equal(cli('--all').results.length,17);
  assert.deepEqual(ids(cli('--group','quality').results),['storybook','axe','playwright']);
  const react=cli('--project','.','--query','数据看板图表');
  assert.equal(react.environment.stack,'react');
  assert.ok(react.environment.declared.includes('motion'));
  assert.ok(ids(react.results).includes('recharts'));
  const vue=cli('--query','Vue 3 任务看板拖拽排序和图表');
  assert.ok(!ids(vue.results).includes('recharts'));
  assert.ok(ids(vue.results).includes('dnd'));
  assert.ok(vue.results.every(x=>!x.examplePackage?.includes('react')));
  assert.ok(cli('--query','Vue 3 看板，不要安装依赖').results.every(x=>!x.examplePackage));
});
test('web endpoints share the design catalog, retain numeric answers, and switch back to the motion sources',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  const get=async path=>(await fetch(base+path)).json();
  const send=async transcript=>{
    const r=await fetch(base+'/api/interview',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({transcript,local:true})});
    assert.equal(r.status,200);
    return r.json();
  };
  const status=await get('/api/status');
  assert.equal(status.designCount,17);
  assert.equal(status.count,(await get('/resources.json')).items.length);
  assert.deepEqual(await get('/api/design-tools'),{tools,groups});
  for(const path of ['/assets/design.css','/assets/design.js','/design-tools.mjs','/design-engine.mjs']){
    assert.equal((await fetch(base+path)).status,200);
  }
  const directory=await send([user('浏览全部设计工具')]);
  assert.equal(directory.mode,'browse');
  assert.equal(directory.toolMatches.length,17);
  assert.deepEqual(directory.matches,[]);
  const basePrompt=[user('给我的后台选设计工具'),design({options:['React','Vue 3，不装新库']}),user('2')];
  const refined=await send([...basePrompt,design({}),user('只看图表和拖拽排序')]);
  assert.deepEqual(ids(refined.skipped).sort(),['dnd','recharts']);
  assert.ok(refined.summary.includes('关键数字'));
  const result=await send([user(dashboard)]);
  const page=await send([user(dashboard),design({shownIds:ids([...result.toolMatches,...result.matches])}),user('更多')]);
  // More chart and sorting examples can now accompany an exhausted tool list.
  const firstCases=new Set(ids(result.matches));
  assert.ok(page.matches.every(m=>!firstCases.has(m.id)&&m.related));
  assert.deepEqual(page.toolMatches,[]);
  for(const term of ['Grid Motion','Tailwind CSS buttons','Motion Grid','Lucide Icons','au-primitives-base-ui-progress']){
    const exact=await send([user(term)]);
    assert.ok(exact.matches.length>0&&exact.kind!=='design',term);
  }
  const seen=ids(result.toolMatches);
  assert.ok(seen.includes('recharts'));
  const next=await send([user(dashboard),design({shownIds:seen}),user('更多')]);
  assert.ok(next.toolMatches.every(t=>!seen.includes(t.id)));
  const motion=await send([...basePrompt,design({}),user('给我3个 React Bits 背景动效')]);
  assert.equal(motion.matches.length,3);
  assert.ok(motion.matches.every(t=>t.id.startsWith('rb-')));
});
