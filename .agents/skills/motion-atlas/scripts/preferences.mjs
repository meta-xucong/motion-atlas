import path from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {atomic,locked,readJSON} from './board-state.mjs';
import {amplitudeLevels as levels,materialProfile,preferredLevel,types} from './resource-search.mjs';

const directory=()=>process.env.MOTION_ATLAS_PREFERENCES||path.join(homedir(),'.motion-atlas','preferences');
const history=()=>path.join(directory(),'choices.json');
const disabled=()=>Boolean(process.env.MOTION_ATLAS_MEMORY==='off'||process.env.NODE_TEST_CONTEXT&&!process.env.MOTION_ATLAS_PREFERENCES);
const valid=id=>typeof id==='string'&&/^[a-z0-9_-]{2,120}$/.test(id);
const limits=[80,200,500];
const eligible=item=>item?.sourceId&&!item.referenceKind&&!item.guide;
function normalize(data){
  const limit=limits.includes(data?.limit)?data.limit:limits[0];
  // Older installations saved only enabled and ids. Preserve the order of last use.
  const ids=[...new Set((Array.isArray(data?.ids)?data.ids:[]).filter(valid).reverse())].slice(0,limit).reverse();
  const counts=Object.fromEntries(ids.filter(id=>Number.isSafeInteger(data?.counts?.[id])&&data.counts[id]>1)
    .map(id=>[id,Math.min(99,data.counts[id])]));
  return {enabled:data?.enabled!==false,ids,counts,limit,level:levels.includes(data?.level)?data.level:'自动'};
}
const read=async()=>normalize(disabled()?{enabled:false}:await readJSON(history()));
const countFor=(state,id)=>Object.hasOwn(state.counts,id)?state.counts[id]:1;
function stats(state,details=false){
  const {enabled,ids,level,limit}=state;
  const result={enabled,count:ids.length,limit,level,locked:disabled()};
  if(details)result.recent=ids.toReversed().map(id=>({id,count:countFor(state,id)}));
  return result;
}
export async function preferences(action='status',value,{repeat=false,confirm=false}={}){
  if(action==='status'||action==='list'||disabled())return stats(await read(),action==='list');
  return locked(directory(),async()=>{
    let state=await read();
    if(action==='off'||action==='on')state.enabled=action==='on';
    else if(action==='clear')state.ids=[];
    else if(action==='level'&&[...levels,'自动'].includes(value))state.level=value;
    else if(action==='limit'&&limits.includes(value)){
      if(value<state.ids.length&&!confirm)throw Error('缩短记录前请确认');
      state.limit=value;
    }else if(['choose','undo','forget'].includes(action)&&valid(value)){
      if(!state.enabled&&action!=='forget')return stats(state);
      const id=value,previous=state.ids.includes(id);
      if(action==='undo'&&repeat&&previous&&countFor(state,id)>1){
        state.counts[id]--;
      }else{
        state.ids=state.ids.filter(x=>x!==id);
        if(action==='choose'){
          if(previous&&repeat)state.counts[id]=countFor(state,id)+1;
          state.ids.push(id);
        }
      }
    }else throw Error('无效偏好设置');
    state=normalize(state);
    const {enabled,ids,counts,level,limit}=state;
    // No queries, prompts, conversation keys, timestamps, project names or preview files.
    await atomic(history(),JSON.stringify({enabled,ids,...(Object.keys(counts).length?{counts}:{}),
      ...(level!=='自动'?{level}:{}),...(limit!==limits[0]?{limit}:{})}));
    return stats(state);
  });
}
export async function preferenceWeights(items){
  const state=await read().catch(()=>null);
  if(!state?.enabled||(!state.ids.length&&state.level==='自动'))return new Map();
  return weights(new Map(items.map(x=>[x.id,x])),state);
}
function weights(index,state){
  const prefs=new Map();
  if(state.level!=='自动')prefs.set('preferred:'+state.level,1);
  // Each subject learns its own strength. Occasional icon choices should not set the style of a hero.
  const add=(key,weight)=>prefs.set(key,(prefs.get(key)||0)+weight);
  for(const [n,id] of state.ids.toReversed().entries()){
    const item=index.get(id);
    if(!eligible(item))continue;
    const level=materialProfile(item).level,topic=item.types[0];
    const weight=Math.pow(0.5,n/(state.limit/3))*(1+Math.min(2,Math.log2(countFor(state,id))*.6));
    add('id:'+id,weight);
    add('source:'+item.sourceId,weight);
    if(item.study)add('study:'+item.study,weight);
    if(topic&&levels.includes(level)){
      add('type:'+topic,weight);
      add('type:'+topic+':'+level,weight);
    }
  }
  return prefs;
}
export async function preferenceDetails(index){
  const state=await read(),summary=stats(state,true);
  if(state.enabled&&state.level==='自动'){
    const prefs=weights(index,state);
    summary.patterns=Object.keys(types).flatMap(key=>{
      const level=preferredLevel(key,prefs);
      return level?[{type:types[key][0],level}]:[];
    });
  }
  return summary;
}
async function run([action='status',value,flag]){
  if(['remember','forget','list'].includes(action)){
    const {collection}=await import('./originals.mjs');
    const {items}=await readJSON(new URL('../references/resources.json',import.meta.url));
    const index=new Map([...items,...(await collection()).items].filter(eligible).map(x=>[x.id,x]));
    if(action==='list'){
      const state=await preferenceDetails(index);
      state.recent=state.recent.map(row=>({...row,name:index.get(row.id)?.name||'已下架'}));
      return state;
    }
    if(action==='remember'&&!index.has(value))throw Error('请指定有效动效 ID');
    return preferences(action==='remember'?'choose':'forget',value,{repeat:true});
  }
  if(!['status','on','off','clear','level','limit'].includes(action))throw Error('使用 status / list / remember ID / forget ID / level 自动|轻微|明显|突出 / limit 80|200|500 / on / off / clear');
  return preferences(action,action==='limit'?Number(value):value,{confirm:flag==='--confirm'});
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  run(process.argv.slice(2)).then(state=>console.log(JSON.stringify(state))).catch(error=>{console.error(error.message);process.exitCode=1});
}
