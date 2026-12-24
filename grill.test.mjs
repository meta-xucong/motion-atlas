import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {server} from './server.mjs';
import {createHandoff} from './handoff.mjs';
import {wantsGrill,dialogue,validateGrill,approveGrill,localGrill} from './grill.mjs';

const schemaFile=await readFile(new URL('./grill-schema.json',import.meta.url),'utf8');
const user=content=>({role:'user',content});
const answer=r=>({role:'assistant',kind:r.kind,phase:r.phase,options:r.options,ticket:r.ticket,content:r.goal||r.question});
test('project requests start interviews while catalog actions stay narrow',()=>{
  for(const text of ['我想做个网站','我想剪个视频','我想做个PPT','帮我策划一次线下读书会','我想写一本小说','$motion-atlas 我想剪个视频','需求访谈 我还没有明确想法']){
    assert(wantsGrill(text,{guided:true}),text);
  }
  for(const text of ['浏览全部 React Bits','想给作品集加动效','我想找一个有粒子感的背景','给官网推荐几个卡片案例','我想做个网站，先帮我找几个背景动效',
    '想让品牌标题像光一样逐字浮现，适合深色页面','我想找一款赛博朋克的宇宙星空光束','深色宇宙里缓慢漂浮的发光星云']){
    assert(!wantsGrill(text,{guided:true}),text);
  }
  assert(!wantsGrill('我想做个网站',{direct:true}));
  assert(wantsGrill('帮我做一份含图表的季度汇报 PPT',{guided:true}));
  assert(wantsGrill('2，使用手机拍到的画面',{prior:'grill'}));
  assert(!approveGrill('确认，但改成 15 秒'));
});
test('answers resolve against the immediately preceding question and preserve corrections',()=>{
  const data=dialogue([user('做视频'),{role:'assistant',content:'比例？',options:['横屏','竖屏']},
    user('2，45秒'),{role:'assistant',content:'配音？',options:['旁白','无旁白']},user('2，改成20秒')]);
  assert.deepEqual(data[2],{answer:'竖屏',extra:'45秒'});
  assert.deepEqual(data[4],{answer:'无旁白',extra:'改成20秒'});
});
test('an interview cannot leak recommendations or silently truncate the final brief',()=>{
  const ask={domain:'video',phase:'ask',options:['横版','竖版'],question:'画幅？',matches:[{id:'example'}],checks:['premature']};
  const result=validateGrill(ask);
  assert.deepEqual(result.matches,[]);assert.deepEqual(result.checks,[]);
  assert.throws(()=>validateGrill({...ask,options:['一样','一样']}));
  assert.throws(()=>validateGrill({...ask,question:'用途？风格？'}));
  assert.throws(()=>validateGrill(ask,{finish:true}));
  const decisions=Array.from({length:12},(_,i)=>'镜头 '+i);
  const checks=Array.from({length:8},(_,i)=>'测试 '+i);
  const input={phase:'brief',domain:'video',scope:'先不要剪辑',title:'视频需求',summary:'新品展示',decisions,checks};
  const b=validateGrill(input);
  assert.deepEqual(b.decisions,decisions);assert.deepEqual(b.checks,checks);
  assert(b.goal.includes(input.scope)&&b.goal.includes('镜头 11')&&b.goal.includes('测试 7'));
  assert.throws(()=>validateGrill({...input,decisions:['x'.repeat(1500)]}));
  const schema=JSON.parse(schemaFile);
  assert(Object.keys(schema.properties).includes('scope'));
});
test('offline review keeps non-web tasks out of the design catalog and respects skip',()=>{
  const t=[user('我想剪个视频')];
  const first=localGrill(t,false);
  const next=localGrill([...t,answer(first),user('1')],false);
  assert.equal(first.domain,'video');assert.notEqual(next.question,first.question);
  const b=localGrill([...t,answer(first),user('先看需求单')],true);
  assert.equal(b.phase,'brief');assert(b.open.length>0);
  const long=user('我想剪个视频'+ '已有完整画面'.repeat(24)+'不能配乐');
  const brief=localGrill([long,answer(first),user('可以'),answer(next),user('先看需求单')],true);
  assert.ok(brief.goal.includes('不能配乐'));
  assert.ok(brief.decisions.includes('可以'));
});
test('revising a confirmed brief revokes both kinds of prepared draft, including an in-flight prepare',async()=>{
  const service=createHandoff([],{target:()=>({name:'QA'}),queue:assert.fail,fill:assert.fail});
  const first=service.issueBrief({phase:'brief',goal:'第一版'});
  const data={ids:[],ticket:first.ticket};
  service.reviewBrief(first.ticket,true);
  const send=await service.prepare(data),fill=await service.prepare({...data,mode:'fill'});
  const pending=service.prepare(data);
  const updated=service.issueBrief({phase:'brief',goal:'第二版'},first.ticket);
  await assert.rejects(pending,{status:409});
  await assert.rejects(service.send(send),{status:409});
  await assert.rejects(service.prefill(fill),{status:409});
  assert.equal(service.reviewBrief(first.ticket,true),null);
  const current={ids:[],ticket:updated.ticket};
  await assert.rejects(service.prepare(current),{status:409});
  service.reviewBrief(updated.ticket,true);
  assert.match((await service.prepare(current)).message,/第二版/);
  service.issueBrief({phase:'ask'},updated.ticket);
  assert.equal(service.reviewBrief(updated.ticket,true),null);
});
test('explicit confirmation protects a generated brief and web-only matching',async t=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const root='http://127.0.0.1:'+server.address().port;
  const post=async(path,data,status=200)=>{
    const r=await fetch(root+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:root,'x-motion-atlas':'selection'},body:JSON.stringify(data)});
    assert.equal(r.status,status);
    return r.json();
  };
  const run=transcript=>post('interview',{local:true,transcript});
  const tooLong=await post('interview',{local:true,summarize:true,transcript:[user('我想剪个视频'+'长'.repeat(1460))]},413);
  assert.match(tooLong.error,/精简/);
  for(const [goal,domain] of [['我想做个网站','web'],['我想剪个视频','video'],['我想办个读书会','other']]){
    const history=[user(goal)],q=await run(history);
    assert.equal(q.kind,'grill');assert.equal(q.domain,domain);
    assert.equal(q.phase,'ask');assert(!q.ticket);
    history.push(answer(q),user('先看需求单'));
    const draft=await run(history);
    assert.equal(draft.phase,'brief');
    const options={ticket:draft.ticket,mode:'fill',ids:[]};
    await post('handoff/prepare',options,409);
    history.push(answer(draft),user('确认需求'));
    const approved=await run(history);
    assert.equal(approved.phase,'confirmed');assert.equal(approved.goal,draft.goal);
    const ready=await post('handoff/prepare',{...options,goal:'替换原需求'});
    const payload=JSON.parse(ready.message.split('\n').at(-1));
    assert.equal(payload.已确认需求,draft.goal);
    await post('handoff/prepare',{...options,ids:['magic']},409);
    history.push(answer(approved),user('匹配网页素材'));
    const result=await run(history);
    if(domain==='web')assert.equal(result.kind,'design');
    else {assert.equal(result.kind,'grill');assert.deepEqual(result.matches,[])}
    history.pop();
    history.push(user('确认，但改成新版本，暂不制作'));
    const revised=await run(history);
    assert.equal(revised.phase,'brief');
    assert.match(revised.goal,/暂不制作/);
    await post('handoff/prepare',options,409);
    await post('handoff/prepare',{...options,ticket:revised.ticket},409);
  }
});
