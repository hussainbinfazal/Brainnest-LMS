import { AI_LESSON_TRANSCTPT, CACHE_TTL, connectDB, getCached, LessonTranscript, logger, setCached, validateMongooseId } from "@repo/shared/server"
import { CLessonTranscript, CPaginatedLessonTranscript } from "@/types/client"
import { serializeDocument } from "@/utils/serializer/serializeDocument"

export async function getCachedActiveLessonTranscriptById(courseId: string, lessonId: string): Promise<CLessonTranscript | null> {
    if (!validateMongooseId({ courseId, lessonId })) {
        logger.warn("Invalid course or lesson Id", { courseId, lessonId })
        return null
    }

    try {
        const cacheId = `${courseId}:${lessonId}:`
        const cachedTranscript = await getCached<CLessonTranscript>(
            AI_LESSON_TRANSCTPT.namespace,
            cacheId
        )
        if (cachedTranscript) {
            return cachedTranscript
        }

        await connectDB(process.env.MONGODB_URI!)
        const savedTranscript = await LessonTranscript.findOne({ courseId, lessonId, status: "ready" }).lean().exec()
        if (!savedTranscript) return null

        const serializedTranscript = serializeDocument(savedTranscript) as CLessonTranscript
        await setCached(
            AI_LESSON_TRANSCTPT.namespace,
            cacheId,
            serializedTranscript,
            CACHE_TTL.MEDIUM
        )
        return serializedTranscript
    } catch (error: unknown) {
        logger.error("Something went wrong while fetching lesson Transcript", { error })
        return null
    }
}
///Cursor based pagination for lesson Preview Segments
export async function getPaginatedCachedActiveLessonTranscriptsById(
    courseId: string,
    lessonId: string,
    cursor: number = 0,
    limit: number = 20
): Promise<CPaginatedLessonTranscript> {
    const emptyPage: CPaginatedLessonTranscript = {
        segments: [],
        nextCursor: null,
        hasMore: false,
    }

    if (
        !validateMongooseId({ courseId, lessonId }) ||
        !Number.isInteger(cursor) ||
        cursor < 0 ||
        !Number.isInteger(limit) ||
        limit < 1
    ) {
        return emptyPage
    }

    const transcript = await getCachedActiveLessonTranscriptById(courseId, lessonId)
    if (!transcript) return emptyPage

    const segments = transcript.lessonSegments
    const pageSegments = segments.slice(cursor, cursor + limit)
    const nextCursor = cursor + pageSegments.length

    return {
        segments: pageSegments,
        nextCursor: nextCursor < segments.length ? nextCursor : null,
        hasMore: nextCursor < segments.length,
    }
}