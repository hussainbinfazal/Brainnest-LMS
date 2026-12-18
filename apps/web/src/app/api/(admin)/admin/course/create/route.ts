import {
  failResponse,
  successResponse,
} from "@/lib/helpers/failResponseHelper";
import { NextRequest, NextResponse } from "next/server";
import {
  Topic,
  Section,
  Lesson,
  connectDB,
  Course,
  Category,
  IFaq,
  CreateSectionType,
  checkUser,
  ADMIN_COURSE_CREATE_USER_KEY,
  invalidateCached,
  COURSES_ALL,
  passJobToWorker,
} from "@repo/shared/server";
import {
  ICategory,
  ICourse,
  ILesson,
  ISection,
  ITopic,
} from "@repo/shared/server";
import { CustomNextRequest, ISessionUser } from "@/types/server";
import { logger } from "@repo/shared/server";
import mongoose, { Types } from "mongoose";
import { validateMongooseId } from "@/utils/fieldsValidation/idValidator/idValidator";
import { Session } from "next-auth";
import { auth } from "@/auth";
import { parseNextRequestBody } from "@/lib/helpers/bodyValidatoryHelper";
import { ADMIN_COURSE_CREATE_IP_KEY, checkIp } from "@repo/shared/server";
// import { uploadFolder } from "@/utils/upload/uploadSubFolderCreation";
import {
  PENDING_LECTURES_SUBFOLDER,
  PENDING_PREVIEW_LECTURES_SUBFOLDER,
  PENDING_PREVIEW_VIDEO_SUBFOLDER,
  PENDING_THUMBNAIL_SUBFOLDER,
  TOPIC_FOLDER,
  toSlug,
  toMp3Url,
  uploadFolder,
  uploadTargetPublicId,
  IMovedAsset,
} from "@repo/shared";
import { createCourseSchema } from "@/utils/fieldsValidation/Client/courseSchemaValidation";
import {
  AssetError,
  moveAssets,
  // MovedAsset,
  PendingAsset,
  rollbackMoves,
  verifyAssets,
} from "@/utils/CloudinaryAssets";
import { workerApiLinks } from "@/utils/workerApiLinks";

///TODO
//1) Implement pending video, lesson and coverImage functionality;
//2)

///Slug Helper

