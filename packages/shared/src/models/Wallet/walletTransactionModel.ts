import mongoose, { Schema, Model } from "mongoose";
import { IWalletTransaction } from "@repo/shared/types";

/**
 * Mongoose schema for the WalletTransaction model.
 *
 * Tracks all wallet transactions including purchases, spending, and refunds.
 * Provides an audit trail of all balance changes for a user.
 *
 * @schemaPath packages/shared/src/models/Wallet/walletTransactionModel.ts
 *
 * @typedef {object} IWalletTransaction
 * @property {ObjectId} userId - Reference to the User (required, indexed)
 * @property {string} type - Transaction type enum: 'purchase' | 'spend' | 'refund' (required, indexed)
 * @property {number} amount - Transaction amount (required, min: 0)
 * @property {ObjectId} [refId] - Reference to related entity (polymorphic via refType)
 * @property {string} [refType] - Type of referenced entity (required if refId present)
 * @property {string} [paymentId] - External payment ID (e.g., Razorpay payment ID)
 * @property {number} balanceAfter - Wallet balance after this transaction (required, min: 0)
 * @property {number} balanceBefore - Wallet balance before this transaction (required, min: 0)
 * @property {string} [description] - Human-readable description of the transaction
 * @property {object} [metadata] - Additional arbitrary data for the transaction
 *
 * @index {type: 1, refId: 1, userId: 1, paymentId: 1} - Unique constraint to prevent duplicates
 * @index {userId: 1, createdAt: -1} - Optimized for user transaction history
 * @index {type: 1, userId: 1} - Optimized for filtering by type and user
 * @index {balanceAfter: 1} - Optimized for balance verification queries
 *
 * @example
 * // Record a course purchase
 * await WalletTransaction.create({
 *   userId: userId,
 *   type: 'purchase',
 *   amount: 99.99,
 *   refId: courseId,
 *   refType: 'course_purchase',
 *   paymentId: 'rzp_123456',
 *   balanceBefore: 150.00,
 *   balanceAfter: 249.99,
 *   description: 'Course purchase: React Fundamentals'
 * });
 *
 * @example
 * // Get user's transaction history (most recent first)
 * const transactions = await WalletTransaction.find({ userId })
 *   .sort({ createdAt: -1 })
 *   .limit(50);
 */
const walletTransactionSchema: Schema<IWalletTransaction> = new mongoose.Schema({
    // Reference to the user who owns this transaction - required, indexed
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    // Type of transaction - required, indexed for filtering
    type: {
        type: String,
        enum: ['purchase', 'spend', 'refund'],
        required: true,
        index: true
    },
    // Transaction amount - always stored as positive value
    // Can represent credit (purchase) or debit (spend) based on type
    amount: {
        type: Number,
        required: true,
        min: 0 // Can be positive (credit) or negative (debit) but stored as chain moves
    },
    // Polymorphic reference to the related entity
    // refType determines which model refId points to
    refId: {
        type: Schema.Types.ObjectId,
        refPath: 'refType',
        required: false,
        index: true
    },
    // Type of the referenced entity for polymorphic refId
    refType: {
        type: String,
        enum: ['credit_spend_order', 'purchase_order', 'credit_pack_purchase', 'course_purchase', 'chat_payment', 'refund'],
        required: false,
        index: true
    },
    // External payment processor ID (e.g., Razorpay payment ID)
    paymentId: {
        type: String,
        required: false,
        index: true
    },
    // Wallet balance after this transaction was applied - required, never negative
    balanceAfter: {
        type: Number,
        required: true,
        min: 0
    },
    // Wallet balance before this transaction was applied - required, never negative
    balanceBefore: {
        type: Number,
        required: true,
        min: 0
    },
    // Human-readable description of what this transaction represents
    description: {
        type: String,
        required: false
    },
    // Flexible metadata object for additional transaction data
    metadata: {
        type: Schema.Types.Mixed,
        required: false
    }
}, {
    timestamps: true // Automatically add createdAt and updatedAt
});

/**
 * Compound unique index to prevent duplicate transactions.
 *
 * Ensures the same combination of type, refId, userId, and paymentId
 * cannot be recorded twice (idempotency protection).
 */
walletTransactionSchema.index({ type: 1, refId: 1, userId: 1, paymentId: 1 }, { unique: true });

// Additional indexes for common query patterns
/** Optimized index for fetching a user's transaction history (newest first) */
walletTransactionSchema.index({ userId: 1, createdAt: -1 });
/** Optimized index for filtering transactions by type and user */
walletTransactionSchema.index({ type: 1, userId: 1 });
/** Optimized index for balance verification queries */
walletTransactionSchema.index({ balanceAfter: 1 });

/**
 * Mongoose model for WalletTransaction.
 *
 * Returns the cached model if already compiled, otherwise creates a new one.
 *
 * @returns The WalletTransaction model class for CRUD operations
 *
 * @example
 * const WalletTransaction = mongoose.models.WalletTransaction ||
 *   mongoose.model('WalletTransaction', walletTransactionSchema);
 * const history = await WalletTransaction.find({ userId }).sort({ createdAt: -1 });
 */
export const WalletTransaction: Model<IWalletTransaction> =
    mongoose.models.WalletTransaction ||
    mongoose.model<IWalletTransaction>('WalletTransaction', walletTransactionSchema);

export default WalletTransaction;