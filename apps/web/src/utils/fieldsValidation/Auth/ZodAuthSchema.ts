/**
 * Zod validation schemas for authentication and user profile operations.
 *
 * These schemas are used throughout the application to validate request bodies,
 * query parameters, and other input data for authentication-related endpoints.
 *
 * All schemas use Zod for type-safe validation with descriptive error messages.
 *
 * @module authSchemas
 *
 * @example
 * // Usage in an API route
 * import { signUpSchema } from '@/utils/fieldsValidation/Auth/ZodAuthSchema';
 * const result = signUpSchema.safeParse(req.body);
 * if (!result.success) {
 *   return res.status(400).json({ errors: result.error.format() });
 * }
 */

import { validateEmail } from "@/utils/phoneValidators";
import { z } from "zod";

/**
 * Base authentication schema containing common fields used across multiple operations.
 *
 * Fields:
 * - email: Validated email with custom refine function
 * - profileImage: Optional image URL
 * - name: Minimum length of 1 character
 *
 * @remarks
 * This schema is extended by signUpSchema and editProfileSchema to add or modify fields
 * as needed for specific operations.
 */
export const authBase = z.object({
  /** Email address - must be valid email format and pass custom validateEmail refine */
  email: z.string().email("Invalid email").refine(validateEmail),
  /** Profile image URL - must be a valid string */
  profileImage: z.string(),
  /** User's full name - must be at least 1 character */
  name: z.string().min(1)
});

/**
 * Schema for user sign-up/registration requests.
 *
 * Validates all required fields for creating a new user account:
 * - name: Required, trimmed, min 1 max 100 characters
 * - email: Required, trimmed, lowercased, valid email, custom validateEmail refine
 * - username: Required, min 5 max 30 chars, alphanumeric and underscores only
 * - password: Required, minimum 8 characters
 * - confirmPassword: Required for password confirmation matching
 * - profileImage: Optional, must be a valid URL starting with http
 *
 * @remarks
 * The schema also includes a refinement to ensure password and confirmPassword match.
 */
export const loginSchema = z.object({
  /** Email address - must be valid email format and pass custom validateEmail refine */
  email: z.string().email("Invalid email").refine(validateEmail),
  /** Password - required, minimum 8 characters */
  password: z.string().min(8, "Password must be at least 8 characters")
});

/**
 * Base schema for sign-up operations (before password confirmation refinement).
 *
 * Contains all sign-up fields except the password confirmation match check.
 * The password confirmation is added via a refinement on signUpSchema.
 *
 * @remarks
 * This schema is typically not used directly - use signUpSchema which includes
 * the password confirmation refinement.
 */
export const signUpBase = z.object({
  /** User's full name - required, trimmed, min 1 max 100 characters */
  name: z.string().trim().min(1, "Name is required").max(100),
  /** Email address - required, trimmed, lowercased, valid email format */
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email")
    .refine(validateEmail, "Email not allowed"),
  /** Username - required, min 5 max 30 chars, alphanumeric and underscores only */
  username: z
    .string()
    .min(5, "Username must be at least 5 characters")
    .max(30)
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Username can only contain letters, numbers, and underscores"
    ),
  /** Password - required, minimum 8 characters */
  password: z.string().min(8, "Password must be at least 8 characters"),
  /** Password confirmation - must match the password field */
  confirmPassword: z.string(),
  /** Profile image URL - optional, must start with http if provided */
  profileImage: z.string().url().startsWith("http").optional()
});

/**
 * Final sign-up schema with password confirmation validation.
 *
 * Extends signUpBase with a refinement that ensures password and confirmPassword
 * match each other. If they don't match, an error is reported on the confirmPassword field.
 *
 * @remarks
 * This is the schema that should be used for sign-up validation in API routes.
 * The refinement path specifies where the error message appears.
 */
export const signUpSchema = signUpBase.refine(
  (d) => d.password === d.confirmPassword,
  { path: ["confirmPassword"], message: "Passwords do not match" }
);

/**
 * Schema for editing user profile.
 *
 * Extends authBase with optional fields for phone number and profile image public ID.
 *
 * @remarks
 * Phone number and profileImagePublicId are optional - only provided fields will be validated.
 */
export const editProfileSchema = authBase.extend(
  {
    /** User's phone number - optional */
    phoneNumber: z.string().optional(),
    /** Profile image public ID (Cloudinary or similar) - optional */
    profileImagePublicId: z.string().optional()
  }
);