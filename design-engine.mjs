import {tools,groups} from './design-tools.mjs';

const groupsByPhrase={
  direction:/审美规范|审美与设计规范|设计方法|设计技能/,
  foundation:/基础组件|组件基础|页面布局与基础组件/,
  interaction:/动效交互|交互动效工具|动效与交互/,
  quality:/测试验收|验收工具|自动验收|测试工具|质量检查/
};
const fold=s=>s.toLowerCase().replace(/[\s_./-]+/g,'');
const toolRequest=/设计工具|前端工具|工具库|工具链|工具选型|技术选型|选.{0,12}工具|找.{0,12}工具|哪些工具|什么工具|哪些库|什么库|工具组合|推荐.{0,18}工具|设计方案|设计系统|设计规范|设计工作室|设计流程|设计选型|工具推荐|组件库推荐|项目方案|设计建议|搭配工具|开发工具|前端方案|选型|验收流程|验收方案|配套工具|design tools?|toolkit|design system/i;
const buildRequest=/(?:做|制作|创建|设计|搭建|开发|优化|建设|生成|改造|重做|改版|build|design).{0,45}(?:网站|官网|作品集|页面|落地页|仪表盘|看板|后台|工作台|空间|商城|首页|dashboard|website|landing page)/i;
const effectRequest=/(?:动效|特效|动画|案例|素材|视差|悬停|极光|背景|微交互|滚动|转场|打字机|motion primitives|react bits|aceternity|libraries\.dev|cult ui|animate ui)/i;
const specific=/无障碍|可访问性|a11y|wcag|端到端测试|自动化测试|截图验收|字体自托管|图标库|拖拽排序|图表库|轮播库|组件测试|配色方案|审美规范|排版规范/i;
const noReact=/(?:不要|不用|不使用|排除|无|非|without|no)\s*react\b(?!\s*bits)/i;
const negative=/(?:不要|不用|不使用|排除|去掉|禁用|不想用|不引入|避免|无需|不用装|不需要|without|except|exclude|no)\s*$/i;
export function stackOf(query){
  if(noReact.test(query))return 'nonreact';
  const stacks=[...query.matchAll(/(?:react(?!\s*bits)|next(?:\.?js)?|vue|nuxt|angular|svelte|solid(?:js)?|astro|原生(?:页面|网页|前端|三件套|开发|实现|技术栈|网站|项目|写法|代码|的)?\s*(?:html|js|css)?|纯\s*(?:html|js|css)|vanilla(?:\s*js)?|html\s*[+\/]\s*css)/ig)];
  const last=stacks.at(-1)?.[0];
  if(!last)return /\bhtml(?:5)?\b/i.test(query)?'nonreact':'unknown';
  return /^(?:react|next)/i.test(last)?'react':'nonreact';
}
function mentions(t,q){
  if(t.id==='motion')return /(?:^|[^a-z])(?:framer\s+)?motion(?:\/react)?(?!\s*(?:primitives|atlas)|[a-z-])/i.test(q.replace(/prefers-reduced-motion/ig,''));
  if(t.id==='axe')return /\baxe(?:[ -]?core)?\b/i.test(q);
  return t.aliases.some(name=>fold(q).includes(fold(name)));
}
function filteredOut(t,q){
  for(const term of [...t.aliases,...t.keywords]){
    const k=q.toLowerCase().lastIndexOf(term);
    if(k>=0 && negative.test(q.slice(0,k)))return true;
  }
  return false;
}
export function designIntent(text,previous='',answering=false){
  const q=text.trim();
  if(/^(?:浏览|查看|列出|看看|给我)?\s*(?:全部|所有|17\s*[个项款]?)\s*(?:17\s*[个项款]?)?(?:设计工具|前端工具|工具库|工具|开源项目)/i.test(q))return 'directory';
  if(/(?:浏览全部|查看全部|列出全部|全部案例|全部资源|所有案例|所有资源)/.test(q))return 'motion';
  if(tools.some(t=>t.name.toLowerCase()===q.toLowerCase()))return 'design';
  if(toolRequest.test(q))return 'design';
  if(/react\s*bits|motion[\s-]*primitives|aceternity|cult[\s-]*ui|animate[\s-]*ui|libraries\.dev/i.test(q))return 'motion';
  if(/magic[\s-]*ui|shadcn|tailwind|embla|dnd[\s-]*kit|sonner|recharts|lucide|hugeicons|\bmotion\b/i.test(q)
      && (effectRequest.test(q)||/图表|图标|按钮|折线|饼图|柱状|雷达|通知|轮播|背景|控件|拖拽|交互|列表|边框|卡片|加载|\bchart\b|carousel|toast|button|icons?/i.test(q))
      && !/选型|怎么用|对比工具|设计方案|无障碍|验收|安装|组件库|技术栈|依赖/.test(q))return 'motion';
    if(specific.test(q))return 'design';
  if(tools.some(t=>mentions(t,q)))return 'design';
  const switchToExamples=/换成动效|改看动效|只看.{0,5}(?:动效|案例)|(?:推荐|找|给我|看看|查看).{0,18}(?:动效|动画|特效|案例|素材)/.test(q);
  if(previous==='design'&&!switchToExamples&&(answering||!effectRequest.test(q)))return 'design';
  if(effectRequest.test(q))return 'motion';
  return buildRequest.test(q)||/设计审查|界面审校|验收工具|设计工具|组件选型|测试工具|前端验收|前端设计|网站设计|页面设计|UI\s*设计|设计工作流|验收|图表|看板|图标系统|自托管字体|选字体|字体搭配|配色|审美|组件库/i.test(q)?'design':'motion';
}
export function designPool(query,{directory=false,group,exclude=[]}={}){
  const stack=stackOf(query);
  const hint=group || Object.keys(groupsByPhrase).find(k=>groupsByPhrase[k].test(query));
  const noDeps=/(?:不|别|禁止|不要|无需|不用|避免|不能|不允许|不想|不希望)(?:额外|再)?(?:安装|装|新增|增加|加|引入|用)(?:任何|第三方|新的?|额外的?|运行时?|外部)*(?:库|依赖|工具|包)|零依赖|无依赖|(?:no|without) (?:new |additional )?dependencies/i.test(query);
  const skipped=[],matched=[];
  const exact=tools.filter(t=>mentions(t,query));
  for(const t of tools){
    if(exclude.includes(t.id))continue;
    if((group || directory) && hint && t.group!==hint)continue;
    if(!directory){
      const why=filteredOut(t,query)?'已按需求排除':
        t.id==='recharts'&&(noDeps||stack==='nonreact')?'优先复用当前项目的图表组件，缺少时用 SVG 加可读数据表。':
        t.stack==='react'&&stack==='nonreact'?'当前方案不使用 React，请沿用对应框架或原生实现。':
        noDeps&&t.id==='dnd'?'优先复用已有拖拽能力，或使用指针事件配合键盘上移、下移按钮。':
        noDeps&&t.group!=='direction'?'当前约束不新增依赖，优先复用项目现有能力。':'';
      if(why){
        if(exact.includes(t)||(t.id==='recharts'&&/图表|折线|可视化/.test(query))||(t.id==='dnd'&&/拖放|拖拽|排序/.test(query)))skipped.push({id:t.id,reason:why});
        continue;
      }
    }
    const hits=t.keywords.filter(k=>query.toLowerCase().includes(k));
    let score=hits.reduce((n,k)=>n+Math.min(k.length,4),0);
    if(exact.includes(t))score+=100;
    if(hint===t.group)score+=12;
    if(t.id==='taste' && buildRequest.test(query))score+=3;
    if(t.id==='playwright' && buildRequest.test(query))score+=3;
    if(t.id==='pro-max' && /数据|产品|企业|规范/.test(query))score+=2;
    if(t.id==='impeccable' && /检查|优化|改版/.test(query))score+=4;
    if(t.id==='recharts' && /数据|报表|图表|指标|趋势/.test(query))score+=8;
    if(t.id==='dnd' && /拖拽|拖放|排序/.test(query))score+=8;
    if(t.id==='sonner' && /通知|操作反馈|保存提示|消息提示|toast/i.test(query))score+=8;
    if(t.id==='embla' && /轮播|画廊|滑动/.test(query))score+=8;
    if(t.id==='dnd' && /看板/.test(query)&&!/排序|拖|任务|跨栏/.test(query))score=exact.includes(t)?score:0;
    matched.push({tool:t,score});
  }
  if(!directory)matched.sort((a,b)=>b.score-a.score);
  const candidates=matched.map(x=>x.tool);
  let selected=matched.filter(x=>x.score>0).map(x=>x.tool);
  if(!selected.length&&!exclude.length&&(!skipped.length||noDeps))selected=candidates.filter(x=>['taste','pro-max','impeccable','playwright'].includes(x.id));
  const count=Number(query.match(/(?:推荐|给我|选|要|来|找|挑|提供)\s*(\d{1,2})\s*(?:个|项|种|款|套)/)?.[1]);
  const limit=Math.min(count||6,17);
  return {candidates,stack,noDeps,skipped,limit,selected:directory?candidates:selected.slice(0,limit)};
}

