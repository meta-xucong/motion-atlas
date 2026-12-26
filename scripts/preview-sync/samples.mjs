// Only these reviewed exports can be fetched. Pin the exact TSX bytes, not
// volatile metadata or install instructions in the registry responses.
const samples=[
  ['ac-spotlight','enter','5bf5e3c43a1dab43e6e0ac56c4783132608b91a2fabdc4a61b2b961ef519093d'],
  ['ac-background-beams','automatic','a6cb4847ec4af2602d523b34eb1d3fd991f1b47b803635b114fc8313199f3682'],
  ['ac-parallax-scroll','wheel','bb2239b61315bc147d95baa59fd78bc58201d2a8955ddcd58746d2d0427794b6'],
  ['ac-parallax-scroll-2','wheel','508bacdeddb914de181fd5b7d91add8408ff8742ba062cfd9ddff9d7ac820bb1'],
  ['ac-tracing-beam','wheel','99378566d3354d734f4d7da530875e6e1746ce28a6bf819df971632990d4254f'],
  ['ac-text-generate-effect','enter','f2a73f7adcb16395da2323b2485b2eed0c59caddcdb3b6ac2c0fadae81d1c22f'],
  ['ac-moving-border','automatic','b1cf4ffc66cc3c220383fb0904d7505265bf65ebfbec2e714763114599ea8b25'],
  ['ac-lamp','enter','dfbfe0609b4a9e48912ce44601e77a478b7b7b145de34a0163e124de4e86862f'],
  ['ac-card-hover-effect','across','af736705935d3cda78f5ec03d23c808ed52e881902f0d03180b194a9cf67c309'],
  ['ac-3d-card','sweep','ec2f994a294aa81bb10d8a4a8512e1d9d90acdccf2fb1c8eadf83874c5be34e8'],
  ['ac-input','input','07d015c40c7ea00c108df95dc80d50c52c74aafe900ec48f7ed33058ade5fe6e'],
  ['ac-label','label','0e7dbd95b199d23704af5c4b5517fabc1595ef3dea448b9a0158654d1765ac4b'],
  ['ac-aurora-background','automatic','6b40cb23961819bb3619e61cbf971990c797133a29e767814fb5d578d1d83f3c'],
  ['ac-wobble-card','sweep','e044c7bc932752221b9e6c724cf304495a26376da27316c1a53fc0d207133516'],
  ['ac-text-hover-effect','across','6921dc858bc64ac90e791720660ceac965df94986867e82d28a6eb2d8fe53518'],
  ['ac-magnetic-button','across','92960c6a3390d4a74da91de2eeb506da2930a532783aa4c99c78fcee01758181'],
  ['mp-animated-background','across','fa592713c408eaf58b21976c20737d84239c42a0b7e47cf9e7843121b1c0852c'],
  ['mp-animated-number','automatic','3b4a9f3262cb79527fba01a76576e920e340137f0643bf34a7732f7f8b1ff792'],
  ['mp-border-trail','automatic','6b6334b83c97304c68143a45971fe492aaf24676047d05e4fec13cd42cefe916'],
  ['mp-disclosure','trigger','6ff585f95b063f1fdcff31c117051f732ef247a99fe039fe500bcccb3dc8bd40'],
  ['mp-dock','dock','5b624424f0fd8b66f174ecbd4e0d8c260f438d933963126bf34298eadcebf719'],
  ['mp-glow-effect','automatic','cd9f31a6d7cf261801569547241530794f578b37b946ff320bd6192897658949'],
  ['mp-in-view','wheel','8504e2e6fd2126619be6170132c8557fb2070a6a5225587cd2813f1f83b1e468'],
  ['mp-magnetic','across','3fd95392d2c7929336a25e513130c26ae4b57af695fceb01378800cd10522762'],
  ['mp-scroll-progress','wheel','e5decf683e55b351e971ecb47483e12169daaaf1a0a7ba079a2270d8ca6270b3'],
  ['mp-sliding-number','automatic','9ca66075407134fd5dead648e40cd5e28fac7307e712018a7c83e5a000636ec5'],
  ['mp-spotlight','sweep','04419912db5ebe72a03199a39265a3db33398b3c48c0e854e9fb5be604700041'],
  ['mp-text-effect','enter','4b93c0ea6b9d747d69b7a244d5279f790a11a784e73713f3fe17a636abf53484'],
  ['mp-text-roll','enter','3b5ff3fea2734bedfe03cfe03561c3e04e5e4f97152ed3e748fb45093b716ca6'],
  ['mp-text-scramble','enter','aca42b2cd763a631cc539c092cae495b1e8b8c6c162d2260286029ca524784aa'],
  ['mp-text-shimmer','automatic','a294c8a1092296a38e28128ad8f2953401fcca85b5ae29ee479bd71bfac3348e'],
  ['mp-tilt','sweep','a572d002cf82f396eea5ea4e04665114bee7ed075ad0123f32bc0dfa5867abf4'],
  ['cu-bg-media','media','f29727b7c0b7d83dda99b1f66b04d7d1933a20135f81d69b949c5ade1eccc9e1'],
  ['cu-canvas-fractal-grid','sweep','33b1a319577bb367a137f4c90166328bb6ee5b828dbccf577b021293969994fa'],
  ['cu-cosmic-button','hover','a3b0a8ba0787f97def6a4a97f0a674e663a114aa2dbe6d78c5e9f2769240ce65'],
  ['cu-direction-aware-tabs','highlight','e0fd337557453325a9cfcd25c803aa5aa57d137ebccbe12658415c7162c6a260'],
  ['cu-distorted-glass','glass','f16df915a47d9e46c113b598d908f2579f6fd67cd7438d6fe2c2a27d0eb94e79'],
  ['cu-dock','dock','847ae57ac9e44e46f8e9927bc8a7feaf7d778af2d6f63b11853960237494467e'],
  ['cu-expandable','trigger','49470c2fe5badf937c3a9ff523aef703cf9da9853f667a54da437ed0609e59a7'],
  ['au-accordion','highlight'],
  ['au-dialog','dialog'],
  ['au-tabs','highlight'],
  ['ld-border-beam','automatic'],
  ['ld-thinking-orbs','automatic'],
  ['ld-liquid-gooey','trigger'],
  ['magic-backlight','media'],
  ['magic-blur-fade','enter'],
  ['magic-client-tweet-card','tweet'],
  ['magic-safari','still'],
  ['magic-tweet-card','tweet'],
  ['magic-video-text','media']
];
export const sampleGestures=new Map(samples.filter(([,action])=>action!=='still').map(([id,action])=>[id,action]));
export const sampleEntries=new Map(samples.map(([id,gesture,digest])=>{
  const source=id.split('-')[0],name=id.slice(source.length+1);
  const kind=digest?'registry':source==='magic'?'source':'package';
  const entry=digest?[name,digest]:kind==='source'?['registry/magicui/'+name+'.tsx']:
    [source==='au'?'@animate-ui/react/primitives/radix-ui/'+name:name];
  return [id,{kind,entry,sample:gesture}];
}));
