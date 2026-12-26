import { NextResponse } from 'next/server';
import { createResponseHelpers } from '@repo/shared/server';

const nextResponseHelpers = createResponseHelpers<void, NextResponse>(
  (_context, body, status, headers) =>
    NextResponse.json(body, { status, headers }),
);

export function failResponse(
  error: unknown,
  status: number,
  message?: string,
  headers?: Record<string, string>,
  preserveShape = false,
) {
  return nextResponseHelpers.failResponse(
    undefined,
    error,
    status,
    message,
    headers,
    preserveShape,
  );
}

export function successResponse<T>(
  data: T,
  status: number,
  message?: string,
  headers?: Record<string, string>,
  preserveShape = false,
) {
  return nextResponseHelpers.successResponse(
    undefined,
    data,
    status,
    message,
    headers,
    preserveShape,
  );
}
