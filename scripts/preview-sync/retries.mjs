// A failed build, recording or player check can outlast the HTTP retries.
// Revisit only unresolved entries after the normal queue, in a fresh browser.
// The original plan (including limits and protected entries) remains binding.
export const retryRounds=3;
// A film is useful as a last resort, but it cannot restore an interactive
// component or respond to the next gesture. Retry the original build first.
export const allowPageFallback=(options,report)=>!options.audit&&!options['no-capture']&&
  (options.attempts===1||(report.retries?.length||0)>=retryRounds);
export async function retryPreviews(rows,options,report,run){
  if(options.audit||options['no-capture']||options.attempts===1)return;
  let candidates=rows.filter(r=>['page','source','registry','package'].includes(r.action)&&!r.rule.skip&&!r.previous?.protected);
  for(let round=1;round<=retryRounds;round++){
    candidates=candidates.filter(({item:{id}})=>{
      const entry=report.entries[id];
      return entry?.status==='review'&&!entry.permanent;
    });
    if(!candidates.length)break;
    const previous=Object.fromEntries(candidates.map(({item:{id}})=>[id,report.entries[id].reason]));
    (report.retries??=[]).push({round,started:new Date().toISOString(),previous});
    await run(candidates,round);
  }
}
