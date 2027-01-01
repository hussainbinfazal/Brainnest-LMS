import z from 'zod';
import type { Response } from 'express';
import { checkIp, checkUser, failServerResponse, IMessage, nodeLogger } from './server';
import type { RequestHeaders } from './utils/getClientIp';
import { getErrorMessage } from './helper/getErrorMessage';

/**
 * Exports all shared utilities, types, models, and configurations for the monorepo.
 *
 * This is the main entry point for `@repo/shared` - import from here:
 * ```typescript
 * import { UserModel, WalletModel } from '@repo/shared';
 * import { validatePayment } from '@repo/payment';
 * ```
 */

export { getErrorMessage };

// Union type derived from the array, so a new purpose is added in one place only
/**
 * Maximum file sizes per upload purpose, in bytes.
 * Defines size limits for different file types uploaded to Cloudinary.
 */
export const MAX_FILE_SIZE: Record<UploadPurpose, number> = {
  avatar: 2 * 1024 * 1024,
  thumbnail: 5 * 1024 * 1024,
  certificate: 5 * 1024 * 1024,
  'lecture-video': 1000 * 1024 * 1024,
  'preview-video': 1000 * 1024 * 1024,
  'lecture_preview-video': 1000 * 1024 * 1024,
};
/**
 * Folder name for pending avatars awaiting processing.
 */
export const PENDING_AVATAR_SUBFOLDER = 'pending-avatars';
/**
 * Folder name for pending preview videos awaiting processing.
 */
export const PENDING_PREVIEW_VIDEO_SUBFOLDER = 'pending-preview-video';
/**
 * Folder name for pending thumbnails awaiting processing.
 */
export const PENDING_THUMBNAIL_SUBFOLDER = 'pending-thumbnail';
/**
 * Folder name for pending certificates awaiting processing.
 */
export const PENDING_CERTIFICATE_SUBFOLDER = 'pending-certificate';
/**
 * Folder name for pending lesson lectures awaiting processing.
 */
export const PENDING_LECTURES_SUBFOLDER = 'pending-lesson-lectures';
/**
 * Folder name for pending preview lesson videos awaiting processing.
 */
export const PENDING_PREVIEW_LECTURES_SUBFOLDER =
  'pending-preview-lesson-lectures';

/**
 * Maps upload purposes to their Cloudinary folder paths.
 * Used to determine where files should be stored in Cloudinary.
 */
export const TOPIC_FOLDER: Record<UploadPurpose, string> = {
  avatar: 'avatar',
  thumbnail: 'course_cover_image',
  certificate: 'course_certificate',
  'lecture-video': 'course_preview-video',
  'preview-video': 'course_preview-video',
  'lecture_preview-video': 'course_preview_lesson-video',
};
/**
 * Maps upload purposes to their Cloudinary tag names for pending file tracking.
 */
export const TOPIC_TAGS: Record<UploadPurpose, string> = {
  avatar: 'pending_avatar',
  thumbnail: 'pending_thumbnail',
  certificate: 'pending_certificate',
  'lecture-video': 'pending_lessons_lectures ',
  'preview-video': 'pending_preview_video',
  'lecture_preview-video': `course_preview_lesson-video`,
};

/**
 * Maximum allowed filename length in characters.
 * Cloudinary and many systems enforce this limit.
 */
export const MAX_FILENAME_LENGTH = 255;

/**
 * Session TTL (Time To Live) in seconds.
 * Default: 24 hours = 86400 seconds.
 */
export const SESSION_TTL_SEC = 24 * 60 * 60;
/**
 * Maximum number of active sessions allowed concurrently.
 */
export const MAX_ACTIVE_SESSIONS = 3;

/**
 * Maps upload purposes to their Cloudinary resource types.
 * Determines whether a file is treated as an image or video.
 */
export const RESOURCE_TYPE: Record<UploadPurpose, 'image' | 'video' | 'auto'> =
{
  avatar: 'image',
  thumbnail: 'image',
  certificate: 'image',
  'lecture-video': 'video',
  'preview-video': 'video',
  'lecture_preview-video': 'video',
};

/**
 * Upload policies define the access controls and constraints for each file type.
 * Each policy specifies: auth requirements, allowed roles, resource type,
 * max file size, Cloudinary folder, pending sub-folder, allowed formats,
 * and optional transformations.
 *
 * The single source of truth for all upload configurations.
 * `satisfies` checks the shape but keeps the exact keys.
 */
