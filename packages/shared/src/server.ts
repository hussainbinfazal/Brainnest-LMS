import z from 'zod';
import { failServerResponse } from './helper/controllerHelper';
import { checkIp } from './config/redisConfig/rate-limiters/rate-LimitIP';
import { checkUser } from './config/redisConfig/rate-limiters/rate-limit-user';
import type { RequestHeaders } from './utils/getClientIp';
import { nodeLogger } from './logger/nodeLogger';
import { IMessage } from './types';
import type { Response } from 'express';
export * from './models/index.export';
export * from './types';
export { logger } from './logger/logger';
export {
  nodeLogger,
  loggerInstance as nodeLoggerInstance,
} from './logger/nodeLogger';
export * from './validators';
export * from './bodyValidator/bodyValidator';
export * from './timeFormat';
export * from './date';
export * from './schemaValidation/schema.validator.export';
export * from './config/index.export';
// Configuration

export * from './config/mongoDB/db';
export * from './utils/getClientIp';
export * from './schemas/auth.schema';
export * from './helper/controllerHelper';
export * from './helper/jobAssignHelper';
export * from './shared ai helpers/aiDailyHelpers/aiDailyHelpers'
export * from './shared-logger-middleware/logger.middleware'
export * from './shared-auth-middleware/internal-auth.middleware'
// export * from './shared cache helpers/getAiMessagesCached'
export * from './shared serializers/shared-serializeDocument'
//Uplaod Config
// packages/shared: single source of truth for upload purposes
export const objectId = z.string().regex(/^[a-f\d]{24}$/i);
type RateLimitConfig = {
  namespace: string;
  max: number;
  windowSec: number;
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterSec: number;
  ip?: string;
  userId?: string;
};

//For express servers
function createRateLimitEnforcerServer<TContext>(
  check: (
    context: TContext,
    config: RateLimitConfig,
  ) => Promise<RateLimitResult>,
  getIdentity: (
    context: TContext,
    result: RateLimitResult,
  ) => string,
) {
  return async (
    context: TContext,
    response: Response,
    config: RateLimitConfig,
  ) => {
    const result = await check(context, config);

    if (result.allowed) return { ok: true, ip: result.ip, response: null };

    nodeLogger.warn('Rate limit exceeded', {
      identity: getIdentity(context, result),
      namespace: config.namespace,
    });

    return {
      ok: false, ip: result.ip, response: failServerResponse(response, { message: 'Too many attempts' }, 429, 'Too many requests', {
        'Retry-After': String(result.retryAfterSec),
      })
    }
  };
}

export const enforceIpRateLimitServer = createRateLimitEnforcerServer<{
  headers: RequestHeaders;
}>(
  (request, config) =>
    checkIp(request, config.namespace, config.max, config.windowSec),
  (_request, result) => result.ip ?? 'unknown',
);

export const enforceUserRateLimitServer = createRateLimitEnforcerServer<string>(
  (userId, config) =>
    checkUser(userId, config.namespace, config.max, config.windowSec),
  (userId) => userId,
);
export function getParticipantRole(
  userId: string,
  message: Pick<IMessage, 'student' | 'instructor'>,
): ParticipantRole | null {
  if (String(message.student).toLowerCase() === userId.toLowerCase()) return 'student';
  if (String(message.instructor).toLowerCase() === userId.toLowerCase()) return 'instructor';
  return null;
}

export type ParticipantRole = 'student' | 'instructor';
export function getMessageVisibilityFilter(role: ParticipantRole) {
  return role === 'student'
    ? { isDeletedByStudent: { $ne: true } }
    : { isDeletedByInstructor: { $ne: true } };
}