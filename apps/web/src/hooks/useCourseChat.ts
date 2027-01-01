"use client";
// React building blocks
import { useCallback, useEffect, useRef, useState } from "react";
// the shared socket
import { getSocket } from "@/lib/chat/socket";

/**
 * Represents a chat message in the UI.
 *
 * @interface ChatMessage
 * @property {string} id - Server message ID, or "pending:<clientMsgId>" for unconfirmed messages
 * @property {string} courseId - The course room this message belongs to
 * @property {string} clientMsgId - Client-generated UUID for idempotent retries
 * @property {string} senderId - ID of the message sender
 * @property {string} senderName - Display name of the sender
 * @property {string} body - Message text content
 * @property {string} createdAt - ISO timestamp string
 * @property {"sending" | "failed"} [status] - Only present on unconfirmed messages from current user
 */
export interface ChatMessage {
    // server id, or "pending:<clientMsgId>" until the server confirms
    id: string;
    // which course room
    courseId: string;
    // client-generated id, the key for idempotent retries
    clientMsgId: string;
    // sender info
    senderId: string;
    senderName: string;
    // text
    body: string;
    // ISO date string
    createdAt: string;
    // only set on MY unconfirmed messages: sending, or failed (show a Retry button)
    status?: "sending" | "failed";
}

/**
 * Standard acknowledgment envelope used by server responses.
 *
 * @interface Ack
 * @template T
 * @property {boolean} ok - Whether the operation succeeded
 * @property {string} [error] - Error message if failed
 * @property {T} [data] - Response data if successful
 */
interface Ack<T = unknown> {
    ok: boolean;
    error?: string;
    data?: T;
}

// page size for history fetches
const PAGE = 30;

/**
 * Merges incoming messages into the existing message list.
 *
 * Handles deduplication by clientMsgId - replaces pending messages
 * with their confirmed server versions.
 *
 * @param list - Current array of messages
 * @param incoming - New messages to merge in
 * @returns New merged array sorted by createdAt (oldest first)
 *
 * @example
 * const merged = merge(existingMessages, newMessagesFromServer);
 *
 * @complexity O(n * m) where n = list.length, m = incoming.length
 *           Typically small since PAGE = 30
 */
function merge(list: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
    // index current messages by id
    const byId = new Map(list.map((m) => [m.id, m]));
    // go through each new message
    for (const m of incoming) {
        // find my pending copy of the same message (same clientMsgId)
        for (const [key, v] of byId) {
            // pending items have a status, confirmed ones do not
            if (v.status && v.clientMsgId === m.clientMsgId) byId.delete(key);
        }
        // insert or overwrite
        byId.set(m.id, m);
    }
    // oldest first
    return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}


/**
 * Custom hook for managing real-time chat in a course.
 *
 * This hook:
 * - Connects to the Socket.io server and joins the course room
 * - Loads message history with pagination (loadOlder)
 * - Handles real-time message sending/receiving with optimistic updates
 * - Manages typing indicators with auto-hide timer
 * - Provides retry mechanism for failed messages
 * - Handles connection state (connecting/online/offline/forbidden)
 * - Cleans up listeners on unmount
 *
 * @param courseId - The MongoDB ObjectId string of the course
 * @returns Object containing:
 *   - messages: ChatMessage[] - Current messages in the room
 *   - status: "connecting" | "online" | "offline" | "forbidden" - Connection state
 *   - typingUser: string | null - Name of user currently typing
 *   - hasMore: boolean - Whether more history is available
 *   - send: (body: string, retryId?: string) => void - Send a new message
 *   - retry: (message: ChatMessage) => void - Retry a failed message
 *   - notifyTyping: () => void - Notify server user is typing (throttled)
 *   - loadOlder: () => void - Load older messages (pagination)
 *
 * @example
 * // In a course chat component
 * const {
 *   messages,
 *   status,
 *   send,
 *   retry,
 *   typingUser,
 *   hasMore,
 *   loadOlder,
 *   notifyTyping
 * } = useCourseChat(courseId);
 *
 * return (
 *   <div>
 *     {messages.map(m => <Message key={m.id} {...m} />)}
 *     {typingUser && <span>{typingUser} is typing...</span>}
 *     <input onKeyDown={e => e.key === 'Enter' && send(e.target.value)} />
 *   </div>
 * );
 *
 * @complexity
 * - Setup: O(1) socket connection
 * - Message handling: O(n) per message for merge
 * - Memory: O(messages in room)
 */
