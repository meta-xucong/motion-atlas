import path from 'node:path';
import {argumentsFor,countBy,plan,sources,work} from './plan.mjs';
import {bootstrap,installed,indexFile,json,lock,message,parallel,save} from './storage.mjs';
import {browserTools,inspector} from './verify.mjs';
import {buildComponents} from './native.mjs';
import {capture} from './capture.mjs';

const help=[
  'npm run setup:local -- [--dry-run] [--sources rb,au] [--ids rb-aurora] [--limit 20]',
  '  --audit       只验收已有预览，不下载案例',
  '  --refresh     更新工具管理的预览，保留原有定制内容',
  '  --no-capture  仅构建官方组件和库，不录制网页',
  '  --jobs 2      同时处理的官网页数，最多 4',
  '  --attempts 3  每个请求最多尝试次数，最多 5',
  '来源 '+Object.keys(sources).join(' ')
];
async function main(){
  const options=argumentsFor(process.argv.slice(2));
  if(options.help){console.log(help.join('\n'));return}
  if(!options['dry-run'])lock();
  const index=json(indexFile);
  const rows=plan(options,installed(index));
  const counts=countBy(rows,r=>r.action);
  console.log('目录范围 '+rows.length+' 项',counts);
  if(options['dry-run']){
    const details=Object.keys(sources).map(source=>({source,...countBy(rows.filter(r=>r.item.sourceId===source),r=>r.action)}));
    console.table(details.filter(row=>Object.keys(row).length>1));
    if(options.ids||rows.length<=30)for(const r of rows)console.log(r.item.id,r.action,r.rule.skip||r.rule.view||'');
    return;
  }
  const reportFile=path.join(work,options.audit?'audit.json':'report.json');
  const report={started:new Date().toISOString(),total:rows.length,plan:counts,entries:{}};
  const signatureOwners=new Map();
  for(const [id,record] of Object.entries(index))if(record.fingerprint)signatureOwners.set(record.fingerprint,id);
  const set=(row,status,reason='',data={})=>{
    const {id,sourceId,url}=row.item;
    report.entries[id]={source:sourceId,url,status,reason,...data};
  };
  function checkpoint(){
    report.counts=countBy(Object.values(report.entries),r=>r.status);
    report.pending=rows.length-Object.keys(report.entries).length;
    save(reportFile,report);
  }
  const todo=rows.filter(row=>{
    if(row.action==='keep')set(row,'kept',row.previous.protected?'已有本机适配':'缓存有效',{mode:row.previous.mode});
    else if(['skip','missing'].includes(row.action))set(row,'skipped',row.rule.skip||(options.audit?'尚未安装':'已关闭官网实录'));
    else return true;
    return false;
  });
  checkpoint();
  if(!todo.length){console.log('无需下载。',report.counts,reportFile);return}
  let runtime,check;
  const waiting=new Map(),reasons=new Map();
  const issue=(row,why)=>{
    const id=row.item.id;
    if(!options.audit&&!options['no-capture']&&row.rule.kind!=='page'&&!id.startsWith('au-icon-')&&!['sonner','tailwind'].includes(row.item.sourceId)){
      waiting.set(id,row);reasons.set(id,why);
    }else set(row,'review',why);
  };
  const accept=async(group,allowCapture)=>{
    if(!group.length)return;
    const results=await check.batch(group);
    for(const {row,record,issue:problem,fingerprint,changed} of results){
      const {id}=row.item;
      const owner=signatureOwners.get(fingerprint);
      const failure=problem||(owner&&owner!==id?'画面疑似重复 '+owner:'');
      if(failure){
        if(options.audit&&index[id]&&!row.previous?.protected)index[id].retry=true;
        if(allowCapture)issue(row,failure);
        else set(row,'review',failure,{componentIssue:reasons.get(id)});
        continue;
      }
      signatureOwners.set(fingerprint,id);
      if(options.audit&&index[id]&&!row.previous?.protected)delete index[id].retry;
      if(!options.audit)index[id]={...record,version:row.version,fingerprint,checked:new Date().toISOString()};
      set(row,options.audit?'verified':'installed','',{mode:record?.mode||row.previous.mode,changed,componentIssue:reasons.get(id)});
    }
    if(!options.audit||Object.keys(index).length)save(indexFile,index);
    checkpoint();
    console.log('已处理 '+(rows.length-report.pending)+' / '+rows.length+' · 需复查 '+(report.counts.review||0));
  };
  try{
    await bootstrap();
    runtime=await browserTools(!options.audit&&!options['no-capture']);
    check=await inspector(runtime.browser);
    for(const row of todo)if(row.action==='page')waiting.set(row.item.id,row);
    const build=todo.filter(r=>r.action!=='page');
    for(const source of new Set(build.map(r=>r.item.sourceId))){
      const group=build.filter(r=>r.item.sourceId===source);
      console.log((options.audit?'验收 ':'构建 ')+source+' · '+group.length);
      let records;
      try{
        records=options.audit?group.map(row=>({row})):await buildComponents(group,options,issue);
      }catch(error){
        for(const row of group)issue(row,message(error));
        console.warn(source,message(error));checkpoint();continue;
      }
      for(let i=0;i<records.length;i+=9)await accept(records.slice(i,i+9),true);
    }
    const queue=[...waiting.values()];
    if(queue.length)console.log('准备检查公开演示 '+queue.length+' 项');
    for(let i=0;i<queue.length;i+=options.jobs){
      const group=[];
      await parallel(queue.slice(i,i+options.jobs),options.jobs,async row=>{
        try{group.push({row,record:await capture(row,runtime,options)})}
        catch(error){set(row,'review',message(error),{componentIssue:reasons.get(row.item.id)})}
      });
      await accept(group,false);
      checkpoint();
    }
    report.finished=new Date().toISOString();
    if(!report.counts.verified&&!report.counts.installed&&report.counts.review)process.exitCode=2;
  }catch(error){
    report.error=message(error);
    throw error;
  }finally{
    checkpoint();
    console.log('结果',report.counts,'待处理',report.pending,'报告',reportFile);
    await check?.close();
    await runtime?.browser.close();
  }
}
main().catch(e=>{console.error(message(e));process.exitCode=1});
