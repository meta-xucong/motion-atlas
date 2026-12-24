"""Refresh Motion Atlas metadata. No application code is fetched or executed.
Run with Python 3.10+ from the checkout. Use --cached only to replay an audit.
Package snapshots for icon shapes are checked against their pinned digests.
"""
import argparse, base64, collections, concurrent.futures, datetime, hashlib, io
import json, re, tarfile, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.local-motion' / 'audit23'
CACHE.mkdir(exist_ok=True, parents=True)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--cached', action='store_true')
parser.add_argument('--write', action='store_true', help='Save the current public index after validation')
args = parser.parse_args()
hosts = dict(rb='reactbits.dev', ac='ui.aceternity.com', mp='motion-primitives.com',
             cu='www.cult-ui.com', au='animate-ui.com', ld='libraries.dev',
             motion='motion.dev', magic='magicui.design', shadcn='ui.shadcn.com',
             embla='www.embla-carousel.com', dnd='examples.dndkit.com',
             sonner='sonner.emilkowal.ski', recharts='recharts.github.io', tailwind='tailwindcss.com')
names = dict(rb='React Bits', ac='Aceternity UI', mp='Motion Primitives', cu='Cult UI', au='Animate UI',
             ld='Libraries.dev', motion='Motion', magic='Magic UI', shadcn='shadcn/ui',
             embla='Embla Carousel', dnd='dnd kit', sonner='Sonner', recharts='Recharts', tailwind='Tailwind CSS')
def site(src): return 'https://' + hosts[src]
sources = {s+'-sitemap.xml': site(key)+'/sitemap.xml'
           for s,key in zip('rb ac cu au ld sh mo re'.split(),'rb ac cu au ld shadcn motion recharts'.split())}
sources.update({
 'mp.html':site('mp')+'/docs','ac.json':site('ac')+'/api/components',
 'ac-index.json':site('ac')+'/registry/index.json','au-icons.html':site('au')+'/docs/icons/lucide-icons',
 'au-huge.html':site('au')+'/docs/icons/hugeicons','au-vue.html':site('au')+'/docs/vue/icons/lucide-icons',
 'au-vhuge.html':site('au')+'/docs/vue/icons/hugeicons','ld-llms.txt':site('ld')+'/llms.txt',
 'magic-raw.json':'https://raw.githubusercontent.com/magicuidesign/magicui/main/registry.json',
 'emb-ex.html':site('embla')+'/docs/examples/predefined','emb.html':site('embla')+'/',
 'dnd-ex.html':site('dnd')+'/', 'sh.json':site('shadcn')+'/r/index.json',
 'sh-git.json':'https://api.github.com/repos/shadcn-ui/ui/git/trees/main?recursive=1',
 'mo.html':site('motion')+'/examples', 're.html':site('recharts')+'/en-US/examples/',
 'son.html':site('sonner')+'/', 'son-toast.html':site('sonner')+'/toast',
 'tw-behavior.html':site('tailwind')+'/docs/transition-behavior', 'tw.html':site('tailwind')+'/docs/animation','tw-transitions.html':site('tailwind')+'/docs/transition-property',
 'lu-license':'https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE',
 'huge-license':'https://raw.githubusercontent.com/hugeicons/hugeicons/main/LICENSE.md',
 'fonts.json':'https://api.fontsource.org/v1/fonts','lu-sitemap.xml':'https://lucide.dev/sitemap.xml'
})
for repo in re.findall(r'url: "https://github.com/([^"]+)"',(ROOT/'design-tools.mjs').read_text(encoding='utf8')):
    sources['repo-'+repo.rsplit('/',1)[1]+'.md']='https://raw.githubusercontent.com/'+repo+'/HEAD/README.md'
