import mongoose, { Model, Schema } from 'mongoose';
import { IMessage } from 'src/types';

export const messageSchema: Schema<IMessage> = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Instructor', // Or also 'User' if it's peer-to-peer
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    senderType: {
      type: String,
      enum: ['student', 'instructor', 'admin'],
    },
    isReadByInstructor: Boolean,
    isReadByStudent: Boolean,
    isDeleted: { //Soft Delete
      type: Boolean,
      default: false,
    },
    isDeletedByInstructor: {
      type: Boolean,
      default: false,
    },
    isDeletedByStudent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);
messageSchema.index({ student: 1, instructor: 1, createdAt: -1 })
const Message: Model<IMessage> =
  mongoose.models.Message || mongoose.model<IMessage>('Message', messageSchema);
export default Message;
