import {icon,esc} from '/ui-kit.js';
import {amplitudeLevels} from '/resource-search.mjs';
import {tools} from '/design-tools.mjs';
import {disposePreviews,focusPreview,installed,mountPreviews} from './preview.js';
import {demos,example as toolExample} from './tool-lab.js';
import {updateScene} from './gallery.js';

const $=id=>document.getElementById(id);
const entries=r=>[...(r?.toolMatches||[]),...(r?.matches||[])];
export function pickButton(item){
  return '<button type="button" class="use-one" data-pick="'+esc(item.id)+'" aria-pressed="false" aria-label="选用 '+esc(item.name)+'">'+icon('Plus')+'选用</button>';
}
export function handoffBar(response){
  const count=entries(response).length;
  if(!count||response.phase!=='recommend')return '';
  return '<div class="send-strip"><span data-scope>已选 0 项</span>'+
    '<button type="button" class="to-codex" data-open-list>交给 Codex '+icon('ArrowUpRight')+'</button></div>';
}
async function post(path,body){
  const r=await fetch('/api/handoff/'+path,{method:'POST',body:JSON.stringify(body),
    headers:{'Content-Type':'application/json','X-Motion-Atlas':'selection'},signal:AbortSignal.timeout(28000)});
  const data=await r.json();
  if(!r.ok)throw Object.assign(new Error(data.error),{status:r.status});
  return data;
}
// A single player lives in the top layer so the scrolling list never crops it.
function setupPeek(dialog,list,index){
  const panel=$('candidatePreview'),stage=$('peekStage'),kind=panel.querySelector('[data-kind]');
  let active,pinned=false,showTimer,hideTimer;
  function cancel(){clearTimeout(showTimer);clearTimeout(hideTimer)}
  function hide(restore=false){
    cancel();
    if(!active)return;
    const trigger=active.querySelector('[data-peek]');
    active=null;pinned=false;
    trigger.setAttribute('aria-expanded','false');
    disposePreviews(stage);
    stage.replaceChildren();
    panel.hidePopover?.();
    panel.hidden=true;
    if(dialog.open)focusPreview(dialog);
    if(restore)trigger.focus({preventScroll:true});
  }
  function position(){
    if(!active)return;
    const rect=active.getBoundingClientRect(),box=dialog.getBoundingClientRect();
    const {width,height}=panel.getBoundingClientRect(),gap=12;
    let x=box.right+gap,y=(rect.top+rect.bottom-height)/2;
    if(x+width+gap>innerWidth){
      // Keep every name accessible when comparing candidates in the Codex side pane.
      const bounds=list.getBoundingClientRect(),space=height+2*gap;
      x=(innerWidth-width)/2;
      if(bounds.top>=space)y=bounds.top-height-gap;
      else if(innerHeight-bounds.bottom>=space)y=bounds.bottom+gap;
      else y=rect.top>innerHeight-rect.bottom?rect.top-height-gap:rect.bottom+gap;
    }
    panel.style.left=Math.round(x)+'px';
    panel.style.top=Math.round(Math.max(gap,Math.min(y,innerHeight-height-gap)))+'px';
  }
  function show(row,pin=false){
    cancel();
    if(!dialog.open||row.hidden||!row.isConnected)return;
    if(active===row){pinned=pin||pinned;return}
    hide();
    const item=index.get(row.dataset.candidate);
    active=row;pinned=pin;
    row.querySelector('[data-peek]').setAttribute('aria-expanded','true');
    $('peekName').textContent=item.name;
    if(Object.hasOwn(demos,item.id)){
      kind.textContent='设计工具 · 交互示例';
      stage.innerHTML=toolExample(item);
    }else if(item.preview||item.study||item.original||installed(item.id)){
      kind.textContent='加载中';
      stage.innerHTML='<div class="preview-wrap"><div class="live-preview" role="group" data-preview="'+esc(item.id)+'"></div></div>';
    }else{
      kind.textContent='官方文档 · 无可播放示例';
      stage.textContent=item.description||item.name;
    }
    panel.hidden=false;
    panel.showPopover?.();
    position();
    const host=stage.querySelector('[data-preview]');
    if(host){focusPreview(host);mountPreviews(stage)}
  }
  function leave(){
    cancel();
    if(!pinned)hideTimer=setTimeout(()=>hide(),220);
  }
  list.onpointerover=e=>{
    const row=e.target.closest('[data-candidate]');
    if(!row||pinned||e.pointerType==='touch'||row.contains(e.relatedTarget))return;
    cancel();
    showTimer=setTimeout(()=>show(row),110);
  };
  list.onpointerout=e=>{
    const row=e.target.closest('[data-candidate]');
    if(row&&!row.contains(e.relatedTarget))leave();
  };
  panel.onpointerenter=cancel;
  panel.onpointerleave=leave;
  list.addEventListener('focusin',e=>{
    if(!pinned&&e.target.matches('input:focus-visible'))show(e.target.closest('[data-candidate]'));
  });
  dialog.addEventListener('focusin',e=>{
    if(!panel.contains(e.target)&&!list.contains(e.target))hide();
  });
  dialog.addEventListener('pointerdown',e=>{
    if(!panel.contains(e.target)&&!e.target.closest('[data-peek]'))hide();
  });
  list.onclick=e=>{
    const trigger=e.target.closest('[data-peek]');
    if(!trigger)return;
    const row=trigger.closest('[data-candidate]');
    if(pinned&&active===row)hide();else show(row,true);
  };
  $('closePeek').onclick=()=>hide(true);
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&active){e.preventDefault();e.stopPropagation();hide(panel.contains(document.activeElement))}
  });
  list.onscroll=dialog.onscroll=()=>hide();
  addEventListener('resize',position);
  return hide;
}
export function setupHandoff(catalog,getAnswer){
  const dialog=$('sendDialog'),form=$('sendBody'),info=$('sendInfo'),send=$('confirmSend'),copy=$('copyList');
  const index=new Map([...tools,...catalog].map(t=>[t.id,t]));
  const marks=new Set(),goals=new WeakMap(),list=$('sendList'),goalInput=$('sendGoal');
  const manual=$('manualSend'),state=$('sendStatus'),original=$('fullMessage'),toggle=$('toggleMessage');
  const preference='motion-atlas-handoff-mode';
  const mode=()=>manual.checked?'fill':'send';
  try{manual.checked=localStorage.getItem(preference)!=='send'}catch{}
  const hidePeek=setupPeek(dialog,list,index);
  const memory=setupMemory(index);
  const views=new Map(),zoomed=new Set();
  function recordChoice(id,chosen){
    const item=index.get(id);
    if(item?.sourceId&&!item.referenceKind&&!item.guide&&current?.ticket)memory.save(current.ticket,id,chosen);
  }
  document.addEventListener('previewstate',event=>{
    const el=event.target,id=el.dataset.preview,mode=event.detail;
    if(!id||!index.has(id)||mode==='loading'||mode==='opening')return;
    // An explicit expanded view takes priority over a background card remount.
    const detail=el.id==='expandedPreview',peek=!!el.closest('#peekStage');
    if(!detail&&(zoomed.has(id)||!peek&&!el.closest('.current')))return;
    if(detail)zoomed.add(id);
    if(views.get(id)===mode)return;
    views.set(id,mode);
    if(dialog.open&&!busy&&selected().includes(id)&&(peek||detail))refresh(120);
  });
  let current,source,draft,timer,generation=0,busy=false,editing=false,defaultGoal,goalOwner;
  const renderMarks=()=>{
    const scope=document.querySelector('.current .send-strip');
    if(!scope)return;
    scope.querySelector('[data-scope]').textContent='已选 '+marks.size+' 项';
    for(const b of document.querySelectorAll('.current [data-pick]')){
      const chosen=marks.has(b.dataset.pick);
      b.setAttribute('aria-pressed',String(chosen));
      b.innerHTML=icon(chosen?'Check':'Plus')+(chosen?'已选':'选用');
    }
  };
  const selected=()=>[...list.querySelectorAll('input:checked')].map(x=>x.value);
  function renderList(){
    hidePeek();
    const n=selected().length,total=list.children.length;
    if(!n)editing=true;
    $('chosenCount').textContent=n?'已选 '+n+' 项':'选择素材';
    $('changeScope').hidden=!n||total===1;
    $('changeScope').textContent=editing?'只看已选':'修改选择';
    form.querySelector('[data-select-all]').hidden=!editing||n===total||total===1;
    form.querySelector('[data-clear]').hidden=!n||total===1;
    for(const row of list.children)row.hidden=!editing&&!row.querySelector('input').checked;
  }
  function expandOriginal(expand){
    original.hidden=!expand;
    toggle.setAttribute('aria-expanded',String(expand));
    toggle.textContent=expand?'收起原文':'查看原文';
    if(expand)dialog.scrollTop=dialog.scrollHeight;
  }
  toggle.onclick=()=>expandOriginal(original.hidden);
  function ready(data){
    draft=data;
    const t=data.target;
    info.textContent=t?t.project+' / '+t.name:'未连接 Codex';
    info.title=t?info.textContent+' · '+t.suffix:'';
    $('sendDetail').textContent=data.message;
    copy.disabled=toggle.disabled=false;
    manual.disabled=!data.key;
    manual.parentElement.hidden=!data.key;
    send.disabled=!!data.key&&data.mode!==mode();
    if(!data.key)send.textContent='复制原文';
  }
  function refresh(delay=0){
    clearTimeout(timer);
    const version=++generation,ids=selected(),action=mode();
    draft=null;
    copy.disabled=send.disabled=toggle.disabled=true;
    manual.disabled=false;
    manual.parentElement.hidden=false;
    $('sendDetail').textContent='';
    state.textContent='';
    send.textContent=manual.checked?'填入聊天框':'直接发送';
    if(!ids.length&&source.phase!=='confirmed'){expandOriginal(false);info.textContent=info.title='';return}
    const goal=goalInput.value.trim()||defaultGoal;
    if(!info.textContent)info.textContent='连接中…';
    timer=setTimeout(async()=>{
      try{
        const shown=Object.fromEntries(ids.filter(id=>views.has(id)).map(id=>[id,views.get(id)]));
        const data=await post('prepare',{ticket:source.ticket,example:source.example,ids,goal,mode:action,views:shown});
        if(!dialog.open||version!==generation)return;
        ready(data);
      }catch(e){
        if(!dialog.open||version!==generation)return;
        if(source.phase==='confirmed'){
          if(e.status===409){
            info.textContent='需求单已更新或过期，请重新确认';
            manual.parentElement.hidden=true;
            return;
          }
          ready({message:'请用 $motion-atlas 接续已确认的需求，仅处理以下需求单范围内的任务。\n'+source.goal});
          info.textContent='请复制到 Codex';return;
        }
        ready({message:['请用 $motion-atlas 实现以下需求，只从本清单选用，不重新搜索。',goal,
          ...ids.map(id=>{const t=index.get(id);return id+' · '+t.name+' '+(t.original?'本机原创，在 Skill 目录运行 node scripts/originals.mjs --show '+id+' 定位实现。':t.url)}),
          '实现后实测桌面与手机并附截图。'].join('\n')});
        info.textContent=e.message?.split('。')[0]||'未连接 Codex';
      }
    },delay);
  }
  function open(example){
    const t=index.get(example);
    source=t?{example}:getAnswer();
    const items=(t?[t]:entries(source).map(m=>index.get(m.id))).filter(Boolean);
    const confirmed=source.phase==='confirmed';
    if(!items.length&&!confirmed)return;
    list.hidden=form.querySelector('.list-meta').hidden=confirmed;
    goalInput.readOnly=confirmed;
    dialog.classList.toggle('brief-handoff',confirmed);
    goalOwner=t||source;
    defaultGoal=t?'将「'+t.name+'」用于当前页面的'+t.role+'，沿用原有风格。':
      (source.mode!=='browse'&&source.goal)||'应用到当前页面，沿用项目风格。';
    goalInput.value=goals.get(goalOwner)??defaultGoal;
    goalInput.placeholder=defaultGoal;
    // The batch is available for editing, but only explicit picks enter a draft.
    editing=!t&&!marks.size;
    list.innerHTML=items.map(item=>'<div class="candidate" data-candidate="'+esc(item.id)+'">'+
      '<label><input type="checkbox" value="'+esc(item.id)+'" '+(t||marks.has(item.id)?'checked':'')+'>'+
      '<span><b>'+esc(item.name)+'</b><small>'+esc(item.source||item.role)+'</small></span></label>'+
      '<button type="button" data-peek aria-controls="candidatePreview" aria-expanded="false" aria-label="预览 '+esc(item.name)+'">'+icon('Maximize2')+'预览</button></div>').join('');
    renderList();
    form.disabled=false;send.hidden=false;
    info.textContent=info.title='';
    expandOriginal(false);
    dialog.showModal();dialog.scrollTop=0;list.scrollTop=0;focusPreview(dialog);updateScene();refresh();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-pick],[data-example],[data-open-list]');
    if(!b||busy)return;
    if(b.dataset.example)return open(b.dataset.example);
    const answer=getAnswer();
    if(!answer||!['recommend','confirmed'].includes(answer.phase))return;
    if(current!==answer){current=answer;marks.clear()}
    if(b.hasAttribute('data-open-list'))return open();
    const id=b.dataset.pick;
    if(!entries(current).some(t=>t.id===id))return;
    if(marks.has(id))marks.delete(id);else marks.add(id);
    recordChoice(id,marks.has(id));
    renderMarks();
  });
  function syncList(){
    if(source===current){
      marks.clear();
      for(const id of selected())marks.add(id);
      renderMarks();
    }
    renderList();
    refresh();
  }
  goalInput.oninput=()=>{
    goals.set(goalOwner,goalInput.value);
    refresh(320);
  };
  list.onchange=e=>{
    if(!e.target.matches('input[type=checkbox]'))return;
    if(source===current)recordChoice(e.target.value,e.target.checked);
    syncList();
  };
  $('changeScope').onclick=()=>{
    editing=!editing;
    renderList();
    list.scrollTop=0;
  };
  form.onclick=e=>{
    if(!e.target.matches('[data-clear],[data-select-all]'))return;
    const chooseAll=e.target.hasAttribute('data-select-all');
    for(const box of list.querySelectorAll('input')){
      // Selecting a whole page isn't an individual preference. Clearing it
      // should still undo this receipt's explicit manual picks.
      if(!chooseAll&&box.checked&&source===current)recordChoice(box.value,false);
      box.checked=chooseAll;
    }
    syncList();
  };
  manual.onchange=()=>{
    try{localStorage.setItem(preference,mode())}catch{}
    refresh();
  };
  async function copyText(message){
    let timeout;
    try{
      await Promise.race([
        navigator.clipboard.writeText(message),
        new Promise((_,reject)=>{timeout=setTimeout(reject,3500)})
      ]);
      return true;
    }catch{return false}finally{clearTimeout(timeout)}
  }
  function selectText(){
    expandOriginal(true);
    const range=document.createRange();
    range.selectNodeContents($('sendDetail'));
    const selection=window.getSelection();
    selection.removeAllRanges();selection.addRange(range);
    state.textContent='请手动复制';
  }
  copy.onclick=async()=>{
    if(!draft||busy)return;
    const current=draft;
    const copied=await copyText(current.message);
    if(current!==draft||!dialog.open)return;
    if(copied)state.textContent='已复制';else selectText();
  };
  send.onclick=async()=>{
    if(busy||!draft)return;
    if(!draft.key)return copy.onclick();
    if(draft.mode!==mode())return refresh();
    hidePeek();
    const action=draft.mode,fill=action==='fill';
    busy=true;send.disabled=manual.disabled=form.disabled=copy.disabled=$('closeSend').disabled=true;
    state.textContent='';
    send.textContent=fill?'打开中…':'发送中…';
    // Copy within the click gesture. Launching Codex may move focus off the page.
    const backup=fill?copyText(draft.message):null;
    let opened=false,queued=false;
    try{
      const result=await post(action,{key:draft.key});
      if(fill)opened=result.opened===true;
      else{
        queued=result.queued===true;
        if(result.warning)state.textContent='请在 Codex 查看';
      }
    }catch(e){
      if(!fill&&e.message?.includes('过期'))state.textContent='草稿已过期';
    }
    if(fill){
      const copied=await backup;
      send.textContent=opened?'已打开 Codex':'未打开 Codex';
      if(copied)state.textContent=opened?'原文已复制':'已复制，可粘贴';
      else if(!opened)selectText();
    }else send.textContent=queued?'已入队':'未确认发送';
    busy=false;
    form.disabled=manual.disabled=queued;
    copy.disabled=$('closeSend').disabled=false;
  };
  $('closeSend').onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  dialog.onclose=()=>{generation++;clearTimeout(timer);draft=null;hidePeek();focusPreview(null);updateScene()};
  return initial=>{
    if(current!==getAnswer()||Array.isArray(initial)){
      if(current?.ticket!==getAnswer()?.ticket){views.clear();zoomed.clear()}
      current=getAnswer();marks.clear();
      for(const id of initial||[])if(entries(current).some(item=>item.id===id))marks.add(id);
    }
    renderMarks();
  };
}