export const UPLOAD_POLICIES = {
  // Registration avatar, no session exists yet
  avatar: {
    // Image defaults from the IMAGE constant
    ...IMAGE,
    // Avatars are open during registration (no login required)
    allowedRoles: ['student', 'instructor', 'admin'],
    // No login yet during registration
    requiresAuth: false,
    // Only this entry needs its own size
    maxSize: 2 * MB,
    // Top-level folder
    folder: TOPIC_FOLDER['avatar'],
    // Pending sub-folder
    subFolder: PENDING_AVATAR_SUBFOLDER,
    // Tag for cleanup/rollback
    tags: 'pending_avatar',
  },
  // Course thumbnail
  thumbnail: {
    // Image defaults from the IMAGE constant
    ...IMAGE,
    // Auth and role defaults - instructor or admin only
    ...INSTRUCTOR_ONLY,
    // Thumbnail size limit
    maxSize: 5 * MB,
    // Top-level folder
    folder: TOPIC_FOLDER['thumbnail'],
    // Fixed the "thumbnai" typo in subFolder naming
    subFolder: PENDING_THUMBNAIL_SUBFOLDER,
    // Tag for cleanup
    tags: TOPIC_TAGS['thumbnail'],
    transformation: 'c_limit,w_1024,h_576',
  },
  // Course Certificate
  certificate: {
    // Image defaults from the IMAGE constant
    ...IMAGE,
    // Certificates are open (no auth required for generation)
    requiresAuth: false,
    // Thumbnail size limit
    maxSize: 5 * MB,
    // Top-level folder
    folder: TOPIC_FOLDER['certificate'],
    // Fixed the "thumbnai" typo in subFolder naming
    subFolder: PENDING_CERTIFICATE_SUBFOLDER,
    // Tag for cleanup
    tags: TOPIC_TAGS['certificate'],
    transformation: 'c_limit,w_1024,h_576',
  },
  // Course preview video
  'preview-video': {
    // Video defaults, including size limit
    ...VIDEO,
    // Auth and role defaults - instructor or admin only
    ...INSTRUCTOR_ONLY,
    // Top-level folder
    folder: TOPIC_FOLDER['preview-video'],
    // Pending sub-folder
    subFolder: PENDING_PREVIEW_VIDEO_SUBFOLDER,
    // Tag for cleanup
    tags: TOPIC_TAGS['preview-video'],
    transformation: 'c_limit,w_1024,h_576',
  },
  // Lecture video
  'lecture-video': {
    // Video defaults, including size limit
    ...VIDEO,
    // Auth and role defaults - instructor or admin only
    ...INSTRUCTOR_ONLY,
    // Top-level folder
    folder: TOPIC_FOLDER['lecture-video'],
    // Pending sub-folder
    subFolder: PENDING_LECTURES_SUBFOLDER,
    // Tag for cleanup
    tags: TOPIC_TAGS['lecture-video'],
    transformation: 'c_limit,w_1024,h_576',
  },
  // Lecture preview video
  'lecture_preview-video': {
    // Video defaults, including size limit
    ...VIDEO,
    // Auth and role defaults - instructor or admin only
    ...INSTRUCTOR_ONLY,
    // Own sub-folder, it was a copy of the lecture one before
    subFolder: PENDING_PREVIEW_LECTURES_SUBFOLDER,
    // Tag for cleanup
    tags: TOPIC_TAGS['lecture_preview-video'],
    transformation: 'c_limit,w_1024,h_576',
  },
} as const satisfies Record<string, UploadPolicy>;

/**
 * Union type derived from the UPLOAD_POLICIES object keys.
 * Lists all valid upload purposes that can be used throughout the codebase.
 */
export type UploadPurpose =
  | 'avatar'
  | 'thumbnail'
  | 'certificate'
  | 'lecture-video'
  | 'preview-video'
  | 'lecture_preview-video';
// Array of purposes, for runtime validation of user input
/**
 * List of all valid upload purposes, derived from UPLOAD_POLICIES keys.
 * Used for runtime validation and iteration over all upload types.
 */
export const UPLOAD_PURPOSES = Object.keys(UPLOAD_POLICIES) as UploadPurpose[];

/**
 * Lookup helper that returns the UploadPolicy for a given purpose.
 * @param purpose The upload purpose (e.g., 'avatar', 'thumbnail')
 * @returns The UploadPolicy configuration for the given purpose
 */
export const getPolicy = (purpose: UploadPurpose): UploadPolicy =>
  UPLOAD_POLICIES[purpose];


/**
 * User role constants for the application.
 */
export const USER_ROLE: Record<string, string> = {
  ADMIN: 'admin',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
};

/**
 * Converts a name to a URL-friendly slug.
 * - Trims whitespace
 * - Lowercases all characters
 * - Replaces spaces and repeated whitespace with single hyphens
 * @param name The string to convert to a slug
 * @returns A URL-friendly slug version of the input
 *
 * @example
 * toSlug("Web Development") // "web-development"
 * toSlug("  Hello   World  ") // "hello-world"
 */
export function toSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-'); ////turns web development to web-development
}

/**
 * Constructs a Cloudinary public ID for a uploaded asset.
 * Combines the folder path with the asset ID, removing trailing slashes.
 * @param folder The Cloudinary folder name
 * @param id The asset identifier (typically a database ID)
 * @returns The full public ID path without trailing slash
 *
 * @example
 * uploadTargetPublicId('avatars', 'user123') // "pending-avatars/user123"
 */
export function uploadTargetPublicId(folder: string, id: string): string {
  return uploadFolder(folder, id).replace(/\/$/, '');
}

/**
 * Reference to a Cloudinary asset - contains the public ID and resource type.
 * Used for looking up, transforming, or deleting assets.
 */
