import { Router } from 'express';
import { createDoubtRoom, getAllDoubtRoomsforUser } from '../../controllers/chat/admin/admin.chat.controller';
const roomRouter: Router = Router();

//Final route chatserverUrl/room/create-room
//Worker call this route, to create a room with student and the instructor with thread Id.
roomRouter.post('/create-room', createDoubtRoom);
roomRouter.get('/getRooms-by-id', getAllDoubtRoomsforUser);

export default roomRouter;