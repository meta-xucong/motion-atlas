import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {materialProfile,annotatedMaterial} from './motion-profile.mjs';
import {defaultModes} from './.agents/skills/motion-atlas/scripts/preview-index.mjs';
import {searchResources,userSearchText} from './resource-search.mjs';
import {createHandoff} from './handoff.mjs';

const read=async name=>JSON.parse(await readFile(new URL(name,import.meta.url),'utf8'));
const index=await read('motion-review.json'),items=(await read('resources.json')).items;
const item=id=>items.find(x=>x.id===id);
const profile=id=>materialProfile(item(id));
const levels=['轻微','明显','突出'];

test('audit covers both original cohorts exactly once, with the documentation entry separated',async()=>{
  assert.equal(Object.keys(index).length,669);
  const rows=Object.values(index);
  assert.equal(rows.filter(r=>r.check).length,457);
  assert.equal(rows.filter(r=>r.measure||r.check==='guide').length,312);
  assert.equal(rows.filter(r=>r.check&&r.measure||r.check==='guide').length,100);
  assert.equal(rows.filter(r=>r.engine==='WebGL').length,39);
  assert.equal(rows.filter(r=>r.engine==='WebGPU').length,11);
  const measured=items.filter(x=>index[x.id]?.measure);
  // Preserve the original video measurements. Four current galleries now
  // provide static examples and should not appear in motion recommendations.
  const stills=['cu-dither-image','cu-gradient-heading','cu-hero-static-radial-gradient','shadcn-typography'];
  assert.deepEqual(measured.filter(x=>x.referenceKind).map(x=>x.id).sort(),stills);
  assert.deepEqual(levels.map(level=>measured.filter(x=>materialProfile({...x,referenceKind:undefined}).level===level).length),[80,158,73]);
  assert.deepEqual(levels.map(level=>measured.filter(x=>materialProfile(x).level===level).length),[79,158,70]);
  assert.deepEqual(await read('.agents/skills/motion-atlas/scripts/motion-review.json'),index);
  for(const [id,r] of Object.entries(index)){
    const x=item(id);
    assert.ok(x,id);
    const m=materialProfile(x);
    if(r.check==='guide'){
      assert.ok(x.guide);
      assert.equal(m.level,'不适用');
      assert.equal(m.webgl,null);
      continue;
    }
    if(r.check==='unresolved'){
      assert.equal(m.webgl,null,id);
      assert.equal(m.engine,'待核实',id);
    }else if(r.check){
      assert.ok(['source','stage','canvas','docs','component'].includes(r.check),id);
      assert.equal(m.engine,r.engine,id);
      assert.equal(m.webgl,r.engine==='WebGL',id);
    }
    if(r.measure){
      assert.ok(!x.guide,id);
      if(stills.includes(id)){
        assert.equal(x.referenceKind,'static',id);
        assert.equal(m.level,'参考',id);
        assert.equal(r.measure,'movie',id);
      }else assert.ok(!x.referenceKind&&levels.includes(m.level),id);
      assert.ok(['live','action','movie','scroll'].includes(r.measure),id);
      assert.ok(Number.isInteger(r.frames)&&r.frames>=2,id);
      assert.ok(r.area>=0&&r.area<=100&&(r.area>0||r.subtle>0),id);
      if(r.subtle)assert.equal(m.level,'轻微',id);
      if(r.control)assert.notEqual(m.level,'突出',id);
    }
  }
});