function setupMemory(index){
  const button=document.createElement('button');
  button.type='button';button.id='tasteButton';button.title='选材偏好';
  button.setAttribute('aria-label','选材偏好');button.setAttribute('aria-haspopup','dialog');
  button.innerHTML=icon('Heart');
  const anchor=document.querySelector('.board-nav a:last-child')||$('suggest');
  anchor.before(button);
  const dialog=document.createElement('dialog');
  dialog.id='tasteDialog';dialog.className='paper';dialog.setAttribute('aria-labelledby','tasteTitle');
  dialog.innerHTML='<header><h2 id="tasteTitle">选材偏好</h2><button type="button" class="round" aria-label="关闭选材偏好">'+icon('X')+'</button></header>'+
    '<label class="taste-toggle">记住我的选材<input type="checkbox" role="switch" disabled></label>'+
    '<fieldset disabled><legend>优先推荐</legend><div class="taste-levels">'+['自动',...amplitudeLevels].map((level,i)=>
      '<button type="button" aria-pressed="false" data-level="'+level+'">'+
      (i?'<span class="level-bars" data-level="'+i+'" aria-hidden="true"><i></i><i></i><i></i></span>':'')+level+'</button>').join('')+
    '</div><div class="taste-patterns" hidden></div><label>本机保留<select aria-label="本机保留数量">'+[80,200,500].map(n=>'<option value="'+n+'">最近 '+n+' 项</option>').join('')+'</select></label></fieldset>'+
    '<div class="taste-summary"><span role="status" aria-live="polite"></span><button type="button" data-clear-taste disabled>清空记录</button></div>'+
    '<div class="taste-history" hidden></div>';
  document.body.append(dialog);
  const enabled=dialog.querySelector('input'),note=dialog.querySelector('[role=status]'),clear=dialog.querySelector('[data-clear-taste]');
  const options=dialog.querySelector('fieldset'),limit=dialog.querySelector('select'),history=dialog.querySelector('.taste-history');
  const patterns=dialog.querySelector('.taste-patterns');
  let tail=Promise.resolve(),last;
  function render(data){
    last=data;
    enabled.checked=data.enabled;
    enabled.disabled=data.locked;clear.disabled=!data.count||data.locked;
    options.disabled=!data.enabled;
    limit.value=String(data.limit);
    for(const b of options.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.level===data.level));
    note.textContent=data.locked?'记忆已停用':(data.enabled?'已记住 ':'已暂停 · 保留 ')+data.count+' 项';
    button.classList.toggle('has-memory',data.enabled&&(data.count>0||data.level!=='自动'));
    if(!data.recent)return;
    patterns.hidden=!data.patterns?.length;
    patterns.innerHTML=(data.patterns||[]).map(({type,level})=>'<span>'+esc(type)+' · '+esc(level)+'</span>').join('');
    history.hidden=!data.count;
    const position=history.scrollTop;
    history.innerHTML=data.recent.map(({id,count})=>{
      const item=index.get(id),name=item?.name||id;
      return '<div class="taste-row"><button type="button" '+(item?'data-expand="'+esc(id)+'"':'disabled')+'>'+
        '<b>'+esc(name)+'</b><small>'+esc(item?[item.source,item.material?.level].filter(Boolean).join(' · '):'已下架')+
        (count>1?' · '+count+' 次':'')+'</small></button>'+
        '<button type="button" data-forget="'+esc(id)+'" aria-label="忘记 '+esc(name)+'" title="忘记此项">'+icon('X')+'</button></div>';
    }).join('');
    history.scrollTop=position;
  }
  function apply(body){
    reset();
    tail=tail.then(async()=>{
      const result=await post('preferences',body);
      render(dialog.open&&!result.recent?await post('preferences',{action:'list'}):result);
    }).catch(()=>{if(last)render(last);note.textContent='偏好更新失败，重新打开后重试'});
  }
  button.onclick=()=>{dialog.showModal();apply({action:'list'})};
  dialog.querySelector('.round').onclick=()=>dialog.close();
  enabled.onchange=()=>apply({action:enabled.checked?'on':'off'});
  options.onclick=e=>{
    const level=e.target.closest('button[data-level]')?.dataset.level;
    if(level)apply({action:'level',value:level});
  };
  limit.onchange=()=>{
    const value=Number(limit.value),shrink=value<last.count;
    if(shrink&&!confirm('只保留最近 '+value+' 项，移除更早的 '+(last.count-value)+' 项？')){
      limit.value=String(last.limit);return;
    }
    apply({action:'limit',value,confirm:shrink});
  };
  history.onclick=e=>{
    const id=e.target.closest('[data-forget]')?.dataset.forget;
    if(id)apply({action:'forget',id});
  };
  clear.onclick=()=>{
    if(!clear.dataset.ready){clear.dataset.ready='1';clear.textContent='确认清空';return}
    apply({action:'clear'});reset();
  };
  function reset(){delete clear.dataset.ready;clear.textContent='清空记录'}
  dialog.onclose=reset;
  apply({action:'status'});
  window.addEventListener('focus',()=>apply({action:dialog.open?'list':'status'}));
  return {save:(ticket,id,chosen)=>apply({action:chosen?'choose':'undo',ticket,id})};
}
