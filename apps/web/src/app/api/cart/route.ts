import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import { NextRequest, NextResponse } from "next/server";
import { Cart, CART_IP_KEY, connectDB, User, logger, validateMongooseId, getClientIp } from "@repo/shared/server";
import { CustomNextRequest, ISessionUser } from "@/types/server";
import { auth } from "@/auth";
import { Session } from "next-auth";
import { enforceNextIpRateLimit } from '@/lib/helpers/NextRateLimitHelpers';
export async function GET(request: CustomNextRequest): Promise<NextResponse> {
  const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, CART_IP_KEY);
  if (ipRateLimitResponse1) return ipRateLimitResponse1;
  const ip = getClientIp(request.headers);
  await connectDB(process.env.MONGODB_URI!);
  // logger.debug('Fetch cart controller called');
  try {
    const authSession: Session | null = await auth();
    if (!authSession)
      return failResponse(
        { message: "Unauthorized", ip: ip },
        401,
        "Unauthorized",
        undefined,
        true
      );
    const user: ISessionUser | null = authSession?.user;
    let userId = user?.id;
    const isUserIdValid = validateMongooseId({ userId: userId });
    const [cartDB] = await Promise.all([
      Cart.findOne({ user: userId }).populate("courses").lean(),
    ]);
    if (!user || !isUserIdValid)
      return failResponse(
        { message: "Unauthorized", ip: ip },
        401,
        "Unauthorized",
        undefined,
        true
      );

    if (!cartDB)
      return successResponse(
        { message: "Cart is empty" },
        200,
        "Cart is empty",
        undefined,
        true
      );
    return successResponse(cartDB, 200, 'Request succeeded', undefined, true);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    logger.error("Error in Fetching Cart", { error });
    return failResponse(
      { message: `Internal Server Error:${message}` },
      500,
      `Internal Server Error:${message}`,
      undefined,
      true
    );
  }
}
