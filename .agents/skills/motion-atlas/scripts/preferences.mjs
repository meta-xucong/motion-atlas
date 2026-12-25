import path from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {atomic,locked,readJSON} from './board-state.mjs';
import {materialProfile} from './motion-profile.mjs';

const directory=()=>process.env.MOTION_ATLAS_PREFERENCES||path.join(homedir(),'.motion-atlas','preferences');
const history=()=>path.join(directory(),'choices.json');
const disabled=()=>process.env.MOTION_ATLAS_MEMORY==='off'||process.env.NODE_TEST_CONTEXT&&!process.env.MOTION_ATLAS_PREFERENCES;
const valid=id=>typeof id==='string'&&/^[a-z0-9-]{2,120}$/.test(id);
async function read(){
  if(disabled())return {enabled:false,ids:[]};
  const data=await readJSON(history());
  return {enabled:data?.enabled!==false,ids:Array.isArray(data?.ids)?data.ids.filter(valid).slice(-80):[]};
}
const stats=state=>({enabled:state.enabled,count:state.ids.length});
export async function preferences(action='status',id){
  if(action==='status'||disabled())return stats(await read());
  return locked(directory(),async()=>{
    const state=await read();
    if(action==='off'||action==='on')state.enabled=action==='on';
    else if(action==='clear')state.ids=[];
    else if(['choose','undo'].includes(action)&&valid(id)){
      if(!state.enabled)return stats(state);
      state.ids=state.ids.filter(x=>x!==id);
      if(action==='choose')state.ids.push(id);
      state.ids=state.ids.slice(-80);
    }else throw Error('无效偏好设置');
    await atomic(history(),JSON.stringify(state));
    return stats(state);
  });
}
export async function preferenceWeights(items){
  const prefs=new Map(),state=await read().catch(()=>null);
  if(!state?.enabled||!state.ids.length)return prefs;
  const index=new Map(items.map(x=>[x.id,x]));
  for(const [n,id] of state.ids.toReversed().entries()){
    const item=index.get(id);
    if(!item||item.referenceKind)continue;
    const level=materialProfile(item).level;
    for(const k of ['id:'+id,'source:'+item.sourceId,item.study&&'study:'+item.study,level!=='待评估'&&'level:'+level]){
      if(k)prefs.set(k,Math.min(5,(prefs.get(k)||0)+Math.pow(.94,n)));
    }
  }
  return prefs;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const command=process.argv[2]||'status';
  if(!['status','on','off','clear'].includes(command))throw Error('使用 status、on、off 或 clear');
  console.log(JSON.stringify(await preferences(command)));
}
