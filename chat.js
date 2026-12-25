import { referenceIntent } from './resource-search.mjs';
import { icon, esc } from './ui-kit.js';
import { mountPreviews, disposePreviews } from '/assets/preview.js';
import { setupHome, fillGallery, updateScene } from '/assets/gallery.js';
import { setupResults, resultsHTML, preview, previewLabel } from '/assets/results.js';
import { setupDesign, designHTML } from '/assets/design.js';
import { setupHandoff, handoffBar } from '/assets/handoff.js';
import { designIntent, toolDetails } from './design-engine.mjs';

const $ = id => document.getElementById(id);
const message = $('message');
const thread = $('threadInner');
const prompts = [
  '我想做个网站',
  '我想剪个视频',
  '为 AI 产品官网找一款克制、有科技感的首屏背景',
  '用 React 做数据看板，帮我选图表、拖拽排序和跨端验收工具',
  '我在做摄影作品集，希望图片随滚动缓慢展开',
  '想让品牌标题像光一样逐字浮现，适合深色页面',
  '给电商商品卡片加一点跟随鼠标的交互，手机上也要好看'
];
let example = 0, direct = false;
const storageKey = 'motion-atlas-interview-v1';
let catalog = [], turns = [], pending = false, activeRequest = null;
let progress, clock, syncPicks;
try {
  const stored = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
  if (Array.isArray(stored)) turns = stored.filter(t => t && ['user','assistant'].includes(t.role));
  if (turns.at(-1)?.role==='user' && !turns.at(-1).issue) {
    turns.at(-1).issue={message:'页面刷新中断了上次请求，可以从这里继续。'};
  }
  if (turns.length) setMode(sessionStorage.getItem(storageKey+'-mode') === 'direct');
  if (turns.at(-1)?.issue && (!location.hash || location.hash==='#chat'))message.value=turns.at(-1).content;
} catch {}

