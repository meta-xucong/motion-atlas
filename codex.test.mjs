import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,unlink,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

// This test process must never invoke a real model, even on a logged-in machine.
const dir=await mkdtemp(path.join(tmpdir(),'motion-atlas-fixture-'));
const fixture=path.join(dir,'fake-cli.cjs');
const gate=path.join(dir,'wait-for-client');
await writeFile(fixture,[
  'if(process.argv.includes("app-server")){',
  '  if(process.env.ATLAS_FIXTURE_PROVIDER){',
  '    require("node:readline").createInterface({input:process.stdin}).on("line",line=>{',
  '      const {id,method}=JSON.parse(line);',
  '      if(method==="initialize")console.log(JSON.stringify({id,result:{}}));',
  '      if(method==="config/read"){',
  '        const features={apps:false,plugins:false,hooks:false,shell_tool:false,multi_agent:false};',
  '        const config={features,model:"same-model",model_provider:process.env.ATLAS_FIXTURE_PROVIDER,web_search:"disabled"};',
  '        console.log(JSON.stringify({id,result:{config}}));',
  '      }',
  '      if(method==="thread/start")console.log(JSON.stringify({id,error:{message:"unexpected argument"}}));',
  '    });return;',
  '  }',
  '  process.stdin.once("data",data=>console.log(JSON.stringify({id:JSON.parse(data).id,error:{message:"unexpected argument"}})));',
  '  return;',
  '}',
  'let input="";',
  'process.stdin.setEncoding("utf8");',
  'process.stdin.on("data",chunk=>input+=chunk);',
  'process.stdin.on("end",()=>{',
  '  if(input.includes("fixture-grill-")){',
  '    const emit=question=>console.log(JSON.stringify({type:"item.completed",item:{type:"agent_message",text:JSON.stringify({phase:"ask",domain:"web",question,options:[]})}}));',
  '    if(input.includes("fixture-grill-legacy"))return emit("旧版问题？");',
  '    if(input.includes("fixture-grill-fallback"))return emit(process.argv[process.argv.indexOf("--model")+1]==="same-model"?"同模型？":"模型不符？");',
  '    emit("中途消息？");',
  '    console.log(JSON.stringify({type:"item.completed",item:{type:"reasoning",text:"turn.completed"}}));',
  '    if(input.includes("fixture-grill-failed")){',
  '      console.log(JSON.stringify({type:"turn.failed",error:{message:"401 unauthorized"}}));return;',
  '    }',
  '    if(input.includes("fixture-grill-bad")){',
  '      emit("两个问题？要一起问吗？");console.log(JSON.stringify({type:"turn.completed"}));return;',
  '    }',
  '    const hold=setInterval(()=>{if(!require("node:fs").existsSync(require("node:path").join(__dirname,"wait-for-client")))clearInterval(hold)},20);',
  '    setTimeout(()=>{clearInterval(hold);process.exitCode=1},5000).unref();',
  '    setTimeout(()=>{',
  '      emit("完整问题？");process.stdout.write("{\\"type\\":\\"turn.com");',
  '      setTimeout(()=>process.stdout.write("pleted\\"}\\r\\n"),20);',
  '    },20);return;',
  '  }',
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
process.env.MOTION_GRILL_TRANSPORT='exec';
const {askGrill,classify,decodeOutput,validateResult,problem,withRetry}=await import('./codex.mjs');
const {server}=await import('./server.mjs');

const interview=(name,signal)=>askGrill({transcript:[{role:'user',content:'fixture-grill-'+name}],signal});
test('an unsupported resident handshake falls back to exec with the same model in one attempt',async t=>{
  const prior=process.env.MOTION_GRILL_MODEL;
  process.env.MOTION_GRILL_TRANSPORT='resident';
  process.env.MOTION_GRILL_MODEL='same-model';
  const resident=await import('./codex.mjs?resident-test');
  process.env.MOTION_GRILL_TRANSPORT='exec';
  if(prior===undefined)delete process.env.MOTION_GRILL_MODEL;
  else process.env.MOTION_GRILL_MODEL=prior;
  t.after(resident.closeGrill);
  assert.equal(resident.diagnostics().grill.transport,'resident');
  const steps=[];
  const result=await resident.askGrill({transcript:[{role:'user',content:'fixture-grill-fallback'}],
    progress:info=>steps.push(info.attempt)});
  assert.equal(result.question,'同模型？');
  assert.deepEqual(steps,[1]);
  const status=resident.diagnostics().grill;
  assert.equal(status.transport,'resident');
  assert.equal(status.running,false);
  assert.equal(status.last,'exec');
  assert.equal(status.source,'override');
  assert.equal(status.model,null);
});

test('an unconfigured install automatically prewarms and a legacy CLI can still answer',async t=>{
  const {MOTION_GRILL_MODEL:oldModel,MOTION_GRILL_TRANSPORT:oldTransport}=process.env;
  delete process.env.MOTION_GRILL_MODEL;
  delete process.env.MOTION_GRILL_TRANSPORT;
  let automatic;
  try{automatic=await import('./codex.mjs?auto-test')}
  finally{
    if(oldModel!==undefined)process.env.MOTION_GRILL_MODEL=oldModel;
    if(oldTransport!==undefined)process.env.MOTION_GRILL_TRANSPORT=oldTransport;
  }
  t.after(automatic.closeGrill);
  const state=()=>automatic.diagnostics().grill;
  assert.equal(state().source,'auto');
  assert.equal(state().prewarm.state,'idle');
  automatic.warmGrill();
  assert.equal(state().prewarm.state,'starting');
  const result=await automatic.askGrill({transcript:[{role:'user',content:'fixture-grill-legacy'}]});
  assert.equal(result.question,'旧版问题？');
  assert.equal(state().last,'exec');
  assert.equal(state().running,false);
});

test('exec fallback keeps an auto-detected model and never reroutes a known custom provider',async t=>{
  const env={...process.env};
  try{
    delete process.env.MOTION_GRILL_MODEL;
    delete process.env.MOTION_GRILL_TRANSPORT;
    for(const provider of ['openai','custom']){
      process.env.ATLAS_FIXTURE_PROVIDER=provider;
      const automatic=await import('./codex.mjs?fallback-'+provider);
      t.after(automatic.closeGrill);
      const run=automatic.askGrill({transcript:[{role:'user',content:'fixture-grill-fallback'}]});
      if(provider==='openai'){
        assert.equal((await run).question,'同模型？');
        assert.equal(automatic.diagnostics().grill.last,'exec');
      }else{
        await assert.rejects(run,{code:'config',attempts:1});
        assert.equal(automatic.diagnostics().grill.last,'resident');
      }
    }
  }finally{
    for(const key of ['MOTION_GRILL_MODEL','MOTION_GRILL_TRANSPORT','ATLAS_FIXTURE_PROVIDER']){
      if(env[key]===undefined)delete process.env[key];
      else process.env[key]=env[key];
    }
  }
});

test('Grill waits for a split terminal event, then answers before the CLI exits',async()=>{
  // The CLI cannot exit successfully until the caller has received its answer.
  await writeFile(gate,'');
  try{
    const result=await interview('stream');
    assert.equal(result.question,'完整问题？');
    assert.equal(result.mode,'codex');
    assert.deepEqual(result.matches,[]);
  }finally{await unlink(gate)}
});

test('Grill keeps legacy CLI support and rejects failed, invalid or cancelled turns',async()=>{
  assert.equal((await interview('legacy')).question,'旧版问题？');
  await assert.rejects(interview('failed'),{code:'auth',attempts:1});
  await assert.rejects(interview('bad'),{code:'invalid',attempts:2});
  const controller=new AbortController();
  const active=interview('cancel',controller.signal);
  controller.abort();
  await assert.rejects(active,{code:'cancelled'});
});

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
  const warm=headers=>fetch(base+'/api/grill/warm',{method:'POST',headers});
  assert.equal((await warm({origin:'https://other.invalid','X-Motion-Atlas':'grill'})).status,403);
  assert.equal((await warm({origin:base})).status,403);
  assert.equal((await warm({origin:base,'X-Motion-Atlas':'grill'})).status,204);
  assert.equal((await (await fetch(base+'/api/status')).json()).codex.grill.running,false);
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