packages = {
 'hugeicons':('1.2.37','PtvG5JJqiqeHLwzM5A0B8bQ+ODsK15T6BNjNsAWC48vuVcBKD8GsfBydKZhHmeLYCWCaF7gOjy+wGbnPZUwnmA=='),
 'lucide':('1.2.169','GnhLzCgHttslo1V6BpHHDVh12jlEoG0xkpSxrCjMU4k3iJBBeWrOudNNgc6xmfDZ3NDc8LSy2kOrsGmwNgI9TQ==')
}
for n,(v,_) in packages.items():
    sources[f'iconify-json-{n}-{v}.tgz']=f'https://registry.npmjs.org/@iconify-json/{n}/-/{n}-{v}.tgz'

def fetch(k):
    if args.cached:
        if not (CACHE/k).is_file(): raise RuntimeError('Missing snapshot: '+k)
        return
    for trial in range(3):
        try:
            req=urllib.request.Request(sources[k],headers={'User-Agent':'MotionAtlas-Catalog/2.0'})
            with urllib.request.urlopen(req,timeout=35) as resp:
                body=resp.read(24000000)
                if not body or len(body)==24000000: raise ValueError(sources[k])
                if k=='dnd-ex.html':
                    domain=urlsplit(resp.url).hostname
                    if domain!='examples.dndkit.com' and not domain.endswith('.chromatic.com'): raise ValueError(domain)
                    sources['dnd-index.json']='https://'+domain+'/index.json'
                (CACHE/k).write_bytes(body)
            return
        except Exception:
            if trial==2: raise
sources['dnd-index.json']='https://main--5fc05e08a4a65d0021ae0bf2.chromatic.com/index.json'
fetch('dnd-ex.html')
with concurrent.futures.ThreadPoolExecutor(6) as pool: list(pool.map(fetch,[k for k in sources if k!='dnd-ex.html']))
from functools import lru_cache
@lru_cache(None)
def read(n):return (CACHE/n).read_text(encoding='utf8')
def data(n):return json.loads(read(n))
@lru_cache(None)
def xml(k):
    return sorted(set(urlsplit(x).path.rstrip('/') for x in re.findall(r'<loc>([^<]+)',read(k+'-sitemap.xml'))))
class Page(HTMLParser):
    def __init__(self, key):
        super().__init__()
        self.links,self.icons,self.h3=[],[],[]
        self.feed(read(key+'.html'))
    def handle_starttag(self, tag, attributes):
        a=dict(attributes)
        if tag=='a' and 'href' in a:self.links.append(a['href'].rstrip('/'))
        if tag=='button' and 'title' in a and 'aria-pressed' in a:self.icons.append(a['title'])
        if tag=='h3' and 'id' in a:self.h3.append(a['id'])
def title(slug):
    s=re.sub(r'([a-z])([A-Z])',r'\1 \2',slug).replace('-',' ').replace('_',' ').split()
    return ' '.join(t[:1].upper()+t[1:] if t not in ('ai','ios','svg','cta','fx','rtl','css','otp','3d','ui') else ('iOS' if t=='ios' else t.upper()) for t in s)
def slug(s):return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def check(ok,why):
    if not ok:raise ValueError(why)
index=json.loads((ROOT/'resources.json').read_text(encoding='utf8'))
for item in index['items']:item.pop('studyGroup',None)
base=[dict(x) for x in index['items'] if 'demo' not in x]
for x in base:
    if x['sourceId']=='au': x.pop('variants',None)
    if re.search(r'kanban|sortable|reorder|drag-and-drop',x['id']) and 'drag' not in x['types']:x['types'].append('drag')
    if re.search(r'-chart|illustration-graph',x['id']) and 'chart' not in x['types']:x['types'].append('chart')
records={x['id']:x for x in base}
def path(x):return urlsplit(x['url']).path.rstrip('/')
def verify(src,links):
    current={path(x) for x in base if x['sourceId']==src}
    check(links and links==current,f'{src}: review new or retired URLs and assign a renderer first: {links ^ current}')
