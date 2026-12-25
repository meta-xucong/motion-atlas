import {cp, mkdir, access, writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
if(args.includes('--help')){
  console.log('npm run install:skill -- [--global] [--replace] [--grill-only]\n默认检查项目的两个 Skill。--global 安装到 ~/.agents/skills。');
  process.exit(0);
}
if(args.some(x=>!['--global','--replace','--grill-only'].includes(x))){console.error('未知参数');process.exit(1)}
const names=args.includes('--grill-only')?['grill-me']:['grill-me','motion-atlas'];
const parent=path.join(homedir(),'.agents','skills');
const replace=args.includes('--replace');
for(const name of names){
  await access(path.join(root,'.agents','skills',name,'SKILL.md'));
  if(args.includes('--global')&&!replace){
    const exists=await access(path.join(parent,name)).then(()=>true,()=>false);
    if(exists){console.error(name+' 已存在。检查本机改动后使用 --replace。');process.exit(1)}
  }
}
if(!args.includes('--global')){console.log('项目 Skill 已就绪 '+names.join('、'));process.exit(0)}
await mkdir(parent,{recursive:true});
for(const name of names){
  await cp(path.join(root,'.agents','skills',name),path.join(parent,name),
    {recursive:true,force:replace,errorOnExist:!replace});
  if(name==='motion-atlas'){
    await writeFile(path.join(parent,name,'.workbench.json'),JSON.stringify({root}),{mode:0o600});
  }
}
console.log('已安装 '+names.join('、')+'。重新打开 Codex 对话以刷新 Skill。');

