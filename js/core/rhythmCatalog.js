// @ts-check
export const SCULPTURAL_FORMS = Object.freeze([
  'arabesque', 'iznik', 'mesopotamia', 'artdeco', 'african', 'egyptian',
  'artnouveau', 'vanguarda', 'ukiyoe', 'bauhaus', 'safavid', 'khatam',
  'baroque', 'zellij', 'tezhip', 'kufic'
]);

export const CULTURAL_REGIONS = Object.freeze([
  { id: 'all', labelPt: 'Todos os Contextos', labelEn: 'All Contexts' },
  { id: 'arabic_levant', labelPt: 'Árabe & Levante', labelEn: 'Arabic & Levant' },
  { id: 'ottoman_balkan', labelPt: 'Otomano & Balcãs', labelEn: 'Ottoman & Balkans' },
  { id: 'afro_maghreb', labelPt: 'Oeste Africano & Magrebe', labelEn: 'West Africa & Maghreb' },
  { id: 'afro_latin', labelPt: 'Afro-Cubano & Latino', labelEn: 'Afro-Cuban & Latin' },
  { id: 'brazilian', labelPt: 'Brasil & Nordeste', labelEn: 'Brazilian Grooves' },
  { id: 'indian_global', labelPt: 'Indiano & Jazz/Global', labelEn: 'Indian & Jazz/Global' }
]);

