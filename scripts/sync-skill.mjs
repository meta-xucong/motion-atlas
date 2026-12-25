import {copyFile} from 'node:fs/promises';
import {updateSharing} from './scene-audit.mjs';
await updateSharing();
const base=new URL('../.agents/skills/motion-atlas/',import.meta.url);
await copyFile(new URL('../../../resources.json',base),new URL('references/resources.json',base));
await copyFile(new URL('../../../resource-search.mjs',base),new URL('scripts/resource-search.mjs',base));
for(const module of ['design-tools.mjs','design-engine.mjs','motion-profile.mjs','motion-evidence.json','motion-review.json','interview.mjs']){
  await copyFile(new URL('../../../'+module,base),new URL('scripts/'+module,base));
}
console.log('Skill 目录与检索模块已同步。');

