import { INTERNAL_AUTH_CHAT_IP_KEY } from '@repo/shared/server';
import { Router } from 'express';
import { requireInternalAuth } from '../../../../packages/shared/src/shared-auth-middleware/internal-auth.middleware';

const chatInternalRouter: Router = Router();

chatInternalRouter.use((req, res, next) =>
  requireInternalAuth(req, res, next, INTERNAL_AUTH_CHAT_IP_KEY),
); // applies to everything mounted below


export default chatInternalRouter;
