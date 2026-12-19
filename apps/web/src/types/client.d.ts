import React, { ReactNode } from "react";
import { ICourse, IUser } from "./model";
import { LucideIcon } from "lucide-react";
import mongoose from "mongoose";
import { CCategoryWithChildren } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedCategory";
import { RESOURCE_TYPE } from "@repo/shared/server";
import { CourseLevel } from "@/locales/locales";

export interface CCertificate {
  _id: string;
  courseId: string;
  courseName?: string;
  instructorName?: string;
  completionDate?: string;
  certificatePreview?: string;
  pdfUrl?: string; // Base64 encoded PDF
  generatedAt?: Date;
  verficationCode: string;
  isRevoked: boolean;
}

export interface CAuthUser {
  _id: string;
  name: string;
  username: string;
  email: string;
  password?: string;
  phoneNumber?: string;
  profileImage?: string;
  role: "student" | "admin" | "instructor";
  isVerified: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface CWallet {
  _id:string,
  userId: string,
  balanceChange: number,
  credits: number,
  walletAddress: string,
  createdAt?: Date;
  updatedAt?: Date;
}
export interface CWalletTx {
  _id: string,
  userId: string,
  type: 'purchase' | 'spend' | 'refund',
  amount: number,
  refId: Types.ObjectId,
  refType: 'purchase_order' | 'credit_pack_purchase' | 'course_purchase' | 'chat_payment' | 'refund',
  balanceAfter: number,
  balanceBefore: number,
  description: string,
  metadata: Record<string, any>,
  credits: number,
  walletAddress: string,
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CChatMessage {
  role: "user" | "instructor";
  content: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface CAiMessage {
  _id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  role: "user" | "assistant";
  content: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CPayment {
  _id?: string;
  amount: number;
  paymentId?: string;
  paymentAt?: Date;
  paymentBy?:
  | {
    _id: string;
    name: string;
    email: string;
    role: string;
    phoneNumber?: string;
  }
  | string;
  paymentOf: string;
  paymentOnModel: "Course" | "Chat";
  paymentStatus: "Pending" | "Completed" | "Failed";
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CChat {
  _id: string;
  isPaid: boolean;
  isLimitExceeded: boolean;
  isRenewed: boolean;
  isActive: boolean;
  allMessages: Message[];
  sender: {
    _id: string;
    name: string;
    profileImage: string;
  };
  receiver: {
    _id: string;
    name: string;
    profileImage: string;
  };
  isFromAdmin?: boolean;
  messageLimit: number;
  messageCount: number;
  messageRemaining: number;
  totalInterval: number;
  totalSessions: number;
  userId?: string;
  paymentMethod: string;
  razorpayChatId?: string;
  paymentResult?: {
    _id?: string;
    id?: string;
    status?: string;
    update_time?: string;
    email_address?: string;
  };
  paymentsByUser: Payment[];
  lastMessage?: string;
  lastMessageAt?: Date;
  unreadCount?: number;
  instructorUnreadCount?: number;
  studentUnreadCount?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CDoubtThread {
  _id: string;
  studentId: string;
  instructorId: string;
  courseId: string;
  lessonId?: string;
  title: string;
  videoTimestamp?: number;
  status: "awaiting_instructor" | "active" | "resolved" | "refunded";
  unansweredCount: number;
  studentMsgCount: number;
  firstReplyAt?: Date;
  expiresAt?: Date;
  roomStatus: "pending" | "ready";
  aiContext?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CDoubtMessage {
  _id: string;
  threadId: string;
  senderId: string;
  senderRole: "student" | "instructor";
  isRead: boolean;
  isDeletedBySender: boolean;
  text: string;
  createdAt: Date;
}

export interface CMessage {
  _id?: string;
  sender: {
    _id: string;
    name: string;
    profileImage: string;
  };
  receiver: {
    _id: string;
    name: string;
    profileImage: string;
  };
  message: string;
  messageofTheLimit?: string;
  isReadByInstructor?: boolean;
  isReadByStudent?: boolean;
  senderType?: "user" | "instructor" | string;
  isDeleted?: boolean;
  isDeletedByReceiver?: boolean;
  isDeletedBySender?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CServerToClientEvents {
  message: (messageData: Message) => void;
  messageByAdmin: (messageData: Message) => void;
  userStatus: (status: {
    userId: string;
    status: "online" | "offline";
  }) => void;
}

// Events that the client sends to the server
export interface CClientToServerEvents {
  message: (messageData: Message) => void;
  messageByAdmin: (messageData: Message) => void;
  testEvent: (data: { hello: string }) => void;
}

export interface CChapter {
  time: number;
  title: string;
}

export interface CSubtitle {
  src: string;
  lang: string;
  label: string;
  default?: boolean;
}

export interface CQualityOption {
  label: string;
  src: string;
  selected?: boolean;
}

export interface CWatermark {
  text?: string;
  image?: string;
  position?: string;
}

export interface CVideoPlayerProps extends React.HTMLAttributes<HTMLVideoElement> {
  src: string;
  poster?: string;
  title?: string;
  startTime?: number;
  onProgress?: (percent: number) => void;
  onComplete?: () => void;
  onPause: ?(currentTime: number, duration: number) => void;
  onTimeUpdate?: (current: number, duration: number) => void;
  playbackRates?: number[];
  autoplay?: boolean;
  controls?: boolean;
  fluid?: boolean;
  responsive?: boolean;
  aspectRatio?: string;
  hotkeys?: boolean;
  chapters?: Chapter[];
  subtitles?: Subtitle[];
  quality?: QualityOption[];
  analytics?: boolean;
  watermark?: Watermark | null;
}

export interface CChapter {
  title: string;
  time: number;
}
export interface CSubtitle {
  src: string;
  lang: string;
  label: string;
  default?: boolean;
}

export interface CQualityOption {
  label: string;
  src: string;
  selected?: boolean;
}

export interface CWatermark {
  text?: string;
  image?: string;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

export interface CCategoriesSectionProps {
  categories: string[];
  isLoading: boolean;
}

const CCarouselOptions: EmblaOptionsinterface = {
  align: "start",
  loop: false,
  dragFree: true,
};
export interface CCategory {
  _id: string;
  name: string;
  slug: string;
  parent: null | {
    _id: string;
    name: string;
  };
}

export interface CCourse {
  _id: string;
  title: string;
  topics: CTopic[];
  description?: string;
  coverImage?: string;
  instructorId?: {
    _id: string;
    name: string;
    profileImage?: string;
  };
  price: number;
  averageRating: number;
  discount: number;
  level: CourseLevel;
  totalEnrolledCount: number;
  language: string;
  status: "draft" | "published" | "archived" | "deleted";
  totalReviews: number;
  ratingDistribution: number[];
  totalLessons: number;
  certificate: boolean;
  faq?: CFaq[];
  requirements?: string[];
  whatYouWillLearn?: string[];
  video?: string;
  isPreview: boolean;
  previewVideo?: string;
  tags?: string[];
  dripType: string;
  category: CCategory;
  totalDurationInSeconds: number;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface CCourseManage {
  _id: string;
  title: string;
  topic: string;
  description?: string;
  coverImage?: string;
  instructorId?: {
    _id: string;
    name: string;
    profileImage?: string;
  };
  averageRating: number;
  price: number;
  discount: number;
  level: "beginner" | "intermediate" | "expert";
  totalEnrolledCount: number;
  language: string;
  status: "draft" | "published" | "archived" | "deleted";
  topics: CTopic[];
  lessons: CLesson[];
  totalReviews: number;
  ratingDistribution: number[];
  totalLessons: number;
  certificate: boolean;
  faq?: CFaq[];
  requirements?: string[];
  whatYouWillLearn?: string[];
  video?: string;
  previewVideo?: string;
  tags?: string[];
  category: CCategory;
  totalDurationInSeconds: number;
  purchased?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface sectionProgress {
  sectionId: string;
  completedCount: number;
  totalLessons: number;
}
export interface CProgress {
  _id: string;
  userId: string;
  courseId: string;
  sectionProgress: sectionProgress[];
  completedLessonsCount: number;
  percentageCompleted: number;
  lastAccessedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface CUserCourse {
  _id: string;
  userId: string;

  courseId: string;
  isLiked: boolean;
  isEnrolled: boolean;
  isCompleted: boolean;
  progress: number;
  likedAt: Date | null;
  enrolledAt: Date | null;
  completedAt: Date | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CCourseShowcaseProps {
  courses: Course[];
  isLoading: boolean;
  title: string;
  subtitle: string;
  showViewAll?: boolean;
  formatRatingNumber: (num: number) => string;
  convertToTotalHours: (timeStr: string) => number;
}

// Temporary User interface for Reviews
export interface CReviewUser {
  name: string;
  profileImage?: string;
}

export interface CReview {
  _id: string;
  course?: string;
  rating: number;
  comment: string;
  spamScore: number;
  status: "clean" | "suspicious" | "spam";
  user: CReviewUser;
  ipAdress: string;
  score: number;
  createdAt?: string;
  updatedAt?: string;
}
interface CCart {
  _id?: string;
  user?: CAuthUser | string;
  courses: (Course | string)[];
  subTotal: number;
  discount: number;
  tax: number;
  total: number;
  createdAt?: string;
  updatedAt?: string;
  coupon?: Coupon | null;
}

export interface CTestimonialsSectionProps {
  reviews: Review[];
  fallbackCourses: any[];
}

export interface CLoadingBarLoaderProps {
  isLoading?: boolean;
  color?: string;
  className?: string;
}

export interface CStarRatingProps {
  rating: number;
  maxStars?: number;
}

// Footer.tsx
export interface CFooterProps {
  className?: string;
}
export interface CButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "outline" | "filled";
}

//Homepage
export interface CUserLocation {
  country_name: string;
  city?: string;
  [key: string]: any;
}

export interface COtpSenderProps {
  phoneNumber: string;
  setPhoneNumber: (number: string) => void;
  onOtpSent: () => void;
  className?: string;
}
export interface CEmailOtpVerifierProps {
  email: string;
  className?: string;
  onVerified: () => void;
  onChangeNumber: () => void;
  onChangeEmail: () => void;
}
export interface CEmailOtpSenderProps {
  email: string;
  className?: string;
  onOtpSent: () => void;
}

export interface CSendOtpResponse {
  message: string;
  otp?: string;
}
export interface CVerifyOtpResponse {
  message: string;
  // add other fields your API returns if needed
}
export interface CResendOtpResponse {
  otp: string;
  message: string;
  // add other fields your API returns if needed
}

export interface CCourseRatingProps {
  courseId: string;
  userRating?: number;
  className?: string;
}
export interface CCreateCouponResponse {
  code: string;
  discount: number | string;
  expiresAt: string;
  usageLimit: number | string;
  _id: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CCoupon {
  _id: string;
  code: string;
  discountValue: number;
  discountType: "percentage" | "fixed";
  expiresAt: Date;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  createdBy: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface CUpdateCouponResponse {
  updatedCoupon: Coupon;
}
export interface CDeleteCouponResponse {
  message: string;
}
export interface CfetchCouponsProps {
  coupons: Coupon[];
}

export interface CfetchCouponsResponse {
  coupons: Coupon[];
  total: number;
}

export interface CAuthStore {
  authUser: CAuthUser | null;
  isAuthLoading: boolean;
  userLocation: CUserLocation | null;
  isUpdatingRole: boolean;
  setAuthUser: (authUser: CAuthUser) => void;
  updateUserToInstructor: (userId: string) => Promise<void>;
  clearAuthUser: () => void;
  setAuthLoading: (loading: boolean) => void;
  setUserLocation: (location: CUserLocation) => void;
  fetchAuthUser: () => Promise<void>;
  saveUserGeography: () => Promise<void>;
}
interface CProgressStore {
  progressByCourse: Record<string, CProgress>;
  progressByLessons: Record<string, CLessonProgress[]>;
  completedLessonIds: Record<string, string[]>;
  loadingByCourse: Record<string, boolean>;
  loadingLessonsProgress: Record<string, boolean>;
  fetchCourseProgress: (courseId: string) => Promise<void>;

  setCourseProgress: (courseId: string, progress: CProgress) => void;
  setLessonsProgress: (
    courseId: string,
    lessonsProgress: CLessonProgress[]
  ) => void;

  isLessonCompleted: (courseId: string, lessonId: string) => boolean;

  markLessonCompleted: (
    courseId: string,
    lessonId: string,
    sectionId: string,
    userId: string
  ) => void;

  clearCourseProgress: (courseId: string) => void;
}
export interface CCartStore {
  cart: Record<string, CartItem>; // key can be productId
  fetchCart: () => Promise<Record<string, CartItem> | void>;
}

export interface CCart {
  _id?: string;
  user?: CAuthUser | string;
  courses: (Course | string)[];
  subTotal: number;
  discount: number;
  tax: number;
  total: number;
  createdAt?: string;
  updatedAt?: string;
  coupon?: Coupon | null;
}
export interface CChatMessage {
  role: "user" | "instructor" | "system";
  content: string;
}

export interface CChatStore {
  chat: CChatMessage[];
  setChat: (chat: ChatMessage[]) => void;
  addMessage?: (message: ChatMessage) => void;
  clearChat?: () => void;
}
export interface CCourseStore {
  courses: CCourse[];
  cachedPaginatedCourses: CCourse[];
  cachedUserEnrolledCourses: CCourse[];
  cachedCurrentPageNumber: number;
  cachedTotalPages: number;
  cachedHasNextPage: boolean;
  cachedHasPrevPage: boolean;
  cachedTotalCourses: number;
  cachedUserEnrolledTotalPages: number;
  cachedUserEnrolledHasNextPage: boolean;
  cachedUserEnrolledHasPrevPage: boolean;
  cachedUserEnrolledTotalCourses: number;
  cachedUserEnrolledCurrentPageNumber: number;
  reviews: CReview[];
  categories: CCategoryWithChildren[];
  isLoading: boolean;
  hasFetched: boolean;
  isEnrolledCourseLoading

  fetchCourses: (options?: {
    fetchedCourses?: CCourse[];
    fetchedReviews?: CReview[];
    fetchedCategories?: CCategoryWithChildren[];
    force?: boolean;
  }) => Promise<CCourse[]>;
  fetchPaginatedCourse: (options: {
    page: number;
    itemsPerPage: number;
    category?: string;
    childCategory?: string;
    languages?: string[];
    levels?: string[];
  }) => Promise<{
    paginatedCourses: CCourse[];
    currentPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    totalPages: number;
    totalCourses: number;
  }>;
  fetchUserEnrolledCourses: (options: {
    userId: string;
    page: number;
    limit: number;
  }) => Promise<{
    courses: CCourse[];
    currentPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    totalPages: number;
    totalCourses: number;
  }>;
  setPaginatedCourses: (
    paginatedCourses: CCourse[],
    newHasNextPage: boolean,
    newHasPrevPage: boolean,
    newCurrentPageNumber: number,
    newTotalPages: number,
    newTotalCourses: number,
    category?: string,
    subCategories?: string[],
    languages?: string[],
    levels?: string[]
  ) => void;
  setUserEnrolledCourses: (
    courses: CCourse[],
    newEnrolledHasNextPage: boolean,
    newEnrolledHasPrevPage: boolean,
    newEnrolledCurrentPageNumber: number,
    newEnrolledTotalPages: number,
    newEnrolledTotalCourses: number,
  ) => void;
  clearPaginatedCourses: () => void;
  clearUserEnrolledCourses: () => void;
  setCourses: (courses: CCourse[]) => void;
  clearCourses: () => void;
}

export interface CTopic {
  _id?: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}
export interface CFaq {
  question: string;
  answer: string;
}

export interface CLesson {
  _id?: string;
  courseId?: string;
  name: string;
  videoUrl: string;
  mp3Url: string;
  sectionId: Types.ObjectId;
  description: string;
  durationInSeconds: number;
  isPreview: boolean;
  previewUrl: string;
  order: number;
  createdAt?: string;
  updatedAt?: string;
  order: number;
  isDeleted: boolean;
}

export interface CLessonTranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface CLessonTranscript {
  _id?: string;
  courseId: string;
  lessonId: string;
  lessonTranscript: string;
  lessonPreviewTranscript: string;
  lessonSegments: CLessonTranscriptSegment[];
  lessonPreviewSegments: CLessonTranscriptSegment[];
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CPaginatedLessonTranscript {
  segments: CLessonTranscriptSegment[];
  nextCursor: number | null;
  hasMore: boolean;
}
export type CCreateCourseSectionForm = Omit<CSection, "lessons"> & {
  lessons: (Omit<CLesson, "sectionId"> & {
    // These fields are now added to every lesson
    previewPublicId?: string;
    videoPublicId: string;
  })[];
};
export type CCreateLesson = CLesson & {
  previewPublicId?: string;
  videoPublicId: string;
};
export type CCreateSection = CSection;
export interface CLessonProgress {
  _id?: string;
  userId: string;
  courseId: string;
  sectionId: string;
  lessonId: string;
  status: string;
  lastPositionSeconds: number;
  progressPercentage: number;
  completedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface CSection {
  _id?: string;
  courseId: string;
  title: string;
  description: string;
  order: number;
  lessons: CLesson[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentsResponse {
  payments: Payment[];
}

export interface EnrolledStudent {
  _id: string;
  user: User;
  instructor?: Instructor;
  enrolledAt: string;
}

export interface CEnrolledStudent {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
  profileImage?: string;
  phoneNumber?: string;
  instructor?: {
    _id: string;
    name: string;
  };
  enrolledAt: string;
}

// Razorpay Interfaces
export interface CRazorpayPaymentResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface CRazorpayVerifyRequest {
  orderId: string;
  paymentId: string;
  signature: string;
  courseId?: string;
  chatId?: string;
  userId: string;
  sender?: any;
  receiver?: any;
}

export interface CRazorpayCreateOrderRequest {
  courseId?: string;
  chatId?: string;
  userId: string;
  amount: number | string;
  messageLimit?: string;
}

export interface CRazorpayOrderResponse {
  razorpayOrderId: string;
  razorpayChatId?: string;
  success: boolean;
  message?: string;
}

export interface CRazorpayVerifyResponse {
  success: boolean;
  message: string;
  paymentId?: string;
}

export interface CorderItem {
  course: ICourse | string;
}

export interface CpaymentResultS {
  id?: string;
  status?: string;
  update_time?: string;
  email_address?: string;
}
export interface COrder {
  _id?: string;
  user: CAuthUser | string;
  orderItems: CorderItem[];
  paymentMethod: string;
  razorpayOrderId: string;
  paymentResult: CpaymentResultS;
  totalPrice?: number;
  isPaid?: boolean;
  email_address?: string;
  status?: string;
  paidAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface CFeatureSection {
  icon: LucideIcon;
  title: string;
  description: string;
  color: string;
}

export interface CCreditPack {
  _id: string;
  name: string;
  credits: number;
  priceInr: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type CuploadType = (typeof RESOURCE_TYPE)[UploadPurpose];
export interface CUploadResult {
  // HTTPS URL, use it for previews
  url: string;
  // Cloudinary id, send this to the server on registration
  mp3Url: string;
  public_id: string;
  // Pixels, set for both images and videos
  width: number;
  // Pixels, set for both images and videos
  height: number;
  // Seconds, only present for videos, so optional
  duration?: number;
}
export type UploadOptions = {
  // Called with a whole number from 0 to 100
  onProgress?: (percent: number) => void;
  // Lets the caller cancel the upload
  signal?: AbortSignal;
  userId?: string;
};

export type CFacets = {
  categories: {
    _id: string;
    count: number;
    category: ICategory[];
  }[];
  languages: {
    _id: string;
  }[];
  levels: {
    _id: string;
  }[];
};
