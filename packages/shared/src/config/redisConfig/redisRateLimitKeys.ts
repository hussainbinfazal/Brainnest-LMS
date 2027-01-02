import { id } from 'zod/v4/locales';

/**
 * Rate limit key configurations for Redis-based rate limiting.
 * Each key defines a namespace, identifier type, max requests, window duration, and metadata.
 *
 * Key format in Redis: `{namespace}:{identifier}` where identifier is either IP address or userId.
 * All configs use `as const` for type inference and immutability.
 */

// ============================================================================
// AUTHENTICATION & VERIFICATION
// ============================================================================

export const SEND_CODE_EMAIL_IP_KEY = {
  namespace: 'limit-otp-send:ip',
  id: 'ip',
  max: 5,
  windowSec: 15 * 60, // 900 — matches the cost of a real email send
  description: 'Rate limit IPs on the send-email-OTP route',
  usedIn: ['User Verification'],
} as const;

export const OTP_VERIFY_EMAIL_IP_KEY = {
  namespace: 'limit-otp-verify-email:ip',
  id: 'ip',
  max: 30,
  windowSec: 15 * 60, // consistent window with send, easier to reason about
  description: 'Rate limit IPs on the verify-email-OTP route',
  usedIn: ['User Verification'],
} as const;

export const REGISTER_IP_KEY = {
  namespace: 'limit-register:ip',
  id: 'ip',
  max: 30,
  windowSec: 15 * 60,
  description: 'Backstop against anonymous spam of new register request from one IP',
  usedIn: ['Register Rate Limiting'],
} as const;

export const VERIFY_EMAIL_IP_KEY = {
  namespace: 'limit-verify-email:ip',
  id: 'ip',
  max: 20,
  windowSec: 15 * 60,
  description: 'Rate limits verify email attempt by particular IP',
  usedIn: ['Verify Email API'],
} as const;

export const VERIFY_EMAIL_USER_KEY = {
  namespace: 'limit-verify-email:user',
  id: 'user',
  max: 20,
  windowSec: 15 * 60,
  description: 'Rate limits verify email attempt by particular user',
  usedIn: ['Verify Email API'],
} as const;

export const FORGET_PASSWORD_IP_KEY = {
  namespace: 'limit-reset-password:ip',
  id: 'user',
  max: 300,
  windowSec: 15 * 60,
  description: 'Guards reset email attempts against brute-forcing from a given IP',
  usedIn: ['Authentication'],
} as const;

export const RESET_PASSWORD_IP_KEY = {
  namespace: 'limit-reset-password:ip',
  id: 'user',
  max: 300,
  windowSec: 15 * 60,
  description: 'Guards reset email attempts against brute-forcing from a given IP',
  usedIn: ['Authentication'],
} as const;

export const RESET_PASSWORD_USER_KEY = {
  namespace: 'limit-reset-email:user',
  id: 'user',
  max: 300,
  windowSec: 15 * 60,
  description: 'Guards reset email attempts against brute-forcing from a given USER',
  usedIn: ['Authentication'],
} as const;

export const VERIFY_RESET_EMAIL_IP_KEY = {
  namespace: 'limit-reset-verify-email:user',
  id: 'user',
  max: 300,
  windowSec: 15 * 60,
  description: 'Guards reset email verification attempts against brute-forcing from a given USER',
  usedIn: ['Authentication'],
} as const;

export const VERIFY_RESET_EMAIL_USER_KEY = {
  namespace: 'limit-reset-verify-email:user',
  id: 'user',
  max: 300,
  windowSec: 15 * 60,
  description: 'Guards reset email verification attempts against brute-forcing from a given USER',
  usedIn: ['Authentication'],
} as const;

export const CHANGE_PASSWORD_IP_KEY = {
  namespace: 'limit-change-password:ip',
  id: 'ip',
  max: 10,
  windowSec: 15 * 60,
  description: 'Rate limits authenticated password changes by IP',
  usedIn: ['Authentication'],
} as const;

export const UPDATE_PROFILE_IP_KEY = {
  namespace: 'limit-update-profile:ip',
  id: 'ip',
  max: 300,
  windowSec: 60,
  description: 'Guards update profile attempts against brute-forcing from a given IP',
  usedIn: ['Authentication'],
} as const;

export const UPDATE_PROFILE_USER_KEY = {
  namespace: 'limit-update-profile:user',
  id: 'userId',
  max: 300,
  windowSec: 60,
  description: 'Guards update profile attempts against brute-forcing from a given user',
  usedIn: ['Authentication'],
} as const;

export const FETCH_PROFILE_IP_KEY = {
  namespace: 'limit-fetch-profile:ip',
  id: 'ip',
  max: 300,
  windowSec: 60,
  description: 'Guards fetch profile attempts against brute-forcing from a given IP',
  usedIn: ['Authentication'],
} as const;

export const FETCH_PROFILE_USER_KEY = {
  namespace: 'limit-fetch-profile:user',
  id: 'userId',
  max: 300,
  windowSec: 60,
  description: 'Guards fetch profile attempts against brute-forcing from a given user',
  usedIn: ['Authentication'],
} as const;

// ============================================================================
// INTERNAL / WORKER ROUTES
// ============================================================================

export const INTERNAL_AUTH_IP_KEY = {
  namespace: 'limit-internal-auth:ip',
  id: 'ip',
  max: 300, // generous ceiling for legitimate service-to-service traffic
  windowSec: 5 * 60,
  description: 'Guards worker routes against secret brute-forcing from a given IP',
  usedIn: ['Authentication'],
} as const;

