import { build } from 'esbuild';
import path from 'node:path';
import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';

const dir='public/studio-v2';
await mkdir(dir,{recursive:true});
await build({
  entryPoints:['studio-v2/main.jsx'],
  outfile:dir+'/app.js', bundle:true, minify:true, platform:'browser', jsx:'automatic',
  format:'iife', target:'es2020', external:['./display.woff2'],
  legalComments:'inline', alias:{'@/lib/utils':path.resolve('previews/utils.js')},
  define:{'process.env.NODE_ENV':'"production"'}
});
await copyFile('studio-v2/index.html',dir+'/index.html');
for (const file of ['display.woff2','form.webp','signal.webp','matter.webp','studio.webp']){
  await copyFile('studio-v2/media/'+file,dir+'/'+file);
}
const documents=['vendor/mp/LICENSE.md','studio-v2/media/OFL.txt','node_modules/react/LICENSE',
  'node_modules/react-dom/LICENSE','node_modules/lucide-react/LICENSE','node_modules/motion/LICENSE.md'];
const credits=await Promise.all(documents.map(async name=>name+'\n\n'+(await readFile(name,'utf-8'))));
await writeFile(dir+'/credits.txt',credits.join('\n\n----------------\n\n'));
console.log('Refract Studio → '+dir+'/index.html');

// The single-file edition has no module, font, CDN or image requests.
const media={};
for (const id of ['form','signal','matter','studio']){
  media[id]='data:image/webp;base64,'+(await readFile(dir+'/'+id+'.webp','base64'));
}
const font='data:font/woff2;base64,'+(await readFile(dir+'/display.woff2','base64'));
const css=(await readFile(dir+'/app.css','utf8')).replace('./display.woff2',font);
const js=(await readFile(dir+'/app.js','utf8')).replace(/<\/script/gi,'<\\/script');
const html=(await readFile(dir+'/index.html','utf8'))
  .replace(/<link rel="preload"[^>]+>/,'')
  .replace('<link rel="stylesheet" href="./app.css" />',()=>'<style>'+css+'</style>')
  .replace('<script defer src="./app.js"></script>','')
  .replace('</body>',()=>'<script type="text/plain" id="credits">'+credits.join('\n\n')+'</script>\n'
    +'<script>window.refractImages='+JSON.stringify(media)+';</script>\n<script>'+js+'</script></body>');
await writeFile(dir+'/Refract-Studio.html',html);
console.log('Portable HTML → '+dir+'/Refract-Studio.html');

