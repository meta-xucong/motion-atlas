import path from 'node:path';
import {homedir} from 'node:os';
import {createHash, randomUUID} from 'node:crypto';
import {mkdir, readFile, rename, writeFile, open, unlink, stat} from 'node:fs/promises';
import {setTimeout as sleep} from 'node:timers/promises';

export const stages={interview:'梳理需求',confirm:'待确认',selecting:'筛选中',suggested:'已推荐',skipped:'沿用已有设计',review:'检索回看',selected:'已选用',applied:'已应用',verified:'已验收'};
export const threadId=()=>process.env.CODEX_THREAD_ID||process.env.MOTION_CODEX_THREAD_ID;
// Don't reuse a host that predates the current selection and preference APIs.
export const boardVersion=3;
export function directory(review=false){
  const id=threadId();
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id||''))return null;
  const key=createHash('sha256').update((review?'review:':'live:')+id).digest('hex');
  return path.join(process.env.MOTION_ATLAS_BOARDS||path.join(homedir(),'.motion-atlas','workbenches'),key);
}
export async function readJSON(file){
  try{return JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}
}
export async function atomic(file,body){
  const tmp=file+'.'+randomUUID()+'.tmp';
  await writeFile(tmp,body,{mode:0o600,flag:'wx'});
  try{await rename(tmp,file)}finally{await unlink(tmp).catch(()=>{})}
}
export async function locked(dir,task){
  await mkdir(dir,{recursive:true,mode:0o700});
  const file=path.join(dir,'write.lock');
  for(let n=0;n<160;n++){
    let handle;
    try{handle=await open(file,'wx',0o600)}catch(e){
      if(e.code!=='EEXIST')throw e;
      if(Date.now()-(await stat(file).catch(()=>({}))).mtimeMs>60000)await unlink(file).catch(()=>{});
      await sleep(100);continue;
    }
    try{return await task()}finally{await handle.close();await unlink(file).catch(()=>{})}
  }
  throw Error('工作台正在更新，请重试。');
}
const clean=(s,n=260)=>String(s||'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n);
const ids=s=>[...new Set((s||'').split(',').map(id=>id.trim()).filter(Boolean))];
const byId=rows=>new Map(rows.map(x=>[x.id,x]));
const askPhases=['interview','confirm'];
function row(input,index,pick=false){
  const [key,place,...why]=input.split('|'), id=key.trim(),item=index.get(id);
  if(!item)throw Error('目录里没有 '+id);
  if(pick&&(!clean(place)||!clean(why.join('|'))))throw Error('选用需写明 ID|使用位置|理由');
  return {id,name:clean(item.name,110),placement:clean(place,90),reason:clean(why.join('|'),180)};
}
export function evolve(previous,args,index){
  const create=args.command==='open';
  if(!create&&!previous)throw Error('尚未在本会话打开工作台，请先用 open。');
  const state=create?{key:randomUUID(),decisions:[],picks:[],candidates:[],phase:args.review?'review':'selecting'}:structuredClone(previous);
  if(args.title)state.title=clean(args.title,80);
  if(args['source-thread']){
    if(!args.review||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(args['source-thread']))throw Error('来源会话只用于只读回看。');
    state.sourceThread=args['source-thread'];
  }
  if(!state.title)throw Error('请用 --title 指定任务名称。');
  if(args.brief!=null)state.brief=clean(args.brief,650);
  if(args.progress!=null)state.progress=clean(args.progress);
  if(args.decision){
    const decisions=new Map(state.decisions.map(d=>[d.label,d.value]));
    for(const line of args.decision){
      const [label,...rest]=line.split('|'),value=clean(rest.join('|'),160);
      if(!clean(label)||!rest.length)throw Error('决定需写明 项目|内容');
      if(value)decisions.set(clean(label,36),value);else decisions.delete(clean(label,36));
    }
    if(decisions.size>16)throw Error('请精简决定。');
    state.decisions=Array.from(decisions,([label,value])=>({label,value}));
  }
  if(args.phase&&!['selecting','suggested','skipped',...askPhases].includes(args.phase))throw Error('无效的阶段。');
  if(args.review&&(args.phase||args.pick||args.applied||args.verified||args.question||args.scope))throw Error('回看只能载入有据可查的检索候选。');
  if(args.phase||args.question){
    state.phase=args.phase||(args.question?'interview':state.phase);
    state.picks=[];state.results=[];
    if(args.phase!=='suggested')state.candidates=[];
    if(!args.progress)delete state.progress;
  }
  if(args.question&&!askPhases.includes(state.phase))throw Error('只在访谈或确认阶段显示问题。');
  if(askPhases.includes(state.phase)){
    if(args.candidate||args.pick||args.applied||args.verified||args.result)throw Error('需求未定，暂不展示案例。');
    state.question=clean(args.question||state.question);
    if(!state.question)throw Error('请提供本轮 --question。');
  }else delete state.question;
  if(args.scope!==undefined){
    const scope=ids(args.scope);
    if(!scope.length||scope.length>40||scope.some(id=>!index.has(id)||state.scope&&!state.scope.includes(id)))throw Error('网页候选范围无效或超出原清单。');
    state.scope=scope;
    state.candidates=state.candidates.filter(x=>scope.includes(x.id));
    state.picks=state.picks.filter(x=>scope.includes(x.id));
    if(!state.picks.length&&!askPhases.includes(state.phase))state.phase='selecting';
  }
  const candidates=byId(state.candidates);
  if(state.scope&&!askPhases.includes(state.phase)&&state.phase!=='skipped')for(const id of state.scope)if(!candidates.has(id))candidates.set(id,row(id,index));
  for(const s of args.candidate||[]){
    const c=row(s,index);candidates.set(c.id,c);
  }
  if(args.pick){
    const old=byId(state.picks);
    state.picks=args.pick.map(s=>{
      const p=row(s,index,true),before=old.get(p.id);
      if(index.get(p.id).referenceKind&&!state.scope)throw Error('参考项不能作为普通动效选用。');
      return {...p,status:before?.placement===p.placement?before.status:'selected'};
    });
    if(state.picks.length!==byId(state.picks).size||state.picks.length>40)throw Error('选用项重复或过多。');
    if(!args.progress)delete state.progress;
  }
  for(const [key,status] of [['applied','applied'],['verified','verified']]){
    if(!args[key])continue;
    const picks=byId(state.picks);
    for(const id of ids(args[key])){
      const p=picks.get(id);
      if(!p||status==='verified'&&p.status==='selected')throw Error('须先选用、应用，再验收 '+id);
      p.status=status;
    }
  }
  if(candidates.size>100)throw Error('候选过多，请先缩小至 100 项以内。');
  state.candidates=[...candidates.values()];
  if(state.phase==='suggested'&&!state.candidates.length)throw Error('请先提供实际推荐的候选。');
  if(state.scope&&[...state.picks,...state.candidates].some(x=>!state.scope.includes(x.id)))throw Error('不能扩大网页候选范围。');
  // Delivered originals are evidence, never additional candidates or sendable choices.
  if(args.result){
    state.results=args.result.map(line=>{
      const [id,place,why,url,...rest]=line.split('|');
      if(!index.get(id)?.original||!id.startsWith('own-'))throw Error('实际效果须为本机已收录的原创 ID。');
      const result=row([id,place,why].join('|'),index,true);
      if(rest.length)throw Error('格式应为 原创ID|位置|说明|可选本机页面');
      if(url){
        if(!/^http:\/\/127\.0\.0\.1:\d{1,5}\/[A-Za-z\d_./-]*$/.test(url)||new URL(url).hostname!=='127.0.0.1')
          throw Error('页面链接限本机预览，不含查询参数。');
        result.url=url;
      }
      return result;
    });
    if(state.results.length>40||byId(state.results).size!==state.results.length)throw Error('项目实效重复或过多。');
    if(state.phase==='selecting')state.phase='applied';
  }
  if(state.picks.length)state.phase=['selected','applied','verified'].find(s=>state.picks.some(p=>p.status===s));
  return state;
}

export const boardURL=(state,port)=>'http://127.0.0.1:'+port+'/#board/'+state.key;
export const panelFile=dir=>path.join(dir,'Motion Atlas.md');
function markdown(state,url){
  const literal=s=>String(s).replace(/[\\\x60*_{}[\]()<>!|#~&]/g,'\\$&');
  const rows=state.picks.length?state.picks:state.candidates;
  const label=state.phase==='review'&&state.results?.length?'项目回看':stages[state.phase];
  const lines=['# '+literal(state.title),'','**'+label+'**　[打开实时工作台 ↗]('+url+')','',
    state.brief?literal(state.brief)+'\n':'',...state.decisions.map(x=>'- **'+literal(x.label)+'**　'+literal(x.value)),''];
  if(state.question)lines.push('**'+literal(state.question)+'**','');
  if(state.progress)lines.push(literal(state.progress),'');
  if(state.results?.length)lines.push('## 实际效果　'+state.results.length,'');
  for(const r of state.results||[]){
    lines.push('**'+literal(r.name)+'**　'+literal(r.placement)+(r.url?'　[体验页面]('+r.url+')':'')+'  ',
      '\x60'+r.id+'\x60','',literal(r.reason),'');
  }
  if(rows.length)lines.push('## '+(state.picks.length?'本次选用':'检索候选 · 尚未选用')+'　'+rows.length,'');
  for(const r of rows){
    lines.push('**'+literal(r.name)+'**　'+(stages[r.status]||'候选')+'  ',
      '\x60'+r.id+'\x60'+(r.placement?'　'+literal(r.placement):''),'');
    if(r.reason)lines.push(literal(r.reason),'');
  }
  return lines.join('\n')+'\n';
}
export async function saveState(dir,state,port){
  state.revision=randomUUID();
  state.updatedAt=new Date().toISOString();
  await atomic(path.join(dir,'state.json'),JSON.stringify(state));
  await atomic(panelFile(dir),markdown(state,boardURL(state,port)));
}
export async function trackSearch(results){
  const dir=directory();
  if(!dir)return;
  const file=path.join(dir,'state.json'),before=await readJSON(file);
  // Never add a later, unrelated search to a finished task or a fixed web list.
  if(!before||before.phase!=='selecting'||before.scope||Date.now()-Date.parse(before.updatedAt)>3600000)return;
  return locked(dir,async()=>{
    const current=await readJSON(file),host=await readJSON(path.join(dir,'host.json'));
    if(!host||current?.key!==before.key||current.phase!=='selecting'||current.scope)return;
    const rows=byId(current.candidates);
    for(const x of results){
      if(rows.size>=100)break;
      if(!x.referenceKind&&!rows.has(x.id))rows.set(x.id,{id:x.id,name:clean(x.name,110),placement:'',reason:''});
    }
    if(rows.size!==current.candidates.length){
      current.candidates=[...rows.values()];
      await saveState(dir,current,host.port);
    }
    return {url:boardURL(current,host.port),port:host.port};
  });
}
