import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import mongoose, { QueryFilter } from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import {
  COURSES_FILTERED_BY_PARAMS,
  Course,
  connectDB,
  logger,
} from "@repo/shared/server";
import { ICourse } from "@repo/shared/server";
import { CustomNextRequest, IGetCourseByParamsResponse } from "@/types/server";
import {
  CACHE_TTL,
  getCached,
  setCached,
} from "@repo/shared/config/redisConfig/cache-helper";
import { serializeCourses } from "@/utils/serializer/course.Serializer";

export async function GET(request: CustomNextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams?.get("page") || "1") || 1;
  const limit = parseInt(searchParams?.get("limit") || "5") || 5;
  const skip = Number(page - 1) * limit;

  const category = searchParams?.get("category");
  const childCategories = searchParams?.getAll("childCategories");
  const languages = searchParams?.getAll("languages");
  const levels = searchParams?.getAll("levels");
  const categoryIds: (string | mongoose.Types.ObjectId)[] = [
    ...(category ? [category] : []), //single Id
    ...childCategories.map((id) => new mongoose.Types.ObjectId(id)), //subcategories Id
  ];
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
  const query: QueryFilter<ICourse> = {};
  if (categoryIds.length > 0) query.category = { $in: categoryIds };
  if (languages.length > 0) query.language = { $in: languages };
  if (levels.length > 0) query.levels = { $in: levels };

  const cacheId = `page-${page}-limit:${limit}-cat:${[...categoryIds].sort().join(",")}-lang:${[...languages].sort().join(",")}-level:${[...levels].sort().join(",")}`; //Dynamic Conditional Cache Key
  const cached = await getCached<IGetCourseByParamsResponse>(
    COURSES_FILTERED_BY_PARAMS.namespace,
    cacheId
  );
  if (cached) {
    logger.info("Courses fetched from cache", {
      page,
      limit,
      skip,
      courseCount: cached.paginatedCourses.length,
    });
    return successResponse(
      {
        message: "Courses Fetched Successfully",
        data: cached.paginatedCourses,
        currentPage: cached.currentPage,
        hasNextPage: cached.hasNextPage,
        hasPrevPage: cached.hasPrevPage,
        totalPages: cached.totalPages,
        totalCourses: cached.totalCourses,
      },
      200,
      "Courses Fetched Successfully",
      undefined,
      true
    );
  }
  await connectDB(process.env.MONGODB_URI!);
  try {
    const [totalCourseDoc, coursesInDB] = await Promise.all([
      Course.countDocuments({ query, isDeleted: false }).lean().exec(),
      Course.find({ query, isDeleted: false })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
    ]);
    const totalCourses: number = totalCourseDoc;
    const courses: ICourse[] = coursesInDB;
    const totalPages: number = Math.ceil(totalCourses / limit);
    const hasNextPage: boolean = page < totalPages;
    const hasPrevPage: boolean = page > 1;
    if (!courses || courses.length === 0) {
      logger.info("No courses matched filters ", {
        page,
        limit,
        category,
        childCategories,
        languages,
        levels,
      });
      return successResponse(
        {
          message: "No courses Found",
          data: [],
          currentPage: page,
          hasNextPage: false,
          hasPrevPage,
          totalPages: 0,
          totalCourses: 0,
        },
        200,
        "No courses Found",
        undefined,
        true
      );
    }
    console.log(
      "These are the courses on pagination/api------------------------------------->>>>>>>>>>>>>>>>>>>",
      courses
    );
    logger.info("Courses fetched successfully", { totalCourses, page, limit });
    const responseData: IGetCourseByParamsResponse = {
      paginatedCourses: serializeCourses(courses),
      currentPage: page,
      hasNextPage,
      hasPrevPage,
      totalPages: totalPages,
      totalCourses: totalCourses,
    };
    await setCached(
      COURSES_FILTERED_BY_PARAMS.namespace,
      cacheId,
      responseData,
      CACHE_TTL.MEDIUM
    );
    return successResponse(
      {
        message: "Courses Fetched Succesfully",
        data: serializeCourses(courses),
        currentPage: page,
        hasNextPage,
        hasPrevPage,
        totalPages,
        totalCourses,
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


///api sync karna hai 