import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {setTimeout as wait} from 'node:timers/promises';
import {createGrillService,grillOptions} from './grill-service.mjs';
import {classify,problem} from './codex.mjs';

const model='test-model',schema={type:'object',properties:{question:{type:'string'}}};
const features={apps:false,plugins:false,hooks:false,shell_tool:false,multi_agent:false};
const config={features,web_search:'disabled',mcp_servers:{local:{args:['private']}}};
const ready={model,modelProvider:'openai',reasoningEffort:'low',serviceTier:'default',
  approvalPolicy:'never',sandbox:{type:'readOnly',networkAccess:false}};

// Exercise protocol failures locally without spawning a CLI or reading credentials.
function fixture(t,{change={},reply='ok',startupMs,idleMs,warmMs,auto=false,effective={}}={}){
  const processes=[],calls=[];
  let seq=0;
  function launch(bin,args,opts){
    const child=Object.assign(new EventEmitter(),{
      stdin:new PassThrough(),stdout:new PassThrough(),stderr:new PassThrough(),args,opts
    });
    processes.push(child);
    const emit=ev=>{
      const wire=JSON.stringify(ev);
      child.stdout.write(wire.slice(0,6));
      child.stdout.write(wire.slice(6)+'\r\n');
    };
    child.stdin.setEncoding('utf8').on('data',line=>{
      const call=JSON.parse(line),{method,params,id}=call;
      calls.push(call);
      queueMicrotask(()=>{
        const ack=result=>emit({id,result});
        if(method==='initialize'&&reply!=='hang')ack({});
        if(method==='config/read')ack({config:{...config,...effective}});
        if(method==='model/list')ack({data:[]});
        if(method==='thread/start')ack({...ready,thread:{id:'thread-'+(++seq),ephemeral:true},...change});
        if(method!=='turn/start')return;
        const threadId=params.threadId,turnId='turn-'+seq;
        const event=(method,data)=>emit({method,params:{threadId,turnId,...data}});
        ack({turn:{id:turnId}});
        event('turn/started',{turn:{id:turnId}});
        if(reply==='slow')return;
        if(reply==='reroute')return event('model/rerouted',{fromModel:model,toModel:'different'});
        if(reply==='lost')return child.emit('close',1);
        emit({method:'item/tool/call',id:921,params:{}});
        const text=reply==='bad'?'broken':JSON.stringify({question:'第'+seq+'问？'});
        event('item/completed',{item:{type:'agentMessage',text,phase:'final_answer'}});
        const extra={type:'agentMessage',text:'{}'};
        event('item/completed',{threadId:'other',item:extra});
        event('item/completed',{turnId:'other',item:extra});
        event('item/completed',{item:{...extra,phase:'commentary'}});
        const error=reply==='auth'?{message:'401 unauthorized'}:null;
        event('turn/completed',{turn:{id:turnId,status:error?'failed':'completed',error}});
      });
    });
    return child;
  }
  const service=createGrillService({cli:['fake'],model:auto?undefined:model,schema,launch,problem,classify,startupMs,idleMs,warmMs});
  t.after(()=>service.close());
  return {processes,calls,service,params:method=>calls.filter(c=>c.method===method).map(c=>c.params)};
}

test('resident Grill reuses stdio but isolates each full transcript and releases both threads',async t=>{
  const {service,processes,params,calls}=fixture(t);
  const prompts=['网站\n选项 1','视频改为 30 秒'];
  for(const [i,prompt] of prompts.entries()){
    assert.deepEqual(await service.run(prompt,null,1500),{question:'第'+(i+1)+'问？'});
  }
  assert.equal(processes.length,1);
  assert.equal(params('initialize').length,1);
  assert.ok(processes[0].args.includes('stdio://'));
  assert.equal(processes[0].opts.env.CODEX_THREAD_ID,undefined);
  assert.equal(params('thread/start').length,2);
  for(const r of params('thread/start')){
    assert.equal(r.ephemeral,true);
    assert.equal(r.sandbox,'read-only');
    assert.deepEqual(r.config.mcp_servers,{local:{enabled:false}});
  }
  assert.deepEqual(params('turn/start'),prompts.map((text,i)=>({
    threadId:'thread-'+(i+1),model,effort:'low',outputSchema:schema,input:[{type:'text',text,text_elements:[]}]
  })));
  assert.deepEqual(params('thread/unsubscribe'),[{threadId:'thread-1'},{threadId:'thread-2'}]);
  assert.equal(calls.filter(x=>x.id===921&&x.error?.code===-32601).length,2);
  service.close();
  assert.equal(processes[0].stdin.writableEnded,true);
});

