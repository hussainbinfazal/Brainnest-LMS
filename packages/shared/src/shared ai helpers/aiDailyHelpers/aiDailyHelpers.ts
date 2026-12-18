import { Types } from "mongoose";
import { AiConversation } from "../../models/AI/AIMessageModel/AiConversationCounterModel";
import AiDailyUsage from "../../models/AI/AIMessageModel/AiDailyMessageCounterModel";

export const MAX_USER_MESSAGES_PER_COURSE = 6;
export const MAX_DAILY_AI_MESSAGES = 5;

type DailyReservation =
    | { allowed: true; used: number; dayKey: string; resetsAt: Date }
    | { allowed: false; dayKey: string; resetsAt: Date };

export async function reserveDailyAiMessage(
    userId: Types.ObjectId,
    now: Date = new Date()
): Promise<DailyReservation> {
    const dayKey = now.toISOString().slice(0, 10);
    const resetsAt = new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1
    ));
    const filter = {
        userId,
        dayKey,
        messageCount: { $lt: MAX_DAILY_AI_MESSAGES },
    };
    const update = {
        $inc: { messageCount: 1 },
        $setOnInsert: { expiresAt: resetsAt },
    };

    try {
        const usage = await AiDailyUsage.findOneAndUpdate(filter, update, {
            new: true,
            upsert: true,
        });
        return { allowed: true, used: usage.messageCount, dayKey, resetsAt };
    } catch (error: unknown) {
        if (
            typeof error !== "object" ||
            error === null ||
            !("code" in error) ||
            error.code !== 11000
        ) {
            throw error;
        }

        const usage = await AiDailyUsage.findOneAndUpdate(filter, update, {
            new: true,
        });
        if (!usage) return { allowed: false, dayKey, resetsAt };
        return { allowed: true, used: usage.messageCount, dayKey, resetsAt };
    }
}

export async function refundDailyAiMessage(
    userId: Types.ObjectId,
    dayKey: string
): Promise<void> {
    await AiDailyUsage.updateOne(
        { userId, dayKey, messageCount: { $gt: 0 } },
        { $inc: { messageCount: -1 } }
    );
}

// Result of trying to use one of the student's questions
type ReserveResult = { allowed: true; used: number; isLast: boolean } | { allowed: false };

// Call this BEFORE calling the LLM
export async function reserveUserMessage(
    userId: Types.ObjectId,
    courseId: Types.ObjectId,
    lessonId: Types.ObjectId
): Promise<ReserveResult> {
    // The try block catches the duplicate-key error that means "cap reached"
    try {
        // One atomic operation: find an open conversation under the cap, or create it
        const convo = await AiConversation.findOneAndUpdate(
            // Match only an active conversation that still has questions left
            { userId, courseId, lessonId, status: "active", userMessageCount: { $lt: MAX_USER_MESSAGES_PER_COURSE } },
            // Add one to the counter in the same operation
            { $inc: { userMessageCount: 1 } },
            // upsert creates the document the first time; new returns the updated version
            { upsert: true, new: true }
        );
        // Tell the route this question is allowed and whether it is the last one
        return { allowed: true, used: convo.userMessageCount, isLast: convo.userMessageCount >= MAX_USER_MESSAGES_PER_COURSE };
    } catch (err: any) {
        // Code 11000 = duplicate key: the document exists but is full or escalated, so the upsert tried a second insert
        if (err?.code === 11000) return { allowed: false };
        // Any other error is a real failure, so let the route handle it
        throw err;
    }
}

// Give the question back if the LLM call failed
export async function refundUserMessage(
    userId: Types.ObjectId,
    courseId: Types.ObjectId,
    lessonId: Types.ObjectId
) {
    // Only decrement while the counter is above zero
    await AiConversation.updateOne(
        { userId, courseId, lessonId, userMessageCount: { $gt: 0 } },
        { $inc: { userMessageCount: -1 } }
    );
}