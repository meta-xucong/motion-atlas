import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const thread='11111111-1111-4111-8111-111111111111';
const dir=await mkdtemp(join(tmpdir(),'atlas-cli-'));
const file=join(dir,'fixture.cjs'),log=join(dir,'calls.jsonl');
await writeFile(log,'');
await writeFile(file,[
  "const fs=require('node:fs');",
  "const log=x=>fs.appendFileSync("+JSON.stringify(log)+",JSON.stringify(x)+'\\n');",
  "if(process.argv[2]==='app-server'){",
  " require('node:readline').createInterface({input:process.stdin}).on('line',line=>{",
  " const {id,method,params}=JSON.parse(line);",
  " if(id===1)console.log(JSON.stringify({id,result:{}}));",
  " if(id===2){log({method,params});console.log(JSON.stringify({id,result:{thread:{id:params.threadId,cwd:'atlas-demo',name:'演示会话'}}}))}",
  " });",
  "}else if(process.argv[2]==='queue'){",
  " if(process.argv[6]==='fail')process.exit(3);",
  " if(process.argv[6]==='warn')console.error('WARN resume failed');",
  " else log(process.argv.slice(2));",
  "}else process.exit(2);"
].join('\n'));
// Node runs this file in a separate test process. Never use the native CLI or any real thread.
process.env.CODEX_CLI_JS=file;
process.env.MOTION_CODEX_THREAD_ID=thread;
process.env.MOTION_DIAGNOSTICS='off';
const {server}=await import('./server.mjs');
const {createHandoff,enqueue}=await import('./handoff.mjs');
const {draftUri}=await import('./codex-draft.mjs');
const {cliCommand}=await import('./codex.mjs');
assert.deepEqual(cliCommand,[process.execPath,file]);
test.after(async()=>{
  if(server.listening)await new Promise(resolve=>server.close(resolve));
  await unlink(file);await unlink(log);await rmdir(dir);
});

test('HTTP selection to isolated queue uses one verified target, server IDs, exact text and a single submit',async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const headers={Origin:base,'Content-Type':'application/json','X-Motion-Atlas':'selection'};
  async function post(route,body,expect=200,h=headers){
    const r=await fetch(base+'/api/'+route,{method:'POST',headers:h,body:JSON.stringify(body)});
    const data=await r.json();
    assert.equal(r.status,expect,data.error);
    return data;
  }
  const result=await post('interview',{local:true,transcript:[{role:'user',content:'排除粒子，科技官网首屏要极光背景'}]});
  assert.equal(result.matches.length,3);
  const {ticket}=result;
  assert.ok(ticket);
  const id='ac-aurora-background',route='handoff/prepare',payload={ticket,ids:[id],goal:'给我的官网用「极光」 "Atlas" & demo'};
  await post(route,payload,403,{...headers,Origin:'https://example.org'});
  await post(route,payload,403,{'Content-Type':'application/json'});
  await post(route,{ticket,ids:[id,id]},400);
  await post(route,{ticket,ids:[]},400);
  await post(route,{ticket,ids:['rb-liquid-ether'],example:'magic'},400);
  await post(route,{ticket,ids:['magic'],example:'magic'},400);
  await post(route,{example:'magic',ids:['motion']},400);
  await post('handoff/send',{key:'unknown'},409);
  const draft=await post(route,payload);
  assert.ok(draft.key);
  await post('handoff/fill',{key:draft.key},409);
  await post('handoff/fill',{key:'unknown'},409);
  await post('handoff/fill',{key:draft.key},403,{...headers,Origin:'https://example.org'});
  await post(route,{...payload,mode:'other'},400);
  const manual=await post(route,{...payload,mode:'fill'});
  assert.equal(manual.mode,'fill');
  assert.equal(manual.message,draft.message);
  await post('handoff/send',{key:manual.key},409);
  assert.deepEqual(draft.target,{name:'演示会话',project:'atlas-demo',suffix:thread.slice(-6)});
  const details=JSON.parse(draft.message.split('\n')[2]);
  assert.deepEqual(details.候选.map(x=>x.id),[id]);
  assert.equal(details.候选[0].name,'Aurora Background');
  assert.equal(details.需求,payload.goal);
  assert.match(draft.message,/禁止扩大候选/);
  const calls=async()=>(await readFile(log,'utf8')).trim().split('\n').map(s=>JSON.parse(s));
  const check={method:'thread/read',params:{threadId:thread,includeTurns:false}};
  assert.deepEqual(await calls(),[check]);
  const send=()=>post('handoff/send',{key:draft.key,ids:['rb-aurora'],thread:'bad',message:'bad'});
  const outcomes=await Promise.all([send(),send(),send()]);
  assert.ok(outcomes.every(x=>x.queued&&!x.warning));
  assert.deepEqual(await calls(),[check,['queue','--thread',thread,'--message',draft.message,'--resume']]);
  const single=await post(route,{example:'magic',ids:['magic']});
  assert.deepEqual(JSON.parse(single.message.split('\n')[2]).候选.map(x=>x.id),['magic']);
});

