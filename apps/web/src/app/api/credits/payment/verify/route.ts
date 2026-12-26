import { auth } from "@/auth";
import { parseNextRequestBody } from "@/lib/helpers/bodyValidatoryHelper";
import { failResponse, successResponse } from "@/lib/helpers/failResponseHelper";
import { workerApiLinks } from "@/utils/workerApiLinks";
import { getRazorpay, PaymentError, verifyAndSettle, verifyCheckoutSignature } from "@repo/payment";
import { connectDB, logger, passJobToWorker, VERIFY_CREDITS_PAYMENT_IP_KEY, VERIFY_PAYMENT_USER_KEY, getClientIp } from "@repo/shared/server";
import { Session } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";
import { enforceNextIpRateLimit, enforceNextUserRateLimit } from '@/lib/helpers/NextRateLimitHelpers';

const verifyCreditPaymentBodySchema = z.object({
    orderId: z.string().regex(/^order_[A-Za-z0-9]+$/),
    paymentId: z.string().regex(/^pay_[A-Za-z0-9]+$/),
    signature: z.string().regex(/^[a-f0-9]{64}$/),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
    const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, VERIFY_CREDITS_PAYMENT_IP_KEY);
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

    const userId: string = authSession.user.id;
    const userRateLimitResponse2 = await enforceNextUserRateLimit(authSession.user.id, VERIFY_PAYMENT_USER_KEY);
    if (userRateLimitResponse2) return userRateLimitResponse2;
    const body = await parseNextRequestBody(request, verifyCreditPaymentBodySchema);
    if (!body.ok) return body.response;
    const { orderId, paymentId, signature } = body.data;
    let signatureVerified: boolean = false;
    console.log("Signature verified status", signatureVerified)
    try {
        if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
            logger.warn("Invalid payment Signature", { orderId, paymentId, userId });
            return failResponse(
                {
                    error: "Invalid Payment Signature",
                    messge: "Invalid Payment Signature",
                },
                400,
                "Invalid Payment Signature",
                undefined,
                true
            );
        }
        signatureVerified = true;
        console.log("Signature verified status", signatureVerified)
        const razorpayPayment = await getRazorpay().fetchPayment(paymentId);
        if (razorpayPayment.order_id !== orderId) {
            return failResponse(
                { message: "Payment does not match the order" },
                400,
                "Payment does not match the order",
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
                `Payment is not captured (status: ${razorpayPayment.status})`,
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
                "Payment not found",
                undefined,
                true
            );
        }
        return successResponse({ outcome }, 200, 'Request succeeded', undefined, true);
    } catch (verifyError: unknown) {
        console.log("This is verify credits payment error", verifyError)
        console.log("This is a message in verify credits payment error", verifyError instanceof Error ? verifyError.message : verifyError)
        if (verifyError instanceof PaymentError) {
            logger.warn("Payment verify rejected", { error: verifyError });
            return failResponse(
                { message: verifyError.message },
                verifyError.status,
                verifyError.message,
                undefined,
                true
            );
        }
        if (!process.env.WORKER_URL || !process.env.INTERNAL_AUTH_SECRET) {
            logger.error("Error verifying payment", { error: verifyError });
            return failResponse(
                {
                    success: false,
                    message: `Payment verification failed`,
                },
                500,
                `Payment verification failed`,
                undefined,
                true
            );
        }
        logger.error("Error verifying payment", { error: verifyError });
        if (signatureVerified) {
            try {
                await passJobToWorker(
                    workerApiLinks.payment.settlePayment,
                    { razorpayPaymentId: paymentId, userId }
                );
            } catch (workerError: unknown) {
                logger.error("Could not settle queue settle retry", {
                    orderId,
                    workerError,
                });
            }
        }
        const message: string = signatureVerified
            ? "Payment received. We are confirming it."
            : "Payment verification failed";
        logger.error("Error verifying payment", { message });
        return failResponse(
            {
                success: false,
                message,
            },
            500,
            message,
            undefined,
            true
        );
    }
}