
import { Types } from "mongoose";
import { Socket } from "socket.io";
import z from "zod";
import { SocketUser } from "../socket";
import { validateMongooseId, logger } from "@repo/shared/server";
import IORedis from "ioredis";
import { Server } from "http";
// To:
import { Server as SocketIOServer } from "socket.io";
const objectId = z.string().refine((v) => Types.ObjectId.isValid(v), 'bad id')
const roomOf = (courseId: string) => `course:${courseId}`;
const joinSchema = z.object({
    courseId: objectId,
});

const sendSchema = z.object({
    courseId: objectId,
    ///client- generated id for idempotent retries
    clientMessageId: z.string().min(8).max(64),
    body: z.string().trim().min(1).max(2000),
})

const historySchema = z.object({
    ///target room
    courseId: objectId,
    before: objectId.optional(),
    limit: z.number().int().min(1).max(50).default(30),
})

type ACK = (res: { ok: boolean; error?: string; data?: unknown }) => void;
const safe = (ack?: ACK): ACK => (typeof ack === "function" ? ack : () => { });
function toWire(m: any) {
    // convert ObjectIds and Date into plain JSON-friendly values
    return {
        id: String(m._id),
        courseId: String(m.courseId),
        senderId: String(m.senderId),
        senderName: m.senderName,
        clientMsgId: m.clientMsgId,
        body: m.body,
        createdAt: m.createdAt,
    };
}


export function registerChatHandlers(io: SocketIOServer, socket: Socket, redis: IORedis) {
    const messageTimestamps = new Map();
    const user: SocketUser = socket.data.user;
    socket.on(
        'send-message',
        async ({ data, ack }: { data: { chatId: string; content: string }, ack?: ACK }) => {
            const reply = safe(ack)
            const now = Date.now();

            const timestamps = messageTimestamps.get(socket.id) || [];

            const recent = timestamps.filter((t: number) => now - t < 1000);

            if (recent.length >= 5) {
                return socket.emit('error', {
                    message: 'Rate limit exceeded',
                });
            }

            recent.push(now);

            messageTimestamps.set(socket.id, recent);
            try {
                const messagePayload = {
                    senderId: user.id,
                    chatId: data.chatId,
                    content: data.content,
                    createdAt: new Date(),
                };

                // TODO:
                // Save message in database

                io?.to(data.chatId).emit('receive-message', messagePayload);
                logger.info('Message sent successfully', {
                    userId: user.id,
                    chatId: data.chatId,
                });
            } catch (error: unknown) {
                logger.error('Send message failed', { error });

                socket.emit('error', {
                    message: 'Failed to send message',
                });
            }


        },
    );
    //Personal Room
    socket.join(user.id);
    //Join Chat room
    socket.on('join-chat', (chatId: string) => {
        socket.join(chatId);
        logger.info('User joined chat room', {
            userId: user.id,
            chatId,
        });
    });
    socket.on('typing', ({ chatId }) => {
        socket.to(chatId).emit('user-typing', {
            userId: user.id,
        });
    });

    // Stop Typing
    socket.on('stop-typing', ({ chatId }) => {
        socket.to(chatId).emit('user-stop-typing', {
            userId: user.id,
        });
    });


}