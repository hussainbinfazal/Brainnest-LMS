import mongoose, { Document, Model, Schema, Types } from 'mongoose';
import { IPayments } from 'src/types';

export const paymentsSchema: Schema<IPayments> = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
    },
    ///RAZORPAY PAYMENT ID
    paymentId: {
      type: String,
    },
    paymentAt: {
      type: Date,
    },
    paymentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    paymentOf: {
      type: mongoose.Schema.Types.ObjectId, // ChatId/ CourseId
      required: true,
      refPath: 'paymentOnModel',
    },
    paymentMethod: {
      type: String,
      required: true,
    },
    purpose: {
      enum: ['Course', 'CreditPack'],
      type: String,
    },
    paymentOnModel: {
      type: String,
      required: true,
      enum: ['Course', 'Chat', 'CreditPack'],
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Completed', 'Failed'],
      default: 'Pending',
      index: true,
    },
    reconcileCheckedAt: { type: Date, default: null },
    ///RAZORPAY ORDER ID
    razorpayOrderId: {
      type: String,
      unique: true,
      index: true,
      required: true,
    },
  },
  { timestamps: true },
);

// Indexes
paymentsSchema.index({ paymentStatus: 1, reconcileCheckedAt: 1, createdAt: 1 });
paymentsSchema.index({ status: 1, packId: 1 }); // For tracking credit pack purchases

const Payment: Model<IPayments> =
  mongoose.models.Payment ||
  mongoose.model<IPayments>('Payment', paymentsSchema);
export default Payment;