export const INTERNAL_AUTH_CHAT_IP_KEY = {
  namespace: 'limit-internal-auth-chat:ip',
  id: 'ip',
  max: 300,
  windowSec: 5 * 60,
  description: 'Guards chat routes against secret brute-forcing from a given IP',
  usedIn: ['Chat'],
} as const;

export const WORKER_ENQUEUE_TRANSCRIBE = {
  namespace: 'limit-worker-enqueue-transcribe',
  id: 'ip',
  max: 30,
  windowSec: 15 * 60, // Protects expensive transcription work
  description: 'Rate limits transcription job enqueue requests by client IP',
  usedIn: ['Worker Transcription API'],
} as const;

export const WORKER_ENQUEUE_TRANSCRIPT = {
  namespace: 'limit-worker-enqueue-transcript',
  id: 'ip',
  max: 30,
  windowSec: 15 * 60, // Protects expensive transcription work
  description: 'Rate limits transcript job enqueue requests by client IP',
  usedIn: ['Worker Transcript API'],
} as const;

export const WORKER_SETTLE_PAYMENT = {
  namespace: 'limit-worker-settle-payment',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits worker payment settlement requests by client IP',
  usedIn: ['Worker Payment Settlement API'],
} as const;

export const WORKER_SYNC_USER_COURSE_LIKE = {
  namespace: 'limit-worker-sync-likes',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits worker course-like synchronization by client IP',
  usedIn: ['Worker Like Synchronization API'],
} as const;

// ============================================================================
// AI CHAT ROUTES
// ============================================================================

export const AI_CHAT_MESSAGE_IP_KEY = {
  namespace: 'limit-ai-chat-message:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits AI chat message requests by client IP',
  usedIn: ['AI Chat API'],
} as const;

export const AI_CHAT_MESSAGE_USER_KEY = {
  namespace: 'limit-ai-chat-message:user',
  id: 'user',
  max: 50,
  windowSec: 60,
  description: 'Rate limits AI chat message requests by userId',
  usedIn: ['AI Chat API'],
} as const;

export const CRON_RECONCILE_IP_KEY = {
  namespace: 'limit-cron-reconcile:ip',
  id: 'ip',
  max: 5,
  windowSec: 60,
  description: 'Rate limits payment reconciliation cron requests by client IP',
  usedIn: ['Payment Reconciliation Cron API'],
} as const;

// ============================================================================
// GLOBAL RATE LIMITING
// ============================================================================

export const GLOBAL_IP_KEY = {
  namespace: 'limit-global:ip',
  id: 'ip',
  max: 100,
  windowSec: 60,
  description: 'Guard API routes against brute-forcing from a given IP',
  usedIn: ['Global Rate Limiting'],
} as const;

// ============================================================================
// USER PROFILE & COURSES
// ============================================================================

export const USER_PROFILE_IP_KEY = {
  namespace: 'limit-user-profile:ip',
  id: 'ip',
  max: 120,
  windowSec: 60,
  description: 'Rate limits authenticated user profile reads by client IP',
  usedIn: ['User Profile API'],
} as const;

export const USER_PASSWORD_RESET_IP_KEY = {
  namespace: 'limit-user-password-reset:ip',
  id: 'ip',
  max: 10,
  windowSec: 15 * 60,
  description: 'Rate limits password reset email requests by client IP',
  usedIn: ['User Password Reset API'],
} as const;

export const USER_COURSE_DETAIL_IP_KEY = {
  namespace: 'limit-user-course-detail:ip',
  id: 'ip',
  max: 120,
  windowSec: 60,
  description: 'Rate limits user course detail reads by client IP',
  usedIn: ['User Course Detail API'],
} as const;

export const USER_COURSE_LIST_IP_KEY = {
  namespace: 'limit-user-course-list:ip',
  id: 'ip',
  max: 120,
  windowSec: 60,
  description: 'Rate limits user course list reads by client IP',
  usedIn: ['User Course List API'],
} as const;

export const USER_COURSE_BATCH_IP_KEY = {
  namespace: 'limit-user-course-batch:ip',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits batched user course lookups by client IP',
  usedIn: ['User Course Batch API'],
} as const;

export const ENROLLED_USER_COURSES_IP_KEY = {
  namespace: 'limit-user-enrolled-courses:ip',
  id: 'ip',
  max: 100,
  windowSec: 60,
  description: 'Guard API routes against brute-forcing from a given IP',
  usedIn: ['User Enrolled Courses API Route'],
} as const;

// ============================================================================
// PROGRESS TRACKING
// ============================================================================

export const PROGRESS_LESSON_IP_KEY = {
  namespace: 'limit-progress-lesson:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits lesson progress generation and updates by client IP',
  usedIn: ['Lesson Progress API'],
} as const;

export const PROGRESS_COURSE_IP_KEY = {
  namespace: 'limit-progress-course:ip',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits course progress reads by client IP',
  usedIn: ['Course Progress API'],
} as const;

export const PROGRESS_COMPLETE_IP_KEY = {
  namespace: 'limit-progress-complete:ip',
  id: 'ip',
  max: 20,
  windowSec: 5 * 60,
  description: 'Rate limits lesson completion and certificate job requests by client IP',
  usedIn: ['Lesson Completion API'],
} as const;

// ============================================================================
// COURSE LIKES
// ============================================================================

export const COURSE_LIKED_IP_KEY = {
  namespace: 'limit-course-liked:ip',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits liked course list reads by client IP',
  usedIn: ['Liked Course API'],
} as const;

export const COURSE_LIKE_IP_KEY = {
  namespace: 'limit-course-like:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits course like and unlike operations by client IP',
  usedIn: ['Course Like API'],
} as const;

