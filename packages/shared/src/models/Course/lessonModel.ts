import mongoose, { Model } from 'mongoose';
import { ILesson } from '@repo/shared/types';

/**
 * Mongoose schema for the Lesson model.
 *
 * Defines the structure for individual lessons within a course, including
 * video content, timing, ordering, and soft delete support.
 *
 * @schemaPath packages/shared/src/models/Course/lessonModel.ts
 *
 * @typedef {object} ILesson
 * @property {ObjectId} courseId - Reference to the parent Course (required, indexed)
 * @property {string} name - Lesson title/name (required)
 * @property {string} videoUrl - URL to the main video file (required)
 * @property {string} mp3Url - URL to the audio/MP3 version of the video
 * @property {ObjectId} sectionId - Reference to the parent Section (required, indexed)
 * @property {string} [description] - Optional lesson description
 * @property {number} [durationInSeconds] - Lesson duration in seconds (required)
 * @property {boolean} [isPreview] - Whether this is a preview/free lesson (default: false)
 * @property {string} [previewUrl] - URL to preview/thumbnail video
 * @property {number} [order] - Lesson ordering number within the course (required)
 * @property {boolean} [isDeleted] - Soft delete flag (default: false)
 *
 * @index {courseId: 1, _id: 1} - Optimized queries for lessons by course
 * @index {courseId: 1, sectionId: 1, order: 1} - Unique constraint per section+order
 * @index {_id: 1, sectionId: 1} - Unique constraint per section ID
 * @index {courseId: 1, order: 1} - Optimized ordering queries
 *
 * @example
 * // Create a new lesson
 * const lesson = await Lesson.create({
 *   courseId: courseId,
 *   name: "Introduction to Node.js",
 *   videoUrl: "https://example.com/video.mp4",
 *   mp3Url: "https://example.com/audio.mp3",
 *   sectionId: sectionId,
 *   durationInSeconds: 3600,
 *   order: 1
 * });
 *
 * @example
 * // Find lessons in a course, ordered
 * const lessons = await Lesson.find({ courseId: courseId }).sort({ order: 1 });
 */
const lessonSchema = new mongoose.Schema<ILesson>(
  {
    // Reference to the parent course - required, indexed for fast course-based queries
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    // Lesson title/name - required
    name: { type: String, required: true },
    // URL to the main video file for the lesson
    videoUrl: { type: String, required: true },
    // URL to the MP3/audio version (for accessibility or background listening)
    mp3Url: { type: String, required: true },
    // Reference to the parent section - required, indexed
    sectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: true,
      index: true,
    },
    // Optional description of the lesson content
    description: { type: String },
    // Duration of the lesson in seconds - required
    durationInSeconds: { type: Number, required: true },
    // Whether this is a preview lesson (free sample)
    isPreview: { type: Boolean, default: false },
    // URL to a preview/thumbnail video
    previewUrl: { type: String },
    // Order number for lesson sequencing within a section/course
    order: { type: Number, required: true },
    // Soft delete flag - marks lesson as deleted without removing from DB
    isDeleted: { type: Boolean, default: false }, // flag for soft delete
  },
  { timestamps: true }, // Automatically add createdAt and updatedAt
);

// Index optimization: query lessons by course ID and ID
lessonSchema.index({ courseId: 1, _id: 1 });
// Unique constraint: one lesson per section at a given order number
lessonSchema.index({ courseId: 1, sectionId: 1, order: 1 }, { unique: true });
// Unique constraint: one lesson per section ID
lessonSchema.index({ _id: 1, sectionId: 1 }, { unique: true });
// Optimized indexing: lessons by course and order number
lessonSchema.index({ courseId: 1, order: 1 }, { unique: true });

/**
 * Mongoose model for Lesson.
 *
 * Returns the cached model if already compiled, otherwise creates a new one.
 *
 * @returns The Lesson model class for CRUD operations
 *
 * @example
 * const Lesson = mongoose.models.Lesson || mongoose.model('Lesson', lessonSchema);
 * const lesson = await Lesson.findOne({ courseId: courseId, order: 1 });
 */
export const Lesson: Model<ILesson> =
  mongoose.models.Lesson || mongoose.model<ILesson>('Lesson', lessonSchema);
export default Lesson;