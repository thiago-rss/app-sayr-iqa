// @ts-check
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

function appendMotifGeometry(g, motifId) {
  switch (motifId) {
    case 'cairo_shamsa':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 44 }),
        svgEl('polygon', { points: '60,10 71,42 104,36 81,60 104,84 71,78 60,110 49,78 16,84 39,60 16,36 49,42' }),
        svgEl('circle', { cx: 60, cy: 60, r: 14 })
      );
      break;
    case 'istanbul_tulip':
      g.append(
        svgEl('ellipse', { cx: 60, cy: 60, rx: 34, ry: 48 }),
        svgEl('path', { d: 'M60 18 C78 40 78 80 60 102 C42 80 42 40 60 18 Z' }),
        svgEl('polygon', { points: '60,38 78,60 60,82 42,60' })
      );
      break;
    case 'baghdad_astrolabe':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46 }),
        svgEl('circle', { cx: 66, cy: 54, r: 24 }),
        svgEl('line', { x1: 16, y1: 84, x2: 104, y2: 36 })
      );
      break;
    case 'isfahan_girih':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46 }),
        svgEl('rect', { x: 28, y: 28, width: 64, height: 64 }),
        svgEl('rect', { x: 28, y: 28, width: 64, height: 64, transform: 'rotate(30 60 60)' }),
        svgEl('rect', { x: 28, y: 28, width: 64, height: 64, transform: 'rotate(60 60 60)' })
      );
      break;
    case 'aleppo_hexagram':
      g.append(
        svgEl('polygon', { points: '60,12 102,84 18,84' }),
        svgEl('polygon', { points: '60,108 18,36 102,36' }),
        svgEl('circle', { cx: 60, cy: 60, r: 18 })
      );
      break;
    case 'chiaroscuro_aperture':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46 }),
        svgEl('circle', { cx: 60, cy: 60, r: 30, 'stroke-dasharray': '10 8' }),
        svgEl('circle', { cx: 60, cy: 60, r: 10 }),
        svgEl('line', { x1: 8, y1: 60, x2: 24, y2: 60 }),
        svgEl('line', { x1: 96, y1: 60, x2: 112, y2: 60 })
      );
      break;
    case 'samarqand_mosaic':
      g.append(
        svgEl('polygon', { points: '60,8 73,47 112,60 73,73 60,112 47,73 8,60 47,47' }),
        svgEl('circle', { cx: 60, cy: 60, r: 22 }),
        svgEl('circle', { cx: 60, cy: 60, r: 9 })
      );
      break;
    case 'fez_zellige':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46 }),
        svgEl('rect', { x: 30, y: 30, width: 60, height: 60 }),
        svgEl('rect', { x: 30, y: 30, width: 60, height: 60, transform: 'rotate(45 60 60)' }),
        svgEl('circle', { cx: 60, cy: 60, r: 14 })
      );
      break;
    case 'tezhip_shamsa':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 44 }),
        svgEl('polygon', { points: '60,14 70,44 100,40 78,60 100,80 70,76 60,106 50,76 20,80 42,60 20,40 50,44' })
      );
      break;
    case 'kufic_maze':
      g.append(
        svgEl('rect', { x: 16, y: 16, width: 88, height: 88 }),
        svgEl('rect', { x: 30, y: 30, width: 60, height: 60 }),
        svgEl('rect', { x: 44, y: 44, width: 32, height: 32 })
      );
      break;
    case 'andalus_arch':
      g.append(
        svgEl('rect', { x: 20, y: 16, width: 80, height: 88, rx: 4 }),
        svgEl('path', { d: 'M36 104 V62 A24 24 0 1 1 84 62 V104' }),
        svgEl('circle', { cx: 60, cy: 54, r: 10 })
      );
      break;
    case 'cordoba_ribs':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46 }),
        svgEl('line', { x1: 27, y1: 27, x2: 93, y2: 93 }),
        svgEl('line', { x1: 93, y1: 27, x2: 27, y2: 93 }),
        svgEl('line', { x1: 60, y1: 14, x2: 60, y2: 106 }),
        svgEl('line', { x1: 14, y1: 60, x2: 106, y2: 60 })
      );
      break;
    case 'nile_lotus':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46 }),
        svgEl('path', { d: 'M60 16 Q82 60 60 104 Q38 60 60 16 Z' }),
        svgEl('path', { d: 'M16 60 Q60 38 104 60 Q60 82 16 60 Z' })
      );
      break;
    case 'levant_ablaq':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46 }),
        svgEl('circle', { cx: 60, cy: 60, r: 34, 'stroke-dasharray': '12 10' }),
        svgEl('polygon', { points: '60,28 92,60 60,92 28,60' })
      );
      break;
    case 'bosphorus_compass':
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46 }),
        svgEl('polygon', { points: '60,12 71,49 108,60 71,71 60,108 49,71 12,60 49,49' }),
        svgEl('circle', { cx: 60, cy: 60, r: 12 })
      );
      break;
    case 'sadaf_octagram':
    default:
      g.append(
        svgEl('circle', { cx: 60, cy: 60, r: 46, 'stroke-dasharray': '2.5 5.5' }),
        svgEl('rect', { x: 31, y: 31, width: 58, height: 58 }),
        svgEl('rect', { x: 31, y: 31, width: 58, height: 58, transform: 'rotate(45 60 60)' }),
        svgEl('circle', { cx: 60, cy: 60, r: 12 })
      );
      break;
  }
}

export function createMotifBadgeSvg(motifId = 'sadaf_octagram', size = 24) {
  const svg = svgEl('svg', {
    viewBox: '0 0 120 120',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2.6',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true'
  });
  const g = svgEl('g');
  appendMotifGeometry(g, motifId);
  svg.append(g);
  return svg;
}

export function renderBrandMedallion(host, motifId = 'sadaf_octagram') {
  if (!host) return;
  const svg = svgEl('svg', { viewBox: '0 0 120 120', width: 38, height: 38, class: 'brand-medallion-svg', 'aria-hidden': 'true' });
  svg.append(
    svgEl('circle', { cx: 60, cy: 60, r: 55, class: 'medallion-bg' }),
    svgEl('circle', { cx: 60, cy: 60, r: 48, class: 'medallion-ring-dashed' })
  );
  const g = svgEl('g', { class: 'medallion-motif', transform: 'translate(14 14) scale(0.7667)' });
  appendMotifGeometry(g, motifId);
  svg.append(g);
  host.replaceChildren(svg);
}
