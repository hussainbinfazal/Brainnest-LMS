import { INTERNAL_AUTH_CHAT_IP_KEY, loggerMiddleware, successServerResponse } from '@repo/shared/server';
import { Router } from 'express';
import { requireInternalAuth } from '../../../../packages/shared/src/shared-auth-middleware/internal-auth.middleware';
import roomRoutes from './rooms/room.internal.route';
import { globalRateLimiter } from '../middleware/rate.middleware';
import { authMiddleware } from '../middleware/chat-auth.middleware';
import chatRoomPublicRouter from './chat/chat.public.route';
///Internal router for server to server call;
//Use with /internal prefix
export const chatInternalRouter: Router = Router();
chatInternalRouter.use(loggerMiddleware);
chatInternalRouter.get('/health', ((req, res, next) => {
  return successServerResponse(res, { message: `Server is healthy` }, 200, 'Server is healthy')
}))
chatInternalRouter.use(
  (req, res, next) =>
    requireInternalAuth(req, res, next, INTERNAL_AUTH_CHAT_IP_KEY),
); // applies to everything mounted below
chatInternalRouter.use('/rooms', roomRoutes);


///Public Router of client to server, authentication middleware authorize request, on the basis of JWT Token from request.headers
export const chatPublicRouter: Router = Router();
///Interate logger middleware in almost every request, even the rejected ones too.

chatPublicRouter.use(loggerMiddleware)
chatPublicRouter.use((req, res) =>
  authMiddleware, globalRateLimiter)
//Final public chat url will be serviceUrl/api/rooms/
// chatPublicRouter.use('/message', messageRoutes) // Only remove when you added the whole message route setup
chatInternalRouter.use('/rooms', roomRoutes);

export default chatInternalRouter;
