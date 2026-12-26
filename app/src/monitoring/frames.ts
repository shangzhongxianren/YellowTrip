export function windowStart() {
  "worklet";
  return { start: 0, last: 0, count: 0, slow: 0, worst: 0 };
}
export function tick(w: ReturnType<typeof windowStart>, now: number) {
  "worklet";
  if (!w.count && !w.last) {
    w.start = w.last = now;
    return;
  }
  const delta = now - w.last;
  w.last = now;
  w.count++;
  if (delta > 18.4) w.slow++;
  w.worst = Math.max(delta, w.worst);
  const elapsed = now - w.start;
  if (elapsed < 3000) return;
  const result = {
    fps: Math.round((w.count * 10000) / elapsed) / 10,
    slowPercent: Math.round((w.slow * 1000) / w.count) / 10,
    worstMs: Math.round(w.worst),
  };
  w.count = w.slow = w.worst = 0;
  w.start = now;
  return result;
}