export const COURSE_LIKES_LIST_IP_KEY = {
  namespace: 'limit-course-likes-list:ip',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits liked course search and list reads by client IP',
  usedIn: ['Course Likes List API'],
} as const;

// ============================================================================
// CART & ORDERS
// ============================================================================

export const CART_IP_KEY = {
  namespace: 'limit-cart:ip',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits cart reads and course mutations by client IP',
  usedIn: ['Cart API'],
} as const;

export const CART_COURSE_IP_KEY = {
  namespace: 'limit-cart-course:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits adding and removing courses from carts by client IP',
  usedIn: ['Cart Course API'],
} as const;

export const ORDER_CREATE_CART_IP_KEY = {
  namespace: 'limit-order-create-cart:ip',
  id: 'ip',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits cart order creation by client IP',
  usedIn: ['Cart Order API'],
} as const;

export const ORDER_UPDATE_IP_KEY = {
  namespace: 'limit-order-update:ip',
  id: 'ip',
  max: 20,
  windowSec: 5 * 60,
  description: 'Rate limits order status update requests by client IP',
  usedIn: ['Order Update API'],
} as const;

export const PAYMENT_STATUS_IP_KEY = {
  namespace: 'limit-order-status:ip',
  id: 'ip',
  max: 100,
  windowSec: 60,
  description: 'Rate limits order status requests by client IP',
  usedIn: ['Order Status API'],
} as const;

export const PAYMENT_STATUS_USER_KEY = {
  namespace: 'limit-order-status:user',
  id: 'user',
  max: 100,
  windowSec: 60,
  description: 'Rate limits order status requests by client userId',
  usedIn: ['Order Status API'],
} as const;

// ============================================================================
// PAYMENTS
// ============================================================================

export const INIT_PAYMENT_IP_KEY = {
  namespace: 'limit-init-payment:ip',
  id: 'ip',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits initiate payment attempt by client IP',
  usedIn: ['Initiate Payment API'],
} as const;

export const INIT_PAYMENT_USER_KEY = {
  namespace: 'limit-init-payment:user',
  id: 'user',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits initiate payment attempt by userId',
  usedIn: ['Initiate Payment API'],
} as const;

export const VERIFY_PAYMENT_IP_KEY = {
  namespace: 'limit-verify-payment:ip',
  id: 'ip',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits verify payment attempt by client IP',
  usedIn: ['Verify Payment API'],
} as const;

export const VERIFY_PAYMENT_USER_KEY = {
  namespace: 'limit-verify-payment:user',
  id: 'user',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits verify payment attempt by userId',
  usedIn: ['Verify Payment API'],
} as const;

export const INIT_CREDITS_PAYMENT_IP_KEY = {
  namespace: 'limit-init-credits-payment:ip',
  id: 'ip',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits initiate payment attempt to buy credits by client IP',
  usedIn: ['Initiate Credits Payment API'],
} as const;

export const INIT_CREDITS_PAYMENT_USER_KEY = {
  namespace: 'limit-init-credits-payment:user',
  id: 'user',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits initiate payment attempt to buy credits by userId',
  usedIn: ['Initiate Credits Payment API'],
} as const;

export const VERIFY_CREDITS_PAYMENT_IP_KEY = {
  namespace: 'limit-verify-credits-payment:ip',
  id: 'ip',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits verify credits payment attempt by client IP',
  usedIn: ['Verify Credits Payment API'],
} as const;

export const VERIFY_CREDITS_PAYMENT_USER_KEY = {
  namespace: 'limit-verify-credits-payment:user',
  id: 'user',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits verify credits payment attempt by userId',
  usedIn: ['Verify Credits Payment API'],
} as const;
export const GET_CREDIT_TRANSACTION_IP_KEY = {
  namespace: 'limit-get-credits-transaction:ip',
  id: 'ip',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits get credit transaction attempt by client IP',
  usedIn: ['Verify Credits Payment API'],
} as const;

export const GET_CREDIT_TRANSACTION_USER_KEY = {
  namespace: 'limit-get-credits-transaction:user',
  id: 'user',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits get credit transaction attempt by userId',
  usedIn: ['Verify Credits Payment API'],
} as const;

// ============================================================================
// UPLOADS (Cloudinary)
// ============================================================================

export const UPLOAD_INIT_IP_KEY = {
  namespace: 'limit-upload-init:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Backstop against anonymous spam of upload session creation from one IP',
  usedIn: ['Upload Init Rate Limiting'],
} as const;

export const UPLOAD_INIT_USER_KEY = {
  namespace: 'limit-upload-init:user',
  id: 'userId',
  max: 15,
  windowSec: 60,
  description: 'Limits Cloudinary upload init requests per authenticated user',
  usedIn: ['Upload Init User Rate Limiting'],
} as const;

export const UPLOAD_SIGN_IP_KEY = {
  namespace: 'limit-upload-sign:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Backstop against anonymous spam of upload signature generation from one IP',
  usedIn: ['Upload Signature Rate Limiting'],
} as const;

export const UPLOAD_SIGN_USER_KEY = {
  namespace: 'limit-upload-sign:user',
  id: 'userId',
  max: 15,
  windowSec: 60,
  description: 'Limits Cloudinary signature requests per authenticated user',
  usedIn: ['Upload Signature User Rate Limiting'],
} as const;

export const UPLOAD_COMPLETE_IP_KEY = {
  namespace: 'limit-upload-complete:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Backstop against anonymous spam of upload session completion from one IP',
  usedIn: ['Upload Complete Rate Limiting'],
} as const;

export const UPLOAD_COMPLETE_USER_KEY = {
  namespace: 'limit-upload-complete:user',
  id: 'userId',
  max: 15,
  windowSec: 60,
  description: 'Limits Cloudinary upload completion requests per authenticated user',
  usedIn: ['Upload Complete User Rate Limiting'],
} as const;

