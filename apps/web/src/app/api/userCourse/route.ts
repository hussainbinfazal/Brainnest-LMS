import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import { auth } from "@/auth";
import { getAllUserCourseByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedUserCourse";
import { CUserCourse } from "@/types/client";
import { CustomNextRequest } from "@/types/server";
import { ISessionUser, logger, USER_COURSE_LIST, USER_COURSE_LIST_IP_KEY, getClientIp } from "@repo/shared/server";
import { getCached } from "@repo/shared/config/redisConfig/cache-helper";
import { Session } from "next-auth";
import { NextResponse } from "next/server";
import { enforceNextIpRateLimit } from '@/lib/helpers/NextRateLimitHelpers';

export async function GET(request: CustomNextRequest): Promise<NextResponse> {
  const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, USER_COURSE_LIST_IP_KEY);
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
  const user: ISessionUser | null = authSession?.user;
  if (!user) {
    logger.info("Unauthorized access", { ip: ip });
    return failResponse(
      { message: "Unauthorized", data: [] },
      401,
      "Unauthorized",
      undefined,
      true
    );
  }
  const { searchParams } = new URL(request.url);
  const userId: string | null = searchParams.get("userId");
  const cached = await getCached<CUserCourse[]>(
    USER_COURSE_LIST.namespace,
    userId!
  );
  if (cached)
    return successResponse(
      { message: "User course route", data: cached },
      200,
      "User course route",
      undefined,
      true
    );
  try {
    const authUserCourses = await getAllUserCourseByIdWithCache(userId!);
    logger.info("All User Courses Fetched Successfully ", {
      totalUserCourses: authUserCourses.length,
    });
    return successResponse(
      { message: "User course route", data: authUserCourses },
      200,
      "User course route",
      undefined,
      true
    );
  } catch (error: unknown) {
    const message: string =
      error instanceof Error
        ? error.message
        : "Something went wrong in User course route";
    logger.error("Error in All User course route", { error, message });
    return failResponse(
      { message: "Something went wrong", data: [] },
      500,
      "Something went wrong",
      undefined,
      true
    );
  }
}
