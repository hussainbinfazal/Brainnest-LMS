import { auth } from "@/auth";
import { parseNextRequestBody } from "@/lib/helpers/bodyValidatoryHelper";
import { failResponse, successResponse } from "@/lib/helpers/failResponseHelper";
import { getUserCourseWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedCourse";
import { serializeCourses } from "@/utils/serializer/course.Serializer";
import { checkIp, connectDB, ENROLLED_USER_COURSES_IP_KEY, ISessionUser, logger } from "@repo/shared/server";
import { Session } from "next-auth";
import { NextRequest, NextResponse } from "next/server";


export async function GET(request: NextRequest): Promise<NextResponse> {
    const session: Session | null = await auth()
    if (!session?.user) {
        return failResponse({ message: 'Unauthorized' }, 401, 'Unauthorized', undefined, true)
    }
    const userId: string = session.user.id;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams?.get("page") || "1") || 1;
    const limit = parseInt(searchParams?.get("limit") || "5") || 5;

    const skip = Number(page - 1) * limit;

    // [[categoryId?],[subCategoriesIds?]]
    if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        !Number.isInteger(skip) ||
        skip < 0
    ) {
        logger.warn("Invalid parameters for fetching courses", {
            page,
            limit,
            skip,
        });
        throw new Error("Invalid parameters for fetching courses");
    }
    //Custom query to fetch course by on the basis of params.
    const { allowed, retryAfterSec, ip } = await checkIp(
        request,
        ENROLLED_USER_COURSES_IP_KEY.namespace,
        ENROLLED_USER_COURSES_IP_KEY.max,
        ENROLLED_USER_COURSES_IP_KEY.windowSec
    );
    if (!allowed)
        return failResponse(
            { message: "Too many requests" },
            429,
            "Too many requests",
            { "Retry-After": String(retryAfterSec) },
            true
        );
    try {
        const response = await getUserCourseWithCache(userId, page, limit);
        return successResponse(
            {
                message: "Courses Fetched Succesfully",
                data: { ...response },
            },
            200,
            "Courses Fetched Succesfully",
            undefined,
            true
        );
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.log("This is the error on Fetch Paginated Courses", error, message);
        logger.error("Error fetching courses:", { error: message });
        return failResponse(
            { message: ` Error fetching courses` },
            500,
            ` Error fetching courses`,
            undefined,
            true
        );
    }
}
