import type { Response } from 'express';
import { createResponseHelpers } from './responseHelper';

const expressResponseHelpers = createResponseHelpers<Response, Response>(
  (res, body, status, headers) => {
    if (headers) res.set(headers);
    return res.status(status).json(body);
  },
);

export const failServerResponse = expressResponseHelpers.failResponse;
export const successServerResponse = expressResponseHelpers.successResponse;
