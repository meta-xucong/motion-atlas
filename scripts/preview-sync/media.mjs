import {hash} from './plan.mjs';
import {pairs} from './pairs.mjs';
import {download,load,retry,storeAsset} from './storage.mjs';

// Read the upstream catalogue as data only. Keep downloaded footage private.
const revision='b63089a93961c5466ed1a9eaa6518e51c7586dad';
const source='https://raw.githubusercontent.com/DavidHDev/react-bits/'+revision;
const checksum='ad8090e8714b4f6dff1f099be7d9157ff2ea333171ef725a18f742a053bdab2d';
let catalogue,motionCatalogue;

// The public background MP4 stores its playback index at the end. Some
// proxies strip Range on intercepted media requests and return a slow full
// download. Serve only verified byte ranges actually requested by Chromium.
const backgroundMovie='https://openaicomproductionae4b.blob.core.windows.net/production-twill-01/c74791d0-75d2-48e6-acae-96d13bc97c56/paper-planes.mp4';
const movieBytes=21093317,version='0x8DC2E51690A1C07';
export function movieRange(range){
  const match=/^bytes=(\d+)-(\d*)$/.exec(range);
  if(!match)return;
  const start=Number(match[1]),last=match[2]?Number(match[2]):movieBytes-1;
  if(!Number.isSafeInteger(start)||start>=movieBytes||!Number.isSafeInteger(last)||last<start)return;
  return [start,Math.min(last,movieBytes-1,start+524287)];
}
export async function routeMovie(route,page){
  const request=route.request(),url=request.url();
  if(url!==backgroundMovie||request.method()!=='GET'||request.resourceType()!=='media')return route.continue();
  const range=movieRange((await request.allHeaders()).range||'bytes=0-');
  if(!range)return route.continue();
  const [start,end]=range;
  let response;
  try{
    response=await page.request.get(backgroundMovie,{
      headers:{Range:'bytes='+start+'-'+end},maxRedirects:0,timeout:90000
    });
    const headers=response.headers();
    const expected='bytes '+start+'-'+end+'/'+movieBytes;
    if(response.status()!==206||headers['content-range']!==expected||
       headers.etag?.replaceAll('"','')!==version)return await route.continue();
    const body=await response.body();
    if(body.length!==end-start+1)throw Error('演示视频分段不完整');
    return await route.fulfill({status:206,contentType:'video/mp4',body,
      headers:{'content-range':expected,'accept-ranges':'bytes','content-length':String(body.length)}});
  }catch{await route.abort().catch(()=>{})}
  finally{await response?.dispose().catch(()=>{})}
}
export function bitsMap(text){
  const videos=new Map(),owners=new Map();
  for(const [,movie,link] of text.matchAll(/videoUrl:\s*'([^']+)'[^{}]{0,600}?docsUrl:\s*'([^']+)'/g)){
    if(!/^\/assets\/video\/[a-z0-9-]+\.webm$/i.test(movie))continue;
    if(!/^https:\/\/(?:www\.)?reactbits\.dev\/[a-z0-9-]+\/[a-z0-9-]+$/.test(link))continue;
    const key=new URL(link).pathname;
    if(videos.has(key)&&videos.get(key)!==movie||owners.has(movie)&&owners.get(movie)!==key)
      throw Error('官方演示对应关系不唯一');
    videos.set(key,movie);owners.set(movie,key);
  }
  return videos;
}
export function webm(bytes){
  return bytes.length>1024&&bytes.readUInt32BE(0)===0x1a45dfa3&&bytes.subarray(0,64).includes('webm');
}
async function readBits(proxy){
  const url=source+'/src/constants/Information.js';
  let data;
  if(proxy){
    // Use the same fresh, credential-free network context as the recorder.
    // Some networks allow GitHub's raw host only through the local proxy.
    const client=await load('playwright-core').request.newContext({proxy});
    try{
      const response=await client.get(url,{timeout:15000,maxRedirects:0});
      if(response.ok())data=await response.body();
    }catch{}finally{await client.dispose()}
  }
  data??=await download(url,2_000_000);
  if(hash(data)!==checksum)throw Error('官方演示目录校验失败');
  return bitsMap(data.toString());
}
export function motionMap(html){
  const index=new Map();
  for(const [url,folder,framework,demo,type] of html.matchAll(/https:\/\/images\.motion\.dev\/examples\/(stage|previews)\/(react|js|vue|svelte)\/([a-z0-9-]+)\/v-[a-f0-9]+\/(thumb|preview)\.mp4(?=["'\\\s<])/g)){
    if((folder==='stage')!==(type==='thumb'))continue;
    const key=framework+'/'+demo;
    if(index.has(key)&&index.get(key)!==url)index.set(key,null);
    else index.set(key,url);
  }
  return index;
}
const clip=(media,ext)=>({mode:'reel',file:storeAsset(media,ext),note:'官方演示视频 · 静音循环',officialVideo:true});
export function isPublicTrailer(url,item){
  const slug=item.demo;
  if(item.sourceId!=='motion'||item.series!=='sections'||item.referenceKind==='restricted'||
    !/^[a-z0-9-]+$/.test(slug)||item.url!=='https://motion.dev/ui/sections/react-'+slug)return false;
  const match=String(url).match(/^https:\/\/images\.motion\.dev\/ui\/sections\/v-[a-f0-9]+\/([a-z0-9-]+)\.mp4$/);
  return match?.[1]===slug;
}
export async function publicTrailer(page,{rule,item}){
  // The page promotes a subscription on top of a publicly playing trailer.
  // Never record the prompt, request an interactive demo or accept a URL
  // supplied by a different example, signed link or hidden player.
  if(rule.skip||page.url()!==rule.view||item.referenceKind==='restricted')throw Error('无公开演示视频');
  const playing=await page.waitForFunction(()=>{
    const v=document.querySelector('video');
    if(!v||!v.muted||!v.loop||v.paused||v.currentTime<=0||v.readyState<2||!v.videoWidth)return;
    const b=v.getBoundingClientRect();
    if(b.width<innerWidth*.6||b.height<innerHeight*.4||b.bottom<=0||b.right<=0||b.left>=innerWidth||b.top>=innerHeight||
      getComputedStyle(v).visibility!=='visible'||Number(getComputedStyle(v).opacity)===0)return;
    return v.currentSrc;
  },null,{timeout:12000});
  const url=await playing.jsonValue();
  if(!isPublicTrailer(url,item))throw Object.assign(Error('没有对应的公开预告片'),{permanent:true});
  const data=await download(url,16_000_000);
  if(data.length<=1024||data.toString('ascii',4,8)!=='ftyp')throw Error('公开预告片格式无效');
  return {...clip(data,'mp4'),note:'官网公开预告片 · 交互版本需授权'};
}
export async function officialClip({item,rule},options,proxy){
  if(rule.static||rule.skip||item.referenceKind==='restricted')return;
  if(rule.pair?.movie&&item.sourceId==='rb'&&rule.kind==='registry'){
    if(rule.pair!==pairs.get(item.id)||item.url!=='https://www.reactbits.dev/backgrounds/'+item.id.slice(3))return;
    // Accept only the exact bytes reviewed for this component.
    const {movie,digest}=rule.pair;
    const media=await retry(async attempt=>{
      const base=attempt%2?'https://www.reactbits.dev':source+'/public';
      const bytes=await download(base+'/assets/video/'+movie+'.webm',8_000_000,16000);
      if(!webm(bytes)||hash(bytes)!==digest)throw Error('官方视频校验失败');
      return bytes;
    },options.attempts);
    return clip(media,'webm');
  }
  if(rule.kind!=='page')return;
  if(item.sourceId==='motion'&&item.series==='examples'){
    const match=rule.view.match(/^https:\/\/examples\.motion\.dev\/(react|js|vue|svelte)\/([a-z0-9-]+)\?chrome=hidden$/);
    if(!match||item.url!=='https://motion.dev/examples/'+match[1]+'-'+match[2])return;
    motionCatalogue??=retry(async()=>motionMap((await download('https://motion.dev/examples',8_000_000)).toString()),options.attempts).catch(()=>new Map());
    const url=(await motionCatalogue).get(match[1]+'/'+match[2]);
    if(!url)return;
    const bytes=await retry(()=>download(url,8_000_000,16000),options.attempts);
    if(bytes.length>1024&&bytes.toString('ascii',4,8)==='ftyp')return clip(bytes,'mp4');
    return;
  }
  if(item.sourceId!=='rb')return;
  const docs=new URL(item.url);
  if(docs.origin!=='https://www.reactbits.dev'||docs.username||docs.password)return;
  catalogue??=retry(()=>readBits(proxy),options.attempts).catch(()=>new Map());
  const file=(await catalogue).get(docs.pathname);
  if(!file)return;
  const data=await retry(async attempt=>{
    const url=(attempt%2?docs.origin:source+'/public')+file;
    const bytes=await download(url,8_000_000,16000);
    if(!webm(bytes))throw Error('官网视频格式不匹配');
    return bytes;
  },options.attempts);
  return clip(data,'webm');
}
