// Original sample content for locally installed official components.
export const backgroundProps={
  'rb-floating-lines':{linesGradient:['#33f6ef','#7457ff','#f788ff'],lineWidth:2.3,glow:1.45,brightness:1.7,depthOfField:.24,
    animationSpeed:1.45,intro:false,backgroundColor:'#07091b',mixBlendMode:'normal',dpr:1},
  'rb-dot-grid':{dotSize:6,gap:12,baseColor:'#8279ed',activeColor:'#69fcff',proximity:96,glow:.78,stretch:.8},
  'rb-galaxy':{saturation:.82,starSize:1.24,glowIntensity:.53,starSpeed:1.3,speed:1.38,rotationSpeed:.22},
  'rb-gradient-waves':{waveColor:'#64dcff',horizonColor:'#903dff',speed:.86,brightness:1.24,relief:1.35,sheen:.34},
  'rb-grid-scan':{scanColor:'#61f4ff',scanDelay:.25,scanDuration:1.8,lineThickness:1.35,glow:1,scanWidth:1.55},
  'rb-lightning':{bolts:3,spread:.86,branches:1.2,glow:1.55,thickness:1.16,color:'#965cff',flicker:.35},
  'rb-orb':{colors:['#e233ff','#31ebff','#5237ff'],glow:1.55,wobble:1.9,bleed:1.4,trail:1.6,speed:1.7},
  'rb-plasma':{color:'#ca76ff',speed:1.6,twist:1.4,shine:1.4,brightness:1.23},
};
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
    'blur-text':{text:title,delay:110,loop:true,loopDelay:3},
    'circular-text':{text:'MOTION ATLAS • ',size:160,fontSize:18},
    'count-up':{to:2840,duration:2,separator:','},
    'counter':{value:1280,fontSize:50},
    'curved-loop':{marqueeText:'Motion Atlas ✦ ',fontSize:88,curveAmount:340},
    'decrypted-text':{text:title,animateOn:'inViewHover',loop:true},
    'echo-text':{text:title},
    'fold-text':{text:title},
    'rotating-text':{texts:['Motion','Design','Atlas'],rotationInterval:1800},
    'shuffle':{text:title},
    'split-text':{text:title},
    'stroke-text':{text:title},
    'text-pressure':{text:title,idle:'wave',alpha:true},
    'text-type':{text:['Motion Atlas','Design in motion'],typingSpeed:75},
    'true-focus':{sentence:'Motion Atlas',borderColor:'#a78bfa'},
    'glare-hover':{width:190,height:95,background:'#24233c'},
    'pixel-card':{style:{width:180,height:110,display:'grid',placeItems:'center',background:'#24233c'}},
    'spotlight-card':{ambient:true,intensity:.5,style:{width:180,height:110,display:'grid',placeItems:'center',background:'#24233c'}},
    'border-glow':{className:'atlas-sample-card',animated:true},
    'star-border':{style:{padding:'12px 22px'}},
    'magnet':{style:{padding:16}},
    'click-spark':{style:{width:'100%',height:'100%',display:'grid',placeItems:'center'}},
    'fuzzy-text':{fontSize:'36px'}
  };
  return h(Component,backgroundProps[id]||props[key]||{},children[key]??null);
}
