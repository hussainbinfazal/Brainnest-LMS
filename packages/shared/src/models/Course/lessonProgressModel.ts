import mongoose, { Schema } from 'mongoose';
import { ILessonProgress } from '@repo/shared/types';

import { LessonProgressStatus } from './Enums';

/**
 * Mongoose schema for the LessonProgress model.
 *
 * Tracks individual lesson completion status and progress for each user.
 * Supports both video position tracking (lastPositionSeconds) and
 * percentage-based progress for different content types.
 *
 * @schemaPath packages/shared/src/models/Course/lessonProgressModel.ts
 *
 * @typedef {object} ILessonProgress
 * @property {ObjectId} userId - Reference to the User (required)
 * @property {ObjectId} courseId - Reference to the Course (required)
 * @property {ObjectId} sectionId - Reference to the Section (required)
 * @property {ObjectId} lessonId - Reference to the Lesson (required)
 * @property {LessonProgressStatus} [status] - Progress status enum (default: InProgress)
 * @property {number} [lastPositionSeconds] - Last video playback position (default: 0)
 * @property {number} [progressPercentage] - Completion percentage 0-100 (default: 0)
 * @property {Date} [completedAt] - Timestamp when lesson was marked completed
 *
 * @index {userId: 1, lessonId: 1} - Unique constraint: one progress record per user per lesson
 * @index {userId: 1, sectionId: 1} - Optimized for section-level progress queries
 * @index {userId: 1, courseId: 1} - Optimized for course-level progress queries
 *
 * @example
 * // Update lesson progress when user watches video
 * await LessonProgress.findOneAndUpdate(
 *   { userId, lessonId },
 *   {
 *     lastPositionSeconds: 1200,
 *     progressPercentage: 45,
 *     status: 'in_progress'
 *   },
 *   { upsert: true, new: true }
 * );
 *
 * @example
 * // Mark lesson as completed
 * await LessonProgress.findOneAndUpdate(
 *   { userId, lessonId },
 *   {
 *     status: 'completed',
 *     progressPercentage: 100,
 *     completedAt: new Date()
 *   },
 *   { upsert: true }
 * );
 *
 * @example
 * // Get all lesson progress for a user in a course
 * const progress = await LessonProgress.find({ userId, courseId });
 */
const lessonProgressSchema = new mongoose.Schema<ILessonProgress>({
  // User who owns this progress record - required
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  // Course this lesson belongs to - required
  courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
  // Section this lesson belongs to - required
  sectionId: { type: Schema.Types.ObjectId, ref: 'Section', required: true },
  // The specific lesson - required
  lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
  // Progress status: 'in_progress' or 'completed'
  status: {
    type: String,
    enum: Object.values(LessonProgressStatus),
    default: LessonProgressStatus.InProgress,
  },
  // Last video playback position in seconds (for resume functionality)
  lastPositionSeconds: {
    type: Number,
    default: 0,
  },
  // Overall completion percentage (0-100)
  progressPercentage: {
    type: Number,
    default: 0,
  },
  // Timestamp when lesson was marked as completed
  completedAt: { type: Date },
});

// Unique constraint: one progress record per user per lesson
lessonProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });
// Optimized index for fetching all lesson progress in a section for a user
lessonProgressSchema.index({ userId: 1, sectionId: 1 }); // per-section progress
// Optimized index for fetching all lesson progress in a course for a user
lessonProgressSchema.index({ userId: 1, courseId: 1 });

/**
 * Mongoose model for LessonProgress.
 *
 * Returns the cached model if already compiled, otherwise creates a new one.
 *
 * @returns The LessonProgress model class for CRUD operations
 */
export const LessonProgress: mongoose.Model<ILessonProgress> =
  mongoose.models.LessonProgress ||
  mongoose.model<ILessonProgress>('LessonProgress', lessonProgressSchema);
export default LessonProgress;