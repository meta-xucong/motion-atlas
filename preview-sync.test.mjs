import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {argumentsFor,items,plan,recipe,root,sources,hash} from './scripts/preview-sync/plan.mjs';
import {installed,save,validFile} from './scripts/preview-sync/storage.mjs';
import {permitted,selector,crop,inFrame} from './scripts/preview-sync/capture.mjs';
import {signature,measure} from './scripts/preview-sync/verify.mjs';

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
  const [a,b,c]=plan({}).filter(r=>r.item.sourceId==='rb');
  const selected=[a,b,c].map(x=>x.item);
  const installed={[a.item.id]:{protected:true},[b.item.id]:{version:b.version,intact:true}};
  assert.deepEqual(plan({limit:1},installed,selected).map(x=>x.item.id),[c.item.id]);
  assert.deepEqual(plan({refresh:true},installed,selected).map(x=>x.action),['keep',b.action,c.action]);
  assert.deepEqual(plan({audit:true},installed,selected).map(x=>x.action),['audit','audit','missing']);
  assert.equal(plan({}, {[b.item.id]:{version:'outdated',intact:true}},[b.item])[0].action,b.action);
  assert.equal(plan({'no-capture':true},{},[items.find(x=>x.id==='ac-aurora-background')])[0].action,'skip');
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
  write('p-chunk-LAZY.js','export default 1');
  assert(installed(entry,dir).one.intact);
  write(name,'corrupt');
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
