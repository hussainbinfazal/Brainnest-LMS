/**
 * Enums for course, lesson, review, and transcript statuses.
 *
 * Centralized enum definitions used across the monorepo for consistency.
 * These are exported from @repo/shared and imported by apps and packages.
 */

/**
 * Status of a course in the system.
 *
 * - `Draft`: Course is being prepared, not visible to students
 * - `Published`: Course is live and available for enrollment
 */
export enum CourseStatus {
  /** Course is being prepared, not visible to students */
  Draft = 'draft',
  /** Course is live and available for enrollment */
  Published = 'published',
}

/**
 * Difficulty level of a course.
 *
 * - `Beginner`: No prerequisites, suitable for new learners
 * - `Intermediate`: Some prior knowledge assumed
 * - `Advanced`: Significant experience required
 */
export enum CourseLevel {
  /** No prerequisites, suitable for new learners */
  Beginner = 'Beginner',
  /** Some prior knowledge assumed */
  Intermediate = 'Intermediate',
  /** Significant experience required */
  Advanced = 'Advanced',
}

/**
 * Content release strategy for a course.
 *
 * - `Free`: All content available immediately
 * - `Sequential`: Lessons released one after another in order
 * - `Drip-by-date`: Lessons released on specific dates
 */
export enum CourseDripType {
  /** All content available immediately upon enrollment */
  Free = 'Free',
  /** Lessons released one after another in order */
  Sequential = 'Sequential',
  /** Lessons released on specific dates */
  DripByDate = 'Drip-by-date',
}

/**
 * Status of an enrollment for a student in a course.
 *
 * - `Completed`: Student has finished all lessons
 * - `Unenrolled`: Student has left the course
 * - `Failed`: Student failed to complete requirements
 * - `Pending`: Student is currently enrolled and in progress
 */
export enum EnrollmentStatus {
  /** Student has completed all requirements */
  Completed = 'Completed',
  /** Student has left/unsubscribed from the course */
  Unenrolled = 'Unenrolled',
  /** Student failed to meet course requirements */
  Failed = 'Failed',
  /** Student is currently enrolled and in progress */
  Pending = 'Pending',
}

/**
 * Status of a doubt/message thread review.
 *
 * - `Clean`: No issues, thread is appropriate
 * - `Suspicious`: Potential policy or content concerns
 * - `Spam`: Unwanted or promotional content
 */
export enum ReviewStatus {
  /** No issues, thread is appropriate */
  Clean = 'clean',
  /** Potential policy or content concerns */
  Suspicious = 'suspicious',
  /** Unwanted or promotional content */
  Spam = 'spam',
}

/**
 * Progress status for an individual lesson.
 *
 * - `in_progress`: Student has started but not completed
 * - `completed`: Student has finished the lesson
 */
export enum LessonProgressStatus {
  /** Student has started but not completed */
  InProgress = 'in_progress',
  /** Student has finished the lesson */
  Completed = 'completed',
}

/**
 * Status of a course transcript (video transcript processing).
 *
 * - `processing`: Transcript is being generated/processed
 * - `ready`: Transcript is complete and available
 * - `failed`: Transcript generation failed
 */
export enum CourseTranscriptStatus {
  /** Transcript is being generated/processed */
  Processing = 'processing',
  /** Transcript is complete and available */
  Ready = 'ready',
  /** Transcript generation failed */
  Failed = 'failed',
}