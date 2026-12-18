import { act, renderHook, waitFor } from '@testing-library/react';
import axios from 'axios';
import { toast } from 'sonner';
import { useChatbotComp } from './useChatbotComp';

jest.mock('axios');
jest.mock('sonner', () => ({
    toast: {
        success: jest.fn(),
        error: jest.fn(),
    },
}));
jest.mock('./usePaginationHook', () => ({
    useScrollPaginationHook: () => ({
        observerRef: { current: null },
        hasMore: false,
        isLoading: false,
    }),
}));

describe('useChatbotComp response toasts', () => {
    const courseId = 'course-id';
    const lessonId = 'lesson-id';

    beforeEach(() => {
        jest.clearAllMocks();
        (axios.get as jest.Mock).mockResolvedValue({
            data: {
                data: {
                    messages: [],
                    totalDocs: 0,
                    aiDailyLimitPerDay: 5,
                },
            },
        });
    });

    it('shows the success message returned by the send route', async () => {
        (axios.post as jest.Mock).mockResolvedValue({
            data: {
                data: {
                    userMessage: {},
                    aiMessage: {},
                },
                message: 'Message sent successfully',
            },
        });

        const { result } = renderHook(() => useChatbotComp({ courseId, lessonId }));
        await waitFor(() => expect(axios.get).toHaveBeenCalled());

        await act(async () => {
            await result.current.sendMessage('Hello');
        });

        expect(toast.success).toHaveBeenCalledWith('Message sent successfully');
    });

    it('shows the server error message when sending fails', async () => {
        (axios.isAxiosError as jest.Mock).mockReturnValue(true);
        (axios.post as jest.Mock).mockRejectedValue({
            message: 'Request failed',
            response: { data: { message: 'Daily AI message limit reached' } },
        });

        const { result } = renderHook(() => useChatbotComp({ courseId, lessonId }));
        await waitFor(() => expect(axios.get).toHaveBeenCalled());

        await act(async () => {
            await result.current.sendMessage('Hello');
        });

        expect(toast.error).toHaveBeenCalledWith('Daily AI message limit reached');
    });
});
