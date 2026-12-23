import { icon, esc } from './ui-kit.js';
import { mountPreviews, disposePreviews } from '/assets/preview.js';
import { setupHome, fillGallery, updateScene } from '/assets/gallery.js';
import { setupResults, resultsHTML, preview, previewLabel } from '/assets/results.js';

const $ = id => document.getElementById(id);
const message = $('message');
const thread = $('threadInner');
const prompts = [
  '为 AI 产品官网找一款克制、有科技感的首屏背景',
  '我在做摄影作品集，希望图片随滚动缓慢展开',
  '想让品牌标题像光一样逐字浮现，适合深色页面',
  '给电商商品卡片加一点跟随鼠标的交互，手机上也要好看'
];
let example = 0, direct = false;
const storageKey = 'motion-atlas-interview-v1';
let catalog = [], turns = [], pending = false, quickResult = null, activeRequest = null;
try {
  const stored = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
  if (Array.isArray(stored)) turns = stored.filter(t => t && ['user','assistant'].includes(t.role));
  if (turns.length) setMode(sessionStorage.getItem(storageKey+'-mode') === 'direct');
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

function answer(response, active) {
  const { summary, options, question, mode, phase } = response;
  const sources = { browse:'案例目录', quick:'本地初选', local:'本地匹配 · Codex 暂不可用', codex:'Codex' };
  const mark = '<div class="assistant-name">'+icon(phase==='ask'?'Sparkles':'ListFilter')+
    (sources[mode] || '选材助手')+'</div>';
  if (phase !== 'ask') return mark + resultsHTML(response,active);
  if (!active) return '<p class="history-question">'+esc(question)+'</p>';
  return mark+'<section class="question-panel"><h2>'+esc(question)+'</h2>'+
    (summary ? '<p class="understanding">'+esc(summary)+'</p>' : '')+
    '<div class="option-list">'+options.map((option,i)=>
      '<button type="button" data-choice="'+esc(option)+'"><small>0'+(i+1)+'</small><span>'+esc(option)+
      '</span>'+icon('ArrowUpRight')+'</button>').join('')+'</div>'+
    '<div class="question-footer"><p>选择一项，或在下方写下你的想法。</p>'+
    '<button class="link" type="button" data-choice="直接推荐">跳过提问 '+icon('ArrowRight')+'</button></div></section>';
}

function turnHTML(turn,active=false) {
  if (turn.role === 'user') return '<div class="brief"><span>你</span><p>'+esc(turn.content)+'</p></div>';
  if (!turn.response) return '<p class="error-text">'+esc(turn.content)+'</p>';
  return '<div class="reply">'+answer(turn.response,active)+'</div>';
}

// Keep the last exchange in focus. Previous grids are only mounted on demand.
function render({fresh=false}={}) {
  if ($('conversation').hidden) return;
  disposePreviews(thread);
  const last = turns.findLastIndex(t=>t.role==='user');
  const start = Math.max(0,last);
  const history = start ? '<details class="history"><summary>'+icon('ChevronDown')+'此前对话</summary><div></div></details>' : '';
  const now = turns.slice(start).map(t=>turnHTML(t,true)).join('');
  const progress = quickResult ? turnHTML({role:'assistant',response:quickResult}) :
    '<div class="thinking"><div role="status">'+icon('Sparkles')+'正在分析需求<span></span></div>'+
    '<a href="#gallery" class="link">先看精选动效 '+icon('ArrowRight')+'</a></div>';
  const current = quickResult || turns.at(-1)?.response;
  thread.classList.toggle('narrow',current?.phase!=='recommend');
  thread.innerHTML = history+'<div class="current">'+now+(pending ? progress : '')+'</div>';
  const older = thread.querySelector('.history');
  if (older) older.ontoggle=()=>{
    const body=older.querySelector('div');
    if (older.open) {
      body.innerHTML=turns.slice(0,start).map(t=>turnHTML(t)).join('');
      mountPreviews(body);
    } else { disposePreviews(body); body.replaceChildren() }
  };
  if (pending) message.placeholder='可以先写下想补充的内容…';
  else if (current?.phase==='ask') message.placeholder='输入你的回答，或填写选项序号…';
  else message.placeholder='补充偏好，或输入「更多」继续查看…';
  mountPreviews(thread);
  if(fresh) $('thread').scrollTop=0;
}

function inputState() {
  message.style.height='auto';
  message.style.height=Math.min(142,message.scrollHeight)+'px';
  $('send').disabled=pending || !catalog.length || !message.value.trim();
  $('suggest').disabled=pending || !!message.value.trim();
  $('suggest').hidden=!!message.value.trim() || pending || $('home').hidden;
  $('send').hidden=pending;
  $('stop').hidden=!pending;
  $('grill').disabled=$('direct').disabled=pending;
  $('composer').classList.toggle('waiting',pending);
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
  $('home').hidden=chat;
  $('conversation').hidden=!chat;
  const dock=$(chat?'chatDock':'homeDock');
  if(!dock.contains($('composer'))) dock.append($('composer'));
  if(chat){
    disposePreviews($('collection'));
    render({fresh:true});
  }else{
    disposePreviews(thread);
    thread.replaceChildren();
    mountPreviews($('collection'));
    message.placeholder='描述你的页面、风格或想要的动效…';
    const section=$(location.hash.slice(1));
    if (section && $('home').contains(section)) section.scrollIntoView({behavior:'instant'});
  }
  inputState();
  updateScene();
}

function navigate(hash) {
  if(location.hash!==hash) history.pushState(null,'',hash);
  syncView();
}

function restart() {
  activeRequest?.abort();
  activeRequest=null;
  pending=false;
  quickResult=null;
  turns=[];
  $('announcer').textContent='';
  persist();
  setMode(false);
  message.value='';
  navigate('#top');
  message.focus({preventScroll:true});
}

const post = (path, transcript, signal) => fetch(path,{
  method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({transcript}), signal
});

async function sendMessage(command) {
  const content=command || message.value.trim();
  if (!content || pending || !catalog.length) return;
  if (/^\/?(重新开始|重开|新对话)$/.test(content)) { restart(); return }
  const home=!$('home').hidden;
  if(home && !command) turns=[];
  const browsing=turns.at(-1)?.response?.mode==='browse';
  turns.push({role:'user',content});
  const conversation=transcript();
  const isBrowse=/浏览全部|查看全部|列出全部|全部案例|全部资源|所有案例|所有资源/.test(content);
  const fast=/直接推荐|直接给|不用问|跳过提问|马上推荐|先推荐|更多|下一批|再来|继续推荐|换一批/.test(content);
  // Keep a numeric answer at the start so both search and Grill can resolve the option.
  if(direct && !fast && !isBrowse) conversation.at(-1).content=content+' 直接推荐';
  const controller=activeRequest=new AbortController();
  quickResult=null;
  pending=true;
  $('announcer').textContent='';
  if (!command) message.value='';
  if (home) navigate('#chat');
  else {inputState();render({fresh:true})}
  if (!isBrowse && !(browsing && fast) && (fast || direct)) {
    post('/api/quick',conversation,controller.signal)
      .then(res=>res.ok?res.json():null).then(result=>{
        if(activeRequest===controller && pending && result?.phase==='recommend'){
          quickResult=result;
          render({fresh:true});
        }
      }).catch(()=>{});
  }
  try {
    const res=await post('/api/interview',conversation,controller.signal);
    const response=await res.json();
    if (activeRequest!==controller) return;
    if (!res.ok) throw new Error(response.error || '请求失败');
    turns.push({role:'assistant',response});
    $('announcer').textContent=response.phase==='ask'?response.question:'已展示 '+response.matches.length+' 个案例。';
    persist();
  } catch (error) {
    if(activeRequest!==controller) return;
    if(error.name==='AbortError') {
      turns.push({role:'assistant',content:'已停止分析。你可以继续调整需求。'});
      persist();
    } else {
      turns.pop();
      if (!message.value.trim()) message.value=content;
      turns.push({role:'assistant',content:'请求未完成，请重新发送。'+(error.message || '')});
    }
  } finally {
    if (activeRequest===controller) {
      activeRequest=null;
      quickResult=null;
      pending=false;
      inputState();
      render({fresh:true});
      if (!$('conversation').hidden && !$('previewDialog').open && matchMedia('(pointer:fine)').matches) {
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
$('grill').onclick=()=>setMode(false);
$('direct').onclick=()=>setMode(true);
$('suggest').onclick=suggest;
$('tryExample').onclick=()=>{navigate('#top');suggest()};
$('restart').onclick=restart;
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
thread.addEventListener('click',e=>{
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
  catalog=(await res.json()).items;
  // Populate the shared preview index before restoring any saved result cards.
  setupResults(catalog);
  fillGallery(catalog,preview,previewLabel);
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
