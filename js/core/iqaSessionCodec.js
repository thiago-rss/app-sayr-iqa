// @ts-check
import {
  guardDeepLinkHash,
  safeParseUntrustedJson,
  sanitizeTextField,
  safeExternalHref,
  MAX_PACK_BYTES
} from '../security/securityGuard.js';
import { normalizeStroke } from './rhythmCatalog.js';

export const SISTER_URLS = Object.freeze({
  portal: 'https://thiago-rss.github.io/sayr-audio-labs/',
  oud: 'https://thiago-rss.github.io/app-oud-visualizer/',
  melograph: 'https://thiago-rss.github.io/app-sayr-melograph/',
  fretlab: 'https://thiago-rss.github.io/app-sayr-fretlab/',
  microlab: 'https://thiago-rss.github.io/app-sayr-microlab/'
});

function toBase64Url(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded) {
  let b64 = String(encoded || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return safeParseUntrustedJson(new TextDecoder().decode(bytes), { maxBytes: 8192, fallback: null });
}

export function encodeIqaSessionHash(state) {
  const payload = {
    v: 1,
    app: 'iqa',
    ry: sanitizeTextField(state?.rhythmId || 'iqa_maqsum', 40),
    bpm: Math.max(40, Math.min(220, Math.round(Number(state?.bpm) || 96))),
    poly: sanitizeTextField(state?.polyId || 'off', 24),
    zk: Math.round((Number(state?.zakhrafa) || 0) * 100) / 100,
    e: sanitizeTextField(state?.taqsimMaqamId || 'rast', 32),
    th: sanitizeTextField(state?.themeId || 'damascus_oud', 32),
    arch: sanitizeTextField(state?.archId || 'fluid', 24),
    sc: sanitizeTextField(state?.sculptForm || 'arabesque', 24),
    lang: /^(pt|en|es|fr|ar|tr)$/.test(String(state?.lang || '')) ? state.lang : 'pt'
  };
  return '#s=' + toBase64Url(payload);
}

export function decodeIqaSessionHash(hashStr) {
  const check = guardDeepLinkHash(hashStr);
  if (!check.ok) return null;
  try {
    const raw = fromBase64Url(check.encoded);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const langCand = sanitizeTextField(String(raw.lang || raw.l || ''), 4);
    const maqamCand = sanitizeTextField(String(raw.e || raw.s || raw.entityId || ''), 32).replace(/^maqam_/, '');
    return {
      rhythmId: typeof raw.ry === 'string' ? sanitizeTextField(raw.ry, 40) : null,
      bpm: Number.isFinite(Number(raw.bpm)) ? Math.max(40, Math.min(220, Math.round(Number(raw.bpm)))) : null,
      polyId: typeof raw.poly === 'string' ? sanitizeTextField(raw.poly, 24) : null,
      zakhrafa: Number.isFinite(Number(raw.zk)) ? Math.max(0, Math.min(1, Number(raw.zk))) : null,
      taqsimMaqamId: maqamCand || null,
      themeId: typeof (raw.th || raw.themeId) === 'string' ? sanitizeTextField(raw.th || raw.themeId, 32) : null,
      archId: typeof (raw.arch || raw.archId) === 'string' ? sanitizeTextField(raw.arch || raw.archId, 24) : null,
      sculptForm: typeof raw.sc === 'string' ? sanitizeTextField(raw.sc, 24) : null,
      lang: /^(pt|en|es|fr|ar|tr)$/.test(langCand) ? langCand : null
    };
  } catch {
    return null;
  }
}

export function buildSisterStudioUrl(studioKey, state) {
  const base = SISTER_URLS[/** @type {keyof typeof SISTER_URLS} */ (studioKey)] || SISTER_URLS.portal;
  const maqam = sanitizeTextField(state?.taqsimMaqamId || 'rast', 32);
  const lang = /^(pt|en|es|fr|ar|tr)$/.test(String(state?.lang || '')) ? state.lang : 'pt';
  const payload = {
    v: 1,
    src: 'iqa',
    m: 'MAQAM',
    e: maqam,
    s: 'maqam_' + maqam,
    r: 0,
    rootPc: 0,
    a: 440,
    a4: 440,
    a4Hz: 440,
    temperamentId: 'eq12',
    th: sanitizeTextField(state?.themeId || 'damascus_oud', 32),
    arch: sanitizeTextField(state?.archId || 'fluid', 24),
    l: lang,
    lang
  };
  return safeExternalHref(base + '#s=' + toBase64Url(payload));
}

export function buildIqaSayrpack({ state, drumMatrix, savedCycles, srsMap }) {
  return {
    schema: 'sayrpack/v1',
    app: 'sayr-iqa-drumlab',
    kind: 'session',
    exportedAt: new Date().toISOString(),
    meta: {
      title: sanitizeTextField(state?.rhythmId || 'iqa_maqsum', 64),
      bpm: Math.max(40, Math.min(220, Math.round(Number(state?.bpm) || 96)))
    },
    session: {
      rhythmId: sanitizeTextField(state?.rhythmId || 'iqa_maqsum', 40),
      steps: Array.isArray(state?.steps) ? state.steps.slice(0, 16).map(normalizeStroke) : [],
      bpm: Math.max(40, Math.min(220, Math.round(Number(state?.bpm) || 96))),
      polyId: sanitizeTextField(state?.polyId || 'off', 24),
      zakhrafa: Math.max(0, Math.min(1, Number(state?.zakhrafa) || 0)),
      entityId: sanitizeTextField(state?.taqsimMaqamId || 'rast', 32),
      themeId: sanitizeTextField(state?.themeId || 'damascus_oud', 32),
      archId: sanitizeTextField(state?.archId || 'fluid', 24),
      lang: sanitizeTextField(state?.lang || 'pt', 4)
    },
    drumMatrix: drumMatrix || {},
    savedCycles: Array.isArray(savedCycles) ? savedCycles.slice(0, 32) : [],
    srsMap: srsMap && typeof srsMap === 'object' ? srsMap : {}
  };
}

export function parseIqaSayrpack(rawText) {
  const parsed = safeParseUntrustedJson(rawText, { maxBytes: MAX_PACK_BYTES, fallback: null });
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'INVALID_JSON' };
  }
  const schema = sanitizeTextField(parsed.schema || '', 32);
  if (schema !== 'sayrpack/v1' && schema !== 'oudpack/v1') {
    return { ok: false, error: 'INVALID_SCHEMA' };
  }
  const sess = parsed.session && typeof parsed.session === 'object' ? parsed.session : {};
  const steps = Array.isArray(sess.steps) ? sess.steps.slice(0, 16).map(normalizeStroke) : null;
  return {
    ok: true,
    session: {
      rhythmId: typeof sess.rhythmId === 'string' ? sanitizeTextField(sess.rhythmId, 40) : null,
      steps: steps && steps.length >= 2 ? steps : null,
      bpm: Number.isFinite(Number(sess.bpm)) ? Math.max(40, Math.min(220, Math.round(Number(sess.bpm)))) : null,
      polyId: typeof sess.polyId === 'string' ? sanitizeTextField(sess.polyId, 24) : null,
      zakhrafa: Number.isFinite(Number(sess.zakhrafa)) ? Math.max(0, Math.min(1, Number(sess.zakhrafa))) : null,
      taqsimMaqamId: typeof sess.entityId === 'string' ? sanitizeTextField(sess.entityId, 32).replace(/^maqam_/, '') : null
    },
    savedCycles: Array.isArray(parsed.savedCycles) ? parsed.savedCycles.slice(0, 32) : []
  };
}

