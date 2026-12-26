import z from 'zod';
import type { Response } from 'express';
import { checkIp, checkUser, failServerResponse, IMessage, nodeLogger } from './server';
import type { RequestHeaders } from './utils/getClientIp';

export * from './helper/getErrorMessage';
// Union type derived from the array, so a new purpose is added in one place only
export const MAX_FILE_SIZE: Record<UploadPurpose, number> = {
  avatar: 2 * 1024 * 1024,
  thumbnail: 5 * 1024 * 1024,
  certificate: 5 * 1024 * 1024,
  'lecture-video': 1000 * 1024 * 1024,
  'preview-video': 1000 * 1024 * 1024,
  'lecture_preview-video': 1000 * 1024 * 1024,
};
export const PENDING_AVATAR_SUBFOLDER = 'pending-avatars';
export const PENDING_PREVIEW_VIDEO_SUBFOLDER = 'pending-preview-video';
export const PENDING_THUMBNAIL_SUBFOLDER = 'pending-thumbnail';
export const PENDING_CERTIFICATE_SUBFOLDER = 'pending-certificate';
export const PENDING_LECTURES_SUBFOLDER = 'pending-lesson-lectures';
export const PENDING_PREVIEW_LECTURES_SUBFOLDER =
  'pending-preview-lesson-lectures';

export const TOPIC_FOLDER: Record<UploadPurpose, string> = {
  avatar: 'avatar',
  thumbnail: 'course_cover_image',
  'certificate': 'course_certificate',
  'lecture-video': 'course_preview-video',
  'preview-video': 'course_preview-video',
  'lecture_preview-video': 'course_preview_lesson-video',
};
export const TOPIC_TAGS: Record<UploadPurpose, string> = {
  avatar: 'pending_avatar',
  thumbnail: 'pending_thumbnail',
  certificate: 'pending_certificate',
  'lecture-video': 'pending_lessons_lectures ',
  'preview-video': 'pending_preview_video',
  'lecture_preview-video': `course_preview_lesson-video`,
};
export const MAX_FILENAME_LENGTH = 255;
export const SESSION_TTL_SEC = 24 * 60 * 60;
export const MAX_ACTIVE_SESSIONS = 3;

export const RESOURCE_TYPE: Record<UploadPurpose, 'image' | 'video' | 'auto'> =
{
  avatar: 'image',
  thumbnail: 'image',
  certificate: 'image',
  'lecture-video': 'video',
  'preview-video': 'video',
  'lecture_preview-video': 'video',
};

export function uploadFolder(folder: string, subFolder: string): string {
  //For client
  // Read the root folder from the environment
  const root = process.env.CLOUDINARY_UPLOAD_FOLDER;
  // Fail loudly instead of producing "undefined/..."
  if (!root) throw new Error('CLOUDINARY_UPLOAD_FOLDER is not set');
  // Join root and sub-folder
  return `${root}/${folder}/${subFolder}/`;
}

// One megabyte in bytes, so sizes below read as "2 * MB"
const MB = 1024 * 1024;

// Settings shared by every image upload
const IMAGE = {
  // Cloudinary resource type
  resourceType: 'image',
  // Array instead of a comma string, so you can validate with .includes()
  allowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
} as const;

// Settings shared by every video upload
const VIDEO = {
  // Cloudinary resource type
  resourceType: 'video',
  // Allowed video extensions
  allowedFormats: ['mp4', 'mov', 'webm'],
  // All videos share the same size limit, change it here once
  maxSize: 100 * MB,
} as const;

// Settings shared by every upload that needs a logged-in session
const INSTRUCTOR_ONLY = {
  // A session must exist
  requiresAuth: true,
  // Roles allowed to upload
  allowedRoles: ['instructor', 'admin'],
} as const;

// Shape every policy must follow
export interface UploadPolicy {
  // Whether a logged-in session is needed
  requiresAuth: boolean;
  // Roles allowed, only checked when requiresAuth is true
  allowedRoles?: readonly string[];
  // Cloudinary resource type
  resourceType: 'image' | 'video';
  // Max file size in bytes
  maxSize: number;
  // Top-level Cloudinary folder
  folder: string;
  // Pending sub-folder under the topic folder
  subFolder: string;
  // Allowed file extensions
  allowedFormats: readonly string[];
  // Optional Cloudinary transformation
  transformation?: string;
  // Cloudinary tag used to find pending files later
  tags: string;
}

