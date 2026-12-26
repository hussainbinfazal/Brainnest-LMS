import { auth } from "@/auth";
import { parseNextRequestBody } from "@/lib/helpers/bodyValidatoryHelper";
import { failResponse, successResponse } from "@/lib/helpers/failResponseHelper";
import { getRazorpay, ORDER_STATUS, PAYMENT_STATUS } from "@repo/payment";
import { connectDB, CreditPack, ICreditPack, INIT_CREDITS_PAYMENT_IP_KEY, INIT_CREDITS_PAYMENT_USER_KEY, ISessionUser, logger, Order, Payment, validateMongooseId, getClientIp } from "@repo/shared/server";
import mongoose, { Types } from "mongoose";
import { Session } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";
import { enforceNextIpRateLimit, enforceNextUserRateLimit } from '@/lib/helpers/NextRateLimitHelpers';

const createBuyCreditOrderBodySchema = z.object({
    creditPackId: z.string().min(1),
})
export async function POST(request: NextRequest): Promise<NextResponse> {
    const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, INIT_CREDITS_PAYMENT_IP_KEY);
    if (ipRateLimitResponse1) return ipRateLimitResponse1;
    const ip = getClientIp(request.headers);
    const authSession: Session | null = await auth();
    if (!authSession)
        return failResponse(
            { message: "Unauthorized", ip: ip },
            401,
            "Unauthorized",
            undefined,
            true
        );

    const userRateLimitResponse2 = await enforceNextUserRateLimit(authSession.user.id, INIT_CREDITS_PAYMENT_USER_KEY);
    if (userRateLimitResponse2) return userRateLimitResponse2;
    const user: ISessionUser = authSession?.user;
    const userId = user?.id;
    try {
        const body = await parseNextRequestBody(request, createBuyCreditOrderBodySchema);
        if (!body.ok) {
            return body.response
        }
        const { creditPackId } = body.data;
        if (!validateMongooseId({ creditPackId })) {
            return failResponse(
                { message: "Invalid credit pack ID" },
                400,
                "Invalid credit pack ID",
                undefined,
                true
            );
        }
        await connectDB(process.env.MONGODB_URI!);
        const creditPack: ICreditPack | null = await CreditPack.findById(creditPackId).lean().exec();
        if (!creditPack) {
            logger.warn(`Credit pack not found for ID`, { creditPackId })
            return failResponse(
                { message: "Credit pack not found" },
                404,
                "Credit pack not found",
                undefined,
                true
            );
        }

        const price: number = Number(creditPack.priceInr);
        if (!Number.isFinite(price) || price <= 0) {
            console.log("Invalid Course Price", price);
            return failResponse({
                message: "Invalid credit pack price",
            },
                400,
                "Invalid credit pack price",
                undefined,
                true
            );
        };

        // Razorpay

        const amountInPaise: number = Math.round(price * 100);
        const chargedPrice: number = amountInPaise / 100; 
        const orderId: Types.ObjectId = new mongoose.Types.ObjectId()
        const paymentDbId: Types.ObjectId = new mongoose.Types.ObjectId();
        const shortReceipt: string = `ord-credit-${orderId.toString()}`;
        const razorpayOrder = await getRazorpay().createOrder({
            amountInPaise,
            receipt: shortReceipt,
            notes: {
                orderId: orderId.toString(),
                paymentId: paymentDbId.toString(),
                userId: userId.toString(),
                creditPackId: creditPackId.toString(),
                createdAt: new Date().toISOString()

            }
        });
        const session = await mongoose.startSession();
        try {

            await session.withTransaction(async () => {
                await Payment.create([
                    {
                        _id: paymentDbId,
                        amount: chargedPrice,
                        paymentBy: userId,
                        paymentOf: creditPack._id,
                        paymentMethod: "Razorpay",
                        paymentOnModel: "CreditPack",
                        razorpayOrderId: razorpayOrder.id,
                        paymentStatus: PAYMENT_STATUS.PENDING,
                    }
                ], { session });
                await Order.create([
                    {
                        _id: orderId,
                        user: userId,
                        orderItems: [
                            {
                                itemType: 'creditPack',
                                item: creditPack._id,
                                price: chargedPrice,
                            },
                        ],
                        totalPrice: chargedPrice,
                        razorpayOrderId: razorpayOrder.id,
                        status: ORDER_STATUS.PENDING,
                    }
                ], { session })
            })
        } finally {
            await session.endSession();
        }
        return successResponse({
            orderId: orderId.toString(),
            razorpayOrderId: razorpayOrder.id,
            amount: chargedPrice,
            currency: "INR",
        }, 200, 'Request succeeded', undefined, true)

    } catch (initError: unknown) {
        const message =
            initError instanceof Error
                ? initError.message
                : "Unknown error in initiate payment service";
        logger.error("Error in initiate payment", { error: initError, message });
        return failResponse(
            {
                success: false,
                message: `Failed to initiate payment`,
            },
            500,
            `Failed to initiate payment`,
            undefined,
            true
        );
    }
}
