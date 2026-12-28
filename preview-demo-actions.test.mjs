import test from 'node:test';
import assert from 'node:assert/strict';
import {demoAction,demoGesture} from './scripts/preview-sync/demo-actions.mjs';
import {plan} from './scripts/preview-sync/plan.mjs';
import {siteAction,useGraphics} from './scripts/preview-sync/site-actions.mjs';

const ids=new Set([
  'ac-block-navbar-pill','ac-interactions-pixel-prompt-button','ac-interactions-paper-plane-send',
  'shadcn-message-scroller','ac-block-background-with-lines','ac-block-background-with-shooting-stars',
  'ac-block-faqs-with-dashed-lines',
  'ac-dither-shader','ac-interactions-gooey-waitlist','motion-vgpu-colours',
  'ac-block-hero-with-background-and-navbar','ac-block-inline-icon-illustration',
  'ac-shooting-stars','ac-stars-background','ac-block-hero-section-with-noise-background','ac-block-text-highlight-illustration',
  'ac-floating-navbar','ac-apple-cards-carousel','ac-block-features-with-sticky-scroll',
  'ac-block-hero-section-with-tabs','cu-marketing-hero-analytics',
  'ac-macbook-scroll','ac-block-multi-level-features-with-illustrations','motion-components-sparkline',
  'ac-pixelated-canvas',
  'ac-link-preview','ac-notch','ac-stateful-button','ac-block-navbar-with-children',
  'ac-block-simple-navbar-with-hover-effects','ac-block-ribbon-gradient-shader',
  'ac-block-collapsible-sidebar','ac-block-stats-for-changelog','cu-grid-beam',
  'motion-vgpu-camera','motion-components-scroll-zoom-reveal'
]);

test('only listed public demos use targeted gestures and all require moving footage',()=>{
  const rows=plan({});
  assert.deepEqual(new Set(rows.filter(r=>demoAction(r.item.id)).map(r=>r.item.id)),ids);
  for(const {item,rule,action} of rows.filter(r=>ids.has(r.item.id))){
    assert.equal(action,'page',item.id);
    assert.equal(rule.static,false,item.id);
    assert.equal(siteAction(item.id),demoAction(item.id));
  }
  assert.equal(useGraphics('motion-vgpu-camera'),true);
  assert.equal(useGraphics('motion-components-scroll-zoom-reveal'),false);
  assert.equal(useGraphics('ac-block-ribbon-gradient-shader'),true);
  assert.ok(plan({ids,'no-capture':true}).every(row=>row.action==='skip'));
});

test('retries stale automatic captures but preserves validated and protected local recordings',()=>{
  const installed=Object.fromEntries(plan({ids}).map(({item,version})=>[item.id,{version,mode:'reel',intact:true}]));
  assert.ok(plan({ids},installed).every(r=>r.action==='keep'));
  for(const entry of Object.values(installed))entry.version='old';
  assert.ok(plan({ids},installed).every(r=>r.action==='page'));
  for(const entry of Object.values(installed))entry.protected=true;
  assert.ok(plan({ids,refresh:true},installed).every(r=>r.action==='keep'));
});

const clip={x:0,y:0,width:600,height:400};
const box={x:240,y:185,width:120,height:30};
const noop=async()=>{};
const official='https://ui.aceternity.com/components/stateful-button';
function fixture(){
  const requests=[];
  const page={
    url:()=>official,mouse:{move:noop},waitForLoadState:noop,
    context:()=>({route:async(pattern,handler)=>{
      assert.equal(pattern,'**/*');
      await handler({abort:()=>requests.push('abort')});
    }})
  };
  const n={tagName:'BUTTON',form:null,closest:()=>null,disabled:false,contains:()=>true};
  const button={boundingBox:async()=>box,evaluate:async(fn,p)=>p?true:fn(n)};
  const stage={getByRole:(role,opt)=>{
    assert.equal(role,'button');assert.deepEqual(opt,{name:'Send message',exact:true});return button;
  }};
  const click=async point=>{assert.deepEqual(point,{x:300,y:200});requests.push('click')};
  return {page,stage,click,button,n,requests};
}

test('the state demo blocks requests before one click and rejects links, forms and page changes',async()=>{
  const f=fixture();
  const action=await demoGesture(f.page,f.stage,'stateful',clip,f.click);
  for(let i=0;i<74;i++)await action(i);
  assert.deepEqual(f.requests,['abort','click']);
  for(const invalid of [{form:{}},{tagName:'A'},{closest:()=>({})},{disabled:true}]){
    const x=fixture();Object.assign(x.n,invalid);
    await assert.rejects(demoGesture(x.page,x.stage,'stateful',clip,x.click),/独立状态按钮/);
    assert.deepEqual(x.requests,[]);
  }
  for(const change of [x=>x.page.url=()=>official+'-other',x=>x.n.form={},x=>x.button.boundingBox=async()=>({...box,y:500})]){
    const x=fixture();
    const run=await demoGesture(x.page,x.stage,'stateful',clip,x.click);
    change(x);
    await assert.rejects(run(5),/独立状态按钮|超出录制/);
    assert.deepEqual(x.requests,['abort']);
  }
});

test('a non-scrolling or unresponsive zoom demo is never accepted as a successful gesture',async()=>{
  const img={evaluate:noop,boundingBox:async()=>box};
  const stage={locator:()=>({first:()=>img})};
  const page={evaluate:async()=>0,mouse:{move:noop,wheel:noop}};
  await assert.rejects(demoGesture(page,stage,'zoom-reveal',clip),/滚动空间/);
  page.evaluate=async()=>350;
  const zoom=await demoGesture(page,stage,'zoom-reveal',clip);
  await assert.rejects(zoom(30),/没有缩放/);
  img.boundingBox=async()=>({...box,width:200});
  await zoom(30);
});
