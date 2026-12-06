import mongoose, { Schema, Model } from "mongoose";
import { IWallet } from "src/types";

const walletSchema: Schema<IWallet> = new mongoose.Schema({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
        index: true
    },
    balanceChange: {
        type: Number,
        required: true,
        default: 0,
        min: 0
    },
    credits: {
        type: Number,
        required: true,
        default: 0,
    },
    walletAddress: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
});

// Compound index for efficient queries
// walletSchema.index({ userId: 1 });

export const Wallet: Model<IWallet> =
    mongoose.models.Wallet || mongoose.model<IWallet>('Wallet', walletSchema);

export default Wallet;