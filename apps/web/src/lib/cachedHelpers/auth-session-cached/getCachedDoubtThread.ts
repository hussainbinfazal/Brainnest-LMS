import { auth } from "@/auth";
import { CDoubtMessage, CDoubtThread } from "@/types/client";
import { serializeDocument } from "@/utils/serializer/serializeDocument";
import { CACHE_TTL, connectDB, DoubtThread, getCached, IDoubtThread, ISessionUser, logger, setCached, USER_DOUBT_THREAD, validateMongooseId } from "@repo/shared/server";
import { Session } from "next-auth";

export async function getCachedDoubtThread(
    threadId: string,
    instructorId: string,
    studentId: string,
    courseId: string,
    lessonId: string,
): Promise<Partial<CDoubtThread> | null> {
    const session: Session | null = await auth();
    if (!session?.user) {
        logger.warn("Unauthorized", { user: session?.user });
        return {} as CDoubtMessage;
    }
    const user: ISessionUser | null = session?.user;
    const userId: string = user.id;
    if (!validateMongooseId({ userId: studentId })) {
        logger.error("Invalid studentId id", { userId });
        return null;
    }
    if (!validateMongooseId({ userId: instructorId })) {
        logger.error("Invalid instructor id", { userId });
        return null;
    }
    if (studentId !== user.id) {
        logger.warn("You are not authroized")
        return null
    }
    const doubtThreadKey = `${userId}:${studentId}:${instructorId}:${courseId}:${lessonId}`;
    const cachedUserDoubtThread = await getCached<CDoubtThread>(
        USER_DOUBT_THREAD.namespace, doubtThreadKey
    )
    // Try to fetch both from cache

    if (cachedUserDoubtThread) {
        logger.info("Doubt thread fetched successfully from Cache");
        return cachedUserDoubtThread
    }

    await connectDB(process.env.MONGODB_URI!);
    try {
        const userDoubtThread: IDoubtThread | null = await DoubtThread.findOne({ _id: threadId, studentId: userId, instructorId, courseId, lessonId }).select("_id studentId instructorId title status studentMsgCount unansweredCount courseId lessonId").lean().exec();
        if (!userDoubtThread) {
            logger.warn("Doubt thread not found", { userId });
            return null;
        }

        const doubtThread: Partial<CDoubtThread> = {
            _id: userDoubtThread._id.toString(),
            studentId: userDoubtThread.studentId.toString(),
            instructorId: userDoubtThread.instructorId.toString(),
            title: userDoubtThread.title.toString(),
            status: userDoubtThread.status,
            courseId: userDoubtThread.courseId.toString(),
            lessonId: userDoubtThread.lessonId?.toString()
        };
        logger.info("Doubt Thread fetched successfully from DB");

        await setCached(
            USER_DOUBT_THREAD.namespace,
            doubtThreadKey,
            serializeDocument(doubtThread),
            CACHE_TTL.MEDIUM
        );

        logger.info("Doubt Thread cached successfully", { userId });
        return doubtThread;
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Something went wrong while fetching Doubt Thread";
        logger.error("Error fetching doubt Thread", {
            message,
            error,
        });
        return null;

    }
}
export async function getCachedDoubtThreadWithLessonId(
    instructorId: string,
    studentId: string,
    courseId: string,
    lessonId: string,
): Promise<Partial<CDoubtThread> | null> {
    const session: Session | null = await auth();
    if (!session?.user) {
        logger.warn("Unauthorized", { user: session?.user });
        return {} as CDoubtMessage;
    }
    const user: ISessionUser | null = session?.user;
    const userId: string = user.id;
    if (!validateMongooseId({ userId: studentId })) {
        logger.error("Invalid studentId id", { userId });
        return null;
    }
    if (!validateMongooseId({ userId: instructorId })) {
        logger.error("Invalid instructor id", { userId });
        return null;
    }
    if (studentId !== user.id) {
        logger.warn("You are not authroized")
        return null
    }
    const doubtThreadKey = `${userId}:${studentId}:${instructorId}:${courseId}:${lessonId}`;
    const cachedUserDoubtThread = await getCached<CDoubtThread>(
        USER_DOUBT_THREAD.namespace, doubtThreadKey
    )
    // Try to fetch both from cache

    if (cachedUserDoubtThread) {
        logger.info("Doubt thread fetched successfully from Cache");
        return cachedUserDoubtThread
    }

    await connectDB(process.env.MONGODB_URI!);
    try {
        const userDoubtThread: IDoubtThread | null = await DoubtThread.findOne({ studentId: userId, courseId, lessonId, instructorId, roomStatus: "ready" }).select("_id studentId instructorId title status studentMsgCount unansweredCount courseId lessonId").lean().exec();
        if (!userDoubtThread) {
            logger.warn("Doubt thread not found", { userId });
            return null;
        }

        const doubtThread: Partial<CDoubtThread> = {
            _id: userDoubtThread._id.toString(),
            studentId: userDoubtThread.studentId.toString(),
            instructorId: userDoubtThread.instructorId.toString(),
            title: userDoubtThread.title.toString(),
            status: userDoubtThread.status,
            courseId: userDoubtThread.courseId.toString(),
            lessonId: userDoubtThread.lessonId?.toString()
        };
        logger.info("Doubt Thread fetched successfully from DB");

        await setCached(
            USER_DOUBT_THREAD.namespace,
            doubtThreadKey,
            serializeDocument(doubtThread),
            CACHE_TTL.MEDIUM
        );

        logger.info("Doubt Thread cached successfully", { userId });
        return doubtThread;
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Something went wrong while fetching Doubt Thread";
        logger.error("Error fetching doubt Thread", {
            message,
            error,
        });
        return null;

    }
}
