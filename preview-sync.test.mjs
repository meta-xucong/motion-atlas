import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {argumentsFor,countBy,items,plan,recipe,root,sources,hash} from './scripts/preview-sync/plan.mjs';
import {installed,save,validFile} from './scripts/preview-sync/storage.mjs';
import {permitted,selector,crop,inFrame,captureProxy} from './scripts/preview-sync/capture.mjs';
import {signature,measure} from './scripts/preview-sync/verify.mjs';
import {actionFor,framing} from './scripts/preview-sync/gestures.mjs';
import {difference} from './scripts/preview-sync/record.mjs';
import {moduleBody} from './scripts/preview-sync/native.mjs';
import {bitsMap,motionMap,webm,officialClip,isPublicTrailer,movieRange} from './scripts/preview-sync/media.mjs';
import {siteAction,useGraphics} from './scripts/preview-sync/site-actions.mjs';

test('registry previews are pinned and require a real action, while static designs stay separate',()=>{
  for(const id of ['ac-labs-fey-cards','ac-moving-line','cu-halo-toast','cu-stripe-bg-guides','cu-security-checkpoint','shadcn-skeleton','shadcn-toast','shadcn-progress']){
    const r=recipe(items.find(x=>x.id===id));
    assert.equal(r.kind,'registry');
    assert.ok(actionFor(id),id);
    for(const digest of r.entry.slice(1))assert.match(digest,/^[a-f0-9]{64}$/);
  }
  for(const id of ['cu-gradient-heading','cu-dither-image','cu-hero-static-radial-gradient','shadcn-typography','ac-block-modern-hero-with-gradients']){
    assert.equal(recipe(items.find(x=>x.id===id)).static,true);
    assert.equal(actionFor(id),undefined);
  }
});

test('the 51 local interactions are pinned, included by default and separate from the recovery set',()=>{
  const all=plan({}),group=plan(argumentsFor(['--interactive']));
  assert.equal(group.length,51);
  assert.deepEqual(countBy(group,r=>r.item.sourceId),{ac:16,mp:16,cu:7,au:3,ld:3,magic:6});
  assert.deepEqual(countBy(group,r=>r.action),{registry:39,package:6,source:6});
  assert.deepEqual(group.filter(x=>x.rule.static).map(x=>x.item.id),['magic-safari']);
  assert.deepEqual(all.filter(x=>x.rule.sample),group);
  const tools=JSON.parse(fs.readFileSync(path.join(root,'scripts/preview-sync/package-lock.json'))).packages;
  for(const {rule,item,action} of group){
    assert.equal(actionFor(item.id),rule.static?undefined:rule.sample);
    assert.equal(recipe({...item,referenceKind:'restricted'}).kind,undefined);
    if(action==='registry'){
      assert.equal(item.id,item.sourceId+'-'+rule.entry[0]);
      assert.match(rule.entry[1],/^[a-f0-9]{64}$/);
    }
    if(action==='package'){
      const dep=item.sourceId==='au'?'@animate-ui/react':rule.entry[0];
      assert.match(tools['node_modules/'+dep].integrity,/^sha512-/);
    }
  }
  assert.equal(plan(argumentsFor(['--interactive','--sources','au,ld'])).length,6);
  assert.equal(plan({interactive:true,audit:true}).filter(r=>r.action==='missing').length,51);
  assert.throws(()=>plan({interactive:true,recovery:true}),/筛选范围为空/);
});

test('interactive upgrades retain protected installations and resume paired recordings only',()=>{
  const rows=plan({interactive:true});
  const installed=Object.fromEntries(rows.map(({item,version,rule})=>[item.id,{
    version,intact:true,mode:rule.static?'native':'reel',...(!rule.static&&{live:{mode:'native'}})
  }]));
  assert(plan({interactive:true},installed).every(r=>r.action==='keep'));
  delete installed['ac-3d-card'].live;
  installed['mp-text-roll']={protected:true,mode:'local'};
  assert.deepEqual(plan({interactive:true},installed).filter(r=>r.action!=='keep').map(r=>r.item.id),['ac-3d-card']);
  assert(plan({interactive:true,'no-capture':true},installed).every(r=>r.action==='keep'));
  assert.equal(plan({interactive:true,refresh:true},installed).filter(r=>r.action==='keep').length,1);
  assert.equal(plan({interactive:true,'no-capture':true}).filter(r=>r.action==='skip').length,0);
});

