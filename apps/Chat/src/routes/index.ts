import { INTERNAL_AUTH_CHAT_IP_KEY, loggerMiddleware, successServerResponse } from '@repo/shared/server';
import { Router } from 'express';
import { requireInternalAuth } from '../../../../packages/shared/src/shared-auth-middleware/internal-auth.middleware';
import roomRoutes from './rooms/roomRoute';
import { globalRateLimiter } from '../middleware/rate.middleware';
import { authMiddleware } from '../middleware/middleware';

const chatInternalRouter: Router = Router();
chatInternalRouter.use(loggerMiddleware);

chatInternalRouter.get('/health', ((req, res, next) => {
  return successServerResponse(res, { message: `Server is healthy` }, 200, 'Server is healthy')
}))

chatInternalRouter.use(
  (req, res, next) =>
    requireInternalAuth(req, res, next, INTERNAL_AUTH_CHAT_IP_KEY),
  // 2. Which user is this?
  authMiddleware,
  // 3. Has this user sent too many requests?
  globalRateLimiter
); // applies to everything mounted below

chatInternalRouter.use('/room', roomRoutes)

export default chatInternalRouter;
