// Regenerate the small, local sprite from the same Lucide set as Studio V2.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { writeFile } from 'node:fs/promises';
import * as icons from 'lucide-react';

const names = [
  'ArrowUp', 'ArrowUpRight', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ChevronDown',
  'Plus', 'Minus', 'Menu', 'X', 'Play', 'Pause', 'Square', 'Maximize2', 'RotateCcw',
  'Sparkles', 'Zap', 'RefreshCw', 'Check', 'Lightbulb', 'CircleHelp', 'ListFilter',
  'Aperture','Camera','Layers','Sun','Heart','Music','Bell','GripVertical','Monitor',
  'Smartphone','Type','ArrowRightLeft','Contrast','CircleAlert'
];
const symbols = names.map(name => {
  const svg = renderToStaticMarkup(createElement(icons[name]));
  const body = svg.slice(svg.indexOf('>') + 1, svg.indexOf('</svg>'));
  return '  <symbol id="'+name+'" viewBox="0 0 24 24">'+body+'</symbol>';
});
await writeFile(new URL('../public/assets/icons.svg',import.meta.url), [
  '<svg xmlns="http://www.w3.org/2000/svg">',
  '  <!-- Lucide icons. License in public/studio-v2/credits.txt -->',
  ...symbols, '</svg>', ''
].join('\n'));
