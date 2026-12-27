import { withRetry } from "@/lib/helpers/retryHelper";
import { CMessage } from "@/types/client";
import { clientLogger } from "@/utils/clientLogger/clientLogger";
import axios from "axios";
import { toast } from "sonner";
import { create } from "zustand";


type MessageData = {
    message: string;
    studentId: string;
    instructorId: string;
};
type ChatMessage = CMessage & {
    clientMessageId?: string;
    status?: "sending" | "sent" | "failed";
};

type CChatStore = {
    messages: ChatMessage[],
    chatPaginationPage: number,
    chatPaginationLimit: number;
    setMessages: (messages: ChatMessage[]) => void;
    setPaginationPage: (page: number) => void;
    setPaginationLimit: (limit: number) => void;
    sendMessage: (data: MessageData, existingId?: string) => Promise<void>;
    clearMessages: () => void;
    fetchMessages: (
        userId: string,
        instructorId: string,
        page: number,
        limit: number,
    ) => Promise<void>;
}
let fetchController: AbortController | null = null;
export const useChatStore = create<CChatStore>((set, get) => ({
    chatPaginationPage: 1,
    chatPaginationLimit: 10,
    messages: [],
    setMessages: (messages) => set({ messages }),
    setPaginationPage: (newPage: number) => set({ chatPaginationPage: newPage }),
    setPaginationLimit: (newLimit: number) => set({ chatPaginationLimit: newLimit }),
    sendMessage: async (messageData, existingId) => {
        const clientMessageId = existingId ?? crypto.randomUUID();
        //Prevent Double Click
        if (get().messages.some((m) => m.clientMessageId === clientMessageId && m.status === 'sending')) return;
        const pending = { ...messageData, clientMessageId, status: "sending" } as unknown as ChatMessage;
        set((state) => ({ messages: [...state.messages.filter((m) => m.clientMessageId !== clientMessageId), pending] }));
        const mark = (status: "sent" | "failed") => set((state) => ({ messages: state.messages.map((m) => (m.clientMessageId === clientMessageId ? { ...m, status } : m)) }))
        try {
            const chatServiceUrl = process.env.NEXT_PUBLIC_CHAT_SERVICE_URL
            if (!chatServiceUrl) throw new Error("Something went wrong with the message service");
            await withRetry(() =>
                axios.post(`${chatServiceUrl}/message/send`, { messageData, clientMessageId }, { timeout: 8000 }),
            );

            ///Matk this message updated
            mark("sent")
        } catch (error: unknown) {
            mark('failed');
            clientLogger.error("Something went wrong with message service, please try again");
            clientLogger.error(`Send message failed: ${String(error)}`);
            // Tell the user
            toast.error("Message not sent. Tap it to retry.");
        }
    },
    clearMessages: () => {

        fetchController?.abort();
        set({ messages: [] })
    },
    fetchMessages: async (userId: string, instructorId: string, page: number, limit: number) => {
        if (!userId || !instructorId || userId === instructorId) return;
        fetchController?.abort();
        const controller = new AbortController();
        fetchController = controller;
        try {
            const chatServiceUrl = process.env.NEXT_PUBLIC_CHAT_SERVICE_URL
            if (!chatServiceUrl) throw new Error("Something went wrong with the message service")
            const { data } = await withRetry(
                // One attempt
                () => axios.get<ChatMessage[]>(`${chatServiceUrl}/messages`, {
                    // Say whose chat we want (match your backend's names)
                    params: { userId, instructorId, page, limit },
                    // Per-attempt timeout
                    timeout: 8000,
                    // Allows cancelling the request
                    signal: controller.signal,
                    // End of request
                }),
                // Also allows cancelling the backoff wait
                { signal: controller.signal },
                // End of withRetry
            );
            // const { data: messages } = await axios.get<CMessage[]>(
            //     `${chatServiceUrl}/messages`, {
            //     params: { userId, instructorId, page, limit },
            //     timeout: 8000,
            //     signal?: controller.signal,
            // },
            // );
            if (controller.signal.aborted) return;
            set((state) => ({
                ...state,
                messages: [...data, ...state.messages,],
            }));
        } catch (error: unknown) {
            if (controller.signal.aborted) return;
            clientLogger.error(`Fetch messages failed: ${String(error)}`);
            // Tell the user
            toast.error("Couldn't load messages.");
        }
    },
}));