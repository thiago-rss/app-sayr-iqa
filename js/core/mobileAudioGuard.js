// @ts-check
export const MOBILE_WAKE_LOCK_STORAGE_KEY = 'sayr_iqa_wake_lock_v1';

export function hasWakeLockSupport(navObj = typeof navigator !== 'undefined' ? navigator : null) {
  return Boolean(navObj && navObj.wakeLock && typeof navObj.wakeLock.request === 'function');
}

export function createMobileSessionGuard(env = {}) {
  const navRef = env.navigatorRef !== undefined ? env.navigatorRef : (typeof navigator !== 'undefined' ? navigator : null);
  const docRef = env.documentRef !== undefined ? env.documentRef : (typeof document !== 'undefined' ? document : null);
  /** @type {any} */
  let wakeLockSentinel = null;
  let wakeLockPending = false;
  let desiredKeepAwake = false;

  function isWakeLockActive() {
    return Boolean(wakeLockSentinel && !wakeLockSentinel.released);
  }

  async function releaseWakeLock() {
    const cur = wakeLockSentinel;
    wakeLockSentinel = null;
    if (!cur) return;
    try {
      if (!cur.released) await cur.release();
    } catch {}
  }

  async function requestWakeLockIfNeeded(shouldKeepAwake) {
    desiredKeepAwake = Boolean(shouldKeepAwake);
    if (!desiredKeepAwake) {
      await releaseWakeLock();
      return false;
    }
    if (docRef && docRef.visibilityState !== 'visible') return false;
    if (!hasWakeLockSupport(navRef)) return false;
    if (isWakeLockActive() || wakeLockPending) return isWakeLockActive();

    wakeLockPending = true;
    try {
      const sentinel = await navRef.wakeLock.request('screen');
      if (!desiredKeepAwake || (docRef && docRef.visibilityState !== 'visible')) {
        try { await sentinel?.release?.(); } catch {}
        wakeLockSentinel = null;
        return false;
      }
      wakeLockSentinel = sentinel;
      wakeLockSentinel?.addEventListener?.('release', () => {
        if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
      });
      return true;
    } catch {
      return false;
    } finally {
      wakeLockPending = false;
    }
  }

  return {
    hasWakeLockSupport: () => hasWakeLockSupport(navRef),
    isWakeLockActive,
    requestWakeLockIfNeeded,
    releaseWakeLock
  };
}