verify('rb',{p for p in xml('rb') if re.match(r'^/(text-animations|animations|components|micro|backgrounds)/',p)})
verify('cu',{p for p in xml('cu') if p.startswith('/docs/components/')})
verify('mp',{p for p in Page('mp').links if p.startswith('/docs/') and p!='/docs/installation'})
kinds={
 'symbol':('icon','图标描边、位移与回弹'), 'auras':('background','光影与粒子背景'),
 'deviceInput':('ai','设备输入反馈模拟，不调用摄像头、传感器或麦克风'), 'plot':('chart','数据变化与悬停读数'),
 'swipe':('media','滑动切换画面'), 'drag':('drag','拖拽与落点反馈'), 'notice':('micro','消息入场与收起'),
 'letters':('text','文字编排与变化'), 'web':('layout','页面区块与内容切换'), 'ui':('form','组件状态切换'),
 'motion':('transition','过渡与运动轨迹'), 'mask':('transition','遮罩转场'), 'light':('card','卡片光影与角度'),
 'touch':('micro','指针与操作反馈'), 'wait':('loading','进度与等待反馈'), 'depth':('scroll','滚动与层次变化'),
 'particles':('background','场景空间与粒子交互'), 'chat':('ai','对话与助手状态'), 'tree':('layout','分栏与层级展开')
}
patterns={
 'text':r'text|word|letter|typ|number|counter|ticker|font|characters|scramble|hyper',
 'card':r'card|bento|tilt|tweet','navigation':r'menu|nav|tabs|dock|pagination|breadcrumb|sidebar|toolbar',
 'loading':r'load|progress|spinner|skeleton|shimmer|suspense|wait',
 'micro':r'hover|magnet|button|click|cursor|tooltip|toggle|focus|pointer|press|ripple|toast|toast|spring|tap|switch',
 'media':r'image|photo|gallery|carousel|video|lightbox|picture|film|coverflow|slide|poster',
 'scroll':r'scroll|sticky|parallax|pinning','layout':r'grid|layout|bento|stack|section|wall|spacing|column|table',
 'background':r'background|pattern|particles|globe|meteors|rays|stars|veil|warp|shader|texture|matrix|retro-grid',
 'hero':r'hero|landing|headline|banner','form':r'field|input|checkbox|radio|select|form|login|sign-?up|otp|slider|dialog|popover|prompt',
 'ai':r'chat|agent|bot-|voice|orb|prompt|^ai-|intelligence','drag':r'drag|reorder|sortable|drop-target',
 'transition':r'transition|animate|morph|reveal|flip|collapse|expand|accordion|stagger|fade|motion|transform|curtains'
}
def classify(k):
    fixes={'noise-texture':'auras','number-ticker':'letters','spinning-text':'letters','sparkles-text':'letters',
           'flickering-grid':'auras','ripple':'touch','speed-counter':'letters','animate-view-types':'motion',
           'scroll-progress':'depth','scroll-linked-with-spring':'depth','number-price-switcher':'letters',
           'number-radix-slider':'letters','dots-morph-button':'ui','keyframes-wildcards':'motion',
           'gooey-dropdown':'ui','imagine-dock':'ui','fluid-notch':'ui','gta-vi-poster':'depth',
           'text-3d-flip':'letters','hold-to-confirm':'ui','add-to-basket':'ui','footer-newsletter':'web',
           'chat-conversation':'chat','dynamic-island':'ui','flipping-images-with-bar':'swipe',
           'folder-with-files':'tree','world-map-illustration':'particles','keyframes':'motion',
           'ios-slider':'ui','scroll-based-velocity':'depth','animated-beam':'touch'}
    if k in fixes:return fixes[k]
    for n,pat in [
        ('mask',r'curtains|wipe|mask-transition|page-curtain'),
        ('notice',r'toast|notification'),('plot',r'line-graph|sparkline|^chart$'),
        ('swipe',r'carousel|gallery|ticker(?!.*number)|lightbox|card-stack|stack-cards|coverflow|image.*slider|compare-slider|reveal-slider|logo-ticker|marquee|compare|thumbnail'),
        ('drag',r'(^|-)drag($|-)|reorder|sortable'),
        ('particles',r'particle|^three|^vgpu|confetti|globe|filings|^orb|voice-orb|icon-cloud|^orbit|map$|apple-intelligence|apple-watch|cool-mode|gravity-trail'),
        ('touch',r'cursor|pointer|magnet|hover-grid|^lens|image-wave|hover-image|paper-plane|motion-path|beam$|path-|bezier|spring|dots-morph|glare|spark|ripple|matrix-trail|speed-counter'),
        ('wait',r'load|spinner|suspense|progress|skeleton|shimmer$'),
        ('depth',r'scroll|parallax|sticky|pinning|shrink-header'),
        ('light',r'tilt|card|flare|depth-deck|shine-border|beam-border|shadow-box|gradient-border'),
        ('ui',r'button|dialog|input|tabs|toast|menu|switch|sheet|badge|^dock|modal|palette|tooltip|toggle|accordion|checkbox|radio|^base-|^radix-|^clerk-|selection|context|popover|slider|waitlist|signup|copy|light-switch|nav-|theme|avatar|toggle|badge'),
        ('letters',patterns['text']+'|highlighter|count|word|typing|3d-flip|readout|stat|split-reveal'),
        ('auras',patterns['background']+'|noise|backlight|dither|conic-gradient|^ripple$'),
        ('web',r'bento|footer|faq|hero|cta|pricing|section|testimonial|newsletter|list|grid|stack|app-store|iphone|android|safari|video|terminal|tree|layers|scatter|comparison|banner|stream|multi-state'),
    ]:
        if re.search(pat,k):return n
    return 'motion'

