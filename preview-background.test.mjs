import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter,once} from 'node:events';
import {fork} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createPreviewSync} from './scripts/preview-sync/background.mjs';
import {root,plan} from './scripts/preview-sync/plan.mjs';

function harness(t,env={},timing={}){
  const workers=[];
  const sync=createPreviewSync({env,delay:1,...timing,launch(file,args,options){
    const worker=Object.assign(new EventEmitter(),{
      connected:true,file,args,options,
      disconnect(){this.connected=false},
      progress(state,counts={}){this.emit('message',{type:'preview-progress',status:{state,...counts}})}
    });
    workers.push(worker);
    return worker;
  }});
  t.after(()=>sync.close());
  return {sync,workers};
}

test('preview installation is opt-out, never recursive, and idle during tests',async t=>{
  for(const env of [{MOTION_PREVIEW_SYNC:'off'},{NODE_TEST_CONTEXT:'child-v8'},{MOTION_PREVIEW_WORKER:'1'}]){
    const {sync,workers}=harness(t,env);
    sync.enable();
    assert.equal(sync.control('resume'),false);
    assert.equal(sync.status().state,'disabled');
    assert.equal(workers.length,0);
  }
  const {sync,workers}=harness(t);
  sync.enable();
  assert.equal(sync.status().state,'queued');
  assert.equal(workers.length,0);
  sync.close();
  await delay(10);
  assert.equal(workers.length,0);
});

test('one installer owns the requested scope and never inherits a Codex conversation',async t=>{
  const {sync,workers}=harness(t,{MOTION_PREVIEW_IDS:'rb-aurora',MOTION_PREVIEW_SOURCES:'rb',
    MOTION_BOARD_DIR:'board',CODEX_THREAD_ID:'thread'});
  sync.enable();sync.enable();
  await delay(15);
  assert.equal(workers.length,1);
  const worker=workers[0];
  assert.deepEqual(worker.args,['--jobs','1','--ids','rb-aurora','--sources','rb']);
  assert.equal(worker.options.env.MOTION_PREVIEW_WORKER,'1');
  assert.equal(worker.options.env.CODEX_THREAD_ID,'');
  assert.equal(worker.options.env.MOTION_BOARD_DIR,'');
  worker.progress('recording',{total:2,installed:1,pending:1});
  assert.equal(sync.control('pause'),true);
  assert.equal(worker.connected,false);
  worker.progress('failed');
  assert.deepEqual(sync.status(),{state:'paused',total:2,installed:1,pending:1});
  assert.equal(sync.control('resume'),true);
  worker.progress('failed');
  await delay(12);
  assert.equal(workers.length,1);
  worker.emit('close');
  await delay(15);
  assert.equal(workers.length,2);
  // A final queued IPC message may drain after the channel disconnects.
  workers[1].connected=false;
  workers[1].progress('complete',{total:2,kept:1,installed:1,pending:0});
  workers[1].emit('close');
  assert.equal(sync.status().state,'complete');
  assert.equal(sync.control('resume'),false);
});

test('resume handles a disconnected worker that exits before or after the request and closes late',async t=>{
  for(const first of ['exit','resume']){
    const {sync,workers}=harness(t);
    sync.enable();
    await delay(15);
    const old=workers[0];
    old.progress('building');
    assert.equal(sync.control('pause'),true);
    if(first==='exit')old.emit('exit',0);
    assert.equal(sync.control('resume'),true);
    if(first==='resume')old.emit('exit',0);
    await delay(15);
    assert.equal(workers.length,2);
    workers[1].progress('recording');
    old.emit('close',0);
    assert.equal(sync.status().state,'recording');
    assert.equal(workers.length,2);
    sync.close();
  }
});

test('busy and failed jobs back off, low disk and review results wait for a retry',async t=>{
  for(const [state,next] of [['waiting','waiting'],['failed','retrying'],['low-space','low-space'],['partial','partial']]){
    const {sync,workers}=harness(t);
    sync.enable();
    await delay(10);
    workers[0].progress(state);
    workers[0].emit('close',1);
    assert.equal(sync.status().state,next);
    if(next==='waiting'||next==='retrying')assert.equal(sync.control('pause'),true);
    assert.equal(sync.control('resume'),true);
    await delay(10);
    assert.equal(workers.length,2);
    sync.close();
    assert.equal(workers[1].connected,false);
  }
});

