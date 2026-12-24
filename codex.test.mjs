import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

// This test process must never invoke a real model, even on a logged-in machine.
const dir=await mkdtemp(path.join(tmpdir(),'motion-atlas-fixture-'));
const fixture=path.join(dir,'fake-cli.cjs');
await writeFile(fixture,[
  'let input="";',
  'process.stdin.setEncoding("utf8");',
  'process.stdin.on("data",chunk=>input+=chunk);',
  'process.stdin.on("end",()=>{',
  '  if(input.includes("fixture-failure")){',
  '    console.log(JSON.stringify({type:"turn.failed",error:{message:"network connection interrupted"}}));',
  '    process.exitCode=1;return;',
  '  }',
  '  const value={phase:"ask",focus:"style",question:"喜欢哪种风格？",options:["克制","活泼"],matches:[{id:"rb-aurora"}]};',
  '  console.log(JSON.stringify({type:"item.completed",item:{type:"agent_message",text:JSON.stringify(value)}}));',
  '});'
].join('\n'));
after(async()=>{await unlink(fixture);await rmdir(dir)});
process.env.CODEX_CLI_JS=fixture;
process.env.MOTION_DIAGNOSTICS='off';
const {classify,decodeOutput,validateResult,problem,withRetry}=await import('./codex.mjs');
const {server}=await import('./server.mjs');

test('CLI distinguishes login, usage, configuration, transport and schema failures',()=>{
  for(const [message,code] of [
    ['unknown feature plugin','config'],['401 unauthorized','auth'],['rate limit 429','quota'],
    ['502 Bad Gateway','service'],['Cannot find module','missing'],['connection timed out','timeout'],
    ['stream disconnected','network']
  ])assert.equal(classify(message),code);
  const completed=JSON.stringify({type:'item.completed',item:{type:'agent_message',text:'{"ok":true}'}});
  assert.deepEqual(decodeOutput('warning\n'+completed,0,''),{ok:true});
  assert.throws(()=>decodeOutput(completed+'\n{"type":"turn.failed","message":"connection lost"}',0,''),{code:'network'});
  assert.throws(()=>decodeOutput('no final message',0,''),{code:'invalid'});
});

test('one automatic retry for transient problems, none for login, quota or user cancellation',async()=>{
  for(const code of ['timeout','network','service','invalid']){
    const logs=[];
    const response=await withRetry(async attempt=>{if(attempt===1)throw problem(code);return 'done'},
      {delay:0,log:event=>logs.push(event)});
    assert.equal(response,'done');
    assert.deepEqual(logs.map(x=>x.code),[code,'ok']);
    assert.deepEqual(Object.keys(logs[0]).sort(),['attempt','code','elapsedMs']);
  }
  for(const code of ['auth','quota','missing','config','failed','cancelled','timeout']){
    let runs=0;
    await assert.rejects(withRetry(async()=>{runs++;throw problem(code)},{delay:0,log:()=>{}}),
      {code,attempts:code==='timeout'?2:1});
    assert.equal(runs,code==='timeout'?2:1);
  }
  const controller=new AbortController();
  let calls=0;
  await assert.rejects(withRetry(async()=>{calls++;controller.abort();throw problem('network')},
    {signal:controller.signal,log:()=>{}}),{code:'cancelled'});
  assert.equal(calls,1);
});

test('only valid, distinct matches in scope survive and a direct request cannot return a question',()=>{
  const pool=[{id:'a'}];
  assert.throws(()=>validateResult({phase:'ask',question:'?',options:['a','b']},pool,{direct:true}),{code:'invalid'});
  assert.throws(()=>validateResult({phase:'ask',question:'?',options:['a','a']},pool),{code:'invalid'});
  assert.throws(()=>validateResult({phase:'recommend',matches:[{id:'b'}]},pool),{code:'invalid'});
  const {matches}=validateResult({phase:'recommend',matches:[{id:'b'},{id:'a'},{id:'a'}]},pool);
  assert.deepEqual(matches.map(x=>x.id),['a']);
});

test('stream hides provisional matches and distinguishes follow-up, failure and explicit local recovery',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  const request=(content,local=false)=>fetch(base+'/api/interview',{method:'POST',
    headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},
    body:JSON.stringify({transcript:[{role:'user',content}],local})});
  const events=async response=>{
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-type'),/ndjson/);
    return (await response.text()).trim().split('\n').map(JSON.parse);
  };
  const ask=await events(await request('想给作品集加动效'));
  assert.deepEqual(ask.map(x=>x.event),['progress','result']);
  assert.equal(ask[1].response.phase,'ask');
  assert.deepEqual(ask[1].response.matches,[]);
  const response=await request('fixture-failure');
  const busy=await request('第二个查询');
  assert.equal(busy.status,429);
  const recovered=await (await request('推荐三款背景',true)).json();
  assert.equal(recovered.mode,'local');
  assert.equal(recovered.matches.length,3);
  const failure=await events(response);
  assert.ok(failure.every(x=>x.event!=='result'&&!x.matches&&!x.response));
  assert.equal(failure.at(-1).attempts,2);
  assert.equal(failure.at(-1).code,'network');
  assert.equal(failure.at(-1).event,'failure');
  const status=await (await fetch(base+'/api/status')).json();
  assert.equal(status.codex.last.code,'network');
  assert.ok(!JSON.stringify(status).includes('fixture-failure'));
});
