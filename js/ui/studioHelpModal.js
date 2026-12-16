// @ts-check
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = String(text);
  return n;
}

export const HELP_MANUAL_CHAPTERS = Object.freeze([
  { num: '01', titlePt: 'Roda Rítmica 360° & 16 Formas Escultóricas', titleEn: '360° Rhythm Wheel & 16 Sculptural Forms', bodyPt: 'Clique em qualquer nó da órbita principal para alternar entre Dum, Tak, Ka e Es. A Roda adapta-se aos 16 temas WCAG AA/AAA, 16 formas escultóricas e 4 arquiteturas visuais.', bodyEn: 'Click any node on the main ring to cycle Dum, Tak, Ka, and Es. The Wheel adapts across 16 WCAG themes, 16 sculptural forms, and 4 visual architectures.' },
  { num: '02', titlePt: 'Bateria Eletrônica Multi-Pista & MIDI Pads', titleEn: 'Multi-Track Electronic Drums & MIDI Pads', bodyPt: 'Na aba Bateria & Matriz, dispare 8 vozes por clique, teclado (1–8) ou controladores Web MIDI. Cada pista possui Mute (M), Solo (S), afinação (Pitch) e Master FX.', bodyEn: 'In Drums & Matrix, trigger 8 voices by click, keys 1–8, or Web MIDI controllers. Each lane offers Mute (M), Solo (S), Pitch tuning, and Master FX.' },
  { num: '03', titlePt: 'Zakhrafa Idiomática, Polirritmia & Ciclos Culturais', titleEn: 'Idiomatic Zakhrafa, Polyrhythm & Cultural Cycles', bodyPt: 'Explore 19 ciclos de tradições árabes, otomanas, afro-cubanas, brasileiras, oeste-africanas e indianas. Ative o Anel 2 de polirritmia para visualizar a convergência (LCM).', bodyEn: 'Explore 19 cycles across Arabic, Ottoman, Afro-Cuban, Brazilian, West African, and Indian traditions. Enable Ring 2 polyrhythm to visualize LCM convergence.' },
  { num: '04', titlePt: 'Acompanhador de Taqsim & Onset via AudioWorklet', titleEn: 'Taqsim Companion & AudioWorklet Onset', bodyPt: 'Ligue o Drone Modal (8 Maqamat + Ghammaz) e use Pausa Taqsim para fazer fade-out/in suave da percussão. O detector AudioWorklet mede cada ataque em ms e % de consistência.', bodyEn: 'Enable the Modal Drone (8 Maqamat + Ghammaz) and use Taqsim Break for smooth percussion fade-out/in. The AudioWorklet detector measures each attack in ms and % consistency.' },
  { num: '05', titlePt: 'Interoperabilidade Sayr (#s=..., .sayrpack & Live)', titleEn: 'Sayr Interoperability (#s=..., .sayrpack & Live)', bodyPt: 'Compartilhe sessões via #s=..., exporte/importe pacotes .sayrpack e sincronize tema, arquitetura e idioma em tempo real entre abas dos 5 estúdios Sayr.', bodyEn: 'Share sessions via #s=..., export/import .sayrpack files, and sync theme, architecture, and language live across all 5 Sayr studios.' }
]);

