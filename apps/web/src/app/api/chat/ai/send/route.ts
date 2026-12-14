import { auth } from '@/auth';
import { AiMessage, checkIp, connectDB, LessonTranscript } from '@repo/shared/server';
import { AI_CHAT_MESSAGE_IP_KEY, AI_CHAT_MESSAGE_USER_KEY } from '@repo/shared/server';
import { ISessionUser } from '@repo/shared/types';
import { Session } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { CAiMessage } from '@/types/client';
import z from 'zod';
import { failResponse, successResponse } from '@/lib/helpers/failResponseHelper';
import { parseNextRequestBody } from '@/lib/helpers/bodyValidatoryHelper';
const getChatMessageRequestSchema = z.object({
    courseId: z.string().min(1),
    lessonId: z.string().min(1),
    content: z.string().min(1),
    timestamp: z.number().optional(),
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
                undefined,
                { 'Retry-After': String(retryAfterSec) },
                true
            );

        const authSession: Session | null = await auth();
        if (!authSession)
            return failResponse(
                { message: 'Unauthorized' },
                401,
                undefined,
                undefined,
                true
            );

        const sessionUser: ISessionUser | null = authSession?.user;
        if (!sessionUser)
            return failResponse(
                { message: 'Unauthorized' },
                401,
                undefined,
                undefined,
                true
            );

        // Also check user-based rate limit
        const { allowed: userAllowed, retryAfterSec: userRetryAfterSec } = await checkIp(
            request,
            AI_CHAT_MESSAGE_USER_KEY.namespace,
            AI_CHAT_MESSAGE_USER_KEY.max,
            AI_CHAT_MESSAGE_USER_KEY.windowSec,
        );
        if (!userAllowed)
            return failResponse(
                { message: 'Too many requests' },
                429,
                undefined,
                { 'Retry-After': String(userRetryAfterSec) },
                true
            );

        const parsedBody = await parseNextRequestBody(request, getChatMessageRequestSchema);
        if (!parsedBody.ok) return parsedBody.response;
        const { courseId, lessonId, content, timestamp } = parsedBody.data;

        await connectDB(process.env.MONGODB_URI!)

        // Verify user has access to this course/lesson
        // (Add your enrollment check here if needed)

        // 1. Save user message
        const userMessage = new AiMessage({
            userId: sessionUser._id,
            courseId,
            lessonId,
            role: 'user',
            content: content.trim(),
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        }).save();

        // 2. Get context for AI (transcript, vector search, etc.)
        // For now, fetch lesson transcript
        const transcript = await LessonTranscript.findOne({
            courseId,
            lessonId,
            status: 'completed',
        }).lean();
        try {
            // One atomic operation: find an open conversation under the cap, or create it
            const convo = await AiConversation.findOneAndUpdate(
                // Match only an active conversation that still has questions left
                { userId, courseId, lessonId, status: "active", userMessageCount: { $lt: MAX_USER_MESSAGES } },
                // Add one to the counter in the same operation
                { $inc: { userMessageCount: 1 } },
                // upsert creates the document the first time; new returns the updated version
                { upsert: true, new: true }
            );
            // Tell the route this question is allowed and whether it is the last one
            return { allowed: true, used: convo.userMessageCount, isLast: convo.userMessageCount >= MAX_USER_MESSAGES };
        } catch (err: any) {
            // Code 11000 = duplicate key: the document exists but is full or escalated, so the upsert tried a second insert
            if (err?.code === 11000) return { allowed: false };
            await AiConversation.updateOne(
                { userId, courseId, lessonId, userMessageCount: { $gt: 0 } },
                { $inc: { userMessageCount: -1 } }
            );
            // Any other error is a real failure, so let the route handle it
            throw err;
        }
        // 3. Call AI service
        const aiResponse = await aiService.generateChatResponse({
            userMessage: content.trim(),
            lessonTranscript: transcript?.lessonTranscript || '',
            timestamp: timestamp || 0,
        });
        ///Store ai summary of chat for escalation while directing user to move to instructor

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
        return failResponse({ message }, 500);
    }
}


///web---> ai service to get messages with rag and LLM to answer user's query
// Complete it 
//Discuss how you limit daily messages