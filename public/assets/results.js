import { icon, esc, licenses } from '/ui-kit.js';
import { types, referenceLabels } from '/resource-search.mjs';
import { previewCatalog as items, getPreviewMode, previewNote, installed, mountPreviews, disposePreviews, focusPreview, hasLiveComponent } from './preview.js';
import { updateScene } from './gallery.js';
import { sceneNames } from './scenes.js';
import { pickButton } from './handoff.js';

const $ = id => document.getElementById(id);
const dialog = $('previewDialog');
let sequence = [], current;
const sourceTitle=item=>item.original?.project?.toUpperCase()||item.source;
const local = item => installed(item.id);
const live = item => item.preview || item.study || local(item);
const labels={reference:'静态参考',pending:'待核验 · 仅看静帧',native:'官方组件 · 本机运行',clip:'官网演示视频',adapted:'官方组件实录',parameters:'官方参数对照',theme:'官网明暗对照',short:'官网静帧 · 需授权',film:'官网视频',reel:'官网实录',layout:'响应式实录',site:'官网实拍 · 放大试玩',still:'官网静态示例',manual:'官网实拍 · 需手动',shared:'官网合并示例',blocked:'原站受限',live:'原站交互',opening:'正在打开原站',offline:'官网实拍 · 离线',own:'本机原创',local:'本地官方组件',illustration:'原创示意',study:'同类示意',loading:'加载中',fallback:'加载失败 · 已切换示意',unavailable:'预览未加载'};
const badgeFor=(item,mode)=>item.referenceKind&&['reel','adapted'].includes(mode)?
  referenceLabels[item.referenceKind]:mode==='study'&&item.sharedStudy===1?'专项示意':labels[mode];
export const previewLabel = item => badgeFor(item,getPreviewMode(item.id));
export function materialDetails(item){
  const m=item.material;
  if(!m||item.guide)return '';
  const bars={突出:3,明显:2,轻微:1}[m.level]||0;
  const route=m.cssOnly?'可用纯 CSS':m.engine==='待核实'?m.stack:m.engine;
  const fields=[['触发',m.trigger],['示例技术栈',m.stack],['已知依赖',m.deps.join('、')||'待核实'],
    ['WebGL',m.webgl==null?'待核实':m.webgl?'使用':/示例实测|组件实测/.test(m.basis)?'实测未用':'未使用'],['预估开销',m.cost],
    ['移动端',m.mobile],['减弱动效',m.reduced],['技术依据',m.basis],['幅度依据',m.levelBasis],['默认预览',m.quality||'待评估']];
  return '<details class="material-info"><summary><span class="level-bars" data-level="'+bars+'" aria-hidden="true"><i></i><i></i><i></i></span>'+
    '<span>'+esc(item.referenceKind?'技术信息':'动效'+m.level)+'</span><span>'+esc(route)+'</span>'+icon('ChevronDown')+'</summary><dl>'+
    fields.map(([label,value])=>'<div><dt>'+label+'</dt><dd'+(label==='默认预览'?' data-quality':'')+'>'+esc(value)+'</dd></div>').join('')+
    '</dl></details>';
}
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
  return '<div class="insight"><p class="reason">'+esc((mode!=='codex'&&previewNote(item.id))||match.reason||item.description)+'</p>'+
    note+tradeoff+'</div><div class="type-tags">'+tags+'</div>';
}

function entry({ item, match, rank }, mode, active) {
  const available = live(item);
  const category = available ? previewLabel(item) : '官网文档';
  return (available?'<article class="result-card" data-depth-card><div class="card-plane">':'<article class="document-row">')+
    (available ? preview(item) : '')+'<div class="result-heading"><div class="result-source">'+
    '<span>'+String(rank).padStart(2,'0')+'　/　'+esc(sourceTitle(item))+(item.guide?' · 入门指南':'')+'</span><span data-kind>'+category+'</span></div>'+
    '<h3>'+(available?'<button type="button" data-expand="'+esc(item.id)+'">'+esc(item.name)+'</button>':
    '<a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">'+esc(item.name)+'</a>')+'</h3></div>'+
    '<div class="result-copy">'+details(item,match,mode)+materialDetails(item)+'</div>'+
    '<div class="card-footer">'+(active?pickButton(item):'')+official(item)+'</div>'+
    '<small class="case-note">'+(match.related&&mode==='codex'?'目录补充 · ':'')+
    esc(item.access||(item.original?'选用后可从原项目复用':item.preview ? licenses[item.sourceId]?.[0] : '授权请核对官网'))+'</small>'+
    (available?'</div>':'')+'</article>';
}