// THE single source of truth. `satisfies` checks the shape but keeps the exact keys
export const UPLOAD_POLICIES = {
  // Registration avatar, no session exists yet
  avatar: {
    // Image defaults
    ...IMAGE,
    allowedRoles: ['student', 'instructor', 'admin'],
    // No login yet during registration
    requiresAuth: false,
    // Only this entry needs its own size
    maxSize: 2 * MB,
    // Top-level folder
    folder: TOPIC_FOLDER['avatar'],
    // Pending sub-folder
    subFolder: PENDING_AVATAR_SUBFOLDER,
    // Resize on upload
    transformation: 'c_limit,w_512,h_512',
    // Tag for cleanup
    tags: 'pending_avatar',
  },
  // Course thumbnail
  thumbnail: {
    // Image defaults
    ...IMAGE,
    // Auth and role defaults
    ...INSTRUCTOR_ONLY,
    // Thumbnail size limit
    maxSize: 5 * MB,
    // Top-level folder
    folder: TOPIC_FOLDER['thumbnail'],
    // Fixed the "thumbnai" typo
    subFolder: PENDING_THUMBNAIL_SUBFOLDER,
    // Tag for cleanup
    tags: TOPIC_TAGS['thumbnail'],
    transformation: 'c_limit,w_1024,h_576',
  },
  // Course Certificate
  certificate: {
    // Image defaults
    ...IMAGE,
    requiresAuth: false,
    // Thumbnail size limit
    maxSize: 5 * MB,
    // Top-level folder
    folder: TOPIC_FOLDER['certificate'],
    // Fixed the "thumbnai" typo
    subFolder: PENDING_CERTIFICATE_SUBFOLDER,
    // Tag for cleanup
    tags: TOPIC_TAGS['certificate'],
    transformation: 'c_limit,w_1024,h_576',
  },
  // Course preview video
  'preview-video': {
    // Video defaults, including size
    ...VIDEO,
    // Auth and role defaults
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
    // Video defaults, including size
    ...VIDEO,
    // Auth and role defaults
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
    // Video defaults, including size
    ...VIDEO,
    // Auth and role defaults
    ...INSTRUCTOR_ONLY,
    // Top-level folder
    folder: TOPIC_FOLDER['lecture_preview-video'],
    // Own sub-folder, it was a copy of the lecture one before
    subFolder: PENDING_PREVIEW_LECTURES_SUBFOLDER,
    // Tag for cleanup
    tags: TOPIC_TAGS['lecture_preview-video'],
    transformation: 'c_limit,w_1024,h_576',
  },
} as const satisfies Record<string, UploadPolicy>;

// Union type comes from the object keys, add a purpose once and it appears everywhere
export type UploadPurpose =
  | 'avatar'
  | 'thumbnail'
  | 'certificate'
  | 'lecture-video'
  | 'preview-video'
  | 'lecture_preview-video';
// Array of purposes, for runtime validation of user input
export const UPLOAD_PURPOSES = Object.keys(UPLOAD_POLICIES) as UploadPurpose[];

// Lookup helper that returns the wide UploadPolicy type
export const getPolicy = (purpose: UploadPurpose): UploadPolicy =>
  UPLOAD_POLICIES[purpose];

export const USER_ROLE: Record<string, string> = {
  ADMIN: 'admin',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
};

export function toSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '-'); ////turns web development to web-development
}

export function uploadTargetPublicId(folder: string, id: string): string {
  return uploadFolder(folder, id).replace(/\/$/, '');
}

// A file to delete: Cloudinary needs the id AND the type
export interface AssetRef {
  // Cloudinary public id, no extension
  publicId: string;
  // Images and videos live in separate namespaces
  resourceType: 'image' | 'video';
}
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
export type AssetKind = "image" | "video";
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
export let moved: Map<string, IMovedAsset> = new Map();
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
export const isPendingId = (
  publicId: string | undefined,
  prefix: string
): publicId is string => !!publicId && publicId.startsWith(prefix);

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
  // Burst limit: messages allowed per window
  BURST_MAX: 5,
  // Burst limit window in seconds
  BURST_WINDOW_SEC: 10,
  // Hours the instructor has to reply before auto-refund
  REPLY_SLA_HOURS: 48,
  // Days a thread stays open after the first instructor reply
  ACTIVE_DAYS: 7,
} as const

export const objectId = z.string().regex(/^[a-f\d]{24}$/i);
type RateLimitConfig = {
  namespace: string;
  max: number;
  windowSec: number;
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterSec: number;
  ip?: string;
  userId?: string;
};

//For express servers
function createRateLimitEnforcerServer<TContext>(
  check: (
    context: TContext,
    config: RateLimitConfig,
  ) => Promise<RateLimitResult>,
  getIdentity: (
    context: TContext,
    result: RateLimitResult,
  ) => string,
) {
  return async (
    context: TContext,
    response: Response,
    config: RateLimitConfig,
  ) => {
    const result = await check(context, config);
    if (result.allowed) return null;

    nodeLogger.warn('Rate limit exceeded', {
      identity: getIdentity(context, result),
      namespace: config.namespace,
    });

    return failServerResponse(response, { message: 'Too many attempts' }, 429, 'Too many requests', {
      'Retry-After': String(result.retryAfterSec),
    });
  };
}

export const enforceIpRateLimitServer = createRateLimitEnforcerServer<{
  headers: RequestHeaders;
}>(
  (request, config) =>
    checkIp(request, config.namespace, config.max, config.windowSec),
  (_request, result) => result.ip ?? 'unknown',
);

export const enforceUserRateLimitServer = createRateLimitEnforcerServer<string>(
  (userId, config) =>
    checkUser(userId, config.namespace, config.max, config.windowSec),
  (userId) => userId,
);
export function getParticipantRole(
  userId: string,
  message: Pick<IMessage, 'student' | 'instructor'>,
): ParticipantRole | null {
  if (String(message.student).toLowerCase() === userId.toLowerCase()) return 'student';
  if (String(message.instructor).toLowerCase() === userId.toLowerCase()) return 'instructor';
  return null;
}

export type ParticipantRole = 'student' | 'instructor';
export function getMessageVisibilityFilter(role: ParticipantRole) {
  return role === 'student'
    ? { isDeletedByStudent: { $ne: true } }
    : { isDeletedByInstructor: { $ne: true } };
}