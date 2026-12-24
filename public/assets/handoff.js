import {icon,esc} from '/ui-kit.js';
import {tools} from '/design-tools.mjs';
import {focusPreview} from './preview.js';
import {updateScene} from './gallery.js';

const $=id=>document.getElementById(id);
const marks=new Set();
const entries=r=>[...(r?.toolMatches||[]),...(r?.matches||[])];
export function pickButton(item){
  return '<button type="button" class="use-one" data-pick="'+esc(item.id)+'" aria-pressed="false" aria-label="选用 '+esc(item.name)+'">'+icon('Plus')+'选用</button>';
}
export function handoffBar(response){
  const count=entries(response).length;
  if(!count||response.phase!=='recommend')return '';
  return '<div class="send-strip"><span data-scope>可单选或多选，默认交给 Codex 从本批中挑选</span>'+
    '<button type="button" class="to-codex" data-open-list>交给 Codex <b>'+count+'</b>'+icon('ArrowUpRight')+'</button></div>';
}
async function post(path,body){
  const r=await fetch('/api/handoff/'+path,{method:'POST',body:JSON.stringify(body),
    headers:{'Content-Type':'application/json','X-Motion-Atlas':'selection'},signal:AbortSignal.timeout(28000)});
  const data=await r.json();
  if(!r.ok)throw new Error(data.error);
  return data;
}
export function setupHandoff(catalog,getAnswer){
  const dialog=$('sendDialog'),form=$('sendBody'),info=$('sendInfo'),send=$('confirmSend'),copy=$('copyList');
  const index=new Map([...tools,...catalog].map(t=>[t.id,t]));
  let current,source,draft,timer,generation=0,busy=false;
  const renderMarks=()=>{
    const scope=document.querySelector('.current .send-strip');
    if(!scope)return;
    const total=entries(current).length;
    scope.querySelector('b').textContent=marks.size||total;
    scope.querySelector('[data-scope]').textContent=marks.size?'已选 '+marks.size+' 项，只发送所选内容':'可单选或多选，默认从这 '+total+' 项中挑选';
    for(const b of document.querySelectorAll('.current [data-pick]')){
      const chosen=marks.has(b.dataset.pick);
      b.setAttribute('aria-pressed',String(chosen));
      b.innerHTML=icon(chosen?'Check':'Plus')+(chosen?'已选':'选用');
    }
  };
  const selected=()=>[...form.querySelectorAll('input:checked')].map(x=>x.value);
  function refresh(delay=0){
    clearTimeout(timer);
    const version=++generation,ids=selected();
    $('chosenCount').textContent='候选清单 · '+ids.length+' 项';
    draft=null;
    copy.disabled=send.disabled=true;
    $('sendDetail').textContent='';
    $('sendStatus').textContent='';
    send.textContent='发送到 Codex';
    if(!ids.length){info.textContent='请至少勾选一项。';return}
    info.textContent='正在核对接收会话…';
    timer=setTimeout(async()=>{
      const goal=$('sendGoal').value.trim();
      try{
        const data=await post('prepare',{ticket:source.ticket,example:source.example,ids,goal});
        if(!dialog.open||version!==generation)return;
        draft=data;
        const t=data.target;
        info.textContent=t?'发送至「'+t.name+'」 · '+t.project+' · '+t.suffix:data.reason;
        send.disabled=!data.key;
        copy.disabled=false;
        $('sendDetail').textContent=data.message;
      }catch(e){
        if(!dialog.open||version!==generation)return;
        info.textContent=e.message||'连接失败，请重新打开清单。';
        draft={message:['请用 $motion-atlas 实现以下需求，只从本清单选用，不重新搜索。',goal,
          ...ids.map(id=>{const t=index.get(id);return id+' · '+t.name+' '+(t.original?'本机原创，在 Skill 目录运行 node scripts/originals.mjs --show '+id+' 定位实现。':t.url)}),
          '实现后实测桌面与手机并附截图。'].join('\n')};
        copy.disabled=false;
        $('sendDetail').textContent=draft.message;
      }
    },delay);
  }
  function open(example){
    const t=index.get(example);
    source=t?{example}:getAnswer();
    const list=(t?[t]:entries(source).map(m=>index.get(m.id))).filter(Boolean);
    if(!list.length)return;
    const goal=t?'将「'+t.name+'」用于当前页面的'+t.role+'，沿用原有风格。':
      source.mode==='browse'?'把勾选的效果用在当前页面的合适位置，沿用项目风格。':source.goal||'';
    form.innerHTML='<label for="sendGoal">你想做什么</label><textarea id="sendGoal" rows="2" maxlength="1500" placeholder="补充页面和使用位置">'+esc(goal)+'</textarea>'+
      '<div class="list-meta"><b id="chosenCount"></b><button type="button" data-select-all>全选</button><button type="button" data-clear>清空</button></div>'+
      '<div class="shortlist">'+list.map(item=>'<label><input type="checkbox" value="'+esc(item.id)+'" '+(t||!marks.size||marks.has(item.id)?'checked':'')+'><b>'+
        esc(item.name)+'</b><small>'+esc(item.source||item.role)+'</small></label>').join('')+'</div>';
    form.disabled=false;send.hidden=false;
    $('fullMessage').open=false;
    dialog.showModal();dialog.scrollTop=0;focusPreview(dialog);updateScene();refresh();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-pick],[data-example],[data-open-list]');
    if(!b||busy)return;
    if(b.dataset.example)return open(b.dataset.example);
    const answer=getAnswer();
    if(!answer||answer.phase!=='recommend')return;
    if(current!==answer){current=answer;marks.clear()}
    if(b.hasAttribute('data-open-list'))return open();
    const id=b.dataset.pick;
    if(!entries(current).some(t=>t.id===id))return;
    if(marks.has(id))marks.delete(id);else marks.add(id);
    renderMarks();
  });
  function syncList(){
    if(source===current){
      marks.clear();
      for(const id of selected())marks.add(id);
      renderMarks();
    }
    refresh();
  }
  form.oninput=e=>e.target.tagName==='TEXTAREA'?refresh(320):syncList();
  form.onclick=e=>{
    if(!e.target.matches('[data-clear],[data-select-all]'))return;
    for(const box of form.querySelectorAll('input'))box.checked=e.target.hasAttribute('data-select-all');
    syncList();
  };
  copy.onclick=async()=>{
    if(!draft)return;
    try{await navigator.clipboard.writeText(draft.message);$('sendStatus').textContent='已复制，可粘贴到其他项目的会话。'}
    catch{$('fullMessage').open=true;$('sendStatus').textContent='请在上方展开的原文中手动复制。'}
  };
  send.onclick=async()=>{
    if(busy||!draft?.key)return;
    busy=true;send.disabled=form.disabled=$('closeSend').disabled=true;
    send.textContent='正在发送…';
    const state=$('sendStatus');
    try{
      const result=await post('send',{key:draft.key});
      if(!result.queued)throw new Error('未确认入队，请核对目标会话。');
      state.textContent=result.warning?'已加入 Codex 队列，请打开目标会话确认是否开始。':'已加入 Codex 会话队列。请在该会话查看进度。';
      send.textContent='已入队';
    }catch(e){
      state.textContent=e.message||'请核对目标会话，避免重复发送。';
      send.textContent='未确认入队';
      form.disabled=false;
    }finally{busy=false;$('closeSend').disabled=false}
  };
  $('closeSend').onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  dialog.onclose=()=>{generation++;clearTimeout(timer);draft=null;focusPreview(null);updateScene()};
  return ()=>{if(current===getAnswer())renderMarks();else {current=getAnswer();marks.clear()}};
}
