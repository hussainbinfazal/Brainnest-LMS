import { checkIp, checkUser, logger } from '@repo/shared/server';
import { failResponse } from './failResponseHelper';
import { NextRequest, NextResponse } from 'next/server';

//Shared helper for the Next Routes
type NextRateLimitConfig = {
    namespace: string;
    max: number;
    windowSec: number;
};

type NextRateLimitResult = {
    allowed: boolean;
    retryAfterSec: number;
    ip?: string;
    userId?: string;
};


export function nextCreateRateLimitEnforcer<TContext>(
    check: (
        context: TContext,
        config: NextRateLimitConfig,
    ) => Promise<NextRateLimitResult>,
    getIdentity: (
        context: TContext,
        result: NextRateLimitResult,
    ) => string,
) {
    return async (
        context: TContext,
        config: NextRateLimitConfig,
    ): Promise<NextResponse | null> => {
        const result = await check(context, config);
        if (result.allowed) return null;

        logger.warn('Rate limit exceeded', {
            identity: getIdentity(context, result),
            namespace: config.namespace,
        });

        return failResponse({ message: 'Too many requests' }, 429, 'Too many requests', {
            'Retry-After': String(result.retryAfterSec),
        });
    };
}

export const enforceNextIpRateLimit = nextCreateRateLimitEnforcer<NextRequest>(
    (request, config) =>
        checkIp(request, config.namespace, config.max, config.windowSec),
    
    (_request, result) => result.ip ?? 'unknown',
);

export const enforceNextUserRateLimit = nextCreateRateLimitEnforcer<string>(
    (userId, config) =>
        checkUser(userId, config.namespace, config.max, config.windowSec),
    (userId) => userId,
);