test('background media requests bound long transfers and preserve seek offsets',()=>{
  assert.deepEqual(movieRange('bytes=0-'),[0,524287]);
  assert.deepEqual(movieRange('bytes=21040000-'),[21040000,21093316]);
  assert.deepEqual(movieRange('bytes=77-124'),[77,124]);
  for(const r of ['bytes=0-22,50-80','bytes=24-4','bytes=-10','bytes=21093317-','bytes=123456789123456789-','bad'])assert.equal(movieRange(r),undefined);
});
test('only exact, unique official demo paths and framework-specific clips can match',async()=>{
  const line=(slug,movie)=>"videoUrl: '/assets/video/"+movie+".webm', docsUrl: 'https://reactbits.dev/animations/"+slug+"'";
  const first=line('alpha','a');
  assert.equal(bitsMap(first).get('/animations/alpha'),'/assets/video/a.webm');
  assert.throws(()=>bitsMap(first+'\n'+line('beta','a')));
  assert.equal(bitsMap(line('bad','../../elsewhere')).size,0);
  assert.equal(webm(Buffer.from('<html>')),false);
  const url='https://images.motion.dev/examples/stage/js/hover/v-abc123/thumb.mp4';
  const index=motionMap(JSON.stringify([url,url.replace('/js/','/react/'),url.replace('.dev/','.dev.invalid/')]));
  assert.equal(index.size,2);
  assert.equal(index.get('js/hover'),url);
  const alternate=url.replace('stage/','previews/').replace('thumb.mp4','preview.mp4');
  assert.equal(motionMap(JSON.stringify([alternate])).get('js/hover'),alternate);
  assert.equal(motionMap(JSON.stringify([url.replace('thumb.mp4','preview.mp4')])).size,0);
  assert.equal(motionMap(JSON.stringify([url,url.replace('abc123','def456')])).get('js/hover'),null);
  const rows=plan({sources:new Set(['motion'])}).filter(r=>r.item.series==='examples');
  for(const {item,rule} of rows)assert.equal(rule.view,'https://examples.motion.dev/'+item.url.split('/').at(-1).replace('-','/')+'?chrome=hidden');
  assert.equal(await officialClip({item:{sourceId:'motion',referenceKind:'restricted'},rule:{kind:'page'}},{}),undefined);
  assert(validFile('p-123456.mp4'));
  assert(!validFile('../p-123456.mp4'));
});
test('public trailer matching excludes restricted, signed, wrong-host and unrelated examples',()=>{
  const item=items.find(i=>i.id==='motion-sections-bento-staggered');
  const url='https://images.motion.dev/ui/sections/v-012abc/bento-staggered.mp4';
  assert(isPublicTrailer(url,item));
  assert(!isPublicTrailer(url,{...item,referenceKind:'restricted'}));
  for(const invalid of [url+'?signature=test',url.replace('images.','assets.'),url.replace('bento','hero')])
    assert(!isPublicTrailer(invalid,item));
  assert.equal(siteAction('ac-sidebar'),'sidebar');
  assert.equal(siteAction('dnd-draggable-popup-example'),'drag-popup');
  assert.equal(selector({id:'dnd-draggable-modifiers-snap-modifier-example',sourceId:'dnd'},''),'body');
  assert.equal(selector({id:'dnd-draggable-popup-example',sourceId:'dnd'},''),'#storybook-root');
  assert.equal(siteAction('ac-block-premium-auth-split'),'fields');
  assert.equal(siteAction('unlisted'),undefined);
  assert(useGraphics('ac-raindrop-shader'));
  const labs=plan({}).filter(r=>r.item.series==='labs');
  assert.equal(labs.length,6);
  for(const row of labs){
    assert.equal(row.action,'registry');
    assert.match(row.rule.entry[1],/^[\da-f]{64}$/);
  }
});

test('a short Windows file lock cannot discard a checkpoint or leave a temporary file',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-save-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'background.json');
  save(file,{done:3});
  const rename=fs.renameSync;
  let attempts=0;
  t.mock.method(fs,'renameSync',(from,to)=>{
    assert.equal(to,file);
    assert.equal(JSON.parse(fs.readFileSync(file)).done,3);
    if(!attempts++)throw Object.assign(Error('busy'),{code:'EPERM'});
    return rename(from,to);
  });
  save(file,{done:6});
  assert.equal(attempts,2);
  assert.equal(JSON.parse(fs.readFileSync(file)).done,6);
  t.mock.restoreAll();
  t.mock.method(fs,'renameSync',()=>{throw Object.assign(Error('no space'),{code:'ENOSPC'})});
  assert.throws(()=>save(file,{done:9}),{code:'ENOSPC'});
  assert.equal(JSON.parse(fs.readFileSync(file)).done,6);
  assert.deepEqual(fs.readdirSync(dir),['background.json']);
});

