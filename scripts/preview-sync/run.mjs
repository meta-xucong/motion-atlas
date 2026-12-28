import path from 'node:path';
import {statfsSync} from 'node:fs';
import {constants,setPriority} from 'node:os';
import {setTimeout as sleep} from 'node:timers/promises';
import {argumentsFor,countBy,installBatch,plan,sources,work} from './plan.mjs';
import {bootstrap,installed,indexFile,json,legacyClip,lock,message,parallel,retry,save,storeAsset} from './storage.mjs';
import {officialClip} from './media.mjs';
import {browserTools,inspector} from './verify.mjs';
import {capture} from './capture.mjs';
import {actionFor} from './gestures.mjs';
import {recordComponent} from './record.mjs';
import {allowPageFallback,retryPreviews} from './retries.mjs';

const background=process.env.MOTION_PREVIEW_WORKER==='1'&&typeof process.send==='function';
let stage='checking',nextSpaceCheck=0,snapshot={};
function notify(state,longVideo=false){
  stage=state;
  if(background&&process.connected)process.send({type:'preview-progress',longVideo,status:{state,...snapshot}},()=>{});
}
if(background){
  // The listening workbench owns this process. An abrupt exit also closes
  // the IPC pipe, including on Windows where SIGTERM may not be delivered.
  const stop=()=>process.exit(0);
  process.once('disconnect',stop);
  process.once('SIGTERM',stop);
  process.once('SIGINT',stop);
  if(!process.connected)stop();
  process.channel?.unref();
  try{setPriority(0,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
}
async function yieldToWorkbench(){
  if(!background)return;
  if(Date.now()>=nextSpaceCheck){
    const {bavail,bsize}=statfsSync(work);
    if(bavail*bsize<1024**3)throw Object.assign(Error('预览缓存磁盘空间不足'),{code:'ENOSPC'});
    nextSpaceCheck=Date.now()+15000;
  }
  await sleep(200);
}

const help=[
  'npm run setup:local -- [--dry-run] [--sources rb,au] [--ids rb-aurora] [--limit 20]',
  '  --audit       只验收已有预览，不下载案例',
  '  --recovery    仅处理本轮补录的 76 段动效和 1 项静态参考',
  '  --interactive 仅处理本机交互补齐的 50 段动效和 1 项静态参考',
  '  --refresh     更新工具管理的预览，保留原有定制内容',
  '  --no-capture  仅构建官方组件和库，不录制网页',
  '  --jobs 2      同时处理的官网页数，最多 4',
  '  --attempts 3  每轮请求最多尝试次数，最多 5，设为 1 时关闭尾轮重录',
  '来源 '+Object.keys(sources).join(' ')
];
async function main(){
  const options=argumentsFor(process.argv.slice(2));
  if(options.help){console.log(help.join('\n'));return}
  if(!options['dry-run'])lock();
  const index=json(indexFile);
  // A targeted check must not hash thousands of unrelated recordings. Keep
  // the complete index for duplicate detection and the next checkpoint.
  const scoped=options.ids||options.sources||options.recovery||options.interactive;
  const selected=scoped?new Set(plan({...options,limit:undefined}).map(r=>r.item.id)):null;
  const checked=selected?Object.fromEntries(Object.entries(index).filter(([id])=>selected.has(id))):index;
  const rows=plan(options,installed(checked));
  const counts=countBy(rows,r=>r.action);
  console.log('目录范围 '+rows.length+' 项',counts);
  if(options['dry-run']){
    const details=Object.keys(sources).map(sourceId=>({sourceId,...countBy(rows.filter(r=>r.item.sourceId===sourceId),r=>r.action)}));
    console.table(details.filter(row=>Object.keys(row).length>1));
    if(options.ids||rows.length<=30)for(const r of rows)console.log(r.item.id,r.action,r.rule.skip||r.rule.view||'');
    return;
  }
  const reportFile=path.join(work,background?'background.json':options.audit?'audit.json':'report.json');
  const report={started:new Date().toISOString(),total:rows.length,plan:counts,entries:{}};
  const signatureOwners=new Map();
  for(const [id,record] of Object.entries(index))if(record.fingerprint)signatureOwners.set(record.fingerprint,id);
  const set=(row,status,reason='',data={})=>{
    const {id,sourceId,url}=row.item;
    report.entries[id]={source:sourceId,url,status,reason,...data};
  };
  function checkpoint(){
    const entries=Object.values(report.entries);
    report.counts=countBy(entries,r=>r.status);
    report.modes=countBy(entries.filter(r=>r.mode),r=>r.mode);
    report.pending=rows.length-entries.length;
    save(reportFile,report);
    snapshot={total:rows.length,pending:report.pending,...report.counts};
    notify(stage);
  }
  function finish(){
    report.finished=new Date().toISOString();
    checkpoint();
    const {review,skipped,verified,installed}=report.counts;
    notify(review||report.pending?'partial':'complete');
    const strict=options.recovery||options.interactive||options.ids&&rows.some(row=>row.rule.pair);
    if((!verified&&!installed&&review)||(strict&&(review||report.pending||options.audit&&skipped)))process.exitCode=2;
    console.log('结果',report.counts,'预览模式',report.modes,'待处理',report.pending,'报告',reportFile);
  }
  const todo=rows.filter(row=>{
    if(row.action==='keep')set(row,'kept',row.previous.protected?'已有本机适配':'缓存有效',{mode:row.previous.mode});
    else if(options.audit&&row.previous?.damaged)set(row,'review','实录或组件文件不完整，请重新运行补齐命令');
    else if(['skip','missing'].includes(row.action))set(row,'skipped',row.rule.skip||(options.audit?'尚未安装':'已关闭官网实录'));
    else return true;
    return false;
  });
  checkpoint();
  if(!todo.length){finish();return}
  let runtime,check,recorded=0;
  async function renewBrowser(pause=0){
    await check.close();
    check=null;
    await runtime.close();
    runtime=null;
    if(pause)await sleep(pause);
    await yieldToWorkbench();
    runtime=await browserTools(true);
    check=await inspector(runtime.browser);
    recorded=0;
  }
  const waiting=new Map(),reasons=new Map();
  const issue=(row,why,error)=>{
    const id=row.item.id;
    if(error?.code==='ENOSPC')throw error;
    if(error?.permanent)return set(row,'review',why,{permanent:true});
    // Generic page gestures cannot verify the specific action or provide the live version.
    if(allowPageFallback(options,report)&&!row.rule.sample&&!actionFor(id)&&row.rule.kind!=='page'&&!id.startsWith('au-icon-')&&!['sonner','tailwind'].includes(row.item.sourceId)){
      waiting.set(id,row);reasons.set(id,why);
    }else set(row,'review',why);
  };
  const accept=async(group,allowCapture)=>{
    if(!group.length)return;
    const results=await check.batch(group);
    for(const {row,record,issue:problem,fingerprint,changed} of results){
      const {id}=row.item;
      const owner=signatureOwners.get(fingerprint);
      const paired=row.rule.sample||row.rule.pair;
      const missingRecording=options.audit&&(options.recovery||paired&&!options['no-capture'])&&!row.previous?.protected&&actionFor(id)&&
        row.previous.mode!=='adapted'&&!(paired&&row.previous.mode==='reel'&&row.previous.live);
      const missingComponent=options.audit&&paired&&!row.previous?.protected&&
        (row.rule.static?row.previous.mode!=='native':row.previous.mode!=='native'&&row.previous?.live?.mode!=='native');
      const promo=options.audit&&row.item.sourceId==='motion'&&row.item.series==='sections'&&
        !row.previous?.protected&&!row.previous?.officialVideo;
      const failure=promo?'旧版页面实录包含订阅提示，需重新获取公开预告片':
        problem||(missingComponent?'缺少本机组件':missingRecording?'缺少组件实录':row.liveError||(
          owner&&owner!==id?'画面疑似重复 '+owner:''));
      if(failure){
        // A structurally intact old film may be blank, duplicated or fail
        // decoding. Retain it until its replacement has passed every check.
        if(!options.audit&&allowCapture&&record?.mode==='reel'&&record.live&&paired){
          try{
            const replacement=await retry(()=>recordComponent(row,record.live,runtime,check.base),options.attempts);
            await accept([{row,record:withLegacyPriority(row,replacement)}],false);
          }catch(error){set(row,'review',failure+' · 重录未完成 '+message(error))}
          continue;
        }
        if(options.audit&&index[id]&&!row.previous?.protected)index[id].retry=true;
        if(allowCapture)issue(row,failure);
        else set(row,'review',failure,{componentIssue:reasons.get(id)});
        continue;
      }
      signatureOwners.set(fingerprint,id);
      if(options.audit&&index[id]&&!row.previous?.protected){
        delete index[id].retry;
        index[id].fingerprint=fingerprint;
        index[id].checked=new Date().toISOString();
      }
      if(!options.audit)index[id]={...record,version:row.version,fingerprint,checked:new Date().toISOString()};
      const live=row.liveCheck||record?.liveEvidence||(record?.live&&record.evidence);
      set(row,options.audit?'verified':'installed','',{mode:record?.mode||row.previous.mode,changed,
        ...(live?{gesture:live.mode,liveChanged:live.changed,interaction:live.interaction}:{}),componentIssue:reasons.get(id)});
    }
    if(!options.audit||Object.keys(index).length)save(indexFile,index);
    checkpoint();
    console.log('已处理 '+(rows.length-report.pending)+' / '+rows.length+' · 需复查 '+(report.counts.review||0));
  };
  function withLegacyPriority(row,record){
    return row.rule.pair&&row.previous?.legacy?{...record,preferRecording:true,managedPair:true}:record;
  }
  async function originalFor(row){
    const prev=row.previous;
    if(row.rule.pair){
      if(prev?.legacy){
        const bytes=legacyClip(row.item.id);
        if(bytes)return {file:storeAsset(bytes,'webm'),note:'保留官网原片 · 可试用本机组件'};
      }
      if(row.rule.pair.movie){
        // No network dependency when a verified local film is already present.
        if(prev?.intact&&prev.file==='p-'+row.rule.pair.digest.slice(0,32)+'.webm')return prev;
        return officialClip(row,options).catch(()=>undefined);
      }
    }
    if(row.rule.sample&&!options.refresh&&prev?.intact&&prev.mode==='reel')return prev;
  }
  // Use the same small bundles for targeted installs and a full first-time setup.
  // Save their results before processing the large icon sets and site queue.
  const captureFailed=(row,error)=>{
    if(error.code==='ENOSPC')throw error;
    set(row,'review',message(error),{componentIssue:reasons.get(row.item.id),...(error.permanent?{permanent:true}:{})});
  };
  const processBatch=async (rowsToInstall,round=0)=>{
    waiting.clear();
    const jobs=round?1:options.jobs;
    const settings=round?{...options,jobs,round}:options;
    for(const row of rowsToInstall)if(row.action==='page')waiting.set(row.item.id,row);
    const build=rowsToInstall.filter(r=>r.action!=='page');
    const groupKey=r=>r.item.sourceId+(r.rule.sample?'-samples':'');
    for(const source of new Set(build.map(groupKey))){
      notify('building');
      await yieldToWorkbench();
      const group=build.filter(r=>groupKey(r)===source);
      console.log((options.audit?'验收 ':'构建 ')+source+' · '+group.length);
      let records;
      try{
        if(options.audit)records=group.map(row=>({row}));
        else{
          const {buildComponents}=await import('./native.mjs');
          records=await buildComponents(group,settings,issue);
        }
      }catch(error){
        for(const row of group)issue(row,message(error),error);
        console.warn(source,message(error));checkpoint();continue;
      }
      const batchSize=background?3:9;
      for(let i=0;i<records.length;i+=batchSize){
        await yieldToWorkbench();
        const batch=records.slice(i,i+batchSize);
        // Check the interactive half independently. A playing recording
        // cannot prove that the sandboxed module still mounts and responds.
        if(options.audit||options['no-capture'])await parallel(batch,Math.min(options.jobs,2),async({row,record})=>{
          if(!(row.rule.sample||row.rule.pair)||row.rule.static||row.previous?.protected&&!row.previous.live)return;
          const entry=record||row.previous;
          const live=entry.mode==='native'?entry:entry.live;
          if(!live)return;
          try{
            row.liveCheck=await retry(()=>recordComponent(row,live,runtime,check.base,{probe:true}),options.attempts);
          }catch(error){row.liveError='本机交互未通过 '+message(error)}
        });
        if(!options.audit&&!options['no-capture']){
          await parallel(batch,Math.min(jobs,2),async entry=>{
            const {row,record}=entry;
            if(!actionFor(row.item.id)||row.rule.static)return;
            try{
              const original=await originalFor(row);
              if(!runtime.encoder&&!original)throw Error('未找到 FFmpeg');
              entry.record=withLegacyPriority(row,await retry(()=>recordComponent(row,record,runtime,check.base,{original}),options.attempts));
            }catch(error){
              // Keep an existing preview and retry on the next run. Do not count it as recorded.
              entry.failed=true;
              set(row,'review','组件实录未完成 '+message(error));
            }
          });
        }
        await accept(batch.filter(entry=>!entry.failed),true);
        if(batch.some(entry=>entry.failed))checkpoint();
      }
    }
    const queue=[...waiting.values()];
    if(queue.length)notify(round?'recovering':'recording');
    if(queue.length)console.log('准备检查公开演示 '+queue.length+' 项');
    for(let i=0;i<queue.length;i+=jobs){
      await yieldToWorkbench();
      // Long first-time launches exercise more than a thousand independent
      // pages. Recycle the isolated browser between completed checkpoints.
      if(background&&recorded>=120)await renewBrowser();
      if(background&&queue[i].item.id==='cu-bg-media')notify(stage,true);
      const group=[];
      await parallel(queue.slice(i,i+jobs),jobs,async row=>{
        try{group.push({row,record:await capture(row,runtime,settings)})}
        catch(error){captureFailed(row,error)}
      });
      recorded+=jobs;
      await accept(group,false);
      // The official video can be unavailable to this browser or have no
      // observable motion. Try the real demo and run the same checks again.
      for(const {row,record} of group){
        if(!record.officialVideo||row.item.series==='sections'||report.entries[row.item.id]?.status!=='review')continue;
        reasons.set(row.item.id,report.entries[row.item.id].reason);
        try{
          const recorded=await capture(row,runtime,{...settings,recordOnly:true});
          await accept([{row,record:recorded}],false);
        }catch(error){captureFailed(row,error)}
      }
      checkpoint();
    }
  };
  const progress=setInterval(()=>console.log('正在处理 · 已完成 '+(rows.length-report.pending)+' / '+rows.length+
    ' · 已用 '+Math.floor((Date.now()-Date.parse(report.started))/1000)+' 秒'),60000);
  progress.unref();
  try{
    notify('preparing');
    await yieldToWorkbench();
    await bootstrap();
    runtime=await browserTools(!options.audit&&!options['no-capture']);
    check=await inspector(runtime.browser);
    if(options.audit)await processBatch(todo);
    else for(const batch of new Set(todo.map(installBatch)))
      await processBatch(todo.filter(row=>installBatch(row)===batch));
    await retryPreviews(todo,options,report,async (queue,round)=>{
      notify('recovering');
      checkpoint();
      console.log('自动重试第 '+report.retries.length+' 轮 · '+queue.length+' 项');
      await renewBrowser(round===1?1500:5000);
      for(const batch of new Set(queue.map(installBatch)))
        await processBatch(queue.filter(row=>installBatch(row)===batch),round);
    });
    finish();
  }catch(error){
    report.error=message(error);
    checkpoint();
    console.error('未完成，报告',reportFile);
    throw error;
  }finally{
    clearInterval(progress);
    await check?.close();
    await runtime?.close();
  }
}
main().catch(e=>{
  notify(e.code==='EBUSY'?'waiting':e.code==='ENOSPC'?'low-space':'failed');
  console.error(message(e));process.exitCode=1;
});
