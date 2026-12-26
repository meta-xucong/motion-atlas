import http from 'node:http';
import {randomUUID} from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {askCodex,askDesigner,askGrill,warmGrill,closeGrill,configured,diagnostics} from './codex.mjs';
import {wantsGrill,finishGrill,approveGrill,localGrill} from './grill.mjs';
import {tools,groups} from './design-tools.mjs';
import {designIntent,designPool,localDesign} from './design-engine.mjs';
import {createHandoff} from './handoff.mjs';
import {createBoard} from './workbench-server.mjs';
import {previewIndex,defaultModes,obsoleteRecording} from './.agents/skills/motion-atlas/scripts/preview-index.mjs';
import {preferenceWeights} from './.agents/skills/motion-atlas/scripts/preferences.mjs';
import {annotatedMaterial,previewQuality} from './motion-profile.mjs';
import {createPreviewSync,previewRevision} from './scripts/preview-sync/background.mjs';
import {motionPool,completeMotion,examplesForPlan,planPool} from './matching.mjs';
import { localInterview } from './interview.mjs';
import {collection} from './.agents/skills/motion-atlas/scripts/originals.mjs';
import { catalogWithStudies, matchReason, searchResources, userSearchText, referenceIntent, referenceLookup, referenceLabels, materialSummary } from './resource-search.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
// Optional previews are private to this running instance. Public clones have no local assets.
const previewRoot=path.join(root,'.local-motion','real','public');
const syncRoot=path.join(root,'.local-motion','sync');
const previewSync=createPreviewSync();
// Only the installer process sets this map. Unverified builds never reach other sessions.
export const inspectionPreviews=new Map();
export const previewPrefix='/local-motion/real/'+randomUUID()+'/';
const privateTypes={js:'text/javascript',css:'text/css',html:'text/html',json:'application/json',jpg:'image/jpeg',webp:'image/webp',mp4:'video/mp4',svg:'image/svg+xml',png:'image/png',webm:'video/webm'};
const resourceIndex = JSON.parse(await readFile(path.join(root, 'resources.json'), 'utf8'));
let formatsRevision=await previewRevision(),formats=await previewIndex(root);
const annotated=item=>({...item,material:annotatedMaterial(item,formats)});
const baseItems=catalogWithStudies(resourceIndex.items).map(annotated);
let catalog=baseItems,media=new Map(),ownIssues=0,revision;
// Update ranking evidence for future searches without rebuilding a live
// conversation, changing its choices or touching the user's collection.
async function refreshFormats(){
  const next=await previewRevision();
  if(next===formatsRevision)return;
  const updated=await previewIndex(root);
  for(const item of baseItems){
    if(formats[item.id]!==updated[item.id])item.material.quality=previewQuality(item,updated[item.id]);
  }
  formats=updated;
  formatsRevision=next;
}
const handoff=createHandoff(catalog,{formats:()=>previewIndex(root)});
const board=createBoard({dir:process.env.MOTION_BOARD_DIR,instance:process.env.MOTION_BOARD_INSTANCE,root,handoff,refreshOriginals});
const lookupKeys=items=>new Set(items.flatMap(item=>[item.id,item.name.toLowerCase(),...(item.demos||[])]));
let caseKeys=lookupKeys(catalog);
async function refreshOriginals(){
  // Never mix the user's private collection into automated public catalog tests.
  const isolated=process.env.NODE_TEST_CONTEXT&&!process.env.MOTION_ATLAS_ORIGINALS;
  let next;
  try{
    next=isolated?{items:[],assets:new Map(),issues:[]}:await collection(undefined,{images:true});
  }catch{
    ownIssues=1;
    return; // Keep the public catalog and the last successful private snapshot usable.
  }
  const hash=JSON.stringify(next.items);
  ownIssues=next.issues.length;
  if(hash===revision)return;
  catalog=baseItems.concat(next.items.map(annotated));
  media=next.assets;
  handoff.updateCatalog(catalog);
  caseKeys=lookupKeys(catalog);
  revision=hash;
}
await refreshOriginals();
function counts(){
  const n=catalog.length-baseItems.length;
  return n?{...resourceIndex.counts,own:n}:resourceIndex.counts;
}
const toolKeys=new Set(tools.map(t=>t.name.toLowerCase()));
const port = Number(process.env.PORT || 4174);
let busy = false;

