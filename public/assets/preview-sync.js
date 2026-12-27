import {refreshPreviews} from './preview.js';

const $=id=>document.getElementById(id);
const action=$('syncAction'),meter=$('syncMeter');
const states={
  queued:'等待启动',checking:'检查本地缓存',preparing:'准备依赖',building:'构建和验收组件',
  recording:'录制和验收演示',recovering:'自动重录和复验',waiting:'等待其他任务',retrying:'稍后自动重试',
  paused:'已暂停',failed:'补齐中断',partial:'部分待复查',complete:'检查完成','low-space':'可用空间不足'
};
const endpoint='/api/preview-sync';
let revision='',timer,polling=false,changing=false;
function display(data){
  const {state,kept=0,installed=0,review=0,total=0,skipped=0}=data;
  const count=kept+installed,target=total-skipped;
  $('previewSync').hidden=!Object.hasOwn(states,state);
  if($('previewSync').hidden)return;
  $('syncState').textContent=state==='partial'?review+' 项待复查':states[state];
  $('syncCount').textContent=target?count+' / '+target+' 可用':'';
  meter.hidden=!target;
  meter.max=target||1;
  meter.value=count;
  action.hidden=state==='complete';
  const resume=['paused','failed','partial','low-space'].includes(state);
  action.dataset.action=resume?'resume':'pause';
  action.textContent=resume?state==='paused'?'继续':'重试':'暂停';
}

async function poll(){
  if(document.hidden||polling||changing)return;
  clearTimeout(timer);
  polling=true;
  let delay=5000;
  try{
    const res=await fetch(endpoint,{signal:AbortSignal.timeout(4500)});
    if(!res.ok)return;
    const data=await res.json();
    if(changing)return;
    display(data);
    if(data.revision&&data.revision!==revision){
      if(!await refreshPreviews())return;
      revision=data.revision;
    }
    if(['complete','disabled','paused','failed','partial','low-space'].includes(data.state))delay=45000;
    else if(['queued','checking'].includes(data.state))delay=1800;
  }catch{} // The gallery and chat remain available if the installer is offline.
  finally{
    polling=false;
    timer=setTimeout(poll,delay);
  }
}
action.onclick=async()=>{
  if(changing)return;
  changing=true;
  action.disabled=true;
  try{
    const res=await fetch(endpoint+'/'+action.dataset.action,{method:'POST',mode:'same-origin',
      headers:{'X-Motion-Atlas':'preview-sync'},signal:AbortSignal.timeout(5000)});
    if(res.ok||res.status===409)display(await res.json());
    else throw Error();
  }catch{$('syncState').textContent='操作失败，请重试'}
  finally{
    action.disabled=false;
    changing=false;
    poll();
  }
};
document.addEventListener('visibilitychange',poll);
window.addEventListener('pageshow',poll);
window.addEventListener('hashchange',()=>{if(location.hash==='#guide')poll()});
poll();
