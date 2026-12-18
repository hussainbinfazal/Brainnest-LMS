'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Bot, User, Sparkles, Coins } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useChatbotComp } from '@/hooks/useChatbotComp';
import { useAuthStore } from '@/lib/store/usersStore/useAuthStore';
import { useSession } from 'next-auth/react';
import { Skeleton } from '@/components/ui/skeleton';

import { MarkdownMessage } from '@/components/ui/MarkdownMessage';
type Message = {
    id: string;
    role: 'assistant' | 'user';
    content: string;
};

type AiChatCompProps = {
    aiChat?: Message[];
    courseId: string,
    lessonId: string,
    lessonTranscript?: any[];
    className?: string;
};

const ChatMessageSkeleton = ({ isUser = false }: { isUser?: boolean }) => (
    <div aria-hidden="true" className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
        <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
        <div className={`max-w-[80%] space-y-2 rounded-2xl p-3 ${isUser ? 'bg-primary/10' : 'bg-muted'}`}>
            <Skeleton className="h-3 w-36 max-w-full" />
            <Skeleton className="h-3 w-24 max-w-full" />
        </div>
    </div>
);

export const AIChatBotComp = ({
    aiChat = [
        { id: '1', role: 'assistant', content: 'Hi there! I am your AI assistant. How can I help you clear your doubts today?' },
        { id: '2', role: 'user', content: 'Can you explain the main concept of this lesson?' },
        { id: '3', role: 'assistant', content: 'Certainly! This lesson focuses on the core principles of MERN stack integration...' }
    ],
    courseId,
    lessonId,
    className
}: AiChatCompProps) => {
    // const [messages, setMessages] = useState<Message[]>(aiChat);
    const router = useRouter();
    const [input, setInput] = useState('');
    const authUser = useAuthStore((state) => state.authUser)
    const { data: session, status } = useSession()
    const [lessonCurrentTimestamp, setLessonCurrentTimestamp] = useState<number>(0)
    let messagesPerPageLimit: number = 10
    const userId = session?.user ? session?.user?.id : authUser?._id
    const { messages, isLoading, isSending, sendMessage, sentinelRef, isLoadingMore, aiDailyLimitPerDay, userAiLimitPerCourse } = useChatbotComp({
        courseId: courseId,
        lessonId: lessonId,
        lessonTimestamp: lessonCurrentTimestamp,
        userId: userId,
        messagesPerPage: messagesPerPageLimit
    });
    const isDailyLimitReached = aiDailyLimitPerDay === 0;
    const isUserLimitPerCourseReached = userAiLimitPerCourse === 0;
    console.log("These are the LLM messages ", messages)
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const content = input.trim();
        if (!content || isLoading || isSending || isDailyLimitReached || isUserLimitPerCourseReached) return;

        setInput('');
        void sendMessage(content);
    };
    return (
        <div className={cn('flex flex-col h-125 w-full max-w-md bg-card border border-border rounded-xl shadow-lg overflow-hidden', className)}>
            {/* Header */}
            <div className="p-4 border-b border-border bg-accent/50 flex items-center gap-3 relative">
                <div className="bg-primary text-primary-foreground p-2 rounded-lg">
                    <Sparkles size={20} />
                </div>
                <div>
                    <h3 className="font-semibold text-sm">AI Learning Assistant</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span> Online
                    </p>
                </div>
                <div className="text-white absolute right-0 top-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-4">
                    <Coins aria-hidden="true" className="size-6" />
                    <p title="Daily AI messages remaining">{isDailyLimitReached || isUserLimitPerCourseReached ? 0 : aiDailyLimitPerDay ?? '—'}</p>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4" aria-busy={isLoading || isLoadingMore || isSending}>
                <div ref={sentinelRef} aria-hidden="true" className="h-px" />
                {isLoadingMore && (
                    <div role="status" aria-label="Loading earlier messages" className="space-y-4">
                        <ChatMessageSkeleton />
                        <ChatMessageSkeleton isUser />
                    </div>
                )}
                {isLoading && messages.length === 0 && (
                    <div role="status" aria-label="Loading conversation" className="space-y-4">
                        <ChatMessageSkeleton />
                        <ChatMessageSkeleton isUser />
                        <ChatMessageSkeleton />
                    </div>
                )}
                {messages.map((msg) => (
                    <div key={msg._id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'assistant' ? 'bg-primary/10 text-primary' : 'bg-secondary text-secondary-foreground'
                            }`}>
                            {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
                        </div>
                        <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === 'assistant'
                            ? 'bg-muted text-muted-foreground rounded-tl-none'
                            : 'bg-primary text-primary-foreground rounded-tr-none'
                            }`}>
                            {msg.role === 'assistant' ? <MarkdownMessage content={msg.content} /> : msg.content}
                        </div>
                    </div>
                ))}
                {isSending && (
                    <div role="status" aria-label="AI assistant is responding">
                        <ChatMessageSkeleton />
                    </div>
                )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border bg-card">
                {isUserLimitPerCourseReached || isDailyLimitReached  && (
                    <div className="mb-3 flex flex-col gap-2">
                        <p role="status" className="text-xs text-muted-foreground">
                            {isDailyLimitReached && "Daily AI message limit reached. Chat with your instructor instead"}.
                            {
                                isUserLimitPerCourseReached && "AI message limit reached. Chat with your instructor instead"
                            }
                        </p>
                        <button
                            type="button"
                            onClick={() => router.push('/chat')}
                            className="w-full rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90"
                        >
                            Chat with instructor
                        </button>
                    </div>
                )}
                <form onSubmit={handleSubmit} className="relative flex items-center">
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={isDailyLimitReached ? 'Daily message limit reached' : 'Ask a question...'}
                        aria-label="Ask the AI assistant a question"
                        disabled={isLoading || isDailyLimitReached || isUserLimitPerCourseReached}
                        className="w-full pl-4 pr-12 py-3 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || isLoading || isSending || isDailyLimitReached || isUserLimitPerCourseReached}
                        aria-label="Send message"
                        className="absolute right-2 p-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Send size={16} />
                    </button>
                </form>
            </div>
        </div>
    );
};