test('resident Grill checks model, reasoning, privacy and permissions before sending any input',async t=>{
  for(const change of [{model:'other'},{reasoningEffort:'minimal'},{thread:{id:'saved',ephemeral:false}},
    {sandbox:{type:'readOnly',networkAccess:true}},{approvalPolicy:'on-request'},{modelProvider:'other'}]){
    const {service,params}=fixture(t,{change});
    await assert.rejects(service.run('private',null,1500),{code:'config',beforeTurn:true});
    assert.equal(params('turn/start').length,0);
    assert.equal(service.active(),false);
  }
});

test('resident Grill distinguishes a stalled startup from failed or rerouted accepted turns',async t=>{
  for(const [reply,code] of [['hang','timeout'],['bad','invalid'],['lost','network'],['auth','auth'],['reroute','config']]){
    const {service,params}=fixture(t,{reply,startupMs:100});
    await assert.rejects(service.run('question',null,1500),{code,beforeTurn:reply==='hang'});
    assert.equal(params('turn/start').length,reply==='hang'?0:1);
    assert.equal(service.active(),false);
  }
});

test('resident Grill interrupts cancelled and timed out turns and ignores retired processes',async t=>{
  const {service,processes,params}=fixture(t,{reply:'slow'});
  const c=new AbortController();
  const first=service.run('a',c.signal,1500);
  await new Promise(resolve=>setImmediate(resolve));
  await assert.rejects(service.run('busy',null,1500),{code:'failed'});
  c.abort();
  await assert.rejects(first,{code:'cancelled',beforeTurn:false});
  const second=service.run('b',null,100);
  processes[0].emit('close',1);
  await assert.rejects(second,{code:'timeout',beforeTurn:false});
  assert.deepEqual(params('turn/interrupt'),[{threadId:'thread-1',turnId:'turn-1'},{threadId:'thread-2',turnId:'turn-2'}]);
  assert.equal(service.active(),false);
  await assert.rejects(service.run('c',c.signal,1500),{code:'cancelled'});
  assert.equal(processes.length,2);
});

test('resident Grill retires idle hosts and restarts on demand',async t=>{
  const {service,processes}=fixture(t,{idleMs:25});
  await service.run('a',null,1500);
  assert.equal(service.active(),true);
  await wait(55);
  assert.equal(service.active(),false);
  await service.run('b',null,1500);
  assert.equal(processes.length,2);
  assert.equal(processes[0].stdin.writableEnded,true);
});

const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('fresh installs select automatic prewarming, while local and environment overrides take priority',()=>{
  assert.deepEqual(grillOptions({},{}),{model:undefined,prewarm:true});
  assert.deepEqual(grillOptions({transport:'resident',prewarm:false},{}),{model:undefined,prewarm:false});
  const local={model:'pinned',transport:'resident',prewarm:true};
  assert.deepEqual(grillOptions(local,{}),{model:'pinned',prewarm:true});
  assert.deepEqual(grillOptions(local,{MOTION_GRILL_MODEL:'alternative'}),{model:'alternative',prewarm:true});
  assert.equal(grillOptions(local,{MOTION_GRILL_TRANSPORT:'exec'}),null);
  for(const bad of [null,[],{transport:'exec'},{transport:'unknown'},{model:'--bad'},{model:'<MODEL_ID>'}]){
    assert.equal(grillOptions(bad,{}),null);
  }
});

