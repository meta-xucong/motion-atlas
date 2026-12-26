import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {plan,hash} from './scripts/preview-sync/plan.mjs';
import {actionFor} from './scripts/preview-sync/gestures.mjs';
import {installed,legacyClip,save} from './scripts/preview-sync/storage.mjs';
import {pairs} from './scripts/preview-sync/pairs.mjs';
import {officialClip} from './scripts/preview-sync/media.mjs';

const ids=new Set(['rb-hyperspeed','rb-liquid-ether','cu-halo-toast','shadcn-progress']);
const rows=plan({ids});
test('normal installs pair four reviewed registry demos without changing the 77 or 51 scopes',async()=>{
  assert.deepEqual(new Set(plan({}).filter(r=>r.rule.pair).map(r=>r.item.id)),ids);
  assert.deepEqual(plan({limit:81}).slice(77),rows);
  assert.equal(plan({recovery:true}).length,77);
  assert.equal(plan({interactive:true}).length,51);
  for(const row of rows){
    const {item,rule}=row;
    assert.equal(row.action,'registry');
    assert.equal(actionFor(item.id),pairs.get(item.id).action);
    assert.match(rule.entry[1],/^[a-f0-9]{64}$/);
    if(item.sourceId==='rb'){
      assert.equal(rule.pair.movie,item.id.slice(3).replaceAll('-',''));
      assert.match(rule.pair.digest,/^[a-f0-9]{64}$/);
      assert.equal(await officialClip({...row,item:{...item,url:item.url+'-other'}},{}),undefined);
      assert.equal(await officialClip({...row,item:{...item,id:'rb-unknown'}},{}),undefined);
    }
    assert.equal(await officialClip({...row,item:{...item,referenceKind:'restricted'}},{}),undefined);
  }
});
test('new pair versions repair v12, damaged or incomplete rows and keep successful checkpoints',()=>{
  const prior=Object.fromEntries(rows.map(({item,version})=>[item.id,{version,mode:'reel',intact:true,live:{mode:'native'}}]));
  const todo=(options={})=>plan({ids,...options},prior).filter(r=>r.action!=='keep').map(r=>r.item.id);
  assert.deepEqual(todo(),[]);
  assert.deepEqual(todo({refresh:true}),[...ids]);
  prior['rb-hyperspeed'].mode='native';
  delete prior['rb-hyperspeed'].live;
  prior['rb-liquid-ether'].version='old';
  delete prior['cu-halo-toast'].live;
  prior['shadcn-progress'].intact=false;
  assert.deepEqual(todo(),[...ids]);
  assert.deepEqual(todo({'no-capture':true}),['shadcn-progress']);
  assert.ok(plan({ids,audit:true},prior).every(r=>r.action==='audit'));
});
function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-pairs-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const real=path.join(dir,'real/public'),assets=path.join(dir,'sync/assets');
  fs.mkdirSync(real,{recursive:true});fs.mkdirSync(assets,{recursive:true});
  fs.writeFileSync(path.join(real,'player.js'),'// local fixture');
  const spec={},modes={};
  const movie=Buffer.alloc(1180);
  movie.writeUInt32BE(0x1a45dfa3);
  for(const {item} of rows){
    const mode=item.sourceId==='rb'?'film':'reel';
    modes[item.id]=mode;
    spec[item.id]={src:item.url,film:'webm',mode};
    fs.writeFileSync(path.join(real,'h-'+item.id+'.webm'),movie);
  }
  save(path.join(real,'catalog.json'),{modes});
  save(path.join(real,'spec.json'),spec);
  const write=(bytes,ext)=>{
    const f='p-'+hash(bytes).slice(0,32)+'.'+ext;
    fs.writeFileSync(path.join(assets,f),bytes);return f;
  };
  const live={mode:'native',file:write('<main></main>','html'),size:[670,370]};
  const entry={preferRecording:true,file:write(movie,'webm'),mode:'reel',live};
  return {dir,real,assets,spec,entry,movie};
}
test('known video-only exports gain a trial without overwriting custom components or the old film',t=>{
  const {dir,real,spec,entry,movie}=fixture(t);
  const first=installed({},dir);
  assert.ok(plan({ids},first).every(r=>r.action==='registry'&&r.previous.legacy));
  assert.ok(plan({ids,'no-capture':true},first).every(r=>r.action==='keep'));
  assert.deepEqual(legacyClip('shadcn-progress',dir),movie);
  assert.equal(legacyClip('cu-halo-toast',dir),undefined);
  assert.equal(legacyClip('../untrusted',dir),undefined);
  spec['rb-hyperspeed'].liveComponent=true;
  spec['cu-halo-toast'].src='https://example.org/other';
  save(path.join(real,'spec.json'),spec);
  save(path.join(dir,'build/manifest.json'),{ids:['shadcn-progress']});
  fs.writeFileSync(path.join(dir,'build/preview.js'),'// custom build');
  const manual=installed({'rb-liquid-ether':entry},dir);
  assert.ok(plan({ids,refresh:true},manual).every(r=>r.action==='keep'&&r.previous.protected));
  assert.deepEqual(manual['rb-liquid-ether'].live,entry.live);
  assert.deepEqual(fs.readFileSync(path.join(real,'h-shadcn-progress.webm')),movie);
});
test('automatic legacy overlays can resume after a missing bundle while the originals stay available',t=>{
  const {dir,assets,entry,movie}=fixture(t);
  const index=Object.fromEntries(rows.map(({item,version})=>[item.id,{...entry,version,managedPair:true}]));
  assert.ok(plan({ids},installed(index,dir)).every(r=>r.action==='keep'&&r.previous.live));
  fs.unlinkSync(path.join(assets,entry.live.file));
  assert.ok(plan({ids},installed(index,dir)).every(r=>r.action==='registry'&&r.previous.legacy));
  assert.deepEqual(legacyClip('rb-liquid-ether',dir),movie);
});
