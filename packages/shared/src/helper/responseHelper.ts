export type ResponseHeaders = Record<string, string>;

export type JsonResponseAdapter<TContext, TResponse> = (
  context: TContext,
  body: unknown,
  status: number,
  headers?: ResponseHeaders,
) => TResponse;

export function createResponseHelpers<TContext, TResponse>(
  sendJson: JsonResponseAdapter<TContext, TResponse>,
) {
  return {
    failResponse(
      context: TContext,
      error: unknown,
      status: number,
      message?: string,
      headers?: ResponseHeaders,
      preserveShape = false,
    ): TResponse {
      const body = preserveShape ? error : { error, message };
      return sendJson(context, body, status, headers);
    },

    successResponse<TData>(
      context: TContext,
      data: TData,
      status: number,
      message?: string,
      headers?: ResponseHeaders,
      preserveShape = false,
    ): TResponse {
      const body = preserveShape ? data : { data, message };
      return sendJson(context, body, status, headers);
    },
  };
}
