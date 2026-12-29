'use client';

import { FormEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Bot, User, Sparkles, Coins, LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useChatbotComp } from '@/hooks/useChatbotComp';
import { useAuthStore } from '@/lib/store/usersStore/useAuthStore';
import { useSession } from 'next-auth/react';
import { Skeleton } from '@/components/ui/skeleton';
import { CCreditPack } from '@/types/client';
import { MarkdownMessage } from '@/components/ui/MarkdownMessage';
import { useTranscationStore } from '@/lib/store/usersStore/useWalletStore';
import CreditPackComponent from '../WalletPageComp/CreditPackComponent';
type Message = {
    id: string;
    role: 'assistant' | 'user';
    content: string;
};

type AiChatCompProps = {
    aiChat?: Message[];
    courseId: string,
    lessonId: string,
    creditPlans?: CCreditPack[];
    lessonTranscript?: any[];
    instructorId: string;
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
    instructorId,
    creditPlans = [],
    className
}: AiChatCompProps) => {
    // const [messages, setMessages] = useState<Message[]>(aiChat);
    const router = useRouter();
    const [input, setInput] = useState('');
    const [isCreditMenuOpen, setIsCreditMenuOpen] = useState(false);
    const openCreditPackMenu = useCallback(() => setIsCreditMenuOpen(true), []);
    const authUser = useAuthStore((state) => state.authUser)
    const fixedCredit = 2
    const { data: session, status } = useSession()
    const [lessonCurrentTimestamp, setLessonCurrentTimestamp] = useState<number>(0)
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const lastScrolledMessageIdRef = useRef<string | null>(null);
    const walletFetchStartedRef = useRef(false);
    let messagesPerPageLimit: number = 10
    const userId = session?.user ? session?.user?.id : authUser?._id
    const { messages, isLoading, isSending, sendMessage, sentinelRef, isLoadingMore, aiDailyLimitPerDay, aiLimitPerCourse, escalateToInstructor, error } = useChatbotComp({
        courseId: courseId,
        lessonId: lessonId,
        lessonTimestamp: lessonCurrentTimestamp,
        userId: userId,
        instructorId: instructorId,
        messagesPerPage: messagesPerPageLimit,
        onInsufficientCredits: openCreditPackMenu,
    });
    const [isEscalating, setIsEscalating] = useState(false);
    const escalateChatLoadingRef = useRef(false);
    const userWallet = useTranscationStore((state) => state.userWallet);
    const isWalletLoading = useTranscationStore((state) => state.isLoading);
    const fetchWalletWithTransactions = useTranscationStore(
        (state) => state.fetchWalletWithTransactions
    );
    const isDailyLimitReached = aiDailyLimitPerDay === 0;
    const isCourseLimitReached = aiLimitPerCourse === 0;
    const isCreditShort = Boolean(userWallet?._id) && userWallet.credits < fixedCredit;
    console.log("These are the LLM messages ", messages)

    useEffect(() => {
        if (
            status === "authenticated" &&
            !userWallet?._id &&
            !isWalletLoading &&
            !walletFetchStartedRef.current
        ) {
            walletFetchStartedRef.current = true;
            void fetchWalletWithTransactions();
        }
    }, [fetchWalletWithTransactions, isWalletLoading, status, userWallet?._id]);

    useLayoutEffect(() => {
        if (isLoading) {
            lastScrolledMessageIdRef.current = null;
            return;
        }
        const latestMessage = messages[messages.length - 1];
        if (!latestMessage || latestMessage._id === lastScrolledMessageIdRef.current) return;

        const container = messagesContainerRef.current;
        if (!container) return;
        container.scrollTop = container.scrollHeight;
        lastScrolledMessageIdRef.current = latestMessage._id;
    }, [isLoading, messages]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const content = input.trim();
        if (!content || isLoading || isSending || isDailyLimitReached || isCourseLimitReached) return;

        setInput('');
        void sendMessage(content);
    };

    const handleChatWithInstructor = async () => {
        if (isCreditShort) {
            setIsCreditMenuOpen(true);
            return;
        }
        if (escalateChatLoadingRef.current) return;

        escalateChatLoadingRef.current = true;
        setIsEscalating(true);
        try {
            await escalateToInstructor();
        } finally {
            escalateChatLoadingRef.current = false;
            setIsEscalating(false);
        }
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
                <div className="text-white absolute right-2  flex gap-4">
                    <Coins aria-hidden="true" className="size-6" />
                    <p title="Daily AI messages remaining">Daily: {isDailyLimitReached ? 0 : aiDailyLimitPerDay ?? '—'} | Course: {isCourseLimitReached ? 0 : aiLimitPerCourse ?? '—'}</p>
                </div>
            </div>

            {/* Messages */}
            <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4" aria-busy={isLoading || isLoadingMore || isSending}>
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
                    <div role="status" aria-label="AI assistant is thinking" className="flex gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Bot size={16} aria-hidden="true" />
                        </div>
                        <div className="flex items-center gap-1 rounded-2xl rounded-tl-none bg-muted px-4 py-3 text-sm text-muted-foreground">
                            <span className="sr-only">AI Tutor is thinking</span>
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-current motion-safe:animate-bounce" />
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-current motion-safe:animate-bounce [animation-delay:150ms]" />
                            <span aria-hidden="true" className="size-1.5 rounded-full bg-current motion-safe:animate-bounce [animation-delay:300ms]" />
                        </div>
                    </div>
                )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border bg-card">
                {isCreditMenuOpen && (
                    <CreditPackComponent
                        isCreditMenuOpen={isCreditMenuOpen}
                        setIsCreditMenuOpen={setIsCreditMenuOpen}
                        creditPlans={creditPlans}
                    />
                )}
                {(isCourseLimitReached || isDailyLimitReached || isCreditShort) && (
                    <div className="mb-3 flex flex-col gap-2">
                        <p role="status" className="text-xs text-muted-foreground">
                            {isDailyLimitReached && "Daily AI message limit reached. Chat with your instructor instead"}.
                            {isCourseLimitReached && "Course AI message limit reached. Chat with your instructor instead"}
                            {isCreditShort && "You need credits to chat with an instructor."}
                        </p>
                        <button
                            type="button"
                            onClick={handleChatWithInstructor}
                            disabled={isEscalating}
                            aria-busy={isEscalating}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {isEscalating ? (
                                <>
                                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                                    <span>Starting instructor chat...</span>
                                </>
                            ) : isCreditShort ? (
                                'Buy credits to chat with instructor'
                            ) : (
                                `Chat with Instructor (${fixedCredit} credits)`
                            )}
                        </button>
                    </div>
                )}
                <form onSubmit={handleSubmit} className="relative flex items-center">
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={isDailyLimitReached ? 'Daily message limit reached' : isCourseLimitReached ? 'Course message limit reached' : 'Ask a question...'}
                        aria-label="Ask the AI assistant a question"
                        disabled={isLoading || isDailyLimitReached || isCourseLimitReached}
                        className="w-full pl-4 pr-12 py-3 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || isLoading || isSending || isDailyLimitReached || isCourseLimitReached}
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
