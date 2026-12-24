import { icon, esc, licenses } from '/ui-kit.js';
import { types } from '/resource-search.mjs';
import { previewCatalog as items, getPreviewMode, mountPreviews, disposePreviews, focusPreview } from './preview.js';
import { updateScene } from './gallery.js';
import { sceneNames } from './scenes.js';
import { pickButton } from './handoff.js';

const $ = id => document.getElementById(id);
const dialog = $('previewDialog');
let sequence = [], current;
const sourceTitle=item=>item.original?.project?.toUpperCase()||item.source;
const local = item => getPreviewMode(item.id) === 'local';
const live = item => item.preview || item.study || local(item);
const labels={own:'本机原创',local:'本地官方组件',illustration:'原创示意',study:'同类示意',loading:'加载中',fallback:'加载失败 · 已切换示意',unavailable:'预览未加载'};
const badgeFor=(item,mode)=>mode==='study'&&item.sharedStudy===1?'专项示意':labels[mode];
export const previewLabel = item => badgeFor(item,getPreviewMode(item.id));
function studyHint(item){
  const gesture=({
    drag:'拖动或滑动画面，观察位置变化。',depth:'滚动或拖动预览。',swipe:'在画面内滑动切换。',symbol:'移动指针查看图标反馈。',plot:'移动指针观察数据变化。',
    scroll:'上下滚动或拖动画面。',path:'移动指针或在画面上滑动。',slider:'拖动调节位置。',split:'左右拖动，对比两张图片。',
    toggle:'点击切换，移开后自动演示。',field:'自动演示输入和选项变化。',upload:'自动演示上传进度。',
    media:'自动轮播或展示交互过程。',grid:'移入卡片查看变化。',tilt:'移动指针查看不同角度。'
  })[item.study]||'';
  return gesture+(item.sharedStudy>1?'这 '+item.sharedStudy+' 个案例共用「'+sceneNames[item.study]+'」示意。':'原创绘制，展示主要动作。')+'原版细节见官方案例。';
}

export function preview(item) {
  return '<div class="preview-wrap"><div class="live-preview" data-preview="'+esc(item.id)+
    '" role="group" aria-label="'+esc(item.name)+' '+previewLabel(item)+'"></div>'+
    '<button class="round expand-preview" type="button" data-expand="'+esc(item.id)+
    '" aria-label="放大 '+esc(item.name)+' 预览" title="放大预览">'+icon('Maximize2')+'</button></div>';
}

function official(item) {
  if(item.original)return '<button class="link" type="button" data-expand="'+esc(item.id)+'">放大预览 '+icon('Maximize2')+'</button>';
  return '<a class="link" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer" '+
    'aria-label="查看 '+esc(item.name)+' 官方案例">官方案例 '+icon('ArrowUpRight')+'</a>';
}

function details(item, match, mode) {
  const note = mode !== 'codex' || !match.placement ? '' :
    '<p><b>适用位置</b>'+esc(match.placement)+'</p>';
  const tradeoff = !match.tradeoff || mode==='local' ? '' :
    '<p><b>注意</b>'+esc(match.tradeoff)+'</p>';
  const tags = item.types.slice(0,3).map(t=>esc(types[t]?.[0] || t)).join('　/　');
  return '<div class="insight"><p class="reason">'+esc(match.reason || item.description)+'</p>'+
    note+tradeoff+'</div><div class="type-tags">'+tags+'</div>';
}

function entry({ item, match, rank }, mode, active) {
  const available = live(item);
  const category = available ? previewLabel(item) : '官网文档';
  return '<article class="'+(available?'result-card':'document-row')+'">'+
    (available ? preview(item) : '')+'<div class="result-heading"><div class="result-source">'+
    '<span>'+String(rank).padStart(2,'0')+'　/　'+esc(sourceTitle(item))+(item.guide?' · 入门指南':'')+'</span><span data-kind>'+category+'</span></div>'+
    '<h3>'+(available?'<button type="button" data-expand="'+esc(item.id)+'">'+esc(item.name)+'</button>':
    '<a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">'+esc(item.name)+'</a>')+'</h3></div>'+
    '<div class="result-copy">'+details(item,match,mode)+'</div>'+
    '<div class="card-footer">'+(active?pickButton(item):'')+official(item)+'</div>'+
    '<small class="case-note">'+(match.related&&mode==='codex'?'目录补充 · ':'')+
    esc(item.access||(item.original?'选用后可从原项目复用':item.preview ? licenses[item.sourceId]?.[0] : '授权请核对官网'))+'</small></article>';
}

