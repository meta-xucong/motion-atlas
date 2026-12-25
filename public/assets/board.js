import {esc,icon} from '/ui-kit.js';
import {tools} from '/design-tools.mjs';
import {preview,previewLabel,setupResults,materialDetails} from './results.js';
import {installed,mountPreviews,disposePreviews,previewCatalog} from './preview.js';
import {example} from './tool-lab.js';
import {pickButton,handoffBar,setupHandoff} from './handoff.js';

const $=id=>document.getElementById(id);
const key=location.hash.slice('#board/'.length);
const labels={interview:'梳理需求',confirm:'待确认',selecting:'筛选中',suggested:'已推荐',skipped:'沿用已有设计',review:'检索回看',selected:'已选用',applied:'已应用',verified:'已验收'};
const library=new Map(),toolIds=new Set(tools.map(t=>t.id));
const board=document.createElement('section');
board.id='board';
board.className='paper current';
board.innerHTML='<div class="board-lead"><div class="board-shell"><div class="board-nav">'+
  '<a class="brand" href="/" target="_blank" rel="noopener">'+document.querySelector('.brand svg').outerHTML+'<span>Motion Atlas</span></a>'+
  '<a href="/" target="_blank" rel="noopener">素材库 '+icon('ArrowUpRight')+'</a></div>'+
  '<div id="boardHeading"></div></div></div><div class="board-shell">'+
  '<div id="boardNotice" role="status"></div><div id="boardDetails"></div>'+
  '<div id="boardRows"></div><div id="boardControls"></div></div>';
$('workspace').append(board);
document.querySelectorAll('dialog [data-icon]').forEach(el=>{el.outerHTML=icon(el.dataset.icon)});
let current,answer,syncPicks,stamp,editing=false,filter='',timer,busy=false;
const status=$('boardNotice');
const time=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});