export const RHYTHM_GLOSSARY = Object.freeze([
  { term: "Iqa' (pl. Iqa'at)", pt: 'Ciclo rítmico da música árabe organizado por golpes graves (Dum), agudos (Tak/Ka) e silêncios (Es).', en: 'Arabic rhythmic cycle structured around low (Dum), crisp (Tak/Ka) strokes, and rests (Es).' },
  { term: 'Dum', pt: 'Golpe grave e ressonante no centro da pele (darbuka, riqq ou alfaia), âncora métrica do ciclo.', en: 'Deep resonant center-skin stroke anchoring the cycle.' },
  { term: 'Tak', pt: 'Golpe agudo e seco na borda do tambor com a mão dominante, articulando a pulsação.', en: 'Crisp rim stroke with the dominant hand articulating the pulse.' },
  { term: 'Ka', pt: 'Golpe estalado leve da mão secundária usado em subdivisões e ornamentação Zakhrafa.', en: 'Light crisp stroke from the secondary hand used for subdivisions and Zakhrafa.' },
  { term: 'Es', pt: 'Respiro ou pausa ativa essencial para o balanço e a clareza do ciclo.', en: 'Active rest essential for groove, breathing room, and cycle clarity.' },
  { term: 'Zakhrafa', pt: 'Arte de ornamentar um ciclo rítmico preenchendo espaços sem deslocar os acentos estruturais.', en: 'Art of ornamenting a rhythmic cycle without shifting its structural accents.' },
  { term: 'Aksak / Aqsaq', pt: 'Compasso assimétrico ("manco") otomano/balcânico como 9/8 (2+2+2+3) ou 7/8.', en: 'Asymmetric ("limping") Ottoman/Balkan meter such as 9/8 (2+2+2+3) or 7/8.' },
  { term: 'Polirritmia (LCM)', pt: 'Sobreposição simultânea de duas divisões (ex.: 3 contra 4) que voltam a convergir no Mínimo Múltiplo Comum.', en: 'Simultaneous layering of two pulse divisions (e.g., 3 against 4) converging at their Least Common Multiple.' },
  { term: 'Clave (3:2)', pt: 'Linha-guia sincopada afro-cubana (Son ou Rumba) que organiza toda a seção rítmica.', en: 'Syncopated Afro-Cuban timeline (Son or Rumba) organizing the ensemble.' },
  { term: 'Tala / Khali', pt: 'Ciclo rítmico clássico indiano (ex.: Tintal 16, Rupak 7) com ponto leve chamado Khali.', en: 'Classical Indian rhythmic cycle (e.g., Tintal 16, Rupak 7) featuring the light Khali point.' },
  { term: 'Taqsim', pt: 'Improvisação modal solo apoiada em Drone contínuo (Qarar + Ghammaz) antes da entrada métrica.', en: 'Solo modal improvisation over a continuous Drone (Qarar + Ghammaz) before metric entry.' }
]);

export const HELP_SHORTCUTS = Object.freeze([
  ['Space', 'Tocar / Parar motor rítmico', 'Play / Stop rhythm engine'],
  ['Esc', 'Panic Stop (silencia ritmo e drone) ou fecha modal', 'Panic Stop (silences rhythm & drone) or closes modal'],
  ['1 – 8', 'Disparar pads da bateria eletrônica (Dum a Clave)', 'Trigger electronic drum pads (Dum to Clave)'],
  ['Cmd / Ctrl + K', 'Abrir Paleta de Comandos Rápidos', 'Open Quick Command Palette'],
  ['F', 'Alternar Modo Zen (Palco Limpo)', 'Toggle Zen Mode (Clean Stage)'],
  ['?', 'Abrir / Fechar Manual, Glossário & Diagnóstico', 'Toggle Manual, Glossary & Diagnostics']
]);

const HELP_MODAL_UI_COPY = Object.freeze({
  pt: { title: "Guia do Estúdio — Sayr Iqa' Studio", manual: 'Manual (5)', shortcuts: 'Atalhos (?)', glossary: 'Glossário (11)', diagnostics: 'Diagnóstico' },
  en: { title: "Studio Guide — Sayr Iqa' Studio", manual: 'Manual (5)', shortcuts: 'Shortcuts (?)', glossary: 'Glossary (11)', diagnostics: 'Diagnostics' },
  es: { title: "Guía del Estudio — Sayr Iqa' Studio", manual: 'Manual (5)', shortcuts: 'Atajos (?)', glossary: 'Glosario (11)', diagnostics: 'Diagnóstico' },
  fr: { title: "Guide du Studio — Sayr Iqa' Studio", manual: 'Manuel (5)', shortcuts: 'Raccourcis (?)', glossary: 'Glossaire (11)', diagnostics: 'Diagnostic' },
  ar: { title: "دليل الاستوديو — Sayr Iqa' Studio", manual: 'الدليل (5)', shortcuts: 'الاختصارات (?)', glossary: 'المعجم (11)', diagnostics: 'التشخيص' },
  tr: { title: "Stüdyo Kılavuzu — Sayr Iqa' Studio", manual: 'Kılavuz (5)', shortcuts: 'Kısayollar (?)', glossary: 'Sözlük (11)', diagnostics: 'Tanılama' }
});