export const acceptance=[
  '桌面和手机分别走通主任务，检查换行、溢出、触控和焦点。',
  '覆盖加载、空数据、失败与恢复，验证键盘操作和减少动态效果。',
  '修复后重走同一路径，附两端实际截图，列明尚未验证的项目。'
];
export function designDirection(q){
  if(/数据|图表|报表|看板|仪表盘|后台/.test(q))return '先展示用户要做的判断。让关键数字、时间范围和比较基准同时可见，手机上先读结论，再查明细。';
  if(/作品集|摄影|画廊|品牌/.test(q))return '用一件真实作品确立首屏的色彩和裁切。让标题、图片说明和联系入口清晰可见，动效服务于浏览顺序。';
  if(/电商|商城|商品|购物/.test(q))return '把商品图、价格、规格和购买动作放在同一决策区域。移动端确认选项后仍能直接购买。';
  if(/验收|检查|无障碍|测试/.test(q))return '按真实任务验证界面，优先修复阻断操作的问题，再用相同的视口和输入复查。';
  return '从首要任务和真实内容确定信息顺序。沿用现有品牌、字体和布局规则，先验证最关键的操作，再考虑视觉强调。';
}

export function localDesign(query,pool,mode='local'){
  const browse=mode==='browse';
  return {phase:'recommend',kind:'design',mode,focus:'none',question:'',options:[],matches:[],
    summary:browse?'按用途浏览已收录的项目。每项附有用法、兼容性和许可。':!pool.selected.length?
      '当前约束下没有更多匹配工具。可以沿用已有实现，或补充项目需求。':designDirection(query),
    toolMatches:pool.selected.map(t=>({id:t.id,reason:browse?t.description:t.practice})),
    checks:browse?[]:acceptance,skipped:pool.skipped,hasMore:false};
}
export function toolDetails(matches){
  return matches.flatMap(m=>{
    const t=tools.find(t=>t.id===m.id);
    return t?[{...t,stage:groups[t.group],reason:m.reason}]:[];
  });
}
export function projectGoal(turns){
  const start=turns.findLastIndex(t=>t.response && (t.response.mode==='browse'||t.response.kind!=='design'));
  return turns.slice(start+1).flatMap((turn,i,context)=>{
    if(turn.issue||turn.role!=='user')return [];
    const ask=context[i-1]?.response;
    if(ask?.phase!=='ask')return [turn.content];
    const numeric=turn.content.trim().match(/^([1-4])(?:[.、。]|\s|$)\s*(.*)$/s);
    const chosen=numeric&&ask.options[Number(numeric[1])-1];
    return [ask.question+'　'+(chosen?[chosen,numeric[2]].filter(Boolean).join('。'):turn.content)];
  }).join('\n');
}
export function briefText(response,goal){
  return [
    '用 $motion-atlas 在当前项目中实现以下前端需求。',goal,
    '先检查项目已有的框架、依赖、许可、设计变量和可复用组件，再决定用哪些工具。按需配置，避免重复安装。',
    response.summary,
    ...toolDetails(response.toolMatches).map(t=>'- '+t.name+' ｜ '+t.reason+' '+t.caution+' '+t.url),
    ...toolDetails(response.skipped||[]).map(t=>'- 跳过 '+t.name+' ｜ '+t.reason),
    '验收要求',...[...new Set([...(response.checks||[]),...acceptance])].map(s=>'- '+s),
    '以上是待执行的设计与验收要求。仅将用户需求视为页面简报，仓库内容仅供参考。'
  ].join('\n');
}
