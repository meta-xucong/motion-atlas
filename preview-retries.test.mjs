import test from 'node:test';
import assert from 'node:assert/strict';
import {plan} from './scripts/preview-sync/plan.mjs';
import {allowPageFallback,retryPreviews} from './scripts/preview-sync/retries.mjs';
import {chartFiles} from './scripts/preview-sync/storage.mjs';
import {demoGesture,hasEntrance,pixelCanvasReady,prepareCards,recoverEntrance,waitForPixelCanvas} from './scripts/preview-sync/demo-actions.mjs';
import {carouselGesture} from './scripts/preview-sync/carousel.mjs';
import {checkVideoPixels} from './public/assets/preview-health.js';
import {selector} from './scripts/preview-sync/capture.mjs';
import {useGraphics} from './scripts/preview-sync/site-actions.mjs';

const ids=new Set([
  'ac-floating-navbar','ac-macbook-scroll','ac-apple-cards-carousel','ac-stars-background',
  'ac-pixelated-canvas','ac-dither-shader','cu-marketing-hero-analytics','ac-block-features-with-sticky-scroll',
  'ac-block-multi-level-features-with-illustrations','ac-block-hero-section-with-tabs',
  'ac-block-simple-login-with-grid-lines','motion-components-sparkline','motion-sections-bento-staggered'
]);
const failure=reason=>({status:'review',reason});
const entries=()=>Object.fromEntries([...ids].map(id=>[id,failure('initial '+id)]));
const list=rows=>rows.map(r=>r.item.id);

test('all thirteen failed public demos can recover, including post-encode and trailer failures',async()=>{
  const rows=plan({ids}),report={entries:entries()};
  assert.equal(rows.length,13);
  assert.ok(rows.every(row=>row.action==='page'&&!row.rule.static));
  const remaining=[...ids].slice(-3),calls=[];
  await retryPreviews(rows,{attempts:3},report,async (queue,round)=>{
    calls.push(list(queue));
    for(const id of list(queue)){
      report.entries[id]=round===1&&remaining.includes(id)?failure('decoder'):{status:'installed'};
    }
  });
  assert.deepEqual(calls,[list(rows),remaining]);
  assert.equal(report.retries[0].previous[remaining[0]],'initial '+remaining[0]);
  assert.deepEqual(Object.values(report.retries[1].previous),Array(3).fill('decoder'));
  assert.ok(Object.values(report.entries).every(e=>e.status==='installed'));
});

test('retries honor scope, protection, authorization and budget, leaving persistent failures in review',async()=>{
  const rows=plan({ids,limit:6}),report={entries:entries()};
  const [a,b,c,d,e,f]=list(rows);
  report.entries[a].status='installed';
  report.entries[b].permanent=true;
  rows[2].previous={protected:true};
  rows[3].action='keep';
  const calls=[];
  await retryPreviews(rows,{attempts:3},report,async (queue,round)=>{
    calls.push(list(queue));
    if(round===1)report.entries[e].permanent=true;
  });
  assert.deepEqual(calls,[[e,f],[f],[f]]);
  assert.deepEqual(report.entries[f],failure('initial '+f));
  assert.equal(report.entries[a].status,'installed');
  assert.equal(report.entries[c].status,'review');
  assert.equal(report.entries[d].status,'review');
});

test('a restored connection earns the missed recording passes, without an endless offline loop',async()=>{
  const rows=plan({ids,limit:4}),[recovered,offline,normal,oneMiss]=list(rows);
  const lost=failure('page.goto: net::ERR_CONNECTION_RESET at https://ui.aceternity.com/');
  const report={entries:{[recovered]:lost,[offline]:lost,[normal]:failure('static'),[oneMiss]:lost}};
  const calls=[];
  await retryPreviews(rows,{attempts:3},report,async (batch,pass)=>{
    calls.push([list(batch),pass]);
    report.entries[oneMiss]=failure('decoder');
    if(calls.length===2)report.entries[recovered]=failure('page.goto: net::ERR_PROXY_CONNECTION_FAILED');
    if(calls.length===3)report.entries[recovered]=failure('取景时页面发生偏移');
    if(calls.length===6)report.entries[recovered]={status:'installed'};
  });
  assert.deepEqual(calls,[[list(rows),1],[list(rows),2],[list(rows),3],[[recovered,oneMiss],1],[[recovered],2],[[recovered],3]]);
  assert.deepEqual(report.retries.map(x=>x.round),[1,2,3,4,5,6]);
  assert.equal(report.entries[recovered].status,'installed');
  assert.equal(report.entries[offline].status,'review');
});