export function buildIqaAssignmentPack({ state, title, teacher, instructions, targetAccuracyMs = 30 }) {
  return {
    schema: 'sayrpack/v1',
    app: 'sayr-iqa-drumlab',
    kind: 'teacher-assignment',
    exportedAt: new Date().toISOString(),
    assignment: {
      title: sanitizeTextField(title || 'Tarefa Ritmica Sayr', 80),
      teacher: sanitizeTextField(teacher || 'Professor', 60),
      instructions: sanitizeTextField(instructions || 'Pratique o ciclo mantendo a precisao alvo.', 240),
      entityId: sanitizeTextField(state?.taqsimMaqamId || 'rast', 32),
      rhythmId: sanitizeTextField(state?.rhythmId || 'iqa_maqsum', 40),
      bpm: Math.max(40, Math.min(220, Math.round(Number(state?.bpm) || 96))),
      targetAccuracyMs: Math.max(10, Math.min(80, Math.round(Number(targetAccuracyMs) || 30))),
      checklist: ['Aquecer no pulso base', 'Executar 4 ciclos dentro da janela de precisao', 'Testar Zakhrafa ou Polirritmia']
    },
    session: {
      rhythmId: sanitizeTextField(state?.rhythmId || 'iqa_maqsum', 40),
      steps: Array.isArray(state?.steps) ? state.steps.slice(0, 16).map(normalizeStroke) : [],
      bpm: Math.max(40, Math.min(220, Math.round(Number(state?.bpm) || 96))),
      polyId: sanitizeTextField(state?.polyId || 'off', 24),
      zakhrafa: Math.max(0, Math.min(1, Number(state?.zakhrafa) || 0)),
      entityId: sanitizeTextField(state?.taqsimMaqamId || 'rast', 32)
    }
  };
}

export function buildIqaStudentReportPack({ state, studentName, srsMap, notes = '' }) {
  const entries = Object.values(srsMap || {});
  const mastered = entries.filter((e) => e && e.stage === 'MASTERED').length;
  const total = 8;
  const scorePct = Math.round((mastered / total) * 100);
  return {
    schema: 'sayrpack/v1',
    app: 'sayr-iqa-drumlab',
    kind: 'student-report',
    exportedAt: new Date().toISOString(),
    studentReport: {
      studentName: sanitizeTextField(studentName || 'Aluno', 60),
      assignmentTitle: sanitizeTextField(state?.rhythmId || 'iqa_maqsum', 80),
      scorePct,
      completedSteps: mastered,
      totalSteps: total,
      notes: sanitizeTextField(notes || ('Mastered ' + mastered + '/' + total + ' rhythm lessons.'), 240)
    },
    session: {
      rhythmId: sanitizeTextField(state?.rhythmId || 'iqa_maqsum', 40),
      bpm: Math.max(40, Math.min(220, Math.round(Number(state?.bpm) || 96))),
      entityId: sanitizeTextField(state?.taqsimMaqamId || 'rast', 32)
    }
  };
}
