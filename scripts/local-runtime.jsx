import React from 'react';
import {createRoot} from 'react-dom/client';
import {components} from '../.local-motion/entries.jsx';
import './preview-fit.css';

class Boundary extends React.Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(error){this.props.onError(error)}
  render(){return this.state.failed?null:this.props.children}
}

export function mount(element,id,onError){
  const Component=components[id];
  if(!Component){onError(new Error('Missing local component'));return ()=>{}}
  const root=createRoot(element,{onUncaughtError:onError,onCaughtError:onError});
  root.render(<Boundary onError={onError}><Component/></Boundary>);
  return ()=>root.unmount();
}