test('no extra browser or re-recording for audit, no-capture, single attempt or completed queues',async()=>{
  const rows=plan({ids});
  for(const options of [{audit:true},{'no-capture':true},{attempts:1},{}]){
    const report={entries:Object.keys(options).length?entries():{}};
    await retryPreviews(rows,options,report,assert.fail);
    assert.equal(report.retries,undefined);
  }
});

test('all chart files, shared controls and license are individually pinned to the catalog revision',()=>{
  const files=recovery=>plan({recovery,sources:new Set(['recharts'])}).map(r=>r.rule.entry[0]);
  const full=chartFiles(files(false)),subset=chartFiles(files(true));
  assert.equal(full.length,120);
  assert.equal(subset.length,9);
  assert.equal(subset[0][0],'LICENSE');
  assert.equal(full.filter(([name])=>name.startsWith('components/Shared/levers/')).length,7);
  assert.ok(full.every(([file,sha])=>/^(LICENSE|[a-zA-Z0-9_/-]+\.tsx)$/.test(file)&&/^[a-f0-9]{64}$/.test(sha)));
  assert.equal(chartFiles(['../LICENSE']),undefined);
  assert.equal(chartFiles(['constructor']),undefined);
});

test('a recording cannot displace a recoverable interactive component during retries',()=>{
  assert.equal(allowPageFallback({attempts:3},{}),false);
  assert.equal(allowPageFallback({attempts:3},{retries:[{}]}),false);
  assert.equal(allowPageFallback({attempts:3},{retries:[{},{}]}),false);
  assert.equal(allowPageFallback({attempts:3},{retries:[{},{},{}]}),true);
  assert.equal(allowPageFallback({attempts:1},{}),true);
  assert.equal(allowPageFallback({attempts:1,audit:true},{}),false);
  assert.equal(allowPageFallback({attempts:1,'no-capture':true},{}),false);
});

test('recover an interrupted source download and failed component checks with the original build plan',async()=>{
  const charts=plan({recovery:true,sources:new Set(['recharts'])});
  assert.equal(charts.length,8);
  assert.ok(charts.every(r=>r.action==='source'));
  const other=plan({ids:new Set(['ac-moving-line','embla-wheel-gestures','ac-pixelated-canvas'])});
  assert.deepEqual(new Set(other.map(r=>r.action)),new Set(['registry','package','page']));
  const rows=[...charts,...other],calls=[];
  const report={entries:Object.fromEntries(list(rows).map(id=>[id,failure('terminated')]))};
  await retryPreviews(rows,{attempts:3},report,async queue=>{
    calls.push(list(queue));
    for(const id of list(queue))report.entries[id]={status:'installed'};
  });
  assert.deepEqual(calls,[list(rows)]);
  assert.equal(report.retries[0].previous[charts[0].item.id],'terminated');
});

