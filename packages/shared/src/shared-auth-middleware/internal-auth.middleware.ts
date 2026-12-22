
import type { NextFunction, Request, Response } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';

import { loggerMiddleware } from '../shared-logger-middleware/logger.middleware';
import { failServerResponse } from '../helper/controllerHelper';
import { checkIp } from '../config/redisConfig/rate-limiters/rate-LimitIP';
interface RateLimitConfig {
  namespace: string,
  max: number,
  windowSec: number,
}
const sha: (s: string) => Buffer = (s: string) =>
  createHash('sha256').update(s).digest();

export async function requireInternalAuth(
  req: Request,
  res: Response,
  next: NextFunction,
  internalRateLimit: RateLimitConfig
) {
  // const { allowed, remaining, retryAfterSec, ip } = await checkIp(
  //   req,
  //   INTERNAL_AUTH_IP_KEY.namespace,
  //   INTERNAL_AUTH_IP_KEY.max,
  //   INTERNAL_AUTH_IP_KEY.windowSec,
  // );
  const { allowed, remaining, retryAfterSec, ip } = await checkIp(
    req,
    internalRateLimit.namespace,
    internalRateLimit.max,
    internalRateLimit.windowSec,
  );
  loggerMiddleware(req, res, () => { });
  if (!allowed) {
    return failServerResponse(res, null, 429, 'Too many requests', {
      'X-RateLimit-Remaining': String(remaining),
      'Retry-After': String(retryAfterSec),
    });
  }
  const secret = process.env.INTERNAL_AUTH_SECRET;
  const provided = req.header('x-internal-secret') ?? '';

  //hashing first makes both buffers equal length, so timingSafeEqual can't throw error
  if (!secret || !timingSafeEqual(sha(provided), sha(secret))) {
    failServerResponse(res, null, 401, 'Unauthorized');
    return;
  }
  next();
}
