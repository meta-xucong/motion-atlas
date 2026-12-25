// The browser receives the same computed fields in /resources.json. Only Node
// reads the local evidence snapshot, including the portable Skill.
export const materialProfile=typeof window==='undefined'?
  (await import('./motion-profile.mjs')).materialProfile:item=>item.material;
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
  chart:['数据图表','图表 数据 可视化','chart data pie radar area bar treemap scatter'],
  drag:['拖拽排序','拖放 拖拽 排序','drag sortable reorder kanban'],
  other:['其他','其他','']
};
// Shared motion studies are identified by the neutral drawing audit during sync.
export function catalogWithStudies(items){
  const counts=new Map();
  const key=x=>x.studyGroup||x.id;
  for(const item of items)if(item.study)counts.set(key(item),(counts.get(key(item))||0)+1);
  return items.map(item=>item.study?{...item,sharedStudy:counts.get(key(item))}:item);
}
const sourcePatterns = {
  own:/我的原创|本机原创|原创库|个人原创|原创收藏/i,
  rb:/react[\s-]*bits|reactbits/i, ac:/aceternity/i, mp:/motion\s*primitives|motion-primitives/i,
  cu:/cult\s*ui|cult-ui/i, au:/animate\s*ui|animate-ui/i, ld:/libraries\.?dev|libraries dev/i,
  magic:/\bmagic[\s-]*ui\b/i,shadcn:/\bshadcn(?:[ /-]*ui)?\b/i,tailwind:/\btailwind(?:[\s-]*css)?\b/i,
  motion:/\bmotion(?![\s-]*primitives|\s*atlas)\b(?:\.dev)?/i,embla:/\bembla(?:[\s-]*carousel)?\b/i,
  dnd:/\bdnd[\s-]*kit\b/i,sonner:/\bsonner\b/i,recharts:/\brecharts\b/i
};
const typePatterns = {
  text:/文字|标题|文案|字体|打字|\btext\b|typography/i,
  background:/背景|极光|氛围|波纹|background|aurora|shader/i,
  card:/卡片|卡组|bento|\bcards?\b/i,
  navigation:/导航|菜单|标签页|选项卡|侧栏|侧边栏|navbar|navigation|\btabs\b|dock/i,
  form:/表单|输入框|登录|注册|验证码|弹窗|对话框|复选|单选|\bdialog\b|\bform\b|\binput\b/i,
  scroll:/滚动|视差|scroll|parallax/i,
  hero:/首屏|落地页|hero|landing/i,
  ai:/AI\s*(界面|状态|对话|助手|思考|生成|加载)|人工智能|智能助手|thinking|voice/i,
  micro:/微交互|按钮|悬停|磁吸|micro|button|hover|magnet/i,
  layout:/布局|网格|layout|\bgrid\b/i,
  media:/图片|视频|媒体|轮播|image|video|carousel/i,
  loading:/加载|等待|进度|loading|spinner|progress|skeleton/i,
  transition:/转场|过渡|折叠|展开|transition|morph|accordion/i,
  icon:/图标|\bicons?\b/i,
  chart:/图表|数据可视化|饼图|折线图|柱状图|条形图|雷达图|散点图|面积图|旭日图|树状图|径向图|蜡烛图|\bcharts?\b/i,
  drag:/拖拽|拖放|排序|\bdrag\b|sortable|reorder/i,
  other:/其他类型|其他案例|未分类|\buncategorized\b/i
};
// Match a concrete object against its own metadata, never against all keywords
// shared by a category. This also recovers useful items tagged as "other".
const concepts=[
  [/烟花|焰火|fireworks?/i,/烟花|fireworks?/i,'烟花'],
  [/气泡|bubbles?/i,/气泡|bubbles?/i,'气泡'],
  [/漂浮|浮动|飘浮|floating/i,/floating|levitat|漂浮|浮动|飘浮/i,'漂浮'],
  [/通知|消息提示|toast/i,/notice|toast|notifications?|通知/i,'通知'],
  ...Object.entries({'饼图':'pie|donut','折线图':'line','柱状图':'bar','条形图':'bar','雷达图':'radar','散点图':'scatter','面积图':'area','旭日图':'sunburst','树状图':'treemap','径向图':'radial','蜡烛图':'candlestick'}).map(([k,en])=>
    [new RegExp(k+'|\\b(?:'+en+')[ -]?charts?\\b','i'),new RegExp(k+'|\\b(?:'+en+')\\b','i'),k]),
  [/频闪|闪烁|闪屏|闪瞎|strobe|flicker/i,/flicker|flash|strobe|blink|glitch|lightning|闪烁|频闪/i,'闪烁'],
  [/光轨|流光线|光带|light trails?/i,/light trail|beam|rays|light lines|shooting stars|hyperspeed|光轨|流光|光带/i,'光轨'],
  [/雪花|飘雪|下雪|snow/i,/snow|雪花|飘雪/i,'飘雪'],
  [/烟雾|云雾|smoke|mist\b/i,/smoke|mist\b|fog\b|烟雾/i,'烟雾'],
  [/星球|地球仪|地球|globe|planet/i,/\bglobe\b|\bplanet\b|orbital globe|星球|地球/i,'星球'],
  [/跑马灯|无缝滚动|marquee/i,/marquee|logo loop|infinite moving|跑马灯/i,'跑马灯'],
  [/芯片|电路|\bchip\b/i,/芯片|\bchip\b|circuit|电路/i,'芯片电路'],
  [/扫光|反光|光流|流光(?!线)|镜面/i,/扫光|反光|光流|流光|specular|reflection|glare|shimmer|shine|beam|border glow/i,'流动高光'],
  [/极光|\baurora\b/i,/aurora|极光/i,'极光'],
  [/磁吸|磁力|magnet/i,/magnet(?! lines)|磁吸/i,'磁吸'],
  [/光束|光线|光柱|光芒|\bbeams?\b|light rays/i,/\bbeams?\b|rays|light pillar|lightfall|laser|光束|光柱/i,'光束'],
  [/粒子|微粒|颗粒|particles?/i,/\bparticles?\b|sparkles|vortex|pixel snow|particle|粒子|颗粒/i,'粒子'],
  [/星空|宇宙|银河|星云|星尘|星星|galaxy|starfield/i,/galaxy|glowing stars|shooting stars|stars background|meteors?|starfield|星空|宇宙|星尘/i,'星空'],
  [/流体|液态|液体|流动的?墨|水墨|liquid|fluid/i,/fluid|liquid|molten|gooey|流体|液态|液体/i,'流体'],
  [/波纹|波浪|涟漪|波动|波形|曲线|ripple|wave/i,/wave|ripple|floating lines|flux lines|波形|涟漪|波纹|波浪/i,'波纹'],
  [/车流|车灯|隧道|极速|高速|穿梭|疾驰|hyperspeed/i,/hyperspeed|light tunnel|warp|高速|穿梭|车灯/i,'高速穿梭'],
  [/漩涡|旋涡|涡流|黑洞|旋转星系|vortex/i,/vortex|spiral|swirl|漩涡|涡流/i,'旋涡'],
  [/光效|发光|辉光|光晕|霓虹|neon|glow/i,/glow|neon|shimmer|glare|shine|beams?|lighting|halo|sparkle|halo|shiny|spotlight|发光|辉光|光晕/i,'发光'],
  [/金属|鎏金|metal/i,/metal|chrome|金属/i,'金属'],
  [/玻璃|glass/i,/glass|frosted|玻璃/i,'玻璃'],
  [/故障|乱码|解密|glitch|scramble/i,/glitch|decrypt|encrypt|scrambl|faulty|shuffle|故障|乱码|解密/i,'故障与解密'],
  [/打字|逐字输入|键入|typewriter|typing/i,/typewriter|typing|text type|打字|键入/i,'打字'],
  [/逐字|逐行|拆字|拆分|逐个字|split text/i,/split text|typewriter|text type|typing|text generate|blur text|text effect|逐字/i,'逐字出现'],
  [/数字|计数|计时|倒数|翻牌|counter|count up/i,/count|number|clock|flip words|flap text|数字|倒数/i,'数字变化'],
  [/渐变|gradient/i,/gradient|iridescen|color bends|grainient|渐变/i,'渐变'],
  [/模糊|虚化|blur/i,/blur|模糊|虚化/i,'模糊'],
  [/阴影|shadow/i,/shadow|阴影/i,'阴影'],
  [/倾斜|透视|倾转|立体|3d|tilt/i,/tilt|perspective|\b3d\b|three d|depth |wobble|倾斜|透视|立体/i,'立体透视'],
  [/鼠标|光标|指针|跟手|跟随|拖尾|尾迹|cursor|pointer/i,/cursor|pointer|image trail|pixel trail|ribbons|magnet|鼠标|指针|拖尾/i,'指针跟随'],
  [/拖拽|拖动|拖放|排序|看板卡片|drag|kanban/i,/draggable card|kanban|reorder|sortable|\bdrag\b|拖放|拖拽|卡片拖拽|拖拽排序/i,'拖放排序'],
  [/轮播|走马灯|carousel|marquee/i,/carousel|slider|marquee|moving cards|logo loop|轮播/i,'轮播'],
  [/画廊|相册|照片墙|图片墙|gallery/i,/gallery|masonry|flying posters|image trail|images|carousel|画廊/i,'图片画廊'],
  [/视差|parallax/i,/parallax|sticky scroll|scroll stack|scroll expand|container scroll|视差/i,'滚动视差'],
  [/语音|声波|说话|录音|音频|麦克风|声音|voice|audio/i,/voice|audio|signal orb|waveform|语音|声波|音频/i,'语音反馈'],
  [/思考|推理|thinking|reasoning/i,/thinking|thought|reasoning|signal orb|思考|推理/i,'思考状态'],
  [/骨架屏?|skeleton/i,/skeleton|骨架/i,'骨架屏'],
  [/复制|copy/i,/\bcopy\b|复制/i,'复制'],
  [/翻转|翻面|\bflip\b/i,/flip|rotate|翻转/i,'翻转'],
  [/边框|描边|border/i,/border|stroke|magic card|边框|描边/i,'边框'],
  [/聚光|追光|spotlight/i,/spotlight|聚光|追光/i,'聚光'],
  [/图表|折线(?!图)|柱状(?!图)|统计图|\bcharts?\b/i,/\bcharts?\b|illustration graph|图表/i,'图表'],
  [/闪电|电流|雷电|lightning/i,/lightning|electric|闪电/i,'闪电'],
  [/像素|pixel/i,/pixel|像素/i,'像素'],
  [/丝绸|绸缎|丝带|silk/i,/silk|ribbons|threads|丝绸|丝带/i,'丝绸'],
  [/侧边栏|侧栏|sidebar/i,/sidebar|side navigation|侧栏/i,'侧栏导航'],
  [/登录|注册|账号输入|sign in|sign up|login/i,/input|signup|login|sign in|sign up|输入框/i,'账户输入'],
  [/验证码|动态密码|\botp\b/i,/input otp|one.time password|验证码/i,'验证码输入'],
  [/弹窗|弹出框|弹出层|模态框|dialog|modal/i,/dialog|modal|popover|弹窗/i,'弹窗'],
  [/折叠|手风琴|accordion/i,/accordion|collaps|disclosure|expandable|折叠/i,'折叠'],
  [/通知|消息提示|保存提示|toast/i,/toast|notification|sonner|通知/i,'通知反馈'],
];
const energetic=/炫酷|酷炫|科幻|震撼|华丽|冲击力|炸裂|动静大|炫丽|赛博|强烈|未来感|科技感|霓虹/;
export const amplitudeLevels=['轻微','明显','突出'];
// Count the same eligible effects that a facet click will return. Documents and
// independent references have their own totals, never an inferred motion grade.
export function materialSummary(items){
  const report={total:items.length,motion:0,references:0,guides:0,levels:{},engines:{},unknownWebgl:[],ungraded:[]};
  for(const item of items){
    if(item.guide){report.guides++;continue}
    const meta=materialProfile(item);
    if(meta.webgl==null)report.unknownWebgl.push(item.id);
    if(item.referenceKind){report.references++;continue}
    report.motion++;
    if(!amplitudeLevels.includes(meta.level))report.ungraded.push(item.id);
    report.levels[meta.level]=(report.levels[meta.level]||0)+1;
    report.engines[meta.engine]=(report.engines[meta.engine]||0)+1;
  }
  return report;
}
const calm=/优雅|极简|简约|安静|简洁|克制|柔和|低调|舒缓|轻量|细腻|平静/;
const intense=/hyperspeed|vortex|liquid ether|particle|lightning|pixel blast|galaxy|light tunnel|plasma|laser flow|prism|glitch/i;
const subtle=/silk|soft aurora|floating lines|gradient|blur text|shimmer|in view|waves|fade|progress|subtle|gentle|smooth|柔和|渐变|淡入/i;
const scene=/官网|首屏|首页|落地页|品牌|网站|网页|作品集|摄影|商品|电商|企业|后台|仪表盘|看板|科技|炫|酷|高级|动效|特效|动画|好看|设计感|推荐|灵感|案例|交互|效果|匹配|动画库|素材|界面|展示|产品|应用|网站|dashboard|portfolio|website|landing|\bai\b/i;
const fold=s=>s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g,'');
const uniq=a=>[...new Set(a)];
const find=(patterns,q)=>Object.keys(patterns).filter(id=>patterns[id].test(q));
const sourceRe=/我的原创|本机原创|原创库|个人原创|原创收藏|react[\s-]*bits|aceternity(?:\s*ui)?|motion[\s-]*primitives|cult[\s-]*ui|animate[\s-]*ui|libraries[. ]?dev|\bmagic[\s-]*ui\b|\bshadcn(?:[ /-]*ui)?\b|\btailwind(?:[\s-]*css)?\b|\bmotion(?![\s-]*primitives|\s*atlas)\b(?:\.dev)?|\bembla(?:[\s-]*carousel)?\b|\bdnd[\s-]*kit\b|\bsonner\b|\brecharts\b/ig;
const deny='(?:不能|不许|不可|没有|不含有|不采用|不支持|不想|不希望|不允许|不要|不喜欢|不需要|不含|不带|不使用|不用|不接受|不考虑|去掉|排除|避免|拒绝|别|禁用|禁止|剔除|去除|除去|无需|无须|without\\b|except\\b|exclude\\b|\\bno\\b|\\bnot\\b)(?:再|给我|有|带有|使用|采用|包含|引入|出现|加上|提供|推荐|展示|显示|来|用|选|带|加|做|要|任何|依赖|基于|支持|的|那种|这种|带着|会|\\s){0,12}';
const negative=new RegExp(deny+'([^，。；,;!！\\n]+?)(?=，|。|；|,|;|!|！|\\n|但|只[看要想需]|我[想要]|(?<!不)(?:想要|希望|需要)|(?<=\\s)要|改[用成]|换成|保留|可以|而是|\\bbut\\b|$)','ig');
// Distribute a shared negation before extracting technical conditions. Keep
// the subject in “不要 WebGL 和粒子的极光背景” outside the exclusion.
const joinNegative=/以及|和|与|及|或(?:者)?|、|\band\b|\bor\b/i;
const startsNegative=new RegExp('^'+deny,'i');
function exclusions(input){
  return input.replace(/除了?\s*([^，。；,;]{1,36}?)(?:之外|以外)/g,'，排除$1，')
    .replace(/([^，。；,;]{1,36}?)(?:都不要|不要了|除外|不考虑)(?=，|,|。|$)/g,'，排除$1，')
    .replace(negative,(whole,list)=>{
      const [head,...tail]=list.split('的');
      if(!joinNegative.test(head))return whole;
      const terms=head.split(joinNegative).map((term,i)=>i&&!startsNegative.test(term.trim())?'排除 '+term:term);
      return whole.slice(0,-list.length)+terms.join('，')+(tail.length?'的'+tail.join('的'):'');
    });
}
function technical(input){
  input=input.normalize('NFKC').replace(/有没有/g,' ').replace(/\bweb[\s_-]*(gl|gpu)(?:\s*[12](?:\.0)?)?/ig,(_,api)=>'Web'+api.toUpperCase())
    .replace(/((?:WebGL|WebGPU)(?:\s*(?:和|或|及|与|、|\/|and|or)\s*(?:WebGL|WebGPU))?)(?:\s*环境)?\s*(?:已被|被|已|也|都|均)?(?:禁用|禁止使用|不可用|不能用|不能使用|不允许使用|不可使用|不支持|用不了|不能开启|关闭|不可依赖|不启用|不使用|不允许|(?:不要了?|不用|不需要|不考虑)(?=\s*(?:[,。;!?、]|$))|(?:is )?(?:disabled|unavailable|not (?:allowed|supported))\b)/ig,
      (_,apis)=>'，禁用 '+apis.replace(/\s*\/\s*/g,' 和 ')+'，')
    .replace(/(WebGL|WebGPU|Canvas)\s*\/\s*(?=WebGL|WebGPU|Canvas)/ig,'$1 和 ')
    .replace(/(?:不依赖于?|不引入|不爱|排除掉|关闭|不开启|不启用|不涉及|不能依赖|无法(?:使用|用|启用|开启|支持)|无需开启|不需要开启|不支持开启|不允许开启|拒绝使用|别开|[无非]|avoid\b|(?:do not|don't)\s+(?:use|enable)\b)\s*(?=(?:任何\s*)?(?:WebGL|WebGPU|\bGPU\b|Canvas|SVG))/ig,'禁用 ')
    .replace(/(WebGL|WebGPU)\s*(?:运行)?环境/ig,'$1');
  input=exclusions(input).replace(/\s+/g,' ');
  const tech={},take=(re,flag)=>{input=input.replace(re,()=>{tech[flag]=true;return ' '})};
  // Consume graphics exclusions first. “不依赖 WebGL” is not a zero-package request.
  const graphicsBan=new RegExp(deny+'(?:开启|启用|使用|依赖|支持|需要|用|到|于|掉|3D|硬件|额外|[ ])*(WebGL|WebGPU|GPU\\b)(?:\\s*(?:加速|环境|的))*','ig');
  input=input.replace(graphicsBan,(_,api)=>{
    if(api.toLowerCase()!=='webgpu')tech.noWebgl=true;
    if(api.toLowerCase()!=='webgl')tech.noWebgpu=true;
    return ' ';
  });
  take(/(?:WebGL|绘制方式|渲染方式)\s*待核实/ig,'unknownWebgl');
  input=input.replace(/绘制方式\s*[:：]?\s*(Canvas 2D|CSS|DOM|SVG|WebGL|WebGPU)/gi,(_,name)=>{
    tech.engine=name.toLowerCase();return ' ';
  });
  input=input.replace(/(幅度|强度)(?:很|偏|比较)?([大小])/g,(_,word,size)=>word+(size==='大'?'突出':'轻微'))
    .replace(/(轻微|明显|突出)\s*(?:或(?:者)?|和|、)\s*(?=轻微|明显|突出)/g,'$1，幅度');
  const levelRule=/(不要|不用|不看|排除|避免|禁用|去掉|剔除|别用|不想要)?\s*(?:至少\s*)?(?:(?:动效|动作|动画)?(?:幅度|强度|等级)\s*(?:为|是|:)?\s*(?:至少\s*)?|(?:动效|动画|特效)\s*(?:要|为|是|比较|很)?\s*|(?=(?:轻微|明显|突出|待评估)(?:的?(?:动效|特效|动画|背景|卡片|按钮|文字)|的?(?:[，,。！\s]|$))))(轻微(?!反馈)|明显|突出|待评估)(?:一点|一些|点|些)?(?:的(?=动效|特效|动画|背景|卡片|按钮|文字|$))?/g;
  input=input.replace(levelRule,(match,excluded,level)=>{
    const field=excluded?'omitLevels':'levels';
    const values=match.includes('至少')&&level!=='待评估'?amplitudeLevels.slice(amplitudeLevels.indexOf(level)):[level];
    tech[field]=uniq([...(tech[field]||[]),...values]);
    return ' ';
  });
  take(/(?:不要|不需要|不希望|不想要?|不允许|不打算|不再|不愿意|不|别|无需|避免|禁止|不能)(?:再|额外)?(?:安装|装|添加|引入|增加|加|新增|使用|用|依赖)?(?:任何|第三方的?|新的?|额外的?|运行时?|外部|其他)*(?:库|依赖|包)|零依赖|无依赖|纯原生|(?:no|without) (?:new |additional )?dependencies|dependency[- ]free/ig,'noDeps');
  take(/(?:纯|仅用|只(?:能|想|允许|使用|要|看)?用?|限用|只使用|只允许使用|only)\s*css(?:3)?(?:实现|制作|动画)?|css[- ]only/ig,'cssOnly');
  take(/(?:适配|兼容|支持|适合|优先|用于|在)?(?:移动端|手机端?|触屏|触控|触摸屏|移动设备|mobile|touchscreen)(?:优先|友好|适配|兼容|可用|上)?/ig,'mobile');
  take(/(?:仅限|只要|只看|必须(?:是)?|限于|只允许)(?:性能)?(?:低开销|低负载|开销低|开销为低)/ig,'lowOnly');
  take(/低开销|低功耗|低性能设备|低端机|省电|高性能|性能优先|低负载|轻量级?|不卡顿|low[- ]power|lightweight/ig,'light');
  take(/减少动效|减少动态效果|prefers-reduced-motion/ig,'reduced');
  for(const [source,key] of [['web\\s*gl(?:2)?','webgl'],['web\\s*gpu','webgpu'],['canvas(?:\\s*2d)?','canvas'],['\\bsvg\\b','svg'],['\\b(?:react|next\\.?js)\\b(?![ -]*bits)','react'],['(?:javascript|\\bjs\\b)','js'],['\\bcss3?\\b','css']]){
    const no='no'+key[0].toUpperCase()+key.slice(1);
    take(new RegExp('(?:'+deny+'|(?:非|无|不依赖|不引入|去除)\\s*)'+source+'(?:\\s*的)?','ig'),no);
    if(['webgl','webgpu','canvas','svg'].includes(key))take(new RegExp(source,'ig'),key);
  }
  take(/原生\s*(?:html\s*[+\/]\s*)?(?:javascript|js|css)|vanilla\s*js/ig,'native');
  if(!tech.noCss&&!tech.native&&!/tailwind|html|\bjs\b|javascript/i.test(input))take(/\bcss3?\b/ig,'cssOnly');
  if(!tech.noReact&&/\breact\b(?![ -]*bits)/i.test(input))tech.react=true;
  if(tech.noJs)tech.cssOnly=true;
  return {clean:input,tech};
}
function compatible(meta,t){
  if(t.unknownWebgl&&meta.webgl!==null||t.engine&&meta.engine.toLowerCase()!==t.engine)return false;
  if(t.levels&&!t.levels.includes(meta.level)||t.omitLevels?.includes(meta.level))return false;
  if(t.webgl&&meta.webgl!==true||t.noWebgl&&meta.webgl!==false)return false;
  if(t.webgpu&&meta.engine!=='WebGPU'||t.noWebgpu&&['WebGPU','待核实','不适用'].includes(meta.engine))return false;
  if(t.canvas&&meta.engine!=='Canvas 2D'||t.svg&&meta.engine!=='SVG')return false;
  if(t.noCanvas&&!['DOM','SVG','CSS'].includes(meta.engine)||t.noSvg&&!['DOM','Canvas 2D','CSS','WebGL','WebGPU'].includes(meta.engine))return false;
  if(t.cssOnly&&!meta.cssOnly||t.noCss&&(meta.cssOnly||meta.engine==='待核实'))return false;
  if(t.noDeps&&!meta.cssOnly||t.noReact&&!meta.cssOnly&&!/原生 JS|JavaScript|CSS|Vue/.test(meta.stack))return false;
  if(t.react&&!/React/.test(meta.stack))return false;
  if(t.native&&!meta.cssOnly&&!/原生 JS|JavaScript/.test(meta.stack))return false;
  if(t.mobile&&!['有触控处理','可无鼠标展示'].includes(meta.mobile))return false;
  if(t.light&&!['低','中'].includes(meta.cost)||t.reduced&&meta.reduced!=='有减弱动效处理')return false;
  if(t.lowOnly&&meta.cost!=='低')return false;
  return true;
}
function parts(query){
  const {clean,tech}=technical(query);
  const omitted=[];
  const positive=clean.replace(negative,(_,part)=>{
    // A source exclusion alone must not turn “排除 React Bits 的背景” into a source inclusion.
    const sources=part.match(sourceRe)||[];
    if(sources.length){
      omitted.push(...sources);
      const tail=part.replace(sourceRe,' ').trim();
      if(/^(?:的|以外|之外)/.test(tail))return ' '+tail;
      omitted.push(tail);
    }else{
      const split=part.match(/^(.{1,25}?)的(.+)$/);
      if(split&&(find(typePatterns,split[2]).length||concepts.some(([p])=>p.test(split[1]))||find(typePatterns,split[1]).length||energetic.test(split[1])||/花哨|花里胡哨|过强|刺激|夸张|复杂|太炫/.test(split[1]))){
        omitted.push(split[1]);
        return ' '+split[2];
      }
      omitted.push(part);
    }
    return ' ';
  });
  return {positive:positive.trim(),negative:omitted.join(' '),tech};
}
export function inferFilters(query=''){
  const {positive,negative,tech}=parts(query);
  const sources=find(sourcePatterns,positive),excludedSources=find(sourcePatterns,negative);
  const raw=find(typePatterns,positive.replace(sourceRe,' ').replace(/(?:登录|注册)页(?:面)?/g,' ')), contextTypes=raw.filter(t=>['hero','ai'].includes(t));
  let selected=raw.filter(t=>!['hero','ai'].includes(t));
  if(!selected.length)selected=raw.filter(t=>t!=='hero'||/浏览全部|查看全部|列出全部|只看|只要|筛选|改看/.test(positive));
  const excludedTypes=negative.split(/和|及|、|或|与|\s+/).flatMap(part=>concepts.some(([re])=>re.test(part))?[]:find(typePatterns,part));
  const requireAI=/(?:只看|只要)\s*(?:AI|人工智能)\s*(?:界面|相关|专用)/i.test(positive);
  return {positive,negative,tech,sources,excludedSources,excludedTypes,types:selected,requireAI,contextTypes};
}
const typeNames={
  text:/text|word|heading|typewriter|title|letter|paragraph|counter/i,
  background:/background|aurora|waves?|beams?|lights?|galaxy|particles?|rays|hyperspeed|ether|gradient|silk|orb|plasma|lightning|glow|shader|floating lines/i,
  card:/card|bento/i,form:/input|dialog|form|select|field|switch|checkbox|radio|label/i,
  micro:/button|hover|magnet|tap|tooltip|toggle/i,scroll:/scroll|parallax|sticky|in view/i,
  loading:/load|spinner|skeleton|thinking|progress|shimmer/i,media:/carousel|image|gallery|photo|video/i,
  ai:/voice|agent|thinking|orb|chat|\bai\b|prompt/i,navigation:/menu|nav|tabs|dock|sidebar/i
};
const profiles=new WeakMap();
function profile(x){
  if(!profiles.has(x)){
    const name=x.name.toLowerCase(),desc=/^(场景空间与粒子交互|光影与粒子背景|组件状态切换|数据变化与悬停读数)[。.]?$/.test(x.description)?'':x.description||'';
    const tags=(x.tags||[]).filter(tag=>tag!==x.description?.replace(/[。.]$/,'')&&tag!==x.description&&
      !/^(场景空间与粒子交互|光影与粒子背景|组件状态切换|数据变化与悬停读数)$/.test(tag)).join(' ').toLowerCase();
    profiles.set(x,{name,compact:fold(name),id:fold(x.id),body:(name+' '+desc+(x.original||x.demo?' '+tags:'')+(x.demos?' '+x.demos.join(' '):'')).toLowerCase(),tags});
  }
  return profiles.get(x);
}
function iconIntentFilter(text,types){
  return /图标|\bicons?\b|lucide|hugeicons/i.test(text)&&!/浏览全部|查看全部/.test(text)?['icon']:types;
}
const indexes=new WeakMap();
function lookupIndex(items){
  if(!indexes.has(items)){
    const ids=new Map(),names=new Map();
    for(const x of items){
      ids.set(x.id.toLowerCase(),x);
      if(x.demos)for(const d of x.demos)if(!ids.has(d))ids.set(d,x);
      const k=x.name.toLowerCase();
      if(!names.has(k))names.set(k,[]);
      names.get(k).push(x);
    }
    indexes.set(items,{ids,names});
  }
  return indexes.get(items);
}
// A literal catalog lookup remains possible even when an example is not a motion candidate.
export const referenceLabels={static:'静态参考',feedback:'轻微反馈',shared:'同源示例',pending:'待核验',restricted:'授权受限'};
export function referenceIntent(query=''){
  const {positive}=parts(query);
  if(/轻微反馈|细微反馈/.test(positive))return 'feedback';
  if(/同源示例|重复示例/.test(positive))return 'shared';
  if(/待核验|待验证/.test(positive))return 'pending';
  if(/授权受限|受限静帧/.test(positive))return 'restricted';
  if(/静态(?:参考|样式|布局|图案|素材|背景|组件|案例|资源)|(?:只看|只要|浏览全部|查看全部)\s*静态|^静态$/.test(positive))return 'static';
  return '';
}
export function referenceLookup(items,query=''){
  const index=lookupIndex(items),key=query.trim().toLowerCase(),byId=index.ids.get(key);
  const found=byId?[byId]:index.names.get(key);
  return found?.every(x=>x.referenceKind)?found:[];
}
function preferenceScore(item,profile,prefs){
  if(!prefs?.size)return 0;
  const topic='type:'+item.types[0],total=prefs.get(topic)||0;
  const affinity=(prefs.get(topic+':'+profile.level)||0)/Math.max(1,total);
  const learned=Math.min(1,total/3)*Math.max(0,affinity-.35)*12;
  const familiar=Math.min(5,(prefs.get('id:'+item.id)||0)*2+
    Math.min(1,(prefs.get('source:'+item.sourceId)||0)*.15)+Math.min(2,prefs.get('study:'+item.study)||0));
  return Math.min(10,learned+familiar);
}
export function preferredLevel(type,prefs){
  if(!prefs?.size)return;
  const manual=amplitudeLevels.find(level=>prefs.has('preferred:'+level));
  if(manual)return manual;
  const topic='type:'+type,weight=prefs.get(topic)||0;
  // One accidental pick should never flip the preferred strength of an entire category.
  if(weight>=2.5)return amplitudeLevels.find(level=>(prefs.get(topic+':'+level)||0)/weight>=.67);
}
const objectWord=/卡片|卡组|标题|文字|按钮|背景|图表|导航|轮播|图标|输入框|表单|菜单|侧栏|边框|弹窗|cards?|buttons?|background|heading|\btext\b|chart|icon|navbar/i;
const gesture=/悬停|滑过|划过|移入|移出|点击时|指针|鼠标|轻触|按下时|滚动时|hover|on click/i;
const featureBreak=/以及|还有|加上|另外|搭配|同时需要|再配|并且|[，、,;；。+＋&]|(?<!柔|温|饱|平|缓)和|[与及或]|\band\b|\bor\b/i;
function branches(f){
  const features=f.positive.split(featureBreak).map(s=>s.trim()).filter(s=>{
    const text=s.replace(sourceRe,' ');
    return concepts.some(([p])=>p.test(text))||find(typePatterns,text).some(k=>!['ai','hero'].includes(k));
  });
  if(features.length>1&&features.filter(x=>objectWord.test(x)).length===1&&
      (/同时|且|兼具|带有|带.{1,15}的|(?:和|与|and).{1,9}的(?:卡片|背景|按钮|文字)/i.test(f.positive)||
       features.some(x=>!objectWord.test(x)&&gesture.test(x))&&!/[+＋]|另外|再配/.test(f.positive)))return [];
  const specific=features.filter(s=>concepts.some(([p])=>p.test(s)));
  return uniq(features.filter(s=>{
    if(specific.includes(s))return true;
    const subject=s.match(objectWord)?.[0].toLowerCase();
    if(subject&&!specific.some(t=>t.toLowerCase().includes(subject)))return true;
    return find(typePatterns,s).some(k=>!['ai','hero'].includes(k)&&!specific.some(t=>typePatterns[k].test(t)));
  }));
}
function semanticBody(item,p){
  // Some source entries share a category description. The object itself
  // must have evidence in its own name, example, or individual description.
  return p.body+' '+(item.demo||'').replace(/-/g,' ');
}
export function searchResources(items,query='',limit=Infinity,{includeGuides=false,browse=false,within,preferences}={}){
  const section=referenceIntent(query);
  if(section){
    const f=inferFilters(query.replace(/静态(?:参考|样式|素材|案例|资源|组件)|授权受限|受限静帧|待核验|待验证|轻微反馈|细微反馈|同源示例|重复示例/g,' '));
    return items.filter(x=>x.referenceKind===section&&compatible(materialProfile(x),f.tech)&&
      (!f.sources.length||f.sources.includes(x.sourceId))&&!f.excludedSources.includes(x.sourceId)&&
      (!f.types.length||f.types.some(t=>x.types.includes(t)))&&!f.excludedTypes.some(t=>x.types.includes(t))).slice(0,limit);
  }
  if(!within&&!browse){
    const look=lookupIndex(items),key=query.trim().toLowerCase();
    if(look.ids.has(key))return [look.ids.get(key)].slice(0,limit);
    if(look.names.has(key)&&(/\s|·/.test(key)||look.names.get(key).some(x=>x.guide||x.referenceKind)))
      return look.names.get(key).slice(0,limit);
  }
  const f=within?{...inferFilters(query),...within}:inferFilters(query);
  const text=f.positive.replace(sourceRe,' ').replace(/(?:登录|注册)页(?:面)?/g,' ').trim();
  const q=fold(text),q0=fold(query),excluded=fold(f.negative);
  const directory=browse||/^(?:浏览全部|查看全部|列出全部|全部案例|全部资源|所有案例|所有资源)/.test(query);
  const typeDirectory=directory&&Object.values(types).some(([title])=>text.endsWith(title));
  const guides=includeGuides||/指南|教程|入门|文档|get[ -]?started/i.test(text);
  const want=concepts.filter(([p,,label])=>p.test(text)&&!(p.source.startsWith('波纹')&&/语音|声波|录音|voice/i.test(text))&&
    !(label==='图表'&&/折线图|柱状图|面积图|雷达图|条形图|饼图|散点图|径向图|蜡烛图|(?:line|area|pie|bar|radar|scatter)[ -]?chart/i.test(text))&&
    !(p.source.startsWith('鼠标')&&/悬停|滑过|划过|移入|移出|hover/i.test(text)&&!/跟随|拖尾|尾迹/.test(text)));
  const ban=concepts.filter(([p,,label])=>p.test(f.negative)&&!(label==='图表'&&/(?:line|area|pie|bar|radar|scatter)[ -]?chart/i.test(f.negative)));
  const words=uniq((text.toLowerCase().match(/[a-z][a-z0-9-]*/g)||[]).filter(w=>w.length>2&&!/^(react|vue|html|css|next|nuxt|website|motion|effects?|animation|please|some|the|and|with|for|from|like|only|without|show|design|page|dark|light|demo|web)$/.test(w)));
  const pairs=uniq((text.match(/[\u4e00-\u9fff]{2,}/g)||[]).flatMap(w=>Array.from({length:w.length-1},(_,i)=>w.slice(i,i+2))))
    .filter(w=>!/动效|动画|效果|案例|特效|推荐|需要|组件|一个|适合|页面|效果|帮我|项目/.test(w));
  const style=calm.test(text)||/花哨|花里胡哨|夸张|过强|刺激|炫酷|酷炫|华丽/.test(f.negative)?-1:energetic.test(text)?1:0;
  const dashboard=/(?:vps|监控|运维|服务器|服务状态|数据大屏|仪表盘|数据看板|dashboard)/i.test(text);
  const contexts=uniq([...f.contextTypes,
    ...(dashboard?['chart','loading','card','layout','navigation']:[]),
    ...(/品牌|官网|首屏|落地页|首页|科技|未来|炫酷|酷炫|高级|极简|website/i.test(text)?['hero','background','text']:[]),
    ...(/图片|摄影|作品集|画廊|电商|商品|portfolio/i.test(text)?['media','card']:[]),
    ...(/后台|仪表盘|看板|dashboard/i.test(text)?['form','layout','navigation','micro']:[]),
    ...(/\bai\b|助手|智能|聊天|对话|生成式/i.test(text)?['ai']:[])]);
  const scopes=iconIntentFilter(text,f.types);
  const generic=!q||scene.test(text)||style||f.sources.length||f.excludedSources.length||f.excludedTypes.length||ban.length||Object.keys(f.tech).length;
  const requestedSymbol=/铃铛|爱心|星星|箭头|麦克风|相机|月亮|太阳|日历|图标.*(?:下载|上传)|齿轮|对勾|时钟|购物车|音量|bell|heart|arrow/i.test(text);
  const iconIntent=/图标|\bicons?\b|lucide|hugeicons/i.test(text),iconPack=/hugeicons/i.test(text)?'hugeicons':/lucide/i.test(text)?'lucide':'';
  // Exclude references before named matches, type ranking and multi-feature searches.
  items=items.filter(x=>!x.referenceKind);
  const named=items.filter(x=>{
    if(!f.sources.length||f.sources.includes(x.sourceId)){
      const p=profile(x);
      return p.id===q0||p.compact===q||(p.compact.length>5&&/[\s-]/.test(p.name)&&q.includes(p.compact));
    }
    return false;
  });
  // Only specific named requests are exact lookups. A broad term such as "carousel" can have variants.
  const exactId=items.find(x=>profile(x).id===q0);
  const namedOnly=!directory&&named.some(x=>profile(x).compact===q&&(x.original||/[\s-]/.test(x.name)));
  if(!directory&&/^(?:所有|任何|全部)?(?:动效|动画|特效|案例|动态效果|效果|motion|animations?)$/i.test(f.negative.trim()))return [];
  // "推荐某某动效" is not evidence that every animated item is relevant.
  if(!directory&&!within&&!exactId&&!namedOnly&&!want.length&&!scopes.length&&!contexts.length&&!style&&!f.sources.length){
    const residue=text.replace(/请|问|想要|我想|帮我|给我|给出|推荐|找一下|找|看看|直接|匹配|素材|资源|全部|更多|例子|案例|好看|优先|最合适|最匹配|设计感|动效|动画|交互|特效|效果|一个|一些|几种|几款|若干|[一二三四五六七八九十两\d]+[个项款种例]|可以|适合|好的|只要|只看|希望|展示|的|用|给|要|酷的|高质量|质量|视觉|明显|支持|实现|为主|优质|效果好|适配|端|或者|和|或|但|且|而且|建议|不要凑数|[，,、。！!\s]/g,'');
    if(/[\u4e00-\u9fff]{2}/.test(residue)&&!items.some(x=>profile(x).body.includes(residue)))return [];
  }
  // Search each requested feature independently. Keep the global bans and source
  // scope on every branch. A scene or an adjective alone is not another feature.
  if(!within&&!directory&&!exactId&&!namedOnly){
    const clauses=branches(f);
    if(clauses.length>1&&clauses.length<=12){
      const {sources,excludedSources,excludedTypes,negative,requireAI,tech}=f;
      const scope={sources,excludedSources,excludedTypes,negative,requireAI,tech};
      const theme=text.match(calm)?.[0]||text.match(energetic)?.[0]||'';
      // Recover local strengths after technical() strips them from the feature names.
      // A separate list of levels applies to all features. Bans always remain global.
      const strengths=new Map();
      if(tech.levels?.length>1){
        const raw=query.replace(/(轻微|明显|突出)\s*(?:或(?:者)?|和|、)\s*(?=轻微|明显|突出)/g,'$1 幅度');
        for(const part of raw.split(featureBreak)){
          const {positive,tech:local}=parts(part);
          if(local.levels&&clauses.includes(positive))strengths.set(positive,local.levels);
        }
      }
      const lists=clauses.map(s=>{
        const namedSources=find(sourcePatterns,s);
        const scopedTech=strengths.size>1&&strengths.has(s)?{...tech,levels:strengths.get(s)}:tech;
        return searchResources(items,theme+' '+s,limit,{within:{...scope,tech:scopedTech,sources:namedSources.length?namedSources:sources},includeGuides,preferences});
      });
      const picked=new Set();
      for(let i=0;lists.some(list=>i<list.length)&&picked.size<limit;i++){
        for(const list of lists)if(list[i])picked.add(list[i]);
      }
      return [...picked].slice(0,limit);
    }
  }
  const rows=[];
  for(const item of items){
    const p=profile(item);
    const exact=exactId===item||named.includes(item);
    if(exactId&&item!==exactId||namedOnly&&p.compact!==q)continue;
    if(item.guide&&(!guides&&!exact||f.tech.unknownWebgl||f.tech.engine||f.tech.levels||f.tech.omitLevels))continue;
    if(!directory&&!exact&&iconIntent&&(requestedSymbol||iconPack)&&item.study!=='symbol')continue;
    if(iconPack&&!exact&&item.series!==iconPack)continue;
    if(!directory&&!exact&&item.study==='symbol'&&!iconIntent&&!(f.sources.includes('au')&&!scopes.length&&!want.length))continue;
    if(!directory&&!exact&&iconIntent&&item.study==='symbol'){
      const terms=text.replace(/浏览全部|动效|图标|动画|特效|给我|推荐|只看|我要|搜索|找一下|查找|lucide|hugeicons|icons?|animate[ -]*ui/ig,' ').match(/[a-z]{3,}|[\u4e00-\u9fff]{2,}/ig)||[];
      if(terms.some(w=>/^[a-z]+$/i.test(w)||/通知|铃铛|爱心|点赞|星星|箭头|相机|麦克风|太阳|月亮|对勾|邮件|下载|上传|设置|电池|日历|搜索|主页|时钟|用户|文件|购物车|网络|加载|播放|删除|书本|消息|菜单|音量|复制/.test(w))&&!terms.some(w=>p.body.includes(w.toLowerCase())||/[\u4e00-\u9fff]/.test(w)&&pairs.some(k=>p.tags.includes(k)&&w.includes(k))))continue;
    }
    if(f.excludedSources.includes(item.sourceId)||f.sources.length&&!f.sources.includes(item.sourceId))continue;
    const meta=materialProfile(item);
    if(!compatible(meta,f.tech))continue;
    if(f.requireAI&&!item.types.includes('ai')||f.excludedTypes.some(t=>item.category===t||item.types.includes(t)&&typeNames[t]?.test(p.name)))continue;
    if(/悬停|鼠标|指针|hover|cursor/i.test(f.negative)&&/指针|悬停/.test(meta.trigger))continue;
    if(/闪烁|频闪|闪屏/.test(f.negative)&&/glitch|flash|sparkles|shimmer|lightning|flicker|strobe/.test(p.name))continue;
    const body=semanticBody(item,p);
    if(ban.some(([,pattern])=>pattern.test(body))||excluded&&p.compact.length>=4&&excluded.includes(p.compact))continue;
    if(energetic.test(f.negative)&&intense.test(p.name))continue;
    const kinds=scopes.filter(t=>item.types.includes(t)),ctx=contexts.filter(t=>item.types.includes(t));
    const signals=want.filter(([,re])=>re.test(body));
    const strong=signals.filter(([,re])=>re.test(p.name));
    const english=words.filter(w=>p.name.includes(w)||p.body.includes(w));
    const chinese=pairs.filter(w=>p.body.includes(w));
    const matchType=kinds.length>0;
    if(!exact&&scopes.length&&!matchType&&!(!directory&&strong.length&&(scopes.every(s=>['ai','hero','transition'].includes(s))||
      strong.some(([, ,label])=>label==='拖放排序')&&scopes.includes('card'))))continue;
    if(!exact&&want.length&&!signals.length&&!typeDirectory&&!(iconIntent&&item.study==='symbol'&&chinese.length))continue;
    if(!directory&&!exact){
      if(want.length>1&&signals.length<want.length&&
        /同时|兼具|兼有|必须|带有|带.{1,15}的|既要|并且|又[要有]|且|(?:和|与|and).{1,9}的(?:卡片|背景|按钮|文字)/i.test(text))continue;
      if(/极光|aurora/i.test(text)&&!signals.some(s=>s[2]==='极光'))continue;
      if(/(?:标题|文字|字体|文本|heading|\btext\b)/i.test(text)&&!item.types.includes('text')&&!typeNames.text.test(p.name))continue;
      if(/背景|background/i.test(text)&&!/鼠标|指针|光标|跟随/i.test(text)&&
         (!item.types.includes('background')||/button|input|heading|border|text|toast|chart|icon|avatar|badge|notification|card|pointer highlight|github stars|rating/.test(p.name)))continue;
      if(/磁吸|磁力|magnet/i.test(text)&&/按钮|button/i.test(text)&&!/magnetic button|^magnet$|^magnetic$|磁吸按钮/.test(p.name))continue;
      if(/(?:蜡烛|面积|柱状|条形|雷达|旭日|径向|折线|散点|树状|饼)图/.test(text)&&!signals.some(s=>s[2].endsWith('图')))continue;
      if(/鼠标|指针|拖尾|光标/.test(text)&&/粒子/.test(text)&&
        (!signals.some(s=>s[2]==='粒子')||!/cursor|pointer|hover|鼠标|指针/.test(p.body)))continue;
      if(/侧边栏|侧栏|sidebar/i.test(text)&&(!/sidebar|侧栏/.test(p.name)||
        /折叠|收起|展开/.test(text)&&!/collaps|expand|折叠/.test(p.body)))continue;
      if(/登录|注册|sign in|sign up|login/i.test(text)&&!/input|login|sign in|sign up|code slots/.test(p.name))continue;
      if(/拖尾|尾迹/.test(text)&&!/(?:cursor|trail|ribbons|指针轨迹|鼠标轨迹)/.test(p.name))continue;
      if(/排序/.test(text)&&want.length===1&&!/kanban|reorder|sortable|排序/.test(p.body))continue;
      if(/图表|chart/i.test(text)&&!f.contextTypes.includes('hero')&&/marketing hero/.test(p.name))continue;
      if(scopes.includes('micro')&&/按钮|button/i.test(text)&&!/(button|magnet(?! lines)|按钮|点击反馈|click spark)/.test(p.body))continue;
      if(scopes.includes('card')&&!/\bcards?\b|bento|tile|kanban|sortable|卡片|卡组/.test(p.body))continue;
      if(/折线图|line chart/i.test(text)&&/tooltip|indicator|reference line|grid line|bar chart|pie chart/.test(p.name))continue;
      if(scopes.includes('card')&&/悬停|滑过|划过|移入|hover/i.test(text)&&!/hover|tilt|glare|spotlight|wobble|magic card|悬停|聚光|倾斜/i.test(p.body))continue;
      if(scopes.length===1&&scopes[0]==='background'&&/button|input|heading|border|text|toast|chart|icon|avatar|badge|notification|card|pointer highlight|github stars|rating/.test(p.name)&&!strong.length)continue;
      if(!want.length&&!matchType&&!generic&&!english.length&&!chinese.length)continue;
      if(!want.length&&!scopes.length&&dashboard&&!item.types.some(k=>['chart','loading','card','layout','navigation','background','text'].includes(k)))continue;
      if(!want.length&&!scopes.length&&contexts.length&&!ctx.length&&!english.length&&!chinese.length)continue;
      if(!want.length&&!scopes.length&&words.length&&!english.length&&!chinese.length&&!contexts.length&&!f.sources.length)continue;
    }
    let score=(exact?500:0)+strong.length*34+signals.length*19+(want.length>1&&signals.length===want.length?60:0)+kinds.length*7+Math.min(2,ctx.length)*4;
    score+=english.reduce((n,w)=>n+(p.name.includes(w)?10:2),0)+Math.min(12,chinese.length*3);
    if(item.preview)score+=3;
    if(dashboard&&!scopes.length){
      if(item.types.includes('chart'))score+=18;
      if(/analytic|dashboard|line.chart|area.chart|number|counter|metrics|status|progress/i.test(p.name))score+=9;
      if(item.types.includes('drag')||/ken.burns|kanban|reorder|avatar|login|gallery|signup/i.test(p.name))score-=32;
    }
    if(!directory){
      const preferred=!style&&!f.tech.levels&&preferredLevel(item.types[0],preferences);
      const visual=preferred?(meta.level===preferred?12:0):({突出:12,明显:6,轻微:-3}[meta.level]||0);
      if(style>=0)score+=({突出:4,清晰:3,需复核:-5,同类示意:-3}[meta.quality]||0);
      score+=style<0?(meta.level==='轻微'?4:meta.level==='突出'?-5:0):visual*(style>0?1.5:1);
      if(f.tech.light&&meta.cost==='低')score+=8;
      if(!style&&!f.tech.levels)score+=preferenceScore(item,meta,preferences)*(preferred ? .35 : 1);
    }
    if(item.study==='symbol'&&!iconIntent)score-=40;
    if(/通知|toast/i.test(text)){
      const state=['成功','失败','错误','提醒','警告','信息','加载','异步','撤销','进度'].find(k=>text.includes(k));
      if(state){
        const key={成功:'success',失败:'error',错误:'error',提醒:'info',警告:'warning',信息:'info',加载:'loading',异步:'promise',撤销:'action',进度:'loading'}[state];
        if(p.name.includes(key))score+=84;
        else if(item.sourceId==='sonner'&&/success|error|warning|info|promise|loading/.test(p.name))continue;
      }
    }
    if(item.sourceId==='dnd'&&/collision|debug|reproduction|disabled|iframe|virtual/.test(p.name)&&!english.length)score-=30;
    if(item.study==='symbol'&&requestedSymbol&&!/off|ring|slash|disable/i.test(p.name))score+=11;
    if(item.demo&&item.tags.some(w=>w.length>1&&text.toLowerCase().includes(w.toLowerCase())))score+=item.study==='symbol'?22:5;
    if(item.types.includes('drag')&&/sortable list|kanban board|reorder items/i.test(p.name))score+=15;
    if(item.types.includes('chart')&&/analytics chart|simple (line|bar) chart/i.test(p.name))score+=12;
    if(/通知|toast/i.test(text)&&/swipe toast|toast success/i.test(p.name))score+=12;
    if(item.original){
      if(item.tags.some(w=>fold(w).length>=2&&q.includes(fold(w))))score+=19;
      if(q.length>=2&&p.compact.includes(q))score+=32;
    }
    if(kinds.some(k=>typeNames[k]?.test(p.name)))score+=15;
    // In "卡片悬停", the card is the object and hover describes its behavior.
    if(scopes.includes('card')&&scopes.includes('micro')&&item.types.includes('card'))score+=16;
    if(kinds.length>1)score-=5*(kinds.length-1);
    if(/悬停|hover/i.test(text)&&/hover|tilt|glare|spotlight|magnet/.test(p.name))score+=10;
    if(/加载/.test(text)&&/loader|skeleton|spinner/.test(p.name))score+=14;
    if(/AI\s*(助手|对话|语音|思考)/i.test(text)&&/voice|thinking|chat/.test(p.name))score+=12;
    if(style)score+=style*((intense.test(p.name)?13:0)-(subtle.test(p.body)?7:0));
    if(/炫酷|酷炫|华丽|震撼/.test(text)&&/^(?:rb-hyperspeed|ac-vortex|rb-liquid-ether)$/.test(item.id))score+=7;
    if(/按钮|button/i.test(text))score+=/button/.test(p.name)?20:/magnet lines|border trail/.test(p.name)?-25:0;
    if(/拖尾|尾迹/.test(text)&&/trail|ghost cursor|ribbons|swarm cursor/.test(p.name))score+=18;
    if(/鼠标|光标|拖尾/.test(text)&&/border trail/.test(p.name))continue;
    if(/磁吸.*按钮|磁力.*按钮|按钮.*磁吸/.test(text)&&/magnet lines/.test(p.name))continue;
    if(/语音|声波/.test(text)&&!/voice|audio|signal orb|声波|语音|话筒/.test(p.body))continue;
    if(/滚动/.test(text)&&item.types.includes('scroll'))score+=9;
    if(/按钮/.test(text)&&item.types.includes('micro'))score+=3;
    rows.push({item,score,exact,topics:[...kinds.filter(k=>typeNames[k]?.test(p.name)),...strong.map(x=>x[2])]});
  }
  rows.sort((a,b)=>b.score-a.score||a.item.name.localeCompare(b.item.name)||a.item.id.localeCompare(b.item.id));
  // Reward different requested features and preview families, without admitting an out-of-scope item.
  const first=[],seen=new Map(),uses=k=>seen.get(k)||0;
  if(!directory)while(rows.length&&first.length<Math.min(limit,20)){
    let top=0,best=-Infinity;
    for(const [i,{score,item,topics}] of rows.entries()){
      const utility=score+(topics.some(t=>!uses('topic/'+t))?38:0)
        -Math.min(4,uses(item.sourceId))*3-(item.studyGroup&&uses(item.studyGroup)?28:0)-Math.min(3,uses(item.study||item.id))*4-Math.min(2,uses(item.name))*4;
      if(utility>best){best=utility;top=i}
    }
    const [row]=rows.splice(top,1);
    for(const k of [row.item.name,row.item.sourceId,row.item.study||row.item.id,row.item.studyGroup,...row.topics.map(t=>'topic/'+t)])seen.set(k,uses(k)+1);
    first.push(row);
  }
  return first.concat(rows).slice(0,limit).map(r=>r.item);
}

export function matchReason(item,query=''){
  const positive=parts(query).positive;
  const matched=concepts.filter(([p,re])=>p.test(positive)&&re.test(profile(item).body)).map(x=>x[2]);
  const role=types[item.types.find(t=>typePatterns[t]?.test(positive))||item.types[0]]?.[0];
  const hook=matched.slice(0,2).join('、')||role;
  if(/[\u4e00-\u9fff]/.test(item.description))return item.description;
  return (hook&&hook!=='其他'?'适合「'+hook+'」方向。':'')+item.description.split(/\. (?:Built|This|It |The )/)[0].slice(0,125);
}
export function userSearchText(transcript) {
  let previous;
  const users=[];
  let reset=0;
  for(const turn of transcript){
    if(turn.role==='assistant'){previous=turn;continue}
    if(!turn.content)continue;
    if(previous?.mode==='browse'&&(referenceIntent(previous.browseQuery)||referenceIntent(users.at(-1))))users.length=0;
    const choice=turn.content.trim().match(/^([1-4])(?:[.、。]|\s|$)/);
    const selected=choice && previous?.options?.[Number(choice[1])-1];
    users.push(selected ? selected+' '+turn.content : turn.content);
  }
  // Refining a source preserves the requested effect, and replacing a type preserves the source.
  for(let i=1;i<users.length;i++){
    if(/^(?:浏览全部|查看全部|列出全部|全部案例|全部资源|所有案例|所有资源)/.test(users[i])){reset=i;continue}
    if(!/^(?:只看|只要|改为|改看|换成|筛选)/.test(users[i]))continue;
    const prior=users.slice(reset,i).join('，'),f=inferFilters(users[i]);
    reset=i;
    const onlyFilter=!f.types.length&&!concepts.some(([p])=>p.test(f.positive));
    if(f.sources.length&&onlyFilter)users[i]=prior.replace(sourceRe,' ')+'，'+users[i];
    else if(!f.sources.length){
      const {positive,negative}=parts(prior);
      const sources=positive.match(sourceRe)||[];
      const bans=!concepts.some(([p])=>p.test(negative)&&p.test(users[i]))?[negative].filter(Boolean):negative.match(sourceRe)||[];
      const old=technical(prior).tech;
      const tech={noWebgl:'不要WebGL',webgl:'WebGL',noWebgpu:'不要WebGPU',webgpu:'WebGPU',noCanvas:'不要Canvas',canvas:'Canvas',noReact:'不要React',noSvg:'不要SVG',svg:'SVG',cssOnly:'纯CSS',mobile:'移动端',noDeps:'零依赖',light:'低开销',lowOnly:'只要低开销',reduced:'减少动效',noJs:'不要JS',noCss:'不要CSS',native:'原生JS'};
      const opposites={
        noWebgl:['webgl'],webgl:['noWebgl','noCanvas','noJs','cssOnly','canvas','svg','webgpu'],
        noWebgpu:['webgpu'],webgpu:['noWebgpu','noCanvas','noJs','cssOnly','canvas','svg','webgl'],
        noCanvas:['webgl','webgpu','canvas'],canvas:['noCanvas','cssOnly','noJs','webgl','webgpu','svg'],
        noReact:['react'],noSvg:['svg'],svg:['noSvg','cssOnly','canvas','webgl','webgpu'],
        cssOnly:['webgl','webgpu','canvas','svg','noCss'],noJs:['webgl','webgpu','canvas'],noCss:['cssOnly']
      };
      const kept=Object.entries(tech).filter(([key])=>old[key]&&!opposites[key]?.some(k=>f.tech[k])).map(([,value])=>value);
      if(!f.tech.levels){
        for(const level of old.levels||[])if(!f.tech.omitLevels?.includes(level))kept.push('幅度'+level);
      }
      for(const level of old.omitLevels||[])if(!f.tech.levels?.includes(level))kept.push('排除幅度'+level);
      if(!f.tech.engine&&!f.tech.webgl&&!f.tech.webgpu&&!f.tech.noWebgl&&!f.tech.noWebgpu&&!f.tech.svg&&!f.tech.canvas&&!f.tech.cssOnly){
        if(old.engine)kept.push('绘制方式 '+old.engine);
        if(old.unknownWebgl)kept.push('绘制方式待核实');
      }
      const refine=onlyFilter&&Object.keys(f.tech).length;
      users[i]=[refine?positive:'',users[i]+' '+(refine?'':uniq(sources).join(' ')),...kept,...(bans.length?['排除 '+uniq(bans).join(' ')]:[])].filter(Boolean).join('，');
    }
  }
  return users.slice(Math.max(0,reset)).filter(t=>!/^([1-4]|更多|下一批|再来|换一批|直接推荐|继续推荐|继续)[。！! ]*$/.test(t.trim())).join('，');
}
