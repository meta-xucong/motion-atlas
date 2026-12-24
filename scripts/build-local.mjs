import {build} from 'esbuild';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const local=path.join(root,'.local-motion'),out=path.join(local,'build');
const exists=async p=>{try{await access(p);return true}catch{return false}};
if(!await exists(path.join(local,'entries.jsx'))){
  if(await exists(path.join(local,'sync/index.json'))){
    console.log('自动预览已在 setup:local 中构建。没有额外的手动适配。');process.exit(0);
  }
  throw new Error('请先运行 npm run setup:local，或按 docs/local-previews.md 创建本地适配。');
}
const catalog=JSON.parse(await readFile(path.join(root,'resources.json'),'utf8')).items;
const records=JSON.parse(await readFile(path.join(local,'components.json'),'utf8'));
if(!Array.isArray(records)||!records.length)throw new Error('components.json 需要案例记录数组。');
const ids=records.map(x=>x.id);
if(new Set(ids).size!==ids.length || ids.some(id=>!catalog.some(x=>x.id===id)))
  throw new Error('本地案例 ID 重复或不在目录中。');
await mkdir(out,{recursive:true});
// Some Windows WebGL drivers return zero derivatives inside the shader's varying loop.
// Apply a one-pixel lower bound when bundling, leaving the downloaded files untouched.
const shaderPortability={name:'preview-shader-portability',setup(builder){
  builder.onLoad({filter:/[\\/]FloatingLines\.[jt]sx$/},async({path:file})=>{
    if(!file.startsWith(local+path.sep))return;
    const contents=(await readFile(file,'utf8'))
      .replace(/max\(slope,\s*1e-5\)/g,'max(slope, 2.0 / uResolution.y)')
      .replace(/smoothstep\(size \+ soft, size - soft, gap\)/g,'(1.0 - smoothstep(size - soft, size + soft, gap))');
    return {contents,loader:path.extname(file).slice(1)};
  });
}};
const bundle=await build({
  plugins:[shaderPortability],
  entryPoints:[path.join(root,'scripts','local-runtime.jsx')],
  outfile:path.join(out,'preview.js'),bundle:true,minify:true,format:'esm',platform:'browser',jsx:'automatic',
  nodePaths:[path.join(local,'node_modules'),path.join(root,'node_modules')],
  alias:{react:path.join(root,'node_modules','react'),'react-dom':path.join(root,'node_modules','react-dom'),
    '@/lib/utils':path.join(root,'previews','utils.js')},
  define:{'process.env.NODE_ENV':'"production"'},loader:{'.svg':'dataurl','.png':'dataurl','.woff2':'dataurl'},
  external:['/studio-v2/*'],write:false,logLevel:'warning'
});
for(const file of bundle.outputFiles)await writeFile(file.path,file.contents);
if(!bundle.outputFiles.some(file=>file.path.endsWith('.css')))await writeFile(path.join(out,'preview.css'),'');
await writeFile(path.join(out,'manifest.json'),JSON.stringify({ids},null,2));
console.log('本地预览已构建，共 '+ids.length+' 个。重新加载工作台即可查看。');
