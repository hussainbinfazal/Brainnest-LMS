import { getErrorMessage, paramsPositiveInt, USER_ROLE } from '@repo/shared';
import {
  enforceIpRateLimitServer,
  GET_CHAT_ROOMS_IP,
  getCachedIO,
  objectId,
  USER_CHAT_ROOMS,
  buildKey,
  sharedSerializeDocument,
  setCachedIO,
  CACHE_TTL,
} from '@repo/shared/server';
import ChatRoom from '@repo/shared/models/Chat/chatRoomModel';
import {
  Chat,
  IUser,
  User,
  connectDB,
  logger,
  validateMongooseId,
  validateBody,
  passJobToWorker,
  checkIp,
  failServerResponse,
  CREATE_DOUBT_ROOM,
  successServerResponse,
  IChatRoom,
} from '@repo/shared/server';
import { Request, Response } from 'express';
import z from 'zod';


const CreateDoubtRoomBodySchema = z.object({
  threadId: objectId,
  studentId: objectId,
  instructorId: objectId,
  aiContext: z.string().trim().min(1),
})

export async function createDoubtRoom(request: Request, response: Response): Promise<Response> {
  const roomIpRateLimitStatus = await enforceIpRateLimitServer(request, response, CREATE_DOUBT_ROOM)
  // const { allowed, retryAfterSec, ip } = await checkIp(request, CREATE_DOUBT_ROOM.namespace, CREATE_DOUBT_ROOM.max);
  if (roomIpRateLimitStatus.response) return roomIpRateLimitStatus.response;
  const parsedBody = await validateBody(request, response, CreateDoubtRoomBodySchema);
  if (!parsedBody.ok) return response; // response already sent by validateBody
  const { threadId, studentId, instructorId, aiContext } = parsedBody.data;
  if (!studentId) {
    logger.error("Unauthorized attempt on chat service", { ip: roomIpRateLimitStatus.ip })
    return failServerResponse(response, { message: "Forbidden" }, 401, "Forbidden")
  };
  try {
    if (!validateMongooseId({ userId: instructorId })) {
      return failServerResponse(response, { message: "Invalid Data" }, 400, 'Invalid Data')
    };
    if (!validateMongooseId({ threadId, userId: studentId })) {
      return failServerResponse(response, { message: "Invalid Data" }, 400, 'Invalid Data')
    };
    const newRoom: IChatRoom = await ChatRoom.findOneAndUpdate({
      threadId,
      studentId,
      instructorId,
    }, { $set: { threadId, studentId, instructorId, aiContext } }, { returnDocument: 'after', upsert: true }).lean().exec()
    return successServerResponse(response, { message: "Chat room created successfully", threadId, roomId: newRoom._id }, 200, 'Chat room created successfully')
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : getErrorMessage(error, "Something went wrong while creating room");
    logger.error('Error in creating doubt room', { message, error });
    return failServerResponse(response, { message }, 500, message)
  }
}
//Chat Stats
// export async function getChatStatsAdmin(
//   request: Request,
//   response: Response,
// ): Promise<Response> {
//   try {
//     await connectDB(process.env.MONGODB_URI!);
//     const userAdmin = request.user;
//     const userId = userAdmin?.id;
//     if (!validateMongooseId({ userId })) {
//       logger.warn('Invalid user id', { userId });
//       return response.status(400).json({ message: 'Invalid user id' });
//     }

//     const [userDB, chats] = await Promise.all([
//       User.exists({ _id: userId }).select('role').lean(),
//       Chat.findOne({ receiver: userId })
//         .populate('paymentsByUser', 'amount paymentAt paymentBy')
//         .populate('paymentResult', 'status update_time email_address')
//         .populate('allMessages')
//         .lean(),
//     ]);
//     if (userDB?.role !== USER_ROLE.INSTRUCTOR)
//       return response
//         .status(401)
//         .json({ message: 'You are not authorized to access this route' });
//     return response.status(200).json({ chats });
//   } catch (error: unknown) {
//     const message = error instanceof Error ? error.message : 'Unknown error';
//     logger.error('Error in getting chat stats', { message });

//     return response
//       .status(500)
//       .json({ message: `Error in getting chat stats` });
//   }
// }
const getDoubtRoomBodySchema = z.object({
  userId: objectId.optional(),
})
export async function getAllDoubtRoomsforUser(request: Request, response: Response): Promise<Response> {


  const page = paramsPositiveInt(request.query.page, 1);
  const limit = Math.min(100, paramsPositiveInt(request.query.limit, 20));
  const userId = request.query.userId as string | undefined;
  try {
    await connectDB(process.env.MONGODB_URI!);
    const getAllRoomIpRateLimitStatus = await enforceIpRateLimitServer(request, response, GET_CHAT_ROOMS_IP);
    // const { allowed, retryAfterSec, ip } = await checkIp(request, GET_CHAT_ROOMS_IP.namespace, GET_CHAT_ROOMS_IP.max);
    if (getAllRoomIpRateLimitStatus.response) return getAllRoomIpRateLimitStatus.response;
    const cacheKey = `chat-rooms-${userId}`;
    const cachedRooms = await getCachedIO(USER_CHAT_ROOMS.namespace, cacheKey);
    if (cachedRooms) {
      return successServerResponse(response, { rooms: cachedRooms }, 200, 'Chat rooms fetched successfully (from cache)');
    }
    if (!validateMongooseId({ userId })) {
      logger.warn('Invalid user id', { userId });
      return failServerResponse(response, { message: 'Invalid user id' }, 400, 'Invalid user id');
    }
    const rooms: IChatRoom[] = await ChatRoom.find({
      $or: [{ studentId: userId }, { instructorId: userId }],
    })
      .sort({ lastMessageAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit)
      .lean()
      .exec();
    await setCachedIO(USER_CHAT_ROOMS.namespace, cacheKey, sharedSerializeDocument(rooms), CACHE_TTL.MEDIUM); // Cache for 5 minutes
    return successServerResponse(response, { rooms }, 200, 'Chat rooms fetched successfully');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Error in getting doubt rooms', { message });
    // return response
    //   .status(500)
    //   .json({ message: `Error in getting doubt rooms` });
    return failServerResponse(response, { message }, 500, message);
  }
}


