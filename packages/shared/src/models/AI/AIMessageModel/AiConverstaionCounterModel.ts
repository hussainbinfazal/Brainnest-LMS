// Import the Mongoose pieces we need
import { Schema, model, models, type Model, type Types } from "mongoose";

// Single place to change the cap: questions a student can ask per lesson chat
export const MAX_USER_MESSAGES = 6;

// Describe the conversation document for TypeScript
interface IAiConversation {
    // Student who owns this conversation
    userId: Types.ObjectId;
    // Course this conversation is scoped to
    courseId: Types.ObjectId;
    // Lesson this conversation is scoped to
    lessonId: Types.ObjectId;
    // How many student questions have been used so far
    userMessageCount: number;
    // "escalated" means the AI is closed and the instructor chat took over
    status: "active" | "escalated";
    // When MongoDB may delete this document (this also resets the quota)
    expiresAt: Date;
}

// One small document per (student, course, lesson) that holds the counter
const aiConversationSchema = new Schema<IAiConversation>(
    {
        // Student id
        userId: { type: Schema.Types.ObjectId, required: true },
        // Course id
        courseId: { type: Schema.Types.ObjectId, required: true },
        // Lesson id
        lessonId: { type: Schema.Types.ObjectId, required: true },
        // Counter starts at zero and can never go below it
        userMessageCount: { type: Number, default: 0, min: 0 },
        // A new conversation starts open to the AI
        status: { type: String, enum: ["active", "escalated"], default: "active" },
        // Same 30-day lifetime as the messages
        expiresAt: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
    },
    // Adds createdAt and updatedAt automatically
    { timestamps: true }
);

// Unique index: one conversation per student+course+lesson, and it powers the cap check below
aiConversationSchema.index({ userId: 1, courseId: 1, lessonId: 1 }, { unique: true });
// TTL index: delete the document when the clock passes expiresAt
aiConversationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Typed model export, reused across Next.js hot reloads
export const AiConversation =
    (models.AiConversation as Model<IAiConversation>) ||
    model<IAiConversation>("AiConversation", aiConversationSchema);

export const MAX_DAILY_AI_MESSAGES = 5;

interface IAiDailyUsage {
    userId: Types.ObjectId;
    dayKey: string;
    messageCount: number;
    expiresAt: Date;
}

const aiDailyUsageSchema = new Schema<IAiDailyUsage>(
    {
        userId: { type: Schema.Types.ObjectId, required: true },
        dayKey: { type: String, required: true },
        messageCount: { type: Number, default: 0, min: 0 },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true }
);

aiDailyUsageSchema.index({ userId: 1, dayKey: 1 }, { unique: true });
aiDailyUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AiDailyUsage =
    (models.AiDailyUsage as Model<IAiDailyUsage>) ||
    model<IAiDailyUsage>("AiDailyUsage", aiDailyUsageSchema);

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