import ChatRoom from '@repo/shared/models/Chat/chatRoomModel';
import { CACHE_TTL, enforceIpRateLimitServer, enforceUserRateLimitServer, GET_ALL_CHAT_ROOM_BY_USER_ID, GET_ALL_CHAT_ROOM_BY_USER_ID_IP_KEY, getCachedIO, getMessageVisibilityFilter, getParticipantRole, IChatRoom, objectId, setCachedIO, sharedSerializeDocument } from '@repo/shared/server';
import {
  connectDB,
  CREATE_CHAT_MESSAGE_IP_KEY,
  CREATE_CHAT_MESSAGE_USER_KEY,
  DELETE_CHAT_MESSAGE_IP_KEY,
  DELETE_CHAT_MESSAGE_USER_KEY,
  EDIT_CHAT_MESSAGE_IP_KEY,
  EDIT_CHAT_MESSAGE_USER_KEY,
  failServerResponse,
  GET_ALL_CHAT_MESSAGES,
  GET_ALL_CHAT_MESSAGES_USER_KEY,
  GET_CHAT_MESSAGE_BY_ID_IP_KEY,
  GET_CHAT_MESSAGE_BY_ID_USER_KEY,
  IMessage,
  Message,
  successServerResponse,
  validateBody,
} from '@repo/shared/server';
import { Chat, IChat, logger } from '@repo/shared/server';
import { validateMongooseId } from '@repo/shared/server';
import { Request as ExpressRequest, Response } from 'express';
import { z } from 'zod';

interface AuthRequest extends ExpressRequest {
  user?: {
    id: string;
    email?: string;
    name?: string;
    role?: string;
    phoneNumber?: string;
    profileImage?: string;
  };
}
//ZOD Schema
const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID');
const createMessageBodySchema = z.object({
  studentId: objectIdSchema,
  instructorId: objectIdSchema,
  message: z.string().trim().min(1, 'Message cannot be empty'),
});
const editMessageBodySchema = z.object({
  messageId: objectIdSchema,
  message: z.string().trim().min(1, 'Message cannot be empty'),
});
const messageIdBodySchema = z.object({ messageId: objectIdSchema });
const messageIdParamsSchema = z.object({ messageId: objectIdSchema });
const messageParticipantsParamsSchema = z.object({
  studentId: objectIdSchema,
  instructorId: objectIdSchema,
});

const getAllChatRoomsByUserIdBodySchema = z.object({
  studentId: objectId,
})



// async function enforceIpRateLimit(
//   request: ExpressRequest,
//   response: Response,
//   config: IpRateLimitConfig,
// ): Promise<Response | null> {
//   const { allowed, retryAfterSec, ip } = await checkIp(
//     request,
//     config.namespace,
//     config.max,
//     config.windowSec,
//   );
//   if (allowed) return null;

//   logger.warn('Chat message rate limit exceeded', { ip, namespace: config.namespace });
//   return failServerResponse(response, null, 429, 'Too many requests', {
//     'Retry-After': String(retryAfterSec),
//   });
// }
export async function getAllChatRoomByUserId(
  request: ExpressRequest,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    GET_ALL_CHAT_ROOM_BY_USER_ID_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const user = request.user
  if (!user || !user.id) return failServerResponse(response, { message: 'Unauthorized' }, 401, 'Unauthorized');
  const userId: string = user.id;
  const parsedRequestBody = await validateBody(request, response, getAllChatRoomsByUserIdBodySchema);
  if (!parsedRequestBody.ok) {
    return parsedRequestBody.response;
  }

  const { studentId } = parsedRequestBody.data;
  const role = user.role === 'student' ? 'student' : user.role === 'instructor' ? 'instructor' : null;
  if (!role) return failServerResponse(response, { message: 'Forbidden' }, 403, 'Forbidden');
  const pageValue = request.query.page;
  const limitValue = request.query.limit;
  const parsedPage =
    typeof pageValue === 'string' ? Number.parseInt(pageValue, 10) : Number.NaN;
  const parsedLimit =
    typeof limitValue === 'string' ? Number.parseInt(limitValue, 10) : Number.NaN;
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit = Number.isSafeInteger(parsedLimit) && parsedLimit > 0
    ? Math.min(parsedLimit, 100)
    : 10;
  const cacheId = `${user.id}:${page}:${limit}`
  const cachedChatRoom = await getCachedIO<IChatRoom[]>(GET_ALL_CHAT_ROOM_BY_USER_ID.namespace, cacheId);
  if (cachedChatRoom) {
    return successServerResponse(
      response,
      { messages: cachedChatRoom, page, limit },
      200,
      'Rooms fetched successfully',
    );
  }
  try {
    await connectDB(process.env.MONGODB_URI!);
    const messages: IChatRoom[] = await ChatRoom.find({
      studentId: userId,
      isDeleted: { $ne: true },
    }).populate('studentId', 'name email profileImage').populate('instructorId', 'name email profileImage')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec();
    await setCachedIO(
      GET_ALL_CHAT_ROOM_BY_USER_ID.namespace,
      cacheId,
      { messages: sharedSerializeDocument(messages), page, limit },
      CACHE_TTL.MEDIUM,
    );
    return successServerResponse(
      response,
      { messages, page, limit },
      200,
      'Chat rooms fetched successfully',
    );
  } catch (error: unknown) {
    logger.error('Failed to fetch chat rooms', { error });
    return failServerResponse(response, null, 500, 'Failed to fetch chat rooms');
  }
}







// export async function updateChat(request: ExpressRequest, response: Response): Promise<Response> {
//     await connectDB(process.env.MONGODB_URI!);
//     try {
//         const { sender, receiver, message, chatId } = await request.body;
//         const chat = await Chat.findById(chatId);
//         if (!chat) {
//             logger.error("Chat not found");
//             return response.json({ message: "Chat not found",status: 404 })};
//         chat.allMessages.push(message);
//         chat.messageCount += 1;
//         chat.messageRemaining -= 1;
//         if (chat.messageRemaining === 0) {
//             logger.error("Message limit reached");
//             return response.json({ message: "Message limit reached",status: 400  })};
//         await chat.save();
//         return response.json({
//             message: "Message sent successfully",
//             chat,
//             status: 200
//         });
//     } catch (error: unknown) {
//         logger.error("Error in sending message", {error});
//         const message = error instanceof Error ? error.message : 'Unknown error';
//         return response.json({ error: `Failed to send message:${message}`,status: 400 });
//     }
// }
export async function deleteChat(
  request: ExpressRequest,
  response: Response,
): Promise<Response> {
  await connectDB(process.env.MONGODB_URI!);
  try {
    const { chatId } = request.body;
    if (!chatId) {
      logger.warn('Chat ID is required');
      return response.status(400).json({
        success: false,
        message: 'Chat ID is required',
      });
    }

    if (!validateMongooseId({ chatId })) {
      logger.warn('Invalid chat ID');
      return response.status(400).json({
        success: false,
        message: 'Invalid chat ID',
      });
    }

    const deletedChat = await Chat.findOneAndDelete({
      _id: chatId,
    });

    if (!deletedChat) {
      logger.warn('Chat not found', { chatId });

      return response.status(404).json({
        success: false,
        message: 'Chat not found',
      });
    }

    logger.info('Chat deleted successfully', {
      chatId,
    });

    return response.status(200).json({
      success: true,
      message: 'Chat deleted successfully',
    });
  } catch (error: unknown) {
    logger.error('Error in deleting chat', { error });
    const message = error instanceof Error ? error.message : 'Unknown error';
    return response.json({
      error: `Failed to delete chat:${message}`,
      status: 400,
    });
  }
}

