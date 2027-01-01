import mongoose, { Schema, Model } from "mongoose";
import { IWallet } from "@repo/shared/types";

/**
 * Mongoose schema for the Wallet model.
 *
 * Defines the structure for user wallet/currency data including balance,
 * credits, and wallet address. Each user has exactly one wallet (unique: true).
 *
 * @schemaPath packages/shared/src/models/Wallet/walletModel.ts
 *
 * @typedef {object} IWallet
 * @property {ObjectId} userId - Reference to the User model (required, unique, indexed)
 * @property {number} balanceChange - Net balance change amount (required, min: 0)
 * @property {number} credits - Accumulated credits (required, default: 0)
 * @property {string} walletAddress - Unique wallet address (required, unique, indexed)
 *
 * @index {userId: 1} - Optimized queries for user wallet lookups
 * @index {walletAddress: 1} - Optimized lookups by wallet address, ensures uniqueness
 *
 * @example
 * // Create a new wallet for a user
 * const wallet = await Wallet.create({
 *   userId: userId,
 *   balanceChange: 0,
 *   credits: 0,
 *   walletAddress: "0x1234567890abcdef"
 * });
 *
 * @example
 * // Find wallet by user ID
 * const wallet = await Wallet.findOne({ userId: userId });
 *
 * @example
 * // Find wallet by address (should return at most one document)
 * const wallet = await Wallet.findOne({ walletAddress: "0x1234567890abcdef" });
 */
const walletSchema: Schema<IWallet> = new mongoose.Schema({
    // Reference to the associated User - required, unique (one wallet per user), indexed
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
        index: true
    },
    // Net balance change amount - required, must be >= 0 (tracks deposits/withdrawals)
    balanceChange: {
        type: Number,
        required: true,
        default: 0,
        min: 0
    },
    // Accumulated credits - required, default 0 (used for credit packs, purchases)
    credits: {
        type: Number,
        required: true,
        default: 0,
    },
    // Unique wallet address - required, unique (prevents duplicate wallets), indexed
    walletAddress: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
});

// Compound index for efficient queries (currently commented out)
// walletSchema.index({ userId: 1 });

/**
 * Mongoose model for Wallet.
 *
 * Returns the cached model if already compiled, otherwise creates a new one.
 *
 * @returns The Wallet model class for CRUD operations
 *
 * @example
 * const Wallet = mongoose.models.Wallet || mongoose.model('Wallet', walletSchema);
 * const wallet = await Wallet.findOneAndUpdate(
 *   { userId: userId },
 *   { $inc: { balanceChange: amount, credits: credits } },
 *   { upsert: true, new: true }
 * );
 */
export const Wallet: Model<IWallet> =
    mongoose.models.Wallet || mongoose.model<IWallet>('Wallet', walletSchema);

export default Wallet;