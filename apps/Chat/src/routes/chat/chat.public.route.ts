import { Router } from 'express';

// import {
//   createChat,
//   deleteChat,
//   getAllChat,
//   getChat,
// } from '../../controllers/chat/public/chatController';

const chatRoomPublicRoutes: Router = Router();

chatRoomPublicRoutes.get('getChatRoom/:Id', getChatById);
chatRoomPublicRoutes.get('getAllChatRooms', getAllChatRooms);
chatRoomPublicRoutes.get('getAllChatRooms', getAllChatRoomsByUserId);
// // router.post('createChat', createChat);
// // router.put("chat/:Id", updateChat);
// router.delete('chat/:Id', deleteChat);

export default chatRoomPublicRoutes;