export function resultsHTML(response, active) {
  const { matches, summary, mode } = response;
  const rows = matches.map((match,i) => ({ item:items.get(match.id), match, rank:i+1 })).filter(r=>r.item);
  const onPage = rows.filter(r=>live(r.item));
  const docs = rows.filter(r=>!live(r.item));
  const browse = mode === 'browse';
  const canContinue = active && rows.length && (browse ? response.nextOffset < response.total : response.hasMore!==false);
  const heading = browse ? '浏览目录' : !rows.length ? '没有更多匹配' : mode==='related'?'配套动效':mode==='local'?'本地匹配结果':'为你推荐';
  const counts = ['本批 '+rows.length+' 个'];
  const installed=onPage.filter(r=>local(r.item)).length;
  if (installed) counts.push('本地已安装 '+installed+' 个');
  const own=onPage.filter(r=>r.item.original).length;
  if(own)counts.push('本机原创 '+own+' 个');
  if(onPage.length>installed+own)counts.push((onPage.length-installed-own)+' 个示意');
  if (docs.length) counts.push(docs.length+' 个官网文档');
  return '<section class="results">'+
    '<div class="result-top"><h2>'+heading+'</h2>'+
    (rows.length ? '<div class="counts">'+counts.join('　/　')+'</div>' : '')+'</div>'+
    '<p class="response-summary">'+esc(summary)+'</p>'+
    (onPage.length ? '<div class="result-grid">'+onPage.map(r=>entry(r,mode,active)).join('')+'</div>' : '')+
    (docs.length ? '<div class="documents"><h3>官网文档 <small>'+docs.length+'</small></h3>'+
      docs.map(r=>entry(r,mode,active)).join('')+'</div>' : '')+
    (canContinue ? '<button class="outline more" type="button" data-choice="更多">下一批案例 '+icon('ArrowRight')+'</button>' : '')+
    (!rows.length ? '<a class="link" href="#explore">按分类继续浏览 '+icon('ArrowRight')+'</a>' : '')+
    '</section>';
}

function showCase(id,original=false) {
  const item = items.get(id);
  if (!item || !live(item)) return;
  current = id;
  disposePreviews(dialog);
  $('previewTitle').textContent = item.name;
  $('previewSource').textContent = sourceTitle(item) + '　/　加载中';
  $('switchPreview').hidden=!local(item);
  $('switchPreview').textContent=original?'查看本地组件':'查看原创示意';
  $('expandedPreview').dataset.original=String(original);
  $('previewHint').textContent='';
  $('previewDescription').textContent = item.description+(item.access?' '+item.access+'。':'');
  const variants=Object.entries(item.variants||{});
  $('caseVariants').hidden=!variants.length;
  $('caseVariants').innerHTML=variants.map(([name,url])=>'<a class="link" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name)+' ↗</a>').join('　');
  $('previewLink').hidden=!!item.original;
  $('previewLink').href = item.url;
  $('expandedPreview').dataset.preview = id;
  $('caseControls').hidden = sequence.length < 2;
  $('casePosition').textContent = (sequence.indexOf(id)+1)+' / '+sequence.length;
  if (!dialog.open) {
    focusPreview($('expandedPreview'));
    dialog.showModal();
    updateScene();
  }
  mountPreviews(dialog);
}

function stepCase(delta) {
  if (sequence.length > 1) showCase(sequence[(sequence.indexOf(current)+delta+sequence.length)%sequence.length]);
}

export function setupResults(catalog) {
  for (const item of catalog) items.set(item.id,item);
  document.addEventListener('previewstate',e=>{
    const host=e.target,item=items.get(host.dataset.preview);
    if(!item)return;
    const mode=e.detail,title=badgeFor(item,mode);
    host.setAttribute('aria-label',item.name+' '+title);
    const badge=host.closest('article')?.querySelector('[data-kind]');
    if(badge)badge.textContent=title;
    if(host!==$('expandedPreview'))return;
    $('previewSource').textContent=sourceTitle(item)+(item.guide?' · 入门指南':'')+'　/　'+title;
    $('previewHint').textContent=mode==='own'?'本机素材演示。选用后，Codex 可从原项目读取实现。':
      mode==='study'?studyHint(item):
      mode==='fallback'?'本地组件没有正常显示，已改用'+(item.study?'同类':'原创')+'示意。':
      mode==='local'?'本机运行，演示参数可能与官网不同。':mode==='illustration'?'原创交互示意，具体效果见官方案例。':'';
    if(mode==='fallback')$('switchPreview').textContent='重试加载组件';
    if(mode==='unavailable'){$('switchPreview').hidden=false;$('switchPreview').textContent='重试加载'}
  });
  $('switchPreview').onclick=()=>showCase(current,$('expandedPreview').dataset.mode==='local');
  $('replayPreview').onclick=()=>showCase(current,$('expandedPreview').dataset.original==='true');
  const params=new URLSearchParams(location.search);
  const requested=params.get('case');
  if (requested && items.has(requested)) showCase(requested,params.get('original')==='1');
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-expand]');
    if (!button) return;
    const group=button.closest('.collection,.result-grid');
    sequence = Array.from(group.querySelectorAll('[data-preview]'),x=>x.dataset.preview);
    showCase(button.dataset.expand);
  });
  dialog.addEventListener('keydown',e=>{
    if(e.composedPath()[0]?.closest?.('input,textarea,select,[contenteditable],[role=slider],[role=tab]') || e.metaKey || e.altKey || e.ctrlKey)return;
    if (e.key==='ArrowRight') stepCase(1);
    if (e.key==='ArrowLeft') stepCase(-1);
  });
  $('prevCase').onclick=()=>stepCase(-1);
  $('nextCase').onclick=()=>stepCase(1);
  $('closePreview').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target===dialog) {
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom)dialog.close();
    }
  });
  dialog.addEventListener('close',()=>{
    disposePreviews(dialog);
    focusPreview(null);
    delete $('expandedPreview').dataset.preview;
    const url=new URL(location.href);
    if(url.searchParams.has('case')){
      url.searchParams.delete('case');
      url.searchParams.delete('original');
      history.replaceState(null,'',url);
    }
    updateScene();
  });
}
