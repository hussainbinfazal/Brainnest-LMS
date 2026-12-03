import { auth } from "@/auth";
import { parseBody } from "@/lib/helpers/bodyValidatoryHelper";
import { failResponse } from "@/lib/helpers/failResponseHelper";
import { getRazorpay, verifyAndSettle, verifyCheckoutSignature } from "@repo/payment";
import { checkIp, checkUser, connectDB, logger, VERIFY_CREDITS_PAYMENT_IP_KEY, VERIFY_PAYMENT_USER_KEY } from "@repo/shared/server";
import { Session } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";

const verifyCreditPaymentBodySchema = z.object({
    orderId: z.string().regex(/^order_[A-Za-z0-9]+$/),
    paymentId: z.string().regex(/^pay_[A-Za-z0-9]+$/),
    signature: z.string().regex(/^[a-f0-9]{64}$/),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
    const { allowed, retryAfterSec, ip } = await checkIp(request, VERIFY_CREDITS_PAYMENT_IP_KEY.namespace, VERIFY_CREDITS_PAYMENT_IP_KEY.max, VERIFY_CREDITS_PAYMENT_IP_KEY.windowSec);
    if (!allowed) {
        return failResponse({ message: 'Too many requests' }, 429, undefined, { "Retry-After": String(retryAfterSec) }, true);
    };
    const authSession: Session | null = await auth();
    if (!authSession)
        return failResponse(
            { message: "Unauthorized", ip: ip },
            401,
            undefined,
            undefined,
            true
        );

    const userId: string = authSession.user.id;
    const { allowed: isUserAllowed, retryAfterSec: retryAfter } = await checkUser(
        authSession.user.id,
        VERIFY_PAYMENT_USER_KEY.namespace,
        VERIFY_PAYMENT_USER_KEY.max,
        VERIFY_PAYMENT_USER_KEY.windowSec
    );
    if (!isUserAllowed) {
        logger.warn("Too many requests in order status route", {
            user: authSession.user.id,
        });
        return failResponse(
            { message: "Too many requests" },
            429,
            undefined,
            { "Retry-After": String(retryAfter) },
            true
        );
    }
    const body = await parseBody(request, verifyCreditPaymentBodySchema);
    if (!body.ok) return body.response;
    const { orderId, paymentId, signature } = body.data;
    let signatureVerified: boolean = false;
    try {
        if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
            logger.warn("Invalid payment Signature", { orderId, paymentId, userId });
            return failResponse(
                {
                    error: "Invalid Payment Signature",
                    messge: "Invalid Payment Signature",
                },
                400,
                undefined,
                undefined,
                true
            );
        }
        signatureVerified = true;
        const razorpayPayment = await getRazorpay().fetchPayment(paymentId);
        if (razorpayPayment.order_id !== orderId) {
            return failResponse(
                { message: "Payment does not match the order" },
                400,
                undefined,
                undefined,
                true
            );
        }
        if (razorpayPayment.status !== "captured") {
            return failResponse(
                {
                    message: `Payment is not captured (status: ${razorpayPayment.status})`,
                },
                409,
                undefined,
                undefined,
                true
            );
        }

        await connectDB(process.env.MONGODB_URI!);
        const outcome = await verifyAndSettle({
            userId: userId,
            razorpayOrderId: orderId,
            razorpayPaymentId: paymentId,
            razorpaySignature: signature,
            paymentMethod: razorpayPayment.method,
            amountInPaise: Number(razorpayPayment.amount),
        });
        if (outcome === "not_found") {
            return failResponse(
                { message: "Payment not found" },
                404,
                undefined,
                undefined,
                true
            );
        }

    }