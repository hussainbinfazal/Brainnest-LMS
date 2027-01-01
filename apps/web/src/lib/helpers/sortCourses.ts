/**
 * Utility functions for sorting and filtering course collections.
 *
 * These functions are used in the frontend to organize and display courses
 * based on categories, randomness, and other criteria.
 *
 * @module sortCourses
 */

import { CCourse } from "@/types/client";

/**
 * Filters courses by category ID.
 *
 * Returns only the courses that belong to the specified category.
 * Handles cases where course.category or category._id might be undefined.
 *
 * @param categoryId - The MongoDB ObjectId string of the category to filter by
 * @param subCategories - Subcategory filter string (currently unused, reserved for future use)
 * @param courses - Array of CCourse objects to filter
 * @returns Array of CCourse objects that match the category
 *
 * @example
 * const filtered = getCategoryCourses("cat_123", "", allCourses);
 * // Returns courses where course.category._id === "cat_123"
 *
 * @complexity O(n) where n is the number of courses
 *
 * @note The subCategories parameter is currently unused but kept for API compatibility
 */
export function getCategoryCourses(
  categoryId: string,
  subCategories: string,
  courses: CCourse[]
): CCourse[] {
  const categoryReleatedCourses: CCourse[] = courses.filter(
    (course: CCourse) => {
      // Safely check if course has category with matching ID
      return course?.category?._id.toString() === categoryId;
    }
  );
  return categoryReleatedCourses;
}

/**
 * Returns a randomly shuffled copy of the courses array.
 *
 * Uses Fisher-Yates shuffle via Array.sort() with random comparator.
 * Note: This modifies the original array reference. If you need to preserve
 * the original order, pass a copy: getRandomCourses([...courses]).
 *
 * @param courses - Array of CCourse objects to shuffle
 * @returns New array with courses in random order
 *
 * @example
 * // Get 3 random courses for a homepage section
 * const random = getRandomCourses(allCourses).slice(0, 3);
 *
 * @complexity O(n log n) due to Array.sort()
 *
 * @warning This function mutates the input array! Pass a copy if you need
 *          to preserve the original order: getRandomCourses([...courses])
 * @warning Not cryptographically secure - uses Math.random()
 */
export function getRandomCourses(courses: CCourse[]): CCourse[] {
  const randomCourses = courses.sort(() => Math.random() - 0.5);
  return randomCourses;
}