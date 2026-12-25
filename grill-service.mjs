import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {createGrillStream,displayable} from './grill-stream.mjs';

// A missing setting means "let Codex choose". Never guess a model from the
// catalog, the last conversation or a provider-specific list of defaults.
const validModel=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9._:/-]{0,127}$/i.test(id);
export function grillOptions(local={},env=process.env){
  if(!local||typeof local!=='object'||Array.isArray(local))return null;
  const transport=env.MOTION_GRILL_TRANSPORT||local.transport||'auto';
  const model=env.MOTION_GRILL_MODEL||local.model||undefined;
  if(!['auto','resident'].includes(transport)||model!==undefined&&!validModel(model))return null;
  return {model,prewarm:local.prewarm===undefined||local.prewarm===true};
}

// One private stdio server per workbench, not a network daemon. Every request
// gets a fresh, ephemeral thread and the same full transcript as codex exec.
export function createGrillService({cli,model,schema,problem,classify,launch=spawn,idleMs=30*60_000,startupMs=15000,warmMs=90_000}){
  let host,job,id=0,idle;
  let lastUse=null,warmAfter=0,catalogTimeouts=0,catalogRechecks=0;
  let selected=model,provider='openai',confirmed=false,warmError=null;
  const cwd=tmpdir();
  const disabledFeatures=['apps','plugins','hooks','shell_tool','multi_agent'];
  const args=[...cli.slice(1),'app-server','--listen','stdio://',
    ...disabledFeatures.flatMap(key=>['--disable',key]),
    '-c','web_search="disabled"','-c','model_reasoning_effort="low"',
    '-c','sandbox_mode="read-only"','-c','approval_policy="never"'];
  function send(value){
    host.child.stdin.write(JSON.stringify(value)+'\n');
  }
  function rpc(method,params,accept){
    job.pending={id:++id,accept};
    send({id,method,params});
  }
  // Codex can wait for a model catalog refresh in the middle of a stream.
  // Let it recheck its own cache once idle. No custom catalogs, extra turns
  // or retries of this maintenance request. Foreground RPCs never wait here.
  function recheckWhenIdle(){
    const h=host;
    if(!h?.needsCatalog||job||h.catalogTimer||h.catalogId||Date.now()<h.nextCheck)return;
    h.catalogTimer=setTimeout(()=>{
      h.catalogTimer=null;
      if(host!==h||job||!h.child.stdin.writable)return;
      h.needsCatalog=false;
      h.nextCheck=Date.now()+60_000;
      h.catalogId=++id;
      catalogRechecks++;
      send({id:h.catalogId,method:'model/list',params:{modelProvider:provider,limit:1}});
    },250);
    h.catalogTimer.unref();
  }
  function retire(){
    clearTimeout(idle);
    if(!host)return;
    clearTimeout(host.spare?.timer);
    clearTimeout(host.catalogTimer);
    const {child}=host;
    host=undefined;
    child.stdin.end();
    if(child.exitCode===null&&child.signalCode===null){
      const reap=setTimeout(()=>child.kill(),2000);
      reap.unref();
      child.once('close',()=>clearTimeout(reap));
    }
  }
  function settle(error,value){
    const current=job;
    job=undefined;
    if(current){
      clearTimeout(current.timer);
      clearTimeout(current.startup);
      current.stream?.close();
      current.signal?.removeEventListener('abort',current.abort);
      if(current.warming){
        if(error&&error.code!=='cancelled'){
          warmError=error.code;
          warmAfter=Date.now()+30000;
        }
      }else if(error){
        current.reject(Object.assign(error,{beforeTurn:!current.sent}));
      }else current.resolve(value);
    }
    if(error)retire();
    else{
      idle=setTimeout(retire,idleMs);
      idle.unref();
      recheckWhenIdle();
    }
  }
  function fail(code){settle(problem(code))}
  function cancel(code){
    if(job?.turn&&host?.child.stdin.writable){
      send({id:++id,method:'turn/interrupt',params:{threadId:job.thread,turnId:job.turn}});
    }
    fail(code);
  }
  // An empty thread lets Codex prepare its own connection. It is single use:
  // no user input, turn/start or generated response is needed for warm-up.
  function takeSpare(){
    const spare=host?.spare;
    if(!spare)return;
    clearTimeout(spare.timer);
    host.spare=null;
    return spare;
  }
  function release(threadId){
    send({id:++id,method:'thread/unsubscribe',params:{threadId}});
  }
  function reserve(thread){
    const spare=host.spare={thread,until:Date.now()+warmMs};
    spare.timer=setTimeout(()=>{
      if(host?.spare===spare)release(takeSpare().thread);
    },warmMs);
    spare.timer.unref();
    settle();
  }
  function startTurn(thread){
    job.thread=thread;
    clearTimeout(job.startup);
    job.sent=true;
    rpc('turn/start',{threadId:thread,model:selected,effort:'low',outputSchema:schema,
      input:[{type:'text',text:job.prompt,text_elements:[]}]},result=>{
      if(!result?.turn?.id||job.turn&&job.turn!==result.turn.id)return fail('invalid');
      job.turn=result.turn.id;
    });
  }
  function startThread(){
    rpc('thread/start',{
      // In auto mode let the CLI resolve the same model and provider as a
      // fresh local thread. A configured override remains authoritative.
      ...(model?{model}:{}),serviceTier:'default',cwd,ephemeral:true,
      approvalPolicy:'never',sandbox:'read-only',
      config:{mcp_servers:host.disabled,model_reasoning_effort:'low',web_search:'disabled'}
    },r=>{
      if(r?.modelProvider&&r.modelProvider!==provider){
        // A conflicting provider must also block exec, which ignores custom endpoints.
        provider=null;
        return fail('config');
      }
      if(!r?.thread?.id||r.thread.ephemeral!==true||!validModel(r.model)||
         (selected&&r.model!==selected)||r.modelProvider!==provider||
         r.reasoningEffort!=='low'||r.serviceTier!=='default'||r.sandbox?.type!=='readOnly'||
         r.sandbox.networkAccess!==false||r.approvalPolicy!=='never')return fail('config');
      selected=r.model;
      confirmed=true;
      warmError=null;
      warmAfter=0;
      if(job.warming)reserve(r.thread.id);
      else startTurn(r.thread.id);
    });
  }
  function receive(event){
    if(!event||typeof event!=='object')return;
    if(event.method&&event.id!=null){
      // Interviews never approve tool calls or send host credentials.
      send({id:event.id,error:{code:-32601,message:'Client tools unavailable'}});
      return;
    }
    if(host.catalogId&&event.id===host.catalogId){
      host.catalogId=null;
      return;
    }
    if(host.spare&&event.params?.threadId===host.spare.thread){
      if(event.method==='thread/closed')takeSpare();
      if(event.method==='model/rerouted'||event.method==='turn/started')return retire();
    }
    if(!job)return;
    if(!event.method){
      if(!job.pending||job.pending.id!==event.id)return;
      const {accept}=job.pending;
      job.pending=null;
      if(event.error)return fail(classify(event.error.message));
      accept(event.result);
      return;
    }
    const p=event.params;
    if(!job.thread||p?.threadId!==job.thread)return;
    if(event.method==='model/rerouted'&&p.toModel!==selected)return cancel('config');
    if(event.method==='turn/started'&&p.turn?.id&&!job.turn)job.turn=p.turn.id;
    if(!job.turn)return;
    if(p.turnId===job.turn){
      job.stream?.update(event.method,p);
      if(event.method==='item/completed'&&p.item?.type==='agentMessage'&&
         (!p.item.phase||p.item.phase==='final_answer')){
        if(!displayable(p.item))return fail('failed');
        job.text=p.item.text;
      }
    }
    if(event.method!=='turn/completed'||p.turn?.id!==job.turn)return;
    if(p.turn.status!=='completed'||p.turn.error){
      return fail(p.turn.status==='interrupted'?'cancelled':classify(p.turn.error?.message));
    }
    let result;
    try{result=JSON.parse(job.text)}catch{return fail('invalid')}
    release(job.thread);
    settle(null,result);
  }
  function connect(){
    confirmed=false;
    const env={...process.env};
    delete env.CODEX_THREAD_ID;
    delete env.MOTION_CODEX_THREAD_ID;
    const child=launch(cli[0],args,{cwd,env,windowsHide:true,stdio:['pipe','pipe','pipe']});
    const self=host={child,disabled:{}};
    const broken=()=>{if(self===host)fail('network')};
    child.once('error',broken);
    child.once('close',broken);
    child.stdin.on('error',broken);
    child.stdout.on('error',broken);
    child.stderr.on('error',broken);
    // Count only the specific background refresh timeout. Never persist CLI logs.
    let tail='';
    child.stderr.setEncoding('utf8').on('data',chunk=>{
      if(self!==host)return;
      const lines=(tail+chunk).split('\n');
      tail=lines.pop().slice(-256);
      for(const line of lines){
        if(/failed to refresh available models:.{0,120}(?:timed out|timeout)/i.test(line)){
          catalogTimeouts++;
          if(!self.catalogId&&Date.now()>=(self.nextCheck||0)){
            self.needsCatalog=true;
            recheckWhenIdle();
          }
        }
      }
    });
    let rest='';
    child.stdout.setEncoding('utf8').on('data',chunk=>{
      if(self!==host)return;
      rest+=chunk;
      let end;
      while((end=rest.indexOf('\n'))!==-1){
        if(end>4000000)return fail('invalid');
        const line=rest.slice(0,end).trim();
        rest=rest.slice(end+1);
        if(!line)continue;
        try{receive(JSON.parse(line))}catch{return fail('invalid')}
        if(self!==host)return;
      }
      if(rest.length>4000000)fail('invalid');
    });
    rpc('initialize',{clientInfo:{name:'motion_atlas',title:'Motion Atlas',version:'2.0.0'},
      capabilities:{experimentalApi:false,requestAttestation:false}},()=>{
      send({method:'initialized',params:{}});
      // An empty table would merge with the user's MCP entries. Explicitly
      // disable each one in our threads. Retain neither config nor credentials.
      rpc('config/read',{includeLayers:false,cwd},({config})=>{
        // Re-evaluate on every new process. The effective config may have no
        // model set, in which case thread/start resolves the account default.
        provider=config?.model_provider??'openai';
        selected=model||config?.model||undefined;
        if(!validModel(provider)||selected!==undefined&&!validModel(selected))return fail('config');
        if(!config||disabledFeatures.some(k=>config.features?.[k]!==false)||
           config.web_search!=='disabled'||config.developer_instructions||config.instructions)return fail('config');
        self.disabled=Object.fromEntries(Object.keys(config.mcp_servers||{}).map(k=>[k,{enabled:false}]));
        startThread();
      });
    });
  }
  function warm(){
    if(job||host?.spare||Date.now()<warmAfter)return;
    clearTimeout(idle);
    job={warming:true,startup:setTimeout(()=>cancel('timeout'),startupMs)};
    try{if(host)startThread();else connect()}catch{fail('config')}
  }
  function run(prompt,signal,limit,{draft,finish}={}){
    if(signal?.aborted)return Promise.reject(problem('cancelled'));
    if(job&&!job.warming)return Promise.reject(problem('failed'));
    // Don't repeat a failed speculative handshake on the first submission.
    if(!host&&canExec()&&warmError&&Date.now()<warmAfter&&['config','missing','timeout','network'].includes(warmError))
      return Promise.reject(Object.assign(problem(warmError),{beforeTurn:true}));
    clearTimeout(idle);
    return new Promise((resolve,reject)=>{
      const abort=()=>cancel('cancelled');
      // A fast submit takes ownership of the pending RPC, without a second
      // process, a second thread or a fixed wait for speculative work.
      const joining=!!job?.warming;
      clearTimeout(job?.startup);
      job={pending:job?.pending,prompt,resolve,reject,signal,abort,timer:setTimeout(()=>cancel('timeout'),limit)};
      if(draft)job.stream=createGrillStream(draft,finish);
      // Reserve the remaining budget for exec if initialization hangs. Never
      // start another request merely because model generation is slow.
      job.startup=setTimeout(()=>cancel('timeout'),Math.min(startupMs,Math.ceil(limit/2)));
      signal?.addEventListener('abort',abort,{once:true});
      lastUse=joining?'joined':'cold';
      if(joining)return;
      try{
        const spare=takeSpare();
        if(spare&&Date.now()<spare.until){
          lastUse='hit';
          return startTurn(spare.thread);
        }
        if(spare)release(spare.thread);
        if(host)startThread();else connect();
      }catch{fail('config')}
    });
  }
  const status=()=>({state:job?.warming?'starting':host?.spare?'ready':'idle',lastUse,catalogTimeouts,catalogRechecks,
    ...(warmError?{error:warmError}:{})});
  const selection=()=>({model:confirmed?selected:null,source:model?'override':'auto'});
  // The isolated exec path ignores user config. Never silently send a custom
  // provider's prompt to another provider if startup or validation fails.
  const canExec=()=>provider==='openai'&&(!selected||validModel(selected));
  return {warm,run,status,selection,canExec,execModel:()=>selected,
    close:()=>job?cancel('cancelled'):retire(),active:()=>!!host};
}
