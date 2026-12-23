import { icon, esc, licenses } from '/ui-kit.js';
import { types } from '/resource-search.mjs';
import { previewCatalog as items, getPreviewMode, mountPreviews, disposePreviews } from './preview.js';
import { updateScene } from './gallery.js';

const $ = id => document.getElementById(id);
const dialog = $('previewDialog');
let sequence = [], current;
const local = item => getPreviewMode(item.id) === 'local';
const live = item => item.preview || local(item);
export const previewLabel = item => local(item) ? '本地官方组件' : '原创示意';

export function preview(item) {
  return '<div class="preview-wrap"><div class="live-preview" data-preview="'+esc(item.id)+
    '" role="group" aria-label="'+esc(item.name)+' '+previewLabel(item)+'"></div>'+
    '<button class="round expand-preview" type="button" data-expand="'+esc(item.id)+
    '" aria-label="放大 '+esc(item.name)+' 预览" title="放大预览">'+icon('Maximize2')+'</button></div>';
}

function official(item) {
  return '<a class="link" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer" '+
    'aria-label="查看 '+esc(item.name)+' 官方案例">官方案例 '+icon('ArrowUpRight')+'</a>';
}

function details(item, match, mode) {
  const note = mode !== 'codex' || !match.placement ? '' :
    '<p><b>适用位置</b>'+esc(match.placement)+'</p>';
  const tradeoff = !match.tradeoff || mode==='local' || mode==='quick' ? '' :
    '<p><b>注意</b>'+esc(match.tradeoff)+'</p>';
  const tags = item.types.slice(0,3).map(t=>esc(types[t]?.[0] || t)).join('　/　');
  return '<div class="insight"><p class="reason">'+esc(match.reason || item.description)+'</p>'+
    note+tradeoff+'</div><div class="type-tags">'+tags+'</div>';
}

function entry({ item, match, rank }, mode) {
  const available = live(item);
  const category = available ? previewLabel(item) : '官网文档';
  return '<article class="'+(available?'result-card':'document-row')+'">'+
    (available ? preview(item) : '')+'<div class="result-heading"><div class="result-source">'+
    '<span>'+String(rank).padStart(2,'0')+'　/　'+esc(item.source)+'</span><span>'+category+'</span></div>'+
    '<h3>'+(available?'<button type="button" data-expand="'+esc(item.id)+'">'+esc(item.name)+'</button>':
    '<a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">'+esc(item.name)+'</a>')+'</h3></div>'+
    '<div class="result-copy">'+details(item,match,mode)+'</div>'+
    '<div class="card-footer"><span>'+esc(item.preview ? licenses[item.sourceId]?.[0] : '授权请核对官网')+
    '</span>'+official(item)+'</div></article>';
}

export function resultsHTML(response, active) {
  const { matches, summary, mode } = response;
  const rows = matches.map((match,i) => ({ item:items.get(match.id), match, rank:i+1 })).filter(r=>r.item);
  const onPage = rows.filter(r=>live(r.item));
  const docs = rows.filter(r=>!live(r.item));
  const browse = mode === 'browse', quick = mode === 'quick';
  const canContinue = active && !quick && rows.length && (browse ? response.nextOffset < response.total : true);
  const heading = browse ? '浏览目录' : '为你推荐';
  const counts = ['本批 '+rows.length+' 个'];
  if (onPage.length) counts.push(onPage.length+' 个可预览');
  if (docs.length) counts.push(docs.length+' 个官网文档');
  return '<section class="results">'+
    '<div class="result-top"><h2>'+heading+'</h2>'+
    (rows.length ? '<div class="counts">'+counts.join('　/　')+'</div>' : '')+'</div>'+
    '<p class="response-summary">'+esc(summary)+'</p>'+
    (onPage.length ? '<div class="result-grid">'+onPage.map(r=>entry(r,mode)).join('')+'</div>' : '')+
    (docs.length ? '<div class="documents"><h3>官网文档 <small>'+docs.length+'</small></h3>'+
      docs.map(r=>entry(r,mode)).join('')+'</div>' : '')+
    (canContinue ? '<button class="outline more" type="button" data-choice="更多">下一批案例 '+icon('ArrowRight')+'</button>' : '')+
    (!rows.length ? '<a class="link" href="#explore">按分类继续浏览 '+icon('ArrowRight')+'</a>' : '')+
    '</section>';
}

function showCase(id) {
  const item = items.get(id);
  if (!item || !live(item)) return;
  current = id;
  disposePreviews(dialog);
  $('previewTitle').textContent = item.name;
  $('previewSource').textContent = item.source + '　/　' + previewLabel(item);
  $('previewDescription').textContent = item.description;
  $('previewLink').href = item.url;
  $('expandedPreview').dataset.preview = id;
  $('caseControls').hidden = sequence.length < 2;
  $('casePosition').textContent = (sequence.indexOf(id)+1)+' / '+sequence.length;
  if (!dialog.open) {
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
  const requested = new URLSearchParams(location.search).get('case');
  if (requested && items.has(requested)) showCase(requested);
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-expand]');
    if (!button) return;
    const group=button.closest('.collection,.result-grid');
    sequence = Array.from(group.querySelectorAll('[data-preview]'),x=>x.dataset.preview);
    showCase(button.dataset.expand);
  });
  dialog.addEventListener('keydown',e=>{
    if(e.target.closest('input,textarea,select,[contenteditable]') || e.metaKey || e.altKey || e.ctrlKey)return;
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
    delete $('expandedPreview').dataset.preview;
    const url=new URL(location.href);
    if(url.searchParams.has('case')){
      url.searchParams.delete('case');
      history.replaceState(null,'',url);
    }
    updateScene();
  });
}
