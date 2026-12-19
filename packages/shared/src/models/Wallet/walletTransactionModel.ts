import mongoose, { Schema, Model } from "mongoose";
import { IWalletTransaction } from "src/types";

const walletTransactionSchema: Schema<IWalletTransaction> = new mongoose.Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    type: {
        type: String,
        enum: ['purchase', 'spend', 'refund'],
        required: true,
        index: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0 // Can be positive (credit) or negative (debit) but stored as chain moves
    },
    refId: {
        type: Schema.Types.ObjectId,
        refPath: 'refType',
        required: false,
        index: true
    },
    refType: {
        type: String,
        enum: ['credit_spend_order','purchase_order', 'credit_pack_purchase', 'course_purchase', 'chat_payment', 'refund'],
        required: false,
        index: true
    },
    paymentId: {
        type: String,
        required: false,
        index: true
    },
    balanceAfter: {
        type: Number,
        required: true,
        min: 0
    },
    balanceBefore: {
        type: Number,
        required: true,
        min: 0
    },
    description: {
        type: String,
        required: false
    },
    metadata: {
        type: Schema.Types.Mixed,
        required: false
    }
}, {
    timestamps: true // Use manual createdAt if needed, or rely on default
});

// Compound unique index to prevent duplicate transactions/spends
walletTransactionSchema.index({ type: 1, refId: 1, userId: 1, paymentId: 1 }, { unique: true });

// Additional indexes for common queries
walletTransactionSchema.index({ userId: 1, createdAt: -1 }); // Get user's transaction history
walletTransactionSchema.index({ type: 1, userId: 1 }); // Get all purchases/refunds by user
walletTransactionSchema.index({ balanceAfter: 1 }); // For quick balance verification

export const WalletTransaction: Model<IWalletTransaction> =
    mongoose.models.WalletTransaction ||
    mongoose.model<IWalletTransaction>('WalletTransaction', walletTransactionSchema);

export default WalletTransaction;