export const types = {
  text:['文字动效','文字 标题 排版','text typography typewriter word letter font'],
  background:['背景氛围','背景 极光 光效 波纹','background aurora beam shader gradient wave plasma silk galaxy'],
  card:['卡片展示','卡片 展示','card bento tilt'],
  navigation:['导航菜单','导航 菜单 标签','navigation navbar dock menu tabs sidebar toolbar'],
  form:['表单控件','表单 输入 弹窗','form input dialog checkbox radio select switch field'],
  scroll:['滚动视差','滚动 视差','scroll parallax sticky in-view tracing'],
  hero:['品牌首屏','首屏 品牌 落地页','hero landing lamp spotlight'],
  ai:['AI 界面','AI 思考 对话 语音','ai bot thinking chat voice agent'],
  micro:['微交互','微交互 按钮 悬停','button hover magnet click toggle tooltip'],
  layout:['布局网格','布局 网格 排版','layout grid bento stack section'],
  media:['图片媒体','图片 视频 轮播','image photo video gallery carousel'],
  loading:['加载状态','加载 等待 进度','loading loader progress skeleton spinner shimmer'],
  transition:['转场过渡','转场 过渡 切换 展开','transition morph reveal flip accordion disclosure expand'],
  icon:['图标动画','图标 图标动画','icon'],
  other:['其他','其他','']
};
const sourcePatterns = {
  rb:/react\s*bits|reactbits/i, ac:/aceternity/i, mp:/motion\s*primitives|motion-primitives/i,
  cu:/cult\s*ui|cult-ui/i, au:/animate\s*ui|animate-ui/i, ld:/libraries\.?dev|libraries dev/i
};
const typePatterns = {
  text:/文字|标题|文案|字体|打字|\btext\b|typography/i,
  background:/背景|极光|氛围|波纹|background|aurora|shader/i,
  card:/卡片|卡组|bento|\bcards?\b/i,
  navigation:/导航|菜单|标签页|选项卡|侧边栏|navbar|navigation|\btabs\b|dock/i,
  form:/表单|输入框|弹窗|对话框|复选|单选|\bdialog\b|\bform\b|\binput\b/i,
  scroll:/滚动|视差|scroll|parallax/i,
  hero:/首屏|落地页|hero|landing/i,
  ai:/AI\s*(界面|状态|对话|助手|思考|生成|加载)|人工智能|智能助手|thinking|voice/i,
  micro:/微交互|按钮|悬停|磁吸|micro|button|hover|magnet/i,
  layout:/布局|网格|layout|\bgrid\b/i,
  media:/图片|视频|媒体|轮播|image|video|carousel/i,
  loading:/加载|等待|进度|loading|spinner|progress|skeleton/i,
  transition:/转场|过渡|折叠|展开|transition|morph|accordion/i,
  icon:/图标|\bicons?\b/i,
  other:/其他类型|其他案例|未分类|\buncategorized\b/i
};
const terms = [
  [/磁吸|磁力/g,'magnet magnetic'],[/极光/g,'aurora'],[/光束|光线/g,'beam light'],
  [/发光|辉光/g,'glow neon'],[/金属/g,'metal'],[/玻璃/g,'glass'],[/粒子/g,'particle'],
  [/星空|宇宙/g,'galaxy stars'],[/波浪|波纹/g,'wave ripple'],[/打字/g,'typewriter typing'],
  [/模糊/g,'blur'],[/故障/g,'glitch'],[/渐变/g,'gradient'],[/倾斜|透视/g,'tilt perspective 3d'],
  [/复制/g,'copy'],[/展开|折叠/g,'expand collapse accordion'],[/弹窗/g,'dialog modal'],
  [/语音|声音/g,'voice audio'],[/思考/g,'thinking orb'],[/按钮/g,'button'],[/光标|鼠标/g,'cursor pointer']
];
export function inferFilters(query='') {
  const sources=Object.entries(sourcePatterns).filter(([,p])=>p.test(query)).map(([id])=>id);
  let selected=Object.entries(typePatterns).filter(([,p])=>p.test(query)).map(([id])=>id);
  const contextTypes=selected.filter(t=>['hero','ai'].includes(t));
  // Scene words provide context when a more specific effect type is present.
  if(selected.some(t=>!['hero','ai'].includes(t))) selected=selected.filter(t=>t!=='hero' && t!=='ai');
  else if(!/浏览全部|查看全部|列出全部|只看|只要|筛选|改看/.test(query))
    selected=selected.filter(t=>t!=='hero');
  const requireAI=/(?:只看|只要)\s*(?:AI|人工智能)\s*(?:界面|相关|专用)/i.test(query);
  return {sources,types:selected,requireAI,contextTypes};
}
export function searchResources(items,query='',limit=Infinity) {
  const filters=inferFilters(query);
  const expanded=terms.filter(([p])=>{p.lastIndex=0;return p.test(query);}).map(([,v])=>v).join(' ');
  const english=(query+' '+expanded).toLowerCase().match(/[a-z0-9]+/g) || [];
  const chinese=(query.match(/[\u4e00-\u9fff]+/g) || []).flatMap(w=>
    w.length<2?[w]:Array.from({length:w.length-1},(_,i)=>w.slice(i,i+2)));
  const ranked=[];
  for(const item of items) {
    if(filters.sources.length && !filters.sources.includes(item.sourceId))continue;
    if(filters.requireAI && !item.types.includes('ai'))continue;
    if(filters.types.length && !filters.types.some(t=>item.types.includes(t)))continue;
    const name=(item.name+' '+item.id).toLowerCase();
    const hay=[name,item.description,item.url,...item.tags,...item.types.map(t=>types[t]?.join(' ') || '')].join(' ').toLowerCase();
    let score=0;
    for(const word of new Set(english)) if(word.length>2 && hay.includes(word))score+=name.includes(word)?5:2;
    for(const word of new Set(chinese)) if(hay.includes(word))score+=2;
    for(const type of filters.contextTypes) if(item.types.includes(type))score+=4;
    if(item.preview)score+=0.25;
    ranked.push({item,score});
  }
  ranked.sort((a,b)=>b.score-a.score || a.item.name.localeCompare(b.item.name));
  return ranked.slice(0,limit).map(x=>x.item);
}
export function userSearchText(transcript) {
  let previous;
  const users=[];
  for(const turn of transcript){
    if(turn.role==='assistant'){previous=turn;continue}
    if(!turn.content)continue;
    const choice=turn.content.trim().match(/^([1-4])(?:[.、。]|\s|$)/);
    const selected=choice && previous?.options?.[Number(choice[1])-1];
    users.push(selected ? selected+' '+turn.content : turn.content);
  }
  const reset=users.findLastIndex(t=>/只看|只要|筛选|改为|换成|改看|浏览全部|查看全部|列出全部|全部案例|全部资源|所有案例|所有资源/.test(t));
  return users.slice(Math.max(0,reset)).filter(t=>!/^([1-4]|更多|下一批|再来|直接推荐|继续推荐|继续)[。！! ]*$/.test(t.trim())).join(' ');
}