def add(src,key,url,kind=None,label=None,*,hint='',tags=(),variants=None,group='',id=None):
    rid=id or src+'-'+slug(key)
    check(rid not in records and re.fullmatch('[a-z0-9-]+',rid),rid)
    check(re.fullmatch('[a-zA-Z0-9_/ .:?-]+',key),key)
    kind=kind or classify(key)
    default,desc=kinds[kind]
    types=[default]
    if kind!='symbol':
        types+= [k for k,p in patterns.items() if k not in types and re.search(p,group+' '+key) and not(kind=='plot' and k in ['background','text','loading'])]
    if kind=='letters':types=[t for t in types if t!='background']
    if kind=='drag':types+=['card','micro']
    if group=='blocks' or group=='sections':types+=['layout']
    if 'hero' in group:types+=['hero']
    if kind=='plot':
        tags=[*tags, next((cn for word,cn in [('radar','雷达图'),('radial','径向图'),('bar','柱状图 条形图'),('area','面积图'),('line','折线图'),('scatter','散点图'),('pie','饼图'),('treemap','树状图'),('sunburst','旭日图'),('candle','K线 蜡烛图'),('tooltip','悬浮提示')] if word in key),'数据可视化')]
    if kind=='symbol':
        tags=[*tags,*[cn for word,cn in [('bell','通知 铃铛'),('heart','爱心 点赞'),('star','星星 收藏'),('arrow','箭头'),('camera','相机'),('mic','麦克风'),('lock','锁'),('cloud','云'),('sun','太阳'),('moon','月亮'),('check','对勾'),('mail','邮件'),('download','下载'),('upload','上传'),('settings','设置'),('battery','电池'),('calendar','日历'),('search','搜索'),('home','主页'),('house','主页'),('clock','时钟'),('user','用户'),('file','文件'),('cart','购物车'),('wifi','网络'),('loader','加载'),('chart','图表'),('play','播放'),('trash','删除'),('book','书本'),('message','消息'),('menu','菜单'),('volume','音量'),('copy','复制')] if word in key]]
    if kind=='ui' and 'navigation'in types:types=['navigation']+types
    name=label or title(key)
    text=hint or desc
    row=dict(id=rid,name=name,source=names[src],sourceId=src,category=types[0],types=list(dict.fromkeys(types)),
             description=text+'。', tags=list(dict.fromkeys([*tags,desc,group] if group else [*tags,desc])),
             url=site(src)+url,preview=False,study=kind,demo=key)
    if variants:row['variants']=variants
    if group:row['series']=group
    if src=='motion' or (src=='ac' and '/blocks/' in url):row['access']='部分内容需授权'
    records[rid]=row
    return row