test('a silent recorder is released before resuming, and rereading the same files cannot reset its budget',async t=>{
  const {sync,workers}=harness(t,{},{idleMs:10,backoff:[1]});
  sync.enable();
  await delay(15);
  workers[0].progress('recording',{installed:5});
  await delay(30);
  assert.equal(workers[0].connected,false);
  assert.equal(sync.status().state,'retrying');
  workers[0].progress('complete');
  assert.equal(workers.length,1);
  workers[0].emit('exit');
  await delay(15);
  workers[1].progress('recovering',{kept:5});
  await delay(30);
  workers[1].emit('close');
  assert.equal(sync.status().state,'failed');
  assert.equal(workers.length,2);
});

test('newly verified entries reset recovery; installation, long video, pause and completion stay exempt',async t=>{
  const {sync,workers}=harness(t,{},{idleMs:10,backoff:[1]});
  sync.enable();await delay(15);
  workers[0].progress('building');
  await delay(25);
  assert.equal(workers[0].connected,true);
  workers[0].emit('close',1);await delay(15);
  workers[1].emit('message',{type:'preview-progress',longVideo:true,status:{state:'recording',installed:1}});
  await delay(25);
  assert.equal(workers[1].connected,true);
  workers[1].emit('close',1);await delay(15);
  workers[2].progress('recovering');
  sync.control('pause');await delay(20);
  assert.equal(sync.status().state,'paused');
  workers[2].emit('exit');
  sync.control('resume');await delay(15);
  workers[3].progress('recording');
  workers[3].progress('complete');
  await delay(25);
  assert.equal(workers[3].connected,true);
  assert.equal(sync.status().state,'complete');
});

test('the real worker reuses a verified asset after an interrupted run without downloading',async t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-preview-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const scripts=path.join(tmp,'scripts','preview-sync');
  const cache=path.join(tmp,'.local-motion','sync');
  fs.mkdirSync(scripts,{recursive:true});
  fs.mkdirSync(path.join(cache,'assets'),{recursive:true});
  for(const f of fs.readdirSync(path.join(root,'scripts','preview-sync'))){
    if(f.endsWith('.mjs')||f==='demos.json')fs.copyFileSync(path.join(root,'scripts','preview-sync',f),path.join(scripts,f));
  }
  const rows=plan({ids:new Set(['rb-aurora','au-icons-get-started'])});
  const version=rows.find(r=>r.item.id==='rb-aurora').version;
  fs.writeFileSync(path.join(tmp,'resources.json'),JSON.stringify({items:rows.map(r=>r.item)}));
  const index=JSON.stringify({'rb-aurora':{version,mode:'native',file:'p-sample.html'}});
  fs.writeFileSync(path.join(cache,'assets','p-sample.html'),'<main>Local fixture</main>');
  fs.writeFileSync(path.join(cache,'index.json'),index);
  const file=path.join(cache,'run.lock');
  const run=async()=>{
    const worker=fork(path.join(scripts,'run.mjs'),[],{cwd:tmp,execArgv:[],windowsHide:true,
      env:{...process.env,MOTION_PREVIEW_WORKER:'1',npm_execpath:''},stdio:['ignore','ignore','pipe','ipc']});
    const states=[];
    let error='';
    worker.stderr.on('data',b=>{error+=b});
    worker.on('message',m=>states.push(m.status));
    const [code]=await once(worker,'close');
    assert.ok(states.length,error||'Missing progress');
    return {code,status:states.at(-1),pid:worker.pid};
  };
  fs.writeFileSync(file,String(process.pid));
  const blocked=await run();
  assert.equal(blocked.status.state,'waiting');
  assert.equal(fs.readFileSync(file,'utf8'),String(process.pid));
  fs.writeFileSync(file,String(blocked.pid));
  const restarted=await run();
  assert.equal(restarted.code,0);
  assert.deepEqual(restarted.status,{state:'complete',total:2,pending:0,kept:1,skipped:1});
  assert.equal(fs.existsSync(file),false);
  assert.equal(fs.readFileSync(path.join(cache,'index.json'),'utf8'),index);
  assert.ok(fs.existsSync(path.join(cache,'background.json')));
  assert.equal(fs.existsSync(path.join(cache,'report.json')),false);
  assert.equal(fs.existsSync(path.join(cache,'tools')),false);
});

test('Liquid Ether gets a recording and a live component without expanding the 77-case command',()=>{
  const ids=new Set(['rb-liquid-ether']),[row]=plan({ids});
  const existing={'rb-liquid-ether':{mode:'native',version:row.version,intact:true}};
  assert.equal(plan({ids},existing)[0].action,'registry');
  existing['rb-liquid-ether'].mode='adapted';
  assert.equal(plan({ids},existing)[0].action,'registry');
  existing['rb-liquid-ether'].live={mode:'native'};
  assert.equal(plan({ids},existing)[0].action,'keep');
  assert.equal(plan({recovery:true}).length,77);
});