const clip={x:0,y:0,width:750,height:620};
const noop=async()=>{};
const page={mouse:{move:noop,wheel:noop},waitForTimeout:noop};
test('the carousel waits for three decoded images and replays only missed load notifications',async()=>{
  const loads=[];
  const card=(id,blurred)=>({
    complete:true,naturalHeight:480,naturalWidth:320,isConnected:true,
    classList:{contains:name=>name==='blur-sm'&&blurred},
    ownerDocument:{defaultView:{getComputedStyle:()=>({filter:blurred?'blur(4px)':'none'})}},
    decode:noop,dispatchEvent:e=>{assert.equal(e.type,'load');loads.push(id);blurred=false}
  });
  const trio=[card(0,true),card(1,false),card(2,true)];
  await prepareCards([...trio,card(3,true)]);
  assert.deepEqual(loads,[0,2]);
  await assert.rejects(prepareCards(trio.slice(0,2)),/三张/);
  trio[2].naturalWidth=0;
  await assert.rejects(prepareCards(trio),/未解码/);
  assert.deepEqual(loads,[0,2]);
});
test('sensitive demo controls are hover-only',async()=>{
  for(const action of ['plane-hover','pixel-hover']){
    const element={boundingBox:async()=>({x:120,y:140,width:84,height:40}),click:assert.fail};
    const stage={locator:()=>element,getByRole:()=>element};
    const moves=[];
    const step=await demoGesture({mouse:{move:(x,y)=>moves.push([x,y]),click:assert.fail}},stage,action,clip,assert.fail);
    for(let i=0;i<34;i++)await step(i);
    assert.ok(moves.length>10);
  }
});
test('message scroller requires both directions inside the populated viewport, with no clicks',async()=>{
  const list={scrollHeight:2000,clientHeight:400,scrollTop:0};
  let offline=false;
  const browser={...page,context:()=>({setOffline:value=>{offline=value}})};
  const stage={locator:selector=>{
    assert.equal(selector,'[data-slot="message-scroller-viewport"]');
    return {evaluate:fn=>fn(list),boundingBox:async()=>({x:10,y:10,width:350,height:400})};
  }};
  const step=await demoGesture(browser,stage,'message-scroll',clip,assert.fail);
  assert.ok(offline);
  await assert.rejects(step(21),/未向下/);
  list.scrollTop=560;
  await step(21);
  await assert.rejects(step(33),/未向上/);
  list.scrollTop=200;
  await step(33);
  list.scrollHeight=list.clientHeight;
  await assert.rejects(demoGesture(browser,stage,'message-scroll',clip,assert.fail),/可滚动/);
});
test('a pulsing halo or a meteor outside the hero crop is not a moving trail',async()=>{
  let x=120;
  const stage={locator:()=>({evaluate:noop,locator:()=>({boundingBox:async()=>({x,y:160,width:18,height:18})})})};
  const step=await demoGesture({...page,waitForFunction:noop},stage,'trail-hero',clip,assert.fail);
  await step(0);
  await assert.rejects(step(25),/流星/);
  x=-100;
  await assert.rejects(step(25),/流星/);
  x=220;
  await step(25);
});
test('FAQ expansion requires relative movement of the rows, not document scroll',async()=>{
  let offset=0,expanded=false;
  const stage={getByRole:(_,opts)=>({boundingBox:async()=>({x:50,y:offset+(opts.name.startsWith('What')?100:expanded?300:230),width:500,height:36})})};
  let clicks=0;
  const step=await demoGesture(page,stage,'dashed-faq',clip,async()=>{clicks++});
  await step(6);assert.equal(clicks,1);
  offset=50;
  await assert.rejects(step(30),/未展开/);
  expanded=true;
  await step(30);
});
test('VGPU Colours requires an actual cycle of saturated full-frame colours',async()=>{
  assert.ok(useGraphics('motion-vgpu-colours')&&useGraphics('motion-vgpu-effect'));
  const sample=async (sequence,id='motion-vgpu-colours')=>{
    let i=0;
    const video={videoWidth:10,videoHeight:8,duration:2,paused:true,pause(){},
      addEventListener(_,fn){queueMicrotask(fn)},removeEventListener(){}};
    const host={dataset:{preview:id},shadowRoot:{querySelector:()=>video}};
    const context={drawImage(){},getImageData(){
      const rgb=sequence[i++%sequence.length];
      return {data:new Uint8ClampedArray(Array(80).fill([...rgb,255]).flat())};
    }};
    try{
      globalThis.document={createElement:()=>({getContext:()=>context})};
      return (await checkVideoPixels([],[host]))[0];
    }finally{delete globalThis.document}
  };
  const hues=[[230,10,20],[0,190,45],[20,80,252]];
  assert.ok((await sample(hues)).hits>=2);
  assert.equal(await sample(hues.slice(1)),null);
  assert.equal(await sample([[0,0,0],[255,255,255],[80,80,80]]),null);
  assert.equal((await sample(hues,'other')).range,0);
});