// Anonymous uploads (avatar, thumbnails, video) - stricter limits
export const AVATAR_SIGN_IP_KEY = {
  namespace: 'limit-upload-avatar:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Backstop against anonymous spam of avatar upload from one IP',
  usedIn: ['Upload Avatar Rate Limiting'],
} as const;

export const THUMBNAILS_SIGN_IP_KEY = {
  namespace: 'limit-upload-thumbnails:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Backstop against anonymous spam of thumbnail upload from one IP',
  usedIn: ['Upload Thumbnail Rate Limiting'],
} as const;

export const VIDEO_SIGN_IP_KEY = {
  namespace: 'limit-upload-video:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Backstop against anonymous spam of video upload from one IP',
  usedIn: ['Upload Video Rate Limiting'],
} as const;

// ============================================================================
// INSTRUCTOR / ADMIN ROUTES
// ============================================================================

export const UPDATE_TO_INSTRUCTOR_IP_KEY = {
  namespace: 'limit-update-to-instructor:ip',
  id: 'ip',
  max: 30,
  windowSec: 15 * 60,
  description: 'Backstop against anonymous spam of update-to-instructor from one IP',
  usedIn: ['Update to Instructor Rate Limiting'],
} as const;

export const UPDATE_TO_INSTRUCTOR_USER_KEY = {
  namespace: 'limit-update-to-instructor:user',
  id: 'userId',
  max: 30,
  windowSec: 15 * 60,
  description: 'Backstop against spam of update-to-instructor from same user',
  usedIn: ['Update to Instructor Rate Limiting'],
} as const;

export const ADMIN_COUPON_IP_KEY = {
  namespace: 'limit-admin-coupon:ip',
  id: 'ip',
  max: 5,
  windowSec: 60,
  description: 'Rate limits administrative coupon reads and mutations by client IP',
  usedIn: ['Admin Coupon API'],
} as const;

export const ADMIN_COURSE_CREATE_IP_KEY = {
  namespace: 'limit-admin-course-create:ip',
  id: 'ip',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits instructor course creation by client IP',
  usedIn: ['Admin Course Create API'],
} as const;

export const ADMIN_COURSE_CREATE_USER_KEY = {
  namespace: 'limit-admin-course-create:user',
  id: 'userId',
  max: 10,
  windowSec: 5 * 60,
  description: 'Rate limits instructor course creation by userId',
  usedIn: ['Admin Course Create API'],
} as const;

export const ADMIN_COURSE_DETAIL_IP_KEY = {
  namespace: 'limit-admin-course-detail:ip',
  id: 'ip',
  max: 20,
  windowSec: 60,
  description: 'Rate limits instructor course detail reads and mutations by client IP',
  usedIn: ['Admin Course Detail API'],
} as const;

export const ADMIN_COURSE_UPDATE_IP_KEY = {
  namespace: 'limit-admin-course-update:ip',
  id: 'ip',
  max: 20,
  windowSec: 5 * 60,
  description: 'Rate limits instructor course updates by client IP',
  usedIn: ['Admin Course Update API'],
} as const;

export const ADMIN_COURSE_UPDATE_USER_KEY = {
  namespace: 'limit-admin-course-update:user',
  id: 'userId',
  max: 20,
  windowSec: 5 * 60,
  description: 'Rate limits instructor course updates by userId',
  usedIn: ['Admin Course Update API'],
} as const;

export const ADMIN_AI_LESSON_DRAFT_IP_KEY = {
  namespace: 'limit-admin-ai-lesson-draft:ip',
  id: 'ip',
  max: 20,
  windowSec: 5 * 60,
  description: 'Rate limits AI lesson draft generation by client IP',
  usedIn: ['Admin AI Lesson Draft API'],
} as const;

export const ADMIN_AI_LESSON_DRAFT_USER_KEY = {
  namespace: 'limit-admin-ai-lesson-draft:user',
  id: 'userId',
  max: 20,
  windowSec: 5 * 60,
  description: 'Rate limits AI lesson draft generation by userId',
  usedIn: ['Admin AI Lesson Draft API'],
} as const;

export const ADMIN_INSTRUCTOR_COURSES_IP_KEY = {
  namespace: 'limit-admin-instructor-courses:ip',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits instructor course list and delete operations by client IP',
  usedIn: ['Admin Instructor Courses API'],
} as const;

// ============================================================================
// COURSE REVIEWS & RATINGS
// ============================================================================

export const COURSE_REVIEW_LIST_IP_KEY = {
  namespace: 'limit-course-review-list:ip',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits course review listing by client IP',
  usedIn: ['Course Reviews API'],
} as const;

export const COURSE_REVIEW_MUTATION_IP_KEY = {
  namespace: 'limit-course-review-mutation:ip',
  id: 'ip',
  max: 15,
  windowSec: 60,
  description: 'Rate limits course review deletion by client IP',
  usedIn: ['Course Review Delete API'],
} as const;

export const COURSE_RATING_IP_KEY = {
  namespace: 'limit-course-rating:ip',
  id: 'ip',
  max: 15,
  windowSec: 60,
  description: 'Rate limits course review creation and updates by client IP',
  usedIn: ['Course Rating API'],
} as const;

// ============================================================================
// CERTIFICATES
// ============================================================================

export const CERTIFICATE_IP_KEY = {
  namespace: 'limit-certificate:ip',
  id: 'ip',
  max: 20,
  windowSec: 60,
  description: 'Rate limits certificate lookups by client IP',
  usedIn: ['Certificate API'],
} as const;

