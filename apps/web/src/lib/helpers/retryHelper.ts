// export async function uploadWithRetry(
//   fn: () => Promise<any>,
//   retries: number = 3
// ): Promise<any> {
//   for (let i = 0; i < retries; i++) {
//     try {
//       return await fn();
//     } catch (error: any) {
//       if (i === retries - 1) {
//         throw error;
//       }
//     }
//   }
// }


import { getUserFacingError } from "@repo/shared/client";
import axios from "axios";
const RETRYABLE_STATUSES: Set<number> = new Set([408, 429, 500, 503, 504]);

type RetryOptions = {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  signal?: AbortSignal;
};
///Whether the error is worth another try
function isRetryable(error: unknown): boolean {
  if (axios.isCancel(error)) return false;
  if (!axios.isAxiosError(error)) return false;
  if (!error.response) return true;
  return RETRYABLE_STATUSES.has(error.response.status)
};
//How long to wait for next try
function getDelayMs(error: unknown, attempt: number, baseDelayMs: number, maxDelayMs: number): number {
  const retryAfter: number = axios.isAxiosError(error) ? Number(error.response?.headers['retry-after']) : NaN
  ///Obey the server timing also
  if (Number.isFinite(retryAfter) && retryAfter > 0) return retryAfter * 1000;
  // Exponential window: base, 2x base, 4x base, with a cap
  const windowMs = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
  // Full jitter: a random point in the window so clients don't retry together
  return Math.random() * windowMs;
}


///A wait that can be cancelled
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason)
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export async function withRetry<T>(request: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const { maxAttempts = 3, baseDelayMs = 500, maxDelayMs = 5000, signal } = options;
  //Loop untill we return or throw
  for (let attempt = 1; ; attempt++) {
    try {
      return await request();
    } catch (error: unknown) {
      ///Giving up if out of retries or the error is permanent
      if (attempt >= maxAttempts || !isRetryable(error)) throw error;
      const delayMs = getDelayMs(error, attempt, baseDelayMs, maxDelayMs)
      if (delayMs > maxDelayMs) throw error;
      const erroMessage = getUserFacingError(error, "Something went wrong")
      await sleep(delayMs, signal)
    }
  }
}