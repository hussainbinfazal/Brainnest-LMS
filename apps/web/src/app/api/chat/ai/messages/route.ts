import { auth } from '@/auth';
import { AI_CHAT_MESSAGE, AiConversation, AiMessage, CACHE_TTL, MAX_DAILY_AI_MESSAGES, MAX_USER_MESSAGES_PER_COURSE, checkIp, connectDB, getCached, logger, setCached } from '@repo/shared/server';
import { AI_CHAT_MESSAGE_IP_KEY, AI_CHAT_MESSAGE_USER_KEY } from '@repo/shared/server';
import { ISessionUser } from '@repo/shared/types';
import { Session } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { CAiMessage } from '@/types/client';
import { failResponse, successResponse } from '@/lib/helpers/failResponseHelper';
import { serializeDocument } from '@/utils/serializer/serializeDocument';
import AiDailyUsage from '@repo/shared/models/AI/AIMessageModel/AiDailyMessageCounterModel';

type MessagesResponse = {
  messages: CAiMessage[],
  totalDocs: number,
  page: number,
  limit: number,
  hasMore: boolean,
  aiDailyLimitPerDay: number,
  aiLimitPerCourse: number,
}
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // Rate limiting
    const { allowed, retryAfterSec, ip } = await checkIp(
      request,
      AI_CHAT_MESSAGE_IP_KEY.namespace,
      AI_CHAT_MESSAGE_IP_KEY.max,
      AI_CHAT_MESSAGE_IP_KEY.windowSec
    );
    if (!allowed)
      return failResponse(
        { message: 'Too many requests' },
        429,
        'Too many requests',
        { 'Retry-After': String(retryAfterSec) },
        true
      );

    const authSession: Session | null = await auth();
    if (!authSession)
      return failResponse(
        { message: 'Unauthorized' },
        401,
        'Unauthorized',
        undefined,
        true
      );

    const sessionUser: ISessionUser = authSession.user;

    // Get query params
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId');
    const lessonId = searchParams.get('lessonId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const timestamp = parseInt(searchParams.get('timestamp') || '0');

    if (!courseId || !lessonId) {
      return failResponse(
        { message: 'courseId and lessonId are required' },
        400, 'courseId and lessonId are required'
      );
    }
    const dayKey = new Date().toISOString().slice(0, 10);
    const cacheId: string = `${sessionUser.id}:${courseId}:${lessonId}:${page}:${limit}:${dayKey}`;
    const cachedResponse = await getCached<MessagesResponse>(AI_CHAT_MESSAGE.namespace, cacheId);
    if (cachedResponse) {
      return successResponse(
        cachedResponse,
        200,
        'Messages fetched successfully'
      );
    }
    await connectDB(process.env.MONGODB_URI);

    // Build query - fetch messages for this user, course, lesson
    // Messages are stored with userId, courseId, lessonId
    // We want newest first for pagination
    const query: Record<string, string> = {
      userId: sessionUser.id,
      courseId,
      lessonId,
    };
    const skipDocs = (page - 1) * limit;
    const [totalDocs, messages, dailyUsage, userAiMessageReservation] = await Promise.all([
      AiMessage.countDocuments(query).exec(),
      AiMessage.find(query).sort({ createdAt: -1 }).skip(skipDocs).limit(limit).lean().exec(),
      AiDailyUsage.findOne({ userId: sessionUser.id, dayKey }).lean().exec(),
      AiConversation.findOne({ userId: sessionUser.id, courseId: courseId, status: 'active' }).lean().exec()
    ]);
    // Format response
    const formattedMessages: CAiMessage[] = messages.map((msg: any) => ({
      _id: msg._id.toString(),
      userId: msg.userId.toString(),
      courseId: msg.courseId.toString(),
      lessonId: msg.lessonId.toString(),
      role: msg.role,
      content: String(msg.content),
      expiresAt: msg.expiresAt,
      createdAt: msg.createdAt,
      updatedAt: msg.updatedAt,
    }));

    const response = {
      messages: serializeDocument(formattedMessages),
      totalDocs,
      page,
      limit,
      hasMore: page * limit < totalDocs,
      aiDailyLimitPerDay: Math.max(0, MAX_DAILY_AI_MESSAGES - (dailyUsage?.messageCount ?? 0)),
      aiLimitPerCourse: Math.max(0, MAX_USER_MESSAGES_PER_COURSE - (userAiMessageReservation?.userMessageCount ?? 0))
    };
    await setCached(AI_CHAT_MESSAGE.namespace, cacheId, response, CACHE_TTL.VERY_LONG)
    return successResponse(
      response,
      200,
      'Messages fetched successfully'
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch messages';
    logger.error("Failed to fetch Messages", { message, error })
    return failResponse({ message }, 500, message);
  }
}

