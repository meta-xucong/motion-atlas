import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sources} from './ui-kit.js';
import {searchResources,types} from './resource-search.mjs';
import {shapes} from './public/assets/icon-shapes.js';
import {designIntent} from './design-engine.mjs';
import {tools} from './design-tools.mjs';

const load=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const {items,counts,updatedAt}=await load('./resources.json');
const {coverage,sourceUrls,...record}=await load('./docs/catalog/sources.json');
const rows=source=>items.filter(x=>x.sourceId===source);
const links=source=>new Set(rows(source).flatMap(x=>[x.url,...Object.values(x.variants||{})]));
const results=q=>searchResources(items,q,20);

test('source snapshot matches the 23 reviewed origins and all framework links',()=>{
  assert.equal(new Set([...tools.map(t=>t.id),...sources.map(([id])=>id)]).size,23);
  assert.equal(record.updatedAt,updatedAt);
  assert.deepEqual(record.counts,counts);
  for(const t of tools)assert.ok(Object.values(sourceUrls).includes(t.url.replace('github.com','raw.githubusercontent.com')+'/HEAD/README.md'),t.id);
  for(const [id,name] of sources){
    assert.equal(counts[id],rows(id).length);
    assert.ok(rows(id).every(x=>x.source===name&&x.types.every(t=>Object.hasOwn(types,t))),id);
  }
  for(const x of items)for(const u of Object.values(x.variants||{})){
    assert.equal(new URL(u).protocol,'https:');
    assert.equal(new URL(u).hostname,new URL(x.url).hostname);
  }
  assert.equal([...links('motion')].filter(x=>x.includes('/examples/')).length,coverage.motionExamples);
  assert.equal([...links('motion')].filter(x=>x.includes('/ui/')).length,coverage.motionUI);
  assert.equal([...links('shadcn')].filter(x=>/\/docs\/(components|ai-elements)\//.test(x)).length,coverage.shadcnDocs);
  assert.equal(rows('recharts').length,coverage.recharts);
  const demos=rows('magic').flatMap(x=>x.demos||[]);
  assert.equal(new Set(demos).size,coverage.magicExamples);
  for(const id of demos)assert.ok(results(id).some(x=>x.demos?.includes(id)),id);
  assert.equal(rows('au').filter(x=>x.variants?.Vue&&x.study!=='symbol').length,coverage.auVue);
});

test('every animated icon has its local line art and retains its Vue page',()=>{
  const icons=rows('au').filter(x=>x.study==='symbol');
  assert.equal(Object.keys(shapes).length,coverage.animatedIcons);
  assert.equal(icons.length,coverage.animatedIcons);
  for(const x of icons){
    assert.match(shapes[x.id],/<(?:path|rect|circle|ellipse) /);
    assert.doesNotMatch(shapes[x.id],/<(?:script|image|use)|href|url\(|\bon\w+=/i);
    assert.match(x.variants.Vue,/\/docs\/vue\/icons\//);
  }
  assert.equal(results('Animate UI 铃铛图标')[0].id,'au-icon-lucide-bell');
  for(const pack of ['lucide','hugeicons']){
    const all=searchResources(items,'浏览全部 '+pack+' 图标');
    assert.deepEqual(new Set(all.map(x=>x.id)),new Set(icons.filter(x=>x.series===pack).map(x=>x.id)));
  }
  assert.ok(results('星空背景').every(x=>x.study!=='symbol'));
});

test('new source names open relevant cases while preserving standalone tool intent',()=>{
  const checks=[
    ['Magic UI 流光边框','magic','border-beam'],['Motion 轮播','motion','carousel'],
    ['Recharts 饼图','recharts','pie'],['Embla Carousel 轮播','embla',''],
    ['shadcn/ui 按钮','shadcn','button'],['Tailwind CSS 动画','tailwind','animate'],
    ['dnd kit 拖拽排序','dnd','sortable'],['Sonner 成功通知','sonner','success'],
    ['Animate UI 烟花背景','au','fireworks'],['Libraries.dev 磁力动效','ld','magnetic']
  ];
  for(const [q,src,part] of checks){
    assert.equal(designIntent(q),'motion',q);
    const found=results(q);
    assert.ok(found.length>0&&found.every(x=>x.sourceId===src),q);
    assert.ok(found.slice(0,4).some(x=>x.id.includes(part)),q);
  }
  assert.equal(results('Grid Motion')[0].id,'rb-grid-motion');
  assert.equal(designIntent('Embla Carousel'),'design');
});
