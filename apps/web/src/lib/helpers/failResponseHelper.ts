import { NextResponse } from 'next/server';
export function failResponse(
  error: unknown,
  status: number,
  message?: string,
  headers?: Record<string, string>,
  preserveShape = false,
) {
  const body = preserveShape ? error : { error, message };
  return NextResponse.json(body, { status, headers });
}

export function successResponse<T>(
  data: T,
  status: number,
  message?: string,
  headers?: Record<string, string>,
  preserveShape = false,
) {
  const body = preserveShape ? data : { data, message };
  return NextResponse.json(body, { status, headers });
}
