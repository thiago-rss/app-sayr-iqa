// @ts-check
export function createOnsetTelemetry(maxSamples = 24) {
  const cap = Math.max(6, Math.min(64, Math.trunc(Number(maxSamples) || 24)));
  /** @type {Array<{ deltaMs: number, rating: string, ts: number }>} */
  let samples = [];

  function push(deltaMs, toleranceMs = 30, ts = Date.now()) {
    const d = Math.max(-180, Math.min(180, Math.round(Number(deltaMs) || 0)));
    const tol = Math.max(10, Math.min(80, Number(toleranceMs) || 30));
    const rating = Math.abs(d) <= tol ? 'on-time' : (d < 0 ? 'early' : 'late');
    samples.push({ deltaMs: d, rating, ts });
    if (samples.length > cap) samples.shift();
    return getSummary(tol);
  }

  function reset() {
    samples = [];
  }

  function getSummary(toleranceMs = 30) {
    const count = samples.length;
    if (count === 0) {
      return {
        count: 0,
        lastDeltaMs: 0,
        lastRating: 'idle',
        avgAbsMs: 0,
        meanSignedMs: 0,
        consistencyPct: 0,
        bias: 'centered',
        meterPct: 50
      };
    }
    const tol = Math.max(10, Math.min(80, Number(toleranceMs) || 30));
    let absSum = 0;
    let signedSum = 0;
    let hitsInTol = 0;
    for (const s of samples) {
      absSum += Math.abs(s.deltaMs);
      signedSum += s.deltaMs;
      if (Math.abs(s.deltaMs) <= tol) hitsInTol += 1;
    }
    const last = samples[count - 1];
    const avgAbsMs = Math.round((absSum / count) * 10) / 10;
    const meanSignedMs = Math.round((signedSum / count) * 10) / 10;
    const consistencyPct = Math.round((hitsInTol / count) * 100);
    const bias = Math.abs(meanSignedMs) <= 8 ? 'centered' : (meanSignedMs < 0 ? 'early' : 'late');
    const meterPct = Math.max(4, Math.min(96, Math.round(50 + (last.deltaMs / 100) * 46)));
    return {
      count,
      lastDeltaMs: last.deltaMs,
      lastRating: last.rating,
      avgAbsMs,
      meanSignedMs,
      consistencyPct,
      bias,
      meterPct
    };
  }

  return { push, reset, getSummary };
}
