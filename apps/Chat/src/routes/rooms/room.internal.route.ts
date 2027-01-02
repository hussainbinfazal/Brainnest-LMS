import { Router } from 'express';
import { createDoubtRoom, getAllDoubtRoomsforUser } from '../../controllers/chatRoom/admin/admin.chatRoom.controller';
const roomRoutes: Router = Router();

//Final route chatserverUrl/room/create-room
//Worker call this route, to create a room with student and the instructor with thread Id.
roomRoutes.post('/create-room', createDoubtRoom);
roomRoutes.get('/getRooms-by-id', getAllDoubtRoomsforUser);

export default roomRoutes;