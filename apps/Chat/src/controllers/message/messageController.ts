import { USER_ROLE } from '@repo/shared';
import ChatRoom from '@repo/shared/models/Chat/chatRoomModel';
import {
  CHAT_ROOM_NEW_MESSAGE_IP_KEY,
  CHAT_ROOM_NEW_MESSAGE_USER_KEY,
  DELETE_CHAT_MESSAGE_IP_KEY,
  DELETE_CHAT_MESSAGE_USER_KEY,
  EDIT_CHAT_MESSAGE_IP_KEY,
  EDIT_CHAT_MESSAGE_USER_KEY,
  GET_ALL_CHAT_MESSAGES,
  GET_CHAT_MESSAGE_BY_ID_IP_KEY,
  GET_CHAT_MESSAGE_BY_ID_USER_KEY,
  GET_ALL_CHAT_MESSAGES_BY_ROOM_IP_KEY,
  GET_ALL_CHAT_MESSAGES_BY_ROOM_USER_KEY,
  IMessage,
  MessageDocument,
  connectDB,
  enforceIpRateLimitServer,
  enforceUserRateLimitServer,
  failServerResponse,
  getMessageVisibilityFilter,
  getParticipantRole,
  logger,
  successServerResponse,
  validateBody,
  objectId,
  GET_ALL_CHAT_MESSAGES_USER_KEY,
} from '@repo/shared/server';
import { Message } from '@repo/shared/server';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import z from 'zod';


