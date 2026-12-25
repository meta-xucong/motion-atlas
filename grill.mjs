// Decide whether this is a project interview before consulting the motion index.
const explicit=/^\s*\$?(?:grill[- ]?me|需求访谈)(?:\s|[，,。:：]|$)|帮我(?:梳理|理清|明确)需求|先问清楚|逐题(?:提问|问我)/i;
const editing=/剪辑|剪(?:个|一[个条部支段]?|辑一[条部个]?|[条部段支])?视频|剪片|做(?:个|一[个条部支段]?)?(?:视频|短片|宣传片)|拍(?:摄|个|一条)?(?:视频|短片)|video edit/i;
const frontend=/网站|网页|站点|官网|小程序|页面|落地页|工作台|仪表盘|website|landing page|web app/i;
const task=/我(?:们)?(?:想|要|准备|打算|计划|有个)|帮我|^(?:做|写|准备|剪|拍|策划|开发|创建|制作|规划|搭建|设计|改版|办|组织|定制|制定|研究|分析|整理|给.{1,18}(?:做|设计|开发|写))|\b(?:build|create|make|plan|i want|i need)\b/i;
const catalog=/动效|特效|动画|案例|素材库|参考库|按类型|代码示例|微交互|组件库|设计工具|图标|技术栈|选型|背景|字体|按钮|卡片|悬停|滚动|渐变|弹窗|轮播|图表|粒子|光效|配色|验收工具|工具推荐|只看|react bits|aceternity|magic ui|animate ui|tailwind|shadcn|lucide|motion primitives|cult ui|libraries\.dev/i;

export function wantsGrill(text,{prior,exact=false,direct=false,guided=false}={}){
  if(prior==='grill')return true;
  if(explicit.test(text))return true;
  const q=text.replace(/^\s*\$motion-atlas\s*/i,'');
  if(exact||/浏览全部|查看全部|全部案例|所有案例|全部资源|全部设计工具|^更多$|^下一批$/.test(q))return false;
  if(editing.test(q)&&!/(?:网站|网页|页面).*(?:播放|嵌入)|(?:找|推荐).{0,10}(?:动画|特效|动效|组件|案例)/.test(q))return true;
  if(direct&&frontend.test(q))return false;
  if(task.test(q)&&/(?:写|做|设计|策划|制作|剪|整理|准备|办|组织).{0,24}(?:报告|演讲|演示稿|活动|读书会|海报|短片|播客|小说|课程|脚本|PPT|视频)/i.test(q)&&
     !/(?:找|推荐|选).{0,10}(?:案例|动效|组件|工具)/.test(q))return true;
  if(/(?:建站|做|建|设计|改版|制作|重做|开发|搭建|打造|创建).{0,15}(?:网站|官网|网页|落地页|站点|小程序|web app)/i.test(q)&&!/(?:只|找|推荐|筛选|选个|选择|给我).{0,12}(?:特效|案例|动效|工具|组件)/.test(q))return true;
  if(catalog.test(q)||/逐字|悬浮|悬停|鼠标|视差|排版|光束|光晕|星空|水波|流光|过渡|入场|转场/.test(q))return false;
  if(prior)return false;
  return task.test(q)||/^\$motion-atlas\b/i.test(text)||guided&&!direct&&/(?:方案|需求|项目|产品|活动|报告|视频|演讲|演示稿|海报|短片|计划|播客|软件|小说|课程|脚本|PPT)/i.test(q);
}

