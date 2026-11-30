"use client";
// React building blocks
import { useCallback, useEffect, useRef, useState } from "react";
// the shared socket
import { getSocket } from "@/lib/chat/socket";

// one chat message as the UI sees it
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

// the envelope every server ack uses
interface Ack<T = unknown> {
    ok: boolean;
    error?: string;
    data?: T;
}

// page size for history
const PAGE = 30;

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
        // shared socket
        const socket = getSocket();

        // runs on EVERY connect: rooms live on the server per socket id, so a reconnect loses them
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
                // backfill: socket.io does not replay messages missed while offline, so fetch the latest page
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

        // a message arrived from the room (including my own, broadcast back to me)
        const onNew = (m: ChatMessage) => {
            // ignore other rooms
            if (m.courseId !== courseId) return;
            // add it (merge replaces my pending copy)
            setMessages((prev) => merge(prev, [m]));
        };
        // somebody started typing
        const onTyping = (t: { name: string }) => {
            // show their name
            setTypingUser(t.name);
            // clear any previous hide-timer
            clearTimeout(typingTimer.current);
            // hide after 3 seconds of silence
            typingTimer.current = setTimeout(() => setTypingUser(null), 3000);
        };
        // connection dropped
        const onDisconnect = () => setStatus("offline");

        // wire the listeners
        socket.on("connect", joinAndSync);
        socket.on("disconnect", onDisconnect);
        socket.on("connect_error", onDisconnect);
        socket.on("message:new", onNew);
        socket.on("typing", onTyping);

        // already connected (another screen opened it)? join now. Otherwise connect, "connect" event will join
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
    }, [courseId]); const send = useCallback(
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

    // retry a failed message with its original id
    const retry = useCallback((m: ChatMessage) => send(m.body, m.clientMsgId), [send]);

    // tell others I am typing, at most once every 2 seconds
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

    // load the page before the oldest confirmed message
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