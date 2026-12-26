import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import { NextResponse } from "next/server";
import { ISessionUser, User, UserToken, USER_PASSWORD_RESET_IP_KEY, getClientIp } from "@repo/shared/server";
import { connectDB } from "@repo/shared/server";
import { logger } from "@repo/shared/server";
import { CustomNextRequest } from "@/types/server";
import crypto from "crypto";
import mongoose from "mongoose";
import { Session } from "next-auth";
import { auth } from "@/auth";
import { parseNextRequestBody } from "@/lib/helpers/bodyValidatoryHelper";
import { z } from "zod";
import { enforceNextIpRateLimit } from '@/lib/helpers/NextRateLimitHelpers';
const resetPasswordBodySchema = z.object({ email: z.string().email() });

export async function POST(request: CustomNextRequest): Promise<NextResponse> {
  const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, USER_PASSWORD_RESET_IP_KEY);
  if (ipRateLimitResponse1) return ipRateLimitResponse1;
  const ip = getClientIp(request.headers);

  await connectDB(process.env.MONGODB_URI!);
  const session = await mongoose.startSession();
  try {
    const body = await parseNextRequestBody(request, resetPasswordBodySchema);
    if (!body.ok) return body.response;
    const { email } = body.data;
    const authSession: Session | null = await auth();
    if (!authSession)
      return failResponse(
        { message: "Unauthorized", ip: ip },
        401,
        "Unauthorized",
        undefined,
        true
      );
    const sessionUser: ISessionUser | null = authSession?.user;
    const existingUser = await User.findOne({ email })
      .select("_id email")
      .exec();
    // const { userId } = await request.json();
    if (!existingUser) {
      logger.info("User not found");
      return successResponse(
        {
          message:
            "If an account exists, a reset link has been sent to your email",
        },
        200,
        "If an account exists, a reset link has been sent to your email",
        undefined,
        true
      );
    }
    session.startTransaction();
    await UserToken.deleteMany({
      userId: existingUser._id,
      type: "reset",
    })
      .session(session)
      .exec();
    const resetToken: string = crypto.randomBytes(32).toString("hex");
    const hashedToken: string = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    const newToken = new UserToken({
      userId: existingUser._id,
      token: hashedToken,
      type: "reset",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      isUsed: false,
    });
    await newToken.save({ session });
    await session.commitTransaction();
    logger.info("Email sent successfully to ", { email });
    logger.info("Password reset token generated", {
      userId: existingUser._id,
    });
    return successResponse(
      {
        message:
          "If an account exists, a reset link has been sent to your email",
      },
      200,
      "If an account exists, a reset link has been sent to your email",
      undefined,
      true
    );
  } catch (error: unknown) {
    await session.abortTransaction();
    const message: string =
      error instanceof Error ? error.message : "Unknown error";
    logger.error("Something went wrong:", { message });
    return failResponse({ message }, 500, message, undefined, true);
  } finally {
    await session.endSession();
  }
}
