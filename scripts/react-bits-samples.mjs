// Original sample content for locally installed official components.
export function renderSample(React,Component,id){
  const h=React.createElement, key=id.slice(3), title='Motion Atlas';
  const children={
    'click-spark':'Click anywhere',
    'border-glow':'Explore motion',
    'glare-hover':'Hover over this card',
    'magnet':'Move near me',
    'pixel-card':'Pixel reveal',
    'spotlight-card':'Spotlight',
    'star-border':'Explore motion',
    'fuzzy-text':title,
    'glitch-text':title,
    'gradient-text':title,
    'shiny-text':title
  };
  const props={
    'blur-text':{text:title,delay:110},
    'circular-text':{text:'MOTION ATLAS • ',size:160,fontSize:18},
    'count-up':{to:2840,duration:2,separator:','},
    'counter':{value:1280,fontSize:50},
    'curved-loop':{marqueeText:'Motion Atlas ✦ ',fontSize:48,curveAmount:160},
    'decrypted-text':{text:title,animateOn:'view'},
    'echo-text':{text:title},
    'fold-text':{text:title},
    'rotating-text':{texts:['Motion','Design','Atlas'],rotationInterval:1800},
    'shuffle':{text:title},
    'split-text':{text:title},
    'stroke-text':{text:title},
    'text-pressure':{text:title},
    'text-type':{text:['Motion Atlas','Design in motion'],typingSpeed:75},
    'true-focus':{sentence:'Motion Atlas',borderColor:'#a78bfa'},
    'glare-hover':{width:190,height:95,background:'#24233c'},
    'pixel-card':{style:{width:180,height:110,display:'grid',placeItems:'center',background:'#24233c'}},
    'spotlight-card':{style:{width:180,height:110,display:'grid',placeItems:'center',background:'#24233c'}},
    'border-glow':{className:'atlas-sample-card'},
    'star-border':{style:{padding:'12px 22px'}},
    'magnet':{style:{padding:16}},
    'click-spark':{style:{width:'100%',height:'100%',display:'grid',placeItems:'center'}},
    'fuzzy-text':{fontSize:'36px'}
  };
  return h(Component,props[key]||{},children[key]??null);
}
