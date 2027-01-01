import mongoose, { Model } from 'mongoose';
import { ICourse } from '@repo/shared/types';

import { CourseDripType, CourseLevel, CourseStatus } from './Enums';
import Lesson from './lessonModel';
import Section from './sectionModel';

/**
 * Mongoose schema for the Course model.
 *
 * Defines the complete structure for a course offering, including metadata,
 * pricing, ratings, content organization, and audit fields.
 *
 * @schemaPath packages/shared/src/models/Course/courseModel.ts
 *
 * @typedef {object} ICourse
 * @property {string} title - The course title (required)
 * @property {ObjectId[]} topics - Associated topic IDs (indexed)
 * @property {string} [description] - Course description
 * @property {string} [mp3Url] - URL to audio summary
 * @property {ObjectId} instructorId - Reference to the instructor user (required, indexed)
 * @property {number} price - Course price in base currency
 * @property {number} [averageRating] - Average rating from 0-5 (default: 0)
 * @property {number} [totalReviews] - Total number of reviews (default: 0)
 * @property {object} ratingDistribution - Distribution of 1-5 star ratings
 * @property {number} [totalLessons] - Cached total lesson count (default: 0)
 * @property {string} [coverImage] - Cover image URL (required)
 * @property {string[]} [tags] - Tags for categorization (indexed)
 * @property {CourseStatus} [status] - Course status enum (default: Draft)
 * @property {number} [discount] - Percentage discount (default: 0)
 * @property {number} [totalDurationInSeconds] - Total course duration (default: 0)
 * @property {boolean} [certificate] - Whether certificate is awarded (default: false)
 * @property {string} [language] - Instruction language (default: 'English')
 * @property {CourseLevel} [level] - Difficulty level enum (default: Beginner)
 * @property {number} [totalEnrolledCount] - Cached enrollment count (default: 0)
 * @property {Object[]} [faq] - Frequently asked questions array
 * @property {string[]} [requirements] - Prerequisites for the course
 * @property {string[]} [whatYouWillLearn] - Learning objectives array
 * @property {string} [previewVideo] - URL to preview video
 * @property {ObjectId} category - Reference to category (required, indexed)
 * @property {CourseDripType} [dripType] - Content release strategy (default: Free)
 * @property {boolean} [isDeleted] - Soft delete flag (default: false)
 * @property {Date} [deletedAt] - Timestamp of soft deletion
 *
 * @virtual {number} durationInHours - Computed property: total duration in hours
 * @virtual {number} finalPrice - Computed property: price after discount
 *
 * @middleware pre('findOneAndDelete') - Cascades deletion to associated lessons and sections
 *
 * @index {role: 1, status: 1} - Optimized query for instructor courses
 * @index {category: 1, status: 1, price: 1} - Optimized query for category browsing
 * @index {status: 1, averageRating: -1} - Optimized query for sorted ratings
 * @index {status: 1, totalEnrolledCount: -1} - Optimized query for popular courses
 *
 * @example
 * // Create a new course
 * const course = await Course.create({
 *   title: "Node.js Basics",
 *   instructorId: instructorId,
 *   price: 99,
 *   coverImage: "https://example.com/cover.jpg",
 *   status: "published"
 * });
 *
 * // Compute virtuals
 * course.durationInHours // 12.5
 * course.finalPrice // 89.1 (after 10% discount)
 */
