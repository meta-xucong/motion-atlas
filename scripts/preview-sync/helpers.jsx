import React from 'react';
import {clsx} from 'clsx';
import {twMerge} from 'tailwind-merge';
export const cn=(...parts)=>twMerge(clsx(...parts));
export const useIsMobile=()=>window.matchMedia('(max-width: 640px)').matches;
export const useMobile=useIsMobile;
export const usePathname=()=>location.pathname;
// The opaque preview origin has no localStorage. Keep the demo theme in memory.
export function useTheme(){
  const [theme,set]=React.useState('light');
  const setTheme=value=>{
    document.documentElement.classList.toggle('dark',value==='dark');
    set(value);
  };
  return {theme,resolvedTheme:theme==='dark'?'dark':'light',setTheme};
}
export default function Element({href,children,src,alt='',className,style,fill,width,height}){
  if(href)return <a className={className}>{children}</a>;
  return <img alt={alt} src={src} className={className} width={width} height={height}
    style={fill?{position:'absolute',inset:0,height:'100%',width:'100%',objectFit:'cover',...style}:style}/>;
}
