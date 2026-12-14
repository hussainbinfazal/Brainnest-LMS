// import { AI_CHAT_MESSAGE, AI_CHAT_MESSAGE_IP_KEY, AiMessage, CACHE_TTL, checkIp, connectDB, getCached, getCachedIO, IAiMessage, setCachedIO } from "src/server";
// import { sharedSerializeDocument } from "src/shared serializers/shared-serializeDocument";

// type MessagesResponse = {
//     messages: IAiMessage[],
//     totalDocs: number,
//     page: number,
//     limit: number,
//     hasMore: boolean
// }
// type getAiMessagedProps = {
//     userId: string;
//     courseId: string;
//     lessonId: string;
//     page: string;
//     limit: string;
//     timestamp?: string;
// }
// export async function getAiMessages({ userId, courseId, lessonId, page = 1, limit = 29, timestamp = 9 }): Promise<MessagesResponse> {
//     try {
//         // Get query params


//         if (!courseId || !lessonId) {
//             return {
//                 messages: [],
//                 totalDocs: 0,
//                 page: page,
//                 limit: limit,
//                 hasMore: false
//             }
//         }
//         const cacheId: string = `${courseId}:${lessonId}:${page}:${limit}`
//         const cachedMessages = await getCachedIO(AI_CHAT_MESSAGE.namespace, cacheId);
//         if (cachedMessages) {
//             return cachedMessages
//         }
//         await connectDB(process.env.MONGODB_URI);

//         // Build query - fetch messages for this user, course, lesson
//         // Messages are stored with userId, courseId, lessonId
//         // We want newest first for pagination
//         const query: Record<string, string> = {
//             userId: userId,
//             courseId,
//             lessonId,
//         };
//         const skipDocs = (page - 1) * limit;
//         const [totalDocs, messages] = await Promise.all([
//             AiMessage.countDocuments(query).exec(),
//             AiMessage.find(query).sort({ created: -1 }).skip(skipDocs).limit(limit).lean().exec(),
//         ]);
//         // Format response
//         const formattedMessages = messages.map((msg: any) => ({
//             _id: msg._id.toString(),
//             userId: msg.userId.toString(),
//             courseId: msg.courseId.toString(),
//             lessonId: msg.lessonId.toString(),
//             role: msg.role,
//             content: String(msg.content),
//             expiresAt: msg.expiresAt,
//             createdAt: msg.createdAt,
//             updatedAt: msg.updatedAt,
//         }));

//         const response = {
//             messages: sharedSerializeDocument(formattedMessages),
//             totalDocs,
//             page,
//             limit,
//             hasMore: page * limit < totalDocs,
//         }
//         await setCachedIO(AI_CHAT_MESSAGE.namespace, cacheId, response, CACHE_TTL.VERY_LONG)
//         return response
//     } catch (error: unknown) {
//         const message = error instanceof Error ? error.message : 'Failed to fetch messages';
//         logger.error("Failed to fetch Messages", { message, error })
//         return failResponse({ message }, 500);
//     }
// }


// ////Chat is a complete different service and with its own database, so tommorow we have to clear how do fetch
// // next ===>chat===>next
// ///get cached ai message