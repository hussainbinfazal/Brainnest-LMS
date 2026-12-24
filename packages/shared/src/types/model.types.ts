import mongoose, { Document, HydratedDocument, Types, Model, Date } from 'mongoose';
export type ILessonTranscript = {
  courseId: string;
  lessonId: string;
  lessonTranscript: string;
  lessonPreviewTranscript: string;
  lessonSegments: TranscriptSegment[];
  lessonPreviewSegments: TranscriptSegment[];
  status: string;
};
export type TranscriptSegment = {
  start: number;
  end: number;
  text: string;
};
export interface IChatRoom {
  _id: Types.ObjectId
  threadId: Types.ObjectId;
  studentId: Types.ObjectId;
  instructorId: Types.ObjectId;
  aiContext: string;
  studentMessageCount: number;
  instructorMessageCount: number;
  lastMessageAt: Date;
}
export interface ICourse {
  _id: Types.ObjectId;
  title: string;
  topics: Types.ObjectId[] | ITopic[];
  description: string;
  instructorId: Types.ObjectId | IUser;
  price: number;
  totalReviews: number;
  averageRating: number;
  ratingDistribution: number[];
  totalLessons: number;
  coverImage: string;
  mp3Url: string;
  tags: string[];
  status: 'draft' | 'published' | 'archived' | 'deleted';
  isPaid: boolean;
  discount: number;
  totalDurationInSeconds: number;
  language: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  certificate: boolean;
  faq: {
    question: string;
    answer: string;
  }[];
  requirements: string[];
  whatYouWillLearn: string[];
  video: string;
  previewVideo: string;
  category: mongoose.Types.ObjectId | ICategory;
  subCategory: ICategory;
  sections: ISection[];
  dripType: string;
  totalEnrolledCount: number;
  isDeleted: boolean;
  deletedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
export interface IFaq {
  question: string;
  answer: string;
}

export interface ICategory {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  parent: Types.ObjectId;
}
export interface IEnrollment {
  _id: Types.ObjectId;
  courseId: Types.ObjectId;
  userId: Types.ObjectId;
  paymentId?: Types.ObjectId;
  price: number;
  status: string;
  enrolledAt: Date;
}
///Add previewDurationInSeconds field in the lesson controllers
export interface ILesson {
  _id: Types.ObjectId;
  courseId: Types.ObjectId;
  mp3Url: string;
  name: string;
  videoUrl: string;
  sectionId: Types.ObjectId;
  description: string;
  durationInSeconds: number;
  isPreview: boolean;
  previewUrl?: string;
  previewDurationInSeconds?: number;
  order: number;
  createdAt?: Date;
  updatedAt?: Date;
  isDeleted?: boolean;
  status?: 'completed' | 'incomplete';
}
export interface IAiMessage {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  lessonId: Types.ObjectId;
  role: 'user' | 'assistant';
  content: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type AiMessageDocument = HydratedDocument<IAiMessage>;
export interface IReview {
  _id: Types.ObjectId;
  course: Types.ObjectId;
  user?: Types.ObjectId | IUser;
  rating: number;
  comment: string;
  spamScore: number;
  status: 'clean' | 'suspicious' | 'spam';
  ipAdress: string;
  score: number;
  createdAt: Date | string;
  updatedAt?: Date | string;
}
export interface ITopic {
  _id: Types.ObjectId;
  name: string;
  description: string;
  slug: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface ICart {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  courses: (Types.ObjectId | ICourse)[];
  subTotal: number;
  discount: number;
  tax: number;
  total: number;
}
export interface IChat {
  _id: Types.ObjectId;
  isPaid: boolean;
  isLimitExceeded: boolean;
  isRenewed: boolean;
  isActive: boolean;
  allMessages: mongoose.Types.Array<mongoose.Types.ObjectId>;
  sender: Types.ObjectId | IUser;
  receiver: Types.ObjectId | IUser;
  isFromAdmin: boolean;
  messageLimit: number;
  messageCount: number;
  messageRemaining: number;
  totalInterval: number;
  totalSessions: number;
  userId: Types.ObjectId;
  paymentMethod: string;
  razorpayChatId: string;
  paidAt: Date;
  paymentResult: {
    id: string;
    status: string;
    update_time: string;
    email_address?: string;
  };
  paymentsByUser: IPaymentsByUser[];
  lastMessage: string;
  lastMessageAt: Date;
  unreadCount: number;
  instructorUnreadCount: number;
  studentUnreadCount: number;
}

export interface IDoubtThread {
  _id: Types.ObjectId;
  studentId: Types.ObjectId;
  instructorId: Types.ObjectId;
  courseId: Types.ObjectId;
  lessonId?: Types.ObjectId;
  title: string;
  videoTimestamp?: number;
  status: 'awaiting_instructor' | 'active' | 'resolved' | 'refunded';
  unansweredCount: number;
  studentMsgCount: number;
  firstReplyAt?: Date;
  expiresAt?: Date;
  roomStatus: "pending" | "ready",
  aiContext?: string; // JSON string snapshot of context
  createdAt: Date;
  updatedAt: Date;
}

export interface IPaymentsByUser {
  _id: Types.ObjectId;
  amount: number;
  paymentId: Types.ObjectId;
  paymentAt: Date;
  paymentBy: Types.ObjectId;
  paymentOf: Types.ObjectId;
  paymentOnModel: 'Course' | 'Chat';
  paymentStatus: 'pending' | 'completed' | 'failed';
}
export interface ICoupon {
  _id: Types.ObjectId;
  code: string;
  discountValue: number;
  discountType: 'percentage' | 'fixed';
  expiresAt: Date;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  createdBy: Types.ObjectId;
}
export interface ICouponUsage {
  _id: Types.ObjectId;
  coupon: Types.ObjectId;
  user: Types.ObjectId;
  order: Types.ObjectId;
  usedAt: Date;
}
export interface IMessage {
  _id: Types.ObjectId;
  sender: Types.ObjectId;
  receiver: Types.ObjectId;
  message: string;
  messageofTheLimit: string;
  isReadByInstructor: boolean;
  isReadByStudent: boolean;
  senderType: string;
  isDeleted: boolean;
  isDeletedByReceiver: boolean;
  isDeletedBySender: boolean;
}
export interface IOrder {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  orderItems: {
    itemType: 'course' | 'creditPack';
    item: Types.ObjectId;
    price: number;
  }[];
  paymentMethod: string;
  razorpayOrderId: string;
  paymentResult: {
    id: string;
    status: string;
    update_time: string;
    email_address?: string;
    failure_reason?: string;
  };
  totalPrice: number;
  isPaid: boolean;
  status: string;
  paidAt: Date;
}

export interface IPayments {
  _id: Types.ObjectId;
  amount: number;
  paymentId?: string;
  paymentAt?: Date;
  paymentBy: Types.ObjectId;
  paymentOf: Types.ObjectId;
  purpose: 'Course' | 'CreditPack' | 'Wallet' | 'Chat';
  paymentMethod: string;
  razorpayOrderId: string;
  reconcileCheckedAt: Date;
  paymentOnModel: 'Course' | 'Chat' | 'Order' | 'CreditPack' | 'Wallet' | 'Payment';
  paymentStatus: 'Pending' | 'Completed' | 'Failed';
  refId?: Types.ObjectId; // Reference to specific transaction (pack/purchase)
  refType?: string; // Specific reference type
  description?: string;
}

export interface ICreditPack {
  _id: Types.ObjectId;
  name: string;
  credits: number;
  priceInr: number;
  active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IWallet {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  credits: number,
  walletAddress: string;
  balanceChange: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IWalletTransaction {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: 'purchase' | 'spend' | 'refund';
  amount: number; // Positive for credit, negative for debit
  refId?: Types.ObjectId; // Reference to related document (purchase, pack, etc.)
  refType?: string; // Reference type (e.g., 'purchase_order', 'credit_pack_purchase')
  paymentId?: string;
  balanceAfter: number;
  balanceBefore: number;
  description?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

export interface IProgress {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  sectionProgress: {
    sectionId: Types.ObjectId;
    completedCount: number;
    totalLessons: number;
  };
  completedLessonsCount: number;
  percentageCompleted: number;
  lastAccessedAt: Date;
}

export interface ILessonProgress {
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  sectionId: Types.ObjectId;
  lessonId: Types.ObjectId;
  status: string;
  lastPositionSeconds: number;
  progressPercentage: number;
  completedAt: Date;
}
export type UserRole = 'student' | 'admin' | 'instructor';
export interface IUser {
  _id: Types.ObjectId;
  username: string;
  name: string;
  email: string;
  password: string;
  phoneNumber: string;
  profileImage: string;
  role: UserRole;
  isVerified: boolean;
  tokenVersion?: number
  createdAt: Date;
  updatedAt: Date;
}

export interface ICertificate {
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  courseName: string;
  instructorName: string;
  completionDate: Date;
  certificatePreview: string;
  pdfUrl: string;
  generatedAt: Date;
  verificationCode: string;
  isRevoked: boolean;
}
export interface IUserToken {
  userId: Types.ObjectId;
  type:
  | 'reset'
  | 'verification'
  | 'refresh'
  | 'email-verification'
  | 'number-verification'
  | 'password-reset';
  token: string;
  expiresAt: Date;
  isVerified: boolean;
  isUsed: boolean;
  attempts: number;
}

export interface IUserCourse {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  courseId: Types.ObjectId;
  isLiked: boolean;
  isEnrolled: boolean;
  isCompleted: boolean;
  progress: number;
  likedAt: Date | null;
  enrolledAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICategory {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  parent: Types.ObjectId;
}

export interface ISection {
  _id?: Types.ObjectId;
  courseId: Types.ObjectId;
  title: string;
  description: string;
  lessons?: mongoose.Types.ObjectId[];
  order: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type CreateSectionType = ISection & {
  lessons: ILesson[];
};

export type CourseDocument = HydratedDocument<ICourse>;
export type CategoryDocument = HydratedDocument<ICategory>;
export type EnrollmentDocument = HydratedDocument<IEnrollment>;
export type LessonDocument = HydratedDocument<ILesson>;
export type ReviewDocument = HydratedDocument<IReview>;
export type TopicDocument = HydratedDocument<ITopic>;
export type CartDocument = HydratedDocument<ICart>;
export type ChatDocument = HydratedDocument<IChat>;
export type DoubtThreadDocument = HydratedDocument<IDoubtThread>;
export type DoubtThreadModel = Model<IDoubtThread>;
export type CreditPackDocument = HydratedDocument<ICreditPack>;
export type CreditPackModel = Model<ICreditPack>;
export type WalletDocument = HydratedDocument<IWallet>;
export type WalletModel = Model<IWallet>;
export type WalletTransactionDocument = HydratedDocument<IWalletTransaction>;
export type WalletTransactionModel = Model<IWalletTransaction>;
export type PaymentsByUserDocument = HydratedDocument<IPaymentsByUser>;
export type CouponDocument = HydratedDocument<ICoupon>;
export type CouponUsageDocument = HydratedDocument<ICouponUsage>;
export type MessageDocument = HydratedDocument<IMessage>;
export type OrderDocument = HydratedDocument<IOrder>;
export type PaymentDocument = HydratedDocument<IPayments>;
export type PaymentsDocument = HydratedDocument<IPayments>;
export type ProgressDocument = HydratedDocument<IProgress>;
export type UserDocument = HydratedDocument<IUser>;
export type CertificateDocument = HydratedDocument<ICertificate>;
export type UserTokenDocument = HydratedDocument<IUserToken>;
export type UserCourseDocument = HydratedDocument<IUserCourse>;
export type SectionDocument = HydratedDocument<ISection>;
