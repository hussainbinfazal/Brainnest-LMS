import type { Response } from 'express';
import { createResponseHelpers } from './responseHelper';

/**
 * Creates response helper functions for Express responses.
 *
 * Wraps the provided handler function to provide consistent success/failure
 * response formatting across the server codebase.
 *
 * @param handler The response handler function that takes (res, body, status, headers)
 * @returns An object containing `successResponse` and `failResponse` functions
 *
 * @example
 * const { success, fail } = createResponseHelpers(myHandler);
 * // success res.json({ data })
 * // fail res.status(400).json({ error: "Bad request" })
 */
const expressResponseHelpers = createResponseHelpers<Response, Response>(
  (res, body, status, headers) => {
    if (headers) res.set(headers);
    return res.status(status).json(body);
  },
);

/**
 * Sends a success response from an Express handler.
 * Wraps the body in a standardized success format and sets the HTTP status.
 *
 * @param res The Express response object
 * @param body The data to send in the response body
 * @param status HTTP status code (defaults to 200)
 * @param headers Optional headers to set on the response
 * @returns The Express response object with the success JSON body
 *
 * @example
 * successResponse(res, { user: id }, 201) // sends { success: true, data: { user: id } } with status 201
 */
export const failServerResponse = expressResponseHelpers.failResponse;
/**
 * Sends a success response from an Express handler.
 * Wraps the body in a standardized success format and sets the HTTP status.
 *
 * @param res The Express response object
 * @param body The data to send in the response body
 * @param status HTTP status code (defaults to 200)
 * @param headers Optional headers to set on the response
 * @returns The Express response object with the success JSON body
 *
 * @example
 * successResponse(res, { user: id }, 201) // sends { success: true, data: { user: id } } with status 200
 */
export const successServerResponse = expressResponseHelpers.successResponse;