# Public navigation and the provider's registry disagree about these legacy slugs.
ac_redirect={'grid':'grid-and-dot-backgrounds','glowing-stars':'glowing-stars-effect',
 'parallax-scroll-2':'parallax-scroll','input':'signup-form','label':'signup-form',
 'globe':'github-globe','shooting-stars':'shooting-stars-and-stars-background',
 'stars-background':'shooting-stars-and-stars-background','cover':'container-cover'}
acpaths=set(xml('ac'))
for x in base:
    if x['sourceId']!='ac':continue
    old=path(x).split('/')[-1]
    if old in ac_redirect:x['url']=site('ac')+'/components/'+ac_redirect[old]
    if x['name']=='Moving Line':
        x['url']=site('ac')+'/components'
        x['variants']={'Registry':site('ac')+'/api/components'}
    check(path(x) in acpaths,x['url'])
registered={r['name'] for r in data('ac.json')['components']}
check(len(registered)==115,'Review new Aceternity API items')
existing={path(x) for x in base if x['sourceId']=='ac'}
for p in sorted(acpaths):
    name=p.split('/')[-1]
    if p.startswith('/components/') and p not in existing and name not in ('add-utilities','cli','install-nextjs','install-tailwindcss'):
        add('ac',name,p,'light' if 'card' in name else 'web',group='components')
    elif p.startswith('/interactions/') or p.startswith('/labs/'):
        add('ac',name,p,group=p.split('/')[1],id='ac-'+p.split('/')[1]+'-'+name)
    elif p.startswith('/blocks/') and p.count('/')==3:
        g=p.split('/')[2]
        kind={'shaders':'auras','text-animations':'letters','backgrounds':'auras','cards':'light',
              'login-and-signup-sections':'ui','sidebars':'tree','faqs':'ui','navbars':'ui','illustrations':classify(name)}.get(g,'web')
        if g=='illustrations' and kind=='motion':kind='web'
        if g=='logo-clouds' and 'marquee' in name:kind='swipe'
        if g=='contact-sections':kind='ui'
        add('ac',name,p,kind,group=g,id='ac-block-'+name)
check(all('/interactions/'+x['name'] in acpaths for x in data('ac-index.json')['items'] if x['type']=='registry:component'),'Review interaction registry')
for name,desc in [('mood-recognition','情绪识别，表情和状态随位置变化'),('voice-position','声源方位，追踪左右方向与距离'),('magnetic','磁力吸附与非接触点击')]:
    check('/'+name in xml('ld') and '/'+name in read('ld-llms.txt'),name)
    add('ld',name,'/'+name,'deviceInput',label='Magnetic UI' if name=='magnetic' else title(name),hint=desc+'，仅模拟输入，不读取设备')
check(all(any(path(x)==p for x in records.values() if x['sourceId']=='ld') for p in re.findall(r'Page: https://libraries.dev(/\S+)',read('ld-llms.txt'))),'Review Libraries.dev')
au=[x for x in base if x['sourceId']=='au']
for p in xml('au'):
    if p.startswith('/docs/backgrounds/'):
        name=p.split('/')[-1]
        desc={'bubble':'气泡上浮','gradient':'渐变色场','stars':'星空穿梭','fireworks':'烟花爆炸','gravity-stars':'引力星群','topography':'等高线地形','hole':'黑洞漩涡','glyph':'字符雨','hexagon':'六边形网格'}
        add('au',name,p,'auras',label=title(name)+' Background',hint=desc[name]+'背景',group='backgrounds',id='au-backgrounds-'+name)
    if p.startswith('/docs/primitives/'):check(any(path(x)==p for x in au),p)
