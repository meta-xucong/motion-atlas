import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {readGrillDraft,createGrillStream} from './grill-stream.mjs';
import {validateGrill} from './grill.mjs';

const ask={phase:'ask',domain:'web',summary:'一个摄影网站',question:'展示 "A" 和 B 吗？',
  options:['展示\\作品 🎬','只用文字'],recommended:1,reason:'尚未确认',title:'',scope:'',decisions:[],open:[],checks:[]};
const brief={...ask,phase:'brief',domain:'video',question:'',options:[],summary:'开业短片',
  title:'咖啡店',scope:'只交付需求单',decisions:['30 秒','竖屏'],open:['地址待定'],checks:['地点可读']};

test('Grill streams only readable display fields across every JSON and Unicode split',()=>{
  const input=JSON.stringify(ask).replace('摄','\\u6444').replace('🎬','\\ud83c\\udfac');
  for(const s of [input,JSON.stringify(ask)]){
    for(let i=1;i<=s.length;i++){
      const d=readGrillDraft(s.slice(0,i));
      if(!d)continue;
      assert.deepEqual(Object.keys(d),['phase','summary','question','options']);
      assert.ok(ask.summary.startsWith(d.summary));
      assert.ok(ask.question.startsWith(d.question));
      d.options.forEach((x,j)=>assert.ok(ask.options[j].startsWith(x)));
      assert.doesNotMatch(JSON.stringify(d),/\\ud83c|\\udfac|尚未确认/i);
    }
    const {phase,summary,question,options}=ask;
    assert.deepEqual(readGrillDraft(s),{phase,summary,question,options});
    assert.equal(readGrillDraft(s,true),null);
  }
});

test('a draft brief streams scoped rows but has no ticket, confirmation or actions',()=>{
  const s=JSON.stringify(brief);
  const halfway=readGrillDraft(s.slice(0,s.indexOf('竖屏')+1),true);
  assert.deepEqual(halfway.decisions,['30 秒','竖']);
  assert.deepEqual(halfway.checks,[]);
  const {phase,title,scope,summary,decisions,open,checks}=brief;
  assert.deepEqual(readGrillDraft(s,true),{phase,title,scope,summary,decisions,open,checks});
});

test('unexpected or oversize data stays out of the draft channel',()=>{
  assert.throws(()=>validateGrill({...ask,question:'甲？乙？'}),{code:'invalid'});
  for(const s of ['plain text',JSON.stringify({...ask,matches:[]}),JSON.stringify({...ask,domain:'unknown'}),
    JSON.stringify({...ask,options:['1','2','3','4','5']}),JSON.stringify({...ask,question:'甲？乙？'}),
    JSON.stringify({...ask,summary:'x'.repeat(17000)}),JSON.stringify({...ask,options:[{}]}),
    JSON.stringify(ask).replace('"summary":','"__proto__":{},"summary":')]){
    assert.equal(readGrillDraft(s),null);
  }
});

test('no previews for commentary, unrelated items, moderated output or cancelled timers',async()=>{
  const frames=[],stream=createGrillStream(d=>frames.push(d));
  const start=item=>stream.update('item/started',{item:{type:'agentMessage',id:'a',phase:'final_answer',...item}});
  const delta=(itemId,delta)=>stream.update('item/agentMessage/delta',{itemId,delta});
  for(const flags of [{phase:'commentary'},{phase:'partial_answer'},{type:'reasoning'},
    {moderation:{moderated:true}},{moderation:{display:{mode:'hide'}}}]){
    start(flags);delta('a',JSON.stringify(ask));
    await wait(5);
  }
  start({});
  delta('wrong',JSON.stringify(ask));
  await wait(8);
  assert.deepEqual(frames,[]);
  const s=JSON.stringify(ask);
  delta('a',s.slice(0,s.indexOf('展示')+1));
  await wait(12);
  assert.equal(frames.at(-1).question,'展');
  delta('a',s.slice(s.indexOf('展示')+1));
  stream.close();
  await wait(45);
  assert.equal(frames.length,1);
});