test('the public demo browser respects HTTPS proxy settings without copying login details',()=>{
  assert.equal(captureProxy({}),undefined);
  assert.deepEqual(captureProxy({https_proxy:'http://127.0.0.1:8080',no_proxy:'a.example, b.example'}),{
    server:'http://127.0.0.1:8080',bypass:'localhost,127.0.0.1,a.example,b.example'
  });
  assert.equal(captureProxy({HTTPS_PROXY:'https://gateway.example',NO_PROXY:'*'}),undefined);
  for(const raw of ['invalid','file:///local','http://user:secret@gateway.example','https://gateway.example/?token=example'])
    assert.equal(captureProxy({HTTPS_PROXY:raw}),undefined);
});

test('a normal fresh installation starts with the same 77 cases as the recovery command',()=>{
  const options=argumentsFor(['--recovery']);
  const rows=plan(options);
  const ids=rows.map(row=>row.item.id);
  assert.equal(new Set(ids).size,77);
  assert.deepEqual(plan({limit:77}).map(row=>row.item.id),ids);
  assert.deepEqual(countBy(rows,r=>r.item.sourceId),{rb:1,au:43,recharts:8,tailwind:1,magic:24});
  assert.equal(rows.filter(r=>actionFor(r.item.id)&&r.action!=='page'&&!r.rule.static).length,73);
  assert.deepEqual(rows.filter(r=>r.action==='page'&&!r.rule.static).map(r=>r.item.id).sort(),
    ['magic-android','magic-code-comparison','magic-iphone']);
  assert.deepEqual(rows.filter(r=>r.rule.static).map(r=>r.item.id),['magic-avatar-circles']);
  assert.equal(plan(argumentsFor(['--recovery','--sources','magic'])).length,24);
  assert.throws(()=>plan(argumentsFor(['--recovery','--ids','rb-aurora'])),/筛选范围为空/);
  const audit=plan(argumentsFor(['--audit','--recovery']));
  assert.equal(audit.length,77);
  assert(audit.every(r=>r.action==='missing'));
});

test('a normal install adds omitted recordings and leaves protected or verified previews intact',()=>{
  const cases=plan({recovery:true});
  const existing=Object.fromEntries(cases.map(({item,version,rule})=>[item.id,{
    version,intact:true,mode:rule.static?'reference':rule.kind==='page'?'reel':'adapted'
  }]));
  assert(plan({recovery:true},existing).every(row=>row.action==='keep'));
  existing['magic-cool-mode'].mode='native';
  existing['rb-click-spark']={mode:'local',protected:true};
  assert(plan({recovery:true,'no-capture':true},existing).every(row=>row.action==='keep'));
  const next=plan({recovery:true},existing).filter(row=>row.action!=='keep');
  assert.deepEqual(next.map(row=>row.item.id),['magic-cool-mode']);
  assert.equal(next[0].action,'source');
  assert.equal(plan({limit:1},existing)[0].item.id,'magic-cool-mode');
});

