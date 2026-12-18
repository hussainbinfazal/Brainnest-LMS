import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import { CustomNextRequest, IFacets } from "@/types/server";
import { serializeDocument } from "@/utils/serializer/serializeDocument";
import {
  connectDB,
  Course,
  COURSES_FACETS,
  ICategory,
  logger,
} from "@repo/shared/server";
import {
  CACHE_TTL,
  getCached,
  setCached,
} from "@repo/shared/config/redisConfig/cache-helper";
import { NextResponse } from "next/server";
export async function GET(
  request: CustomNextRequest,
  response: NextResponse
): Promise<NextResponse> {
  try {
    await connectDB(process.env.MONGODB_URI!);
    const cached = getCached(COURSES_FACETS.namespace, COURSES_FACETS.id);
    if (cached) {
      return successResponse(
        { message: "Facets data grouped successfully", data: cached },
        200,
        "Facets data grouped successfully",
        undefined,
        true
      );
    }
    const facets: IFacets[] = await Course.aggregate([
      {
        $facet: {
          categories: [
            { $group: { _id: "$category", count: { $sum: 1 } } },
            {
              $lookup: {
                from: "categories",
                localField: "_id",
                foreignField: "_id",
                as: "category",
              },
            },
          ],
          //[{_id:"category id",count:1},{category:[{name:"category name",_id:"category id"}]}]
          languages: [{ $group: { _id: "$language" } }], //["english","Hindi"]
          levels: [{ $group: { _id: "$level" } }], //["beginner","intermediate","advanced"]
        },
      },
    ]);

    if (facets.length) {
      const data = {
        categories: facets[0].categories,
        languages: facets[0].languages,
        levels: facets[0].levels,
      };
      const serializedFacets = serializeDocument(data);
      await setCached<IFacets>(
        COURSES_FACETS.namespace,
        COURSES_FACETS.id,
        serializedFacets,
        CACHE_TTL.VERY_LONG
      );
      return successResponse(
        { success: true, serializedFacets },
        200,
        'Request succeeded',
        undefined,
        true
      );
    }
    return successResponse(
      { success: true, data: [] },
      200,
      'Request succeeded',
      undefined,
      true
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "An unknown error occurred";
    logger.error("Error in fetching facets", { message });
    return failResponse({ error: message }, 500, message, undefined, true);
  }
}

// {
//   categories: [ { _id: catA, count: 2, category: [{name: "Dev", ...}] }, { _id: catB, count: 1, category: [...] } ],
//   languages: [ { _id: "English" }, { _id: "Hindi" } ],
//   levels: [ { _id: "Beginner" }, { _id: "Advanced" } ]
// }