export async function POST(request: CustomNextRequest): Promise<NextResponse> {
  const { allowed, retryAfterSec, ip } = await checkIp(
    request,
    ADMIN_COURSE_CREATE_IP_KEY.namespace,
    ADMIN_COURSE_CREATE_IP_KEY.max,
    ADMIN_COURSE_CREATE_IP_KEY.windowSec
  );
  if (!allowed)
    return failResponse(
      { message: "Too many requests" },
      429,
      "Too many requests",
      { "Retry-After": String(retryAfterSec) },
      true
    );
  let createdCourse: unknown;
  let transcriptionQueued = false;

  ///Every asset that must move out of the pending folders

  const authSession: Session | null = await auth();
  if (!authSession)
    return failResponse(
      { message: "Unauthorized", ip: ip },
      401,
      "Unauthorized",
      undefined,
      true
    );
  const userInSession: ISessionUser | null = authSession?.user;
  const parsedBody = await parseNextRequestBody(request, createCourseSchema);
  if (!parsedBody.ok) return parsedBody.response;
  const body = parsedBody.data;

  const courseId = new Types.ObjectId();
  if (!userInSession || !validateMongooseId({ userId: userInSession.id })) {
    logger.warn("Unauthorized access attempt to create course", { ip: ip });
    return failResponse(
      { message: "Unauthorized" },
      401,
      "Unauthorized",
      undefined,
      true
    );
  }
  logger.info("This is the user is attempting to create course ", {
    name: userInSession.name,
    id: userInSession.id,
  });
  const sessionUserId: string = userInSession.id;

  const {
    allowed: isUserAllowed,
    remaining: remainingAttempts,
    retryAfterSec: retryAfter,
  } = await checkUser(
    userInSession.id,
    ADMIN_COURSE_CREATE_USER_KEY.namespace,
    ADMIN_COURSE_CREATE_USER_KEY.max,
    ADMIN_COURSE_CREATE_USER_KEY.windowSec
  );

  if (!isUserAllowed) {
    return failResponse(
      { message: "Too many requests" },
      429,
      "Too many requests",
      { "Retry-After": String(retryAfter) },
      true
    );
  }
  const pendingAssets: PendingAsset[] = [
    ///Course cover is an image ( the old code treated it as a video)
    {
      publicId: body.coverPublicId,
      kind: "image",
      pendingPrefix: uploadFolder(
        TOPIC_FOLDER["thumbnail"],
        PENDING_THUMBNAIL_SUBFOLDER
      ),
      targetPublicId: uploadTargetPublicId(
        TOPIC_FOLDER["thumbnail"],
        courseId.toString()
      ),
    },
    ///// Course preview video
    {
      publicId: body.previewVideoPublicId,
      kind: "video",
      pendingPrefix: uploadFolder(
        TOPIC_FOLDER["preview-video"],
        PENDING_PREVIEW_VIDEO_SUBFOLDER
      ),
      targetPublicId: uploadTargetPublicId(
        TOPIC_FOLDER["preview-video"],
        courseId.toString()
      ),
    },
    ///// lesson Lecture Videos
  ];
  body.sections.forEach((section, sIdx) => {
    section.lessons.forEach((lesson, lIdx) => {
      // Unique folder per lesson so names never collide
      const lessonFinal = uploadTargetPublicId(
        TOPIC_FOLDER["lecture-video"],
        `c${courseId.toString()}-s${sIdx.toString()}-l${lIdx.toString()}`
      );
      const previewLessonFinal = uploadTargetPublicId(
        TOPIC_FOLDER["lecture_preview-video"],
        `c${courseId.toString()}-s${sIdx.toString()}-l${lIdx.toString()}`
      );
      // Main lecture video
      pendingAssets.push({
        publicId: lesson.videoPublicId,
        kind: "video",
        pendingPrefix: uploadFolder(
          TOPIC_FOLDER["lecture-video"],
          PENDING_LECTURES_SUBFOLDER
        ),
        targetPublicId: lessonFinal,
      });
      // Optional preview clip
      if (lesson.previewPublicId) {
        pendingAssets.push({
          publicId: lesson.previewPublicId,
          kind: "video",
          pendingPrefix: uploadFolder(
            TOPIC_FOLDER["lecture_preview-video"],
            PENDING_PREVIEW_LECTURES_SUBFOLDER
          ),
          targetPublicId: previewLessonFinal,
        });
      }
    });
  });

  ///Verfiy all the assets
  try {
    await verifyAssets(pendingAssets);
  } catch (err: unknown) {
    console.error(
      "This is the error in verifyAsset function ",
      err,
      err instanceof Error ? err.message : "Unknown error"
    );
    const status = err instanceof AssetError ? err.status : 500;
    // Safe to show: AssetError messages never contain Cloudinary internals
    console.log("This is the error in asset verification ", err);
    const message =
      err instanceof AssetError ? err.message : "Asset verification failed";
    logger.error("verifyAssets failed in course create route", {
      // The real message
      message: err instanceof Error ? err.message : String(err),
      // The stack shows the exact line that threw
      stack: err instanceof Error ? err.stack : undefined,
    });
    return failResponse({ message }, status, message, undefined, true);
  }

  await connectDB(process.env.MONGODB_URI!);

  ///Move files from pending to final
  let moved: Map<string, IMovedAsset>;
  try {
    moved = await moveAssets(pendingAssets); ///Move all the pending assets
  } catch (err: unknown) {
    console.error(
      "This is the error in moveAssets",
      err,
      err instanceof Error ? err.message : "Unknown error"
    );

    // Same mapping as above
    const status = err instanceof AssetError ? err.status : 500;
    logger.error(
      "This is the error in move Asset process in the course create route,",
      { error: err }
    );
    return failResponse(
      { message: "Failed to process uploaded files" },
      status,
      "Failed to process uploaded files",
      undefined,
      true
    );
  }
  // Small helper: pending public_id -> final URL
  // Look up the moved asset for this pending id
  const urlOf = (pendingId: string): string => {
    // Get the entry from the move results
    const asset = moved.get(pendingId);
    // Fail loudly with the id, instead of a vague TypeError
    if (!asset) {
      logger.error("Asset not present in the moved state,");
      throw new Error(`No moved asset for ${pendingId}`);
    }
    // Return the final HTTPS URL
    return asset.url;
  };
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      console.log("📦 Received payload:", JSON.stringify(body, null, 2));
      ///Normailze names once
      const parentName: string = body.category.name.trim().toLowerCase();
      const subName: string = body.subCategory.trim().toLowerCase();
      const parentSlug = toSlug(parentName);
      const subSlug = toSlug(subName);
      console.log("🏷️ Parent category name:", parentName);
      console.log("🔗 Parent category slug:", parentSlug);

      //Upsert Parent cateogry
      const parentCategory: ICategory = await Category.findOneAndUpdate(
        { slug: parentSlug },
        {
          $setOnInsert: { name: parentName, slug: parentSlug, parent: null },
        },
        { upsert: true, returnDocument: "after", session }
      );
      if (parentCategory.parent != null) {
        throw new Error(
          `Category slug "${parentSlug}" is already a subcategory`
        );
      }

      ////Upsert the subcategory under the same parent
      const subCategory: ICategory = await Category.findOneAndUpdate(
        { slug: subSlug },
        {
          $setOnInsert: {
            name: subName,
            slug: subSlug,
            parent: parentCategory._id,
          },
        },
        { upsert: true, returnDocument: "after", session }
      );
      if (String(subCategory.parent) !== String(parentCategory._id)) {
        throw new Error(
          `Category slug "${subSlug}" already belongs to another category`
        );
      }

      ///Duplicate Topics under normalized name
      const topicMap: Map<string, { name: string; description: string }> =
        new Map<string, { name: string; description: string }>();

      ///Last one wins on dupllicates
      body.topics.forEach((t) =>
        topicMap.set(t.name.trim().toLowerCase(), {
          name: t.name.trim(),
          description: t.description ?? "",
        })
      );

      //Upsert  in one round trip instead of find + insertmany ( which  races under concurrent requests)
      if (topicMap.size > 0) {
        await Topic.bulkWrite(
          [...topicMap.values()].map((t) => ({
            updateOne: {
              filter: { name: t.name },
              update: {
                $setOnInsert: {
                  name: t.name,
                  description: t.description,
                  slug: toSlug(t.name),
                  isActive: true,
                },
              },
              upsert: true,
            },
          })),
          { session }
        );
      }
      // if (topicMap.size > 0) {
      //   for (const topic of topicMap.values()) {
      //     // Check if exists
      //     let existingTopic = await Topic.findOne({ name: topic.name });

      //     if (!existingTopic) {
      //       const name: string = topic.name;
      //       const description: string = topic.description;
      //       const slug: toSlug(topic.name);

      //       // Create if not exists
      //       await Topic.create(topic);
      //     }
      //   }
      // }
      // Read back the ids of all topics for this course

      const topicDocs: ITopic[] = await Topic.find({
        name: { $in: [...topicMap.keys()] },
      })
        .select("_id")
        .session(session)
        .lean();
      ///Pre Assingn section Ids so lessons can reference them without index guessing
      const sectionDocs: (ISection & { _id: Types.ObjectId })[] =
        body.sections.map((s) => ({
          _id: new Types.ObjectId(),
          courseId,
          title: s.title,
          description: s.description,
          order: s.order,
        }));
      ///Flatten lessons while keeping the each one linked to its section
      const lessonDocs: ILesson[] = body.sections.flatMap((s, sIndex) =>
        s.lessons.map((l, lIndex) => ({
          _id: l._id ? new Types.ObjectId(l._id) : new Types.ObjectId(),
          sectionId: sectionDocs[sIndex]._id,
          courseId,
          name: l.name,
          mp3Url: toMp3Url(urlOf(l.videoPublicId)),
          description: l.description,
          videoUrl: urlOf(l.videoPublicId),
          isPreview: l.isPreview,
          previewUrl: l.previewPublicId ? urlOf(l.previewPublicId) : undefined,
          durationInSeconds: l.durationInSeconds,
          order: l.order,
        }))
      );

      // Totals are computed on the server, never trusted from the client
      const totalDurationInSeconds: number = lessonDocs.reduce(
        (sum, l) => sum + l.durationInSeconds,
        0
      );

      // Create the course once, with totals included (no second save needed)
      const [course] = (await Course.create(
        [
          {
            _id: courseId,
            title: body.title,
            description: body.description,
            price: body.price,
            discount: body.discount,
            category: subCategory._id,
            dripType: body.dripType,
            faq: body.faq,
            requirements: body.requirements,
            whatYouWillLearn: body.whatYouWillLearn,
            mp3Url: toMp3Url(urlOf(body.previewVideoPublicId)),
            previewVideo: urlOf(body.previewVideoPublicId),
            coverImage: urlOf(body.coverPublicId),
            status: body.status,
            totalDurationInSeconds,
            totalLessons: lessonDocs.length,
            language: body.language,
            level: body.level,
            certificate: body.certificate,
            tags: body.tags,
            // Starts at zero; enrollment jobs update it later
            totalEnrolledCount: 0,
            // Instructor comes from the session, never from the body
            instructorId: userInSession.id,
            topics: topicDocs.map((t) => t._id),
          },
        ],
        { session }
      )) as ICourse[];

      (await Section.insertMany(sectionDocs, { session })) as ISection[];
      (await Lesson.insertMany(lessonDocs, { session })) as ILesson[];

      ///Keep the  result for response
      createdCourse = course;

    });
  } catch (error: unknown) {
    console.error(
      "This is the error in admin course route",
      error,
      error instanceof Error ? error.message : "Unknown error"
    );
    await rollbackMoves([...moved.values()]);
    logger.error("Error in creating course", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    const message = error instanceof Error ? error.message : "Unknown error";
    return failResponse(
      { message: `Error in creating course` },
      500,
      `Error in creating course`,
      undefined,
      true
    );
  } finally {
    await session.endSession();
  }

  try {
    await passJobToWorker(workerApiLinks.transcription.lessonTranscript, {
      courseId: courseId.toString(),
    });
    transcriptionQueued = true;
  } catch (error: unknown) {
    logger.error('Course was created but lesson transcription was not queued', {
      courseId: courseId.toString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }

  logger.info("Course created successfully", {
    courseId: courseId.toString(),
    instructorId: sessionUserId,
  });
  await invalidateCached(COURSES_ALL.namespace, "all");
  return successResponse(
    {
      message: "Course created successfully",
      course: createdCourse,
      transcriptionQueued,
    },
    201,
    "Course created successfully",
    undefined,
    true
  );
}
