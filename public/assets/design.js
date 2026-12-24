import {icon,esc} from '/ui-kit.js';
import {tools} from '/design-tools.mjs';
import {toolDetails} from '/design-engine.mjs';
import {demos,example} from './tool-lab.js';
import {resultsHTML} from './results.js';
import {pickButton} from './handoff.js';

const $=id=>document.getElementById(id);
const stages={
  interaction:['动效交互','想做一个有记忆点的页面，帮我选合适的交互动效和工具。'],
  direction:['排版配色','为我的品牌官网选择设计工具，重点是排版、配色与视觉风格。'],
  foundation:['页面组件','给后台系统选一套基础组件和字体工具，兼顾表单与响应式布局。'],
  quality:['检查验收','为网站制定验收方案，覆盖无障碍、桌面和手机端的真实操作与截图。']
};
const external=(url,label)=>'<a class="link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' '+icon('ArrowUpRight')+'</a>';
const catalogLinks={
  lucide:['https://lucide.dev/icons/','图标全集'],fontsource:['https://fontsource.org/fonts','字体全集'],
  storybook:['https://storybook.js.org/showcase','组件展厅'],axe:['https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md','检查规则'],
  playwright:['https://playwright.dev/docs/intro','验收指南']
};
const effectTools=new Set(['magic','motion','shadcn','tailwind','recharts','dnd','embla','sonner']);
function catalogAction(t){
  const related=effectTools.has(t.id)||t.id==='lucide';
  const browse=related?'<button type="button" class="link" data-query="浏览全部 '+esc(t.id==='lucide'?'Lucide 图标':t.name)+'">'+(t.id==='lucide'?'动态图标':'浏览动效案例')+' '+icon('ArrowUpRight')+'</button>':'';
  const link=catalogLinks[t.id]?external(...catalogLinks[t.id]):'';
  return browse||link?'<div class="tool-sources">'+browse+link+'</div>':'';
}
function card(t,mode){
  const [title,hint]=demos[t.id];
  const use=mode==='home'?'<button type="button" class="use-one" data-example="'+t.id+'" aria-label="用 '+esc(t.name)+' 交给 Codex">用这个 '+icon('ArrowUpRight')+'</button>':mode==='result'?pickButton(t):'';
  return '<article class="tool-card">'+example(t)+'<div class="tool-title"><h3>'+esc(title)+'</h3>'+use+'</div>'+
    '<p>'+esc(hint)+'</p>'+(t.reason?'<p class="why">'+esc(t.reason)+'</p>':'')+
    (mode==='home'?catalogAction(t):'')+'<details class="tool-facts"><summary>'+esc(t.name)+icon('ChevronDown')+'</summary><p>'+esc(t.description)+'</p><p>'+esc(t.caution)+'</p>'+
    '<div>'+external(t.url,'官方仓库')+external(t.licenseUrl,t.license)+'</div></details></article>';
}
export function setupDesign(prefill){
  $('toolCount').textContent=tools.length+' 项设计工具';
  $('toolStages').innerHTML=Object.entries(stages).map(([id,[name]])=>
    '<button type="button" data-stage="'+id+'" aria-controls="toolIndex" aria-pressed="false">'+name+
    '<small>'+tools.filter(t=>t.group===id).length+'</small></button>').join('');
  let group;
  function show(key){
    if(group===key)return;
    group=key;
    for(const b of $('toolStages').children)b.setAttribute('aria-pressed',String(b.dataset.stage===key));
    $('toolIndex').innerHTML=tools.filter(t=>t.group===key).map(t=>card(t,'home')).join('');
  }
  $('toolStages').onclick=e=>{const b=e.target.closest('[data-stage]');if(b)show(b.dataset.stage)};
  show('interaction');
  $('startDesign').onclick=()=>prefill(stages[group][1]);
}

export function designHTML(response,active){
  const browse=response.mode==='browse';
  const matches=toolDetails(response.toolMatches||[]);
  const rows=matches.map(t=>card({...t,reason:browse?'':t.reason},active?'result':'history')).join('');
  const excluded=toolDetails(response.skipped||[]).map(t=>'<p>跳过 '+esc(t.name)+' · '+esc(t.reason)+'</p>').join('');
  const checks=browse||!response.checks?.length?'':'<details class="plan-checks"><summary>实现后怎么检查 '+icon('ChevronDown')+'</summary><ol>'+
    response.checks.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></details>';
  return '<section class="results plan">'+
    (matches.length?'<div class="result-top"><h2>'+(browse?'设计工具':'适合你的工具')+'</h2><div class="counts">'+matches.length+' 项 · 原创交互示例</div></div>':'')+
    '<p class="response-summary">'+esc(response.summary)+'</p>'+
    (excluded?'<div class="plan-note">'+excluded+'</div>':'')+
    (rows?'<div class="tool-grid">'+rows+'</div>':'')+
    (response.matches?.length?resultsHTML({...response,kind:'motion',mode:'related',summary:response.mode==='codex'?'Codex 根据你要做的交互选出了这些案例。':'按本次需求从动效目录中匹配。'},active):'')+
    checks+'</section>';
}
