import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {createHandoff} from './handoff.mjs';
import {createBoard} from './workbench-server.mjs';
import {boardVersion,directory,evolve,saveState,panelFile,trackSearch,readJSON,atomic} from './.agents/skills/motion-atlas/scripts/board-state.mjs';

const catalog=[{id:'a',name:'Panel',source:'Atlas'},{id:'b',name:'Graph',source:'Atlas'},{id:'c',name:'Static',referenceKind:'static'}];
const index=new Map(catalog.map(x=>[x.id,x]));
const start=options=>evolve(null,{command:'open',title:'示例',...options},index);
const sync=(state,options)=>evolve(state,{command:'sync',...options},index);
const sandbox=async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'atlas-board-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  return dir;
};

test('interview, scope, revision and per-item evidence never promote a search hit or a static reference',()=>{
  const ask=start({question:'重点？',scope:'a,b'});
  assert.equal(ask.phase,'interview');
  assert.deepEqual(ask.candidates,[]);
  assert.throws(()=>sync(ask,{pick:['a|top|use']}),/未定/);
  const confirm=sync(ask,{phase:'confirm',decision:['风格|暗','风格|亮'],question:'确认吗？'});
  assert.deepEqual(confirm.decisions,[{label:'风格',value:'亮'}]);
  const search=sync(confirm,{phase:'selecting'});
  assert.equal(search.question,undefined);
  assert.deepEqual(search.candidates.map(x=>x.id),['a','b']);
  assert.equal(search.picks.length,0);
  assert.throws(()=>sync(search,{candidate:['c']}),/扩大/);
  assert.throws(()=>sync(search,{scope:'b,c'}),/超出/);
  assert.throws(()=>sync(search,{pick:['a']}),/使用位置/);
  assert.throws(()=>sync(search,{pick:['fake|top|use']}),/目录/);
  assert.throws(()=>sync(start(),{pick:['c|top|use']}),/参考项/);
  const chosen=sync(search,{pick:['a|卡片|可点击','b|趋势|可读数']});
  assert.equal(chosen.phase,'selected');
  assert.throws(()=>sync(chosen,{verified:'a'}),/先选用/);
  const partial=sync(chosen,{applied:'a,b',verified:'a'});
  assert.equal(partial.phase,'applied');
  assert.equal(partial.picks[0].status,'verified');
  assert.equal(sync(partial,{verified:'b'}).phase,'verified');
  assert.equal(sync(partial,{pick:['a|新位置|新理由']}).phase,'selected');
  const revise=sync(partial,{question:'修改哪一处？'});
  assert.deepEqual(revise.picks,[]);assert.deepEqual(revise.candidates,[]);
  assert.notEqual(start().key,chosen.key);
  assert.throws(()=>start({review:true,pick:['a|top|use']}),/回看/);
  assert.throws(()=>start({phase:'suggested'}),/候选/);
  assert.equal(sync(start({candidate:['b']}),{phase:'suggested'}).candidates.length,1);
});

test('search merges only into an active selection in this thread and never writes to review or scoped boards',async t=>{
  const root=await sandbox(t),old={...process.env};
  t.after(()=>{for(const key of ['MOTION_ATLAS_BOARDS','CODEX_THREAD_ID'])if(old[key])process.env[key]=old[key];else delete process.env[key]});
  process.env.MOTION_ATLAS_BOARDS=root;
  process.env.CODEX_THREAD_ID=randomUUID();
  const dir=directory(),state=start(),file=path.join(dir,'state.json');
  assert.notEqual(dir,directory(true));
  await mkdir(dir);
  await atomic(path.join(dir,'host.json'),JSON.stringify({port:11999}));
  await saveState(dir,state,11999);
  await Promise.all([trackSearch([catalog[0]]),trackSearch(catalog)]);
  assert.deepEqual((await readJSON(file)).candidates.map(x=>x.id),['a','b']);
  const selected=sync(state,{scope:'a'});
  await saveState(dir,selected,11999);
  assert.equal(await trackSearch([catalog[1]]),undefined);
  assert.deepEqual((await readJSON(file)).candidates.map(x=>x.id),['a']);
  process.env.CODEX_THREAD_ID=randomUUID();
  assert.notEqual(dir,directory());
  assert.equal(await trackSearch(catalog),undefined);
});

