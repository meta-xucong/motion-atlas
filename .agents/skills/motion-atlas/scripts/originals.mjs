// Local-only collection shared by the installed skill and workbench. No code execution.
import {mkdir,readFile,writeFile,rename,readdir,lstat,realpath} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {types} from './resource-search.mjs';

const home=()=>process.env.MOTION_ATLAS_ORIGINALS||path.join(homedir(),'.motion-atlas','originals');
const slug=/^[a-z][a-z0-9-]{0,27}$/;
const limits={flux:[1,1],sweep:[1,1],reflection:[1,1],glass:[1,4],edge:[1,1],frames:[2,32]};
const fail=message=>{throw new Error(message)};
const clean=(value,length=100)=>typeof value==='string'&&value.trim().length&&value.length<=length&&!/[\u0000-\u001f]/.test(value)?value.trim():fail('无效或过长的文本');
const validSlug=s=>slug.test(clean(s))&&s===s.trim()?s:fail('项目和效果标识须使用小写字母、数字或短横线');
const digest=b=>createHash('sha256').update(b).digest('hex');
const inside=(base,file)=>file.startsWith(base+path.sep);
async function localFile(base,rel,pattern){
  if(!pattern.test(clean(rel,256))||rel.split('/').some(x=>!x||x.startsWith('.')||/^(?:node_modules|vendor|dist|build)$/i.test(x))||/[:\\]/.test(rel))fail('只允许项目中的指定图片和前端文件');
  const full=path.resolve(base,rel);
  if(!inside(base,full)||!inside(base,await realpath(full)))fail('文件不在项目中');
  let cursor=base;
  for(const segment of rel.split('/')){
    cursor=path.join(cursor,segment);
    if((await lstat(cursor)).isSymbolicLink())fail('禁止符号链接');
  }
  const stat=await lstat(full);
  if(!stat.isFile()||!stat.size||stat.size>4*1024*1024)fail('文件为空、无效或超过 4 MB');
  return full;
}
function imageType(b){
  if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'&&b.toString('ascii',12,15)==='VP8')return 'image/webp';
  if(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.toString('ascii',12,16)==='IHDR')return 'image/png';
  if(b[0]===255&&b[1]===216&&b[2]===255&&b.at(-2)===255&&b.at(-1)===217)return 'image/jpeg';
  fail('仅支持 WebP、PNG 和 JPEG');
}
function metadata(project,e){
  const id='own-'+validSlug(project)+'-'+validSlug(e.key);
  const name=clean(e.name,64),description=clean(e.description,265),renderer=e.renderer;
  if(typeof renderer!=='string'||!Object.hasOwn(limits,renderer))fail('不支持的演示方式');
  const [lo,hi]=limits[renderer];
  if(!Array.isArray(e.images)||e.images.length<lo||e.images.length>hi)fail('预览图片数量不符');
  if(!Array.isArray(e.types)||!e.types.length||e.types.length>6||!e.types.every(t=>typeof t==='string'&&Object.hasOwn(types,t)))fail('无效动效分类');
  if(!Array.isArray(e.tags)||e.tags.length>20)fail('标签无效');
  const tags=[project,...e.tags.map(s=>clean(s,32))];
  return {id,name,description,category:e.types[0],types:e.types,tags,preview:true,source:'我的原创',sourceId:'own',
    url:'/?case='+id,original:{project,renderer,images:e.images}};
}

export async function collect(projectRoot,manifestFile,store=home()){
  const base=await realpath(projectRoot);
  if((await lstat(manifestFile)).size>160000)fail('清单过大');
  const {project,ownership,effects}=JSON.parse((await readFile(manifestFile,'utf8')).replace(/^\uFEFF/,''));
  if(ownership!=='original'||!Array.isArray(effects)||!effects.length||effects.length>40)fail('只收录已确认的原创动效');
  validSlug(project);
  const assets={},rows=[],ids=new Set();
  let total=0;
  for(const e of effects){
    const item=metadata(project,e);
    if(ids.has(item.id))fail('效果标识重复');
    ids.add(item.id);
    if(!Array.isArray(e.source)||!e.source.length||e.source.length>10)fail('需要可复用的源码位置');
    for(const rel of e.source)await localFile(base,rel,/\.(?:css|s[ac]ss|jsx?|tsx?|mjs|vue|svelte|html|astro)$/i);
    const images=[];
    for(const rel of e.images){
      const data=await readFile(await localFile(base,rel,/\.(?:webp|png|jpe?g)$/i));
      const key=digest(data);imageType(data);
      if(!assets[key]){
        total+=data.length;
        if(total>16*1024*1024)fail('单个项目预览超过 16 MB');
        assets[key]=data.toString('base64');
      }
      images.push(key);
    }
    if(e.renderer==='frames'&&new Set(images).size<2)fail('帧序列内容相同');
    rows.push({key:e.key,renderer:e.renderer,name:item.name,description:item.description,types:e.types,tags:e.tags,
      images,source:e.source,art:e.images,hook:clean(e.hook,145)});
  }
  await mkdir(store,{recursive:true,mode:0o700});
  const dest=path.join(store,project+'.json'),tmp=dest+'.'+randomUUID()+'.tmp';
  let previous;
  try{previous=JSON.parse(await readFile(dest,'utf8'))}catch(err){if(err.code!=='ENOENT')throw err}
  if(previous&&previous.base!==base)fail('同名项目已被其他路径占用，请更换标识');
  // Upsert only the listed effects. A partial rescan must not erase earlier work.
  for(const row of previous?.rows||[])if(!rows.some(e=>e.key===row.key)){
    rows.push(row);
    for(const key of row.images)assets[key]??=previous.assets[key];
  }
  const body=JSON.stringify({project,base,rows,assets});
  if(rows.length>40||body.length>23*1024*1024)fail('项目超过收藏上限，请另分项目');
  await writeFile(tmp,body,{flag:'wx',mode:0o600});await rename(tmp,dest);
  return [...ids];
}

