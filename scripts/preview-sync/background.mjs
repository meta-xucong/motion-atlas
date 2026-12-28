import {fork} from 'node:child_process';
import {existsSync,realpathSync} from 'node:fs';
import {stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const runner=fileURLToPath(new URL('./run.mjs',import.meta.url));
const root=path.resolve(path.dirname(runner),'../..');
const index=path.join(root,'.local-motion','sync','index.json');

// npm start supplies npm_execpath. Direct node launches can use the npm CLI
// beside Node or an npm symlink on PATH, without invoking a shell.
function npmCli(env){
  const dir=path.dirname(process.execPath);
  const candidates=[env.npm_execpath,path.join(dir,'node_modules/npm/bin/npm-cli.js'),
    path.resolve(dir,'../lib/node_modules/npm/bin/npm-cli.js')];
  for(const bin of (env.PATH||'').split(path.delimiter)){
    if(!path.isAbsolute(bin))continue;
    candidates.push(path.join(bin,'node_modules/npm/bin/npm-cli.js'),path.join(bin,'npm'));
  }
  for(const file of candidates){
    if(!file||!existsSync(file))continue;
    try{
      const target=realpathSync(file);
      if(path.basename(target)==='npm-cli.js')return target;
    }catch{}
  }
}

export async function previewRevision(){
  try{
    const s=await stat(index,{bigint:true});
    return s.mtimeNs+'-'+s.size;
  }catch{return ''}
}

export function createPreviewSync({env=process.env,launch=fork,delay=1200,
  idleMs=8*60000,backoff=[60000,300000,900000]}={}){
  let child,timer,idle,stopped=false,paused=false,failures=0,highWater=0;
  let info={state:'disabled'};
  const status=()=>({...info});
  const args=['--jobs','1'];
  if(env.MOTION_PREVIEW_IDS)args.push('--ids',env.MOTION_PREVIEW_IDS);
  if(env.MOTION_PREVIEW_SOURCES)args.push('--sources',env.MOTION_PREVIEW_SOURCES);

  function schedule(state,ms){
    clearTimeout(timer);
    info={...info,state};
    timer=setTimeout(start,ms);
    timer.unref();
  }
  function ended(){
    child=null;
    if(stopped||paused)return;
    if(['complete','partial','low-space'].includes(info.state))return;
    if(info.state==='waiting')return schedule('waiting',60000);
    if(failures<backoff.length)return schedule('retrying',backoff[failures++]);
    info={...info,state:'failed'};
  }
  function start(){
    if(stopped||paused||child)return;
    info={...info,state:'checking'};
    try{
      const cli=npmCli(env);
      const worker=child=launch(runner,args,{
        cwd:root,execArgv:[],windowsHide:true,stdio:['ignore','ignore','ignore','ipc'],
        env:{...env,npm_execpath:cli||'',MOTION_PREVIEW_WORKER:'1',
          MOTION_GRILL_TRANSPORT:'exec',MOTION_DIAGNOSTICS:'off',
          MOTION_BOARD_DIR:'',MOTION_BOARD_INSTANCE:'',CODEX_THREAD_ID:'',MOTION_CODEX_THREAD_ID:''}
      });
      let stalled=false,force;
      worker.on('message',data=>{
        if(worker!==child||stalled||info.state==='queued'||paused||stopped||data?.type!=='preview-progress')return;
        info=data.status;
        const ready=(info.kept||0)+(info.installed||0);
        // Count consecutive failures at the same checkpoint. Re-reading
        // previously verified files must not keep resetting this budget.
        if(ready>highWater){highWater=ready;failures=0}
        clearTimeout(idle);
        if(!['recording','recovering'].includes(info.state))return;
        // A live but unresponsive browser may never finish closing its page.
        // Never interrupt package installation or the large source downloads.
        idle=setTimeout(()=>{
          if(worker!==child||paused||stopped||info.state==='queued')return;
          stalled=true;
          info={...info,state:'retrying'};
          if(worker.connected)worker.disconnect();
          force=setTimeout(()=>{if(worker===child)worker.kill()},10000);
          force.unref();
        },data.longVideo?Math.max(idleMs,25*60000):idleMs);
        idle.unref();
      });
      worker.on('error',()=>{}); // A failed launch also emits close.
      const released=()=>{
        if(worker!==child)return;
        clearTimeout(idle);
        clearTimeout(force);
        // Resume requested while the old worker was still relinquishing its lock.
        if(!paused&&!stopped&&info.state==='queued'){
          child=null;
          return schedule('queued',0);
        }
        ended();
      };
      // After the parent disconnects IPC on Windows, the child can exit
      // without a timely close event. It no longer owns the lock at exit.
      // For a normal finish, let the last progress messages drain first.
      worker.once('exit',()=>{
        if(stalled||paused||stopped||info.state==='queued')released();
      });
      worker.once('close',released);
    }catch{ended()}
  }
  function enable(){
    if(stopped||info.state!=='disabled'||env.NODE_TEST_CONTEXT||env.MOTION_PREVIEW_WORKER||
       env.MOTION_PREVIEW_SYNC==='off')return;
    schedule('queued',delay);
  }
  function disconnect(){
    clearTimeout(timer);
    clearTimeout(idle);
    if(child?.connected)child.disconnect();
  }
  function control(action){
    if(stopped||info.state==='disabled')return false;
    if(action==='pause'&&!paused&&!['partial','complete','failed','low-space'].includes(info.state)){
      paused=true;
      info={...info,state:'paused'};
      disconnect();
      return true;
    }
    if(action==='resume'&&(paused||['partial','failed','low-space'].includes(info.state))){
      paused=false;
      failures=0;
      schedule('queued',0);
      return true;
    }
    return false;
  }
  return {enable,control,status,close(){stopped=true;disconnect()}};
}
