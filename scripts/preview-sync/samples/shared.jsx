import React,{useState} from 'react';

export const pictures=['matter','form','studio','signal'].map(name=>'/studio-v2/'+name+'.webp');
export const titles=['Matter','Form','Studio','Signal'];
export const palette=['#3662f4','#ff6950','#863be8','#0d9086','#da3976'];
export const art=(i,className)=><img src={pictures[i%pictures.length]} alt={titles[i%titles.length]} className={className}/>;

export function Replay({children}){
  const [epoch,reset]=useState(0);
  return <div className="sample-replay">
    <React.Fragment key={epoch}>{children}</React.Fragment>
    <button className="sample-reset" aria-label="重播" onClick={()=>reset(n=>n+1)}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 4v6h6M4.5 10a8 8 0 1 1 1 7"/>
      </svg>
    </button>
  </div>;
}