for p in xml('au'):
    if not re.match('/docs/vue/(primitives/|icons/|backgrounds/)',p):continue
    key=p.replace('/vue/','/').replace('/reka-ui/','/radix-ui/')
    match=next((x for x in records.values() if x['sourceId']=='au' and path(x)==key),None)
    if not match and 'reka-ui/' in p:match=next((x for x in au if path(x).endswith('/'+p.split('/')[-1])),None)
    check(match,p)
    match['variants']={'Vue':site('au')+p}
shapes={}
for group,html,vue,page in [('lucide','au-icons','au-vue','lucide-icons'),('hugeicons','au-huge','au-vhuge','hugeicons')]:
    version,digest=packages[group]
    raw=(CACHE/f'iconify-json-{group}-{version}.tgz').read_bytes()
    check(base64.b64encode(hashlib.sha512(raw).digest()).decode('ascii')==digest,group)
    with tarfile.open(fileobj=io.BytesIO(raw),mode='r:gz') as f:
        iconset=json.load(f.extractfile('package/icons.json'))
    def geometry(key):
        if key in ['chevron-left-right','chevron-up-down']:key='chevrons-'+key[8:]
        key=iconset.get('aliases',{}).get(key,{}).get('parent',key)
        content=iconset['icons'].get(key) or iconset['icons'].get(key+'-01')
        check(content,key)
        body=content['body']
        for node in ET.fromstring('<svg>'+body+'</svg>').iter():
            check(node.tag in ('svg','path','circle','rect','g','ellipse'),node.tag)
            for attr,value in node.attrib.items():
                check(attr in ('d','fill','stroke','stroke-linecap','stroke-linejoin','stroke-width','opacity',
                    'fill-rule','clip-rule','stroke-opacity','fill-opacity','transform','cx','cy','r','rx','ry','x','y','width','height','stroke-miterlimit','stroke-dasharray','stroke-dashoffset')
                    and re.fullmatch(r'[\w.,\s()+\-#]+',value),[key,attr,value[:55]])
        return body
    react=Page(html).icons
    check(len(react)>0 and set(react)==set(Page(vue).icons),'Vue icon list changed')
    for label in react:
        key=slug(label)
        p='/docs/icons/'+page
        row=add('au',key,p,'symbol',title(group)+' · '+label,id='au-icon-'+group+'-'+key,group=group,
                variants={'Vue':site('au')+p.replace('/docs/','/docs/vue/')},tags=[label],
                hint='在 '+title(group)+' 图标页搜索 '+label+'，预览为本机原创动画')
        shapes[row['id']]=geometry(key)
# Collapse framework variants into one card, retaining a link per platform.
def grouped(paths,rx,stack,order):
    result=collections.defaultdict(dict)
    for p in paths:
        m=re.fullmatch(rx,p)
        if m:result[m[2]][stack[m[1]]]=p
    for key,dict_ in sorted(result.items()):
        yield key,dict(sorted(dict_.items(),key=lambda pair:order.index(pair[0])))
def take(links,src):
    first=next(iter(links.values()))
    return first,{k:site(src)+v for k,v in list(links.items())[1:]}
mo=xml('mo')
check({p for p in Page('mo').links if p.startswith('/examples/')}=={p for p in mo if p.startswith('/examples/')},'Motion examples differ from sitemap')
for key,links in grouped(mo,r'/examples/(\w+)-(.+)',dict(react='React',js='JavaScript',vue='Vue',svelte='Svelte'),['React','JavaScript','Vue','Svelte']):
    p,vs=take(links,'motion')
    add('motion',key,p,variants=vs,tags=list(links),group='examples')
