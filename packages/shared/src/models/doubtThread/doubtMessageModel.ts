import mongoose, { Model, Schema } from 'mongoose';
import { IMessage } from 'src/types';

export type IDoubtMessage = {
    _id: mongoose.Types.ObjectId;
    threadId: mongoose.Types.ObjectId;
    senderId: mongoose.Types.ObjectId;
    senderRole: "student" | "instructor";
    isRead: boolean,
    isDeletedBySender: boolean;
    text: string;
    createdAt: Date;
}
export const DoubtMessageSchema: Schema<IDoubtMessage> = new mongoose.Schema(
    {
        threadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'DoubtThread',
            required: true,
        },
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
        },
        senderRole: {
            type: String,
            enum: ["student", "instructor"],
            required: true,
        },
        text: {
            type: String,
            required: true,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        isDeletedBySender: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true },
);
DoubtMessageSchema.index({ threadId: 1, createdAt: 1 }); /// Indexing messages by threadId and createdAt for efficient retrieval of messages in a thread, sorted by creation time.
const DoubtMessage: Model<IDoubtMessage> =
    mongoose.models.DoubtMessage || mongoose.model<IDoubtMessage>('DoubtMessage', DoubtMessageSchema);
export default DoubtMessage;