test('auto selects the CLI thread model even if no model is pinned in effective config',async t=>{
  for(const configured of ['account-model',null]){
    const {service,params}=fixture(t,{auto:true,effective:{model:configured},change:{model:'account-model'}});
    assert.deepEqual(service.selection(),{source:'auto',model:null});
    service.warm();
    await flush();
    assert.equal(service.status().state,'ready');
    assert.deepEqual(service.selection(),{source:'auto',model:'account-model'});
    assert.equal(service.execModel(),'account-model');
    assert.equal(params('turn/start').length,0);
    assert.equal(params('model/list').length,0);
    assert.ok(!('model' in params('thread/start')[0]));
    assert.ok(!('modelProvider' in params('thread/start')[0]));
    await service.run('website',null,1500);
    assert.equal(service.status().lastUse,'hit');
    assert.equal(params('turn/start')[0].model,'account-model');
  }
});

test('auto validates the resolved provider and model before forwarding a prompt',async t=>{
  for(const {effective,change} of [
    {effective:{model:'expected'},change:{model:'different'}},
    {effective:{model:null},change:{model:''}},
    {effective:{model:null},change:{model:'--not-a-model'}},
    {effective:{model_provider:'custom'},change:{modelProvider:'openai'}},
    {effective:{model_provider:'openai'},change:{modelProvider:'custom'}}
  ]){
    const {service,params}=fixture(t,{auto:true,effective,change});
    await assert.rejects(service.run('private',null,1500),{code:'config',beforeTurn:true});
    assert.equal(params('turn/start').length,0);
    assert.equal(service.selection().model,null);
    if(effective.model_provider)assert.equal(service.canExec(),false);
  }
  const custom=fixture(t,{auto:true,effective:{model_provider:'custom'},change:{modelProvider:'custom',model:'family/model:free'}});
  await custom.service.run('video',null,1500);
  assert.equal(custom.params('turn/start')[0].model,'family/model:free');
  assert.equal(custom.service.canExec(),false);
});

test('an explicit model still overrides the CLI and failed prewarms are not repeated on immediate submission',async t=>{
  const manual=fixture(t,{effective:{model:'account-default'}});
  await manual.service.run('test',null,1500);
  assert.equal(manual.params('thread/start')[0].model,model);
  assert.deepEqual(manual.service.selection(),{source:'override',model});
  const broken=fixture(t,{auto:true,effective:{model:'preferred'},change:{model:'other'}});
  broken.service.warm();
  await flush();
  assert.equal(broken.service.status().error,'config');
  await assert.rejects(broken.service.run('query',null,1500),{code:'config',beforeTurn:true});
  assert.equal(broken.processes.length,1);
  assert.equal(broken.service.execModel(),'preferred');
  assert.equal(broken.params('turn/start').length,0);
});

test('opening multiple workbenches prepares one validated empty thread without any prompt or turn',async t=>{
  const {service,params,processes}=fixture(t);
  service.warm();
  service.warm();
  assert.equal(service.status().state,'starting');
  await flush();
  service.warm();
  assert.equal(processes.length,1);
  assert.equal(params('thread/start').length,1);
  assert.equal(params('turn/start').length,0);
  assert.equal(params('model/list').length,0);
  assert.equal(service.status().state,'ready');
  processes[0].stderr.write('failed to refresh available mo');
  processes[0].stderr.write('dels: request timed out\nfailed to refresh available models: other\n');
  assert.equal(service.status().catalogTimeouts,1);
  await service.run('网站',null,1500);
  assert.equal(service.status().lastUse,'hit');
  assert.equal(service.status().state,'idle');
  await service.run('视频',null,1500);
  assert.equal(service.status().lastUse,'cold');
  assert.deepEqual(params('turn/start').map(p=>[p.threadId,p.input[0].text]),[['thread-1','网站'],['thread-2','视频']]);
  assert.equal(params('thread/unsubscribe').length,2);
});

