// @ts-check
import { lcmInt, normalizeStroke } from '../core/rhythmCatalog.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function regularPolyPoints(cx, cy, r, sides, rotDeg = -90) {
  const pts = [];
  for (let i = 0; i < sides; i += 1) {
    const a = ((rotDeg + (i * 360) / sides) * Math.PI) / 180;
    pts.push((cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r).toFixed(1));
  }
  return pts.join(' ');
}

function starPolyPoints(cx, cy, rOut, rIn, tips, rotDeg = -90) {
  const pts = [];
  for (let i = 0; i < tips * 2; i += 1) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = ((rotDeg + (i * 180) / tips) * Math.PI) / 180;
    pts.push((cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r).toFixed(1));
  }
  return pts.join(' ');
}

export function buildSculpturalBackdropGroup(sculptForm, cx = 200, cy = 200) {
  const g = svgEl('g', { class: 'wheel-sculpt-layer', 'data-sculpt-form': sculptForm });
  switch (sculptForm) {
    case 'iznik':
      g.append(svgEl('polygon', { points: starPolyPoints(cx, cy, 174, 152, 12), class: 'wheel-sculpt-stroke' }), svgEl('circle', { cx, cy, r: 58, class: 'wheel-sculpt-soft' }));
      break;
    case 'mesopotamia':
      g.append(svgEl('circle', { cx, cy, r: 172, class: 'wheel-sculpt-stroke', 'stroke-dasharray': '6 4' }), svgEl('circle', { cx: cx + 10, cy: cy - 8, r: 106, class: 'wheel-sculpt-soft' }));
      break;
    case 'artdeco':
      g.append(svgEl('polygon', { points: regularPolyPoints(cx, cy, 176, 16, -90), class: 'wheel-sculpt-stroke' }), svgEl('polygon', { points: starPolyPoints(cx, cy, 164, 124, 8), class: 'wheel-sculpt-soft' }));
      break;
    case 'african':
      g.append(svgEl('polygon', { points: regularPolyPoints(cx, cy, 174, 6, 0), class: 'wheel-sculpt-stroke' }), svgEl('polygon', { points: regularPolyPoints(cx, cy, 156, 6, 30), class: 'wheel-sculpt-soft' }));
      break;
    case 'egyptian':
      g.append(
        svgEl('circle', { cx, cy, r: 172, class: 'wheel-sculpt-stroke' }),
        svgEl('path', { d: 'M200 32 Q252 200 200 368 Q148 200 200 32 Z', class: 'wheel-sculpt-soft' }),
        svgEl('path', { d: 'M32 200 Q200 148 368 200 Q200 252 32 200 Z', class: 'wheel-sculpt-soft' })
      );
      break;
    case 'artnouveau':
      g.append(svgEl('ellipse', { cx, cy, rx: 174, ry: 162, class: 'wheel-sculpt-stroke' }), svgEl('ellipse', { cx, cy, rx: 162, ry: 174, class: 'wheel-sculpt-soft' }));
      break;
    case 'vanguarda':
      g.append(svgEl('polygon', { points: starPolyPoints(cx, cy, 176, 102, 4, -90), class: 'wheel-sculpt-stroke' }), svgEl('polygon', { points: starPolyPoints(cx, cy, 162, 96, 4, -45), class: 'wheel-sculpt-soft' }));
      break;
    case 'ukiyoe':
      g.append(
        svgEl('circle', { cx, cy, r: 172, class: 'wheel-sculpt-stroke' }),
        svgEl('line', { x1: 60, y1: 60, x2: 340, y2: 340, class: 'wheel-sculpt-soft' }),
        svgEl('line', { x1: 340, y1: 60, x2: 60, y2: 340, class: 'wheel-sculpt-soft' })
      );
      break;
    case 'bauhaus':
      g.append(
        svgEl('rect', { x: 34, y: 34, width: 332, height: 332, class: 'wheel-sculpt-stroke' }),
        svgEl('line', { x1: 200, y1: 26, x2: 200, y2: 374, class: 'wheel-sculpt-soft' }),
        svgEl('line', { x1: 26, y1: 200, x2: 374, y2: 200, class: 'wheel-sculpt-soft' })
      );
      break;
    case 'safavid':
      g.append(
        svgEl('rect', { x: 84, y: 84, width: 232, height: 232, class: 'wheel-sculpt-stroke' }),
        svgEl('rect', { x: 84, y: 84, width: 232, height: 232, transform: 'rotate(30 200 200)', class: 'wheel-sculpt-soft' }),
        svgEl('rect', { x: 84, y: 84, width: 232, height: 232, transform: 'rotate(60 200 200)', class: 'wheel-sculpt-soft' })
      );
      break;
    case 'khatam':
      g.append(svgEl('polygon', { points: regularPolyPoints(cx, cy, 174, 3, -90), class: 'wheel-sculpt-stroke' }), svgEl('polygon', { points: regularPolyPoints(cx, cy, 174, 3, 90), class: 'wheel-sculpt-stroke' }));
      break;
    case 'baroque':
      g.append(svgEl('circle', { cx, cy, r: 172, class: 'wheel-sculpt-stroke' }), svgEl('circle', { cx, cy, r: 156, class: 'wheel-sculpt-soft', 'stroke-dasharray': '14 8' }));
      break;
    case 'zellij':
      g.append(svgEl('polygon', { points: regularPolyPoints(cx, cy, 174, 8, -67.5), class: 'wheel-sculpt-stroke' }), svgEl('polygon', { points: regularPolyPoints(cx, cy, 162, 8, -90), class: 'wheel-sculpt-soft' }));
      break;
    case 'tezhip':
      g.append(svgEl('polygon', { points: starPolyPoints(cx, cy, 176, 144, 16), class: 'wheel-sculpt-stroke' }), svgEl('circle', { cx, cy, r: 158, class: 'wheel-sculpt-soft', 'stroke-dasharray': '2 5' }));
      break;
    case 'kufic':
      g.append(
        svgEl('rect', { x: 38, y: 38, width: 324, height: 324, class: 'wheel-sculpt-stroke' }),
        svgEl('rect', { x: 64, y: 64, width: 272, height: 272, class: 'wheel-sculpt-soft' })
      );
      break;
    case 'arabesque':
    default:
      g.append(
        svgEl('circle', { cx, cy, r: 172, class: 'wheel-sculpt-stroke', 'stroke-dasharray': '3 6' }),
        svgEl('rect', { x: 82, y: 82, width: 236, height: 236, class: 'wheel-sculpt-soft' }),
        svgEl('rect', { x: 82, y: 82, width: 236, height: 236, transform: 'rotate(45 200 200)', class: 'wheel-sculpt-soft' })
      );
      break;
  }
  return g;
}