export function resultsHTML(response, active) {
  const { matches, summary, mode } = response;
  const rows = matches.map((match,i) => ({ item:items.get(match.id), match, rank:i+1 })).filter(r=>r.item);
  const onPage = rows.filter(r=>live(r.item));
  const docs = rows.filter(r=>!live(r.item));
  const browse = mode === 'browse';
  const canContinue = active && rows.length && (browse ? response.nextOffset < response.total : response.hasMore!==false);
  const heading = browse ? (referenceLabels[response.referenceKind]||'浏览目录') : !rows.length ? '没有符合条件的动效' : mode==='related'?'配套动效':mode==='local'?'本地匹配结果':'为你推荐';
  const solo=onPage.length===1&&!docs.length&&!browse;
  return '<section class="results'+(solo?' solo':'')+'">'+
    '<div class="result-top"><h2>'+heading+'</h2>'+
    (rows.length&&!solo ? '<div class="counts">'+previewCounts(onPage,docs.length)+'</div>' : '')+'</div>'+
    '<p class="response-summary">'+esc(summary)+'</p>'+
    (onPage.length ? '<div class="result-grid">'+onPage.map(r=>entry(r,mode,active)).join('')+'</div>' : '')+
    (docs.length ? '<div class="documents"><h3>官网文档 <small>'+docs.length+'</small></h3>'+
      docs.map(r=>entry(r,mode,active)).join('')+'</div>' : '')+
    (canContinue ? '<button class="outline more" type="button" data-choice="更多">下一批案例 '+icon('ArrowRight')+'</button>' : '')+
    (!rows.length ? '<a class="link" href="#explore">按分类继续浏览 '+icon('ArrowRight')+'</a>' : '')+
    '</section>';
}

function previewCounts(onPage,documents){
  const counts = ['本批 '+(onPage.length+documents)+' 个'];
  const installed=onPage.filter(r=>local(r.item)).length;
  const count=(...modes)=>onPage.filter(r=>modes.includes(getPreviewMode(r.item.id))).length;
  const components=count('native','local'),videos=count('clip','film'),recordings=count('reel','layout','shared','adapted'),themes=count('theme'),sites=count('site','still','manual','blocked','short');
  if(count('reference'))counts.push('静态参考 '+count('reference')+' 个');
  if(count('pending'))counts.push('待核验 '+count('pending')+' 个');
  if(components)counts.push('本机组件 '+components+' 个');
  if(videos)counts.push('官方视频 '+videos+' 个');
  if(recordings)counts.push('交互实录 '+recordings+' 个');
  if(count('parameters'))counts.push('参数对照 '+count('parameters')+' 个');
  if(themes)counts.push('明暗对照 '+themes+' 个');
  if(sites)counts.push('静态或需手动 '+sites+' 个');
  const own=onPage.filter(r=>r.item.original).length;
  if(own)counts.push('本机原创 '+own+' 个');
  if(onPage.length>installed+own)counts.push((onPage.length-installed-own)+' 个示意');
  if (documents) counts.push(documents+' 个官网文档');
  return counts.join('　/　');
}

