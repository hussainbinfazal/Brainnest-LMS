import mongoose, { Model, Schema } from 'mongoose';
import { IUser } from '@repo/shared/types';

/**
 * Mongoose schema for the User model.
 *
 * Defines the structure and validation rules for user documents in MongoDB.
 * Includes timestamps, indexes, and role-based access control.
 *
 * @schemaPath packages/shared/src/models/User/userModel.ts
 *
 * @example
 * // Creating a new user
 * const user = new User({ name: "John", email: "john@example.com", password: "123" });
 * await user.save();
 *
 * @example
 * // Querying users by role
 * const instructors = await User.find({ role: 'instructor' });
 */
const userSchema = new mongoose.Schema<IUser>(
  {
    // Full name of the user - required and trimmed of whitespace
    name: {
      type: 'String',
      required: true,
      trim: true,
    },
    // Username - indexed for fast lookups, required, trimmed and lowercased
    username: {
      type: 'String',
      index: true,
      required: true,
      trim: true,
      lowercase: true,
    },
    // Email - must be unique, required, trimmed and lowercased, indexed
    email: {
      type: 'String',
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    // Hashed password - never exposed in queries (select: false)
    password: {
      type: 'String',
      required: true,
      select: false,
    },
    // Optional phone number for contact
    phoneNumber: {
      type: 'String',
    },
    // URL to profile image (Cloudinary or similar)
    profileImage: {
      type: 'String',
    },
    // Email verification status
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    // User role for authorization
    role: {
      type: String,
      enum: ['student', 'admin', 'instructor'],
      default: 'student',
      index: true,
    },
    // Version token for optimistic concurrency control
    tokenVersion: {
      type: Number,
      default: 0
    },
  },
  { timestamps: true }, // Automatically add createdAt and updatedAt fields
);

// Index optimization: query by role sorted by creation date
userSchema.index({ role: 1, createdAt: -1 });
// Composite index for unique email lookup
userSchema.index({ _id: 1, email: 1 });

/**
 * Mongoose model for User.
 *
 * Returns the cached model if already compiled, otherwise creates a new one.
 *
 * @returns The User model class for CRUD operations
 *
 * @example
 * const User = mongoose.models.User || mongoose.model('User', userSchema);
 * const user = await User.create({ name: "Jane", email: "jane@example.com" });
 */
export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', userSchema);
export default User;