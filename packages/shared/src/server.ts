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
//Uplaod Config
// packages/shared: single source of truth for upload purposes
///MAX AI MESSAGE LIMIT
export const MAX_USER_MESSAGES = 6;

export const MAX_DAILY_AI_MESSAGES = 5;