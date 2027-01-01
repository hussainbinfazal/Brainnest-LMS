/**
 * Email and phone number validation utilities.
 *
 * These functions provide basic format validation for email addresses
 * and phone numbers used throughout the application.
 */

/**
 * Validates an email address format using a regular expression.
 *
 * This is a basic validation that checks for the presence of @ and a domain
 * with at least one dot. For more comprehensive validation, consider using
 * a dedicated email validation library.
 *
 * @param email - The email string to validate
 * @returns true if the email format is valid, false otherwise
 *
 * @example
 * validateEmail("user@example.com") // true
 * validateEmail("invalid-email") // false
 * validateEmail("") // false
 *
 * @complexity O(n) where n is the length of the email string
 */
export function validateEmail(email: string): boolean {
  // Basic email regex: local-part @ domain.tld
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  // Return false for empty/undefined strings
  if (!email) return false;
  // Test the email against the regex pattern
  if (!emailRegex.test(email)) return false;
  return true; // no error
}

/**
 * Validates a phone number format using a regular expression.
 *
 * Supports international format with optional + prefix, digits, spaces, and dashes.
 * Minimum 10 characters, maximum 15 characters (excluding the + prefix).
 *
 * @param phone - The phone number string to validate
 * @returns true if the phone format is valid, false otherwise
 *
 * @example
 * validatePhoneNumber("+1 555-123-4567") // true
 * validatePhoneNumber("5551234567") // true
 * validatePhoneNumber("+44 20 7946 0958") // true
 * validatePhoneNumber("123") // false (too short)
 *
 * @complexity O(n) where n is the length of the phone string
 */
export function validatePhoneNumber(phone: string): boolean {
  // Phone regex: optional +, then 10-15 characters of digits, spaces, or dashes
  const phoneRegex = /^\+?[0-9\s-]{10,15}$/;
  // Return false for empty/undefined strings
  if (!phone) return false;
  // Test the phone number against the regex pattern
  if (!phoneRegex.test(phone)) return false;
  return true; // no error
}