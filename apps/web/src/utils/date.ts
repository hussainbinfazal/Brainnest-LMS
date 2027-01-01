/**
 * Formats a date string into a relative time string (e.g., "2 hours ago", "3 days ago").
 *
 * If the date is more than 4 weeks in the past, returns the formatted date using
 * en-US locale (e.g., "12/25/2023").
 *
 * @param dateString - The ISO date string or valid Date input. If undefined or falsy,
 *                     returns an empty string.
 * @returns A relative time string describing how long ago the date was, or a
 *          formatted date string if more than 4 weeks have passed.
 *
 * @example
 * formatRelativeDate("2023-12-25T10:00:00Z") // "about 1 month ago" (depending on current date)
 * formatRelativeDate(undefined) // ""
 * formatRelativeDate("2023-01-01T00:00:00Z") // "about 2 years ago"
 *
 * @timezone The date is interpreted in the local timezone of the execution environment.
 *
 * @complexity O(1) - Simple arithmetic operations on date differences
 */
export function formatRelativeDate(dateString?: string): string {
  // Return empty string if no date provided
  if (!dateString) return "";

  const date = new Date(dateString);
  const now = new Date();

  // Calculate the difference in seconds between now and the provided date
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  // Calculate time units
  const minutes = Math.floor(diffInSeconds / 60);
  const hours = Math.floor(diffInSeconds / 3600);
  const days = Math.floor(diffInSeconds / 86400);
  const weeks = Math.floor(diffInSeconds / 604800);

  // Return relative time strings from smallest to largest unit
  if (diffInSeconds < 60) return "just now";
  if (minutes < 60) return `${minutes} min${minutes > 1 ? "s" : ""} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  if (weeks < 4) return `${weeks} week${weeks > 1 ? "s" : ""} ago`;

  // For dates older than 4 weeks, return the formatted calendar date
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}