// ============================================================================
// CHAT
// ============================================================================

export const GET_ALL_CHAT_MESSAGES = {
  namespace: 'limit-get-all-chat-messages:ip',
  id: 'ip',
  max: 120,
  windowSec: 60,
  description: 'Rate limits chat message reads by client IP',
  usedIn: ['Chat Messages API'],
} as const;

export const GET_ALL_CHAT_MESSAGES_USER_KEY = {
  namespace: 'limit-get-all-chat-messages:user',
  id: 'user',
  max: 60,
  windowSec: 60,
  description: 'Rate limits chat message reads by userId',
  usedIn: ['Chat Messages API'],
} as const;

export const GET_CHAT_MESSAGE_BY_ID_IP_KEY = {
  namespace: 'limit-get-chat-message-by-id:ip',
  id: 'ip',
  max: 120,
  windowSec: 60,
  description: 'Rate limits individual chat message reads by client IP',
  usedIn: ['Chat Message API'],
} as const;

export const GET_CHAT_MESSAGE_BY_ID_USER_KEY = {
  namespace: 'limit-get-chat-message-by-id:user',
  id: 'user',
  max: 60,
  windowSec: 60,
  description: 'Rate limits individual chat message reads by userId',
  usedIn: ['Chat Message API'],
} as const;

export const GET_ALL_CHAT_MESSAGES_BY_ROOM_IP_KEY = {
  namespace: 'limit-get-all-chat-messages-by-room:ip',
  id: 'ip',
  max: 120,
  windowSec: 60,
  description: 'Rate limits chat message reads by room by client IP',
  usedIn: ['Chat Messages By Room API'],
} as const;

export const GET_ALL_CHAT_MESSAGES_BY_ROOM_USER_KEY = {
  namespace: 'limit-get-all-chat-messages-by-room:user',
  id: 'user',
  max: 60,
  windowSec: 60,
  description: 'Rate limits chat message reads by room by userId',
  usedIn: ['Chat Messages By Room API'],
} as const;

export const CREATE_CHAT_MESSAGE_IP_KEY = {
  namespace: 'limit-create-chat-message:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits chat message creation by client IP',
  usedIn: ['Chat Messages API'],
} as const;

export const CREATE_CHAT_MESSAGE_USER_KEY = {
  namespace: 'limit-create-chat-message:user',
  id: 'user',
  max: 20,
  windowSec: 60,
  description: 'Rate limits chat message creation by userId',
  usedIn: ['Chat Messages API'],
} as const;

export const CHAT_ROOM_NEW_MESSAGE_IP_KEY = {
  namespace: 'limit-chat-room-new-message:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits new chat room message creation by client IP',
  usedIn: ['Chat Room New Message API'],
} as const;

export const CHAT_ROOM_NEW_MESSAGE_USER_KEY = {
  namespace: 'limit-chat-room-new-message:user',
  id: 'user',
  max: 20,
  windowSec: 60,
  description: 'Rate limits new chat room message creation by userId',
  usedIn: ['Chat Room New Message API'],
} as const;

export const EDIT_CHAT_MESSAGE_IP_KEY = {
  namespace: 'limit-edit-chat-message:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits chat message edits by client IP',
  usedIn: ['Chat Messages API'],
} as const;

export const EDIT_CHAT_MESSAGE_USER_KEY = {
  namespace: 'limit-edit-chat-message:user',
  id: 'user',
  max: 20,
  windowSec: 60,
  description: 'Rate limits chat message edits by userId',
  usedIn: ['Chat Messages API'],
} as const;

export const DELETE_CHAT_MESSAGE_IP_KEY = {
  namespace: 'limit-delete-chat-message:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits chat message deletion by client IP',
  usedIn: ['Chat Messages API'],
} as const;

export const DELETE_CHAT_MESSAGE_USER_KEY = {
  namespace: 'limit-delete-chat-message:user',
  id: 'user',
  max: 20,
  windowSec: 60,
  description: 'Rate limits chat message deletion by userId',
  usedIn: ['Chat Messages API'],
} as const;

export const CHAT_TOKEN_IP_KEY = {
  namespace: 'limit-chat-token:ip',
  id: 'ip',
  max: 20,
  windowSec: 15 * 60,
  description: 'Rate limits chat token requests by client IP',
  usedIn: ['Chat Token API'],
} as const;

export const CHAT_TOKEN_USER_KEY = {
  namespace: 'limit-chat-token:user',
  id: 'user',
  max: 20,
  windowSec: 15 * 60,
  description: 'Rate limits chat token requests by userId',
  usedIn: ['Chat Token API'],
} as const;
export const CREATE_DOUBT_THREAD_IP_KEY = {
  namespace: 'limit-create-doubt-thread:Ip',
  id: 'ip',
  max: 10,
  windowSec: 15 * 60,
  description: 'Rate limits on escalate to chat with instructor by ip ',
  usedIn: ['Create doubt thread API'],
} as const;
export const CREATE_DOUBT_THREAD_USER_KEY = {
  namespace: 'limit-create-doubt-thread:user',
  id: 'user',
  max: 10,
  windowSec: 15 * 60,
  description: 'Rate limits on escalate to chat with instructor by userId',
  usedIn: ['Create doubt thread API'],
} as const;

export const GET_DOUBT_THREAD_IP_KEY = {
  namespace: 'limit-get-doubt-thread:ip',
  id: 'ip',
  max: 30,
  windowSec: 60,
  description: 'Rate limits getting doubt thread by client IP',
  usedIn: ['Get Doubt Thread API'],
} as const;

