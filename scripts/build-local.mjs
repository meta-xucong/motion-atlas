import {build} from 'esbuild';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const local=path.join(root,'.local-motion'),out=path.join(local,'build');
const exists=async p=>{try{await access(p);return true}catch{return false}};
if(!await exists(path.join(local,'entries.jsx')))throw new Error('请先运行 npm run setup:local，或按 docs/local-previews.md 创建本地适配。');
const catalog=JSON.parse(await readFile(path.join(root,'resources.json'),'utf8')).items;
const records=JSON.parse(await readFile(path.join(local,'components.json'),'utf8'));
if(!Array.isArray(records)||!records.length)throw new Error('components.json 需要案例记录数组。');
const ids=records.map(x=>x.id);
if(new Set(ids).size!==ids.length || ids.some(id=>!catalog.some(x=>x.id===id)))
  throw new Error('本地案例 ID 重复或不在目录中。');
await mkdir(out,{recursive:true});
await build({
  entryPoints:[path.join(root,'scripts','local-runtime.jsx')],
  outfile:path.join(out,'preview.js'),bundle:true,format:'esm',platform:'browser',jsx:'automatic',
  nodePaths:[path.join(local,'node_modules'),path.join(root,'node_modules')],
  alias:{react:path.join(root,'node_modules','react'),'react-dom':path.join(root,'node_modules','react-dom')},
  define:{'process.env.NODE_ENV':'"production"'},loader:{'.svg':'dataurl','.png':'dataurl','.woff2':'dataurl'},
  logLevel:'warning'
});
if(!await exists(path.join(out,'preview.css')))await writeFile(path.join(out,'preview.css'),'');
await writeFile(path.join(out,'manifest.json'),JSON.stringify({ids},null,2));
console.log('本地预览已构建，共 '+ids.length+' 个。重新加载工作台即可查看。');