// Optional private annotations are bound to a specific saved effect, not just its ID.
// A changed image, renderer or source reference invalidates the previous review.
export const reviewKey=(project,row)=>digest(JSON.stringify([project,row]));
async function readReviews(store){
  const file=path.join(store,'.reviews.json');
  try{
    const st=await lstat(file);
    if(st.isFile()&&st.size<=1024*1024)return JSON.parse(await readFile(file,'utf8'))||{};
  }catch{} // Unrated originals must still load if the optional file is missing or invalid.
  return {};
}
export async function collection(store=home(),{images=false,privateRefs=false}={}){
  const items=[],assets=new Map(),refs=new Map(),issues=[];
  let files;
  try{files=await readdir(store)}catch(err){if(err.code==='ENOENT')return {items,assets,refs,issues};throw err}
  const reviews=files.includes('.reviews.json')?await readReviews(store):{};
  for(const file of files.sort().filter(f=>f.endsWith('.json')&&slug.test(f.slice(0,-5)))){
    try{
      const filename=path.join(store,file),st=await lstat(filename);
      if(!st.isFile()||st.size>24*1024*1024)fail('文件异常');
      const {project,base,rows,assets:raw}=JSON.parse(await readFile(filename,'utf8'));
      if(file!==project+'.json'||!Array.isArray(rows)||rows.length>40)fail('项目数据异常');
      const next=[],blobs=new Map();
      for(const e of rows){
        const item=metadata(project,e);
        const rating=reviews[reviewKey(project,e)];
        if(rating&&['DOM','SVG','CSS','Canvas 2D','WebGL','WebGPU'].includes(rating.engine)
          &&['轻微','明显','突出'].includes(rating.level)){
          item.original.review={engine:rating.engine,level:rating.level};
        }
        if(items.some(x=>x.id===item.id)||next.some(x=>x.id===item.id))fail('编号重复');
        for(const key of e.images){
          if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||typeof raw[key]!=='string')fail('素材缺失');
          if(images&&!blobs.has(key)){
            const body=Buffer.from(raw[key],'base64');
            if(digest(body)!==key)fail('图片与索引不一致');
            blobs.set(key,{body,type:imageType(body)});
          }
        }
        if(privateRefs)refs.set(item.id,{base,source:e.source,art:e.art,hook:e.hook});
        next.push(item);
      }
      items.push(...next);for(const [k,v] of blobs)assets.set(k,v);
    }catch{issues.push(file)}
  }
  return {items,assets,refs,issues};
}

async function run(args){
  if(args[0]==='--collect'&&args[1]&&args.length<=3){
    const ids=await collect(args[1],args[2]||path.join(args[1],'motion-atlas.originals.json'));
    console.log(JSON.stringify({collected:ids}));return;
  }
  if(args[0]==='--show'&&args.length===2){
    const {refs,items}=await collection(home(),{privateRefs:true});
    const item=items.find(i=>i.id===args[1]);if(!item)fail('找不到指定原创');
    const ref=refs.get(item.id);
    const files=[];
    for(const f of [...ref.source,...ref.art])files.push(await localFile(ref.base,f,/\.(css|s[ac]ss|jsx?|tsx?|mjs|vue|svelte|html|astro|png|webp|jpe?g)$/i));
    console.log(JSON.stringify({id:item.id,hook:ref.hook,files},null,2));return;
  }
  console.log('node scripts/originals.mjs --collect 项目目录 [原创清单.json]\nnode scripts/originals.mjs --show own-项目-效果');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))run(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
