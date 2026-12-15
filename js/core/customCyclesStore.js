// @ts-check
import { safeParseUntrustedJson, sanitizeTextField } from '../security/securityGuard.js';
import { normalizeStroke } from './rhythmCatalog.js';

export const CUSTOM_CYCLES_STORAGE_KEY = 'sayr_iqa_custom_cycles_v1';

export function normalizeCustomCycle(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = sanitizeTextField(raw.name || '', 48);
  const steps = Array.isArray(raw.steps)
    ? raw.steps.slice(0, 16).map(normalizeStroke)
    : [];
  if (!name || steps.length < 2) return null;
  const bpm = Math.max(40, Math.min(220, Math.round(Number(raw.bpm) || 96)));
  const id = typeof raw.id === 'string' && raw.id.startsWith('cyc_')
    ? sanitizeTextField(raw.id, 36)
    : ('cyc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
  return { id, name, bpm, steps, savedAt: Number(raw.savedAt) || Date.now() };
}

export function loadCustomCycles(storageRef = (typeof window !== 'undefined' ? window.localStorage : null)) {
  try {
    if (!storageRef) return [];
    const raw = storageRef.getItem(CUSTOM_CYCLES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = safeParseUntrustedJson(raw, { maxBytes: 128 * 1024, fallback: [] });
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeCustomCycle).filter(Boolean).slice(0, 32);
  } catch {
    return [];
  }
}

export function saveCustomCycle(input, storageRef = (typeof window !== 'undefined' ? window.localStorage : null)) {
  const norm = normalizeCustomCycle(input);
  if (!norm) return null;
  const list = loadCustomCycles(storageRef).filter((c) => c.id !== norm.id);
  list.unshift(norm);
  try {
    if (storageRef) storageRef.setItem(CUSTOM_CYCLES_STORAGE_KEY, JSON.stringify(list.slice(0, 32)));
  } catch {}
  return norm;
}

export function deleteCustomCycle(id, storageRef = (typeof window !== 'undefined' ? window.localStorage : null)) {
  const next = loadCustomCycles(storageRef).filter((c) => c.id !== id);
  try {
    if (storageRef) storageRef.setItem(CUSTOM_CYCLES_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}
