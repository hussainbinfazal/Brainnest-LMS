import { auth } from "@/auth";
import { getCachedWallet } from "@/lib/cachedHelpers/auth-session-cached/getCachedWallet";
import { getCourseByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedCourse";
import { getLessonByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedLessons";
import { parseNextRequestBody } from "@/lib/helpers/bodyValidatoryHelper";
import { failResponse, successResponse } from "@/lib/helpers/failResponseHelper";
import { aiService } from "@repo/ai-service";
import { getErrorMessage, objectId } from "@repo/shared";
import { AiMessage, checkIp, CREATE_DOUBT_THREAD_IP_KEY, DoubtThread, IAiMessage, LessonTranscript, logger, Wallet } from "@repo/shared/server";
import { Types } from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";

const createDoubtRequestBodySchema = z.object({
    lessonId: objectId,
    courseId: objectId,
    timestamp: z.number().optional()
})
export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        const { allowed, retryAfterSec, ip } = await checkIp(request, CREATE_DOUBT_THREAD_IP_KEY.namespace, CREATE_DOUBT_THREAD_IP_KEY.max, CREATE_DOUBT_THREAD_IP_KEY.windowSec);
        if (!allowed) {
            logger.warn("Too many attempts by this user and ip", { ip })
            return failResponse({ message: "Too many requests" }, 429, "Too many requests")
        }
        const fixedCredit: number = 2
        const authSession = await auth();
        if (!authSession?.user.id) {
            return failResponse({ message: "Unauthorized" }, 401, "Unauthorized")
        };
        const userId: string = authSession.user.id
        const body = await parseNextRequestBody(request, createDoubtRequestBodySchema)
        if (!body.ok) {
            return body.response
        }
        const { courseId, lessonId } = body.data
        //Find user wallet current balance and reduce the required credit from wallet
        const [userWallet, userExistingThread, course, lesson,lessonTranscript] = await Promise.all([
            getCachedWallet(userId),
            DoubtThread.findOne({ studentId: userId, courseId: courseId, lessonId: lessonId, status: 'active' }),
            getCourseByIdWithCache(courseId),
            getLessonByIdWithCache(courseId, lessonId)

        ])
        if (userExistingThread || !userWallet) {
            return failResponse({
                message: "Thread already exists",
            }, 400, "Thread already exists")
        };
        //Create doubt thread
        if (userWallet.credit === 0) {
            return failResponse({ message: "You are short of credit" }, 400, "You are short of credit")
        }
        userWallet.credit = Math.max(userWallet.credit - fixedCredit, 0);
        const transcript = await LessonTranscript.findOne({
            courseId,
            lessonId,
            status: 'ready',
        }).lean();
        const userIdObject = new Types.ObjectId(userId);
        const courseIdObject = new Types.ObjectId(courseId);
        const lessonIdObject = new Types.ObjectId(lessonId);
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
        const newDoubtThread = new DoubtThread({

        })
        //Invalidate cached of wallet and thread and transactions
        return successResponse({ message: "Thread created successfully" }, 200, "Thread created successfully")
    } catch (error: unknown) {
        const message = getErrorMessage(error, "Something went wrong while creating thread")
        logger.error("Something went wrong while creating thread", { message, error })
        return failResponse({ message }, 400, message)
    }
}