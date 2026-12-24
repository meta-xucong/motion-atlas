// Trace the drawing instructions at fixed times, with identical seed and photos.
// This catches accidental duplicates, not visual fidelity to an external site.
import {drawScene} from '../public/assets/scenes.js';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

export function traceStudy(item){
  const hash=createHash('sha256');
  const record=(n,args)=>hash.update(n+' '+args.map(v=>v?.src?.startsWith('data:image/svg+xml')?v.src:typeof v==='number'?Math.round(v*100):typeof v==='string'?v.replace(/hsla\([^)]+\)|#[0-9a-f]+$/gi,'paint'):'object').join(' ')+'\n');
  const grad={addColorStop(){}};
  const ctx=new Proxy({measureText:str=>({width:9*str.length}),canvas:null},{
    get(obj,n){
      if(n in obj)return obj[n];
      return obj[n]=(...args)=>{record(n,args);if(n.startsWith('create'))return grad};
    },
    set(o,n,v){if(['filter','shadowBlur','lineWidth','globalAlpha','font','globalCompositeOperation'].includes(n))record(n,[v]);o[n]=v;return true}
  });
  for(const [t,active,px,py] of [[.32,false,.5,.5],[1.42,false,.5,.5],[2.72,false,.5,.5],[3.4,true,.26,.67]]){
    drawScene({ctx,w:400,h:250,t,active,px,py,click:active?3:-10,held:active,presses:active?1:0,id:item.id,item,seed:12});
  }
  return hash.digest('hex');
}

export function audit(items){
  const groups=new Map();
  const before=globalThis.Image;
  globalThis.Image=class {naturalWidth=480;naturalHeight=360};
  try{
    for(const item of items.filter(i=>i.study)){
      const k=traceStudy(item);
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(item);
    }
  }finally{if(before)globalThis.Image=before;else delete globalThis.Image}
  const sets=[...groups.values()];
  const shared=sets.filter(row=>row.length>1);
  const aliases=shared.filter(row=>new Set(row.map(x=>x.name)).size>1);
  return {unique:sets.length-shared.length,groups:sets.length,shared:shared.flat().length,aliases:aliases.map(row=>row.map(x=>x.name)),sets};
}
// Use the same neutral input for every implementation. A series can share a
// rendering, but this must be visible to people browsing either client.
export async function updateSharing(){
  const file=new URL('../resources.json',import.meta.url);
  const original=await readFile(file,'utf8'),catalog=JSON.parse(original);
  const {sets}=audit(catalog.items);
  for(const row of sets){
    for(const item of row){
      delete item.studyGroup;
      if(row.length>1)item.studyGroup=row[0].id;
    }
  }
  const text=JSON.stringify(catalog,null,2)+'\n';
  if(text!==original)await writeFile(file,text);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {items}=JSON.parse(await readFile(new URL('../resources.json',import.meta.url),'utf8'));
  const {sets,aliases,...report}=audit(items);
  const unmarked=sets.filter(row=>row.some(it=>it.studyGroup!==(row.length===1?undefined:row[0].id)));
  console.log(JSON.stringify({...report,sharedAcrossTitles:aliases.length,unmarked:unmarked.length},null,2));
  if(unmarked.length)process.exitCode=1;
}