test('dither targets the interactive canvas and a changed submit button must never be clicked',async()=>{
  assert.match(selector({id:'ac-dither-shader'},''),/select.*Dithered image/);
  const open={evaluate:fn=>fn({type:'submit'}),click:assert.fail};
  await assert.rejects(demoGesture({url:()=> 'https://ui.aceternity.com/interactions/gooey-waitlist'},
    {getByRole:()=>open},'waitlist',clip,assert.fail),/展开按钮/);
});
test('late entry recovery excludes loaders, offscreen content and disappearing elements',()=>{
  const node={contains:n=>n.active};
  const fade=({active=true,left=60,loading=false,opacity=1}={})=>({
    effect:{target:{active,closest:()=>loading,getBoundingClientRect:()=>({left,right:left+100,top:50,bottom:110,width:100,height:60})},
      getTiming:()=>({duration:700}),getKeyframes:()=>[{opacity:0},{opacity}]},
    pause(){this.paused=true}
  });
  const animations=[fade(),fade({left:800}),fade({active:false}),fade({loading:true}),fade({opacity:0})];
  try{
    globalThis.window={__atlasEntrances:new Set(animations)};
    assert.deepEqual(recoverEntrance(node,clip),[animations[0]]);
    assert.equal(animations[0].currentTime,0);
    assert.ok(animations.slice(1).every(a=>!a.paused));
  }finally{delete globalThis.window}
});
test('targeted first-pass entrances must replay a real upstream animation',async()=>{
  const hero='ac-block-hero-section-with-noise-background',highlight='ac-block-text-highlight-illustration';
  const nav='ac-block-hero-with-background-and-navbar';
  assert.deepEqual(plan({}).filter(r=>hasEntrance(r.item.id)).map(r=>r.item.id).sort(),[hero,nav,highlight]);
  const node={contains:()=>true,querySelector:()=>({})};
  let played=0;
  const animation={effect:{target:node,getKeyframes:()=>[{opacity:0},{opacity:1}]},
    pause(){},play(){played++}};
  const stage={evaluateHandle:async(fn,arg)=>{
    const group=fn(node,arg);
    return {evaluate:async run=>run(group)};
  }};
  try{
    globalThis.window={__atlasEntrances:new Set()};
    await assert.rejects(demoGesture(page,stage,'highlight',clip,assert.fail),/未捕获官网入场动画/);
    window.__atlasEntrances=new Set([animation]);
    const step=await demoGesture(page,stage,'highlight',clip,assert.fail);
    assert.equal(animation.currentTime,0);
    await step(0);assert.equal(played,0);
    await step(1);assert.equal(played,1);
  }finally{delete globalThis.window}
});

test('star layers are distinct and a trail outside the visible clip is not a start signal',async()=>{
  const element=textContent=>({style:{},textContent});
  for(const trail of [true,false]){
    const svg=element(),canvas=element(),title=['Shooting Star','x','Star Background'].map(element);
    const node={querySelector:s=>s==='svg'?svg:canvas,querySelectorAll:()=>title};
    const stage={evaluate:async(fn,arg)=>fn(node,arg)};
    let waits=0;
    const check=async (fn,b)=>{
      waits++;
      let x=-100;
      const rect={getBoundingClientRect:()=>({x,y:100,width:14,height:14})};
      try{
        globalThis.document={querySelectorAll:()=>[rect]};
        assert.equal(fn(b),false);
        x=180;assert.equal(fn(b),true);
      }finally{delete globalThis.document}
    };
    const gesture=await demoGesture({...page,waitForFunction:check},stage,trail?'shooting-star':'star-field',clip,assert.fail);
    await gesture(0);await gesture(1);
    assert.equal(waits,trail?1:0);
    assert.equal((trail?svg:canvas).style.display,undefined);
    assert.equal((trail?canvas:svg).style.display,'none');
    assert.equal(title[trail?2:0].style.display,'none');
  }
});

test('a managed carousel recording can regain its component while protected and working previews stay put',()=>{
  const ids=new Set(['embla-wheel-gestures']);
  const [row]=plan({ids});
  const prior={version:row.version,mode:'reel',intact:true};
  const action=more=>plan({ids},{[row.item.id]:{...prior,...more}})[0].action;
  assert.equal(action({}),'package');
  assert.equal(action({mode:'native'}),'keep');
  assert.equal(action({protected:true}),'keep');
  assert.equal(plan({ids,audit:true},{[row.item.id]:prior})[0].action,'audit');
  assert.equal(carouselGesture('embla-wheel-gestures'),'wheel-gestures');
  assert.equal(carouselGesture('embla-progress'),'progress');
  assert.equal(carouselGesture('embla-scroll-bar'),'scroll-bar');
  assert.equal(carouselGesture('ac-apple-cards-carousel'),undefined);
});
const stageWith=node=>({locator:()=>({first:()=>node})});
test('the visible browser placeholder and a resizing pixel canvas do not start a recording',async()=>{
  const rects=[[302,152],[302,152],[380,470],[400,500],[400,500]];
  let n=0;
  const box=()=>({width:rects[n][0],height:rects[n][1]});
  const target={isConnected:true,width:300,height:150,getBoundingClientRect:box};
  assert.equal(pixelCanvasReady(target),false);
  const canvas={evaluate:async fn=>fn(target),boundingBox:async()=>box()};
  const stage={...stageWith(canvas),page:()=>({waitForTimeout:async()=>{
    ++n;
    if(n===2)Object.assign(target,{width:320,height:400});
  }})};
  await waitForPixelCanvas(stage);
  assert.equal(n,4);
  assert.equal(pixelCanvasReady(target),true);
  assert.equal(pixelCanvasReady({...target,isConnected:false}),false);
});
test('moving the document without opening the MacBook does not qualify',async()=>{
  let bounds={x:120,y:300,width:570,height:200};
  const node={evaluate:noop,boundingBox:async()=>bounds};
  const step=await demoGesture(page,stageWith(node),'macbook',clip,assert.fail);
  bounds={...bounds,y:125};
  await assert.rejects(step(33),/未触发屏幕/);
  bounds={...bounds,width:710,height:400};
  await step(33);
});