test('recovery uses explicit actions and actual demo variants, keeping static avatars separate',()=>{
  const rows=new Map(plan({}).map(x=>[x.item.id,x]));
  assert.equal(actionFor('au-primitives-base-ui-slider'),'slider');
  assert.equal(actionFor('au-primitives-react-aria-context-menu'),'context');
  assert.equal(actionFor('magic-cool-mode'),'particles');
  assert.equal(actionFor('au-icon-lucide-headphones'),'pulse');
  assert.equal(actionFor('au-primitives-react-aria-preview-link-card'),'preview-link');
  assert.equal(actionFor('rb-nonexistent'),undefined);
  assert.equal(rows.get('magic-avatar-circles').rule.static,true);
  for(const id of ['magic-android','magic-iphone','magic-code-comparison'])assert.equal(rows.get(id).action,'page');
  assert.match(rows.get('magic-dotted-map').rule.entry[0],/demo-3/);
  assert.match(rows.get('magic-dot-pattern').rule.entry[0],/glow/);
  assert.match(rows.get('magic-icon-cloud').rule.entry[0],/demo-3/);
  for(const [id,size] of [['magic-cool-mode',[780,490]],['au-primitives-animate-ui-icon-button',[650,410]],
    ['magic-kinetic-text',[730,314]],['au-icon-lucide-signal-zero',[288,222]]]){
    const {x,y,width,height}=framing(id,size);
    assert(x>=0&&y>=0&&x+width<=size[0]&&y+height<=size[1]);
  }
});
test('full colour comparison catches equal-luminance motion and rejects noise and resizes',()=>{
  const a={width:1,height:1,data:[200,0,0,255]};
  assert.equal(difference(a,{...a,data:[0,100,0,255]}),1);
  assert.equal(difference(a,{...a,data:[199,2,0,255]}),0);
  assert.throws(()=>difference(a,{...a,width:2}));
});

