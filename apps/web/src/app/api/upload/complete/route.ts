import { NextResponse } from "next/server";
import { logger, UPLOAD_COMPLETE_IP_KEY, UPLOAD_SESSION } from "@repo/shared/server";
import { CustomNextRequest } from "@/types/server";
import {
  getCached,
  setCached,
  CACHE_TTL,
} from "@repo/shared/config/redisConfig/cache-helper";
import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import z from "zod";
import { parseNextRequestBody } from "@/lib/helpers/bodyValidatoryHelper";
import { enforceNextIpRateLimit } from '@/lib/helpers/NextRateLimitHelpers';

interface UploadSession {
  uploadId: string;
  fileName: string;
  fileSize: number;
  uploadedBytes: number;
  lastChunkIndex: number;
  status: string;
  createdAt: number;
}
const completeRequestBodySchema: z.ZodType<{ uploadId: string; url: string }> =
  z
    .object({
      uploadId: z.string().uuid(),
      url: z.string().url("Invalid URL"),
    })
    .strict();

export async function POST(request: CustomNextRequest): Promise<NextResponse> {
  try {
    const ipRateLimitResponse1 = await enforceNextIpRateLimit(request, UPLOAD_COMPLETE_IP_KEY);
    if (ipRateLimitResponse1) return ipRateLimitResponse1;
    const body = await parseNextRequestBody(request, completeRequestBodySchema); // This validate and parse the body according to the schema
    if (!body.ok) return body.response;
    const { uploadId, url } = body.data;

    if (!uploadId || !url) {
      logger.error(`Missing required fields for uploadId:`, { uploadId, url });
      return failResponse("Missing required fields", 400, "MISSING_FIELDS");
    }
    const existing = await getCached<UploadSession>(
      UPLOAD_SESSION.namespace,
      uploadId
    );
    if (!existing) {
      return failResponse(
        { error: "Upload session not found" },
        404,
        "Upload session not found",
        undefined,
        true
      );
    }

    const updated: UploadSession & { url: string } = {
      ...existing,
      status: "completed",
      url,
    };
    await setCached(
      UPLOAD_SESSION.namespace,
      uploadId,
      updated,
      CACHE_TTL.LONG
    ); // 1 hour expiration
    let data = { url, uploadId };
    logger.info(`Upload completed for uploadId: `, { uploadId, url });
    return successResponse(data, 200, "Upload marked as completed");
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "An unknown error occurred";
    logger.error("Error completing upload:", { error: message });
    return failResponse({ error: message }, 500, message, undefined, true);
  }
}
