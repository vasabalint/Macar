// In-memory limit on failed sign-ins. Failures are counted per email and client
// address, and per client address overall, inside a sliding window. A successful
// sign-in clears the counters for that email and address.

export interface LoginLimiterOptions {
  maxPerAccount: number;
  maxPerAddress: number;
  windowMs: number;
  now?: () => number;
}

export interface LoginLimiter {
  /** Seconds the caller must wait, or 0 when another attempt is allowed. */
  retryAfterSeconds(address: string, email: string): number;
  recordFailure(address: string, email: string): void;
  recordSuccess(address: string, email: string): void;
}

export function createLoginLimiter(options: LoginLimiterOptions): LoginLimiter {
  const now = options.now ?? Date.now;
  const failures = new Map<string, number[]>();

  const recent = (key: string): number[] => {
    const cutoff = now() - options.windowMs;
    const list = (failures.get(key) ?? []).filter((t) => t > cutoff);
    if (list.length) failures.set(key, list);
    else failures.delete(key);
    return list;
  };

  const wait = (list: number[], max: number): number => {
    if (list.length < max) return 0;
    // The oldest failure that still counts decides when a slot frees up.
    const frees = list[list.length - max] + options.windowMs;
    return Math.max(1, Math.ceil((frees - now()) / 1000));
  };

  const accountKey = (address: string, email: string) => `a|${address}|${email}`;
  const addressKey = (address: string) => `i|${address}`;

  return {
    retryAfterSeconds(address, email) {
      return Math.max(
        wait(recent(accountKey(address, email)), options.maxPerAccount),
        wait(recent(addressKey(address)), options.maxPerAddress)
      );
    },
    recordFailure(address, email) {
      for (const key of [accountKey(address, email), addressKey(address)]) {
        failures.set(key, [...recent(key), now()]);
      }
    },
    recordSuccess(address, email) {
      failures.delete(accountKey(address, email));
    },
  };
}
