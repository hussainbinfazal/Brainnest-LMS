'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { CAiMessage, CClientToServerEvents, CServerToClientEvents } from '@/types/client';
import axios from 'axios';
import { useScrollPaginationHook } from './usePaginationHook';
import { Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { clientLogger } from '@/utils/clientLogger/clientLogger';
import { useRouter } from 'next/navigation';
import { useTranscationStore } from '@/lib/store/usersStore/useWalletStore';

interface UseChatbotCompOptions {
    courseId: string;
    lessonId: string;
    lessonTimestamp?: number;
    userId?: string;
    instructorId?: string;
    messagesPerPage?: number;
    onInsufficientCredits?: () => void;
}

interface UseChatbotCompReturn {
    messages: CAiMessage[];
    isLoading: boolean;
    isSending: boolean;
    error: string | null;
    sendMessage: (content: string) => Promise<void>;
    clearMessages: () => void;
    retryLastMessage: () => Promise<void>;
    // Pagination
    loadMoreMessages: () => Promise<void>;
    hasMoreMessages: boolean;
    sentinelRef: React.RefObject<HTMLDivElement | null>;
    isLoadingMore: boolean;
    aiDailyLimitPerDay: number | null,
    aiLimitPerCourse: number | null
    escalateToInstructor: () => Promise<void>
}

const MESSAGES_PER_PAGE = 20;

function getUserFacingError(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        const responseData: unknown = error.response?.data;
        if (typeof responseData === "string" && responseData.trim()) {
            return responseData;
        }
        if (typeof responseData === "object" && responseData !== null) {
            const data = responseData as Record<string, unknown>;
            for (const candidate of [data.message, data.error, data.detail]) {
                if (typeof candidate === "string" && candidate.trim()) {
                    return candidate;
                }
                if (typeof candidate === "object" && candidate !== null) {
                    const nested = candidate as Record<string, unknown>;
                    if (typeof nested.message === "string" && nested.message.trim()) {
                        return nested.message;
                    }
                }
            }
        }
        return error.message || fallback;
    }

    if (error instanceof Error && error.message.trim()) {
        return error.message;
    }
    if (typeof error === "string" && error.trim()) {
        return error;
    }
    return fallback;
}

