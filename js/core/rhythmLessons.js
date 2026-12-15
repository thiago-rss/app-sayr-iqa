// @ts-check
export const RHYTHM_LESSONS = Object.freeze([
  Object.freeze({
    id: 'les_01_maqsum_core',
    level: 1,
    rhythmId: 'iqa_maqsum',
    polyId: 'off',
    bpm: 86,
    zakhrafa: 0,
    requiredHits: 8,
    targetAccuracyMs: 35,
    titlePt: '1. Fundamentos Dum / Tak / Es no Maqsum',
    titleEn: '1. Dum / Tak / Es Foundations in Maqsum',
    goalPt: 'Crave 8 ataques dentro de ±35 ms sentindo o peso grave do Dum e o respiro do Es.',
    goalEn: 'Land 8 attacks within ±35 ms feeling the low Dum anchor and Es rests.'
  }),
  Object.freeze({
    id: 'les_02_zakhrafa_flow',
    level: 2,
    rhythmId: 'iqa_baladi',
    polyId: 'off',
    bpm: 92,
    zakhrafa: 0.55,
    requiredHits: 10,
    targetAccuracyMs: 30,
    titlePt: '2. Ornamentação Zakhrafa sem Perder o Pulso',
    titleEn: '2. Zakhrafa Ornamentation Without Losing the Pulse',
    goalPt: 'Com Zakhrafa em 55%, execute 10 ataques firmes dentro de ±30 ms.',
    goalEn: 'With Zakhrafa at 55%, execute 10 steady attacks within ±30 ms.'
  }),
  Object.freeze({
    id: 'les_03_hemiola_32',
    level: 2,
    rhythmId: 'iqa_maqsum',
    polyId: 'poly_3',
    bpm: 88,
    zakhrafa: 0.15,
    requiredHits: 12,
    targetAccuracyMs: 35,
    titlePt: '3. Laboratório de Polirritmia (3 contra 8)',
    titleEn: '3. Polyrhythm Lab (3 against 8)',
    goalPt: 'Acompanhe o ponto de encontro (LCM 24) na Roda 360° e crave 12 pulsos.',
    goalEn: 'Follow the LCM 24 convergence point on the 360° Wheel and land 12 pulses.'
  }),
  Object.freeze({
    id: 'les_04_aksak_odd',
    level: 3,
    rhythmId: 'iqa_aqsaq',
    polyId: 'off',
    bpm: 108,
    zakhrafa: 0.25,
    requiredHits: 12,
    targetAccuracyMs: 32,
    titlePt: '4. Métricas Ímpares: Aksak 9/8 (2+2+2+3)',
    titleEn: '4. Odd Meters: Aksak 9/8 (2+2+2+3)',
    goalPt: 'Conte 2+2+2+3 e sustente 12 ataques dentro de ±32 ms.',
    goalEn: 'Count 2+2+2+3 and sustain 12 attacks within ±32 ms.'
  }),
  Object.freeze({
    id: 'les_05_cultural_clave',
    level: 3,
    rhythmId: 'cell_son_clave_32',
    polyId: 'poly_4',
    bpm: 98,
    zakhrafa: 0.1,
    requiredHits: 12,
    targetAccuracyMs: 28,
    titlePt: '5. Contexto Afro-Cubano: Clave de Son 3:2 + Pulso 4',
    titleEn: '5. Afro-Cuban Context: Son Clave 3:2 + 4-Pulse',
    goalPt: 'Mantenha a precisão (±28 ms) sobre a síncope 3:2 em 12 ataques.',
    goalEn: 'Keep tight ±28 ms precision over the 3:2 syncopation for 12 hits.'
  }),
  Object.freeze({
    id: 'les_06_maracatu_br',
    level: 3,
    rhythmId: 'cell_maracatu',
    polyId: 'off',
    bpm: 98,
    zakhrafa: 0.2,
    requiredHits: 10,
    targetAccuracyMs: 30,
    titlePt: '6. Contexto Brasileiro: Maracatu Nação / Alfaias',
    titleEn: '6. Brazilian Context: Maracatu Nação / Alfaias',
    goalPt: 'Articule a marcação grave das alfaias em 10 ataques consistentes.',
    goalEn: 'Articulate the deep alfaia bass pattern across 10 consistent hits.'
  }),
  Object.freeze({
    id: 'les_07_rupak_7',
    level: 4,
    rhythmId: 'cell_rupak_7',
    polyId: 'off',
    bpm: 104,
    zakhrafa: 0.15,
    requiredHits: 14,
    targetAccuracyMs: 30,
    titlePt: '7. Contexto Indiano: Rupak Tala (7 Tempos · 3+2+2)',
    titleEn: '7. Indian Context: Rupak Tala (7 Beats · 3+2+2)',
    goalPt: 'Comece leve no Khali (tempo 1) e complete 2 ciclos (14 ataques).',
    goalEn: 'Start light on Khali (beat 1) and complete 2 cycles (14 hits).'
  }),
  Object.freeze({
    id: 'les_08_taqsim_entry',
    level: 4,
    rhythmId: 'iqa_wahda',
    polyId: 'off',
    bpm: 82,
    zakhrafa: 0.35,
    requiredHits: 8,
    targetAccuracyMs: 30,
    titlePt: "8. Transição Taqsim (Drone) -> Entrada de Iqa'",
    titleEn: "8. Taqsim (Drone) -> Iqa' Metric Entry",
    goalPt: "Ligue o Drone modal, faça uma pausa Taqsim e retome o Iqa' Wahda cravando 8 ataques.",
    goalEn: "Enable the modal Drone, take a Taqsim break, then resume Wahda for 8 hits."
  })
]);

export function evaluateOnsetDeviation(onsetMs, lastBeatMs, stepDurMs) {
  if (!Number.isFinite(onsetMs) || !Number.isFinite(lastBeatMs) || !Number.isFinite(stepDurMs) || stepDurMs <= 0) {
    return { deltaMs: 0, rating: 'on-time' };
  }
  const since = onsetMs - lastBeatMs;
  const distToPrev = since;
  const distToNext = since - stepDurMs;
  const deltaMs = Math.abs(distToPrev) <= Math.abs(distToNext) ? distToPrev : distToNext;
  const absD = Math.abs(deltaMs);
  const rating = absD <= 22 ? 'on-time' : (deltaMs < 0 ? 'early' : 'late');
  return { deltaMs: Math.round(deltaMs), rating };
}