export const CREATE_DOUBT_ROOM = {
  namespace: 'limit-create-doubt-room',
  id: 'ip',
  max: 10,
  windowSec: 15 * 60,
  description: 'Rate limits on create doubt room by client IP',
  usedIn: ['Create Doubt Room API'],
} as const;

export const GET_CHAT_ROOMS_IP = {
  namespace: 'limit-get-chat-rooms',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits on get all chat rooms for a user by client IP',
  usedIn: ['Get Chat Rooms API'],
} as const;

export const GET_ALL_CHAT_ROOM_BY_USER_ID_IP_KEY = {
  namespace: 'limit-get-all-chat-room-by-user-id:ip',
  id: 'ip',
  max: 60,
  windowSec: 60,
  description: 'Rate limits getting all chat rooms by user ID by client IP',
  usedIn: ['Get All Chat Rooms by User ID API'],
} as const;

export const GET_ALL_CHAT_ROOM_BY_USER_ID_USER_KEY = {
  namespace: 'limit-get-all-chat-room-by-user-id:user',
  id: 'user',
  max: 30,
  windowSec: 60,
  description: 'Rate limits getting all chat rooms by user ID by userId',
  usedIn: ['Get All Chat Rooms by User ID API'],
} as const;

// ============================================================================
// QUICK REFERENCE (for documentation purposes)
// ============================================================================

/**
 * REDIS RATE LIMIT KEYS - QUICK REFERENCE
 * =======================================
 * Key builder: buildKey(namespace, identifier) -> namespace:{identifier}
 * Limits are maximum requests per window. Windows are fixed-window durations.
 *
 * IP-BASED LIMITS (key pattern | max requests | window | purpose)
 * limit-otp-send:ip:{ip}                      | 5    | 15m | Send email OTP
 * limit-otp-verify-email:ip:{ip}              | 30   | 15m | Verify email OTP
 * limit-register:ip:{ip}                      | 30   | 15m | Register
 * limit-verify-email:ip:{ip}                  | 20   | 15m | Verify email
 * limit-reset-password:ip:{ip}                | 300  | 15m | Password reset requests
 * limit-change-password:ip:{ip}               | 10   | 15m | Change password
 * limit-update-profile:ip:{ip}                | 300  | 60s | Update profile
 * limit-fetch-profile:ip:{ip}                 | 300  | 60s | Fetch profile
 * limit-internal-auth:ip:{ip}                 | 300  | 5m  | Internal/worker route authentication
 * limit-global:ip:{ip}                        | 100  | 60s | Global API protection
 * limit-user-profile:ip:{ip}                  | 120  | 60s | User profile reads
 * limit-user-password-reset:ip:{ip}           | 10   | 15m | Password reset email requests
 * limit-user-course-detail:ip:{ip}            | 120  | 60s | User course detail reads
 * limit-user-course-list:ip:{ip}              | 120  | 60s | User course list reads
 * limit-user-course-batch:ip:{ip}             | 60   | 60s | Batched user course lookups
 * limit-user-enrolled-courses:ip:{ip}         | 100  | 60s | User enrolled courses
 * limit-progress-lesson:ip:{ip}               | 30   | 60s | Lesson progress generation/updates
 * limit-progress-course:ip:{ip}               | 60   | 60s | Course progress reads
 * limit-progress-complete:ip:{ip}             | 20   | 5m  | Lesson completion/certificate requests
 * limit-course-liked:ip:{ip}                  | 60   | 60s | Liked course list reads
 * limit-course-like:ip:{ip}                   | 30   | 60s | Like/unlike operations
 * limit-course-likes-list:ip:{ip}             | 60   | 60s | Liked course search/list reads
 * limit-cart:ip:{ip}                          | 60   | 60s | Cart reads and course mutations
 * limit-cart-course:ip:{ip}                   | 30   | 60s | Add/remove cart courses
 * limit-order-create-cart:ip:{ip}             | 10   | 5m  | Create cart order
 * limit-order-update:ip:{ip}                  | 20   | 5m  | Update order status
 * limit-order-status:ip:{ip}                  | 100  | 60s | Order status requests
 * limit-init-payment:ip:{ip}                  | 10   | 5m  | Initiate payment
 * limit-verify-payment:ip:{ip}                | 10   | 5m  | Verify payment
 * limit-init-credits-payment:ip:{ip}          | 10   | 5m  | Initiate credits payment
 * limit-verify-credits-payment:ip:{ip}        | 10   | 5m  | Verify credits payment
 * limit-update-to-instructor:ip:{ip}          | 30   | 15m | Update to instructor
 * limit-upload-init:ip:{ip}                   | 30   | 60s | Initialize upload
 * limit-upload-sign:ip:{ip}                   | 30   | 60s | Generate upload signature
 * limit-upload-complete:ip:{ip}               | 30   | 60s | Complete upload
 * limit-upload-avatar:ip:{ip}                 | 30   | 60s | Avatar upload signature
 * limit-upload-thumbnails:ip:{ip}             | 30   | 60s | Thumbnail upload signature
 * limit-upload-video:ip:{ip}                  | 30   | 60s | Video upload signature
 * limit-admin-coupon:ip:{ip}                  | 5    | 60s | Admin coupon reads/mutations
 * limit-admin-course-create:ip:{ip}           | 10   | 5m  | Admin course creation
 * limit-admin-course-update:ip:{ip}           | 20   | 5m  | Admin course updates
 * limit-admin-ai-lesson-draft:ip:{ip}         | 20   | 5m  | Generate AI lesson drafts
 * limit-admin-course-detail:ip:{ip}           | 20   | 60s | Admin course detail reads/mutations
 * limit-admin-instructor-courses:ip:{ip}      | 60   | 60s | Admin instructor course list/delete
 * limit-course-review-list:ip:{ip}            | 60   | 60s | Course review listing
 * limit-course-review-mutation:ip:{ip}        | 15   | 60s | Course review deletion
 * limit-course-rating:ip:{ip}                 | 15   | 60s | Course review creation/updates
 * limit-certificate:ip:{ip}                   | 20   | 60s | Certificate lookups
 * limit-cron-reconcile:ip:{ip}                | 5    | 60s | Payment reconciliation cron
 * limit-worker-enqueue-transcribe:{ip}        | 30   | 15m | Enqueue transcription jobs
 * limit-worker-settle-payment:{ip}            | 30   | 60s | Settle payments in worker
 * limit-worker-sync-likes:{ip}                | 30   | 60s | Sync course likes in worker
 * limit-chat-token:ip:{ip}                    | 20   | 15m | Chat token requests
 * limit-get-all-chat-messages:ip:{ip}         | 120  | 60s | Chat message listing
 * limit-get-chat-message-by-id:ip:{ip}        | 120  | 60s | Individual chat message reads
 * limit-create-chat-message:ip:{ip}            | 30   | 60s | Create chat messages
 * limit-edit-chat-message:ip:{ip}              | 30   | 60s | Edit chat messages
 * limit-delete-chat-message:ip:{ip}            | 30   | 60s | Delete chat messages
 * limit-get-all-chat-room-by-user-id:ip:{ip}   | 60   | 60s | Get all chat rooms by user ID by IP
 *
 * USER-BASED LIMITS (key pattern | max requests | window | purpose)
 * limit-verify-email:user:{userId}            | 20   | 15m | Verify email
 * limit-reset-email:user:{userId}             | 300  | 15m | Password reset email actions
 * limit-reset-verify-email:user:{userId}      | 300  | 15m | Verify reset email
 * limit-update-profile:user:{userId}          | 300  | 60s | Update profile
 * limit-fetch-profile:user:{userId}           | 300  | 60s | Fetch profile
 * limit-change-password:user:{userId}         | 10   | 15m | Change password (if added)
 * limit-upload-sign:user:{userId}             | 15   | 60s | Generate upload signature
 * limit-upload-init:user:{userId}             | 15   | 60s | Initialize upload
 * limit-upload-complete:user:{userId}         | 15   | 60s | Complete upload
 * limit-init-payment:user:{userId}            | 10   | 5m  | Initiate payment
 * limit-verify-payment:user:{userId}          | 10   | 5m  | Verify payment
 * limit-init-credits-payment:user:{userId}    | 10   | 5m  | Initiate credits payment
 * limit-verify-credits-payment:user:{userId}  | 10   | 5m  | Verify credits payment
 * limit-update-to-instructor:user:{userId}    | 30   | 15m | Update to instructor
 * limit-admin-course-create:user:{userId}     | 10   | 5m  | Admin course creation
 * limit-admin-course-update:user:{userId}     | 20   | 5m  | Admin course updates
 * limit-admin-ai-lesson-draft:user:{userId}   | 20   | 5m  | Generate AI lesson drafts
 * limit-order-status:user:{userId}            | 100  | 60s | Order status requests
 * limit-chat-token:user:{userId}              | 20   | 15m | Chat token requests
 * limit-get-all-chat-room-by-user-id:user:{userId} | 30   | 60s | Get all chat rooms by user ID by userId
 *
 * NOTES
 * * The identifier inside {braces} is the actual client IP or authenticated user id;
 *   the literal strings "ip" and "userId" in each constant's id field are labels.
 * * All constants use `as const` for type safety and immutability.
 */
