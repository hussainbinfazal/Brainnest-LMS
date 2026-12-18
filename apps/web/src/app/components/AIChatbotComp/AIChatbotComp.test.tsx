import { render } from '@testing-library/react';
import { useChatbotComp } from '@/hooks/useChatbotComp';
import { AIChatBotComp } from './AIChatbotComp';

jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('next-auth/react', () => ({
    useSession: () => ({ data: null, status: 'unauthenticated' }),
}));
jest.mock('@/lib/store/usersStore/useAuthStore', () => ({
    useAuthStore: (selector: (state: { authUser: null }) => unknown) =>
        selector({ authUser: null }),
}));
jest.mock('@/hooks/useChatbotComp', () => ({
    useChatbotComp: jest.fn(),
}));

const mockUseChatbotComp = jest.mocked(useChatbotComp);

const createMessage = (id: string) => ({
    _id: id,
    userId: 'user-id',
    courseId: 'course-id',
    lessonId: 'lesson-id',
    role: 'user' as const,
    content: `Message ${id}`,
    createdAt: new Date(),
    updatedAt: new Date(),
    expiresAt: new Date(),
});

const createHookValue = (messages: ReturnType<typeof createMessage>[]) => ({
    messages,
    isLoading: false,
    isSending: false,
    error: null,
    sendMessage: jest.fn(),
    clearMessages: jest.fn(),
    retryLastMessage: jest.fn(),
    loadMoreMessages: jest.fn(),
    hasMoreMessages: false,
    sentinelRef: { current: null },
    isLoadingMore: false,
    aiDailyLimitPerDay: 5,
    aiLimitPerCourse: 10,
});

describe('AIChatBotComp scroll position', () => {
    let scrollHeight = 400;

    beforeEach(() => {
        scrollHeight = 400;
        Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
            configurable: true,
            get: () => scrollHeight,
        });
        mockUseChatbotComp.mockReturnValue(createHookValue([createMessage('latest')]));
    });

    it('opens and follows new messages without jumping when older messages are prepended', () => {
        const { container, rerender } = render(
            <AIChatBotComp courseId="course-id" lessonId="lesson-id" />
        );
        const messagesContainer = container.querySelector('[aria-busy="false"]') as HTMLDivElement;

        expect(messagesContainer.scrollTop).toBe(400);

        scrollHeight = 800;
        mockUseChatbotComp.mockReturnValue(
            createHookValue([createMessage('older'), createMessage('latest')])
        );
        rerender(<AIChatBotComp courseId="course-id" lessonId="lesson-id" />);

        expect(messagesContainer.scrollTop).toBe(400);

        scrollHeight = 1200;
        mockUseChatbotComp.mockReturnValue(
            createHookValue([
                createMessage('older'),
                createMessage('latest'),
                createMessage('new-message'),
            ])
        );
        rerender(<AIChatBotComp courseId="course-id" lessonId="lesson-id" />);

        expect(messagesContainer.scrollTop).toBe(1200);
    });
});