const courseSchema = new mongoose.Schema<ICourse>(
  {
    // The main title of the course - required field
    title: {
      type: String,
      required: true,
    },
    // Associated topics for categorization - indexed for fast lookups
    topics: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic',
        required: true,
        index: true,
      },
    ],
    // Description of what the course covers
    description: {
      type: String,
    },
    // URL to MP3 summary or audio preview
    mp3Url: {
      type: String,
    },
    // Reference to the instructor user - required, indexed
    instructorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Course price in base currency (cents or dollars depending on config)
    price: {
      type: Number,
      required: true,
    },

    // Average rating calculated from all reviews (0-5 scale)
    averageRating: {
      type: Number,
      default: 0,
    },
    // Total number of reviews received
    totalReviews: {
      type: Number,
      default: 0,
    },
    // Distribution of ratings: { 1: count, 2: count, 3: count, 4: count, 5: count }
    ratingDistribution: [
      {
        1: Number,
        2: Number,
        3: Number,
        4: Number,
        5: Number,
      },
    ],
    // Cached total number of lessons in the course
    totalLessons: {
      type: Number,
      default: 0,
    },
    // URL to cover image - required
    coverImage: {
      type: String,
      required: true,
    },

    // Tags for search and filtering - indexed individually
    tags: [
      {
        type: String,
        index: true,
      },
    ],
    // Current course status (Draft, Published, Archived, etc.)
    status: {
      type: String,
      enum: Object.values(CourseStatus),
      default: CourseStatus.Draft,
    },
    // Percentage discount to apply to the base price
    discount: {
      type: Number,
      default: 0,
    },
    // Total duration of all lessons in seconds
    totalDurationInSeconds: {
      type: Number,
      default: 0,
    },
    // Whether a certificate is awarded upon completion
    certificate: {
      type: Boolean,
      default: false,
    },
    // Instruction language
    language: {
      type: String,
      default: 'English',
    },
    // Difficulty level of the course
    level: {
      type: String,
      enum: Object.values(CourseLevel),
      default: CourseLevel.Beginner,
    },
    // Cached count of total enrolled students
    totalEnrolledCount: {
      type: Number,
      default: 0,
    },
    // Frequently asked questions
    faq: [
      {
        question: String,
        answer: String,
      },
    ],
    // Prerequisites or required knowledge
    requirements: [
      {
        type: String,
      },
    ],
    // Learning objectives or what students will learn
    whatYouWillLearn: [
      {
        type: String,
      },
    ],
    // URL to preview video
    previewVideo: {
      type: String,
    },

    // Reference to category - required, indexed
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    // Content release strategy (Free, Fixed, Custom)
    dripType: {
      type: String,
      enum: Object.values(CourseDripType),
      default: CourseDripType.Free,
    },
    // Soft delete flag - set when course is archived/removed
    isDeleted: {
      type: Boolean,
      default: false,
    },
    // Timestamp of when the course was soft-deleted
    deletedAt: {
      type: Date,
      default: null,
      required: false,
    },
  },
  {
    timestamps: true, // Automatically add createdAt and updatedAt
    toJSON: {
      virtuals: true, // Include virtuals in JSON output
    },
    toObject: {
      virtuals: true, // Include virtuals in plain object output
    },
  },
);

/**
 * Computed virtual: returns the course duration in hours.
 * Derived from totalDurationInSeconds (divided by 3600, rounded to 2 decimal places).
 *
 * @this {ICourse} The course document instance
 * @returns {number} Duration in hours (e.g., 12.5 for 600 minutes)
 */
courseSchema.virtual('durationInHours').get(function (this: ICourse) {
  return Number(((this.totalDurationInSeconds ?? 0) / 3600).toFixed(2));
});

/**
 * Computed virtual: returns the final price after applying discount.
 * finalPrice = price - (price * discount / 100), rounded to 2 decimal places.
 *
 * @this {ICourse} The course document instance
 * @returns {number} Final price after discount
 */
courseSchema.virtual('finalPrice').get(function (this: ICourse) {
  return Number(Math.round(this.price - (this.price * this.discount) / 100));
});

// Pre-save middleware: when a course is soft-deleted, cascade delete associated lessons and sections
courseSchema.pre('findOneAndDelete', async function (next) {
  const course = await this.model.findOne(this.getQuery());
  if (course) {
    await Promise.all([
      // Delete all lessons associated with this course
      Lesson.deleteMany({ courseId: course._id }),
      // Delete all sections associated with this course
      Section.deleteMany({ courseId: course._id }),
    ]);
  }
  next();
});

// Index optimization: query courses by instructorId and status
courseSchema.index({ instructorId: 1, status: 1 });
// Index optimization: query courses by category, status, and price for browsing
courseSchema.index({ category: 1, status: 1, price: 1 });
// Index optimization: query courses by status and average rating (for sorting)
courseSchema.index({ status: 1, averageRating: -1 });
// Index optimization: query courses by status and enrollment count (for popularity sorting)
courseSchema.index({ status: 1, totalEnrolledCount: -1 });

/**
 * Mongoose model for Course.
 *
 * Returns the cached model if already compiled, otherwise creates a new one.
 *
 * @returns The Course model class for CRUD operations
 *
 * @example
 * const Course = mongoose.models.Course || mongoose.model('Course', courseSchema);
 * const course = await Course.find({ instructorId: id, status: 'published' });
 * const popularCourses = await Course.find().sort({ totalEnrolledCount: -1 });
 */
export const Course: Model<ICourse> =
  mongoose.models.Course || mongoose.model<ICourse>('Course', courseSchema);
export default Course;