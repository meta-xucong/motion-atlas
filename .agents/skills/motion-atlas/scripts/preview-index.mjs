import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const read=file=>readFile(file,'utf8').then(JSON.parse).catch(()=>({}));
export async function workbenchRoot(){
  const config=await read(new URL('../.workbench.json',import.meta.url));
  return path.resolve(process.env.MOTION_ATLAS_ROOT||config?.root||fileURLToPath(new URL('../../../../',import.meta.url)));
}

// Use the same precedence as the gallery. No private file paths leave this process.
export function defaultModes(legacy,spec){
  const modes={...legacy?.modes};
  // Older installations play a recording on the card and mount the component on expand.
  for(const id of Object.keys(modes)){
    if(modes[id]==='native'&&spec?.[id]?.replay)modes[id]='adapted';
  }
  return modes;
}
export function obsoleteRecording(id,row){
  return id.startsWith('motion-sections-')&&row?.mode==='reel'&&!row.officialVideo;
}
export async function previewIndex(root){
  if(process.env.NODE_TEST_CONTEXT)return {};
  const base=path.join(root,'.local-motion');
  const [legacy,synced,classic,spec]=await Promise.all(['real/public/catalog.json','sync/index.json','build/manifest.json','real/public/spec.json'].map(file=>read(path.join(base,file))));
  const modes={...defaultModes(legacy,spec),notes:{...legacy?.notes},interactive:{}};
  for(const id of Object.keys(legacy?.modes||{})){
    if(spec?.[id]?.liveComponent||spec?.[id]?.replay&&spec[id].mode==='native')modes.interactive[id]=true;
  }
  for(const id of classic?.ids||[])modes[id]||='local';
  for(const [id,row] of Object.entries(synced||{})){
    if(obsoleteRecording(id,row))continue;
    if((!modes[id]||row?.preferRecording)&&['native','adapted','reel','reference'].includes(row?.mode)&&/^p-[a-z0-9_-]+\.(html|jpg|webm|mp4)$/.test(row.file)){
      modes[id]=row.mode;
      if(row.note)modes.notes[id]=row.note;
      if(row.live?.mode==='native')modes.interactive[id]=true;
      else delete modes.interactive[id];
    }
  }
  return modes;
}
const labels={native:'官方组件 · 本机运行',local:'本地官方组件',adapted:'官方组件实录',film:'官网视频',clip:'官网演示视频',reel:'官网实录',layout:'响应式实录',shared:'官网合并示例',reference:'静态参考',pending:'待核验 · 仅看静帧',theme:'官网明暗对照',parameters:'官方参数对照',short:'官网静帧 · 需授权',still:'官网静态示例',manual:'官网实拍 · 需手动',site:'官网实拍 · 放大试玩',blocked:'原站受限'};
export const installedKind=(modes,id)=>labels[modes?.[id]];
