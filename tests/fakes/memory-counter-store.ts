export interface CounterStore {
  hit(key: string, now: number, windowMs: number): number;
}

export function createMemoryCounterStore(): CounterStore {
  const entries = new Map<string, { count: number; resetAt: number }>();

  return {
    hit(key, now, windowMs) {
      const entry = entries.get(key);
      if (!entry || now > entry.resetAt) {
        entries.set(key, { count: 1, resetAt: now + windowMs });
        return 1;
      }
      entry.count += 1;
      return entry.count;
    },
  };
}
