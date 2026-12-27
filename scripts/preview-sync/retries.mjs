// A failed recording or player check is different from a failed HTTP request.
// Revisit just those public pages after the normal queue, in a fresh browser.
// The original plan (including limits and protected entries) remains binding.
export async function retryPages(rows,options,report,run){
  if(options.audit||options['no-capture']||options.attempts===1)return;
  let candidates=rows.filter(r=>r.action==='page'&&!r.rule.skip&&!r.previous?.protected);
  for(let round=1;round<=2;round++){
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
