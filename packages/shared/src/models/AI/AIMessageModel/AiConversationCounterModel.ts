// Import the Mongoose pieces we need
import { Schema, model , type Model, type Types } from "mongoose";
import mongoose from 'mongoose'
// Single place to change the cap: questions a student can ask per lesson chat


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
        lessonId: { type: Schema.Types.ObjectId, required: false },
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

// Unique index: one conversation per student+course (per-course limit), and it powers the cap check below
aiConversationSchema.index({ userId: 1, courseId: 1 }, { unique: true });
// TTL index: delete the document when the clock passes expiresAt
aiConversationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Typed model export, reused across Next.js hot reloads
export const AiConversation =
    (mongoose.models.AiConversation as Model<IAiConversation>) ||
    model<IAiConversation>("AiConversation", aiConversationSchema);

export default AiConversation;

