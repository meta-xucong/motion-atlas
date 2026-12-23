import { icon, esc, color, licenses } from './ui-kit.js';
import { mountPreviews, disposePreviews, getPreviewMode } from '/assets/preview.js';
import { types } from './resource-search.mjs';

const $ = id => document.getElementById(id);
let welcome = $('threadInner').innerHTML;
const storageKey = 'motion-atlas-interview-v1';
let catalog = [], turns = [], pending = false, quickResult = null, activeRequest = null;
try {
  const stored = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
  if (Array.isArray(stored)) turns = stored.filter(t => t && ['user','assistant'].includes(t.role));
} catch {}

function persist() {
  try { sessionStorage.setItem(storageKey, JSON.stringify(turns.slice(-100))); } catch {}
}
function transcript() {
  const all = turns.map(t => t.role === 'user'
    ? { role:'user', content:t.content }
    : { role:'assistant', focus:t.response?.focus || 'none',
        options:t.response?.options || [], shownIds:t.response?.matches?.map(m=>m.id) || [], mode:t.response?.mode || '',
        browseQuery:t.response?.browseQuery || '', nextOffset:t.response?.nextOffset || 0,
        content:t.response?.phase === 'ask'
          ? t.response.summary + ' ' + t.response.question
          : t.response?.phase === 'recommend'
            ? t.response.summary + ' 推荐 ' + t.response.matches.map(m => {
                const item = catalog.find(x => x.id === m.id);
                return item?.name || m.id;
              }).join('、')
            : (t.content || '') });
  if (all.length <= 40) return all;
  const earlier = all.slice(0,-38).filter(m => m.role === 'assistant').at(-1);
  return [{role:'assistant',focus:'none',options:[],content:'此前对话摘要 ' + (earlier?.content || '')}, ...all.slice(-38)];
}
function resultCard(match) {
  const item = catalog.find(x => x.id === match.id);
  if (!item) return '';
  const local=getPreviewMode(item.id)==='local';
  const visual=(item.preview||local)
    ? '<div class="preview-wrap"><div class="live-preview" data-preview="'+esc(item.id)+'" role="group" aria-label="'+esc(item.name)+' 交互示意"></div>'+
      '<button class="expand-preview" type="button" data-expand="'+esc(item.id)+'" aria-label="放大 '+esc(item.name)+' 预览" title="放大预览">'+icon('expand')+'</button></div>'
    : '<a class="official-preview" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">'+
      icon('external')+'<strong>在官网查看动效</strong><span>此案例暂无本地预览</span></a>';
  return '<article class="result-card">'+visual+
    '<div class="result-content"><div class="result-source"><i class="source-dot" style="--source:'+color(item.sourceId)+'"></i>'+
    esc(item.source)+' <span class="live-label '+(item.preview||local?'':'docs-label')+'">'+(local?'本地官方组件':item.preview?'原创示意':'公开文档')+'</span></div><h3>'+esc(item.name)+'</h3><p class="match-reason">'+esc(match.reason)+'</p>'+
    '<div class="type-tags">'+item.types.slice(0,4).map(t=>'<span>'+esc(types[t]?.[0] || t)+'</span>').join('')+'</div>'+
    (match.placement?'<p class="detail-line"><b>适用位置</b> '+esc(match.placement)+'</p>':'')+
    (match.tradeoff?'<p class="detail-line"><b>注意</b> '+esc(match.tradeoff)+'</p>':'')+
    '<div class="card-footer"><span>'+esc(item.preview ? licenses[item.sourceId][0] : '授权请核对官网')+'</span>'+
    '<a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">'+icon('external')+'官方案例</a></div></div></article>';
}
function turnHTML(turn, index) {
  if (turn.role === 'user') return '<div class="turn user-turn"><div class="user-bubble">'+esc(turn.content)+'</div></div>';
  const r = turn.response;
  let body = '';
  if (!r) body = '<p class="error-text">'+esc(turn.content)+'</p>';
  else if (r.phase === 'ask') {
    body = '<section class="question-panel"><div class="section-kicker">需求确认</div><h2 class="question-text">'+esc(r.question)+'</h2>'+
      '<div class="option-list">'+r.options.map((option,i)=>
        '<button type="button" class="option" data-choice="'+esc(option)+'" '+(index!==turns.length-1?'disabled':'')+'><span class="option-number">'+(i+1)+'</span><span>'+esc(option)+'</span></button>').join('')+'</div>'+
      '<p class="answer-hint">输入选项序号，或直接描述你的想法。</p>'+
      (r.summary?'<p class="understanding">当前理解 · '+esc(r.summary)+'</p>':'')+'</section>';
  } else {
    body = '<div class="answer-heading"><h2>'+(r.mode==='browse'?'目录案例':'匹配案例')+'</h2><span>'+r.matches.length+' 个案例</span></div>'+
      '<p class="response-summary">'+esc(r.summary)+'</p>'+
      '<div class="result-grid">'+r.matches.map(resultCard).join('')+'</div>'+
      '<p class="result-note">标记「本地官方组件」的案例运行本机安装的组件，其余预览为原创示意。点击官方案例查看接入说明。输入「更多」查看下一批。</p>';
  }
  const name = !r ? '工作台提示' : r?.mode === 'browse' ? '公开目录 · 按类型与来源浏览' : r?.mode === 'quick' ? '本地初选 · Codex 精排中' :
    r?.mode === 'local' ? '本地辅助 · Codex 暂不可用' : 'Codex 选材顾问';
  return '<div class="turn assistant-turn"><div class="assistant-mark">'+icon('sparkles')+'</div>'+
    '<div class="assistant-body"><div class="assistant-name">'+name+'</div>'+body+'</div></div>';
}
function render({scroll = 'none'} = {}) {
  disposePreviews($('threadInner'));
  $('workspace').classList.toggle('is-empty', !turns.length && !pending);
  if (!turns.length && !pending) $('threadInner').innerHTML = welcome;
  else {
    $('threadInner').innerHTML = turns.map(turnHTML).join('') +
      (pending && quickResult ? turnHTML({role:'assistant',response:quickResult}) : '') + (pending && !quickResult
      ? '<div class="turn assistant-turn"><div class="assistant-mark">'+icon('sparkles')+'</div>'+
        '<div class="assistant-body"><div class="thinking" role="status"><i></i><i></i><i></i> 正在分析需求…</div></div></div>' : '');
  }
  mountPreviews($('threadInner'));
  if (scroll === 'bottom') $('thread').scrollTop = $('thread').scrollHeight;
  if (scroll === 'last') {
    const last = $('threadInner').lastElementChild;
    if (last) $('thread').scrollTop += last.getBoundingClientRect().top - $('thread').getBoundingClientRect().top - 16;
  }
}
function setPending(value) {
  pending = value;
  $('send').disabled = value || !$('message').value.trim();
  $('send').hidden=value;
  $('stop').hidden=!value;
  if(value) $('modeLabel').textContent='正在分析';
  $('send').setAttribute('aria-label', value ? '正在分析' : '发送消息');
}
async function sendMessage() {
  const content = $('message').value.trim();
  if (!content || pending) return;
  if (/^\/?(重新开始|重开|新对话)$/.test(content)) {
    turns=[]; persist(); $('modeLabel').textContent='Codex 需求访谈';
    $('message').value=''; $('send').disabled=true; resizeInput(); render(); $('message').focus(); return;
  }
  if (!catalog.length) return;
  turns.push({role:'user',content});
  quickResult=null;
  $('message').value=''; resizeInput(); setPending(true); render({scroll:'bottom'});
  const controller=new AbortController();
  activeRequest=controller;
  const conversation=transcript();
  const browsing=turns.at(-2)?.response?.mode==='browse';
  if(!browsing && /直接推荐|直接给|不用问|跳过提问|马上推荐|先推荐|更多|下一批|再来|继续推荐|换一批/.test(content)){
    fetch('/api/quick',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({transcript:conversation})})
      .then(res=>res.ok?res.json():null).then(result=>{
        if(activeRequest===controller && pending && result?.phase==='recommend'){quickResult=result;render({scroll:'last'});}
      }).catch(()=>{});
  }
  try {
    const res = await fetch('/api/interview', {method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({transcript:conversation})});
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || '请求失败');
    turns.push({role:'assistant',response:result});
    $('announcer').textContent=result.phase==='ask' ? result.question : '已展示 '+result.matches.length+' 个案例。';
    $('modeLabel').textContent = result.mode === 'codex' ? 'Codex 需求访谈' : result.mode === 'browse' ? '公开目录浏览' : '本地辅助模式';
    persist();
  } catch (error) {
    if(error.name==='AbortError') {
      $('modeLabel').textContent='分析已停止';
      turns.push({role:'assistant',content:'已停止分析。你可以继续调整需求后发送。'});
      persist();
    } else {
      $('modeLabel').textContent='请求未完成';
      turns.pop();
      const draft=$('message').value.trim();
      $('message').value=draft ? content+'\n'+draft : content; resizeInput();
      turns.push({role:'assistant',content:'请求未完成，请检查本地服务后重新发送。'+(error.message ? ' '+error.message : '')});
    }
  } finally {
    activeRequest=null; quickResult=null; setPending(false); render({scroll:'last'}); $('message').focus({preventScroll:true});
  }
}
function resizeInput() {
  const el=$('message'); el.style.height='auto';
  el.style.height=Math.min(170,Math.max(48,el.scrollHeight))+'px';
}
$('composer').addEventListener('submit', e => { e.preventDefault(); sendMessage(); });
$('stop').addEventListener('click',()=>activeRequest?.abort());
$('message').addEventListener('input', ()=>{resizeInput();$('send').disabled=pending || !$('message').value.trim();});
$('message').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault(); sendMessage();
  }
});
function openPreview(id){
  const item=catalog.find(x=>x.id===id);
  if(!item)return;
  $('previewTitle').textContent=item.name;
  $('previewSource').textContent=item.source+' · '+(getPreviewMode(id)==='local'?'本地官方组件':'原创交互示意');
  $('previewDescription').textContent=item.description;
  $('previewLink').href=item.url;
  $('expandedPreview').dataset.preview=item.id;
  $('previewDialog').showModal();
  mountPreviews($('previewDialog'));
}
$('threadInner').addEventListener('click',e=>{
  const choice=e.target.closest('[data-choice]');
  if(choice && !pending && !choice.disabled){
    if($('message').value.trim()){ $('message').focus();return; }
    $('message').value=choice.dataset.choice;sendMessage();return;
  }
  const button=e.target.closest('[data-expand]');
  if(button)openPreview(button.dataset.expand);
});
$('closePreview').addEventListener('click',()=>$('previewDialog').close());
$('previewDialog').addEventListener('close',()=>{
  const host=$('expandedPreview');
  disposePreviews($('previewDialog'));
  delete host.dataset.preview;
});
try {
  const res=await fetch('/resources.json');
  if(!res.ok)throw new Error('目录加载失败');
  const index=await res.json();
  catalog=index.items;
  const requested=new URLSearchParams(location.search).get('case');
  if(requested && catalog.some(x=>x.id===requested && (x.preview||getPreviewMode(x.id)==='local')))openPreview(requested);
  const typeGuide=Object.entries(types).map(([id,[label]])=>{
    const count=catalog.filter(x=>x.types.includes(id)).length;
    return count ? '<span class="guide-tag">'+esc(label)+' <small>'+count+'</small></span>' : '';
  }).join('');
  const sourceGuide=['React Bits','Aceternity UI','Motion Primitives','Cult UI','Animate UI','Libraries.dev']
    .map((name,i)=>'<span>'+esc(name)+' <small>'+index.counts[['rb','ac','mp','cu','au','ld'][i]]+'</small></span>').join('');
  $('homeGuide').innerHTML='<div class="guide-heading"><div><div class="section-kicker">EXPLORE THE LIBRARY</div><h2>按类型探索</h2></div>'+
    '<span>'+catalog.length+' 个公开文档案例</span></div><div class="guide-tags">'+typeGuide+'</div>'+
    '<p class="guide-help">在对话框输入「浏览全部 文字动效」即可按类型查看。类型可交叉归类。</p>'+
    '<div class="source-guide"><strong>6 个来源</strong><div>'+sourceGuide+'</div></div>';
  $('homeGuide').classList.add('is-ready');
  const lastMode=turns.findLast(t=>t.response)?.response?.mode;
  if(lastMode) $('modeLabel').textContent=lastMode==='codex'?'Codex 需求访谈':lastMode==='browse'?'公开目录浏览':'本地辅助模式';
  if(!turns.length)$('threadInner').innerHTML=welcome;
  render({scroll:turns.length?'last':'none'});
} catch {
  $('threadInner').innerHTML='<p class="error-text">案例目录加载失败，请刷新页面。</p>';
  $('send').disabled=true;
}
