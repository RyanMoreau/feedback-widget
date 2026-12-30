interface StoredResponse {
  status: 'pending' | 'complete';
  payload?: unknown;
  expiresAt: number;
}

const store = new Map<string, StoredResponse>();
const DEFAULT_TTL = 1000 * 60 * 5;

function sweep() {
  const now = Date.now();
  for (const [key, value] of store.entries()) {
    if (value.expiresAt <= now) {
      store.delete(key);
    }
  }
}

export function getIdempotencyEntry(key: string) {
  sweep();
  return store.get(key);
}

export function beginIdempotentRequest(key: string, ttlMs = DEFAULT_TTL) {
  sweep();
  store.set(key, {
    status: 'pending',
    expiresAt: Date.now() + ttlMs,
  });
}

export function completeIdempotentRequest(key: string, payload: unknown, ttlMs = DEFAULT_TTL) {
  store.set(key, {
    status: 'complete',
    payload,
    expiresAt: Date.now() + ttlMs,
  });
}

/** Failed deliveries are retryable; don't reserve their keys for the TTL. */
export function failIdempotentRequest(key: string) {
  store.delete(key);
}