for p in mo:
    if p.startswith(('/ui/components/','/ui/sections/')):
        key=p.split('/')[-1].removeprefix('react-')
        g=p.split('/')[2]
        add('motion',key,p,label='UI · '+title(key),group=g,id='motion-'+g+'-'+key)
magic=data('magic-raw.json')['items']
magic_list={x['name'] for x in magic if x['type']=='registry:ui'}
examples=collections.defaultdict(list)
for x in magic:
    if x['type']=='registry:example':
        refs=[i[9:] for i in x.get('registryDependencies',[]) if i.startswith('@magicui/')]
        root=next((n for n in refs if x['name'].startswith(n)),refs[0])
        check(root in magic_list,root)
        examples[root].append(x['name'])
for key in sorted(magic_list):
    row=add('magic',key,'/docs/components/'+key.removeprefix('client-'),group='magic')
    if examples[key]:row['demos']=examples[key]
sh=xml('sh')
for section in ('components','ai-elements'):
    for key,links in grouped(sh,'/docs/'+section+r'/(\w+)/(.+)',dict(radix='Radix',base='Base',aria='Aria'),['radix'.title(),'Base','Aria']):
        p,vs=take(links,'shadcn')
        ai=section=='ai-elements'
        typ={'carousel':'swipe','chart':'plot','spinner':'wait','skeleton':'wait','toast':'notice','sonner':'notice',
             'typography':'letters','progress':'wait','sidebar':'tree','file-tree':'tree','scroll-area':'depth',
             'data-table':'tree','table':'tree','message-scroller':'chat','message':'chat','trace':'chat','bubble':'chat'}
        add('shadcn',key,p,typ.get(key,'chat' if ai else 'ui'),label='Sonner Toast' if key=='sonner' else ('AI · ' if ai else '')+title(key),
            group=section,variants=vs,id=('shadcn-ai-' if ai else 'shadcn-')+key,tags=list(links))
for x in data('sh.json'):
    if 'shadcn-'+x['name'] not in records:
        check(x['name']=='form',x['name'])
        add('shadcn','form','/docs/forms/react-hook-form','ui')
tree=data('sh-git.json')
check(not tree.get('truncated'),'Incomplete shadcn tree')
blocknames=set()
for x in tree['tree']:
    m=re.fullmatch(r'apps/v4/registry/new-york-v4/(charts|blocks)/([^/.]+)(?:/.*|\.tsx)',x['path'])
    if not m or m[2].startswith('_'):continue
    n=m[2]
    if m[1]=='blocks':
        if n in blocknames:continue
        blocknames.add(n)
        category=n.split('-')[0]
        check('/blocks/'+category in sh,n)
        add('shadcn',n,'/blocks/'+category+'#'+n,'tree' if category in ('dashboard','sidebar') else 'ui',group='blocks')
    else:
        category=n.split('-')[1]
        check('/charts/'+category in sh,n)
        add('shadcn',n,'/charts/'+category+'#'+n,'plot',group='charts')
recharts={p for p in xml('re') if p.startswith('/examples/')}
check(recharts=={p[6:] for p in Page('re').links if p.startswith('/en-US/examples/')},'Recharts navigation drift')
for p in sorted(recharts):
    n=p.split('/')[-1]
    add('recharts',slug(title(n)),'/en-US'+p+'/','plot',title(n),tags=[n],variants={'中文':site('recharts')+'/zh-CN'+p+'/'})
for k in Page('emb-ex').h3:
    add('embla',k,'/docs/examples/predefined#'+k,'swipe','Carousel · '+title(k),tags=['轮播'])
for p in sorted(set(Page('emb').links)):
    if p.startswith('/docs/plugins/'):
        n=p.split('/')[-1]
        if 'embla-'+n in records:records['embla-'+n]['variants']={'Plugin':site('embla')+p}
        elif n!='ssr':add('embla',n,p,'swipe','Carousel · '+title(n),tags=['轮播'])
