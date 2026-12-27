import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {setTimeout as sleep} from 'node:timers/promises';
import {hash,here,local,work,assets,archives,items} from './plan.mjs';
import {pairs} from './pairs.mjs';

export const tools=path.join(work,'tools');
export const load=createRequire(path.join(tools,'package.json'));
export const mkdir=dir=>fs.mkdirSync(dir,{recursive:true});
export const has=file=>{try{return fs.lstatSync(file).isFile()&&fs.statSync(file).size>0}catch{return false}};
// A Windows reader or indexer can temporarily deny replacement. Keep the
// previous checkpoint intact and retry only the atomic rename in this worker.
function replaceFile(tmp,file){
  for(let attempt=0;;attempt++){
    try{return fs.renameSync(tmp,file)}
    catch(error){
      if(attempt>=6||!['EPERM','EACCES','EBUSY'].includes(error.code))throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,25*2**attempt);
    }
  }
}
export function put(file,body){
  mkdir(path.dirname(file));
  const tmp=file+'.'+randomUUID()+'.tmp';
  const fd=fs.openSync(tmp,'wx');
  try{
    try{fs.writeFileSync(fd,body)}finally{fs.closeSync(fd)}
    replaceFile(tmp,file);
  }catch(error){
    try{fs.unlinkSync(tmp)}catch{}
    throw error;
  }
}
export const save=(file,data)=>put(file,JSON.stringify(data,null,2)+'\n');
export const json=(file,fallback={})=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fallback;
export const message=e=>String(e.message||e).replaceAll(work,'<cache>').slice(0,280);
export const indexFile=path.join(work,'index.json');
const occupied=()=>Object.assign(Error('已有预览任务运行中。'),{code:'EBUSY'});
export function lock(){
  mkdir(work);
  const file=path.join(work,'run.lock');
  if(fs.existsSync(file)){
    const pid=Number(fs.readFileSync(file,'utf8'));
    if(!Number.isSafeInteger(pid)||pid<1)throw Error('请检查 sync/run.lock');
    try{process.kill(pid,0);throw occupied()}catch(error){
      if(error.code!=='ESRCH')throw error;
      fs.unlinkSync(file);
    }
  }
  try{fs.writeFileSync(file,String(process.pid),{flag:'wx'})}
  catch(error){throw error.code==='EEXIST'?occupied():error}
  process.once('exit',()=>{try{if(fs.readFileSync(file,'utf8')===String(process.pid))fs.unlinkSync(file)}catch{}});
}
export function installed(index,dir=local){
  const result={},seen=new Map();
  // A bundle can lose a stylesheet or a lazy chunk while its HTML still exists.
  function intact(name){
    if(!validFile(name))return false;
    if(seen.has(name))return seen.get(name);
    const file=path.join(dir,'sync','assets',name);
    if(!has(file))return false;
    const bytes=fs.readFileSync(file);
    if(/^p-[a-f0-9]{32}\./.test(name)&&hash(bytes).slice(0,32)!==name.slice(2,34))return false;
    seen.set(name,true);
    if(/\.(html|js)$/.test(name)){
      const refs=bytes.toString().matchAll(/["'](?:\.\/)?(p-[a-zA-Z0-9_-]+\.(?:css|js))["']/g);
      for(const [,dep] of refs)if(!intact(dep)){seen.set(name,false);return false}
    }
    return true;
  }
  for(const [id,row] of Object.entries(index)){
    const damaged=!intact(row.file)||(row.mode==='adapted'||row.mode==='reel'&&row.live!=null)&&(
      row.live?.mode!=='native'||!intact(row.live.file)||!Array.isArray(row.live.size)||
      row.live.size.length!==2||!row.live.size.every(v=>Number.isInteger(v)&&v>0&&v<=2048));
    result[id]={...row,damaged,intact:!row.retry&&!damaged};
  }
  const classic=path.join(dir,'build'),real=path.join(dir,'real','public');
  if(has(path.join(classic,'preview.js')))for(const id of json(path.join(classic,'manifest.json')).ids||[])
    result[id]={protected:true,mode:result[id]?.preferRecording&&result[id].intact?result[id].mode:'local'};
  if(has(path.join(real,'player.js'))){
    const spec=json(path.join(real,'spec.json'));
    for(const [id,mode] of Object.entries(json(path.join(real,'catalog.json')).modes||{})){
      const prior=result[id],demo=spec[id];
      const active=prior?.preferRecording&&prior.intact;
      // Only extend known video-only exports. A manually paired preview, a
      // classic component or a custom player remains owned by its installer.
      if(pairs.has(id)&&!prior?.protected&&['film','reel'].includes(mode)&&demo?.mode===mode&&
         !demo.liveComponent&&!demo.replay&&demo.film==='webm'&&demo.src===items.find(x=>x.id===id)?.url){
        if(active&&!prior.managedPair)result[id]={...prior,protected:true};
        else result[id]={...(active?prior:{mode}),legacy:true};
      }else result[id]={protected:true,mode:active?prior.mode:mode};
    }
  }
  return result;
}
export function legacyClip(id,dir=local){
  if(!pairs.has(id)||id==='cu-halo-toast')return;
  const file=path.join(dir,'real','public','h-'+id+'.webm');
  if(!has(file)||fs.statSync(file).size>8_000_000)return;
  const bytes=fs.readFileSync(file);
  if(bytes.length<=1024||bytes.readUInt32BE(0)!==0x1a45dfa3)return;
  return bytes;
}
export const validFile=file=>typeof file==='string'&&/^p-[a-z0-9_-]+\.(html|js|css|jpg|webm|mp4)$/i.test(file);
export function storeAsset(body,ext){
  const name='p-'+hash(body).slice(0,32)+'.'+ext;
  if(!has(path.join(assets,name))||hash(fs.readFileSync(path.join(assets,name)))!==hash(body))put(path.join(assets,name),body);
  return name;
}
export function command(executable,args,{cwd=work,timeout=300000,input}={}){
  return new Promise((resolve,reject)=>{
    const proc=spawn(executable,args,{cwd,windowsHide:true,shell:false,stdio:['pipe','ignore','pipe'],timeout});
    const stop=()=>{if(proc.pid&&proc.exitCode===null&&proc.signalCode===null)proc.kill()};
    process.once('exit',stop);
    proc.once('close',()=>process.removeListener('exit',stop));
    let output='';
    proc.stderr.on('data',b=>{output=(output+b).slice(-1300)});
    proc.stdin.on('error',()=>{});
    proc.stdin.end(input);
    proc.on('error',reject);
    proc.on('close',code=>code===0?resolve():reject(new Error(path.basename(executable)+' '+code+' '+output)));
  });
}
export async function retry(fn,n){
  for(let i=1;;i++){
    try{return await fn(i)}catch(error){
      if(i>=n||error.permanent)throw error;
      await sleep(Math.min(10000,750*2**(i-1)));
    }
  }
}
export async function parallel(list,jobs,fn){
  const queue=list.entries();
  await Promise.all(Array.from({length:Math.min(jobs,list.length)},async()=>{
    for(const [i,value] of queue)await fn(value,i);
  }));
}
export async function bootstrap(){
  const packages=['package.json','package-lock.json'];
  const bodies=packages.map(f=>fs.readFileSync(path.join(here,f)));
  const stamp=path.join(tools,'ready.json'),version=hash(Buffer.concat(bodies));
  if(json(stamp).version===version&&has(path.join(tools,'node_modules/playwright-core/cli.js')))return;
  if(!process.env.npm_execpath)throw Error('请通过 npm run setup:local 启动');
  mkdir(tools);
  packages.forEach((f,i)=>put(path.join(tools,f),bodies[i]));
  console.log('准备独立预览依赖…');
  const timeout=process.env.MOTION_PREVIEW_WORKER==='1'?1800000:600000;
  await command(process.execPath,[process.env.npm_execpath,'ci','--ignore-scripts','--no-audit','--no-fund','--legacy-peer-deps','--prefer-offline'],{cwd:tools,timeout});
  save(stamp,{version});
}

export async function download(url,maxBytes,timeout=20000){
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(timeout)});
  if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{permanent:[401,403,404,410].includes(r.status)});
  const chunks=[];let size=0;
  for await(const chunk of r.body){
    if((size+=chunk.length)>maxBytes)throw Error('下载内容过大');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// Use the same fixed GitHub URL and digest with both transports. Node's fetch
// and the system curl can have different proxy and connection behaviour.
async function githubBytes(url,limit,seconds,system){
  if(system){
    const tmp=path.join(work,randomUUID()+'.tmp');
    try{
      await command('curl',['-q','--fail','--silent','--show-error','--proto','=https','--connect-timeout','18',
        '--speed-limit','1024','--speed-time','45','--max-time',String(seconds),'--max-filesize',String(limit),'-o',tmp,url],
        {timeout:seconds*1000+10000});
      if(fs.statSync(tmp).size>limit)throw Error('下载内容过大');
      return fs.readFileSync(tmp);
    }catch(error){if(error.code!=='ENOENT')throw error}
    finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
  }
  return download(url,limit,seconds*1000);
}

// A fixed digest for each entry and its shared controls avoids downloading
// the 133 MB documentation archive for 316 KB of chart sources.
const charts=json(path.join(here,'recharts-digests.json'));
export function chartFiles(files){
  if(charts.revision!==archives.recharts[1]||!files.every(file=>Object.hasOwn(charts.files,file)))return;
  const shared=files.some(f=>!simpleCharts.has(f))?
    Object.keys(charts.files).filter(f=>f.startsWith('components/Shared/levers/')):[];
  return [...new Set(['LICENSE',...files,...shared])].map(file=>[file,charts.files[file]]);
}
const simpleCharts=new Set([
  'docs/exampleComponents/ResponsiveContainer/ResponsiveContainerExample.tsx',
  'docs/exampleComponents/ResponsiveContainer/ComposedResponsiveContainer.tsx',
  'docs/exampleComponents/ResponsiveContainer/PieResponsiveContainer.tsx',
  'docs/exampleComponents/ScatterChart/ScatterChartPerformance.tsx',
  'docs/exampleComponents/ScatterChart/ScatterChartWithCells.tsx',
  'docs/exampleComponents/SunburstChart/SunburstChartExample.tsx',
  'docs/exampleComponents/SunburstChart/SunburstChartThemeColors.tsx',
  'docs/exampleComponents/LineChart/TinyLineChart.tsx'
]);
export async function sourceTree(source,files,{attempts}){
  const entries=source==='recharts'&&chartFiles(files);
  if(entries){
    const [repo,revision,subdir]=archives[source];
    const out=path.join(work,'sources',source,revision);
    let failed;
    await parallel(entries,2,async ([file,expected])=>{
      if(failed)return;
      try{
        const dest=path.join(out,file);
        if(has(dest)&&hash(fs.readFileSync(dest))===expected)return;
        const rel=file==='LICENSE'?file:subdir+'/'+file;
        const url='https://raw.githubusercontent.com/'+repo+'/'+revision+'/'+rel;
        const data=await retry(async turn=>{
          const bytes=await githubBytes(url,100000,25,turn%2===1);
          if(hash(bytes)!==expected)throw Error('示例校验失败');
          return bytes;
        },attempts);
        put(dest,data);
      }catch(error){if(!failed||error.code==='ENOSPC')failed=error}
    });
    if(!failed)return out;
    if(failed.code==='ENOSPC')throw failed;
    console.warn('无法单独获取图表示例，改用已固定版本和校验值的完整快照。');
  }
  return unpack(source,attempts);
}

// Only extract pinned, verified source trees. Never execute a downloaded build script.
export async function unpack(source,attempts){
  const [repo,revision,subdir,expected]=archives[source];
  const url='https://codeload.github.com/'+repo+'/zip/'+revision;
  const zip=path.join(work,'cache',expected+'.zip');
  let body=has(zip)&&fs.readFileSync(zip);
  if(!body||hash(body)!==expected){
    console.log('获取官方示例 '+repo);
    body=await retry(async turn=>{
      const data=await githubBytes(url,170000000,1200,turn%2===1);
      if(hash(data)!==expected)throw Error('上游快照校验未通过 '+repo);
      return data;
    },attempts);
    put(zip,body);
  }
  const out=path.join(work,'sources',source,revision);
  const prefix=repo.split('/')[1]+'-'+revision+'/';
  const files=load('fflate').unzipSync(body,{filter:({name})=>name.startsWith(prefix)&&(
    /^LICEN[CS]E(\.\w+)?$/i.test(name.slice(prefix.length))||
    name.startsWith(prefix+subdir+'/')&&/\.(tsx?|jsx?|css|json|svg|woff2|png|webp|jpg)$/.test(name)
  )});
  for(const [name,bytes] of Object.entries(files)){
    const relative=name.slice(prefix.length);
    const file=relative.startsWith(subdir+'/')?relative.slice(subdir.length+1):relative;
    if(file.includes('\\')||file.includes(':')||file.split('/').some(x=>!x||x==='..'||x==='.'))throw Error('无效上游路径');
    const dest=path.join(out,file);
    if(!has(dest)||hash(fs.readFileSync(dest))!==hash(bytes))put(dest,bytes);
  }
  if(!Object.keys(files).length)throw Error('未找到官方源文件');
  return out;
}