export function createStudioHelpModal({ getLang, getDiagnostics }) {
  /** @type {HTMLElement | null} */
  let backdrop = null;
  let activeTab = 'manual';

  function close() {
    if (backdrop) {
      backdrop.remove();
      backdrop = null;
    }
  }

  function renderBody(bodyEl) {
    const isPt = getLang() === 'pt';
    const frag = document.createDocumentFragment();
    if (activeTab === 'manual') {
      const grid = el('div', 'help-cards-grid');
      HELP_MANUAL_CHAPTERS.forEach((ch) => {
        const card = el('article', 'help-item-card');
        card.append(
          el('strong', '', ch.num + ' · ' + (isPt ? ch.titlePt : ch.titleEn)),
          el('p', 'iqa-muted', isPt ? ch.bodyPt : ch.bodyEn)
        );
        grid.append(card);
      });
      frag.append(grid);
    } else if (activeTab === 'shortcuts') {
      const list = el('div', 'help-shortcuts-list');
      HELP_SHORTCUTS.forEach(([key, pt, en]) => {
        const row = el('div', 'help-shortcut-row');
        const kbd = el('kbd', 'help-kbd', key); kbd.dir = 'ltr'; row.append(kbd, el('span', '', isPt ? pt : en));
        list.append(row);
      });
      frag.append(list);
    } else if (activeTab === 'glossary') {
      const grid = el('div', 'help-cards-grid');
      RHYTHM_GLOSSARY.forEach((g) => {
        const card = el('article', 'help-item-card');
        card.append(el('strong', '', g.term), el('p', 'iqa-muted', isPt ? g.pt : g.en));
        grid.append(card);
      });
      frag.append(grid);
    } else {
      const diag = typeof getDiagnostics === 'function' ? getDiagnostics() : {};
      const list = el('div', 'help-shortcuts-list');
      Object.entries(diag).forEach(([k, v]) => {
        const row = el('div', 'help-shortcut-row');
        const badge = el('span', 'onset-badge', String(v)); badge.dir = 'ltr'; row.append(el('strong', '', k), badge);
        list.append(row);
      });
      frag.append(list);
    }
    bodyEl.replaceChildren(frag);
  }

  function open(initialTab = 'manual') {
    if (typeof document === 'undefined') return;
    close();
    activeTab = initialTab;
    const isPt = getLang() === 'pt';

    backdrop = el('div', 'iqa-palette-backdrop');
    backdrop.id = 'iqa-help-modal';
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) close();
    });

    const card = el('div', 'iqa-palette-card help-modal-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    const head = el('div', 'pop-head');
    const uiC = HELP_MODAL_UI_COPY[getLang()] || HELP_MODAL_UI_COPY.en;
    head.append(el('strong', '', uiC.title));
    const closeBtn = el('button', 'iqa-chip', 'Esc');
    closeBtn.type = 'button';
    closeBtn.id = 'btn-close-help-modal';
    closeBtn.addEventListener('click', close);
    head.append(closeBtn);

    const tabs = el('div', 'iqa-row');
    const body = el('div', 'help-modal-body');
    const tabDefs = [
      ['manual', uiC.manual],
      ['shortcuts', uiC.shortcuts],
      ['glossary', uiC.glossary],
      ['diagnostics', uiC.diagnostics]
    ];
    const tabBtns = tabDefs.map(([id, label]) => {
      const b = el('button', 'iqa-chip' + (activeTab === id ? ' is-active' : ''), label);
      b.type = 'button';
      b.dataset.helpTab = id;
      b.addEventListener('click', () => {
        activeTab = id;
        tabBtns.forEach((x) => x.classList.toggle('is-active', x.dataset.helpTab === activeTab));
        renderBody(body);
      });
      tabs.append(b);
      return b;
    });

    renderBody(body);
    card.append(head, tabs, body);
    backdrop.append(card);
    document.body.append(backdrop);
  }

  return { open, close, isOpen: () => Boolean(backdrop) };
}
