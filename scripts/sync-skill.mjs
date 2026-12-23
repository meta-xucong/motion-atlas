import {copyFile} from 'node:fs/promises';
const base=new URL('../.agents/skills/motion-atlas/',import.meta.url);
await copyFile(new URL('../../../resources.json',base),new URL('references/resources.json',base));
await copyFile(new URL('../../../resource-search.mjs',base),new URL('scripts/resource-search.mjs',base));
console.log('Skill 目录与检索模块已同步。');