export const RHYTHM_CATALOG = Object.freeze([
  Object.freeze({
    id: 'iqa_maqsum', region: 'arabic_levant', meter: '4/4', subdiv: '2+2+2+2', defaultBpm: 96,
    namePt: 'Maqsum (4/4) — Pilar Árabe', nameEn: 'Maqsum (4/4) — Arabic Pillar',
    notePt: 'D T · T D · T · — Base clássica do repertório árabe.',
    noteEn: 'D T · T D · T · — Core foundation of Arabic music.',
    steps: ['DUM', 'TAK', 'ES', 'TAK', 'DUM', 'ES', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'iqa_baladi', region: 'arabic_levant', meter: '4/4', subdiv: '2+2+2+2', defaultBpm: 92,
    namePt: 'Baladi / Masmudi Saghir (4/4)', nameEn: 'Baladi / Masmudi Saghir (4/4)',
    notePt: 'D D · T D · T · — Dois Dums graves na abertura.',
    noteEn: 'D D · T D · T · — Twin opening low Dums.',
    steps: ['DUM', 'DUM', 'ES', 'TAK', 'DUM', 'ES', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'iqa_saidi', region: 'arabic_levant', meter: '4/4', subdiv: '2+2+2+2', defaultBpm: 100,
    namePt: "Sa'idi (4/4) — Alto Egito", nameEn: "Sa'idi (4/4) — Upper Egypt",
    notePt: 'D T · D D · T · — Dois Dums centrais pulsantes.',
    noteEn: 'D T · D D · T · — Driving central twin Dums.',
    steps: ['DUM', 'TAK', 'ES', 'DUM', 'DUM', 'ES', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'iqa_wahda', region: 'arabic_levant', meter: '4/4', subdiv: '4+4', defaultBpm: 84,
    namePt: 'Wahda (4/4) — Lírico / Tarab', nameEn: 'Wahda (4/4) — Lyrical / Tarab',
    notePt: 'Espaçoso, ideal para entrada de Taqsim e canto.',
    noteEn: 'Spacious cycle ideal for Taqsim transitions and Tarab.',
    steps: ['DUM', 'ES', 'ES', 'TAK', 'ES', 'ES', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'iqa_malfuf', region: 'arabic_levant', meter: '2/4', subdiv: '3+3+2', defaultBpm: 118,
    namePt: 'Malfuf (2/4) — Circular', nameEn: 'Malfuf (2/4) — Circular',
    notePt: 'Acento 3+3+2 de alta energia para aberturas.',
    noteEn: 'High-energy 3+3+2 pulse for lively openings.',
    steps: ['DUM', 'ES', 'ES', 'TAK', 'ES', 'ES', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'iqa_ayyub', region: 'arabic_levant', meter: '2/4', subdiv: '3+1+2+2', defaultBpm: 112,
    namePt: 'Ayyub / Zar (2/4) — Transe', nameEn: 'Ayyub / Zar (2/4) — Trance',
    notePt: 'Ciclo hipnótico de dhikr e passagens rápidas de Longa.',
    noteEn: 'Hypnotic groove used in Sufi dhikr and lively Longa sections.',
    steps: ['DUM', 'ES', 'ES', 'KA', 'DUM', 'ES', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'iqa_masmudi_kabir', region: 'arabic_levant', meter: '8/4', subdiv: '4+4+4+4', defaultBpm: 94,
    namePt: 'Masmudi Kabir (8/4) — Majestoso', nameEn: 'Masmudi Kabir (8/4) — Majestic',
    notePt: 'Ciclo amplo de 16 subdivisões para Muwashahat e Bashraf.',
    noteEn: 'Grand 16-step cycle for stately Muwashahat and Bashraf.',
    steps: ['DUM', 'ES', 'DUM', 'ES', 'ES', 'ES', 'TAK', 'ES', 'DUM', 'ES', 'ES', 'ES', 'TAK', 'ES', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'iqa_jurjina', region: 'arabic_levant', meter: '10/8', subdiv: '3+2+2+3', defaultBpm: 112,
    namePt: 'Jurjina (10/8) — Bagdá / Iraque', nameEn: 'Jurjina (10/8) — Baghdad / Iraq',
    notePt: 'Ciclo iraquiano com respiro característico no final.',
    noteEn: 'Signature Iraqi 10/8 cycle with spacious trailing rests.',
    steps: ['DUM', 'ES', 'TAK', 'DUM', 'ES', 'TAK', 'ES', 'TAK', 'ES', 'ES']
  }),
  Object.freeze({
    id: 'iqa_samai_thaqil', region: 'ottoman_balkan', meter: '10/8', subdiv: '3+2+2+3', defaultBpm: 88,
    namePt: "Sama'i Thaqil (10/8 · 3+2+2+3)", nameEn: "Sama'i Thaqil (10/8 · 3+2+2+3)",
    notePt: "Ciclo nobre assimétrico das composições Sama'i.",
    noteEn: "Noble asymmetric cycle of classical Sama'i forms.",
    steps: ['DUM', 'ES', 'ES', 'TAK', 'ES', 'DUM', 'DUM', 'TAK', 'KA', 'ES']
  }),
  Object.freeze({
    id: 'iqa_aqsaq', region: 'ottoman_balkan', meter: '9/8', subdiv: '2+2+2+3', defaultBpm: 118,
    namePt: 'Aqsaq / Aksak (9/8 · 2+2+2+3)', nameEn: 'Aqsaq / Aksak (9/8 · 2+2+2+3)',
    notePt: 'Passo assimétrico otomano e balcânico com final alongado.',
    noteEn: 'Limping Ottoman/Balkan 9/8 groove with elongated 3-step tail.',
    steps: ['DUM', 'ES', 'TAK', 'ES', 'DUM', 'ES', 'TAK', 'ES', 'TAK']
  }),
  Object.freeze({
    id: 'cell_chaabi_68', region: 'afro_maghreb', meter: '6/8', subdiv: '3+3', defaultBpm: 114,
    namePt: 'Chaabi / Gnawa (6/8 · Magrebe)', nameEn: 'Chaabi / Gnawa (6/8 · Maghreb)',
    notePt: 'Pulso ternário norte-africano compartilhado entre Chaabi e Gnawa.',
    noteEn: 'Hypnotic North African 6/8 groove bridging Chaabi and Gnawa.',
    steps: ['DUM', 'ES', 'TAK', 'DUM', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'cell_bembe_12_8', region: 'afro_maghreb', meter: '12/8', subdiv: '2+2+1+2+2+2+1', defaultBpm: 116,
    namePt: 'Linha de Sino Bembe (12/8 · Oeste Africano)', nameEn: 'Bembe Bell Pattern (12/8 · West Africa)',
    notePt: 'Matriz ternária assimétrica de 12 pulsos, chave da polirritmia 3:2.',
    noteEn: 'Asymmetric 12-pulse bell timeline, cornerstone of 3:2 polyrhythm.',
    steps: ['DUM', 'ES', 'TAK', 'ES', 'TAK', 'DUM', 'ES', 'TAK', 'ES', 'TAK', 'ES', 'KA']
  }),
  Object.freeze({
    id: 'cell_son_clave_32', region: 'afro_latin', meter: '4/4', subdiv: '3+3+4+2+4', defaultBpm: 104,
    namePt: 'Clave de Son 3:2 (Afro-Cubano)', nameEn: 'Son Clave 3:2 (Afro-Cuban)',
    notePt: 'Matriz sincopada em 16 subdivisões (3 golpes + 2 golpes).',
    noteEn: '16-step syncopated Afro-Cuban matrix (3-side + 2-side).',
    steps: ['DUM', 'ES', 'ES', 'TAK', 'ES', 'ES', 'TAK', 'ES', 'ES', 'ES', 'DUM', 'ES', 'TAK', 'ES', 'ES', 'ES']
  }),
  Object.freeze({
    id: 'cell_rumba_clave', region: 'afro_latin', meter: '4/4', subdiv: '3+4+3+2+4', defaultBpm: 106,
    namePt: 'Clave de Rumba 3:2 (Afro-Cubano)', nameEn: 'Rumba Clave 3:2 (Afro-Cuban)',
    notePt: 'Desloca o 3º golpe da clave de Son em 1 semicolcheia para trás.',
    noteEn: 'Delays the 3rd stroke of Son Clave by one 16th-note for deeper tension.',
    steps: ['DUM', 'ES', 'ES', 'TAK', 'ES', 'ES', 'ES', 'TAK', 'ES', 'ES', 'DUM', 'ES', 'TAK', 'ES', 'ES', 'ES']
  }),
  Object.freeze({
    id: 'cell_baiao', region: 'brazilian', meter: '2/4', subdiv: '3+3+2', defaultBpm: 102,
    namePt: 'Baião / Zabumba (Nordeste BR)', nameEn: 'Baião / Zabumba (NE Brazil)',
    notePt: 'Diálogo entre pele grave da zabumba e bacalhau agudo.',
    noteEn: 'Syncopated dialogue between low zabumba and rim stick.',
    steps: ['DUM', 'ES', 'KA', 'DUM', 'ES', 'TAK', 'DUM', 'ES']
  }),
  Object.freeze({
    id: 'cell_bossa', region: 'brazilian', meter: '4/4', subdiv: '3+3+4+3+3', defaultBpm: 116,
    namePt: 'Bossa Nova (Clave Brasileira)', nameEn: 'Bossa Nova (Brazilian Clave)',
    notePt: 'Pulso leve em 4/4 com síncope assimétrica.',
    noteEn: 'Light 4/4 pulse with classic Brazilian clave syncopation.',
    steps: ['DUM', 'ES', 'ES', 'TAK', 'ES', 'ES', 'TAK', 'ES', 'ES', 'ES', 'DUM', 'ES', 'ES', 'TAK', 'ES', 'ES']
  }),
  Object.freeze({
    id: 'cell_maracatu', region: 'brazilian', meter: '4/4', subdiv: '4+4', defaultBpm: 98,
    namePt: 'Maracatu Nação / Alfaias (PE)', nameEn: 'Maracatu Nação / Alfaias (Brazil)',
    notePt: 'Marcação grave das alfaias em diálogo com o gonguê.',
    noteEn: 'Deep alfaia bass strokes interlocked with gonguê bell accents.',
    steps: ['DUM', 'ES', 'KA', 'TAK', 'DUM', 'DUM', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'cell_tintal_16', region: 'indian_global', meter: '16/4', subdiv: '4+4+4+4', defaultBpm: 108,
    namePt: 'Tintal / Theka (16 Tempos · Índia)', nameEn: 'Tintal / Theka (16 Beats · India)',
    notePt: '4+4+4+4 com Khali (vazio) no 3º quadrante.',
    noteEn: '4+4+4+4 cycle with Khali (wave/open) in the 3rd quadrant.',
    steps: ['DUM', 'ES', 'TAK', 'ES', 'DUM', 'ES', 'TAK', 'ES', 'KA', 'ES', 'TAK', 'ES', 'DUM', 'ES', 'TAK', 'ES']
  }),
  Object.freeze({
    id: 'cell_rupak_7', region: 'indian_global', meter: '7/4', subdiv: '3+2+2', defaultBpm: 104,
    namePt: 'Rupak Tala (7 Tempos · 3+2+2)', nameEn: 'Rupak Tala (7 Beats · 3+2+2)',
    notePt: 'Ciclo clássico indiano que começa no Khali (leve) antes dos acentos.',
    noteEn: 'Classical Indian 7-beat cycle starting on Khali before heavy accents.',
    steps: ['TAK', 'TAK', 'KA', 'DUM', 'TAK', 'DUM', 'TAK']
  })
]);

export const POLYRHYTHM_PRESETS = Object.freeze([
  { id: 'off', label: 'Off', steps: 0, pattern: [] },
  { id: 'poly_2', label: '2 (Binário 2:3)', steps: 2, pattern: ['TAK', 'KA'] },
  { id: 'poly_3', label: '3 (Hemiola 3:2 / 3:4)', steps: 3, pattern: ['TAK', 'KA', 'KA'] },
  { id: 'poly_4', label: '4 (4:3 / Quadrado)', steps: 4, pattern: ['TAK', 'KA', 'TAK', 'KA'] },
  { id: 'poly_5', label: '5 (Quintina 5:4)', steps: 5, pattern: ['TAK', 'KA', 'KA', 'TAK', 'KA'] },
  { id: 'poly_6', label: '6 (Sextina 6:4)', steps: 6, pattern: ['TAK', 'KA', 'KA', 'TAK', 'KA', 'KA'] },
  { id: 'poly_7', label: '7 (Septina 7:4)', steps: 7, pattern: ['TAK', 'KA', 'TAK', 'KA', 'TAK', 'KA', 'KA'] },
  { id: 'poly_9', label: '9 (Aksak 9:8)', steps: 9, pattern: ['TAK', 'KA', 'TAK', 'KA', 'TAK', 'KA', 'TAK', 'KA', 'KA'] }
]);

export const TAQSIM_MAQAM_PRESETS = Object.freeze([
  { id: 'rast', label: 'Maqam Rast (C3 + G3)', qararHz: 130.81, ghammazHz: 196.0 },
  { id: 'bayati', label: 'Maqam Bayati (D3 + G3)', qararHz: 146.83, ghammazHz: 196.0 },
  { id: 'hijaz', label: 'Maqam Hijaz (D3 + G3)', qararHz: 146.83, ghammazHz: 196.0 },
  { id: 'nahawand', label: 'Maqam Nahawand (C3 + G3)', qararHz: 130.81, ghammazHz: 196.0 },
  { id: 'kurd', label: 'Maqam Kurd (D3 + G3)', qararHz: 146.83, ghammazHz: 196.0 },
  { id: 'sikah', label: 'Maqam Sikah (E-3 24-TET + G3)', qararHz: 160.18, ghammazHz: 196.0 },
  { id: 'saba', label: 'Maqam Saba (D3 + F3)', qararHz: 146.83, ghammazHz: 174.61 },
  { id: 'ajam', label: 'Maqam Ajam (Bb2 + F3)', qararHz: 116.54, ghammazHz: 174.61 }
]);

export function gcdInt(a, b) {
  let x = Math.abs(Math.trunc(Number(a) || 1));
  let y = Math.abs(Math.trunc(Number(b) || 1));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

export function lcmInt(a, b) {
  const x = Math.max(1, Math.trunc(Number(a) || 1));
  const y = Math.max(1, Math.trunc(Number(b) || 1));
  return Math.round((x / gcdInt(x, y)) * y);
}

export function normalizeStroke(raw) {
  const s = String(raw || 'ES').trim().toUpperCase();
  if (s === 'D' || s === 'DUM') return 'DUM';
  if (s === 'T' || s === 'TAK') return 'TAK';
  if (s === 'K' || s === 'KA' || s === 'KAH') return 'KA';
  return 'ES';
}

/**
 * Zakhrafa musical determinística: preenche respiros (ES) de forma idiomática
 * respeitando a hierarquia do ciclo sem descaracterizar os golpes DUM/TAK.
 * @param {string[]} steps
 * @param {number} idx
 * @param {number} level 0..1
 */
export function computeZakhrafaOrnament(steps, idx, level) {
  const amt = Math.max(0, Math.min(1, Number(level) || 0));
  if (amt < 0.15 || !Array.isArray(steps) || !steps.length) return null;
  const n = steps.length;
  const cur = normalizeStroke(steps[idx % n]);
  if (cur !== 'ES') return null;

  const prev = normalizeStroke(steps[(idx - 1 + n) % n]);
  const next = normalizeStroke(steps[(idx + 1) % n]);

  // Nível 1 (>= 0.2): anacruse suave de Ka antes do 1º tempo (DUM)
  if (next === 'DUM' && amt >= 0.2) {
    return { voice: 'ka', gain: 0.36 + amt * 0.18 };
  }
  // Nível 2 (>= 0.45): resposta de Riqq logo após um TAK
  if (prev === 'TAK' && amt >= 0.45) {
    return { voice: 'riqq', gain: 0.30 + amt * 0.16 };
  }
  // Nível 3 (>= 0.72): preenchimento de Ka em subdivisões pares restantes
  if (idx % 2 === 1 && amt >= 0.72) {
    return { voice: 'ka', gain: 0.28 + amt * 0.14 };
  }
  return null;
}

export function getRhythmById(id) {
  return RHYTHM_CATALOG.find((r) => r.id === id) || RHYTHM_CATALOG[0];
}