test('public evidence contains only classifications and measurements',async()=>{
  const allowed=new Set(['engine','check','measure','frames','area','subtle','steps','control']);
  for(const row of Object.values(index)){
    for(const [k,v] of Object.entries(row)){
      assert.ok(allowed.has(k),k);
      if(k==='engine')assert.ok(['DOM','CSS','SVG','Canvas 2D','WebGL','WebGPU'].includes(v));
      else if(k==='control')assert.equal(v,true);
      else if(!['check','measure'].includes(k))assert.ok(Number.isFinite(v));
    }
  }
  for(const row of Object.values(await read('motion-evidence.json'))){
    assert.ok(Object.keys(row).every(k=>['registry','change','engine','direct','deps','pointer','touch','reduced'].includes(k)));
    assert.ok((row.deps||[]).every(name=>/^(?:@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(name)));
  }
});

test('hardware filters exclude unresolved cases and distinguish WebGPU, WebGL and Canvas 2D',()=>{
  assert.equal(profile('motion-three-tsl').engine,'WebGPU');
  assert.equal(profile('motion-vgpu-camera').cost,'高');
  assert.equal(profile('motion-three-materials').webgl,true);
  assert.equal(profile('motion-particle-orb').webgl,true);
  assert.equal(profile('ac-block-dot-distortion-shader').engine,'Canvas 2D');
  assert.equal(profile('cu-ai-blob-warp').webgl,true);
  assert.equal(profile('motion-apple-intelligence').engine,'CSS');
  const unresolved=items.filter(x=>index[x.id]?.check==='unresolved');
  assert.equal(unresolved.length,3);
  assert.equal(profile('motion-confetti').trigger,'点击');
  assert.equal(profile('motion-apple-watch-home-screen').trigger,'拖动或滑动');
  assert.ok(profile('motion-threejs-ocarina-watercolour').deps.includes('three'));
  assert.deepEqual(searchResources(unresolved,'只看 WebGL 动效'),[]);
  assert.deepEqual(searchResources(unresolved,'不要 WebGL 的动效'),[]);
  const gpu=searchResources(items,'只看 WebGPU 动效');
  assert.ok(gpu.length&&gpu.every(x=>materialProfile(x).engine==='WebGPU'));
  const q=userSearchText(['不要 WebGL 和 WebGPU 的动效','改看背景'].map(content=>({role:'user',content})));
  const noGPU=searchResources(items,q);
  assert.ok(noGPU.length&&noGPU.every(x=>['DOM','CSS','SVG','Canvas 2D'].includes(materialProfile(x).engine)));
});

test('a preserved site film with a local component reports the actual view to Codex',async()=>{
  const id='ac-3d-card',modes={[id]:'reel',interactive:{[id]:true},notes:{[id]:'官网公开演示实录'}};
  const desk=createHandoff(items,{target:async()=>null,formats:()=>modes});
  const {ticket}=desk.issue({phase:'recommend',matches:[{id}]},'卡片');
  for(const mode of ['reel','native']){
    const {message}=await desk.prepare({ticket,ids:[id],views:{[id]:mode}});
    const row=JSON.parse(message.split('\n').find(l=>l.startsWith('{'))).候选[0];
    assert.equal(row.preview,mode==='native'?'官方组件 · 本机运行':'官网实录');
    assert.equal(row.预览依据,'页面反馈');
    assert.equal(Boolean(row.演示方式),mode==='reel');
    assert.equal(row.画面===modes.notes[id],mode==='reel');
  }
});

test('legacy recordings are identified as recordings until the user opens a live demo',async()=>{
  const id='tailwind-animate-pulse',original={modes:{[id]:'native'}};
  const modes=defaultModes(original,{[id]:{mode:'native',replay:true}});
  assert.equal(original.modes[id],'native');
  assert.equal(modes[id],'adapted');
  assert.equal(annotatedMaterial(item(id),{}).quality.includes('示意'),true);
  const desk=createHandoff(items,{target:async()=>null,formats:()=>({...modes,interactive:{[id]:true}})});
  const {ticket}=desk.issue({phase:'recommend',matches:[{id}]},'动画');
  for(const [mode,name] of [['adapted','官方组件实录'],['native','官方组件 · 本机运行']]){
    const {message}=await desk.prepare({ticket,ids:[id],views:{[id]:mode}});
    const row=JSON.parse(message.split('\n').find(l=>l.startsWith('{'))).候选[0];
    assert.equal(row.preview,name);
    assert.equal(row.预览依据,'页面反馈');
    assert.equal(row.视觉幅度,profile(id).level);
    assert.equal(Boolean(row.演示方式),mode==='adapted');
  }
});
