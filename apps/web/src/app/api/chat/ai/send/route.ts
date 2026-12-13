import { auth } from '@/auth';
import { failResponse, successResponse } from '@/lib/helpers/responseHelper';
import { checkIp, connectDB } from '@repo/shared/server';
import { AI_CHAT_MESSAGE_IP_KEY, AI_CHAT_MESSAGE_USER_KEY } from '@repo/shared/server';
import { ISessionUser } from '@repo/shared/types';
import { Session } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { LessonTranscript } from '@repo/shared/models/Course/LessonTranscriptModel';
import { CAiMessage } from '@/types/client';
import { getServerSession } from 'next-auth';
import { aiService } from '@repo/ai-service';
const getChatMessageRequestSchema = z.object(
    
)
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
            sessionUser._id
        );
        if (!userAllowed)
            return failResponse(
                { message: 'Too many requests' },
                429,
                undefined,
                { 'Retry-After': String(userRetryAfterSec) },
                true
            );

        const body = parseBody();
        const { courseId, lessonId, content, timestamp } = body;

        if (!courseId || !lessonId || !content) {
            return failResponse(
                { message: 'courseId, lessonId, and content are required' },
                400
            );
        }

        await connectDB(process.env.MONGODB_URI!)

        // Verify user has access to this course/lesson
        // (Add your enrollment check here if needed)

        // 1. Save user message
        const userMessage = await LessonTranscript.create({
            userId: sessionUser._id,
            courseId,
            lessonId,
            role: 'user',
            content: content.trim(),
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        });

        // 2. Get context for AI (transcript, vector search, etc.)
        // For now, fetch lesson transcript
        const transcript = await LessonTranscript.findOne({
            courseId,
            lessonId,
            status: 'completed',
        }).lean();

        // 3. Call AI service
        const aiResponse = await aiService.generateChatResponse({
            userMessage: content.trim(),
            lessonTranscript: transcript?.lessonTranscript || '',
            timestamp: timestamp || 0,
        });

        // 4. Save AI response
        const aiMessage = await LessonTranscript.create({
            userId: sessionUser._id,
            courseId,
            lessonId,
            role: 'assistant',
            content: aiResponse,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        });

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