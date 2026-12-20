import { Router } from 'express';

import { requireInternalAuth } from '../middleware/internal-auth.middleware';
const chatInternalRouter: Router = Router();

chatInternalRouter.use(requireInternalAuth); // applies to everything mounted below


export default chatInternalRouter;
