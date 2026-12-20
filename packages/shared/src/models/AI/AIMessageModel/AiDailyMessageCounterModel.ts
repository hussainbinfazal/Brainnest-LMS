import { model, Model, Schema, Types } from "mongoose";
import mongoose from 'mongoose'
interface IAiDailyUsage {
    userId: Types.ObjectId;
    dayKey: string;
    messageCount: number;
    expiresAt: Date;
}

const aiDailyUsageSchema = new Schema<IAiDailyUsage>(
    {
        userId: { type: Schema.Types.ObjectId, required: true },
        dayKey: { type: String, required: true },
        messageCount: { type: Number, default: 0, min: 0 },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true }
);

aiDailyUsageSchema.index({ userId: 1, dayKey: 1 }, { unique: true });
aiDailyUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AiDailyUsage =
    (mongoose.models.AiDailyUsage as Model<IAiDailyUsage>) ||
    model<IAiDailyUsage>("AiDailyUsage", aiDailyUsageSchema);
export default AiDailyUsage