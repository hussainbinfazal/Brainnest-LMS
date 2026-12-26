import { auth } from "@/auth";
import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import { getErrorMessage } from "@repo/shared";
import { AUTH_USER, connectDB, invalidateCached, ISessionUser, IUser, logger, UPDATE_TO_INSTRUCTOR_IP_KEY, UPDATE_TO_INSTRUCTOR_USER_KEY, User, validateMongooseId } from "@repo/shared/server";
import { Session } from "next-auth";
import { NextRequest } from "next/server";
import { enforceNextIpRateLimit, enforceNextUserRateLimit } from '@/lib/helpers/NextRateLimitHelpers';

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ userId: string | string[] }> }
) {
  const params = await context.params;
  const paramsUserId = Array.isArray(params.userId)
    ? params.userId[0]
    : params.userId; //Store States
  try {
    const authSession: Session | null = await auth(); //Validate User Session
    if (!authSession?.user.id)
      return failResponse(
        { message: "Unauthorized" },
        401,
        "Unauthorized",
        undefined,
        true
      );
    if (!validateMongooseId({ userId: paramsUserId }))
      return failResponse(
        { message: "Invalid User" },
        400,
        "Invalid User",
        undefined,
        true
      );
    const authUser: ISessionUser = authSession.user;
    const authUserId = authUser.id;

    const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, UPDATE_TO_INSTRUCTOR_IP_KEY);
    if (ipRateLimitResponse1) return ipRateLimitResponse1;

    const userRateLimitResponse2 = await enforceNextUserRateLimit(authUserId, UPDATE_TO_INSTRUCTOR_USER_KEY);
    if (userRateLimitResponse2) return userRateLimitResponse2;
    if (authUserId !== paramsUserId)
      return failResponse(
        { message: "Unauthorized" },
        401,
        "Unauthorized",
        undefined,
        true
      );
    await connectDB(process.env.MONGODB_URI);
    const updatedUser: null = await User.findByIdAndUpdate(
      paramsUserId,
      { role: "instructor" },
      { new: true }
    );
    if (!updatedUser)
      return failResponse(
        { message: "User not found" },
        404,
        "User not found",
        undefined,
        true
      );
    logger.info("User's Role updated successfully", { userId: paramsUserId });
    let data: Record<any, any> = {
      updatedUser,
    };
    await invalidateCached(AUTH_USER.namespace, authUser.id);
    return successResponse(
      data,
      200,
      "User updated successfully",
      undefined,
      true
    );
  } catch (error: unknown) {
    console.log("This is the error in update to instructor route", error);
    const message = getErrorMessage(
      error,
      "Error in updating user role on server"
    );
    logger.error(`Error in updating user :`, { message, error });
    return failResponse({ message }, 500, message, undefined, true);
  }
}