export function updateWheelPlayheadAngle(host, phase01, visible = true) {
  const hand = host?.querySelector('#wheel-hand-group');
  if (!hand) return;
  hand.setAttribute('opacity', visible ? '1' : '0');
  if (visible) {
    const deg = ((Number(phase01) || 0) * 360).toFixed(2);
    hand.setAttribute('transform', 'rotate(' + deg + ' 200 200)');
  }
}

export function renderRhythmWheel360(host, { steps, activeStep, polySteps = [], activePolyStep = -1, sculptForm = 'arabesque', countInBeat = 0, onToggleStep }) {
  if (!host) return;
  const n = Math.max(1, steps.length);
  const cx = 200;
  const cy = 200;
  const rMain = 136;
  const rPoly = 88;

  const svg = svgEl('svg', { viewBox: '0 0 400 400', class: 'iqa-wheel-svg', 'data-sculpt': sculptForm, dir: 'ltr' });

  // Defs: gradientes de profundidade escultórica, aro astrolábio e rastro luminoso do ponteiro
  const defs = svgEl('defs');
  const radBg = svgEl('radialGradient', { id: 'iqaDialGlow', cx: '50%', cy: '44%', r: '56%' });
  radBg.append(
    svgEl('stop', { offset: '0%', 'stop-color': 'var(--iqa-accent)', 'stop-opacity': '0.18' }),
    svgEl('stop', { offset: '58%', 'stop-color': 'var(--iqa-panel)', 'stop-opacity': '0.22' }),
    svgEl('stop', { offset: '86%', 'stop-color': 'var(--iqa-bg)', 'stop-opacity': '0.08' }),
    svgEl('stop', { offset: '100%', 'stop-color': 'transparent', 'stop-opacity': '0' })
  );

  const bezelGrad = svgEl('linearGradient', { id: 'iqaBezelGrad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
  bezelGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': 'var(--iqa-accent)', 'stop-opacity': '0.52' }),
    svgEl('stop', { offset: '50%', 'stop-color': 'var(--iqa-text)', 'stop-opacity': '0.14' }),
    svgEl('stop', { offset: '100%', 'stop-color': 'var(--iqa-accent)', 'stop-opacity': '0.32' })
  );

  const hubGrad = svgEl('radialGradient', { id: 'iqaHubGrad', cx: '38%', cy: '32%', r: '68%' });
  hubGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': 'var(--iqa-elevated)', 'stop-opacity': '0.96' }),
    svgEl('stop', { offset: '100%', 'stop-color': 'var(--iqa-bg)', 'stop-opacity': '0.94' })
  );

  const handTrailGrad = svgEl('linearGradient', { id: 'iqaHandTrail', x1: '50%', y1: '100%', x2: '50%', y2: '0%' });
  handTrailGrad.append(
    svgEl('stop', { offset: '0%', 'stop-color': 'var(--iqa-accent)', 'stop-opacity': '0' }),
    svgEl('stop', { offset: '100%', 'stop-color': 'var(--iqa-accent)', 'stop-opacity': '0.28' })
  );

  defs.append(radBg, bezelGrad, hubGrad, handTrailGrad);
  svg.append(defs);

  // Halo central suave + aro duplo astrolábio + forma escultórica ativa
  svg.append(svgEl('circle', { cx, cy, r: 192, fill: 'url(#iqaDialGlow)' }));
  svg.append(svgEl('circle', { cx, cy, r: 184, class: 'wheel-bezel-outer', stroke: 'url(#iqaBezelGrad)' }));
  svg.append(svgEl('circle', { cx, cy, r: 176, class: 'wheel-bezel-inner' }));
  svg.append(buildSculpturalBackdropGroup(sculptForm, cx, cy));

  // Graduação de bússola 36-ticks no perímetro externo
  const compassG = svgEl('g', { class: 'wheel-compass-ticks' });
  for (let i = 0; i < 36; i += 1) {
    const ang = (i / 36) * Math.PI * 2 - Math.PI / 2;
    const isCard = i % 9 === 0;
    const r1 = isCard ? 176 : 180;
    const r2 = 185;
    compassG.append(svgEl('line', {
      x1: (cx + Math.cos(ang) * r1).toFixed(1),
      y1: (cy + Math.sin(ang) * r1).toFixed(1),
      x2: (cx + Math.cos(ang) * r2).toFixed(1),
      y2: (cy + Math.sin(ang) * r2).toFixed(1),
      class: isCard ? 'wheel-compass-major' : 'wheel-compass-minor'
    }));
  }
  svg.append(compassG);

  // Régua circular graduada dos pulsos do ciclo
  const ticksG = svgEl('g', { class: 'wheel-ticks' });
  for (let i = 0; i < n; i += 1) {
    const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i === 0 || (n % 2 === 0 && i === n / 2);
    const r1 = rMain - (isMajor ? 24 : 15);
    const r2 = rMain + (isMajor ? 22 : 16);
    ticksG.append(svgEl('line', {
      x1: (cx + Math.cos(ang) * r1).toFixed(1),
      y1: (cy + Math.sin(ang) * r1).toFixed(1),
      x2: (cx + Math.cos(ang) * r2).toFixed(1),
      y2: (cy + Math.sin(ang) * r2).toFixed(1),
      class: isMajor ? 'wheel-tick-major' : 'wheel-tick-minor'
    }));
  }
  svg.append(ticksG);

  // Trilha rebaixada + órbita principal + prato central recuado
  svg.append(svgEl('circle', { cx, cy, r: rMain, class: 'wheel-ring-track' }));
  svg.append(svgEl('circle', { cx, cy, r: rMain, class: 'wheel-ring-main' }));
  svg.append(svgEl('circle', { cx, cy, r: 58, class: 'wheel-hub-rim' }));
  svg.append(svgEl('circle', { cx, cy, r: 52, class: 'wheel-hub-plate', fill: 'url(#iqaHubGrad)' }));
  if (polySteps.length > 0) {
    svg.append(svgEl('circle', { cx, cy, r: rPoly, class: 'wheel-ring-poly' }));
  }

  // Ponteiro angular contínuo 60 fps com leque luminoso e gema na ponta
  const initDeg = activeStep >= 0 ? (((activeStep % n) / n) * 360).toFixed(2) : '0';
  const handG = svgEl('g', { id: 'wheel-hand-group', transform: 'rotate(' + initDeg + ' 200 200)', opacity: activeStep >= 0 ? '1' : '0' });
  handG.append(
    svgEl('path', {
      d: 'M 200 200 L 166 68 A 136 136 0 0 1 200 64 Z',
      fill: 'url(#iqaHandTrail)',
      class: 'wheel-hand-sweep'
    }),
    svgEl('line', { x1: cx, y1: cy - 52, x2: cx, y2: cy - rMain, class: 'wheel-hand' }),
    svgEl('circle', { cx, cy: cy - rMain, r: 27, class: 'wheel-pulse-halo' }),
    svgEl('circle', { cx, cy: cy - rMain, r: 4.5, class: 'wheel-hand-tip' })
  );
  svg.append(handG);

  // Nós táteis em 3 camadas (Dum / Tak / Ka / Es) com onda de impacto e suporte a teclado
  steps.forEach((raw, idx) => {
    const tok = normalizeStroke(raw);
    const ang = (idx / n) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(ang) * rMain;
    const y = cy + Math.sin(ang) * rMain;
    const isAct = activeStep === idx;
    const g = svgEl('g', {
      class: 'wheel-node is-' + tok.toLowerCase() + (isAct ? ' is-active' : ''),
      'data-step-idx': idx,
      role: 'button',
      tabindex: '0',
      'aria-label': 'Step ' + (idx + 1) + ' ' + tok,
      'transform-origin': x.toFixed(1) + 'px ' + y.toFixed(1) + 'px'
    });

    if (isAct && tok !== 'ES') {
      g.append(svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 22, class: 'wheel-hit-ripple' }));
    }

    if (tok === 'DUM') {
      g.append(svgEl('polygon', { points: regularPolyPoints(x, y, isAct ? 24 : 20.5, 8, 22.5), class: 'wheel-node-circle' }));
      g.append(svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 15, class: 'wheel-node-inner' }));
      g.append(svgEl('circle', { cx: (x - 5).toFixed(1), cy: (y - 6).toFixed(1), r: 3.2, class: 'wheel-node-glint' }));
    } else if (tok === 'KA') {
      g.append(svgEl('polygon', { points: starPolyPoints(x, y, isAct ? 19 : 15.5, isAct ? 10.5 : 8.8, 4, -90), class: 'wheel-node-circle' }));
    } else {
      const rad = tok === 'TAK' ? (isAct ? 19 : 16.5) : (isAct ? 12.5 : 9.8);
      g.append(svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: rad, class: 'wheel-node-circle' }));
      if (tok === 'TAK') {
        g.append(svgEl('circle', { cx: (x - 4.5).toFixed(1), cy: (y - 5).toFixed(1), r: 2.5, class: 'wheel-node-glint' }));
      }
    }

    const txt = svgEl('text', { x: x.toFixed(1), y: (y + 4).toFixed(1), 'text-anchor': 'middle', class: 'wheel-node-label' });
    txt.textContent = tok === 'DUM' ? 'D' : tok === 'TAK' ? 'T' : tok === 'KA' ? 'K' : '·';
    g.append(txt);
    g.addEventListener('click', () => onToggleStep?.(idx));
    g.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        onToggleStep?.(idx);
      }
    });
    svg.append(g);
  });

  // Nós do anel polirrítmico (Anel 2)
  if (polySteps.length > 0) {
    const pn = polySteps.length;
    polySteps.forEach((raw, idx) => {
      const tok = normalizeStroke(raw);
      const ang = (idx / pn) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(ang) * rPoly;
      const y = cy + Math.sin(ang) * rPoly;
      const isAct = activePolyStep === idx;
      svg.append(svgEl('circle', {
        cx: x.toFixed(1), cy: y.toFixed(1),
        r: isAct ? 10 : 6.8,
        class: 'wheel-poly-dot is-' + tok.toLowerCase() + (isAct ? ' is-active' : '')
      }));
    });
  }

  // Mostrador central editorial
  const centerLbl = svgEl('text', { x: cx, y: cy - 3, 'text-anchor': 'middle', class: 'wheel-center-main' });
  centerLbl.textContent = countInBeat > 0 ? ('COUNT ' + countInBeat) : (polySteps.length > 0 ? (n + ':' + polySteps.length) : (n + ' / ' + steps.filter((s) => s !== 'ES').length));
  const subLbl = svgEl('text', { x: cx, y: cy + 16, 'text-anchor': 'middle', class: 'wheel-center-sub' });
  subLbl.textContent = polySteps.length > 0 ? ('LCM ' + lcmInt(n, polySteps.length)) : sculptForm.toUpperCase();
  svg.append(centerLbl, subLbl);

  host.replaceChildren(svg);
}