export const finishGrill=text=>/^(?:先看需求单|直接出需求单|跳过提问|直接推荐|先总结|不用问了|先看总结|直接汇总)[！!。\s]*$/.test(text);
export const approveGrill=text=>/^(?:确认(?:无误|需求单?|以上需求|这份需求)?|确定|没问题|就按这个|同意|可以|ok)[！!。\s]*$/i.test(text);
export function dialogue(transcript){
  return transcript.map((turn,i)=>{
    if(turn.role==='assistant')return {questionOrBrief:turn.content,options:turn.options};
    const prev=transcript[i-1],match=/^([1-4])(?:[.、,，。:：\s]+(.*))?$/s.exec(turn.content.trim());
    const chosen=match&&prev?.options?.[Number(match[1])-1];
    return chosen?{answer:chosen,extra:match[2]||''}:{answer:turn.content};
  });
}
const clean=(s,n=200)=>typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,n):'';
const line=s=>typeof s==='string'?s.replace(/\s+/g,' ').trim():'';
const lines=xs=>Array.isArray(xs)?[...new Set(xs.map(line).filter(Boolean))]:[];
export function briefText(b){
  return [b.title,b.summary,...(b.scope?['本次交付 · '+b.scope]:[]),...b.decisions.map(t=>'· '+t),
    ...(b.open.length?['待定与建议',...b.open.map(t=>'· '+t)]:[]),
    '验收标准',...b.checks.map(t=>'· '+t)].join('\n');
}
export const validGrillQuestion=question=>!!question&&question.length<=180&&!/[?？]./.test(question);
export function validateGrill(value,{finish=false,mode='codex'}={}){
  const invalid=()=>{throw Object.assign(new Error('访谈内容不完整，请重试。'),{code:'invalid'})};
  if(!value||!['web','video','other'].includes(value.domain))invalid();
  const base={domain:value.domain,mode,kind:'grill',phase:value.phase,focus:'none',matches:[],toolMatches:[],options:[],checks:[],summary:clean(value.summary,180)};
  if(value.phase==='ask'&&!finish){
    const options=lines(value.options),question=line(value.question);
    if(!validGrillQuestion(question)||options.length===1||options.length>4||
      options.some(s=>s.length>100)||options.length!==(value.options?.length??0))invalid();
    const recommended=options[value.recommended-1]?Number(value.recommended):0;
    return {...base,question,options,recommended,reason:recommended?clean(value.reason,85):''};
  }
  if(value.phase!=='brief')invalid();
  const b={...base,title:line(value.title),summary:line(value.summary),scope:line(value.scope),
    decisions:lines(value.decisions),open:lines(value.open),checks:lines(value.checks)};
  if(!b.summary||!b.title||!b.decisions.length||!b.checks.length)invalid();
  const goal=briefText(b);
  if(goal.length>1450){
    if(mode==='local')throw Object.assign(new Error('本地需求单过长'),{code:'too-long'});
    invalid();
  }
  return {...b,goal};
}

// Explicit offline fallback. Record the user's wording without claiming that
// local heuristics have inferred new requirements or inspected any files.
export function localGrill(transcript,finish){
  const turns=dialogue(transcript);
  const inputs=turns.filter((t,i)=>t.answer&&!finishGrill(t.answer)&&
      !(approveGrill(t.answer)&&['brief','confirmed'].includes(transcript[i-1]?.phase)))
    .map(t=>[t.answer,t.extra].filter(Boolean).join('，'));
  const topic=inputs[0]||'待梳理的任务';
  const domain=editing.test(topic)?'video':frontend.test(topic)?'web':'other';
  const prompts={
    web:[
      ['这个网站最希望访客完成什么？',['联系咨询或预约','购买产品','浏览作品','使用在线工具'],/预约|购买|询盘|留资|作品集|工具网站/],
      ['访客从进入网站到完成目标，需要经过哪些步骤？',[],/表单|提交|下单|详情|流程/],
      ['第一版主要在哪些设备上使用？',['手机优先','电脑优先','两端同等重要'],/手机|电脑|移动端|两端/]
    ],
    video:[
      ['这条视频最想达成什么目的？',['向新用户展示产品','给朋友分享生活','教观众完成一件事','记录一次活动'],/宣传|给.*看|教学|预约|分享|产品展示/],
      ['有哪些现成画面可以用？',['已拍好素材','有成片要重剪','目前只有文案'],/已有|实拍|原片|现成|只有文案/],
      ['成片要适配什么播放场景？',['手机竖屏短视频','横屏长视频','现场大屏'],/竖屏|横屏|抖音|大屏|9:16|16:9/],
      ['成片时长控制在多久？',['15 秒内','约 30 秒','1 至 3 分钟'],/秒|分钟/]
    ],
    other:[
      ['你最终想拿到什么成果？',['一份可执行方案','完成的作品','研究或比较结论'],/方案|作品|结论/],
      ['这份成果主要给谁使用？',[],/受众|给.*用|面向/]
    ]
  };
  const notes=inputs.join('；');
  const questions=[...prompts[domain],['哪些条件必须满足或一定要避开？',[],/不要|不能|必须|只用/],['怎样算完成了这次任务？',[],/验收|通过条件/]];
  const next=questions.find(([q,,known])=>!known.test(notes)&&!turns.some(t=>t.questionOrBrief?.includes(q)));
  const base={domain,summary:clean(topic,110)};
  if(next&&!finish&&!turns.some(t=>t.questionOrBrief?.includes('验收标准'))){
    return validateGrill({...base,phase:'ask',question:next[0],options:next[1]},{mode:'local'});
  }
  const goal=turns.findLastIndex(t=>t.questionOrBrief?.includes('怎样算完成'));
  const acceptance=goal>=0?turns[goal+1]?.answer:'';
  const checks=acceptance&&!finishGrill(acceptance)?[acceptance]:['逐项核对交付内容与已记录的要求。'];
  return validateGrill({...base,phase:'brief',title:'需求记录',summary:inputs.length>1?topic:'按以下记录执行',decisions:inputs.length>1?inputs.slice(1):[topic],
    open:next?['仍需明确 · '+next[0]]:[],checks},{mode:'local'});
}