export function useChatbotComp({
    courseId,
    lessonId,
    lessonTimestamp = 0,
    userId,
    instructorId,
    messagesPerPage = MESSAGES_PER_PAGE,
    onInsufficientCredits,
}: UseChatbotCompOptions): UseChatbotCompReturn {
    const [messages, setMessages] = useState<CAiMessage[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [aiDailyLimitPerDay, setAiDailyLimitPerDay] = useState<number | null>(null)
    const [aiLimitPerCourse, setAiLimitPerCourse] = useState<number | null>(null)
    const [socket, setSocket] = useState<Socket<
        CServerToClientEvents,
        CClientToServerEvents
    > | null>(null);
    const userWallet = useTranscationStore((state) => state.userWallet);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [totalDocs, setTotalDocs] = useState(0);
    const pendingMessageRef = useRef<string | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);
    const router = useRouter()
    // Fetch messages for a specific page (page 1 = newest, page 2 = older, etc.)
    const fetchMessagesPage = useCallback(async (page: number, isInitialLoad = false) => {
        try {
            if (isInitialLoad) setIsLoading(true);

            const params = new URLSearchParams({
                courseId,
                lessonId,
                page: String(page),
                limit: String(messagesPerPage),
                ...(lessonTimestamp && { timestamp: String(lessonTimestamp) }),
            });
            const response = await axios.get(`/api/chat/ai/messages?${params}`);
            console.log("This is response in useChatbotComp", response)
            const payload = response.data.data;
            const data = payload;
            console.log("This is the message data in useChatbotComp", "This is payload", payload, data)
            const formattedMessages = (data.messages || []).map((msg: any) => ({
                ...msg,
                createdAt: new Date(msg.createdAt),
                updatedAt: new Date(msg.updatedAt),
                expiresAt: new Date(msg.expiresAt),
            })).reverse();
            /// Because the API sends newest-first for efficient "latest messages" queries, but the chat UI needs to show messages in chronological (old → new) order so the conversation makes sens

            if (isInitialLoad || page === 1) {
                // First load or refresh - replace messages (newest first)
                setMessages(formattedMessages.length > 0 ? formattedMessages : [{
                    _id: 'welcome',
                    userId: '',
                    courseId,
                    lessonId,
                    role: 'assistant',
                    content: 'Hi there! I am your AI assistant. How can I help you clear your doubts today?',
                    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                    createdAt: new Date(),
                    updatedAt: new Date(),
                }]);
            } else {
                // Load more - prepend older messages
                setMessages(prev => [...formattedMessages, ...prev]);
            }

            if (data.totalDocs !== undefined) {
                setTotalDocs(data.totalDocs);
            }
            setAiDailyLimitPerDay(data.aiDailyLimitPerDay);
            setAiLimitPerCourse(data.aiLimitPerCourse);
            setCurrentPage(page);
        } catch (err) {
            const message = getUserFacingError(err, "Failed to load messages");
            setError(message);
            clientLogger.error("Failed to load AI chat messages", { message, error: err });
            toast.error(message);
        } finally {
            if (isInitialLoad) setIsLoading(false);
        }
    }, [courseId, lessonId, lessonTimestamp, messagesPerPage]);

    // Initial load
    useEffect(() => {
        fetchMessagesPage(1, true);
    }, [fetchMessagesPage]);

    // Load more function for pagination hook
    const loadMoreMessages = useCallback(async () => {
        if (isLoading) return;
        await fetchMessagesPage(currentPage + 1);
    }, [currentPage, fetchMessagesPage, isLoading]);

    // Scroll pagination hook - triggers when user scrolls to TOP (sentinel at top)
    const { observerRef: sentinelRef, hasMore: hasMoreMessages, isLoading: isLoadingMore } =
        useScrollPaginationHook<CAiMessage>({
            docs: messages,
            totalDocs,
            loadMore: loadMoreMessages,
            rootMargin: '100px',
            threshold: 0,
        });

    const sendMessage = useCallback(async (content: string) => {
        if (!content.trim()) return;

        const tempId = `temp-${Date.now()}`;
        const optimisticMessage: CAiMessage = {
            _id: tempId,
            userId: userId || '',
            courseId,
            lessonId,
            role: 'user',
            content: content.trim(),
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        // Optimistic update - show user message immediately
        setMessages(prev => [...prev, optimisticMessage]);
        pendingMessageRef.current = content.trim();
        setError(null);
        setIsSending(true);

        try {
            abortControllerRef.current = new AbortController();

            const response = await axios.post('/api/chat/ai/send', {
                courseId,
                lessonId,
                content: content.trim(),
                timestamp: lessonTimestamp,
            }, {
                signal: abortControllerRef.current.signal,
            });

            const data = response.data.data;
            if (typeof response.data.message === 'string') {
                toast.success(response.data.message);
            }
            setAiDailyLimitPerDay((remaining) =>
                remaining === null ? null : Math.max(0, remaining - 1)
            );
            setAiLimitPerCourse((remaining) =>
                remaining === null ? null : Math.max(0, remaining - 1)
            );

            // Replace optimistic message with server response
            setMessages(prev => prev.map(msg =>
                msg._id === tempId
                    ? { ...data.userMessage, createdAt: new Date(data.userMessage.createdAt), updatedAt: new Date(data.userMessage.updatedAt) }
                    : msg
            ));

            // Add AI response
            if (data.aiMessage) {
                setMessages(prev => [...prev, {
                    ...data.aiMessage,
                    createdAt: new Date(data.aiMessage.createdAt),
                    updatedAt: new Date(data.aiMessage.updatedAt),
                    expiresAt: new Date(data.aiMessage.expiresAt),
                }]);
            }

            pendingMessageRef.current = null;
        } catch (err) {
            if (axios.isCancel(err)) return;

            // Remove optimistic message on error
            setMessages(prev => prev.filter(msg => msg._id !== tempId));
            const message = getUserFacingError(err, "Failed to send message");
            setError(message);
            pendingMessageRef.current = content.trim();
            clientLogger.error("Failed to send AI chat message", { message, error: err });
            toast.error(message);
        } finally {
            setIsSending(false);
        }
    }, [courseId, lessonId, lessonTimestamp, userId]);

    const retryLastMessage = useCallback(async () => {
        if (pendingMessageRef.current) {
            await sendMessage(pendingMessageRef.current);
        }
    }, [sendMessage]);

    const clearMessages = useCallback(() => {
        setMessages([]);
        setTotalDocs(0);
        setCurrentPage(1);
        setError(null);
        pendingMessageRef.current = null;
    }, []);

    const escalateToInstructor = useCallback(async () => {
        if (userWallet.credits === 0) {
            toast.error("You are short of credits")
            router.push('/wallet')
            return
        }
        try {
            const response = await axios.post('/api/doubts', {
                courseId,
                lessonId,
                timestamp: lessonTimestamp,
            });
            console.log("This is response from api/doubts", response);
            const threadId = response.data.data.threadId;
            if (!threadId) throw new Error("Processing instructor info")
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            console.log("This is the threadId", threadId)
            router.push(`/doubts/${threadId}/${instructorId}`)

        } catch (error: unknown) {
            if (axios.isAxiosError(error) && error.response?.status === 402) {
                onInsufficientCredits?.();
            }
            const message = getUserFacingError(
                error,
                "Something went wrong while escalating to an instructor"
            );
            clientLogger.error("Failed to escalate doubt to instructor", {
                message,
                error,
            });
            toast.error(message);
        }
    }, [courseId, instructorId, lessonId, onInsufficientCredits, userId])
    // Cleanup on unmount
    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    return {
        messages,
        isLoading,
        isSending,
        error,
        sendMessage,
        clearMessages,
        retryLastMessage,
        // Pagination
        loadMoreMessages,
        hasMoreMessages,
        sentinelRef,
        isLoadingMore,
        aiDailyLimitPerDay,
        aiLimitPerCourse,
        escalateToInstructor,
    };
}