export const RATE_LIMIT_KEYS_QUICK_REFERENCE = `
REDIS RATE LIMIT KEYS - QUICK REFERENCE
=======================================
Key builder: buildKey(namespace, identifier) -> namespace:{identifier}
Limits are maximum requests per window. Windows are fixed-window durations.

IP-BASED LIMITS (key pattern | max requests | window | purpose)
limit-otp-send:ip:{ip}                      | 5    | 15m | Send email OTP
limit-otp-verify-email:ip:{ip}              | 30   | 15m | Verify email OTP
limit-register:ip:{ip}                      | 30   | 15m | Register
limit-verify-email:ip:{ip}                  | 20   | 15m | Verify email
limit-reset-password:ip:{ip}                | 300  | 15m | Password reset requests
limit-change-password:ip:{ip}               | 10   | 15m | Change password
limit-update-profile:ip:{ip}                | 300  | 60s | Update profile
limit-fetch-profile:ip:{ip}                 | 300  | 60s | Fetch profile
limit-internal-auth:ip:{ip}                 | 300  | 5m  | Internal/worker route authentication
limit-global:ip:{ip}                        | 100  | 60s | Global API protection
limit-user-profile:ip:{ip}                  | 120  | 60s | User profile reads
limit-user-password-reset:ip:{ip}           | 10   | 15m | Password reset email requests
limit-user-course-detail:ip:{ip}            | 120  | 60s | User course detail reads
limit-user-course-list:ip:{ip}              | 120  | 60s | User course list reads
limit-user-course-batch:ip:{ip}             | 60   | 60s | Batched user course lookups
limit-user-enrolled-courses:ip:{ip}         | 100  | 60s | User enrolled courses
limit-progress-lesson:ip:{ip}               | 30   | 60s | Lesson progress generation/updates
limit-progress-course:ip:{ip}               | 60   | 60s | Course progress reads
limit-progress-complete:ip:{ip}             | 20   | 5m  | Lesson completion/certificate requests
limit-course-liked:ip:{ip}                  | 60   | 60s | Liked course list reads
limit-course-like:ip:{ip}                   | 30   | 60s | Like/unlike operations
limit-course-likes-list:ip:{ip}             | 60   | 60s | Liked course search/list reads
limit-cart:ip:{ip}                          | 60   | 60s | Cart reads and course mutations
limit-cart-course:ip:{ip}                   | 30   | 60s | Add/remove cart courses
limit-order-create-cart:ip:{ip}             | 10   | 5m  | Create cart order
limit-order-update:ip:{ip}                  | 20   | 5m  | Update order status
limit-order-status:ip:{ip}                  | 100  | 60s | Order status requests
limit-init-payment:ip:{ip}                  | 10   | 5m  | Initiate payment
limit-verify-payment:ip:{ip}                | 10   | 5m  | Verify payment
limit-init-credits-payment:ip:{ip}          | 10   | 5m  | Initiate credits payment
limit-verify-credits-payment:ip:{ip}        | 10   | 5m  | Verify credits payment
limit-update-to-instructor:ip:{ip}          | 30   | 15m | Update to instructor
limit-upload-init:ip:{ip}                   | 30   | 60s | Initialize upload
limit-upload-sign:ip:{ip}                   | 30   | 60s | Generate upload signature
limit-upload-complete:ip:{ip}               | 30   | 60s | Complete upload
limit-upload-avatar:ip:{ip}                 | 30   | 60s | Avatar upload signature
limit-upload-thumbnails:ip:{ip}             | 30   | 60s | Thumbnail upload signature
limit-upload-video:ip:{ip}                  | 30   | 60s | Video upload signature
limit-admin-coupon:ip:{ip}                  | 5    | 60s | Admin coupon reads/mutations
limit-admin-course-create:ip:{ip}           | 10   | 5m  | Admin course creation
limit-admin-course-update:ip:{ip}           | 20   | 5m  | Admin course updates
limit-admin-ai-lesson-draft:ip:{ip}         | 20   | 5m  | Generate AI lesson drafts
limit-admin-course-detail:ip:{ip}           | 20   | 60s | Admin course detail reads/mutations
limit-admin-instructor-courses:ip:{ip}      | 60   | 60s | Admin instructor course list/delete
limit-course-review-list:ip:{ip}            | 60   | 60s | Course review listing
limit-course-review-mutation:ip:{ip}        | 15   | 60s | Course review deletion
limit-course-rating:ip:{ip}                 | 15   | 60s | Course review creation/updates
limit-certificate:ip:{ip}                   | 20   | 60s | Certificate lookups
limit-cron-reconcile:ip:{ip}                | 5    | 60s | Payment reconciliation cron
limit-worker-enqueue-transcribe:{ip}        | 30   | 15m | Enqueue transcription jobs
limit-worker-settle-payment:{ip}            | 30   | 60s | Settle payments in worker
limit-worker-sync-likes:{ip}                | 30   | 60s | Sync course likes in worker
limit-chat-token:ip:{ip}                    | 20   | 15m | Chat token requests
limit-get-all-chat-messages:ip:{ip}         | 120  | 60s | Chat message listing
limit-get-chat-message-by-id:ip:{ip}        | 120  | 60s | Individual chat message reads
limit-create-chat-message:ip:{ip}            | 30   | 60s | Create chat messages
limit-chat-room-new-message:ip:{ip}          | 30   | 60s | Create new chat room messages
limit-edit-chat-message:ip:{ip}              | 30   | 60s | Edit chat messages
limit-delete-chat-message:ip:{ip}            | 30   | 60s | Delete chat messages
limit-get-all-chat-room-by-user-id:ip:{ip}   | 60   | 60s | Get all chat rooms by user ID by IP
limit-get-doubt-thread:ip:{ip}               | 30   | 60s | Get doubt thread by IP

USER-BASED LIMITS (key pattern | max requests | window | purpose)
limit-verify-email:user:{userId}            | 20   | 15m | Verify email
limit-reset-email:user:{userId}             | 300  | 15m | Password reset email actions
limit-reset-verify-email:user:{userId}      | 300  | 15m | Verify reset email
limit-update-profile:user:{userId}          | 300  | 60s | Update profile
limit-fetch-profile:user:{userId}           | 300  | 60s | Fetch profile
limit-upload-sign:user:{userId}             | 15   | 60s | Generate upload signature
limit-upload-init:user:{userId}             | 15   | 60s | Initialize upload
limit-upload-complete:user:{userId}         | 15   | 60s | Complete upload
limit-init-payment:user:{userId}            | 10   | 5m  | Initiate payment
limit-verify-payment:user:{userId}          | 10   | 5m  | Verify payment
limit-init-credits-payment:user:{userId}    | 10   | 5m  | Initiate credits payment
limit-verify-credits-payment:user:{userId}  | 10   | 5m  | Verify credits payment
limit-update-to-instructor:user:{userId}    | 30   | 15m | Update to instructor
limit-admin-course-create:user:{userId}     | 10   | 5m  | Admin course creation
limit-admin-course-update:user:{userId}     | 20   | 5m  | Admin course updates
limit-admin-ai-lesson-draft:user:{userId}   | 20   | 5m  | Generate AI lesson drafts
limit-order-status:user:{userId}            | 100  | 60s | Order status requests
limit-chat-token:user:{userId}              | 20   | 15m | Chat token requests
limit-get-all-chat-room-by-user-id:user:{userId} | 30   | 60s | Get all chat rooms by user ID by userId
limit-chat-room-new-message:user:{userId}   | 20   | 60s | Create new chat room messages by userId

NOTES
* The identifier inside {braces} is the actual client IP or authenticated user id;
  the literal strings "ip" and "userId" in each constant's id field are labels.
* All constants use \`as const\` for type safety and immutability.
`;