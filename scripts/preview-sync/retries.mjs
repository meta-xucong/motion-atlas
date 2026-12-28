// A failed build, recording or player check can outlast the HTTP retries.
// Revisit only unresolved entries after the normal queue, in a fresh browser.
// The original plan (including limits and protected entries) remains binding.
export const retryRounds=3;
// A navigation that never reached the origin says nothing about the
// recording. Once the site responds, restore up to three missed passes.
const disconnected=why=>/^(?:page\.goto: net::ERR_(?:CONNECTION_|PROXY_CONNECTION_|TUNNEL_CONNECTION_|NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|NETWORK_CHANGED|TIMED_OUT)|page\.goto: Timeout \d+ms exceeded)/.test(why);
// A film is useful as a last resort, but it cannot restore an interactive
// component or respond to the next gesture. Retry the original build first.
export const allowPageFallback=(options,report)=>!options.audit&&!options['no-capture']&&
  (options.attempts===1||(report.retries?.length||0)>=retryRounds);
export async function retryPreviews(rows,options,report,run){
  if(options.audit||options['no-capture']||options.attempts===1)return;
  let candidates=rows.filter(r=>['page','source','registry','package'].includes(r.action)&&!r.rule.skip&&!r.previous?.protected);
  const missed=new Map();
  for(let round=1;round<=retryRounds*2;round++){
    candidates=candidates.filter(({item:{id}})=>{
      const entry=report.entries[id];
      if(entry?.status!=='review'||entry.permanent)return false;
      if(round<=retryRounds){
        if(disconnected(entry.reason))missed.set(id,(missed.get(id)||0)+1);
        return true;
      }
      // Don't double the queue if the network is still offline.
      if(round===retryRounds+1&&disconnected(entry.reason))return false;
      return round-retryRounds<=(missed.get(id)||0);
    });
    if(!candidates.length)break;
    const previous=Object.fromEntries(candidates.map(({item:{id}})=>[id,report.entries[id].reason]));
    (report.retries??=[]).push({round,started:new Date().toISOString(),previous});
    await run(candidates,(round-1)%retryRounds+1);
  }
}