test('private read-only route, revision changes, stale send receipts, Markdown and historical review',async t=>{
  const dir=await sandbox(t),instance=randomUUID();
  const handoff=createHandoff(catalog,{target:async()=>({name:'test'}),formats:async()=>({a:'reel'}),queue:()=>assert.fail('must not send')});
  const board=createBoard({dir,instance,root:dir,handoff,refreshOriginals:async()=>{}});
  const server=createServer((req,res)=>board.route(req,res,new URL(req.url,'http://localhost'),(res,n,body)=>{
    res.writeHead(n);res.end(JSON.stringify(body));
  }));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const {port}=server.address(),url='http://127.0.0.1:'+port+'/api/board';
  assert.deepEqual(await (await fetch(url+'/identity')).json(),{instance,version:boardVersion});
  const state={...start({pick:['a|卡片|操作反馈'],candidate:['b'],brief:'[隐藏](https://example.org)'}),instance};
  await saveState(dir,state,port);
  const panel=await readFile(panelFile(dir),'utf8');
  assert.ok(panel.includes('/#board/'+state.key));
  assert.ok(panel.includes('Panel')&&!panel.includes('Graph'));
  assert.ok(!panel.includes('[隐藏](https://example.org)'));
  const headers={'X-Motion-Board':state.key};
  assert.equal((await fetch(url)).status,404);
  assert.equal((await fetch(url,{method:'POST',headers})).status,403);
  assert.equal((await fetch(url,{headers:{...headers,Origin:'https://example.org'}})).status,403);
  const first=await fetch(url,{headers}),data=await first.json();
  assert.ok(data.ticket&&!data.key&&!data.instance);
  assert.equal((await fetch(url,{headers:{...headers,'If-None-Match':first.headers.get('etag')}})).status,304);
  assert.equal((await (await fetch(url,{headers})).json()).ticket,data.ticket);
  const draft=await handoff.prepare({ticket:data.ticket,ids:['a']});
  const details=JSON.parse(draft.message.split('\n')[2]);
  assert.equal(details.工作台,'调整本次会话选材');
  assert.equal(details.候选[0].preview,'官网实录');
  assert.deepEqual(details.候选.map(x=>x.id),['a']);
  await assert.rejects(handoff.prepare({ticket:data.ticket,ids:['c']}),/本次/);
  await saveState(dir,sync(state,{applied:'a'}),port);
  await board.read();
  await assert.rejects(handoff.send({key:draft.key}),/过期/);
  await assert.rejects(handoff.prepare({ticket:data.ticket,ids:['a']}),/过期/);
  const history={...start({review:true,candidate:['b|导航']}),instance};
  await saveState(dir,history,port);
  assert.equal((await fetch(url,{headers})).status,404);
  const review=await (await fetch(url,{headers:{'X-Motion-Board':history.key}})).json();
  assert.equal(review.phase,'review');assert.equal(review.ticket,undefined);
});

test('collected results remain separate from scoped choices and review links stay local',()=>{
  const own=new Map(index);
  own.set('own-example',{id:'own-example',name:'Example',original:{renderer:'frames'}});
  const state=start({scope:'a',pick:['a|卡片|突出所选']});
  const result='own-example|主图|三秒循环';
  const delivered=evolve(state,{result:[result+'|http://127.0.0.1:4000/test/']},own);
  assert.equal(delivered.results[0].id,'own-example');
  assert.equal(delivered.results[0].url,'http://127.0.0.1:4000/test/');
  assert.deepEqual(delivered.candidates.map(x=>x.id),['a']);
  assert.deepEqual(delivered.picks.map(x=>x.id),['a']);
  assert.throws(()=>evolve(state,{result:['a|主图|静态图']},own),/已收录/);
  for(const url of ['https://example.org','http://127.0.0.1:4000/?secret=1','javascript:alert(1)']){
    assert.throws(()=>evolve(state,{result:[result+'|'+url]},own),/本机预览/);
  }
  const review=evolve(start({review:true}),{review:true,result:[result]},own);
  assert.equal(review.phase,'review');
  assert.deepEqual(review.picks,[]);
  assert.deepEqual(sync(delivered,{question:'重做？'}).results,[]);
});
