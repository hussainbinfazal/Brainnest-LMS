import { auth } from "@/auth";
import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import { connectDB, ISessionUser, logger, Order, Payment, PAYMENT_STATUS_IP_KEY, PAYMENT_STATUS_USER_KEY, getClientIp } from "@repo/shared/server";
import { Session } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { enforceNextIpRateLimit, enforceNextUserRateLimit } from '@/lib/helpers/NextRateLimitHelpers';
// Next must never cache this route: its answer changes when the webhook settles
export const dynamic = "force-dynamic";

export const orderStatusQuerySchema = z.object({
  razorpayOrderId: z
    .string()
    .min(1, { message: "Razorpay order id is required" }),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, PAYMENT_STATUS_IP_KEY);
    if (ipRateLimitResponse1) return ipRateLimitResponse1;
    const ip = getClientIp(request.headers);
    const authSession: Session | null = await auth();
    const userInSession: ISessionUser | null = authSession?.user ?? null;
    if (!userInSession?.id)
      return failResponse(
        { message: "Unauthorized", ip: ip },
        401,
        "Unauthorized",
        undefined,
        true
      );
    const parsedQuery = orderStatusQuerySchema.safeParse({
      razorpayOrderId:
        request.nextUrl.searchParams.get("razorpayOrderId") ?? undefined,
    });
    if (!parsedQuery.success) {
      return failResponse(
        { message: "Invalid request data." },
        400,
        "Invalid request data.",
        undefined,
        true
      );
    }

    const userRateLimitResponse2 = await enforceNextUserRateLimit(userInSession.id, PAYMENT_STATUS_USER_KEY);
    if (userRateLimitResponse2) return userRateLimitResponse2;
    await connectDB(process.env.MONGODB_URI!);
    const payment = await Payment.findOne({
      // Razorpay order id from the validated query
      razorpayOrderId: parsedQuery.data.razorpayOrderId,
      // Ownership check: users only see their own payments
      user: userInSession.id,
      // Fetch only the status field
    })
      .select("paymentStatus")
      .lean()
      .exec();
    // Unknown and not-yours give the same 404, so nothing leaks
    if (!payment)
      return failResponse(
        { message: "Payment not found" },
        404,
        "Payment not found",
        undefined,
        true
      );
    // Already "Pending" | "Completed" | "Failed", so no string juggling
    return successResponse(
      { status: payment.paymentStatus },
      200,
      'Request succeeded',
      undefined,
      true
    );
  } catch (error: unknown) {
    logger.error("Error in order status route", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return failResponse(
      { message: "Something went wrong" },
      500,
      "Something went wrong",
      undefined,
      true
    );
  }
}
