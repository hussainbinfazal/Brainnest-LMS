import { Router } from 'express';

import {
  createMessage,
  deleteMessage,
  EditMessage,
  getAllMessages,
  getSingleMessageById,
} from '../../controllers/chatRoom/public/public.chat.controller';

const router: Router = Router();

router.post('/createMessage', createMessage);
router.put('/editMessage', EditMessage);
router.delete('/deleteMessage', deleteMessage);
router.get('/all/:studentId/:instructorId', getAllMessages);
router.get('/:messageId', getSingleMessageById);

export default router;