export interface AssetRef {
  // Cloudinary public id, no extension
  publicId: string;
  // Images and videos live in separate namespaces
  resourceType: 'image' | 'video';
}

/**
 * Tracker for assets that have been moved between pending and final locations.
 * Used during rollback operations to reverse Cloudinary moves.
 *
 * @deprecated Use asset management utilities instead of this global map
 */
export let moved: Map<string, IMovedAsset> = new Map();

/**
 * Gets the URL of a previously moved asset.
 * Looks up the asset in the moved tracker map.
 * @param pendingId The pending ID to look up
 * @returns The final HTTPS URL of the moved asset
 * @throws Error if no moved asset found for the given ID
 *
 * @example
 * urlOf('pending_abc123') // "https://res.cloudinary.com/..."
 */
export const urlOf = (pendingId: string): string => {
  // Get the entry from the move results
  const asset = moved.get(pendingId);
  // Fail loudly with the id, instead of a vague TypeError
  if (!asset) {
    throw new Error(`No moved asset for ${pendingId}`);
  }
  // Return the final HTTPS URL
  return asset.url;
};

/**
 * Checks if a Cloudinary public ID is a pending (not yet finalized) asset.
 * @param publicId The Cloudinary public ID to check
 * @param prefix The prefix that identifies pending assets (e.g., "pending-avatars")
 * @returns True if the publicId starts with the given prefix and exists
 *
 * @example
 * isPendingId('pending-avatars/user123', 'pending-avatars') // true
 * isPendingId('course_certificate/abc', 'pending-avatars') // false
 */
export const isPendingId = (
  publicId: string | undefined,
  prefix: string
): publicId is string => !!publicId && publicId.startsWith(prefix);

/**
 * Configuration for AI doubt/throttling per user per course.
 *
 * @deprecated These config values should be moved to a dedicated config file
 */
export const DOUBT_CONFIG = {
  // Free AI messages allowed per user per course per day
  AI_DAILY_LIMIT: 5,
  // Max student messages inside one paid thread
  MAX_STUDENT_MSGS: 10,
  // Max student messages in a row without an instructor reply
  MAX_UNANSWERED: 3,
  // Max characters in one message
  MAX_MSG_LENGTH: 1000,
  // Max unresolved paid threads per student per course
  MAX_OPEN_THREADS: 3,
  // Burst limit: messages allowed per time window
  BURST_MAX: 5,
  // Burst limit window in seconds
  BURST_WINDOW_SEC: 10,
  // Hours the instructor has to reply before auto-refund
  REPLY_SLA_HOURS: 48,
  // Days a thread stays open after the first instructor reply
  ACTIVE_DAYS: 7,
} as const;

/**
 * Gets an UploadPolicy by its purpose name.
 * @param purpose The upload purpose to get policy for
 * @returns The UploadPolicy configuration
 */
export const getUploadPolicy = (purpose: UploadPurpose): UploadPolicy =>
  getPolicy(purpose);

/**
 * Creates an MP3 URL from a Cloudinary video URL.
 * Replaces the upload path and converts the file extension to .mp3.
 * @param videoUrl The Cloudinary video URL
 * @returns The MP3 delivery URL
 *
 * @example
 * createMp3Url("https://res.cloudinary.com/demo/upload/v1/file.mp4")
 *   // "https://res.cloudinary.com/demo/upload/f_mp3/file.mp3"
 */
export const toMp3Url = (videoUrl: string): string =>
  // Start from the final video URL
  videoUrl
    // Ask Cloudinary to deliver the audio format (handles URLs with no extension)
    .replace('/upload/', '/upload/f_mp3/')
    // Also make the extension match, so the stored URL reads as an mp3
    .replace(/\.[^/.]+$/, '.mp3');
export const createMp3UrlFromId = (
  pendingId: string,
  cloudName: string,
): string =>
  // Start from the final video URL
  `${process.env.CLOUDINARY_CLIENT_URL}/${cloudName}/${process.env.CLOUDINARY_MP3_PATH}/${pendingId}.${process.env.CLOUDINARY_MP3_EXTENSION}`;

/**
 * Asset kind type for distinguishing between images and videos.
 */
export type AssetKind = "image" | "video";

/**
 * Tracks assets that have been moved from pending to final locations.
 * Used for rollback operations - maps pending IDs to their final asset info.
 *
 * @internal - Internal state, do not modify directly without understanding the rollback system
 */
export interface IMovedAsset {
  //original pending pubilc_id (used as the look up key)
  from: string;
  //New public_id
  to: string;
  //Resource type, needed to move it back on rollback
  kind: AssetKind;
  ///HTTPS URL to store in MongoDB
  url: string;
  // Tag that was removed, so rollback can put it back
  tag: string;
}

/**
 * Reconciles moved assets - this function appears to be incomplete/placeholder.
 * May need implementation for asset tracking rollback.
 */
export const reconcileMovedAssets = (): void => {
  // TODO: Implement asset reconciliation logic
};


export const paramsPositiveInt = (value: unknown, fallback: number): number => {
  const parsed = typeof value === "string" ? Number.parseInt(value, 10) : NaN;
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
};