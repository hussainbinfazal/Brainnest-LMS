import { auth } from '@/auth';
import {
    AI_CHAT_MESSAGE,
    AI_CHAT_MESSAGE_IP_KEY,
    AI_CHAT_MESSAGE_USER_KEY,
    AiConversation,
    AiMessage,
    checkIp,
    checkUser,
    connectDB,
    invalidateCached,
    LessonTranscript,
    logger,
    refundCourseMessage,
    refundDailyAiMessage,
    reserveCourseMessage,
    reserveDailyAiMessage,
    validateMongooseId,
} from '@repo/shared/server';
import { aiService } from '@repo/ai-service';
import { IAiMessage, ISessionUser } from '@repo/shared/types';
import { Session } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { CAiMessage } from '@/types/client';
import z from 'zod';
import { Types } from 'mongoose';
import { failResponse, successResponse } from '@/lib/helpers/failResponseHelper';
import { parseNextRequestBody } from '@/lib/helpers/bodyValidatoryHelper';
import { getUserCourseByIdWithCache } from '@/lib/cachedHelpers/non-Admin-Cached/getCachedUserCourse';
const objectId = z.string().regex(/^[a-f\d]{24}$/i);

// Request body schema with strict bounds
const getChatMessageRequestSchema = z.object({
    // Valid course id only
    courseId: objectId,
    // Valid lesson id only
    lessonId: objectId,
    // Trim first, then enforce length so whitespace-only input is rejected
    content: z.string().trim().min(1).max(2000),
    // Video position in seconds; must be finite and non-negative
    timestamp: z.number().finite().nonnegative().optional(),
});
export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        // Rate limiting by IP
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
                "Unauthorized",
                undefined,
                true
            );

        const sessionUser: ISessionUser | null = authSession?.user;
        if (!sessionUser)
            return failResponse(
                { message: 'Unauthorized' },
                401,
                'Unauthorized',
                undefined,
                true
            );
        // Also check user-based rate limit
        const userId: string = sessionUser.id;
        const { allowed: userAllowed, retryAfterSec: userRetryAfterSec } = await checkUser(
            userId,
            AI_CHAT_MESSAGE_USER_KEY.namespace,
            AI_CHAT_MESSAGE_USER_KEY.max,
            AI_CHAT_MESSAGE_USER_KEY.windowSec,
        );
        if (!userAllowed)
            return failResponse(
                { message: 'Too many requests' },
                429,
                'Too many requests',
                { 'Retry-After': String(userRetryAfterSec) },
                true
            );

        const parsedBody = await parseNextRequestBody(request, getChatMessageRequestSchema);
        if (!parsedBody.ok) return parsedBody.response;
        const { courseId, lessonId, content, timestamp } = parsedBody.data;
        if (!validateMongooseId({ courseId, lessonId })) {
            return failResponse({ message: 'Invalid data' }, 400, 'Invalid Data')
        }

        await connectDB(process.env.MONGODB_URI!)

        // Verify user has access to this course/lesson
        // (Add your enrollment check here if needed)
        const userCourseRecord = await getUserCourseByIdWithCache(sessionUser.id, courseId);
        if (!userCourseRecord?.isEnrolled) {
            logger.warn("Unenrolled access attempt", { isEnrolled: userCourseRecord?.isEnrolled, ip })
            return failResponse({ message: 'Please enroll in this course first' }, 400, 'Please enroll in this course first')
        }
        const userIdObject = new Types.ObjectId(userId);
        const courseIdObject = new Types.ObjectId(courseId);
        const lessonIdObject = new Types.ObjectId(lessonId);

        // 1. Reserve both daily and lesson-specific quota before doing work
        const dailyReservation = await reserveDailyAiMessage(userIdObject);
        if (!dailyReservation.allowed) {
            logger.warn("daily Reservation Quota exceeded")
            return failResponse(
                { message: 'Daily AI message limit reached', resetsAt: dailyReservation.resetsAt.toISOString() },
                429,
                'Daily AI message limit reached'
            );
        }

        const courseReservation = await reserveCourseMessage(
            userIdObject,
            courseIdObject,
            lessonIdObject
        );
        if (!courseReservation.allowed) {
            logger.warn("Course Reservation Quota exceeded")
            await refundDailyAiMessage(userIdObject, dailyReservation.dayKey);
            return failResponse(
                { message: 'This Course AI chat limit has been reached' },
                429,
                'This Course AI chat limit has been reached',
            );
        }

        // 2. Save the user message, fetch context, and call AI
        let userMessage;
        let aiMessage;
        try {
            const transcript = await LessonTranscript.findOne({
                courseId,
                lessonId,
                status: 'ready',
            }).lean();
            const recentMessages: IAiMessage[] = await AiMessage.find({
                userId: userIdObject,
                courseId,
                lessonId,
            })
                .sort({ createdAt: -1 })
                .limit(3)
                .lean();
            const aiResponse = await aiService.generateChatResponse({
                userMessage: content.trim(),
                lessonTranscript: transcript?.lessonTranscript ?? '',
                timestamp: timestamp ?? 0,
                courseId,
                lessonId,
                history: recentMessages.reverse(),
                signal: AbortSignal.timeout(30_000),

            });

            const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
            const insertedMessages = await AiMessage.insertMany([
                // The user's message
                { userId: userIdObject, courseId: courseIdObject, lessonId: lessonIdObject, role: 'user', content, expiresAt },
                // The assistant's reply
                {
                    userId: userIdObject,
                    courseId: courseIdObject,
                    lessonId: lessonIdObject,
                    role: 'assistant',
                    content: aiResponse.content,
                    expiresAt,
                },
            ]);
            logger.info('AI chat messages inserted', { count: insertedMessages.length });

            const [newUserMessage, newAiMessage] = insertedMessages;
            userMessage = newUserMessage;
            aiMessage = newAiMessage;

        } catch (error) {
            await refundCourseMessage(userIdObject, courseIdObject, lessonIdObject);
            await refundDailyAiMessage(userIdObject, dailyReservation.dayKey);
            throw error;
        }

        if (courseReservation.isLast) {
            await AiConversation.updateOne(
                { userId: userIdObject, courseId: courseIdObject, lessonId: lessonIdObject },
                { $set: { status: 'escalated' } }
            );
        }

        // Format response
        const formatMessage = (msg: any): CAiMessage => ({
            _id: msg._id.toString(),
            userId: msg.userId.toString(),
            courseId: msg.courseId.toString(),
            lessonId: msg.lessonId.toString(),
            role: msg.role,
            content: msg.content,
            expiresAt: msg.expiresAt,
            createdAt: msg.createdAt,
            updatedAt: msg.updatedAt,
        });
        await invalidateCached(AI_CHAT_MESSAGE.namespace);
        return successResponse(
            {
                userMessage: formatMessage(userMessage),
                aiMessage: formatMessage(aiMessage),
            },
            200,
            'Message sent successfully'
        );
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Failed to send message';
        return failResponse({ message }, 500, message);
    }
}


///web---> ai service to get messages with rag and LLM to answer user's query
// Complete it 
//Discuss how you limit daily messages