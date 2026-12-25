import {searchResources,matchReason,referenceIntent,types} from './resource-search.mjs';
import {requestedCount} from './interview.mjs';

export function motionPool(catalog,query,shown=[],browse=false,preferences){
  const seen=new Set(shown);
  const explicit=referenceIntent(query),key=query.trim().toLowerCase();
  return searchResources(catalog,query,Infinity,{includeGuides:browse,browse,preferences}).filter(x=>
    !seen.has(x.id)&&(!x.referenceKind||explicit===x.referenceKind||x.id===key||x.demos?.includes(key)));
}

const role={scroll:'滚动章节',hero:'首屏主视觉',text:'标题或短文案',background:'内容背后的氛围层',card:'内容展示区',ai:'对话和生成状态',form:'输入与提交区',navigation:'页面导航',loading:'等待与进度反馈',media:'图片展示区'};
function related(x,q){
  return {id:x.id,reason:matchReason(x,q),placement:role[x.types[0]]||types[x.types[0]]?.[0]||'',tradeoff:'',related:true};
}

// A number in the request is a ceiling. An empty model selection is valid.
export function completeMotion(answer,pool,query){
  if(answer.phase!=='recommend')return answer;
  const limit=requestedCount(query),keep=new Set(pool.map(x=>x.id)),seen=new Set();
  const matches=answer.matches.filter(x=>keep.has(x.id)&&!seen.has(x.id)&&seen.add(x.id)).slice(0,limit);
  return {...answer,matches,hasMore:matches.length>0&&matches.length<pool.length};
}

export function planPool(catalog,query,shown=[],preferences){
  const kinds=/(?:动效|特效|动画|背景|极光|滚动|视差|微交互|卡片|文字|光束|粒子|轮播|拖拽|排序|图表|(?:折线|饼|柱状|雷达|条形|面积|散点|径向|树状|蜡烛|旭日)图|悬停|按钮|转场|首屏|通知|操作反馈|保存提示|保存反馈|图库|画廊|标题|弹窗|表单|导航|加载|菜单|折叠|图标|语音|磁吸|玻璃|渐变|翻转|流体|carousel|parallax|hero|animation)/i;
  const plain=query;
  if(!kinds.test(plain)||/只(?:要|看|推荐|选)(?:设计)?工具|不(?:要|用|需要)(?:任何)?(?:动画|动效|案例|特效)/.test(plain))return [];
  const q=plain.replace(/操作反馈|保存提示|保存反馈/g,'通知');
  return motionPool(catalog,q,shown,false,preferences).filter(item=>!item.referenceKind);
}

export function examplesForPlan(answer,catalog,query,shown=[],pool=planPool(catalog,query,shown)){
  if(answer.phase!=='recommend'||answer.mode==='browse')return answer;
  const cap=Math.min(12,requestedCount(query));
  const allowed=new Set(pool.map(x=>x.id));
  const matches=answer.mode==='codex'
    ?(answer.matches||[]).filter(m=>allowed.delete(m.id)).slice(0,cap)
    :pool.slice(0,cap).map(x=>related(x,query));
  return {...answer,matches,hasMore:matches.length>0&&pool.length>matches.length};
}