function heading(s){
  const link=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(s.sourceThread||'')?
    '<a href="codex://threads/'+s.sourceThread+'">'+(s.phase==='review'?'查看原对话':'回到对话')+icon('ArrowUpRight')+'</a>':'';
  const label=s.phase==='review'&&s.results?.length?'项目回看':labels[s.phase];
  return '<div class="board-context"><span>'+label+'</span>Codex　/　'+time.format(new Date(s.updatedAt))+link+'</div>'+
    '<h1>'+esc(s.title)+'</h1>'+(s.brief?'<p>'+esc(s.brief)+'</p>':'');
}
function details(s){
  return (s.decisions.length?'<dl>'+s.decisions.map(d=>'<div><dt>'+esc(d.label)+'</dt><dd>'+esc(d.value)+'</dd></div>').join('')+'</dl>':'')+
    (s.question?'<section class="board-question"><small>'+icon('Sparkles')+'在 Codex 中回答</small><h2>'+esc(s.question)+'</h2></section>':'')+
    (s.progress?'<p class="board-progress">'+icon('Layers')+esc(s.progress)+'</p>':'');
}
function card(row,n,delivered){
  const t=library.get(row.id);
  if(!t)return '<article class="board-card missing">'+esc(row.id)+' · 本机目录缺少此项</article>';
  const tool=toolIds.has(t.id),live=t.original||t.preview||t.study||installed(t.id),canPick=!!answer&&!delivered;
  const kind=tool?'工具示例':live?previewLabel(t):'官网文档';
  const title='<h3>'+(live&&!tool?'<button type="button" data-expand="'+esc(t.id)+'">'+esc(t.name)+'</button>':esc(t.name))+'</h3>';
  const visual=tool?example(t):live?preview(t):'';
  const place=row.placement||t.role||t.source;
  const label=row.status?'<span class="board-state" data-status="'+row.status+'">'+labels[row.status]+'</span>':'';
  const page=delivered&&/^http:\/\/127\.0\.0\.1:\d+\//.test(row.url||'')?row.url:null;
  const source=page?'<a class="board-source" target="_blank" rel="noopener noreferrer" href="'+esc(page)+'">体验页面'+icon('ArrowUpRight')+'</a>':
    t.url?'<a class="board-source" target="_blank" rel="noopener noreferrer" href="'+esc(t.url)+'">'+esc(t.source||'工具主页')+icon('ArrowUpRight')+'</a>':'本机原创';
  return '<article class="board-card" data-id="'+esc(t.id)+'" data-place="'+esc(row.placement)+'">'+
    '<div class="board-slot"><span>'+String(n+1).padStart(2,'0')+'</span><strong>'+esc(place)+'</strong>'+label+(delivered?source:'')+'</div>'+
    (delivered?title:'')+visual+
    '<div class="board-meta">'+(delivered?'':'<div class="board-source-row">'+source+'<small data-kind>'+esc(kind)+'</small></div>'+title)+
    (row.reason?'<p>'+esc(row.reason)+'</p>':'')+
    (!delivered?materialDetails(t):'')+
    '<div class="board-id"><code>'+esc(t.id)+'</code>'+(delivered?'<small data-kind>'+esc(kind)+'</small>':canPick?pickButton(t):'')+'</div></div></article>';
}
function group(title,rows,extra='',delivered=false){
  if(!rows.length)return '';
  return '<section class="board-section'+(delivered?' board-delivered':'')+'"><div class="board-group"><h2>'+title+' <small>'+rows.length+'</small></h2>'+extra+'</div>'+
    '<div class="result-grid">'+rows.map((row,n)=>card(row,n,delivered)).join('')+'</div></section>';
}
function showRows(s){
  const review=s.phase==='review',hasPicks=s.picks.length>0;
  const adjust=answer?'<button type="button" class="board-adjust">'+icon('ListFilter')+'<span></span></button>':'';
  const places=[...new Set(s.candidates.map(x=>x.placement))].filter(Boolean);
  const filterable=review&&places.length>1&&places.length<=6;
  const filters=filterable?'<div class="board-filters">'+['',...places].map(x=>'<button type="button" data-filter="'+esc(x)+'">'+esc(x||'全部')+'</button>').join('')+'</div>':'';
  const others=group(hasPicks?'其余候选':'检索候选',s.candidates,hasPicks?'':adjust+filters);
  const results=group('实际效果',s.results||[],'',true);
  return results+group('本次选用',s.picks,adjust)+((hasPicks||review&&results)&&others?
    '<details class="board-other"><summary>查看'+(review?'原对话检索的':'其余')+' '+s.candidates.length+' 个候选 '+icon('ChevronDown')+'</summary>'+others+'</details>':others)+
    (s.phase==='selecting'&&!hasPicks&&!s.candidates.length?'<p class="board-wait">'+icon('Aperture')+'等待 Codex 选材</p>':'');
}
function setFilter(value){
  filter=value;
  for(const b of board.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
  for(const el of board.querySelectorAll('.board-section:not(.board-delivered) [data-place]'))el.hidden=!!filter&&el.dataset.place!==filter;
}
function edit(on){
  editing=on;
  board.classList.toggle('editing',on);
  const label=board.querySelector('.board-adjust span');
  if(label)label.textContent=on?'取消调整':current.picks.length?'调整选材':'挑选案例';
  if(on){
    const other=board.querySelector('.board-other');
    if(other)other.open=true;
  }
  syncPicks(on?current.picks.map(x=>x.id):[]);
}
function render(s){
  const previous=current;
  current=s;
  document.title=s.title+' · Motion Atlas';
  $('boardHeading').innerHTML=heading(s);
  $('boardDetails').innerHTML=details(s);
  $('announcer').textContent=labels[s.phase]+'，'+(s.question||s.progress||'选用 '+s.picks.length+' 项');
  const rows=[...s.picks,...s.candidates];
  answer=s.ticket?{phase:'recommend',mode:'codex',matches:rows,ticket:s.ticket,goal:s.goal}:null;
  const oldRows=previous?[...previous.picks,...previous.candidates]:[];
  const sameRows=previous&&rows.length>0&&JSON.stringify(s.results)===JSON.stringify(previous.results)&&!!s.ticket===!!previous.ticket&&rows.length===oldRows.length&&rows.every((x,i)=>{
    const y=oldRows[i];
    return x.id===y.id&&!!x.status===!!y.status&&x.placement===y.placement&&x.reason===y.reason;
  });
  // Status changes should not restart a film, drop the scroll position, or clear edits.
  if(sameRows){
    for(const el of board.querySelectorAll('[data-status]')){
      const status=s.picks.find(r=>r.id===el.closest('article').dataset.id)?.status;
      if(status){el.dataset.status=status;el.textContent=labels[status]}
    }
    syncPicks([...board.querySelectorAll('[data-pick][aria-pressed="true"]')].map(el=>el.dataset.pick));
    return;
  }
  if($('previewDialog').open)$('previewDialog').close();
  disposePreviews($('boardRows'));
  $('boardRows').innerHTML=showRows(s);
  $('boardControls').innerHTML=answer?handoffBar(answer):'';
  setFilter('');
  edit(false);
  mountPreviews($('boardRows'));
}
board.addEventListener('click',e=>{
  if(e.target.closest('.board-adjust'))edit(!editing);
  const b=e.target.closest('[data-filter]');
  if(b)setFilter(b.dataset.filter);
  if(e.target.closest('[data-reconnect]'))poll();
});
async function poll(){
  clearTimeout(timer);
  if(busy)return;
  let closed=false;
  busy=true;
  try{
    const r=await fetch('/api/board',{headers:{'X-Motion-Board':key,...(stamp?{'If-None-Match':stamp}:{})},
      cache:'no-store',signal:AbortSignal.timeout(5500)});
    if(r.status===404||r.status===403){
      closed=true;
      for(const d of document.querySelectorAll('dialog[open]'))d.close();
      disposePreviews(board);
      for(const id of ['boardHeading','boardDetails','boardRows','boardControls'])$(id).replaceChildren();
      status.textContent='任务已切换，请打开 Codex 中最新的工作台链接。';
      return;
    }
    if(r.status===304){status.textContent='';return}
    if(!r.ok)throw Error('工作台暂时不可用');
    const data=await r.json();
    if(data.results?.length&&((current&&JSON.stringify(current.results)!==JSON.stringify(data.results))||data.results.some(x=>!library.has(x.id)))){
      // The project can finish and collect new originals while this tab stays open.
      const fresh=await fetch('/resources.json').then(response=>response.json());
      for(const item of fresh.items.filter(x=>x.original)){library.set(item.id,item);previewCatalog.set(item.id,item)}
    }
    if($('sendDialog').open){
      if($('closeSend').disabled)return;
      $('sendDialog').close();
      status.textContent='选材已更新，请重新核对。';
    }else status.textContent='';
    render(data);
    stamp=r.headers.get('etag');
  }catch{
    status.innerHTML='连接中断，正在重试 <button type="button" data-reconnect>重新连接</button>';
  }finally{
    busy=false;
    if(!closed)timer=setTimeout(poll,document.hidden?12000:1800);
  }
}
try{
  status.textContent='正在打开工作台…';
  const catalog=await fetch('/resources.json').then(r=>r.json()).then(x=>x.items);
  for(const item of [...catalog,...tools])library.set(item.id,item);
  setupResults(catalog);
  syncPicks=setupHandoff(catalog,()=>answer);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
  await poll();
}catch{
  status.innerHTML='目录暂时不可用。<a href="'+esc(location.href)+'">重新打开</a>';
}