const messageTextSchema = z.string().trim().min(1, 'Message cannot be empty');
const messageParticipantsParamsSchema = z.object({
  studentId: objectId,
  instructorId: objectId,
});
const messageIdParamsSchema = z.object({ messageId: objectId });
const chatRoomIdParamsSchema = z.object({ roomId: objectId });
const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});
const generateMessageBodySchema = z.object({
  messageData: z.object({
    chatId: objectId,
    message: messageTextSchema,
    studentId: objectId,
    instructorId: objectId,
    senderType: z.string().trim().min(1),
    threadId: objectId,
  }),
});
const deleteMessageBodySchema = z.object({
  messageId: objectId,
  chatId: objectId,
});
const legacyMessagePaginationParamsSchema = z.object({
  skip: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().positive().max(100).default(10),
});
const createMessageBodySchema = z.object({
  studentId: objectId,
  instructorId: objectId,
  message: messageTextSchema,
});
const editMessageBodySchema = z.object({
  messageId: objectId,
  message: messageTextSchema,
});
///Student Message would be genereated with this controller
export async function generateNewStudentMessage(
  request: Request,
  response: Response,
): Promise<Response> {
  const createMessageIpRateLimitResponse = await enforceIpRateLimitServer(request, response, CHAT_ROOM_NEW_MESSAGE_IP_KEY);
  if (createMessageIpRateLimitResponse.response) return createMessageIpRateLimitResponse.response;
  const user = request.user;
  if (!user?.id || !objectId.safeParse(user.id).success) {
    return failServerResponse(response, null, 401, 'Unauthorized');
  }
  const userId = user.id.toLowerCase();
  const createMessageUserRateLimitResponse = await enforceUserRateLimitServer(userId, response, CHAT_ROOM_NEW_MESSAGE_USER_KEY);
  if (createMessageUserRateLimitResponse.response) return createMessageUserRateLimitResponse.response;

  const parsedBody = await validateBody(request, response, generateMessageBodySchema);
  if (!parsedBody.ok) return parsedBody.response;
  const { messageData } = parsedBody.data;
  const { chatId, message, studentId, instructorId, senderType, threadId } = messageData;
  const role = user.role;
  const normalizedStudentId = studentId.toLowerCase();
  const normalizedInstructorId = instructorId.toLowerCase();

  if (normalizedStudentId === normalizedInstructorId) {
    return failServerResponse(response, null, 400, 'A chat must have two different participants');
  }
  if (role !== USER_ROLE.STUDENT && role !== USER_ROLE.INSTRUCTOR) {
    return failServerResponse(response, null, 403, 'Forbidden');
  }

  const isStudentSender: boolean =
    role === USER_ROLE.STUDENT && userId === normalizedStudentId;
  const isInstructorSender: boolean =
    role === USER_ROLE.INSTRUCTOR && userId === normalizedInstructorId;
  if (!isStudentSender && !isInstructorSender) {
    return failServerResponse(response, null, 403, 'Forbidden');
  }
  if (senderType !== role) {
    return failServerResponse(response, null, 403, 'Sender role does not match the logged in user');
  }

  let session: mongoose.ClientSession | undefined;
  try {
    await connectDB(process.env.MONGODB_URI!);
    session = await mongoose.startSession();
    const chatRoom = await ChatRoom.findOne({
      _id: chatId,
      threadId,
      studentId,
      instructorId,
      isDeleted: false,
    })
      .session(session)
      .lean()
      .exec();
    if (!chatRoom) {
      return failServerResponse(response, null, 404, 'Chat room not found');
    }

    const senderId = isStudentSender ? chatRoom.studentId : chatRoom.instructorId;
    const receiverId = isStudentSender ? chatRoom.instructorId : chatRoom.studentId;
    if (senderId.toString().toLowerCase() !== userId ||
      receiverId.toString().toLowerCase() === userId) {
      return failServerResponse(response, null, 403, 'Forbidden');
    }

    const newMessage: MessageDocument = new Message({
      student: chatRoom.studentId,
      instructor: chatRoom.instructorId,
      message,
      senderType: role,
      isReadByStudent: isStudentSender,
      isReadByInstructor: isInstructorSender,
      isDeleted: false,
      isDeletedByStudent: false,
      isDeletedByInstructor: false,
    });

    await session.withTransaction(async (): Promise<void> => {
      const updatedRoom = await ChatRoom.findOneAndUpdate(
        {
          _id: chatRoom._id,
          threadId: chatRoom.threadId,
          studentId: chatRoom.studentId,
          instructorId: chatRoom.instructorId,
          isDeleted: false,
        },
        {
          $set: { lastMessageAt: new Date() },
          $inc: {
            studentMessageCount: isStudentSender ? 1 : 0,
            instructorMessageCount: isInstructorSender ? 1 : 0,
          },
        },
        { returnDocument: 'after', session },
      )
        .lean()
        .exec();
      if (!updatedRoom) throw new Error('Chat room not found');

      await newMessage.save({ session });
    });

    logger.info('Doubt message sent successfully', {
      chatId,
      threadId,
      senderId: userId,
      receiverId: receiverId.toString(),
    });
    return successServerResponse(
      response,
      newMessage,
      201,
      'Message sent successfully',
    );
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error';
    logger.error('Error creating doubt message', {
      message: errorMessage,
      chatId,
      threadId,
    });
    if (errorMessage === 'Chat room not found') {
      return failServerResponse(response, null, 404, errorMessage);
    }
    return failServerResponse(response, null, 500, 'Failed to send message');
  } finally {
    if (session) await session.endSession();
  }
}

export async function updateMessage(
  request: Request,
  response: Response,
): Promise<Response> {
  return EditMessage(request, response);
}

