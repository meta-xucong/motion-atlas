import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {featured,createFeature} from './public/assets/featured.js';
import {studyFor} from './public/assets/studies.js';
import {coverage,frameProblem,samplePixels,blankBackground} from './public/assets/preview-health.js';

const rect=(width,height,left=0,top=0)=>({width,height,left,top,right:left+width,bottom:top+height});

test('Aurora must cover the card, even when the title itself is visible',()=>{
  const frame=rect(1020,367),collapsed=rect(90,33,465,167);
  assert.ok(coverage(frame,collapsed)<.01);
  assert.equal(coverage(frame,rect(1200,410,-40,-20)),1);
  assert.equal(coverage(frame,rect(1020,367,1020,0)),0);
  const stage=layer=>({
    getBoundingClientRect:()=>frame,
    querySelector:selector=>selector==='.stage-content'?{}:layer
  });
  const id='ac-aurora-background';
  assert.match(frameProblem(id,stage(null)),/缺少背景/);
  assert.match(frameProblem(id,stage({getBoundingClientRect:()=>collapsed})),/没有铺满/);
  assert.match(frameProblem(id,stage({getBoundingClientRect:()=>frame})),/极光渐变/);
  assert.match(frameProblem('rb-floating-lines',stage(null)),/背景画布/);
  assert.equal(frameProblem('rb-floating-lines',stage({getBoundingClientRect:()=>frame,width:1020,height:367})),'');
});

test('canvas checks flag opaque black, flat fields and near-invisible line work',()=>{
  const black=samplePixels([0,0,0,255,0,0,0,255]);
  const empty=samplePixels([255,255,255,0,0,0,0,0]);
  const flat=samplePixels([120,90,78,255,122,93,79,255]);
  const bright=samplePixels([0,0,0,255,64,220,255,255]);
  assert.equal(blankBackground('rb-aurora',[null,empty]),false); // WebGL buffer already discarded
  assert.equal(blankBackground('rb-aurora',[black,empty,flat]),true);
  assert.equal(blankBackground('rb-aurora',[empty,bright,black]),false);
  assert.equal(blankBackground('rb-floating-lines',[{...bright,visible:.003}]),true);
  assert.equal(blankBackground('rb-floating-lines',[bright]),false);
});

function drawSignature(paint,state){
  let marks=0,signature=0;
  const gradient={addColorStop(offset){assert.ok(offset>=0&&offset<=1)}};
  const ctx={globalAlpha:1};
  for(const method of ['save','restore','scale','rotate','translate','createLinearGradient','createRadialGradient',
    'moveTo','lineTo','bezierCurveTo','arc','beginPath','closePath','fill','stroke','fillRect','fillText']){
    ctx[method]=(...values)=>{
      if(['stroke','fillRect','fill','fillText'].includes(method))marks++;
      for(const n of values)if(typeof n==='number'){
        assert.ok(Number.isFinite(n),state.id+' '+method);
        signature=Math.imul(signature,31)+Math.round(n*1000);
      }
      if(method.startsWith('create'))return gradient;
    };
  }
  paint({...state,ctx});
  assert.ok(marks>50,state.id+' draws only '+marks+' marks');
  return signature;
}

test('featured and repaired backgrounds move on their own and respond to input without WebGL',async()=>{
  const {items}=JSON.parse(await readFile(new URL('./resources.json',import.meta.url),'utf8'));
  assert.equal(new Set(featured).size,3);
  for(const id of [...featured,'ac-aurora-background','rb-aurora','rb-soft-aurora','rb-floating-lines']){
    const item=items.find(x=>x.id===id);
    assert.ok(item.preview&&!item.study,id);
    const feature=createFeature(id);
    if(featured.includes(id))assert.ok(feature,id);
    const paint=feature?.paint||studyFor(id,item.category);
    for(const [w,h] of [[240,155],[420,310],[1020,367]]){
      const state={id,w,h,t:1.25,px:.5,py:.5,click:-10,held:false,active:false};
      const first=drawSignature(paint,state);
      assert.notEqual(first,drawSignature(paint,{...state,t:1.78}),id+' is motionless');
      assert.notEqual(first,drawSignature(paint,{...state,px:.73,py:.16,click:1.22,held:true,active:true}),id+' ignores input');
    }
    feature?.dispose();
  }
});
