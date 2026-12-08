import mongoose, { Schema, Model } from "mongoose";
import { ICreditPack } from "src/types";

const creditPackSchema: Schema<ICreditPack> = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    credits: {
        type: Number,
        required: true,
        min: 1
    },
    priceInr: {
        type: Number,
        required: true,
        min: 0
    },
    active: {
        type: Boolean,
        default: true,
        index: true
    }
}, { timestamps: true });

// Compound index for efficient queries
creditPackSchema.index({ active: 1, priceInr: 1 });

export const CreditPack: Model<ICreditPack> =
    mongoose.models.CreditPack || mongoose.model<ICreditPack>('CreditPack', creditPackSchema);

export default CreditPack;


////Some examples of credit pack
// Credit Packs (3): Starter (100 credits/₹999), Pro (500 credits/₹3999), Enterprise (2000 credits/₹12999)