function persist() {
  try { sessionStorage.setItem(storageKey, JSON.stringify(turns.slice(-100))); } catch {}
}
addEventListener('pagehide',()=>{
  if(!activeRequest)return;
  const controller=activeRequest;
  activeRequest=null;
  clearInterval(clock);
  pending=false;
  progress=null;
  controller.abort();
  const last=turns.at(-1);
  if(last?.role==='user'){
    last.issue={message:'页面刷新或离开中断了上次分析，可以从这里继续。'};
    persist();
  }
});
addEventListener('pageshow',event=>{if(event.persisted)syncView()});
function transcript() {
  const all = turns.filter(t=>!t.issue).map(t => t.role === 'user'
    ? { role:'user', content:t.content }
    : { role:'assistant',mode:t.response?.mode,kind:t.response?.kind || 'motion',focus:t.response?.focus || 'none',
        ...(t.response?.kind==='grill'?{phase:t.response.phase,ticket:t.response.ticket}:{}),
        options:t.response?.options || [], shownIds:[...(t.response?.toolMatches||[]),...(t.response?.matches||[])].map(m=>m.id),
        browseQuery:t.response?.browseQuery || '', nextOffset:t.response?.nextOffset || 0,
        content:t.response?.phase === 'ask'
          ? t.response.summary + ' ' + t.response.question
          : t.response?.kind==='grill'?t.response.goal
          : t.response?.kind==='design'
            ? t.response.summary+' '+toolDetails(t.response.toolMatches||[]).map(x=>x.name).join('、')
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

function briefHTML(response,active){
  const {title,summary,decisions,checks,open,domain}=response;
  if(!active)return '<p class="history-question">'+esc(title)+'</p>';
  const confirmed=response.phase==='confirmed';
  const group=(name,lines)=>lines.length?'<section><h3>'+name+'</h3><ul>'+lines.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul></section>':'';
  const actions=confirmed?
    (domain==='web'?'<button class="brief-primary" data-choice="匹配网页素材">匹配网页素材 '+icon('ArrowRight')+'</button>':'')+
    '<button class="'+(domain==='web'?'link':'brief-primary')+'" data-open-list>交给 Codex '+icon('ArrowUpRight')+'</button>':
    '<button class="brief-primary" data-choice="确认需求">确认需求 '+icon('Check')+'</button>';
  return '<article class="project-brief"><div class="assistant-name">'+icon(confirmed?'Check':'Sparkles')+
    (response.mode==='local'?'本地记录 · ':'')+(confirmed?'需求已确认':'需求单 · 待确认')+'</div>'+
    '<h2>'+esc(title)+'</h2><p class="understanding">'+esc(summary)+'</p>'+
    (response.scope?group('本次交付',[response.scope]):'')+group('任务范围',decisions)+group('待定与建议',open)+group('验收标准',checks)+
    '<div class="brief-actions"><button class="brief-primary" data-submit-revision hidden>提交修改 '+icon('ArrowRight')+'</button>'+actions+
    '<button class="link" data-revise>修改需求</button><button class="link" data-copy-brief>复制需求单</button></div></article>';
}

function answer(response, active) {
  const { summary, options, question, mode, phase } = response;
  const grill=response.kind==='grill';
  if(grill&&phase!=='ask')return briefHTML(response,active);
  const sources = { browse:'案例目录', empty:'目录检索', local:'本地匹配', codex:'Codex' };
  if(response.kind==='design')sources.browse='工具目录';
  if(grill){sources.codex='需求访谈';sources.local='本地访谈'}
  const mark = '<div class="assistant-name">'+icon(phase==='ask'?'Sparkles':'ListFilter')+
    (sources[mode] || '选材助手')+'</div>';
  if (phase !== 'ask') return mark + (active?handoffBar(response):'') + (response.kind==='design'?designHTML(response,active):resultsHTML(response,active));
  if (!active) return '<p class="history-question">'+esc(question)+'</p>';
  return mark+'<section class="question-panel"><h2>'+esc(question)+'</h2>'+
    (summary ? '<p class="understanding">'+esc(summary)+'</p>' : '')+
    (options.length?'<div class="option-list">'+options.map((option,i)=>{
      const pick=grill&&response.recommended===i+1;
      return '<button type="button" data-choice="'+esc(option)+'"><small>0'+(i+1)+'</small><span>'+esc(option)+
        (pick?'<em>推荐</em>'+(response.reason?'<span class="pick-reason">'+esc(response.reason)+'</span>':''):'')+
        '</span>'+icon('ArrowUpRight')+'</button>';
    }).join('')+'</div>':'')+
    '<div class="question-footer">'+(grill?
    '<button class="link" type="button" data-choice="先看需求单">先看需求单 '+icon('ArrowRight')+'</button>':
    '<p>选择一项，或在下方写下你的想法。</p><button class="link" type="button" data-choice="直接推荐">跳过提问 '+icon('ArrowRight')+'</button>')+'</div></section>';
}

function turnHTML(turn,active=false) {
  if (turn.role === 'user') return '<div class="brief"><span>你</span><p>'+esc(turn.content)+'</p></div>';
  if (!turn.response) return '<p class="error-text">'+esc(turn.content)+'</p>';
  return '<div class="reply">'+answer(turn.response,active)+'</div>';
}

// Follow a long brief only while its reader is still at the bottom.
function followingBrief(){
  const pane=$('thread');
  return $('liveDraft')?.dataset.phase==='brief' && !thread.querySelector('.history[open]') &&
    pane.scrollHeight-pane.clientHeight-pane.scrollTop<=8;
}

// Keep the last exchange in focus. Previous grids are only mounted on demand.
function render({fresh=false}={}) {
  if ($('conversation').hidden) return;
  const streamed=$('liveDraft')&&!$('liveDraft').hidden&&turns.at(-1)?.response?.kind==='grill';
  const scrollTop=$('thread').scrollTop;
  const follow=streamed&&scrollTop>0&&followingBrief();
  disposePreviews(thread);
  const last = turns.findLastIndex(t=>t.role==='user');
  const start = Math.max(0,last);
  const history = start && !pending ? '<details class="history"><summary>'+icon('ChevronDown')+'此前对话</summary><div></div></details>' : '';
  const now = turns.slice(start).map(t=>turnHTML(t,true)).join('');
  const lastTurn=turns.at(-1);
  const current=lastTurn?.response;
  const status='<div class="reply grill-draft" id="liveDraft" hidden></div>'+
    '<section class="thinking" aria-label="等待结果"><div role="status">'+icon('Sparkles')+
    '<strong id="progressLabel"></strong><span></span></div><p id="progressHint"></p>'+
    '<div class="wait-tools"><time id="elapsed"></time><button class="link" type="button" data-stop>停止分析</button></div></section>';
  const issue=lastTurn?.issue;
  const failure=issue?'<section class="request-issue" role="status"><h2>'+esc(issue.title||'上次分析未完成')+'</h2>'+
    '<p>'+esc(issue.message)+'</p><div><button class="link" type="button" data-retry>重新分析 '+icon('RefreshCw')+
    '</button><button class="link" type="button" data-local>使用本地模式 '+icon('ArrowRight')+'</button></div></section>':'';
  thread.classList.toggle('narrow',current?.phase!=='recommend');
  thread.innerHTML = history+'<div class="current">'+now+(pending ? status : failure)+'</div>';
  if(streamed)thread.querySelector('.current .reply')?.classList.add('stream-done');
  syncBriefActions();
  syncPicks?.();
  if(pending){
    if(progress?.draft)showDraft(progress.draft);
    updateProgress();
  }
  const older = thread.querySelector('.history');
  if (older) older.ontoggle=()=>{
    const body=older.querySelector('div');
    if (older.open) {
      body.innerHTML=turns.slice(0,start).map(t=>turnHTML(t)).join('');
      mountPreviews(body);
    } else { disposePreviews(body); body.replaceChildren() }
  };
  if (pending) message.placeholder='可以先写下想补充的内容…';
  else if (issue) message.placeholder='修改需求后发送，或点击上方重新分析…';
  else if (current?.phase==='ask') message.placeholder=current.options.length?'输入你的回答，或填写选项序号…':'写下你的回答…';
  else if (current?.kind==='grill') message.placeholder='补充或修改需求…';
  else if (current?.kind==='design') message.placeholder='补充技术栈或调整设计需求…';
  else if (current?.hasMore===false || (current?.mode==='browse' && current.nextOffset>=current.total)) message.placeholder='已展示完毕，可以调整需求…';
  else message.placeholder='补充偏好，或输入「更多」继续查看…';
  mountPreviews(thread);
  if(fresh) $('thread').scrollTop=follow?$('thread').scrollHeight:streamed?scrollTop:0;
}

function syncBriefActions(){
  const editing=!!message.value.trim();
  for(const button of thread.querySelectorAll('.current .brief-actions button')){
    button.hidden=button.hasAttribute('data-submit-revision')?!editing:editing;
  }
}

function inputState() {
  syncBriefActions();
  message.style.height='auto';
  message.style.height=Math.min(142,message.scrollHeight)+'px';
  $('send').disabled=pending || !catalog.length || !message.value.trim();
  $('suggest').disabled=pending || !!message.value.trim();
  $('suggest').hidden=!!message.value.trim() || pending || $('home').hidden;
  $('send').hidden=pending;
  $('stop').hidden=!pending;
  $('grill').disabled=$('direct').disabled=pending;
  const interviewing=$('home').hidden&&turns.findLast(t=>t.role==='assistant')?.response?.kind==='grill';
  $('composer').querySelector('.modes').hidden=interviewing;
  $('startDesign').disabled=pending;
  $('composer').classList.toggle('waiting',pending);
  $('thread').setAttribute('aria-busy',String(pending));
  $('resume').firstChild.textContent=pending?'查看进度 ':'继续对话 ';
  for(const el of $('home').querySelectorAll('[data-query],#tryExample'))el.disabled=pending;
}

function setMode(value) {
  direct=value;
  try { sessionStorage.setItem(storageKey+'-mode',value ? 'direct' : 'grill'); } catch {}
  $('grill').setAttribute('aria-pressed',String(!value));
  $('direct').setAttribute('aria-pressed',String(value));
}

function syncView() {
  const chat=location.hash==='#chat' && !!turns.length;
  if (location.hash==='#chat' && !chat) history.replaceState(null,'','#top');
  document.body.classList.toggle('chatting',chat);
  document.body.classList.toggle('has-chat',!!turns.length);
  $('resume').hidden=chat || !turns.length;
  $('restart').hidden=!chat;
  $('backToMenu').hidden=!chat;
  $('home').hidden=chat;
  $('conversation').hidden=!chat;
  const dock=$(chat?'chatDock':'homeDock');
  if(!dock.contains($('composer'))) dock.append($('composer'));
  if(chat){
    disposePreviews($('collection'));
    disposePreviews($('ownGallery'));
    render({fresh:true});
  }else{
    disposePreviews(thread);
    thread.replaceChildren();
    mountPreviews($('collection'));
    mountPreviews($('ownGallery'));
    message.placeholder='说说你想做什么，或直接找动效…';
    const section=$(location.hash.slice(1));
    if (section && $('home').contains(section)) section.scrollIntoView({behavior:'instant'});
  }
  inputState();
  updateScene();
}

// Keep the menu location independent of the conversation. A follow-up or
// another page of results must not replace the original entry point.
let parentMenu;
const queryButton = command => [...$('home').querySelectorAll('[data-query]')]
  .find(button=>button.dataset.query===command);
function rememberMenu(command) {
  const button=command&&queryButton(command);
  parentMenu={command:command||'',offset:button?.getBoundingClientRect().top,scroll:scrollY};
  try { sessionStorage.setItem(storageKey+'-menu',JSON.stringify(parentMenu)); } catch {}
}

function returnToMenu() {
  if(!parentMenu){
    try { parentMenu=JSON.parse(sessionStorage.getItem(storageKey+'-menu')); } catch {}
  }
  const command=parentMenu?.command??turns.find(t=>t.role==='user')?.content;
  const button=command&&queryButton(command);
  const section=button?.closest('section[id]')||$('top');
  if(button?.closest('#bySourceList'))$('bySource').click();
  if(button?.closest('#byTypeList'))$('byType').click();
  if(button?.closest('#byMaterialList'))$('byMaterial').click();
  history.replaceState(null,'','#'+section.id);
  syncView();
  if(button){
    const offset=parentMenu?.offset;
    if(Number.isFinite(offset)&&offset>=0&&offset<innerHeight){
      scrollBy({top:button.getBoundingClientRect().top-offset,behavior:'instant'});
    }else button.scrollIntoView({block:'center',behavior:'instant'});
    button.focus({preventScroll:true});
  }else{
    scrollTo({top:parentMenu?.scroll||0,behavior:'instant'});
    $('mast').querySelector('.brand').focus({preventScroll:true});
  }
}

function navigate(hash) {
  if(location.hash!==hash) history.pushState(null,'',hash);
  syncView();
}

function restart() {
  activeRequest?.abort();
  activeRequest=null;
  pending=false;
  progress=null;
  clearInterval(clock);
  turns=[];
  $('announcer').textContent='';
  persist();
  setMode(false);
  message.value='';
  navigate('#top');
  message.focus({preventScroll:true});
}

// Only the final, validated response goes through turnHTML and persist().
// Patch individual text nodes so incoming tokens never remount the composer.
function showDraft(draft){
  const root=$('liveDraft');
  if(!root)return;
  const follow=draft?.phase==='brief'&&followingBrief();
  const valid=draft?.phase==='ask'||draft?.phase==='brief';
  root.hidden=!valid;
  root.nextElementSibling.hidden=valid;
  if(!valid){
    root.replaceChildren();
    delete root.dataset.phase;
    return;
  }
  const ask=draft.phase==='ask';
  if(root.dataset.phase!==draft.phase){
    root.dataset.phase=draft.phase;
    const label=ask?'需求访谈':'需求单';
    const group=(key,label)=>'<section hidden><h3>'+label+'</h3><ul data-lines="'+key+'"></ul></section>';
    root.innerHTML='<div class="assistant-name">'+icon('Sparkles')+label+
      '<span role="status">生成中</span><time aria-hidden="true"></time>'+
      '<button class="link" type="button" data-stop>停止</button></div>'+
      '<article class="'+(ask?'question-panel':'project-brief')+'"><h2 hidden></h2><p class="understanding" hidden></p>'+
      (ask?'<div class="option-list" hidden></div>':group('scope','本次交付')+group('decisions','任务范围')+
        group('open','待定与建议')+group('checks','验收标准'))+'</article>';
  }
  let changed;
  function write(el,text){
    const next=text||'';
    if(el.textContent!==next){
      el.textContent=next;
      if(next)changed=el;
    }
    el.hidden=!next;
  }
  write(root.querySelector('.understanding'),draft.summary);
  write(root.querySelector('h2'),ask?draft.question:draft.title);
  for(const list of root.querySelectorAll('.option-list, [data-lines]')){
    const key=list.dataset.lines;
    const rows=ask?draft.options:key==='scope'?(draft.scope?[draft.scope]:[]):draft[key];
    (ask?list:list.parentNode).hidden=!rows.length;
    while(list.children.length>rows.length)list.lastElementChild.remove();
    rows.forEach((text,i)=>{
      let row=list.children[i];
      if(!row){
        row=document.createElement(ask?'button':'li');
        if(ask){
          row.type='button';
          row.disabled=true;
          row.innerHTML='<small>0'+(i+1)+'</small><span></span>';
        }
        list.append(row);
      }
      write(ask?row.querySelector('span'):row,text);
    });
  }
  if(changed){
    root.querySelector('.writing')?.classList.remove('writing');
    changed.classList.add('writing');
    if(follow)$('thread').scrollTop=$('thread').scrollHeight;
  }
}

function updateProgress(){
  if(!$('elapsed') || !progress)return;
  const {start,local,browse,direct,attempt,reason,timeoutMs,design}=progress;
  const seconds=Math.floor((Date.now()-start)/1000);
  if(progress.draft){
    const root=$('liveDraft');
    const state=Date.now()-progress.updated>8000?'等待后续内容':'生成中';
    const label=root.querySelector('[role=status]');
    if(label.textContent!==state)label.textContent=state;
    root.querySelector('time').textContent=seconds+' 秒';
    return;
  }
  $('elapsed').textContent='已等待 '+seconds+' 秒';
  const title=browse?'正在读取目录':local?'正在匹配本地目录':attempt===2?'正在重试 Codex（第 2 次）':
    direct?(design?'Codex 正在选择设计工具':'Codex 正在筛选案例'):'Codex 正在分析需求';
  const hint=browse||local?'正在核对筛选条件。':attempt===2?
    (reason==='timeout'?'上一次等待超时。':reason==='invalid'?'上次返回的内容不完整。':'上次连接未完成。')+'这是最后一次自动尝试。':
    seconds>=30?'仍在等待模型返回。'+(timeoutMs?'单次最多等待 '+Math.ceil(timeoutMs/1000)+' 秒。':''):
    direct?'分析完成后会在这里显示推荐。':'可能会先问你一个问题，确认需求后再展示结果。';
  if($('progressLabel').textContent!==title)$('progressLabel').textContent=title;
  if($('progressHint').textContent!==hint)$('progressHint').textContent=hint;
}
async function requestAnswer(transcript,controller,options){
  const res=await fetch('/api/interview',{
    method:'POST',headers:{'Content-Type':'application/json','Accept':'application/x-ndjson'},
    body:JSON.stringify({transcript,...options}),signal:controller.signal
  });
  const failure=data=>Object.assign(new Error(data.error||'请求未完成，请重试。'),{attempts:data.attempts,code:data.code});
  if(!res.headers.get('content-type')?.includes('application/x-ndjson')){
    const data=await res.json();
    if(!res.ok)throw failure(data);
    return data;
  }
  const reader=res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer='';
  try{
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      buffer+=value;
      const lines=buffer.split('\n');
      buffer=lines.pop();
      for(const line of lines){
        if(!line)continue;
        const data=JSON.parse(line);
        if(data.event==='failure')throw failure(data);
        if(data.event==='result')return data.response;
        if(activeRequest!==controller||controller.signal.aborted)continue;
        if(data.event==='draft'){
          progress.draft=data.draft;
          progress.updated=Date.now();
          showDraft(data.draft);
          updateProgress();
        }else if(data.event==='progress'){
          if(progress.draft){
            progress.draft=null;
            showDraft(null);
          }
          Object.assign(progress,data);
          updateProgress();
        }
      }
    }
  }finally{reader.releaseLock()}
  throw new Error('与工作台的连接已中断。');
}

async function sendMessage(command,{retry=false,local=false}={}) {
  if(pending || !catalog.length)return;
  const home=!$('home').hidden;
  const prev=turns.at(-1);
  if(retry && !prev?.issue)return;
  const content=retry?prev.content:command || message.value.trim();
  if(!content)return;
  if(/^\/?(重新开始|重开|新对话)$/.test(content)){restart();return}
  if(home){rememberMenu(command);turns=[];}
  else if(retry || prev?.issue)turns.pop();
  const browse=!!referenceIntent(content)||/浏览全部|查看全部|列出全部|全部案例|全部资源|所有案例|所有资源/.test(content) ||
    (turns.at(-1)?.response?.mode==='browse' && /更多|下一批|再来|继续/.test(content));
  const fast=retry?prev.direct:direct || /直接推荐|直接给|不用问|跳过提问|马上推荐|先推荐|更多|下一批|再来|继续推荐|换一批/.test(content);
  if(!retry && turns.at(-1)?.response?.mode==='local' && /^(更多|下一批|再来|继续推荐|换一批)[。！! ]*$/.test(content))local=true;
  const user={role:'user',content,direct:fast};
  turns.push(user);
  persist();
  const conversation=transcript();
  const controller=activeRequest=new AbortController();
  const previous=turns.at(-2)?.response;
  const intent=designIntent(content,previous?.kind,previous?.phase==='ask');
  progress={start:Date.now(),local,browse:browse||intent==='directory',design:intent==='design',direct:fast,attempt:1};
  pending=true;
  clock=setInterval(updateProgress,1000);
  $('announcer').textContent='';
  if(!command && !retry)message.value='';
  if(home)navigate('#chat');
  else {inputState();render({fresh:true})}
  try {
    const response=await requestAnswer(conversation,controller,{direct:fast,local,guided:true});
    if(activeRequest!==controller)return;
    if(controller.signal.aborted)throw new DOMException('Stopped','AbortError');
    if(!['ask','recommend','brief','confirmed'].includes(response?.phase))throw new Error('返回内容不完整，请重试。');
    turns.push({role:'assistant',response});
    $('announcer').textContent=response.phase==='ask'?response.question:response.kind==='grill'?
      response.title+(response.phase==='confirmed'?'，已确认':'，待确认'):response.kind==='design'?
      '已展示 '+response.toolMatches.length+' 项设计工具和 '+response.matches.length+' 个案例。':'已展示 '+response.matches.length+' 个案例。';
  }catch(error){
    if(activeRequest!==controller)return;
    const stopped=controller.signal.aborted;
    user.issue={
      title:stopped?'已停止分析':error.attempts===2?'自动重试后仍未完成':'本次分析未完成',
      message:stopped?'需求已保留，你可以重试或修改后再发送。':
        error instanceof TypeError?'连接不到工作台，请确认本地服务正在运行。':error.message
    };
    if(!message.value.trim())message.value=content;
  }finally{
    if(activeRequest===controller){
      clearInterval(clock);
      activeRequest=null;
      pending=false;
      progress=null;
      persist();
      inputState();
      render({fresh:true});
      if(!$('conversation').hidden && !$('previewDialog').open && matchMedia('(pointer:fine)').matches){
        message.focus({preventScroll:true});
      }
    }
  }
}

function suggest() {
  if(pending) return;
  if(!message.value.trim()) message.value=prompts[example++ % prompts.length];
  inputState();
  message.focus({preventScroll:true});
}

setupHome();
setupDesign(prompt=>{
  if(pending)return;
  navigate('#top');
  if(!message.value.trim()){
    message.value=prompt;
    message.select();
  }
  inputState();
  message.focus({preventScroll:true});
});
$('grill').onclick=()=>setMode(false);
$('direct').onclick=()=>setMode(true);
$('suggest').onclick=suggest;
$('tryExample').onclick=()=>{navigate('#top');suggest()};
$('restart').onclick=restart;
$('backToMenu').onclick=returnToMenu;
$('composer').onsubmit=e=>{e.preventDefault();sendMessage()};
$('stop').onclick=()=>activeRequest?.abort();
message.addEventListener('input',inputState);
message.addEventListener('keydown',e=>{
  if (e.key==='Enter' && !e.shiftKey && !e.isComposing && e.keyCode!==229) {
    e.preventDefault();
    sendMessage();
  }
});
$('home').addEventListener('click',e=>{
  const trigger=e.target.closest('[data-query]');
  if(trigger)sendMessage(trigger.dataset.query);
});
thread.addEventListener('click',async e=>{
  if(e.target.closest('[data-submit-revision]')){sendMessage();return}
  if(e.target.closest('[data-revise]')){
    message.placeholder='写下要修改的内容…';message.focus();return;
  }
  const copy=e.target.closest('[data-copy-brief]');
  if(copy){
    const text=turns.at(-1)?.response?.goal;
    if(!text)return;
    try{await navigator.clipboard.writeText(text);copy.textContent='已复制'}
    catch{
      const field=document.createElement('textarea');
      field.className='copy-brief';field.value=text;field.readOnly=true;
      copy.closest('article').append(field);field.select();copy.textContent='请手动复制';
    }
    return;
  }
  if(e.target.closest('[data-stop]')){activeRequest?.abort();return}
  if(e.target.closest('[data-retry],[data-local]')){
    if(message.value.trim()===turns.at(-1)?.content)message.value='';
    sendMessage(null,{retry:true,local:!!e.target.closest('[data-local]')});
    return;
  }
  const choice=e.target.closest('[data-choice]');
  if (!choice || pending) return;
  sendMessage(choice.dataset.choice);
});
addEventListener('hashchange',()=>{
  // Visible sections already scroll to their anchors natively.
  if ($('home').hidden || location.hash==='#chat') syncView();
});
try {
  const res=await fetch('/resources.json');
  if (!res.ok) throw new Error('目录加载失败');
  const library=await res.json();
  catalog=library.items;
  // On upgrade, a saved recommendation can contain examples now classified as references.
  const references=new Set(catalog.filter(item=>item.referenceKind).map(item=>item.id));
  for(const {response} of turns){
    if(!response?.matches||response.referenceKind)continue;
    const matches=response.matches.filter(match=>!references.has(match.id));
    if(matches.length===response.matches.length)continue;
    response.matches=matches;
    response.summary='已移除旧结果中未验证的动效和静态参考。重新检索可查看最新匹配。';
  }
  // Populate the shared preview index before restoring any saved result cards.
  setupResults(catalog);
  syncPicks=setupHandoff(catalog,()=>turns.at(-1)?.response);
  fillGallery(catalog,preview,previewLabel,library.ownIssues);
  if(!location.hash && turns.length) history.replaceState(null,'','#chat');
  syncView();
} catch (error) {
  console.error(error);
  const note=document.createElement('p');
  note.className='error-text';
  note.textContent='案例目录加载失败，请刷新页面。';
  $('composer').after(note);
  $('send').disabled=true;
}