for x in data('dnd-index.json')['entries'].values():
    if x['type']=='story':
        n=x['id'].removeprefix('react-')
        add('dnd',n,'/?path=/story/'+x['id'],'drag',title(n),tags=['拖拽','排序' if 'sortable' in n else '拖放'])
for n in ('default description success info warning error action promise custom cancel loading headless '
          'top-left top-center top-right bottom-left bottom-center bottom-right expand rich-colors-success '
          'rich-colors-error rich-colors-info rich-colors-warning close-button').split():
    add('sonner',n,'/toast#'+n if 'id="'+n+'"' in read('son-toast.html') else '/','notice','Toast · '+title(n),tags=['通知','消息','提示'])
for n in ('spin ping pulse bounce').split():
    check('animate-'+n in read('tw.html'),n)
    add('tailwind','animate-'+n,'/docs/animation#adding-a-'+n+'-animation','wait')
for n in 'all colors opacity shadow transform discrete'.split():
    check('transition-'+n in read('tw-behavior.html' if n=='discrete' else 'tw-transitions.html'),n)
    add('tailwind','transition-'+n,'/docs/transition-'+('behavior' if n=='discrete' else 'property'),'touch')

items=list(records.values())
counts=collections.Counter(x['sourceId'] for x in items)
check(set(counts)==set(names),counts)
check(len([p for p in sources if p.startswith('repo-')])==17,'17 tool repositories expected')
for row in items:
    for url in [row['url'],*row.get('variants',{}).values()]:
        uri=urlsplit(url)
        check(uri.scheme=='https' and uri.netloc.removeprefix('www.')==hosts[row['sourceId']].removeprefix('www.'),url)
print(counts,len(items),'symbols',len(shapes),'magic demos',sum(map(len,examples.values())))
previous={x['id'] for x in index['items']}
print('Add',len(set(records)-previous),'missing',sorted(previous-set(records))[:15])
check(not previous-set(records),'Do not silently drop retired cases')
def pretty(obj):return json.dumps(obj,ensure_ascii=False,indent=2)+'\n'
if args.write:
    docs=ROOT/'docs'/'catalog'
    docs.mkdir(exist_ok=True)
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
    snapshot=dict(updatedAt=stamp,counts=counts,items=items)
    report=dict(updatedAt=stamp,counts=counts,sourceUrls=sources,
                standalone=dict(lucide=len([p for p in xml('lu') if p.startswith('/icons/') and p.count('/')==2 and p!='/icons/lab']),
                                fontsource=len(data('fonts.json'))),
                coverage={'motionExamples':sum(p.startswith('/examples/') for p in mo),
                          'motionUI':sum(p.startswith(('/ui/components/','/ui/sections/')) for p in mo),
                          'recharts':len(recharts),'animatedIcons':len(shapes),'magicExamples':sum(map(len,examples.values())),
                          'shadcnDocs':sum(p.startswith(('/docs/components/','/docs/ai-elements/')) for p in sh),
                          'auVue':sum('Vue' in r.get('variants',{})for r in items if r['sourceId']=='au' and r.get('study')!='symbol')})
    for key in ['huge-license','lu-license']:
        (docs/(key+'.txt')).write_text(read(key).strip()+'\n',encoding='utf8',newline='\n')
    (ROOT/'resources.json').write_text(pretty(snapshot),encoding='utf8',newline='\n')
    (docs/'sources.json').write_text(pretty(report),encoding='utf8',newline='\n')
    (ROOT/'public/assets/icon-shapes.js').write_text('// Static line art only. See NOTICE.md and docs/catalog for attribution.\nexport const shapes = '+pretty(shapes).rstrip()+';\n',encoding='utf8',newline='\n')
else:
    check(index['items']==items,'Run with --write to update after review')
