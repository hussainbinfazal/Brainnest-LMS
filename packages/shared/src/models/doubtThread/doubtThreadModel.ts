import mongoose, { Schema, Model } from "mongoose";
import { IDoubtThread } from "src/types";

const doubtThreadSchema = new mongoose.Schema<IDoubtThread>({
    studentId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    instructorId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    courseId: {
        type: Schema.Types.ObjectId,
        required: true,
        index: true
    },
    lessonId: {
        type: Schema.Types.ObjectId,
        ref: 'Lesson',

    },
    title: {
        type: String,
        required: true
    },
    videoTimestamp: {
        type: Number // Video position in seconds when doubt was created
    },
    status: {
        type: String,
        enum: ['awaiting_instructor', 'active', 'resolved', 'refunded'],
        default: 'awaiting_instructor'
    },
    unansweredCount: {
        type: Number,
        default: 1
    },
    studentMsgCount: {
        type: Number,
        default: 1
    },
    firstReplyAt: {
        type: Date
    },
    expiresAt: {
        type: Date
    },
    aiContext: {
        type: String // JSON string snapshot of student context
    },
    roomStatus: { type: String, enum: ["pending", "ready"], default: "pending", index: true },
}, { timestamps: true });

// Compound index for efficient queries
doubtThreadSchema.index({ studentId: 1, courseId: 1, status: 1 });
doubtThreadSchema.index({ studentId: 1, courseId: 1, status: 1, lessonId: 1 });
doubtThreadSchema.index({ studentId: 1, courseId: 1, lessonId: 1, instructorId: 1 });
doubtThreadSchema.index({ studentId: 1, courseId: 1, lessonId: 1, instructorId: 1, roomStatus: 1 });
doubtThreadSchema.index(
    { studentId: 1, courseId: 1, lessonId: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ['awaiting_instructor', 'active'] } },
    },
);
doubtThreadSchema.index({ updatedAt: -1, _id: -1 });

export const DoubtThread: Model<IDoubtThread> =
    mongoose.models.DoubtThread || mongoose.model<IDoubtThread>('DoubtThread', doubtThreadSchema);

export default DoubtThread;