import mongoose, { Model, Schema } from 'mongoose';
import { ISection } from '@repo/shared/types';

/**
 * Mongoose schema for the Section model.
 *
 * Represents a chapter/module within a course containing multiple lessons.
 * Sections are ordered and belong to a single course.
 *
 * @schemaPath packages/shared/src/models/Course/sectionModel.ts
 *
 * @typedef {object} ISection
 * @property {ObjectId} courseId - Reference to the parent Course (required)
 * @property {string} title - Section title/chapter name (required)
 * @property {string} [description] - Optional section description
 * @property {number} order - Display order within the course (required)
 *
 * @index {courseId: 1, order: 1} - Unique constraint: one section per order per course
 * @index {courseId: 1, _id: 1} - Optimized for section lookups within a course
 *
 * @example
 * // Create a new section
 * const section = await Section.create({
 *   courseId: courseId,
 *   title: "Getting Started with React",
 *   description: "Learn the basics of React components and hooks",
 *   order: 1
 * });
 *
 * @example
 * // Get all sections for a course in order
 * const sections = await Section.find({ courseId }).sort({ order: 1 });
 */
const sectionSchema = new mongoose.Schema<ISection>(
  {
    // Reference to the parent course
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
    },
    // Section title/chapter name - required
    title: {
      type: String,
      required: true,
    },
    // Optional description of what this section covers
    description: {
      type: String,
    },
    // Display order within the course - required
    order: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }, // Automatically add createdAt and updatedAt
);

// Unique constraint: one section per order number within a course
sectionSchema.index({ courseId: 1, order: 1 }, { unique: true });
// Optimized index for section lookups within a course
sectionSchema.index({ courseId: 1, _id: 1 }, { unique: true });

/**
 * Mongoose model for Section.
 *
 * Returns the cached model if already compiled, otherwise creates a new one.
 *
 * @returns The Section model class for CRUD operations
 */
const Section: Model<ISection> =
  mongoose.models.Section || mongoose.model<ISection>('Section', sectionSchema);
export default Section;