import { randomUUID } from 'crypto';
import { IncomingMessage } from 'http';
import { ServerResponse } from 'http';
import pinoHttp from 'pino-http';
import { loggerInstance } from '../logger/nodeLogger';

export const loggerMiddleware = pinoHttp({
  logger: loggerInstance,
  genReqId: (req: IncomingMessage, res: ServerResponse) => {
    const id = randomUUID();
    req.id = id;
    res.setHeader('x-request-Id', id);
    return id;
  },
  customSuccessMessage: (req: IncomingMessage) => {
    return `${req.method} ${req.url} - ${req.id}`;
  },
  customErrorMessage: (
    req: IncomingMessage,
    res: ServerResponse,
    error: Error,
  ) => {
    return `${req.method} ${req.url} - ${req.id} - ${error.message} failed`;
  },

  serializers: {
    req(req: IncomingMessage) {
      return {
        method: req.method,
        url: req.url,
        id: req.id,
      };
    },
    res(res: ServerResponse) {
      return {
        statusCode: res.statusCode,
      };
    },
  },
});