test('the full plan includes every catalog source, including items without a preview flag',()=>{
  const rows=plan({});
  assert.equal(rows.length,items.length);
  assert.deepEqual(new Set(rows.map(x=>x.item.sourceId)),new Set(Object.keys(sources)));
  for(const {item,rule,action} of rows){
    if(item.referenceKind==='restricted'||item.id==='au-icons-get-started'){
      assert.equal(action,'skip');continue;
    }
    assert.ok(permitted(rule.view,item),item.id);
    assert(['page','source','package','registry'].includes(action),item.id);
    if(action==='page')assert.ok(selector(item,rule.view),item.id);
    if(action==='source')assert.match(rule.entry[0],/^(?:[\w-]+\/)+[\w.-]+\.tsx?$/);
  }
  const icons=rows.filter(x=>x.item.id.startsWith('au-icon-'));
  assert.equal(new Set(icons.map(r=>r.rule.entry[0])).size,icons.length);
  assert(icons.length>700);
  assert.equal(rows.find(x=>x.item.id==='cu-agent-suggest-card-stack').rule.static,true);
  assert.equal(rows.find(x=>x.item.id==='cu-svg-shapes-animated').rule.static,false);
  assert.match(rows.find(x=>x.item.id==='dnd-draggable-example').rule.view,/iframe\.html\?id=react-draggable--example/);
});
test('untrusted origins and unknown selectors do not become download instructions',()=>{
  const first=items[0];
  for(const url of ['file:///tmp/local','https://127.0.0.1/','https://www.reactbits.dev:444/p','https://www.reactbits.dev@example.com/d','https://unknown.invalid']){
    assert.throws(()=>recipe({...first,url}));
    assert.equal(permitted(url,first),false);
  }
  for(const argv of [['--sources','bogus'],['--ids','../unknown'],['--jobs','0'],['--limit','-1'],['--attempts','8'],['--audit','--refresh'],['--url','https://example.com']])
    assert.throws(()=>argumentsFor(argv));
  assert.equal(validFile('../p-xxx.js'),false);
  assert.equal(validFile('p-xx.js?bad'),false);
});
test('refresh never replaces manually installed previews and limits count only pending work',()=>{
  const [a,b,c]=plan({ids:new Set(['rb-click-spark','rb-hyperspeed','rb-liquid-ether'])});
  const selected=[a,b,c].map(x=>x.item);
  const installed={[a.item.id]:{protected:true},[b.item.id]:{version:b.version,intact:true,mode:'reel',live:{mode:'native'}}};
  assert.deepEqual(plan({limit:1},installed,selected).map(x=>x.item.id),[c.item.id]);
  assert.deepEqual(plan({refresh:true},installed,selected).map(x=>x.action),['keep',b.action,c.action]);
  assert.deepEqual(plan({audit:true},installed,selected).map(x=>x.action),['audit','audit','missing']);
  assert.equal(plan({}, {[b.item.id]:{version:'outdated',intact:true}},[b.item])[0].action,b.action);
  assert.equal(plan({'no-capture':true},{},[items.find(x=>x.id==='ac-aurora-background')])[0].action,'registry');
  assert.equal(plan({'no-capture':true},{},[items.find(x=>x.id==='ac-sidebar')])[0].action,'skip');
});
test('resume checks private asset integrity, nested chunks, missing styles and legacy precedence',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-cache-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const assets=path.join(dir,'sync','assets');
  fs.mkdirSync(assets,{recursive:true});
  const write=(name,data)=>fs.writeFileSync(path.join(assets,name),data);
  const html='<link href="p-style.css"><script src="p-entry-MAIN.js"></script>';
  const name='p-'+hash(html).slice(0,32)+'.html';
  const entry={one:{mode:'native',file:name}};
  write(name,html);write('p-entry-MAIN.js','import("./p-chunk-LAZY.js")');
  assert(!installed(entry,dir).one.intact);
  write('p-style.css','body{}');assert(!installed(entry,dir).one.intact);
  write('p-chunk-LAZY.js','');
  assert(!installed(entry,dir).one.intact);
  write('p-chunk-LAZY.js',moduleBody('p-chunk-LAZY.js',new Uint8Array(0)));
  assert(installed(entry,dir).one.intact);
  assert.equal(moduleBody('p-entry-MAIN.js',''),'');
  assert.equal(moduleBody('p-chunk-LAZY.js','export default 1'),'export default 1');
  write('p-chunk-LAZY.js','export default 1');
  assert(installed(entry,dir).one.intact);
  const film='p-'+hash('clip').slice(0,32)+'.webm';
  write(film,'clip');
  const replay={one:{mode:'adapted',file:film,live:{mode:'native',file:name,size:[400,240]}}};
  assert(installed(replay,dir).one.intact);
  const flagged=installed({one:{...replay.one,retry:true}},dir).one;
  assert(!flagged.intact&&!flagged.damaged);
  write(name,'corrupt');
  assert(!installed({one:{...replay.one,mode:'reel'}},dir).one.intact);
  assert(installed({one:{mode:'reel',file:film}},dir).one.intact);
  assert(!installed(replay,dir).one.intact);
  assert(installed(replay,dir).one.damaged);
  assert(!installed(entry,dir).one.intact);
  const real=path.join(dir,'real','public');
  save(path.join(real,'catalog.json'),{modes:{one:'film'}});
  fs.writeFileSync(path.join(real,'player.js'),'export {}');
  assert.deepEqual(installed(entry,dir).one,{mode:'film',protected:true});
});
test('large official previews are centered and exclude sticky navigation',()=>{
  const stage={x:349,y:-40,width:822,height:1040};
  const area=crop(stage,{width:1220,height:960},24,110);
  assert.ok(area.y>=110&&area.y+area.height<=960);
  assert.ok(Math.abs(area.y+area.height/2-480)<=1);
  assert.equal(area.width,774);
  assert.equal(area.height%2,0);
});
test('late document scroll resets do not turn a half-visible card into a valid recording',()=>{
  const stage={x:349,y:113,width:822,height:734};
  const viewport={width:1220,height:960};
  const clip=crop(stage,viewport,24,110);
  const shifted={...stage,y:418};
  assert(inFrame(stage,clip,true));
  assert(!inFrame(shifted,clip,true));
  assert(!inFrame(shifted,crop(shifted,viewport,24,110),true));
  assert(!inFrame(null,clip));
  assert(inFrame(stage,{x:580,y:440,width:120,height:105}));
});
test('blank frames, tiny noise, unchanged frames and duplicate sequences remain distinguishable',()=>{
  const frame=v=>signature({width:56,height:36,data:Uint8Array.from({length:56*36*4},(_,i)=>v(i>>2))});
  const dark=frame(()=>1),tiny=frame(p=>p===3?241:1),a=frame(p=>p%2?163:8),b=frame(p=>p%3?30:180);
  assert(!measure([dark,dark]).visible);
  assert(!measure([dark,tiny]).moved);
  assert(!measure([a,a]).moved);
  assert(measure([a,b]).moved);
  assert.equal(measure([a,b]).fingerprint,measure([a,b]).fingerprint);
  assert.notEqual(measure([a,b]).fingerprint,measure([b,a]).fingerprint);
});
test('preview planning works without installing optional dependencies or starting a browser',()=>{
  const cmd=spawnSync(process.execPath,['scripts/preview-sync/run.mjs','--dry-run','--ids','rb-aurora,ac-aurora-background'],{cwd:root,encoding:'utf8',timeout:20000});
  assert.equal(cmd.status,0,cmd.stderr);
  assert.match(cmd.stdout,/rb-aurora/);
  assert.match(cmd.stdout,/ac-aurora-background/);
});
