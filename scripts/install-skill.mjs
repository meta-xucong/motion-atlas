import {cp, mkdir, access} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
if(args.includes('--help')){
  console.log('npm run install:skill -- [--global] [--replace]\n默认使用项目内 .agents/skills。--global 安装到 ~/.agents/skills。');
  process.exit(0);
}
if(args.some(x=>!['--global','--replace'].includes(x))){console.error('未知参数');process.exit(1)}
const source=path.join(root,'.agents','skills','motion-atlas');
if(!args.includes('--global')){await access(path.join(source,'SKILL.md'));console.log('项目 Skill 已就绪 '+source);process.exit(0)}
const parent=path.join(homedir(),'.agents','skills'),dest=path.join(parent,'motion-atlas');
let exists=false;try{await access(dest);exists=true}catch{}
if(exists&&!args.includes('--replace')){console.error('目标已存在。确认覆盖后使用 --replace。');process.exit(1)}
await mkdir(parent,{recursive:true});
await cp(source,dest,{recursive:true,force:args.includes('--replace'),errorOnExist:!args.includes('--replace')});
console.log('已安装 '+dest+'。重新打开 Codex 对话以刷新 Skill。');

