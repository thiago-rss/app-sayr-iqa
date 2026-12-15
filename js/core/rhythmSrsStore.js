// @ts-check
import { safeParseUntrustedJson } from '../security/securityGuard.js';

export const RHYTHM_SRS_STORAGE_KEY = 'sayr_iqa_lesson_srs_v1';
const MS_PER_DAY = 86400000;
const INTERVAL_DAYS = Object.freeze({ STARTED: 2, PRACTICING: 4, MASTERED: 10 });

export function loadRhythmSrsMap(storageRef = (typeof window !== 'undefined' ? window.localStorage : null)) {
  try {
    if (!storageRef) return {};
    const raw = storageRef.getItem(RHYTHM_SRS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = safeParseUntrustedJson(raw, { maxBytes: 128 * 1024, fallback: {} });
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function recordRhythmLessonResult(lessonId, { avgAbsMs, consistencyPct, completed = false }, storageRef = (typeof window !== 'undefined' ? window.localStorage : null)) {
  if (!lessonId) return null;
  const map = loadRhythmSrsMap(storageRef);
  const prev = map[lessonId] || { sessions: 0, stage: 'STARTED', bestAvgMs: null, bestConsistencyPct: 0, lastPracticedAt: 0 };
  const cleanAvg = Number.isFinite(Number(avgAbsMs)) ? Math.round(Number(avgAbsMs) * 10) / 10 : prev.bestAvgMs;
  const cleanPct = Number.isFinite(Number(consistencyPct)) ? Math.max(0, Math.min(100, Math.round(Number(consistencyPct)))) : 0;
  const nextStage = completed && cleanPct >= 80
    ? 'MASTERED'
    : (completed || prev.stage === 'PRACTICING' || prev.stage === 'MASTERED' ? 'PRACTICING' : 'STARTED');

  const nextRec = {
    sessions: (prev.sessions || 0) + 1,
    stage: nextStage,
    bestAvgMs: cleanAvg === null ? prev.bestAvgMs : (prev.bestAvgMs === null ? cleanAvg : Math.min(prev.bestAvgMs, cleanAvg)),
    bestConsistencyPct: Math.max(prev.bestConsistencyPct || 0, cleanPct),
    lastPracticedAt: Date.now()
  };
  map[lessonId] = nextRec;
  try {
    if (storageRef) storageRef.setItem(RHYTHM_SRS_STORAGE_KEY, JSON.stringify(map));
  } catch {}
  return nextRec;
}

export function getDueRhythmReviews(lessons, srsMap, nowMs = Date.now()) {
  if (!Array.isArray(lessons)) return [];
  const due = [];
  for (const les of lessons) {
    const rec = srsMap?.[les.id];
    if (!rec || !rec.lastPracticedAt) continue;
    const interval = INTERVAL_DAYS[rec.stage] || 4;
    const daysSince = (nowMs - Number(rec.lastPracticedAt)) / MS_PER_DAY;
    if (daysSince >= interval) {
      due.push({ lessonId: les.id, overdueDays: Math.round((daysSince - interval) * 10) / 10, stage: rec.stage });
    }
  }
  due.sort((a, b) => b.overdueDays - a.overdueDays);
  return due;
}
