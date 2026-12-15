// @ts-check
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

/**
 * Cria um ícone SVG monocromático no padrão editorial da suíte Sayr Audio Labs.
 * @param {string} name
 * @param {number} [size=16]
 */
export function createAtelierIcon(name, size = 16) {
  const svg = svgEl('svg', {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.8',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    class: 'sayr-ico',
    'aria-hidden': 'true'
  });

  switch (name) {
    case 'play':
      svg.append(svgEl('polygon', { points: '6,4 20,12 6,20', fill: 'currentColor', stroke: 'none' }));
      break;
    case 'stop':
      svg.append(svgEl('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2, fill: 'currentColor', stroke: 'none' }));
      break;
    case 'search':
    case 'command':
      svg.append(svgEl('circle', { cx: 11, cy: 11, r: 7 }), svgEl('line', { x1: 20, y1: 20, x2: 16.2, y2: 16.2 }));
      break;
    case 'palette':
      svg.append(
        svgEl('path', { d: 'M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 12 3z' }),
        svgEl('circle', { cx: 7.5, cy: 10.5, r: 1, fill: 'currentColor', stroke: 'none' }),
        svgEl('circle', { cx: 10.5, cy: 7.5, r: 1, fill: 'currentColor', stroke: 'none' }),
        svgEl('circle', { cx: 15, cy: 7.8, r: 1, fill: 'currentColor', stroke: 'none' })
      );
      break;
    case 'more':
      svg.append(
        svgEl('circle', { cx: 6, cy: 12, r: 1.5, fill: 'currentColor', stroke: 'none' }),
        svgEl('circle', { cx: 12, cy: 12, r: 1.5, fill: 'currentColor', stroke: 'none' }),
        svgEl('circle', { cx: 18, cy: 12, r: 1.5, fill: 'currentColor', stroke: 'none' })
      );
      break;
    case 'wheel':
      svg.append(
        svgEl('circle', { cx: 12, cy: 12, r: 9 }),
        svgEl('circle', { cx: 12, cy: 12, r: 3 }),
        svgEl('line', { x1: 12, y1: 3, x2: 12, y2: 9 })
      );
      break;
    case 'drums':
      svg.append(
        svgEl('rect', { x: 3, y: 4, width: 7, height: 7, rx: 1.5 }),
        svgEl('rect', { x: 14, y: 4, width: 7, height: 7, rx: 1.5 }),
        svgEl('rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }),
        svgEl('rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 })
      );
      break;
    case 'sliders':
      svg.append(
        svgEl('line', { x1: 4, y1: 6, x2: 20, y2: 6 }),
        svgEl('circle', { cx: 9, cy: 6, r: 2 }),
        svgEl('line', { x1: 4, y1: 12, x2: 20, y2: 12 }),
        svgEl('circle', { cx: 15, cy: 12, r: 2 }),
        svgEl('line', { x1: 4, y1: 18, x2: 20, y2: 18 }),
        svgEl('circle', { cx: 10, cy: 18, r: 2 })
      );
      break;
    case 'mic':
      svg.append(
        svgEl('rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }),
        svgEl('path', { d: 'M5 11a7 7 0 0 0 14 0' }),
        svgEl('line', { x1: 12, y1: 18, x2: 12, y2: 22 })
      );
      break;
    case 'book':
      svg.append(
        svgEl('path', { d: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z' }),
        svgEl('line', { x1: 8, y1: 8, x2: 16, y2: 8 }),
        svgEl('line', { x1: 8, y1: 12, x2: 14, y2: 12 })
      );
      break;
    case 'volume':
      svg.append(
        svgEl('polygon', { points: '4,9 9,9 14,5 14,19 9,15 4,15' }),
        svgEl('path', { d: 'M17.5 8.5a5 5 0 0 1 0 7' })
      );
      break;
    case 'chevron':
      svg.append(svgEl('polyline', { points: '6,9 12,15 18,9' }));
      break;
    default:
      svg.append(svgEl('circle', { cx: 12, cy: 12, r: 8 }));
      break;
  }
  return svg;
}
