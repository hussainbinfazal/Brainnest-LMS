import { enforceIpRateLimitServer, enforceUserRateLimitServer, getMessageVisibilityFilter, getParticipantRole } from '@repo/shared/server';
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



export async function getAllMessages(
  request: ExpressRequest,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    GET_ALL_CHAT_MESSAGES,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const userId = request.user?.id;

  // Also enforce user-based rate limiting
  if (userId) {
    const userRateLimitResponse = await enforceUserRateLimitServer(
      userId,
      response,
      GET_ALL_CHAT_MESSAGES_USER_KEY,
    );
    if (userRateLimitResponse.response) return userRateLimitResponse.response;
  }

  if (!userId) return failServerResponse(response, null, 401, 'Unauthorized');

  const params = messageParticipantsParamsSchema.safeParse(request.params);
  if (!params.success) {
    return failServerResponse(response, params.error.flatten(), 400, 'Invalid chat IDs');
  }
  const { studentId, instructorId } = params.data;
  const role =
    userId.toLowerCase() === studentId.toLowerCase()
      ? 'student'
      : userId.toLowerCase() === instructorId.toLowerCase()
        ? 'instructor'
        : null;
  if (!role) return failServerResponse(response, null, 403, 'Forbidden');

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

  try {
    await connectDB(process.env.MONGODB_URI!);
    const messages: IMessage[] = await Message.find({
      student: studentId,
      instructor: instructorId,
      isDeleted: { $ne: true },
      ...getMessageVisibilityFilter(role),
    })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec();
    return successServerResponse(
      response,
      { messages, page, limit },
      200,
      'Messages fetched successfully',
    );
  } catch (error: unknown) {
    logger.error('Failed to fetch chat messages', { error });
    return failServerResponse(response, null, 500, 'Failed to fetch chat messages');
  }
}

export async function createMessage(
  request: ExpressRequest,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    CREATE_CHAT_MESSAGE_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  // Also enforce user-based rate limiting
  const userId = request.user?.id;
  if (userId) {
    const userRateLimitResponse = await enforceUserRateLimitServer(
      userId,
      response,
      CREATE_CHAT_MESSAGE_USER_KEY,
    );
    if (userRateLimitResponse.response) return userRateLimitResponse.response;
  }

  if (!userId) return failServerResponse(response, null, 401, 'Unauthorized');

  const parsedBody = await validateBody(request, response, createMessageBodySchema);
  if (!parsedBody.ok) return parsedBody.response;
  const { studentId, instructorId, message } = parsedBody.data;
  if (
    userId.toLowerCase() !== studentId.toLowerCase() &&
    userId.toLowerCase() !== instructorId.toLowerCase()
  ) {
    return failServerResponse(response, null, 403, 'Forbidden');
  }

  try {
    await connectDB(process.env.MONGODB_URI!);
    const createdMessage = await Message.create({
      student: studentId,
      instructor: instructorId,
      message,
      isDeleted: false,
      isDeletedByStudent: false,
      isDeletedByInstructor: false,
    });
    return successServerResponse(
      response,
      createdMessage,
      201,
      'Message created successfully',
    );
  } catch (error: unknown) {
    logger.error('Failed to create chat message', { error });
    return failServerResponse(response, null, 500, 'Failed to create chat message');
  }
}

export async function deleteMessage(
  request: ExpressRequest,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    DELETE_CHAT_MESSAGE_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const userId = request.user?.id;

  // Also enforce user-based rate limiting
  if (userId) {
    const userRateLimitResponse = await enforceUserRateLimitServer(
      userId,
      response,
      DELETE_CHAT_MESSAGE_USER_KEY,
    );
    if (userRateLimitResponse.response) return userRateLimitResponse.response;
  }

  if (!userId) return failServerResponse(response, null, 401, 'Unauthorized');

  const parsedBody = await validateBody(request, response, messageIdBodySchema);
  if (!parsedBody.ok) return parsedBody.response;

  try {
    await connectDB(process.env.MONGODB_URI!);
    const message = await Message.findById(parsedBody.data.messageId).lean().exec();
    if (!message) return failServerResponse(response, null, 404, 'Message not found');

    const role = getParticipantRole(userId, message);
    if (!role) return failServerResponse(response, null, 403, 'Forbidden');

    const participantFilter =
      role === 'student' ? { student: userId } : { instructor: userId };
    const deletionUpdate =
      role === 'student'
        ? { $set: { isDeletedByStudent: true } }
        : { $set: { isDeletedByInstructor: true } };
    const updatedMessage = await Message.findOneAndUpdate(
      { _id: message._id, ...participantFilter },
      deletionUpdate,
      { new: true },
    )
      .lean()
      .exec();
    if (!updatedMessage) {
      return failServerResponse(response, null, 404, 'Message not found');
    }

    if (updatedMessage.isDeletedByStudent && updatedMessage.isDeletedByInstructor) {
      await Message.updateOne(
        { _id: updatedMessage._id },
        { $set: { isDeleted: true } },
      ).exec();
    }

    return successServerResponse(
      response,
      { messageId: updatedMessage._id },
      200,
      'Message deleted successfully',
    );
  } catch (error: unknown) {
    logger.error('Failed to delete chat message', { error });
    return failServerResponse(response, null, 500, 'Failed to delete chat message');
  }
}

