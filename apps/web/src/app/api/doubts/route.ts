import { auth } from "@/auth";
import { getCachedWallet } from "@/lib/cachedHelpers/auth-session-cached/getCachedWallet";
import { getCourseByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedCourse";
import { getLessonByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedLessons";
import { getCachedActiveLessonTranscriptById } from "@/lib/cachedHelpers/non-Admin-Cached/getCacheLessonTranscript";
import { parseNextRequestBody } from "@/lib/helpers/bodyValidatoryHelper";
import { failResponse, successResponse } from "@/lib/helpers/failResponseHelper";
import { workerApiLinks } from "@/utils/workerApiLinks";
import { aiService } from "@repo/ai-service";
import { DOUBT_CONFIG, getErrorMessage } from "@repo/shared";
import {
    AiMessage,
    CREATE_DOUBT_THREAD_IP_KEY,
    DoubtThread,
    IAiMessage,
    LessonTranscript,
    Wallet,
    WalletTransaction,
    objectId,
    passJobToWorker,
    logger,
} from "@repo/shared/server";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";
import { enforceNextIpRateLimit } from '@/lib/helpers/NextRateLimitHelpers';
import mongoose from "mongoose";

const createDoubtRequestBodySchema = z.object({
    lessonId: objectId,
    courseId: objectId,
    timestamp: z.number().optional()
})
class InsufficientCreditsError extends Error { }

const DOUBT_COST: number = 2
export async function POST(request: NextRequest): Promise<NextResponse> {
    const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, CREATE_DOUBT_THREAD_IP_KEY);
    if (ipRateLimitResponse1) return ipRateLimitResponse1;
    const authSession = await auth();
    if (!authSession?.user.id) {
        return failResponse({ message: "Unauthorized" }, 401, "Unauthorized")
    };
    const userId: string = authSession.user.id
    const body = await parseNextRequestBody(request, createDoubtRequestBodySchema)
    if (!body.ok) {
        console.error("Something went wrong with the body of api/doubts")
        return body.response
    }
    const { courseId, lessonId, timestamp } = body.data
    //Find user wallet current balance and reduce the required credit from wallet
    try {
        const [userWallet, userExistingThread, course, lesson, lessonTranscript, recentMessages] = await Promise.all([
            getCachedWallet(userId),
            DoubtThread.findOne({ studentId: userId, courseId: courseId, lessonId: lessonId, status: 'active' }),
            getCourseByIdWithCache(courseId),
            getLessonByIdWithCache(courseId, lessonId),
            getCachedActiveLessonTranscriptById(courseId, lessonId),
            AiMessage.find({
                userId: authSession?.user.id,
                courseId,
                lessonId,
            }).sort({ createdAt: -1 })
                .limit(3)
                .lean()
        ]);
        if (userExistingThread) {
            return failResponse({
                message: "Thread already exists",
            }, 400, "Thread already exists")
        };
        if (!userWallet) {
            return failResponse({
                message: "Wallet not found",
            }, 400, "Wallet not found")
        }
        //Create doubt thread
        if (userWallet.credits < DOUBT_COST) {
            return failResponse({ message: "You are short of credit" }, 400, "You are short of credit")
        }
        const latestUserMessage = recentMessages.find(
            (message: IAiMessage) => message.role === "user"
        )
        if (!latestUserMessage?.content.trim()) {
            return failResponse({
                message: "No recent user message found",
            }, 400, "No recent user message found")
        }
        const aiContextResponse = await aiService.generateAiContext({
            question: latestUserMessage.content.trim(),
            lessonTranscript: lessonTranscript ?? '',
            timestamp: timestamp ?? 0,
            courseId,
            lessonId,
            courseTitle: course.title,
            lessonTitle: lesson.name,
            history: [...recentMessages].reverse(),
        });
        const session = await mongoose.startSession();
        const createThreadTransaction = () => session.withTransaction(async () => {
            const wallet = await Wallet.findOneAndUpdate(
                { userId: userId, credits: { $gte: DOUBT_COST } },
                { $inc: { credits: -DOUBT_COST } },
                { returnDocument: 'after', session }
            )
            if (!wallet) throw new InsufficientCreditsError()
            const thread = await new DoubtThread({
                studentId: userId,
                instructorId: course.instructorId._id,
                courseId: courseId,
                lessonId: lessonId,
                title: latestUserMessage.content.trim().slice(0, 120),
                videoTimestamp: timestamp ?? 0,
                aiContext: String(aiContextResponse),
                status: 'awaiting_instructor',
            }).save({ session });
            await new WalletTransaction({
                userId: userId,
                type: "spend",
                amount: DOUBT_COST,
                refType: 'credit_spend_order',
                refId: thread._id,
                balanceBefore: wallet.credits + DOUBT_COST,
                balanceAfter: wallet.credits,
                description: `Spent ${DOUBT_COST} credits to create a doubt`,
            }).save({ session });
            return thread;
        });
        let thread: Awaited<ReturnType<typeof createThreadTransaction>>;
        try {
            thread = await createThreadTransaction();
        } catch (error: unknown) {
            if (error instanceof InsufficientCreditsError) {
                return failResponse({ message: "You are short of credit" }, 402, "You are short of credit");
            }
            // 11000 = unique index violation, so an open thread already exists (credit was rolled back)
            if ((error as { code?: number }).code === 11000) {
                return failResponse({ message: "Thread already exists" }, 409, "Thread already exists");
            }
            logger.error('Something went wrong')
            console.error("Something went wrong, while generating new thread", error instanceof Error ? error.message : error, 'ThreadId', thread?._id)
            // Anything else is a real bug; let the outer catch log it
            throw error;
        }

        finally {
            await session.endSession()
        }
        if (!thread) {
            throw new Error("Doubt thread was not created")
        }
        try {
            // Delayed job: refund if nobody replies within the SLA
            await Promise.all([
                await passJobToWorker(workerApiLinks.doubt.refundIfUnanswered, {
                    // userId: userId.toString(),
                    threadId: thread._id.toString(),
                    delayMs: DOUBT_CONFIG.REPLY_SLA_HOURS * 3600 * 1000,
                    jobId: `refund-${thread._id}`,
                }),
                await passJobToWorker(workerApiLinks.doubt.openRoomJob, {
                    // userId: userId.toString(),
                    // The worker needs only the id; it reloads the thread from the DB
                    threadId: thread._id.toString(),
                    // Fixed id so a duplicate enqueue is ignored
                    jobId: `room-${thread._id}`,
                    delayMs: DOUBT_CONFIG.REPLY_SLA_HOURS,
                    // Try up to 6 times
                    attempts: 6,
                    // Wait 5s, then 10s, 20s, 40s, 80s between tries
                    backoff: { type: "exponential", delay: 5000 },
                })
            ])
        } catch (jobError: unknown) {
            console.error("Doubt backround job failed", jobError)
            logger.error("Doubt background jobs enqueue failed", {
                threadId: String(thread._id),
                jobError,
            });
        }
        console.log("This is the threadId", thread)
        // Return the id so the UI can open the thread
        return successResponse({ threadId: thread._id }, 201, "Thread created successfully");
    } catch (error: unknown) {
        const message = getErrorMessage(error, "Something went wrong while creating thread")
        console.log("This is the error in api/doubts", error)
        console.log("This is the error message", message)
        logger.error("Something went wrong while creating thread", { message, error })
        return failResponse({ message }, 400, message)
    }
}
export async function GET(request: NextRequest): Promise<NextResponse> {
    const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, GET_DOUBT_THREAD_IP_KEY);
    if (ipRateLimitResponse1) return ipRateLimitResponse1;
    const authSession = await auth();
    if (!authSession?.user.id) {
        return failResponse({ message: "Unauthorized" }, 401, "Unauthorized")
    };
    const userId: string = authSession.user.id
    const body = await parseNextRequestBody(request, createDoubtRequestBodySchema)
    if (!body.ok) {
        console.error("Something went wrong with the body of api/doubts")
        return body.response
    }
    const { courseId, lessonId, timestamp } = body.data
    //Find user wallet current balance and reduce the required credit from wallet
    try {
        const [userWallet, userExistingThread, course, lesson, lessonTranscript, recentMessages] = await Promise.all([
            getCachedWallet(userId),
            DoubtThread.findOne({ studentId: userId, courseId: courseId, lessonId: lessonId, status: 'active' }),
            getCourseByIdWithCache(courseId),
            getLessonByIdWithCache(courseId, lessonId),
            getCachedActiveLessonTranscriptById(courseId, lessonId),
            AiMessage.find({
                userId: authSession?.user.id,
                courseId,
                lessonId,
            }).sort({ createdAt: -1 })
                .limit(3)
                .lean()
        ]);
        if (userExistingThread) {
            return failResponse({
                message: "Thread already exists",
            }, 400, "Thread already exists")
        };
        if (!userWallet) {
            return failResponse({
                message: "Wallet not found",
            }, 400, "Wallet not found")
        }
        //Create doubt thread
        if (userWallet.credits < DOUBT_COST) {
            return failResponse({ message: "You are short of credit" }, 400, "You are short of credit")
        }
        const latestUserMessage = recentMessages.find(
            (message: IAiMessage) => message.role === "user"
        )
        if (!latestUserMessage?.content.trim()) {
            return failResponse({
                message: "No recent user message found",
            }, 400, "No recent user message found")
        }
        const aiContextResponse = await aiService.generateAiContext({
            question: latestUserMessage.content.trim(),
            lessonTranscript: lessonTranscript ?? '',
            timestamp: timestamp ?? 0,
            courseId,
            lessonId,
            courseTitle: course.title,
            lessonTitle: lesson.name,
            history: [...recentMessages].reverse(),
        });
        const session = await mongoose.startSession();
        const createThreadTransaction = () => session.withTransaction(async () => {
            const wallet = await Wallet.findOneAndUpdate(
                { userId: userId, credits: { $gte: DOUBT_COST } },
                { $inc: { credits: -DOUBT_COST } },
                { returnDocument: 'after', session }
            )
            if (!wallet) throw new InsufficientCreditsError()
            const thread = await new DoubtThread({
                studentId: userId,
                instructorId: course.instructorId._id,
                courseId: courseId,
                lessonId: lessonId,
                title: latestUserMessage.content.trim().slice(0, 120),
                videoTimestamp: timestamp ?? 0,
                aiContext: String(aiContextResponse),
                status: 'awaiting_instructor',
            }).save({ session });
            await new WalletTransaction({
                userId: userId,
                type: "spend",
                amount: DOUBT_COST,
                refType: 'credit_spend_order',
                refId: thread._id,
                balanceBefore: wallet.credits + DOUBT_COST,
                balanceAfter: wallet.credits,
                description: `Spent ${DOUBT_COST} credits to create a doubt`,
            }).save({ session });
            return thread;
        });
        let thread: Awaited<ReturnType<typeof createThreadTransaction>>;
        try {
            thread = await createThreadTransaction();
        } catch (error: unknown) {
            if (error instanceof InsufficientCreditsError) {
                return failResponse({ message: "You are short of credit" }, 402, "You are short of credit");
            }
            // 11000 = unique index violation, so an open thread already exists (credit was rolled back)
            if ((error as { code?: number }).code === 11000) {
                return failResponse({ message: "Thread already exists" }, 409, "Thread already exists");
            }
            logger.error('Something went wrong')
            console.error("Something went wrong, while generating new thread", error instanceof Error ? error.message : error, 'ThreadId', thread?._id)
            // Anything else is a real bug; let the outer catch log it
            throw error;
        }

        finally {
            await session.endSession()
        }
        if (!thread) {
            throw new Error("Doubt thread was not created")
        }
        try {
            // Delayed job: refund if nobody replies within the SLA
            await Promise.all([
                await passJobToWorker(workerApiLinks.doubt.refundIfUnanswered, {
                    // userId: userId.toString(),
                    threadId: thread._id.toString(),
                    delayMs: DOUBT_CONFIG.REPLY_SLA_HOURS * 3600 * 1000,
                    jobId: `refund-${thread._id}`,
                }),
                await passJobToWorker(workerApiLinks.doubt.openRoomJob, {
                    // userId: userId.toString(),
                    // The worker needs only the id; it reloads the thread from the DB
                    threadId: thread._id.toString(),
                    // Fixed id so a duplicate enqueue is ignored
                    jobId: `room-${thread._id}`,
                    delayMs: DOUBT_CONFIG.REPLY_SLA_HOURS,
                    // Try up to 6 times
                    attempts: 6,
                    // Wait 5s, then 10s, 20s, 40s, 80s between tries
                    backoff: { type: "exponential", delay: 5000 },
                })
            ])
        } catch (jobError: unknown) {
            console.error("Doubt backround job failed", jobError)
            logger.error("Doubt background jobs enqueue failed", {
                threadId: String(thread._id),
                jobError,
            });
        }
        console.log("This is the threadId", thread)
        // Return the id so the UI can open the thread
        return successResponse({ threadId: thread._id }, 201, "Thread created successfully");
    } catch (error: unknown) {
        const message = getErrorMessage(error, "Something went wrong while creating thread")
        console.log("This is the error in api/doubts", error)
        console.log("This is the error message", message)
        logger.error("Something went wrong while creating thread", { message, error })
        return failResponse({ message }, 400, message)
    }
}