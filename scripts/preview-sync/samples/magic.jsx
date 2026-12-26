import React,{useState} from 'react';
import {SWRConfig,unstable_serialize} from 'swr';
import {art,pictures,Replay} from './shared.jsx';
import {Clip} from './clip.jsx';

function BrowserFrame({C}){
  const [simple,set]=useState(false);
  return <button aria-label="切换窗口样式" aria-pressed={simple} className="w-[92%]" onClick={()=>set(v=>!v)}>
    <C.Safari imageSrc={pictures[2]} url="atlas.example" mode={simple?'simple':'default'}/>
  </button>;
}

// The server component's public rendering layer accepts data directly.
// The client component reads the same shape through its normal SWR hook.
function Post({C,client}){
  const text=client?'Studio notes · A study of soft light.':'Field notes · New forms in motion.';
  const post={id_str:'1',text,display_text_range:[0,text.length],entities:{},
    user:{name:'Atlas Studio',screen_name:'atlas_studio',profile_image_url_https:pictures[1]},
    photos:(client?[2,0,1]:[3,1,2]).map(i=>({url:pictures[i],width:720,height:420}))};
  const apiUrl='atlas:local-post';
  const config={fallback:{[unstable_serialize([apiUrl,undefined])]:post},revalidateOnMount:false,revalidateOnReconnect:false};
  return <div data-post="" className="bg-white rounded-xl w-full max-w-lg">
    {client?<SWRConfig value={config}><C.ClientTweetCard apiUrl={apiUrl}/></SWRConfig>:<C.MagicTweet tweet={post}/>}
  </div>;
}

export default function Sample({C,id}){
  switch(id){
    case 'magic-backlight':return <Clip><C.Backlight blur={36}>
      <video className="w-96 h-56 object-cover rounded-xl" autoPlay muted playsInline/>
    </C.Backlight></Clip>;
    case 'magic-blur-fade':return <Replay><div className="flex gap-3">{[0,1,2].map(i=>
      <C.BlurFade key={i} duration={.78} delay={.15+i*.32} offset={24} blur="14px">
        {art(i,'h-60 w-44 rounded-xl object-cover')}
      </C.BlurFade>)}</div></Replay>;
    case 'magic-client-tweet-card':
    case 'magic-tweet-card':return <Post C={C} client={id==='magic-client-tweet-card'}/>;
    case 'magic-safari':return <BrowserFrame C={C}/>;
    case 'magic-video-text':return <Clip><C.VideoText fontSize={27} fontWeight={900} fontFamily="Arial, sans-serif">WAVE</C.VideoText></Clip>;
    default:throw Error('Unknown component');
  }
}