export function useCourseChat(courseId: string) {
    // all messages of this room
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    // connection state for the UI
    const [status, setStatus] = useState<"connecting" | "online" | "offline" | "forbidden">("connecting");
    // name of whoever is typing right now
    const [typingUser, setTypingUser] = useState<string | null>(null);
    // false when there are no older messages left
    const [hasMore, setHasMore] = useState(true);
    // timer that hides the typing label after 3 seconds
    const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    // last time we told the server "I am typing" (to throttle)
    const lastTypingSent = useRef(0);
    // connect, join, load history, subscribe to events
    useEffect(() => {
        // shared socket instance
        const socket = getSocket();

        /**
         * Joins the course room and loads initial message history.
         *
         * Called on every socket connect (including reconnects) since
         * rooms are per-socket and lost on disconnect.
         */
        const joinAndSync = () => {
            // ask to enter the room (server checks enrollment)
            socket.emit("room:join", { courseId }, (res: Ack) => {
                // refused or failed
                if (!res?.ok) {
                    // forbidden = not enrolled, anything else = treat as offline
                    setStatus(res?.error === "forbidden" ? "forbidden" : "offline");
                    // stop here
                    return;
                }
                // we are in the room
                setStatus("online");
                // backfill: socket.io does not replay messages missed while offline,
                // so fetch the latest page
                socket.emit("message:history", { courseId, limit: PAGE }, (h: Ack<ChatMessage[]>) => {
                    // ignore failures
                    if (!h?.ok || !h.data) return;
                    // merge so we never duplicate messages we already have
                    setMessages((prev) => merge(prev, h.data as ChatMessage[]));
                    // a short page means there is nothing older
                    if (h.data.length < PAGE) setHasMore(false);
                });
            });
        };

        /**
         * Handler for incoming messages from the room.
         *
         * Ignores messages from other rooms, merges new messages
         * (replacing any pending copy of the same message).
         *
         * @param m - The received chat message
         */
        const onNew = (m: ChatMessage) => {
            // ignore other rooms
            if (m.courseId !== courseId) return;
            // add it (merge replaces my pending copy)
            setMessages((prev) => merge(prev, [m]));
        };

        /**
         * Handler for typing indicator from another user.
         *
         * Shows the typing user's name and starts a 3-second timer
         * to auto-hide if no further typing events arrive.
         *
         * @param t - Object containing the typing user's name
         */
        const onTyping = (t: { name: string }) => {
            // show their name
            setTypingUser(t.name);
            // clear any previous hide-timer
            clearTimeout(typingTimer.current);
            // hide after 3 seconds of silence
            typingTimer.current = setTimeout(() => setTypingUser(null), 3000);
        };

        // connection dropped - update status
        const onDisconnect = () => setStatus("offline");

        // wire the listeners
        socket.on("connect", joinAndSync);
        socket.on("disconnect", onDisconnect);
        socket.on("connect_error", onDisconnect);
        socket.on("message:new", onNew);
        socket.on("typing", onTyping);

        // already connected (another screen opened it)? join now.
        // Otherwise connect, "connect" event will join
        if (socket.connected) joinAndSync();
        else socket.connect();

        // cleanup when the screen closes or courseId changes
        return () => {
            // leave the room on the server
            socket.emit("room:leave", { courseId });
            // remove ONLY our listeners (the socket itself stays open for other screens)
            socket.off("connect", joinAndSync);
            socket.off("disconnect", onDisconnect);
            socket.off("connect_error", onDisconnect);
            socket.off("message:new", onNew);
            socket.off("typing", onTyping);
            // stop the typing timer
            clearTimeout(typingTimer.current);
        };
    }, [courseId]);

    /**
     * Sends a chat message with optimistic UI update and retry support.
     *
     * Flow:
     * 1. Creates a pending message with unique clientMsgId (or reuses on retry)
     * 2. Immediately adds to messages state (optimistic update)
     * 3. Sends via socket with 5-second timeout
     * 4. On success: replaces pending with confirmed message
     * 5. On failure: marks pending as "failed" (user can retry)
     *
     * @param body - The message text to send
     * @param retryId - Optional clientMsgId to reuse for retry (idempotency)
     *
     * @example
     * // Send new message
     * send("Hello everyone!");
     *
     * @example
     * // Retry failed message (called by retry function)
     * retry(failedMessage); // internally calls send(body, failedMessage.clientMsgId)
     */
    const send = useCallback(
        (body: string, retryId?: string) => {
            // shared socket
            const socket = getSocket();
            // reuse the SAME id on retry so the server dedupes it
            const clientMsgId = retryId ?? crypto.randomUUID();
            // optimistic copy shown immediately
            const pending: ChatMessage = {
                id: `pending:${clientMsgId}`,
                courseId,
                clientMsgId,
                senderId: "me",
                senderName: "You",
                body,
                createdAt: new Date().toISOString(),
                status: "sending",
            };
            // show it right away
            setMessages((prev) => merge(prev, [pending]));
            // helper to flip it to "failed"
            const fail = () =>
                setMessages((prev) => prev.map((m) => (m.id === pending.id ? { ...m, status: "failed" as const } : m)));
            // offline: do not let socket.io buffer it (the room join would be lost), fail now, user can retry
            if (!socket.connected) return fail();
            // timeout(5000) makes the ack callback receive an error if the server never replies
            socket.timeout(5000).emit("message:send", { courseId, clientMsgId, body }, (err: Error | null, res?: Ack<ChatMessage>) => {
                // timeout or server said no (rate_limited, not_in_room, ...)
                if (err || !res?.ok || !res.data) return fail();
                // swap pending for the confirmed message
                setMessages((prev) => merge(prev, [res.data as ChatMessage]));
            });
        },
        [courseId]
    );

    /**
     * Retries a failed message using its original clientMsgId.
     *
     * This ensures idempotency - the server will recognize the duplicate
     * clientMsgId and return the original message instead of creating a new one.
     *
     * @param m - The failed ChatMessage to retry
     */
    const retry = useCallback((m: ChatMessage) => send(m.body, m.clientMsgId), [send]);

    /**
     * Notifies the server that the current user is typing.
     *
     * Throttled to at most once every 2 seconds to avoid spamming
     * the server with typing events.
     */
    const notifyTyping = useCallback(() => {
        // current time
        const now = Date.now();
        // too soon since the last one
        if (now - lastTypingSent.current < 2000) return;
        // remember when we sent
        lastTypingSent.current = now;
        // fire and forget
        getSocket().emit("typing", { courseId });
    }, [courseId]);

    /**
     * Loads older messages (pagination).
     *
     * Uses the oldest confirmed message as a cursor to fetch the
     * previous page of messages. Updates hasMore when the beginning
     * of history is reached.
     */
    const loadOlder = useCallback(() => {
        // the cursor is the oldest message that has a real server id
        const oldest = messages.find((m) => !m.status);
        // nothing to page from
        if (!oldest) return;
        // ask for older messages
        getSocket().emit("message:history", { courseId, before: oldest.id, limit: PAGE }, (h: Ack<ChatMessage[]>) => {
            // ignore failures
            if (!h?.ok || !h.data) return;
            // add them on top
            setMessages((prev) => merge(prev, h.data as ChatMessage[]));
            // short page means we reached the beginning
            if (h.data.length < PAGE) setHasMore(false);
        });
    }, [courseId, messages]);

    // everything the UI needs
    return { messages, status, typingUser, hasMore, send, retry, notifyTyping, loadOlder };
}