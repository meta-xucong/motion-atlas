import {icon,esc} from '/ui-kit.js';

// Every demo is a small local interaction. No third-party code executes on selection.
export const demos={
  magic:['首屏流光','移动指针探索光场，点击切换色调。','切换光色'],
  motion:['弹性卡片','点击封面，感受卡片弹回和换位。','切换封面'],
  embla:['图片轮播','左右滑动，或点箭头切换作品。','切换图片'],
  recharts:['趋势图表','点一下切换周期，指向柱形查看数值。','切换周期'],
  dnd:['拖动排序','拖动条目或用右侧箭头调整顺序。','调整顺序'],
  sonner:['保存与撤销','试试保存，再撤销这次操作。','保存设计'],
  taste:['首屏排版','切换改版前后，看主图和标题如何配合。','对比排版'],
  'pro-max':['品牌配色','点选色板，预览同一版式的不同气质。','切换配色'],
  impeccable:['优化视觉层次','对比改版前后，找到最重要的信息。','对比层次'],
  emil:['按钮回弹','点击收藏，看图标如何响应。','收藏'],
  shadcn:['表单与控件','选择通知频率，试试开关和选项。','切换通知'],
  tailwind:['自适应布局','切换屏幕宽度，看作品如何重新排列。','切换设备'],
  lucide:['成套图标','点选图标，比较选中与默认状态。','切换图标'],
  fontsource:['标题字体','切换字体，比较同一句标题的字形。','切换字体'],
  storybook:['组件状态','切换加载、完成和出错状态。','切换状态'],
  axe:['检查文字对比度','切换前后，查看实时计算的文字对比度。','切换对比度'],
  playwright:['试走操作流程','在示例里填写、提交并核对结果。','运行示例']
};
const images=['signal','form','studio','matter'];
const titles=['SIGNAL','FORM','STUDIO','MATTER'];
const img=(k,extra='')=>'<img class="'+extra+'" loading="lazy" draggable="false" src="/studio-v2/'+images[k]+'.webp" alt="">';
const control=(label,body,action='next',cls='')=>'<button type="button" data-act="'+action+'" aria-label="'+esc(label)+'" class="'+cls+'">'+body+'</button>';
const pill=(label,iconName)=>'<span class="lab-pill">'+(iconName?icon(iconName):'')+esc(label)+'</span>';
const visible=new IntersectionObserver(entries=>{
  for(const e of entries)e.target.classList.toggle('live',e.isIntersecting);
});
function contrast(rgb){
  const channel=x=>x/255<=.04045?x/3294.6:Math.pow((x/255+.055)/1.055,2.4);
  const [r,g,b]=rgb.map(channel);
  return (1.05/(.2126*r+.7152*g+.0722*b+.05)).toFixed(2);
}
const show=(id,s)=>{
  const n=s.n,b=n%2,i=n%3,label=demos[id][2];
  const full=body=>control(label,body,'next','lab-full');
  switch(id){
    case 'magic':return full(img(0,'lab-photo')+'<span class="light-flare"></span><span class="lab-edition">STUDIO　/　01</span><strong>Prism</strong>'+pill(b?'切回冰蓝':'切换光色','Sparkles'));
    case 'motion':return full([2,1,0].map(j=>'<span class="spring-page" style="--k:'+j+'">'+img((n+j+1)%4)+'<b>'+titles[(n+j+1)%4]+'</b><small>VOL. 0'+((n+j)%4+1)+'</small></span>').join('')+pill('翻一张','RotateCcw'));
    case 'embla':return '<div class="lab-strip" style="--slide:'+(n%4)+'">'+images.map((_,j)=>img((j+3)%4)).join('')+'</div><div class="slider-label"><b>0'+(n%4+1)+'</b> / 04</div><div class="slider-buttons">'+control('上一张图片',icon('ArrowLeft'),'prev')+control('下一张图片',icon('ArrowRight'))+'</div>';
    case 'recharts':{
      const data=b?[36,68,54,39,52,77,81,56,93,60,46,81]:[21,32,45,39,60,51,75,67,58,77,92,84];
      return '<div class="lab-chart"><div><span>访问量 <small>· 示例</small></span>'+control(label,(b?'近一年':'近 12 天')+icon('ChevronDown'))+'</div><strong>'+(data.reduce((x,y)=>x+y)*10).toLocaleString('en-US')+'</strong><div class="bars">'+data.map((a,k)=>'<button type="button" data-act="bar" aria-label="第 '+(k+1)+' 期 '+a*10+' 次" style="--h:'+a+'%;--j:'+k+'" data-bar="'+a*10+'"></button>').join('')+'</div></div>';
    }
    case 'dnd':return '<ol class="lab-sort">'+s.order.map((v,k)=>'<li data-index="'+k+'"><span class="drag-grip" aria-hidden="true">'+icon('GripVertical')+'</span>'+img(v)+'<b>'+titles[v]+'</b>'+control(titles[v]+(k?' 上移':' 下移'),icon(k?'ArrowUp':'ArrowDown'),'sort','lab-sort-btn')+'</li>').join('')+'</ol>';
    case 'sonner':return img(2,'lab-photo')+'<div class="lab-notice">'+(b?'<span>'+icon('Check')+' 已保存设计</span>'+control('撤销保存','撤销'):'<strong>Collection</strong>'+control(label,'保存设计 '+icon('ArrowUpRight')))+'</div>';
    case 'taste':return full('<div class="layout-pop">'+img(1)+'<div><small>新作　/　01</small><strong>形 · 意</strong><span>器物与日常</span></div></div>'+pill(b?'查看改版后':'对比改版前','ArrowRightLeft'));
    case 'pro-max':return '<div class="palette-print"><span>EDITION　/　0'+(i+1)+'</span><strong>Solis.</strong><small>'+['日落琥珀','深海靛蓝','松林薄荷'][i]+'</small></div><div class="lab-swatches">'+['琥珀色','靛蓝色','薄荷色'].map((v,k)=>control(v,i===k?icon('Check'):'','color'+k)).join('')+'</div>';
    case 'impeccable':return full('<span class="hierarchy"><span>本月订阅</span><b>2,648</b><span>比上月增加 16%</span></span>'+pill(b?'查看优化后':'对比优化前','ArrowRightLeft'));
    case 'emil':return full('<span class="heart-pop">'+icon('Heart')+'<span>'+(b?'已收藏':'收藏作品')+'</span></span>');
    case 'shadcn':return '<div class="prefs"><div><b>作品更新</b><button type="button" data-act="next" role="switch" aria-label="作品更新提醒" aria-checked="'+!b+'"><span></span></button></div><div class="segmented">'+['实时','每天','每周'].map((v,k)=>'<button type="button" data-act="freq'+k+'" aria-pressed="'+(s.freq===k)+'" '+(b?'disabled':'')+'>'+v+'</button>').join('')+'</div></div>';
    case 'tailwind':return full('<span class="demo-frame"><small>ATLAS　/　WORK</small><span>'+img(0)+img(1)+img(3)+'</span></span>'+pill(b?'切回桌面':'看手机版',b?'Monitor':'Smartphone'));
    case 'lucide':return '<div class="lucide-demo">'+['Aperture','Camera','Layers','Sun','Heart','Music','Sparkles','Bell'].map((name,k)=>control('图标 '+name,icon(name),'icon'+k,n%8===k?'chosen':'')).join('')+'</div><span>'+['Aperture','Camera','Layers','Sun','Heart','Music','Sparkles','Bell'][n%8]+'</span>';
    case 'fontsource':return full('<strong>山海之间</strong><small>Between earth and sea</small>'+pill(b?'黑体 · 试试宋体':'宋体 · 试试黑体','Type'));
    case 'storybook':return '<div class="lab-states"><span class="state-example">'+icon(['RefreshCw','Check','CircleAlert'][i])+['正在提交','已提交','请重试'][i]+'</span><div class="segmented">'+['加载','成功','失败'].map((v,k)=>'<button type="button" data-act="state'+k+'" aria-pressed="'+(i===k)+'">'+v+'</button>').join('')+'</div></div>';
    case 'axe':{
      const rgb=b?[32,35,48]:[164,162,176];
      return full('<span class="contrast"><strong style="color:rgb('+rgb.join(' ')+')">设计，让阅读更轻松</strong><small>文字对比度　'+contrast(rgb)+' : 1</small></span>'+pill(b?'对比原文':'提高对比度','Contrast'));
    }
    case 'playwright':return '<div class="lab-runner"><div class="progress-steps">'+['填写','提交','核对'].map((t,k)=>'<span class="'+(n>k?'past':'')+'">'+(n>k?icon('Check'):'0'+(k+1))+' '+t+'</span>').join('')+'</div><div class="run-field">'+(n===0?'作品名称':n===1?'Aurora':n===2?'已提交 Aurora':'名称一致 · Aurora')+'</div>'+control(label,['填入示例','提交示例','核对名称','再试一次'][n]+icon('ArrowRight'))+'</div>';
    default:return '';
  }
};
class Example extends HTMLElement{
  connectedCallback(){
    if(!demos[this.dataset.lab])return;
    visible.observe(this);
    if(this.state)return;
    const id=this.dataset.lab;
    const s=this.state={n:0,order:[1,0,3],freq:0};
    const draw=(focus='')=>{
      this.dataset.variant=String(s.n%3);
      this.dataset.alt=String(s.n%2);
      if(id==='embla'&&this.firstElementChild){
        this.querySelector('.lab-strip').style.setProperty('--slide',s.n%4);
        this.querySelector('.slider-label b').textContent='0'+(s.n%4+1);
      }else this.innerHTML=show(id,s);
      if(focus){
        const target=focus==='sort'?this.querySelectorAll('[data-act=sort]')[s.last]:this.querySelector('[data-act="'+focus+'"]');
        target?.focus({preventScroll:true});
      }
    };
    draw();
    function reorder(from,to){
      s.order.splice(to,0,...s.order.splice(from,1));s.last=to;
    }
    this.addEventListener('click',e=>{
      const button=e.target.closest('button[data-act]');
      if(!button)return;
      const action=button.dataset.act;
      if(action==='sort'){
        const from=Number(button.closest('li').dataset.index);
        reorder(from,from?from-1:1);
      }else if(action.startsWith('freq'))s.freq=Number(action.at(-1));
      else if(/^(?:state|color|icon)\d$/.test(action))s.n=Number(action.at(-1));
      else if(action==='bar'){
        this.querySelectorAll('.bars button').forEach(b=>b.classList.toggle('chosen',b===button));
        this.querySelector('strong').textContent=button.dataset.bar+' 次';
        return;
      }else s.n=(s.n+(action==='prev'?3:1))%(id==='playwright'?4:120);
      draw(e.detail===0?action:'');
    });
    let drag;
    this.addEventListener('pointerdown',e=>{
      if(!['dnd','embla'].includes(id)||e.target.closest('button')||e.button!==0)return;
      const row=e.target.closest('li');
      if(id==='dnd'&&!row)return;
      this.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,row};
      row?.classList.add('dragging');
    });
    this.addEventListener('pointermove',e=>{
      if(id==='magic'){
        const r=this.getBoundingClientRect();
        this.style.setProperty('--x',(e.clientX-r.left)/r.width*100+'%');
        this.style.setProperty('--y',(e.clientY-r.top)/r.height*100+'%');
      }
      if(drag?.row)drag.row.style.transform='translateY('+(e.clientY-drag.y)+'px)';
    });
    this.addEventListener('pointerup',e=>{
      if(!drag)return;
      if(id==='dnd'){
        const from=Number(drag.row.dataset.index),height=drag.row.getBoundingClientRect().height;
        reorder(from,Math.max(0,Math.min(2,from+Math.round((e.clientY-drag.y)/(height+6)))));
      }else if(Math.abs(e.clientX-drag.x)>22)s.n=(s.n+(e.clientX>drag.x?3:1))%4;
      drag=null;draw();
    });
    this.addEventListener('lostpointercapture',()=>{if(drag){drag=null;draw()}});
  }
  disconnectedCallback(){visible.unobserve(this)}
}
customElements.define('atlas-example',Example);
export function example(t){
  return '<div class="tool-view"><atlas-example role="group" aria-label="'+esc(t.name)+' 交互示例" data-lab="'+esc(t.id)+'"></atlas-example></div>';
}
