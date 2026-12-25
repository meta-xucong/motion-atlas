import path from 'node:path';
import {atomic,boardVersion,readJSON} from './.agents/skills/motion-atlas/scripts/board-state.mjs';

export function createBoard({dir,instance,root,handoff,refreshOriginals}){
  if(!dir||!instance)return null;
  let cached,lastActivity=Date.now();
  const idle=2*3600_000;
  async function ready(server){
    const port=server.address().port;
    await atomic(path.join(dir,'host.json'),JSON.stringify({instance,port,root}));
    const timer=setInterval(()=>{
      if(Date.now()-lastActivity>idle){
        clearInterval(timer);
        server.close();
      }
    },60000);
    timer.unref();
  }
  async function read(){
    const state=await readJSON(path.join(dir,'state.json')).catch(()=>null);
    if(cached&&(cached.revision!==state?.revision||Date.now()-cached.time>5*3600_000)){
      if(cached.answer?.ticket)handoff.revoke(cached.answer.ticket);
      cached=null;
    }
    return state?.instance===instance?state:null;
  }
  async function route(req,res,url,json){
    if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+req.socket.localPort||
        (req.headers['sec-fetch-site']&&!['none','same-origin'].includes(req.headers['sec-fetch-site']))||
        (req.headers.origin&&req.headers.origin!=='http://'+req.headers.host))
      return json(res,403,{error:'仅支持本机会话。'});
    if(url.pathname==='/api/board/identity'){
      lastActivity=Date.now();
      return json(res,200,{instance,version:boardVersion});
    }
    let state=await read();
    if(!cached&&state?.key&&state.key===req.headers['x-motion-board']&&state.phase!=='review'&&
        [...state.picks,...state.candidates].some(item=>item.id.startsWith('own-'))){
      await refreshOriginals();
      state=await read();
    }
    if(!state||!state.key||state.key!==req.headers['x-motion-board'])return json(res,404,{error:'当前任务已关闭或已切换。'});
    lastActivity=Date.now();
    if(!cached){
      const {key,instance:ignored,...data}=state;
      const chosen=new Set(data.picks.map(x=>x.id));
      data.candidates=data.candidates.filter(x=>!chosen.has(x.id));
      const matches=[...data.picks,...data.candidates];
      let answer;
      if(matches.length&&data.phase!=='review'){
        const brief=[data.title,data.brief,...data.decisions.map(x=>x.label+' · '+x.value)].filter(Boolean).join('\n');
        answer=handoff.issue({phase:'recommend',mode:'codex',matches,board:true},brief);
      }
      if(data.phase!=='review')data.sourceThread=process.env.MOTION_CODEX_THREAD_ID||process.env.CODEX_THREAD_ID;
      cached={revision:state.revision,time:Date.now(),answer,data};
    }
    const stamp=cached.revision+'-'+(cached.answer?.ticket||'view');
    if(req.headers['if-none-match']==='"'+stamp+'"'){
      res.writeHead(304,{'Cache-Control':'private, no-store'});res.end();return;
    }
    res.setHeader('ETag','"'+stamp+'"');
    return json(res,200,{...cached.data,ticket:cached.answer?.ticket,goal:cached.answer?.goal});
  }
  return {route,ready,read};
}
