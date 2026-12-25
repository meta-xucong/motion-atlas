import path from 'node:path';
import {workbenchRoot} from './preview-index.mjs';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {collection} from './originals.mjs';
import {tools} from './design-tools.mjs';
import {boardURL,boardVersion,directory,evolve,locked,panelFile,readJSON,saveState,stages,threadId} from './board-state.mjs';

function options(argv){
  const opts={command:argv[0]};
  if(!['open','sync','status'].includes(opts.command))throw Error('使用 open --title 任务名、sync 或 status。');
  for(let i=1;i<argv.length;i++){
    const option=argv[i],key=option.slice(2);
    if(option==='--review'){opts.review=true;continue}
    if(!/^--(title|phase|question|brief|progress|scope|decision|pick|candidate|applied|verified|source-thread|result)$/.test(option)||
        !argv[i+1]||argv[i+1].startsWith('--')||opts.command==='status')throw Error('参数错误 '+option);
    if(['decision','pick','candidate','result'].includes(key))(opts[key]??=[]).push(argv[++i]);
    else opts[key]=argv[++i];
  }
  return opts;
}
async function rootDir(){
  const root=await workbenchRoot();
  const pkg=await readJSON(path.join(root,'package.json'));
  if(pkg?.name!=='motion-atlas'||pkg.scripts?.start!=='node server.mjs')throw Error('未找到工作台。请在 Motion Atlas 仓库安装全局 Skill，或设置 MOTION_ATLAS_ROOT。');
  return root;
}
async function hostFor(dir,review){
  const file=path.join(dir,'host.json'),root=await rootDir(),existing=await readJSON(file);
  if(existing?.root===root&&Number.isInteger(existing.port)){
    try{
      const result=await fetch('http://127.0.0.1:'+existing.port+'/api/board/identity',{redirect:'error',signal:AbortSignal.timeout(1800)});
      const info=result.ok&&await result.json();
      if(info?.instance===existing.instance&&info.version===boardVersion)return existing;
    }catch{}
  }
  const instance=randomUUID();
  // A dedicated process owns exactly one thread. Never reuse an unrelated server on 4174.
  const child=spawn(process.execPath,[path.join(root,'server.mjs')],{
    cwd:root,stdio:'ignore',windowsHide:true,detached:true,
    env:{...process.env,PORT:'0',MOTION_BOARD_DIR:dir,MOTION_BOARD_INSTANCE:instance,
      MOTION_CODEX_THREAD_ID:review?'':threadId(),CODEX_THREAD_ID:review?'':threadId()}
  });
  let failed=false;
  child.on('error',()=>{failed=true});
  child.unref();
  for(let n=0;n<100&&!failed;n++){
    await sleep(100);
    const host=await readJSON(file);
    if(host?.instance===instance)return host;
    if(child.exitCode!==null)break;
  }
  throw Error('本机工作台启动失败，请检查工作台路径和 Node 环境。');
}
async function run(){
  const args=options(process.argv.slice(2)),dir=directory(args.review);
  if(!dir)throw Error('缺少当前 Codex 会话标识，不会绑定其他会话。');
  await locked(dir,async()=>{
    const previous=await readJSON(path.join(dir,'state.json'));
    let state=previous;
    if(args.command!=='status'){
      const [{items},own]=await Promise.all([readJSON(new URL('../references/resources.json',import.meta.url)),collection()]);
      state=evolve(previous,args,new Map([...items,...own.items,...tools].map(item=>[item.id,item])));
    }
    if(!state)throw Error('本次对话还没有工作台。');
    const host=await hostFor(dir,args.review);
    if(args.command!=='status'||state.instance!==host.instance){
      state.instance=host.instance;
      await saveState(dir,state,host.port);
    }
    console.log(JSON.stringify({url:boardURL(state,host.port),panel:panelFile(dir),title:state.title,
      phase:state.phase==='review'&&state.results?.length?'项目回看':stages[state.phase],question:state.question,scope:state.scope,selected:state.picks,results:state.results,
      candidates:state.candidates.filter(c=>!state.picks.some(x=>x.id===c.id)).map(c=>c.id)},null,2));
  });
}
run().catch(error=>{console.error(error.message);process.exitCode=1});