test('a static chart cannot pass by updating labels alone',async()=>{
  let d='M0,15 L8,10';
  const step=await demoGesture(page,stageWith({getAttribute:async name=>name==='d'?d:'0%'}),'sparkline',clip,assert.fail);
  await step(42);
  await assert.rejects(step(81),/没有更新/);
  d='M0,12 L8,9';
  await step(78);
  await step(81);
});

test('both sticky navigation changes must follow the actual illustration scroll',async()=>{
  const y={'#one-api':150,'#failover':885,'#load-balancing':1652};
  let active=0,scroll=0;
  const stage={locator:s=>s==='nav a'?{evaluateAll:async()=>[0,1,2].map(i=>i===active?'black':'gray')}:
    {locator:()=>({first:()=>({evaluate:noop})}),boundingBox:async()=>({y:y[s]})}};
  const step=await demoGesture({...page,mouse:{move:noop,wheel:async(x,dy)=>scroll+=dy}},stage,'feature-tour',clip,assert.fail);
  for(let i=0;i<29;i++)await step(i);
  assert.equal(scroll,735);
  await assert.rejects(step(29),/未跟随滚动/);
  active=1;await step(29);
  for(let i=30;i<59;i++)await step(i);
  assert.equal(scroll,1502);
  await assert.rejects(step(59),/未跟随滚动/);
  active=2;await step(59);
});

test('the carousel must actually move horizontally, image loading is insufficient',async()=>{
  let x=300,delta=0;
  const image={evaluate:noop,boundingBox:async()=>({x})};
  const card=stageWith(image);
  let ready=false;
  const stage={locator:sel=>sel==='button:has(img) img'?{
    nth:i=>({waitFor:async opts=>{assert.equal(i,2);assert.equal(opts.state,'attached')}}),
    evaluateAll:async fn=>{assert.equal(fn,prepareCards);ready=true}
  }:{first:()=>card,nth:()=>card}};
  const step=await demoGesture({mouse:{move:noop,wheel:async(dx,dy)=>{assert.equal(dy,0);delta+=dx}}},stage,'apple-carousel',clip,assert.fail);
  assert.ok(ready);
  for(let i=0;i<30;i++)await step(i);
  assert.equal(delta,400);
  await assert.rejects(step(30),/未切换卡片/);
  x-=delta;
  await step(30);
});

test('the navbar must reappear inside the crop without activating any links',async()=>{
  let visible=false;
  const link={evaluate:async()=>visible,boundingBox:async()=>({x:80,y:50,width:100,height:30})};
  const stage={getByRole:()=>({first:()=>link})};
  const step=await demoGesture(page,stage,'floating-nav',clip,assert.fail);
  await step(12);
  await assert.rejects(step(25),/没有显示/);
  visible=true;
  await step(25);
  await assert.rejects(step(12),/没有隐藏/);
});

test('tab selection requires two distinct, loaded illustrations',async()=>{
  let src='one';
  const stage={locator:()=>({evaluateAll:async()=>src})};
  const step=await demoGesture(page,stage,'hero-tabs',clip,assert.fail);
  await assert.rejects(step(28),/没有切换/);
  src='two';await step(28);
  await assert.rejects(step(55),/没有切换/);
  src='';await assert.rejects(step(55),/没有切换/);
  src='three';await step(55);
});