function showCase(id,original=false,interactive=false) {
  const item = items.get(id);
  if (!item || !live(item)) return;
  current = id;
  disposePreviews(dialog);
  $('previewTitle').textContent = item.name;
  $('previewSource').textContent = sourceTitle(item) + '　/　加载中';
  $('switchPreview').hidden=!local(item)||item.referenceKind==='static';
  $('replayPreview').hidden=item.referenceKind==='static';
  $('switchPreview').textContent=original?'查看官方预览':'查看原创示意';
  $('expandedPreview').dataset.original=String(original);
  $('expandedPreview').dataset.interactive=String(interactive);
  $('tryComponent').hidden=original||!hasLiveComponent(id);
  $('tryComponent').textContent=interactive?'播放实录':'试用组件';
  $('previewHint').textContent='';
  $('previewDescription').textContent = ((!original&&!interactive&&previewNote(id))||item.description)+(item.access?' '+item.access+'。':'');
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
  document.addEventListener('previewsynced',({detail:changed})=>{
    const results=new Set();
    for(const host of document.querySelectorAll('[data-preview]')){
      const item=items.get(host.dataset.preview);
      if(!item||!changed.has(item.id))continue;
      const article=host.closest('article');
      const quality=article?.querySelector('[data-quality]');
      if(quality)quality.textContent=item.material.quality;
      const badge=article?.querySelector('[data-kind]');
      if(!host.dataset.mode){
        const title=previewLabel(item);
        host.setAttribute('aria-label',item.name+' '+title);
        if(badge)badge.textContent=title;
      }
      const result=host.closest('.results');
      if(result)results.add(result);
    }
    for(const result of results){
      const counts=result.querySelector('.result-top .counts');
      if(!counts)continue;
      const rows=[...result.querySelectorAll('.result-grid [data-preview]')].map(el=>({item:items.get(el.dataset.preview)}));
      if(rows.every(row=>row.item))counts.textContent=previewCounts(rows,result.querySelectorAll('.document-row').length);
    }
  });
  document.addEventListener('previewstate',e=>{
    const host=e.target,item=items.get(host.dataset.preview);
    if(!item)return;
    const mode=e.detail,title=badgeFor(item,mode)||'预览';
    host.setAttribute('aria-label',item.name+' '+title);
    const badge=host.closest('article')?.querySelector('[data-kind]');
    if(badge)badge.textContent=title;
    if(host!==$('expandedPreview'))return;
    $('previewSource').textContent=sourceTitle(item)+(item.guide?' · 入门指南':'')+'　/　'+title;
    $('previewHint').textContent=mode==='own'?'本机素材演示。选用后，Codex 可从原项目读取实现。':
      mode==='native'?'使用官方组件或库在本机运行。图片、数据和尺寸可能经过适配。':
      mode==='clip'?'官网发布的演示视频。可暂停、重播，点击「试玩原站」切换到交互版本。':
      mode==='adapted'?'使用官方代码在本机运行并录制。演示参数和画面尺寸经过适配。':
      mode==='parameters'?'依次展示官方组件不同参数下的静态外观。':
      mode==='reference'?'这是静态样式参考，悬停不会播放。可选用布局、配色和排版。':
      mode==='pending'?'还没有验证出对应的真实动效。这里仅展示静帧。':
      mode==='theme'?'实录展示官网明暗主题的外观差异。想体验组件本身，可点击「试玩原站」。':
      mode==='short'?'公开片段没有明显变化，当前展示官网静帧。请打开官方案例查看授权选项。':
      mode==='film'?'官网公开演示视频，已缓存到本机。可暂停、重播，或打开官方案例。':
      mode==='reel'&&hasLiveComponent(item.id)?'官网实录 · 可试用本机组件':
      mode==='reel'?'在官网实际操作录制。可暂停、重播，打开「官方案例」体验交互。':
      mode==='layout'?'在官网切换可用宽度，观察同一组件的布局变化。':
      mode==='shared'?'此案例与同组条目在官网共用演示，详见体验提示。':
      mode==='manual'?'尚未取得可靠的动态画面。可点击「试玩原站」自行操作。':
      mode==='blocked'?'原站演示暂不可用，打开官方案例查看详情。':
      mode==='site'?'先显示官网实拍。加载完成后可在这里操作。':
      mode==='opening'?'正在连接官网，等待时显示缓存画面。':
      mode==='live'?'现在可以操作原站演示。如果页面不完整，请返回缓存画面或打开官方案例。':
      mode==='offline'?'预览暂不可用，已保留缓存画面。可重试或打开官方案例。':
      mode==='still'?'官网当前示例以静态样式为主。可打开官方案例查看。':
      mode==='study'?studyHint(item):
      mode==='fallback'?'本地组件没有正常显示，已改用'+(item.study?'同类':'原创')+'示意。':
      mode==='local'?'本机运行，演示参数可能与官网不同。':mode==='illustration'?'原创交互示意，具体效果见官方案例。':'';
    if(mode==='fallback')$('switchPreview').textContent='重试加载组件';
    if(mode==='unavailable'){$('switchPreview').hidden=false;$('switchPreview').textContent='重试加载'}
  });
  $('switchPreview').onclick=()=>showCase(current,!['fallback','unavailable'].includes($('expandedPreview').dataset.mode)&&$('expandedPreview').dataset.original!=='true');
  $('tryComponent').onclick=()=>showCase(current,false,$('expandedPreview').dataset.interactive!=='true');
  $('replayPreview').onclick=()=>showCase(current,$('expandedPreview').dataset.original==='true',$('expandedPreview').dataset.interactive==='true');
  const params=new URLSearchParams(location.search);
  const requested=params.get('case');
  if (requested && items.has(requested)) showCase(requested,params.get('original')==='1');
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-expand]');
    if (!button) return;
    const group=button.closest('.collection,.result-grid');
    sequence = group?Array.from(group.querySelectorAll('[data-preview]')).filter(x=>!x.closest('[hidden]')).map(x=>x.dataset.preview):
      Array.from(button.closest('.taste-history')?.querySelectorAll('[data-expand]')||[button],x=>x.dataset.expand);
    showCase(button.dataset.expand);
  });
  dialog.addEventListener('keydown',e=>{
    if(e.composedPath()[0]?.closest?.('input,textarea,select,[contenteditable],[role=slider],[role=tab]') || e.metaKey || e.altKey || e.ctrlKey)return;
    if (e.key==='ArrowRight') stepCase(1);
    if (e.key==='ArrowLeft') stepCase(-1);
  });
  $('prevCase').onclick=()=>stepCase(-1);
  $('nextCase').onclick=()=>stepCase(1);
  $('backFromPreview').onclick=$('closePreview').onclick=()=>dialog.close();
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
