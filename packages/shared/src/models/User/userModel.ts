import mongoose, { Model, Schema } from 'mongoose';
import { IUser } from 'src/types';

export const userSchema: Schema<IUser> = new mongoose.Schema(
  {
    name: {
      type: 'String',
      required: true,
      trim: true,
    },
    username: {
      type: 'String',
      index: true,
      required: true,
      trim: true,
      lowercase: true,
    },
    email: {
      type: 'String',
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: 'String',
      required: true,
      select: false,
    },
    phoneNumber: {
      type: 'String',
    },
    profileImage: {
      type: 'String',
    },
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    role: {
      type: String,
      enum: ['student', 'admin', 'instructor'],
      default: 'student',
      index: true,
    },
    tokenVersion: {
      type: Number,
      default: 0
    },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ _id: 1, email: 1 });
const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', userSchema);
export default User;
