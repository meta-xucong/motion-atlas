import React from 'react';
import {createRoot} from 'react-dom/client';
import {components} from '../.local-motion/entries.jsx';

class Boundary extends React.Component {
  componentDidCatch(error){this.props.onError(error)}
  render(){return this.props.children}
}

export function mount(element,id,onError){
  const Component=components[id];
  if(!Component){onError(new Error('Missing local component'));return ()=>{}}
  const root=createRoot(element);
  root.render(<Boundary onError={onError}><Component/></Boundary>);
  return ()=>root.unmount();
}
