// @ts-check
import { safeParseUntrustedJson, sanitizeTextField } from '../security/securityGuard.js';
import { normalizeStroke } from './rhythmCatalog.js';

export const IQA_SETLIST_STORAGE_KEY = 'sayr_iqa_stage_setlist_v1';

export function normalizeSetlistItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = sanitizeTextField(raw.title || '', 56) || 'Item';
  const rhythmId = sanitizeTextField(raw.rhythmId || 'iqa_maqsum', 40);
  const steps = Array.isArray(raw.steps) && raw.steps.length >= 2
    ? raw.steps.slice(0, 16).map(normalizeStroke)
    : ['DUM', 'TAK', 'ES', 'TAK', 'DUM', 'ES', 'TAK', 'ES'];
  const bpm = Math.max(40, Math.min(220, Math.round(Number(raw.bpm) || 96)));
  const polyId = sanitizeTextField(raw.polyId || 'off', 24);
  const zakhrafa = Math.max(0, Math.min(1, Number(raw.zakhrafa) || 0));
  const taqsimMaqamId = sanitizeTextField(raw.taqsimMaqamId || 'rast', 32);
  const id = typeof raw.id === 'string' && raw.id.startsWith('sl_')
    ? sanitizeTextField(raw.id, 36)
    : ('sl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
  return { id, title, rhythmId, steps, bpm, polyId, zakhrafa, taqsimMaqamId };
}

export function loadStageSetlist(storageRef = (typeof window !== 'undefined' ? window.localStorage : null)) {
  try {
    if (!storageRef) return [];
    const raw = storageRef.getItem(IQA_SETLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = safeParseUntrustedJson(raw, { maxBytes: 128 * 1024, fallback: [] });
    return Array.isArray(parsed) ? parsed.map(normalizeSetlistItem).filter(Boolean).slice(0, 32) : [];
  } catch {
    return [];
  }
}

export function addStageSetlistItem(input, storageRef = (typeof window !== 'undefined' ? window.localStorage : null)) {
  const item = normalizeSetlistItem(input);
  if (!item) return null;
  const list = loadStageSetlist(storageRef);
  list.push(item);
  try {
    if (storageRef) storageRef.setItem(IQA_SETLIST_STORAGE_KEY, JSON.stringify(list.slice(0, 32)));
  } catch {}
  return item;
}

export function removeStageSetlistItem(id, storageRef = (typeof window !== 'undefined' ? window.localStorage : null)) {
  const next = loadStageSetlist(storageRef).filter((x) => x.id !== id);
  try {
    if (storageRef) storageRef.setItem(IQA_SETLIST_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}