export async function deleteMessage(
  request: Request,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    DELETE_CHAT_MESSAGE_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const user = request.user;
  const userId = user?.id;
  if (!userId || !objectId.safeParse(userId).success) {
    return failServerResponse(response, null, 401, 'Unauthorized');
  }
  const userRateLimitResponse = await enforceUserRateLimitServer(
    userId,
    response,
    DELETE_CHAT_MESSAGE_USER_KEY,
  );
  if (userRateLimitResponse.response) return userRateLimitResponse.response;

  const parsedBody = await validateBody(request, response, deleteMessageBodySchema);
  if (!parsedBody.ok) return parsedBody.response;
  const { messageId, chatId } = parsedBody.data;

  try {
    await connectDB(process.env.MONGODB_URI!);
    const message = await Message.findById(messageId).lean().exec();
    if (!message || message.isDeleted) {
      return failServerResponse(response, null, 404, 'Message not found');
    }

    const role = getParticipantRole(userId, message);
    if (!role) return failServerResponse(response, null, 403, 'Forbidden');
    if (
      (role === 'student' && user.role !== USER_ROLE.STUDENT) ||
      (role === 'instructor' && user.role !== USER_ROLE.INSTRUCTOR)
    ) {
      return failServerResponse(response, null, 403, 'Forbidden');
    }

    const chatRoom = await ChatRoom.findOne({
      _id: chatId,
      studentId: message.student,
      instructorId: message.instructor,
      isDeleted: false,
    })
      .lean()
      .exec();
    if (!chatRoom) return failServerResponse(response, null, 404, 'Chat room not found');

    const visibilityUpdate =
      role === 'student'
        ? { isDeletedByStudent: true }
        : { isDeletedByInstructor: true };
    const updatedMessage = await Message.findOneAndUpdate(
      { _id: messageId, isDeleted: { $ne: true } },
      { $set: visibilityUpdate },
      { returnDocument: "after", runValidators: true },
    )
      .lean()
      .exec();
    if (!updatedMessage) {
      return failServerResponse(response, null, 404, 'Message not found');
    }

    logger.info('Message hidden for participant', { messageId, chatId, userId, role });
    return successServerResponse(
      response,
      { messageId, role },
      200,
      'Message deleted successfully',
    );
  } catch (error: unknown) {
    logger.error('Error in deleting message', { error });
    return failServerResponse(response, null, 500, 'Failed to delete message');
  }
}
export async function getAllMessagesLegacy(
  request: Request,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    GET_ALL_CHAT_MESSAGES,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const user = request.user;
  if (!user?.id || !objectId.safeParse(user.id).success) {
    return failServerResponse(response, null, 401, 'Unauthorized');
  }
  const userRateLimitResponse = await enforceUserRateLimitServer(
    user.id,
    response,
    GET_ALL_CHAT_MESSAGES_USER_KEY,
  );
  if (userRateLimitResponse.response) return userRateLimitResponse.response;
  if (user.role !== USER_ROLE.ADMIN) {
    return failServerResponse(response, null, 403, 'Forbidden');
  }

  const parsedParams = legacyMessagePaginationParamsSchema.safeParse(request.params);
  if (!parsedParams.success) {
    return failServerResponse(
      response,
      { message: "You " },
      400,
      'Invalid pagination parameters',
    );
  }
  const { skip, limit } = parsedParams.data;

  try {
    await connectDB(process.env.MONGODB_URI!);
    const messages: IMessage[] = await Message.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();
    logger.info('All messages fetched successfully', { userId: user.id });
    return successServerResponse(
      response,
      { messages, skip, limit },
      200,
      'All messages fetched successfully',
    );
  } catch (error: unknown) {
    logger.error('Failed to fetch all messages', { error });
    return failServerResponse(response, null, 500, 'Failed to fetch messages');
  }
}

