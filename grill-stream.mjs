import {validGrillQuestion} from './grill.mjs';

// An incomplete Grill response is only a preview. Never use it for history,
// handoff, recommendations or validation of the finished turn.
const strings=new Set(['phase','domain','summary','question','reason','title','scope']);
const lists=new Set(['options','decisions','open','checks']);
const incomplete=Symbol('more');

// The Grill schema is flat: strings, string arrays and one integer. Decode
// individual JSON strings, withholding a trailing escape or split surrogate.
export function readGrillDraft(src,finish=false){
  if(!src||src.length>16384)return null;
  const fields=Object.create(null);
  let i=0;
  function peek(){
    while(i<src.length&&/\s/.test(src[i]))i++;
    if(i===src.length)throw incomplete;
    return src[i];
  }
  function expect(ch){
    if(peek()!==ch)throw new SyntaxError();
    i++;
  }
  function string(write){
    expect('"');
    const start=i-1;
    while(i<src.length){
      if(src[i]==='"'){
        write(JSON.parse(src.slice(start,++i)));
        return;
      }
      if(src[i]==='\\'){
        const end=i+(src[i+1]==='u'?6:2);
        if(end>src.length)break;
        i=end;
      }else i++;
    }
    write(JSON.parse(src.slice(start,i)+'"').replace(/[\uD800-\uDBFF]$/,''));
    throw incomplete;
  }
  try{
    expect('{');
    while(peek()!=='}'){
      let key;
      string(s=>{key=s});
      if(Object.hasOwn(fields,key))return null;
      expect(':');
      if(strings.has(key)){
        string(s=>{fields[key]=s});
      }else if(lists.has(key)){
        const list=fields[key]=[];
        expect('[');
        while(peek()!==']'){
          string(s=>list.push(s));
          if(peek()!==']')expect(',');
        }
        i++;
      }else if(key==='recommended'){
        if(!/[0-4]/.test(peek()))return null;
        fields[key]=src[i++];
      }else return null;
      if(peek()!=='}')expect(',');
    }
    if(src.slice(i+1).trim())return null;
  }catch(e){
    if(e!==incomplete)return null;
  }
  const {phase,domain}=fields;
  if(!['web','video','other'].includes(domain)||!['ask','brief'].includes(phase)||finish&&phase!=='brief')return null;
  const clean=s=>s?.replace(/\s+/g,' ').trim()||'';
  const summary=clean(fields.summary);
  if(phase==='ask'){
    const question=clean(fields.question),options=(fields.options||[]).map(clean).filter(Boolean);
    if((question&&!validGrillQuestion(question))||options.length>4||options.some(x=>x.length>100))return null;
    if(!summary&&!question)return null;
    return {phase,summary:summary.slice(0,180),question,options:question?options:[]};
  }
  const title=clean(fields.title),scope=clean(fields.scope);
  const lines=k=>(fields[k]||[]).map(clean).filter(Boolean);
  if(!summary&&!title||src.length>12000)return null;
  const draft={phase,title,summary,scope,decisions:lines('decisions'),open:lines('open'),checks:lines('checks')};
  return JSON.stringify(draft).length<=2000?draft:null;
}

export function createGrillStream(emit,finish){
  let itemId,source='',previous='null',timer,frames=0;
  function publish(draft){
    const next=JSON.stringify(draft);
    if(next===previous)return;
    previous=next;
    emit(draft);
  }
  function flush(){
    clearTimeout(timer);
    timer=null;
    if(itemId&&frames<512){
      const draft=readGrillDraft(source,finish);
      if(draft)frames++;
      publish(draft);
    }
  }
  function reset(){
    clearTimeout(timer);
    timer=null;
    itemId=null;
    source='';
  }
  function update(method,p){
    if(method==='item/started'&&p.item?.type==='agentMessage'){
      reset();
      publish(null);
      // Only expose the final-answer channel. No commentary or tool output.
      if(p.item.phase!=='final_answer'||!p.item.id||!displayable(p.item))return;
      itemId=p.item.id;
      source=p.item.text||'';
    }else if(method==='item/agentMessage/delta'&&itemId&&p.itemId===itemId&&typeof p.delta==='string'){
      source+=p.delta;
    }else if(method==='item/completed'&&itemId&&p.item?.id===itemId){
      if(p.item.type==='agentMessage'&&p.item.phase==='final_answer'&&displayable(p.item)){
        source=p.item.text;
        flush();
      }else publish(null);
      reset();
      return;
    }else return;
    if(typeof source!=='string'||source.length>16384){
      reset();
      publish(null);
    }else if(!timer){
      // Coalesce tokens delivered together without adding a typing delay.
      timer=setTimeout(flush,previous==='null'?0:24);
    }
  }
  return {update,close:reset};
}

export function displayable(item){
  const m=item.moderation;
  return !m?.moderated&&(!m?.display||m.display.mode==='show');
}