test('immediate submit claims initialization, suppressing duplicate launches and turns',async t=>{
  const {service,params,processes}=fixture(t);
  service.warm();
  const answer=service.run('first',null,1500);
  service.warm();
  assert.deepEqual(await answer,{question:'第1问？'});
  assert.equal(service.status().lastUse,'joined');
  assert.equal(processes.length,1);
  assert.equal(params('thread/start').length,1);
  assert.equal(params('turn/start').length,1);
  assert.equal(params('turn/start')[0].input[0].text,'first');
});

test('aborted joins, failed preflight and close never send a warm-up turn',async t=>{
  const {service,params}=fixture(t);
  service.warm();
  const ctl=new AbortController();
  const run=service.run('cancel',ctl.signal,1500);
  ctl.abort();
  await assert.rejects(run,{code:'cancelled',beforeTurn:true});
  service.warm();
  service.close();
  await flush();
  assert.equal(params('turn/start').length,0);
  assert.equal(service.active(),false);
  const bad=fixture(t,{change:{model:'wrong'}});
  bad.service.warm();
  await flush();
  bad.service.warm();
  assert.equal(bad.processes.length,1);
  assert.equal(bad.service.active(),false);
  assert.equal(bad.params('turn/start').length,0);
});

test('expired warm threads are released and never reused',async t=>{
  const {service,params}=fixture(t,{warmMs:25});
  service.warm();
  await flush();
  await wait(60);
  assert.equal(service.active(),true);
  assert.deepEqual(params('thread/unsubscribe'),[{threadId:'thread-1'}]);
  await service.run('fresh',null,1500);
  assert.equal(params('turn/start')[0].threadId,'thread-2');
  assert.equal(service.status().lastUse,'cold');
});

test('Grill delivers safe drafts before completion and ignores other turns and items',async t=>{
  const {service,processes}=fixture(t,{reply:'slow'});
  let done=false;
  const drafts=[];
  const answer=service.run('需求',null,2000,{draft:d=>drafts.push(d)}).finally(()=>{done=true});
  await flush();
  const send=(method,params)=>processes[0].stdout.write(JSON.stringify({
    method,params:{threadId:'thread-1',turnId:'turn-1',...params}
  })+'\n');
  const item={id:'a',type:'agentMessage',phase:'final_answer',text:''};
  send('item/started',{item});
  const delta='{"phase":"ask","domain":"web","summary":"作品","question":"想';
  for(const extra of [{threadId:'other'},{turnId:'other'},{itemId:'other'}]){
    send('item/agentMessage/delta',{itemId:'a',delta,...extra});
  }
  send('item/agentMessage/delta',{itemId:'a',delta});
  await wait(15);
  assert.equal(drafts.at(-1).question,'想');
  assert.equal(done,false);
  const tail='做什么？","options":["A","B"]}';
  send('item/agentMessage/delta',{itemId:'a',delta:tail});
  send('item/completed',{item:{...item,text:delta+tail}});
  await flush();
  assert.deepEqual(drafts.at(-1).options,['A','B']);
  assert.equal(done,false);
  send('turn/completed',{turn:{id:'turn-1',status:'completed'}});
  assert.deepEqual(await answer,JSON.parse(delta+tail));
});

test('catalog timeout check runs only while idle and cannot loop or submit a turn',async t=>{
  const {service,params,processes}=fixture(t);
  service.warm();
  await flush();
  const warn=()=>processes[0].stderr.write('failed to refresh available models: request timed out\n');
  warn();warn();
  await wait(330);
  assert.equal(params('model/list').length,1);
  assert.equal(params('turn/start').length,0);
  warn();
  await wait(330);
  assert.equal(params('model/list').length,1);
  await service.run('test',null,1500);
  assert.equal(service.status().lastUse,'hit');
  assert.equal(params('turn/start').length,1);
});
