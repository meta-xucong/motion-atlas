const questions = {
  scene: {
    question: '这些动效主要用在哪类页面或区域？',
    options: ['品牌官网 / 落地页', '产品后台 / 仪表盘', 'AI 对话 / 生成界面', '其他场景']
  },
  style: {
    question: '你希望整体呈现哪种视觉风格？',
    options: ['克制简洁', '科技感 / 未来感', '活泼有趣', '高级质感 / 品牌感']
  },
  stack: {
    question: '项目主要使用哪种前端技术？',
    options: ['React / Next.js', 'Vue / Nuxt', '原生 HTML / CSS', '暂未确定']
  },
  motion: {
    question: '你更希望优先找哪一类动效？',
    options: ['首屏背景 / 文字', '卡片展示', '按钮 / 导航等微交互', 'AI 状态 / 加载']
  }
};

export function localInterview(transcript, catalog, localMatch) {
  const users = [];
  let previous;
  for (const m of transcript) {
    if (m.role === 'assistant') previous = m;
    else {
      const choice = m.content.trim().match(/^([1-4])(?:[.、。]|\s|$)/);
      users.push(choice && previous?.options?.[Number(choice[1])-1]
        ? previous.options[Number(choice[1])-1] + ' ' + m.content : m.content);
    }
  }
  const text = users.join(' ');
  const asked = transcript.filter(m => m.role === 'assistant' && m.focus && m.focus !== 'none').map(m => m.focus);
  const more = /更多|下一批|再来|继续推荐|换一批/.test(users.at(-1) || '');
  const direct = more || /直接推荐|直接给|不用问|跳过提问|马上推荐|先推荐/.test(text);
  const known = {
    scene: /官网|落地页|首页|后台|仪表盘|聊天|对话|生成界面|营销|产品页|dashboard|landing/i.test(text),
    style: /简洁|克制|科技|未来|活泼|有趣|高级|质感|品牌|柔和|极简|暗色|明亮|炫酷/i.test(text),
    stack: /react|next\.?js|vue|nuxt|html|css|svelte|原生|未确定/i.test(text),
    motion: /背景|文字|标题|卡片|按钮|导航|微交互|加载|思考|语音|首屏|动画类型/.test(text)
  };
  const focus = ['scene','style','stack','motion'].find(k => !known[k] && !asked.includes(k));
  if (!direct && focus && asked.length < 3) {
    return { phase:'ask', focus, ...questions[focus], summary:'已记录当前想法，继续确认影响选材的需求。', matches:[] };
  }
  const placement = {
    hero:'品牌首屏或章节开头', text:'标题或短文案', background:'页面背景',
    card:'产品或功能展示卡片', micro:'按钮、导航或状态反馈', ai:'AI 对话或生成状态区域'
  };
  const shown = new Set(transcript.filter(m=>m.role==='assistant').flatMap(m=>m.shownIds || []));
  const candidates = more ? catalog.filter(x=>!shown.has(x.id)) : catalog;
  const matches = localMatch(text, candidates).slice(0,20).map(m => {
    const item = catalog.find(x => x.id === m.id);
    return { id:m.id, reason:item.description, placement:placement[item.category],
      tradeoff:'本地规则匹配，请结合项目性能和授权核对。' };
  });
  return { phase:'recommend', focus:'none', question:'', options:[],
    summary:matches.length ? '以下根据已提供的信息进行本地规则匹配，Codex 当前不可用。' : '当前目录中的案例已全部展示，可以调整偏好重新匹配。', matches };
}