export async function EditMessage(
  request: ExpressRequest,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    EDIT_CHAT_MESSAGE_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const userId = request.user?.id;

  // Also enforce user-based rate limiting
  if (userId) {
    const userRateLimitResponse = await enforceUserRateLimitServer(
      userId,
      response,
      EDIT_CHAT_MESSAGE_USER_KEY,
    );
    if (userRateLimitResponse.response) return userRateLimitResponse.response;
  }

  if (!userId) return failServerResponse(response, null, 401, 'Unauthorized');

  const parsedBody = await validateBody(request, response, editMessageBodySchema);
  if (!parsedBody.ok) return parsedBody.response;

  try {
    await connectDB(process.env.MONGODB_URI!);
    const message = await Message.findById(parsedBody.data.messageId).lean().exec();
    if (!message) return failServerResponse(response, null, 404, 'Message not found');

    const role = getParticipantRole(userId, message);
    if (!role) return failServerResponse(response, null, 403, 'Forbidden');
    const participantFilter =
      role === 'student' ? { student: userId } : { instructor: userId };
    const visibilityFilter = getMessageVisibilityFilter(role);
    const updatedMessage = await Message.findOneAndUpdate(
      {
        _id: message._id,
        isDeleted: { $ne: true },
        ...participantFilter,
        ...visibilityFilter,
      },
      { $set: { message: parsedBody.data.message } },
      { new: true, runValidators: true },
    )
      .lean()
      .exec();
    if (!updatedMessage) {
      return failServerResponse(response, null, 404, 'Message not found');
    }

    return successServerResponse(
      response,
      updatedMessage,
      200,
      'Message updated successfully',
    );
  } catch (error: unknown) {
    logger.error('Failed to edit chat message', { error });
    return failServerResponse(response, null, 500, 'Failed to edit chat message');
  }
}

export async function getSingleMessageById(
  request: ExpressRequest,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    GET_CHAT_MESSAGE_BY_ID_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const userId = request.user?.id;

  // Also enforce user-based rate limiting
  if (userId) {
    const userRateLimitResponse = await enforceUserRateLimitServer(
      userId,
      response,
      GET_CHAT_MESSAGE_BY_ID_USER_KEY,
    );
    if (userRateLimitResponse.response) return userRateLimitResponse.response;
  }

  if (!userId) return failServerResponse(response, null, 401, 'Unauthorized');

  const params = messageIdParamsSchema.safeParse(request.params);
  if (!params.success) {
    return failServerResponse(response, params.error.flatten(), 400, 'Invalid message ID');
  }

  try {
    await connectDB(process.env.MONGODB_URI!);
    const message = await Message.findById(params.data.messageId).lean().exec();
    if (!message || message.isDeleted) {
      return failServerResponse(response, null, 404, 'Message not found');
    }

    const role = getParticipantRole(userId, message);
    if (!role) return failServerResponse(response, null, 403, 'Forbidden');
    const hiddenForParticipant =
      role === 'student'
        ? message.isDeletedByStudent
        : message.isDeletedByInstructor;
    if (hiddenForParticipant) {
      return failServerResponse(response, null, 404, 'Message not found');
    }

    return successServerResponse(response, message, 200, 'Message fetched successfully');
  } catch (error: unknown) {
    logger.error('Failed to fetch chat message', { error });
    return failServerResponse(response, null, 500, 'Failed to fetch chat message');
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