// A refinement like “只看图表” should retain the framework and installation constraints.
function designBrief(turns) {
  return turns.flatMap((turn,i)=>{
    if(turn.role!=='user')return [];
    const previous=turns[i-1];
    return userSearchText(previous?.role==='assistant'?[previous,turn]:[turn])||[];
  }).join('，');
}

const rankedMatches=(query,items)=>items.slice(0,20).map(item=>({id:item.id,reason:matchReason(item,query)}));
export function localMatch(query, items) {
  if(items.length && items[0].types) return searchResources(items,query,20).map(item=>({
    id:item.id, reason:matchReason(item,query)
  }));
  const q = query.toLowerCase();
  const words = [...new Set(q.match(/[a-z0-9]+|[\u4e00-\u9fff]+/g) || [])];
  const categories = {
    text: /文字|标题|文案|字体|打字|text|title|typograph/,
    background: /背景|极光|氛围|渐变|background|aurora/,
    card: /卡片|卡组|展示|网格|card|bento/,
    micro: /按钮|弹窗|导航|交互|选项|折叠|button|dialog|tab/,
    ai: /人工智能|智能|聊天|语音|生成|思考|\bai\b|voice|chat/,
    hero: /首屏|首页|品牌|营销|落地页|hero|landing/
  };
  const concepts = [
    [/磁吸|磁力|magnet/, /磁吸|magnet/],
    [/极光|aurora/, /极光|aurora/],
    [/语音|麦克风|voice/, /语音|voice/],
    [/复制|copy/, /复制|copy/],
    [/弹窗|对话框|dialog|modal/, /弹窗|dialog|modal/],
    [/数字|计数|number/, /数字|计数|number/],
    [/折叠|accordion/, /折叠|accordion/],
    [/思考|推理|thinking/, /思考|thinking/],
    [/金属|metal/, /金属|metal/]
  ];
  return items.map(item => {
    const hay = [item.name, item.source, item.description, ...item.tags].join(' ').toLowerCase();
    let score = categories[item.category]?.test(q) ? 4 : 0;
    for (const [intent, feature] of concepts) if (intent.test(q) && feature.test(hay)) score += 8;
    for (const word of words) {
      if (hay.includes(word)) score += 4;
      else if (/[\u4e00-\u9fff]/.test(word)) {
        for (let i = 0; i < word.length - 1; i++) if (hay.includes(word.slice(i, i + 2))) score += 1;
      }
    }
    return { item, score };
  }).sort((a, b) => b.score - a.score).slice(0, 20).map(({ item }) => ({
    id: item.id, reason: item.description + '（本地规则匹配）'
  }));
}

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
const staticFiles = new Map([
  ['/studio-v2/', ['public/studio-v2/index.html', 'text/html; charset=utf-8']],
  ...Object.entries({
    'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8',
    'app.css':'text/css; charset=utf-8','display.woff2':'font/woff2',
    'form.webp':'image/webp','signal.webp':'image/webp','matter.webp':'image/webp',
    'studio.webp':'image/webp','credits.txt':'text/plain; charset=utf-8',
    'Refract-Studio.html':'text/html; charset=utf-8'
  }).map(([file,type])=>['/studio-v2/'+file,['public/studio-v2/'+file,type]]),
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/ui-kit.js', ['ui-kit.js', 'text/javascript; charset=utf-8']],
  ['/chat.js', ['chat.js', 'text/javascript; charset=utf-8']],
  ['/chat.css', ['chat.css', 'text/css; charset=utf-8']],
  ['/assets/board.js',['public/assets/board.js','text/javascript; charset=utf-8']],
  ['/assets/board.css',['public/assets/board.css','text/css; charset=utf-8']],
  ['/design-tools.mjs',['design-tools.mjs','text/javascript; charset=utf-8']],
  ['/design-engine.mjs',['design-engine.mjs','text/javascript; charset=utf-8']],
  ...['synced','catalog-art','catalog-interface','catalog-data','catalog-motion','icon-shapes','tool-lab','handoff','lettering','atmosphere','composition','controls','interface','original-scene'].map(name=>['/assets/'+name+'.js',['public/assets/'+name+'.js','text/javascript; charset=utf-8']]),
  ['/assets/design.js',['public/assets/design.js','text/javascript; charset=utf-8']],
  ['/assets/design.css',['public/assets/design.css','text/css; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/catalog.json', ['catalog.json', 'application/json; charset=utf-8']],
  ['/resource-search.mjs', ['resource-search.mjs', 'text/javascript; charset=utf-8']],
  ['/assets/preview.js', ['public/assets/preview.js', 'text/javascript; charset=utf-8']],
  ['/assets/preview-sync.js', ['public/assets/preview-sync.js', 'text/javascript; charset=utf-8']],
  ['/assets/featured.js', ['public/assets/featured.js', 'text/javascript; charset=utf-8']],
  ['/assets/preview-health.js', ['public/assets/preview-health.js', 'text/javascript; charset=utf-8']],
  ['/assets/scenes.js', ['public/assets/scenes.js', 'text/javascript; charset=utf-8']],
  ['/preview-check', ['scripts/preview-check.html','text/html; charset=utf-8']],
  ['/assets/studies.js', ['public/assets/studies.js', 'text/javascript; charset=utf-8']],
  ['/assets/loom.js', ['studio-v2/loom.js', 'text/javascript; charset=utf-8']],
  ['/assets/atlas-song.woff2', ['public/assets/atlas-song.woff2', 'font/woff2']],
  ['/assets/icons.svg', ['public/assets/icons.svg', 'image/svg+xml']],
  ['/assets/gallery.js', ['public/assets/gallery.js', 'text/javascript; charset=utf-8']],
  ['/assets/results.js', ['public/assets/results.js', 'text/javascript; charset=utf-8']],
]);
export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if(url.pathname==='/api/preview-sync'&&req.method==='GET'){
    return json(res,200,{...previewSync.status(),revision:await previewRevision()});
  }
  if(req.method==='POST'&&['/api/preview-sync/pause','/api/preview-sync/resume'].includes(url.pathname)){
    const host=req.headers.host;
    if(!/^(?:127\.0\.0\.1|localhost):\d+$/.test(host)||req.headers.origin!=='http://'+host||
       req.headers['x-motion-atlas']!=='preview-sync')return json(res,403,{error:'来源不受允许'});
    const changed=previewSync.control(url.pathname.split('/').pop());
    return json(res,changed?200:409,previewSync.status());
  }
  if(req.method==='POST'&&url.pathname==='/api/grill/warm'){
    const host=req.headers.host;
    if(!/^(?:127\.0\.0\.1|localhost):\d+$/.test(host)||req.headers.origin!=='http://'+host||
       req.headers['x-motion-atlas']!=='grill')return json(res,403,{error:'来源不受允许'});
    res.writeHead(204,{'Cache-Control':'no-store'});
    res.end();
    if(!busy)warmGrill();
    return;
  }
  if(['/resources.json','/api/status','/api/interview'].includes(url.pathname))await refreshFormats();
  if(board&&(url.pathname==='/api/board'||url.pathname==='/api/board/identity'))return board.route(req,res,url,json);
  if(board&&url.pathname.startsWith('/api/handoff/'))await board.read();
  if(req.method==='GET'&&(url.pathname==='/resources.json'||url.pathname==='/api/status')){
    await refreshOriginals()
    if(url.pathname==='/resources.json')return json(res,200,{...resourceIndex,items:catalog,counts:counts(),ownIssues});
  }
  if(req.method==='GET'&&/^\/original-media\/[a-f0-9]{64}$/.test(url.pathname)){
    const file=media.get(url.pathname.slice('/original-media/'.length));
    if(!file||req.headers['sec-fetch-site']==='cross-site')return json(res,404,{error:'找不到原创图片'});
    res.writeHead(200,{'Content-Type':file.type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
      'Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; sandbox"});
    return res.end(file.body);
  }
  if(url.pathname.startsWith('/api/handoff/')&&await handoff.route(req,res,url,json))return;
  if(req.method==='GET'&&url.pathname==='/api/official-previews'){
    if(req.headers['sec-fetch-site']==='cross-site'||process.env.NODE_TEST_CONTEXT)return json(res,200,{});
    const readIndex=file=>readFile(file,'utf8').then(JSON.parse).catch(()=>({}));
    const [legacy,index,classic]=await Promise.all([readIndex(path.join(previewRoot,'catalog.json')),
      readIndex(path.join(syncRoot,'index.json')),readIndex(path.join(root,'.local-motion/build/manifest.json'))]);
    const spec=await readIndex(path.join(previewRoot,'spec.json'));
    const modes=defaultModes(legacy,spec),synced={},notes={...legacy?.notes},known=new Set(classic?.ids||[]);
    for(const item of baseItems){
      const {id}=item;
      const row=inspectionPreviews.get(id)||index?.[id];
      if(obsoleteRecording(id,row))continue;
      if((modes[id]||known.has(id))&&!row?.preferRecording)continue;
      if(!row||!['native','adapted','reel','reference'].includes(row.mode)||!/^p-[a-z0-9_-]+\.(html|jpg|webm|mp4)$/.test(row.file))continue;
      modes[id]=row.mode;
      synced[id]={file:row.file,mode:row.mode,size:row.size,quality:previewQuality(item,row.mode)};
      if(['adapted','reel'].includes(row.mode)&&row.live?.mode==='native'&&/^p-[a-f0-9]{32}\.html$/.test(row.live.file)&&
        Array.isArray(row.live.size)&&row.live.size.length===2&&row.live.size.every(v=>Number.isInteger(v)&&v>0&&v<=2048))
        synced[id].live={mode:'native',file:row.live.file,size:row.live.size};
      if(row.note)notes[id]=row.note;
    }
    return json(res,200,Object.keys(modes).length?{prefix:previewPrefix,modes,notes,recovered:legacy?.recovered,synced}:{});
  }
  if(req.method==='GET'&&url.pathname.startsWith(previewPrefix)){
    const subpath=url.pathname.slice(previewPrefix.length);
    const managed=subpath.startsWith('synced/');
    const file=managed?subpath.slice(7):subpath;
    if(managed&&(!/^p-[a-z0-9_-]+\.(js|html|css|webm|mp4|jpg)$/i.test(file)||req.headers['sec-fetch-site']==='cross-site'&&req.headers.origin!=='null'))return json(res,404,{});
    if(!/^[a-z0-9_-]+\.(?:js|css|html|json|jpg|webp|mp4|png|svg|webm)$/i.test(file))return json(res,404,{});
    try{
      const ext=file.split('.').pop();
      const body=await readFile(managed?path.join(syncRoot,'assets',file):path.join(previewRoot,file));
      const headers={'Content-Type':privateTypes[ext],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        'Cache-Control':/^c-[\w-]+\.js$/.test(file)?'private, max-age=3600':'private, no-cache'};
      if(req.headers.origin==='null')headers['Access-Control-Allow-Origin']='null';
      if(ext==='html')headers['Content-Security-Policy']="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https://images.unsplash.com https://avatars.githubusercontent.com https://cdn.simpleicons.org https://flagcdn.com https://randomuser.me https://avatar.vercel.sh https://api.microlink.io; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'self'";
      if(managed&&ext==='html')headers['Content-Security-Policy']="sandbox allow-scripts; default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
      if(ext==='mp4'||ext==='webm'){
        headers['Accept-Ranges']='bytes';
        const part=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
        if(part){
          const start=Number(part[1]),end=part[2]?Math.min(body.length-1,Number(part[2])):body.length-1;
          if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+body.length});return res.end()}
          res.writeHead(206,{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+body.length,'Content-Length':end-start+1});
          return res.end(body.subarray(start,end+1));
        }
      }
      res.writeHead(200,{...headers,'Content-Length':body.length});return res.end(body);
    }catch{ return json(res,404,{}) }
  }
  if (req.method === 'GET' && url.pathname === '/api/local-previews') {
    try {
      const manifest = JSON.parse(await readFile(path.join(root,'.local-motion','build','manifest.json'),'utf8'));
      return json(res,200,{ids:Array.isArray(manifest.ids) ? manifest.ids.filter(id=>catalog.some(x=>x.id===id)) : []});
    } catch { return json(res,200,{ids:[]}); }
  }
  if (req.method === 'GET' && ['/local-motion/preview.js','/local-motion/preview.css'].includes(url.pathname)) {
    const name=path.basename(url.pathname);
    try {
      const body=await readFile(path.join(root,'.local-motion','build',name));
      res.writeHead(200,{'Content-Type':name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8',
        'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      return res.end(body);
    } catch { res.writeHead(404); return res.end(); }
  }
  if (req.method === 'GET' && /^\/studio-demo\/?$/.test(url.pathname)) {
    res.writeHead(308, { Location:'/studio-v2/'+url.search+url.hash });
    return res.end();
  }
  if (req.method === 'GET' && url.pathname === '/studio-v2') {
    res.writeHead(308, { Location:'/studio-v2/'+url.search });
    return res.end();
  }
  if (req.method === 'GET' && url.pathname === '/api/design-tools')return json(res,200,{tools,groups});
  if (req.method === 'GET' && url.pathname === '/api/status') {
    return json(res, 200, { codexAvailable: configured, codex:diagnostics(), count: catalog.length,previewSync:previewSync.status(),
      audit:{public:materialSummary(baseItems),personal:materialSummary(catalog.filter(x=>x.original))},
      liveCount:catalog.filter(x=>x.preview||x.study).length, designCount:tools.length,counts:counts(),ownIssues, updatedAt:resourceIndex.updatedAt });
  }
  if (req.method === 'POST' && url.pathname === '/api/interview') {
    if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)
      return json(res, 403, { error:'来源不受允许' });
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 40000) return json(res, 413, { error:'对话过长，请重新开始' });
    }
    let data;
    try { data = JSON.parse(body); } catch { return json(res, 400, { error:'无效请求' }); }
    if (!Array.isArray(data?.transcript) || !data.transcript.length || data.transcript.length > 40 ||
        data.transcript.some(m=>!m || !['user','assistant'].includes(m.role)))
      return json(res, 400, { error:'无效对话' });
    let transcript = data.transcript.map(m => ({
      role:m.role === 'assistant' ? 'assistant' : 'user',
      content:String(m.content || '').slice(0,1500),
      focus:['scene','style','stack','motion','none'].includes(m.focus) ? m.focus : 'none',
      options:Array.isArray(m.options) ? m.options.slice(0,4).map(x => String(x).slice(0,100)) : [],
      shownIds:Array.isArray(m.shownIds) ? m.shownIds.slice(0,40).map(x => String(x).slice(0,80)) : [],
      mode:m.mode==='browse'?'browse':'',
      kind:m.kind==='grill'?'grill':m.kind==='design'?'design':'motion',
      ticket:typeof m.ticket==='string'?m.ticket.slice(0,36):'',
      phase:m.phase==='brief'||m.phase==='confirmed'?m.phase:'ask',
      browseQuery:String(m.browseQuery || '').slice(0,1500),
      nextOffset:Number.isSafeInteger(m.nextOffset) ? Math.max(0,Math.min(catalog.length,m.nextOffset)) : 0
    }));
    if (transcript.at(-1).role !== 'user' || !transcript.at(-1).content.trim())
      return json(res, 400, { error:'请输入回答' });
    // Preserve the confirmed requirements for follow-ups such as "更多".
    const matched=transcript.findLastIndex((t,i)=>t.role==='user'&&t.content==='匹配网页素材'&&
      transcript[i-1]?.kind==='grill'&&transcript[i-1]?.phase==='confirmed');
    if(matched>0&&matched<transcript.length-1){
      const goal=handoff.reviewBrief(transcript[matched-1].ticket)?.goal||transcript[matched-1].content;
      transcript=[{role:'user',content:goal},...transcript.slice(matched+1)];
    }
    let last=transcript.at(-1).content;
    let previous=transcript.filter(m=>m.role==='assistant').at(-1);
    let fromBrief=false;
    if(previous?.kind==='grill'&&previous.phase!=='ask'){
      const approve=approveGrill(last);
      if(approve||last==='匹配网页素材'){
        const approved=handoff.reviewBrief(previous.ticket,approve);
        if(!approved)return json(res,409,{error:'需求单已失效，请输入「先看需求单」重新整理。'});
        if(approve||approved.domain!=='web')return json(res,200,approved);
        fromBrief=true;
        previous=null;
        last=approved.goal;
        transcript=[{role:'user',content:last}];
      }
    }
    const key=last.trim().toLowerCase();
    const lookup=caseKeys.has(key)&&!toolKeys.has(key)&&!previous?.options.length;
    const section=referenceIntent(last);
    const exactReferences=lookup?referenceLookup(catalog,last):[];
    const intent=fromBrief?'design':lookup||section?'motion':designIntent(last,previous?.kind,!!previous?.options.length);
    const direct=fromBrief||lookup||/直接推荐|直接给|不用问|跳过提问|马上推荐|先推荐/.test(last) || data.direct===true;
    const grill=!fromBrief&&wantsGrill(last,{prior:previous?.kind,direct,exact:lookup||section||toolKeys.has(key)||intent==='directory',guided:data.guided===true});
    const finish=finishGrill(last)||data.summarize===true||(!previous&&data.direct===true&&!data.local);
    const design=!grill&&intent!=='motion';
    const directory=intent==='directory';
    const prefs=grill||directory?undefined:await preferenceWeights(catalog);
    const more=!fromBrief&&/更多|下一批|再来|继续推荐|换一批/.test(last);
    let plan,brief,exclude=[],context,examples;
    if(design){
      const start=transcript.findLastIndex(m=>m.role==='assistant'&&(m.kind!=='design'||(m.mode==='browse'&&!more)));
      context=transcript.slice(start+1);
      exclude=more?context.flatMap(m=>m.role==='assistant'?m.shownIds:[]):[];
      brief=directory?last:designBrief(context)||last;
      plan=designPool(brief,{directory,exclude});
      if(directory)return json(res,200,handoff.issue(localDesign(brief,plan,'browse'),brief));
      examples=planPool(catalog,brief,exclude,prefs);
      plan.examples=examples.slice(0,48);
      if(more&&previous?.shownIds.some(id=>caseKeys.has(id))){
        const next=examplesForPlan({phase:'recommend',mode:'local',kind:'design',toolMatches:[],
          matches:[],checks:[],skipped:plan.skipped},catalog,brief,exclude,examples);
        next.summary=next.matches.length?'继续查看符合上次需求的配套案例。':'当前条件下的配套案例已全部展示。';
        return json(res,200,handoff.issue(next,brief));
      }
    }
    const explicitBrowse=!fromBrief&&(!!section||exactReferences.length>0||/浏览全部|查看全部|列出全部|全部案例|全部资源|所有案例|所有资源/.test(last));
    const browse=explicitBrowse ||
      (previous?.mode==='browse' && previous.kind!=='design' && /更多|下一批|再来|继续/.test(last));
    const motionTurns=lookup?transcript.slice(-1):transcript.slice(1+transcript.findLastIndex(m=>m.role==='assistant'&&m.kind==='design'));
    const query=design?brief:explicitBrowse?last:browse?previous.browseQuery:userSearchText(motionTurns);
    const shown=new Set(motionTurns.flatMap(m=>m.shownIds || []));
    const candidates=design||grill?[]:exactReferences.length?exactReferences:motionPool(catalog,query,!browse&&more?shown:[],browse,prefs);
    const pool=browse?candidates:candidates.filter(item=>!item.referenceKind);
    if(!grill&&!design && browse) {
      // For directory browsing, lead with playable examples within the selected scope.
      pool.sort((a,b)=>Number(b.preview)-Number(a.preview));
      const offset=explicitBrowse ? 0 : previous.nextOffset;
      const page=pool.slice(offset,offset+20), nextOffset=offset+page.length;
      return json(res,200,handoff.issue({phase:'recommend',mode:'browse',focus:'none',question:'',options:[],
        browseQuery:query,nextOffset,total:pool.length,referenceKind:section||pool[0]?.referenceKind,
        summary:page.length ? (referenceLabels[pool[0]?.referenceKind]||'符合条件的案例')+'共 '+pool.length+' 个，当前展示 '+(offset+1)+'–'+nextOffset+' 个。'+(nextOffset<pool.length?'输入「更多」继续。':'已展示完毕。') : '当前条件下没有更多案例。',
        matches:page.map(x=>({id:x.id,reason:x.description,placement:x.original?'本机原创项目':'参见官方文档的使用示例',tradeoff:''}))},query));
    }
    const empty={phase:'recommend',mode:'empty',focus:'none',question:'',options:[],hasMore:false,
      summary:more?'符合要求的案例已全部展示。':'可以调整筛选条件。',matches:[]};
    if(!grill&&!design&&!pool.length&&(direct||more||browse||data.local))return json(res,200,empty);
    function finalize(answer){
      if(grill)return handoff.issueBrief(answer,previous?.kind==='grill'?previous.ticket:undefined);
      if(answer.phase!=='recommend')return answer;
      if(design){
        return handoff.issue(examplesForPlan(answer,catalog,query,exclude,examples),query);
      }
      return handoff.issue(completeMotion(answer,pool,query),query);
    }
    function respondLocal(diagnostic){
      try{
        const answer=grill?localGrill(transcript,finish):design?localDesign(query,plan):
          {...localInterview(motionTurns,pool,rankedMatches,{direct:direct||more||data.local===true}),mode:'local'};
        return json(res,200,{...finalize(answer),diagnostic});
      }catch(error){
        if(error.code==='too-long')return json(res,413,{error:'本地需求单过长，请精简回答或重试智能分析。'});
        return json(res,400,{error:'本地整理未完成，请检查输入或重试智能分析。'});
      }
    }
    if(data.local===true||design&&(!plan.candidates.length||more&&!plan.selected.length))return respondLocal();
    if(busy)return json(res,429,{error:'上一条分析还在进行，请稍后重试。',code:'busy'});
    const stream=req.headers.accept==='application/x-ndjson';
    const controller=new AbortController();
    const emit=event=>{if(!res.destroyed&&!res.writableEnded)res.write(JSON.stringify(event)+'\n')};
    res.on('close',()=>{if(!res.writableEnded)controller.abort()});
    if(stream)res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store'});
    busy=true;
    try {
      const options={transcript:design?context:motionTurns,query,direct:direct||more,signal:controller.signal,
        progress:stream?info=>emit({event:'progress',...info}):undefined};
      const response=await (grill?askGrill({...options,transcript,finish,
        draft:stream?draft=>emit({event:'draft',draft}):undefined}):design?askDesigner(plan,options):askCodex(pool.slice(0,84),options));
      if(res.destroyed)return;
      if(stream){emit({event:'result',response:finalize(response)});res.end();return}
      return json(res,200,finalize(response));
    }catch(error){
      if(controller.signal.aborted || res.destroyed)return;
      const diagnostic={code:error.code||'failed',attempts:error.attempts||1,
        error:error.attempts?error.message:'本次分析未能完成。'};
      if(stream){emit({event:'failure',...diagnostic});res.end();return}
      // Existing JSON clients expect a final local result if the model cannot answer.
      return respondLocal(diagnostic);
    }finally{busy=false}
  }
  if (req.method === 'POST' && url.pathname === '/api/recommend') {
    const origin = req.headers.origin;
    if (origin && origin !== 'http://' + req.headers.host) return json(res, 403, { error: '来源不受允许' });
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 8000) return json(res, 413, { error: '输入过长' });
    }
    let data;
    try { data = JSON.parse(body); } catch { return json(res, 400, { error: '无效请求' }); }
    const query = String(data?.query || '').trim().slice(0, 1000);
    if (!query) return json(res, 400, { error: '请输入想法' });
    const items = catalog.filter(x => (!data.category || data.category === 'all' || x.types.includes(data.category)) &&
      (!data.source || data.source === 'all' || x.sourceId === data.source));
    if (!items.length) return json(res, 200, { mode: 'local', summary: '当前筛选范围内没有案例。', matches: [] });
    if (busy) return json(res, 429, { error: 'AI 正在处理上一条请求，请稍后重试。' });
    busy=true;
    const controller=new AbortController();
    res.on('close',()=>{if(!res.writableEnded)controller.abort()});
    try {
      const candidates=motionPool(items,query,[],false,await preferenceWeights(catalog)).filter(item=>!item.referenceKind);
      if(!candidates.length)return json(res,200,{mode:'empty',summary:'没有符合条件的案例。',matches:[]});
      const answer=await askCodex(candidates.slice(0,84),{query,direct:true,signal:controller.signal});
      return json(res,200,handoff.issue(completeMotion(answer,candidates,query),query));
    } catch(error) {
      const local=motionPool(items,query,[],false,await preferenceWeights(catalog)).filter(item=>!item.referenceKind);
      if(!res.destroyed)return json(res,200,handoff.issue(completeMotion({phase:'recommend',mode:'local',summary:'按本地目录匹配。',matches:rankedMatches(query,local),
        diagnostic:{code:error.code||'failed',attempts:error.attempts||1}},local,query),query));
    } finally {busy=false}
  }
  if (req.method === 'GET' && staticFiles.has(url.pathname)) {
    const [file, type] = staticFiles.get(url.pathname);
    try {
      const body=await readFile(path.join(root,file));
      res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control':'no-cache',
        'X-Frame-Options':'DENY','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; object-src 'none'" });
      return res.end(body);
    } catch { return json(res,404,{error:'资源文件不存在'}); }
  }
  json(res, 404, { error: '未找到' });
});
server.on('close',closeGrill);
server.on('close',()=>previewSync.close());
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(port, '127.0.0.1', async () => {
    if(board)await board.ready(server);
    else{
      warmGrill();
      if(!process.argv.includes('--no-sync'))previewSync.enable();
    }
    console.log('Motion Atlas: http://127.0.0.1:' + server.address().port);
  });
}
