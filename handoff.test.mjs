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
