'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { CAiMessage } from '@/types/client';
import axios from 'axios';

interface UseChatbotCompOptions {
    courseId: string;
    lessonId: string;
    lessonTimestamp?: number;
    userId?: string;
}

interface UseChatbotCompReturn {
    messages: CAiMessage[];
    isLoading: boolean;
    error: string | null;
    sendMessage: (content: string) => Promise<void>;
    clearMessages: () => void;
    retryLastMessage: () => Promise<void>;
}

export function useChatbotComp({
    courseId,
    lessonId,
    lessonTimestamp = 0,
    userId,
}: UseChatbotCompOptions): UseChatbotCompReturn {
    const [messages, setMessages] = useState<CAiMessage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const pendingMessageRef = useRef<string | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    // Fetch existing messages on mount
    useEffect(() => {
        const fetchMessages = async () => {
            try {
                setIsLoading(true);
                const params = new URLSearchParams({
                    courseId,
                    lessonId,
                    ...(lessonTimestamp && { timestamp: String(lessonTimestamp) }),
                });

                const response = await axios.get(`/api/chat/ai/messages?${params}`);
                if (response.data?.messages?.length) {
                    setMessages(response.data.messages.map((msg: any) => ({
                        ...msg,
                        createdAt: new Date(msg.createdAt),
                        updatedAt: new Date(msg.updatedAt),
                        expiresAt: new Date(msg.expiresAt),
                    })));
                }
            } catch (err) {
                setError(axios.isAxiosError(err) ? err.message : 'Failed to load messages');
            } finally {
                setIsLoading(false);
            }
        };

        fetchMessages();
    }, [courseId, lessonId, lessonTimestamp]);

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
        setIsLoading(true);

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

            const data = response.data;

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
            if (axios.isAxiosError(err) && err.name === 'AbortError') return;

            // Remove optimistic message on error
            setMessages(prev => prev.filter(msg => msg._id !== tempId));
            setError(axios.isAxiosError(err) ? err.message : 'Failed to send message');
            pendingMessageRef.current = content.trim();
        } finally {
            setIsLoading(false);
        }
    }, [courseId, lessonId, lessonTimestamp, userId]);

    const retryLastMessage = useCallback(async () => {
        if (pendingMessageRef.current) {
            await sendMessage(pendingMessageRef.current);
        }
    }, [sendMessage]);

    const clearMessages = useCallback(() => {
        setMessages([]);
        setError(null);
        pendingMessageRef.current = null;
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            abortControllerRef.current?.abort();
        };
    }, []);

    return {
        messages,
        isLoading,
        error,
        sendMessage,
        clearMessages,
        retryLastMessage,
    };
}