export async function getAllMessages(
  request: Request,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    GET_ALL_CHAT_MESSAGES,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const user = request.user;
  const userId = user?.id;
  if (!userId || !objectId.safeParse(userId).success) {
    return failServerResponse(response, null, 401, 'Unauthorized');
  }

  const userRateLimitResponse = await enforceUserRateLimitServer(
    userId,
    response,
    GET_ALL_CHAT_MESSAGES_USER_KEY,
  );
  if (userRateLimitResponse.response) return userRateLimitResponse.response;

  const parsedParams = messageParticipantsParamsSchema.safeParse(request.params);
  if (!parsedParams.success) {
    return failServerResponse(response, parsedParams.error.flatten(), 400, 'Invalid chat IDs');
  }
  const { studentId, instructorId } = parsedParams.data;
  const role =
    user?.role === USER_ROLE.STUDENT &&
      userId.toLowerCase() === studentId.toLowerCase()
      ? 'student'
      : user?.role === USER_ROLE.INSTRUCTOR &&
        userId.toLowerCase() === instructorId.toLowerCase()
        ? 'instructor'
        : null;
  if (!role) return failServerResponse(response, null, 403, 'Forbidden');

  const parsedPagination = paginationQuerySchema.safeParse(request.query);
  if (!parsedPagination.success) {
    return failServerResponse(
      response,
      parsedPagination.error.flatten(),
      400,
      'Invalid pagination parameters',
    );
  }
  const { page, limit } = parsedPagination.data;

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

export async function getAllMessagesByRoomId(
  request: Request,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    GET_ALL_CHAT_MESSAGES_BY_ROOM_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;
  const user = request.user;
  const userId = user?.id.toLowerCase();
  if (!userId || !objectId.safeParse(userId).success) {
    return failServerResponse(response, null, 401, 'Unauthorized');
  }
  const userRateLimitResponse = await enforceUserRateLimitServer(
    userId,
    response,
    GET_ALL_CHAT_MESSAGES_BY_ROOM_USER_KEY,
  );
  if (userRateLimitResponse.response) return userRateLimitResponse.response;
  const parsedParams = chatRoomIdParamsSchema.safeParse(request.params);
  if (!parsedParams.success) {
    return failServerResponse(response, parsedParams.error.flatten(), 400, 'Invalid room ID');
  };

  const parsedPagination = paginationQuerySchema.safeParse(request.query);
  if (!parsedPagination.success) {
    return failServerResponse(
      response,
      parsedPagination.error.flatten(),
      400,
      'Invalid pagination parameters',
    );
  }
  const { page, limit } = parsedPagination.data;

  try {
    await connectDB(process.env.MONGODB_URI!);
    const chatRoom = await ChatRoom.findOne({
      _id: parsedParams.data.roomId,
      isDeleted: false,
    })
      .lean()
      .exec();
    if (!chatRoom) return failServerResponse(response, null, 404, 'Chat room not found');

    const role =
      user?.role === USER_ROLE.STUDENT &&
        userId.toLowerCase() === chatRoom.studentId.toString().toLowerCase()
        ? 'student'
        : user?.role === USER_ROLE.INSTRUCTOR &&
          userId.toLowerCase() === chatRoom.instructorId.toString().toLowerCase()
          ? 'instructor'
          : null;
    if (!role) return failServerResponse(response, null, 403, 'Forbidden');

    const messages: IMessage[] = await Message.find({
      student: chatRoom.studentId,
      instructor: chatRoom.instructorId,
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
      { roomId: chatRoom._id, messages, page, limit },
      200,
      'Messages fetched successfully',
    );
  } catch (error: unknown) {
    logger.error('Failed to fetch chat messages', { error });
    return failServerResponse(response, null, 500, 'Failed to fetch chat messages');
  }
}


export async function EditMessage(
  request: Request,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    EDIT_CHAT_MESSAGE_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const userId = request.user?.id;
  if (!userId || !objectId.safeParse(userId).success) {
    return failServerResponse(response, null, 401, 'Unauthorized');
  }
  const userRateLimitResponse = await enforceUserRateLimitServer(
    userId,
    response,
    EDIT_CHAT_MESSAGE_USER_KEY,
  );
  if (userRateLimitResponse.response) return userRateLimitResponse.response;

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
  request: Request,
  response: Response,
): Promise<Response> {
  const rateLimitResponse = await enforceIpRateLimitServer(
    request,
    response,
    GET_CHAT_MESSAGE_BY_ID_IP_KEY,
  );
  if (rateLimitResponse.response) return rateLimitResponse.response;

  const userId = request.user?.id;
  if (!userId || !objectId.safeParse(userId).success) {
    return failServerResponse(response, null, 401, 'Unauthorized');
  }
  const userRateLimitResponse = await enforceUserRateLimitServer(
    userId,
    response,
    GET_CHAT_MESSAGE_BY_ID_USER_KEY,
  );
  if (userRateLimitResponse.response) return userRateLimitResponse.response;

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
