import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { IProgress } from '@repo/shared/types';

/**
 * Mongoose schema for the Progress model.
 *
 * Tracks aggregate course-level progress for a user, including
 * per-section breakdown, completed lesson count, and overall percentage.
 *
 * @schemaPath packages/shared/src/models/Course/progressModel.ts
 *
 * @typedef {object} IProgress
 * @property {ObjectId} userId - Reference to the User (required)
 * @property {ObjectId} courseId - Reference to the Course (required)
 * @property {Object[]} sectionProgress - Per-section progress breakdown
 * @property {ObjectId} sectionProgress[].sectionId - Reference to Section
 * @property {number} sectionProgress[].completedCount - Lessons completed in section
 * @property {number} sectionProgress[].totalLessons - Total lessons in section
 * @property {number} [completedLessonsCount] - Total completed lessons across all sections (default: 0)
 * @property {number} [percentageCompleted] - Overall course completion percentage 0-100 (default: 0)
 * @property {Date} [lastAccessedAt] - When user last accessed the course (default: now)
 *
 * @index {userId: 1, courseId: 1} - Unique constraint: one progress record per user per course
 * @index {_id: 1, userId: 1} - Additional unique constraint for direct lookups
 *
 * @example
 * // Update progress when user completes a lesson
 * await Progress.findOneAndUpdate(
 *   { userId, courseId },
 *   {
 *     $inc: { completedLessonsCount: 1 },
 *     $set: { lastAccessedAt: new Date() }
 *   },
 *   { upsert: true, new: true }
 * );
 *
 * @example
 * // Get user's progress for a specific course
 * const progress = await Progress.findOne({ userId, courseId });
 * console.log(`${progress.percentageCompleted}% complete`);
 *
 * @example
 * // Get all courses a user has started
 * const userProgress = await Progress.find({ userId })
 *   .populate('courseId', 'title coverImage')
 *   .sort({ lastAccessedAt: -1 });
 */
const progressSchema = new mongoose.Schema<IProgress>(
  {
    // User who owns this progress record - required
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Course this progress belongs to - required
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    // Per-section progress breakdown
    sectionProgress: [
      {
        // Reference to the section
        sectionId: { type: Schema.Types.ObjectId, ref: 'Section' },
        // Number of lessons completed in this section
        completedCount: { type: Number, default: 0 },
        // Total number of lessons in this section
        totalLessons: { type: Number, required: true },
      },
    ],
    // Total completed lessons across all sections
    completedLessonsCount: {
      type: Number,
      default: 0,
    },
    // Overall completion percentage (0-100)
    percentageCompleted: {
      type: Number,
      default: 0,
    },
    // When the user last accessed this course
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }, // Adds createdAt and updatedAt
);

// Unique constraint: one progress record per user per course
progressSchema.index({ userId: 1, courseId: 1 }, { unique: true });
// Additional unique constraint for direct document lookups
progressSchema.index({ _id: 1, userId: 1 }, { unique: true });

/**
 * Mongoose model for Progress.
 *
 * Returns the cached model if already compiled, otherwise creates a new one.
 *
 * @returns The Progress model class for CRUD operations
 */
const Progress: Model<IProgress> =
  mongoose.models.Progress ||
  mongoose.model<IProgress>('Progress', progressSchema);
export default Progress;