test('questions never issue tickets, unbound sessions allow copying only, drafts and batches expire',async()=>{
  let time=0;
  const make=target=>createHandoff([],{target,thread,now:()=>time,queue:()=>assert.fail('must not send')});
  const offline=make(async()=>null);
  assert.equal(offline.issue({phase:'ask',matches:[]},'').ticket,undefined);
  const sample={example:'magic',ids:['magic']};
  const copy=await offline.prepare(sample);
  assert.equal(copy.key,undefined);
  assert.equal(copy.target,null);
  assert.match(copy.message,/Magic UI/);
  const live=make(async()=>({name:'Test'}));
  const ticket=live.issue({phase:'recommend',toolMatches:[{id:'magic'}]},'流光').ticket;
  const draft=await live.prepare({ids:sample.ids,ticket});
  time+=610000;
  await assert.rejects(live.send(draft),{status:409});
  time+=6*3600000;
  await assert.rejects(live.prepare({ids:sample.ids,ticket}),{status:409});
});

test('queue failure and a successful enqueue with resume warning have different states',async()=>{
  await assert.rejects(enqueue(thread,'fail',[process.execPath,file]),{status:502});
  assert.deepEqual(await enqueue(thread,'warn',[process.execPath,file]),{queued:true,warning:true});
});

test('manual action opens only the verified composer with the exact encoded selection',async()=>{
  const calls=[];
  let time=100;
  const service=createHandoff([],{
    thread,now:()=>time,target:async()=>({name:'测试会话'}),queue:()=>assert.fail('must not queue'),
    fill:async(id,message)=>{calls.push(draftUri(id,message));return {opened:true}}
  });
  const payload={example:'magic',ids:['magic'],mode:'fill',goal:'中文 + 100% & # ?path=else / 标题 🎨 "引号" C:\\demo **粗体** ```'};
  const draft=await service.prepare(payload);
  const request={key:draft.key,mode:'send',thread:'other',message:'other'};
  const results=await Promise.all([service.prefill(request),service.prefill(request)]);
  assert.deepEqual(results,[{opened:true},{opened:true}]);
  assert.equal(calls.length,1);
  const uri=new URL(calls[0]);
  assert.equal(uri.protocol,'codex:');
  assert.equal(uri.hostname,'threads');
  assert.equal(uri.pathname,'/'+thread);
  assert.deepEqual([...uri.searchParams.keys()],['prompt']);
  const prompt=uri.searchParams.get('prompt');
  const block=/^```json\n([^\n]+)\n```$/m;
  assert.match(prompt,block);
  assert.equal(JSON.parse(prompt.match(block)[1]).需求,payload.goal);
  assert.equal(prompt.replace(block,'$1'),draft.message);
  assert.equal(draft.message.split('\n').length,4);
  assert.equal(new URL(draftUri(thread,'只有文字')).searchParams.get('prompt'),'只有文字');
  assert.equal(uri.hash,'');
  assert.throws(()=>draftUri('new?prompt=bad','test'));
  await assert.rejects(service.send(request),{status:409});
  time+=610000;
  await assert.rejects(service.prefill(request),{status:409});
});

test('unavailable composer never falls through to enqueue',async()=>{
  let queued=0;
  const service=createHandoff([],{
    thread,target:async()=>({name:'测试会话'}),queue:async()=>{queued++},fill:async()=>({opened:false})
  });
  const draft=await service.prepare({example:'magic',ids:['magic'],mode:'fill'});
  assert.deepEqual(await service.prefill(draft),{opened:false});
  await assert.rejects(service.send(draft),{status:409});
  assert.equal(queued,0);
});

test('explicitly selected static references retain their label in the Codex draft',async()=>{
  const id='sample-layout';
  const handoff=createHandoff([{id,source:'Example',name:'Example',referenceKind:'static'}],
    {target:async()=>null,queue:()=>assert.fail('must not send')});
  const {ticket}=handoff.issue({phase:'recommend',mode:'browse',matches:[{id}]},'静态参考');
  const draft=await handoff.prepare({ticket,ids:[id]});
  assert.equal(JSON.parse(draft.message.split('\n')[2]).候选[0].preview,'静态参考');
  assert.match(draft.message,/静态参考只用于布局/);
});
