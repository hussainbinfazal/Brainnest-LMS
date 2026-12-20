// Import Mongoose pieces we need to define the schema and model
import mongoose, { Schema, model } from "mongoose";
// Define the AiMessage schema
export const aiMessageSchema = new Schema(
    {
        // Which student this message belongs to
        userId: { type: Schema.Types.ObjectId, required: true },
        // Which course the chat was scoped to
        courseId: { type: Schema.Types.ObjectId, required: true },
        // Which lesson the student was on (used to scope the escalation snapshot)
        lessonId: { type: Schema.Types.ObjectId, required: true },
        // Who wrote the message: the student or the AI
        role: { type: String, enum: ["user", "assistant"], required: true },
        // The actual message text
        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: [20_000, "Message cannot exceed 20,000 characters"],
        },
        // The date MongoDB checks to decide when to delete this document (must be a Date type)
        expiresAt: {
            type: Date,
            // Default: 30 days from the moment the message is created
            default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
    },
    // Adds createdAt and updatedAt automatically
    { timestamps: true }
);

// TTL index: expireAfterSeconds 0 means "delete when the clock passes expiresAt"
aiMessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// Compound index for the escalation query (filter by user/course/lesson, sort by newest)
aiMessageSchema.index({ userId: 1, courseId: 1, lessonId: 1, createdAt: -1 });
// Reuse the model if it already exists (avoids OverwriteModelError in Next.js hot reload)
const AiMessage = mongoose.models.AiMessage || model("AiMessage", aiMessageSchema);                               
export default AiMessage