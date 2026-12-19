import mongoose from 'mongoose';

export function validateMongooseId({
  userId,
  courseId,
  lessonId,
  reviewId,
  chatId,
  messageId,
  couponId,
  orderId,
  creditPackId,
  walletId,
  walletTransaction,
  threadId
}: {
  userId?: string;
  courseId?: string;
  lessonId?: string;
  reviewId?: string;
  chatId?: string;
  messageId?: string;
  couponId?: string;
  orderId?: string;
  creditPackId?: string;
  walletId?: string;
  walletTransaction?: string;
  threadId?: string
}): boolean {
  if (userId && !mongoose.Types.ObjectId.isValid(userId))
    throw new Error('Invalid user id');
  if (courseId && !mongoose.Types.ObjectId.isValid(courseId))
    throw new Error('Invalid course id');
  if (lessonId && !mongoose.Types.ObjectId.isValid(lessonId))
    throw new Error('Invalid lesson id');
  if (reviewId && !mongoose.Types.ObjectId.isValid(reviewId))
    throw new Error('Invalid review id');
  if (chatId && !mongoose.Types.ObjectId.isValid(chatId))
    throw new Error('Invalid chat id');
  if (messageId && !mongoose.Types.ObjectId.isValid(messageId))
    throw new Error('Invalid message id');
  if (couponId && !mongoose.Types.ObjectId.isValid(couponId))
    throw new Error('Invalid coupon id');
  if (orderId && !mongoose.Types.ObjectId.isValid(orderId))
    throw new Error('Invalid order id');
  if (creditPackId && !mongoose.Types.ObjectId.isValid(creditPackId))
    throw new Error('Invalid credit pack id');
  if (walletId && !mongoose.Types.ObjectId.isValid(walletId))
    throw new Error('Invalid wallet id');
  if (walletTransaction && !mongoose.Types.ObjectId.isValid(walletTransaction))
    throw new Error('Invalid wallet transaction id');
  if (threadId && !mongoose.Types.ObjectId.isValid(threadId))
    throw new Error('Invalid wallet transaction id');
  return true;
}
