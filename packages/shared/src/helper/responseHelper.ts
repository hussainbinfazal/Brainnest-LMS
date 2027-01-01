/**
 * Type definition for response headers that can be set on JSON responses.
 * Keys are header names, values are header values.
 */
export type ResponseHeaders = Record<string, string>;

/**
 * Function adapter for creating JSON responses in Express handlers.
 *
 * Takes a context object, body data, status code, and optional headers,
 * and returns a response of type TResponse (typically an Express Response).
 *
 * @typeParam TContext The context type (typically Request or similar)
 * @typeParam TResponse The response type (typically Express Response)
 *
 * @example
 * const handler: JsonResponseAdapter<Request, Response> =
 *   (req, body, status, headers) => res.status(status).json(body);
 */
export type JsonResponseAdapter<TContext, TResponse> = (
  context: TContext,
  body: unknown,
  status: number,
  headers?: ResponseHeaders,
) => TResponse;

/**
 * Creates a set of response helper functions for consistent API responses.
 *
 * Provides `failResponse` and `successResponse` functions that wrap
 * the provided `sendJson` handler to create standardized error and success
 * JSON responses across the codebase.
 *
 * @typeParam TContext The context type passed to the sendJson handler (typically `req`)
 * @typeParam TResponse The response type (typically `res` from Express)
 *
 * @param sendJson A function that sends the JSON response, e.g. `(req, body, status, headers) => res.status(status).json(body)`
 * @returns An object containing `failResponse` and `successResponse` helper functions
 *
 * @example
 * const { success, fail } = createResponseHelpers(
 *   (ctx, body, status, headers) => ctx.res.status(status).json(body)
 * );
 * // success(ctx, { name: "John" }, 201) // sends { data: { name: "John" }, message: undefined } with status 201
 * // fail(ctx, new Error("Bad"), 400) // sends { error: { message: "Bad" }, message: undefined } with status 400
 */
export function createResponseHelpers<TContext, TResponse>(
  sendJson: JsonResponseAdapter<TContext, TResponse>,
) {
  return {
    /**
     * Sends a failure/error response from an Express handler.
     *
     * Creates a standardized error response body with the structure:
     * `{ error: <error object>, message?: <optional message> }`
     *
     * @param context The request context (typically `req`)
     * @param error The error object or value to include in the response
     * @param status HTTP status code (e.g., 400, 404, 500)
     * @param optionalMessage An optional human-readable error message
     * @param headers Optional headers to set on the response
     * @param preserveShape If true, preserves the error shape without wrapping in `{ error }`
     * @returns The Express response object with the error JSON body
     *
     * @example
 * failResponse(req, new Error("Not found"), 404) // sends { error: { message: "Not found" } } with status 404
 * failResponse(req, "Invalid input", 400, "Validation failed") // sends { error: "Invalid input", message: "Validation failed" } with status 400
     */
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

    /**
     * Sends a success response from an Express handler.
     *
     * Creates a standardized success response body with the structure:
     * `{ data: <data object>, message?: <optional message> }`
     *
     * @param context The request context (typically `req`)
     * @param data The successful data to return
     * @param status HTTP status code (e.g., 200, 201)
     * @param optionalMessage An optional success message
     * @param headers Optional headers to set on the response
     * @param preserveShape If true, preserves the data shape without wrapping in `{ data }`
     * @returns The Express response object with the success JSON body
     *
     * @example
     * successResponse(req, { user: id }, 201, "User created successfully") // sends { data: { user: id }, message: "User created successfully" } with status 201
     * successResponse(req, results, 200) // sends { data: results } with status 200
     */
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