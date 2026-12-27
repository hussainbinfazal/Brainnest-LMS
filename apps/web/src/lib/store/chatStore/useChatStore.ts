import { CMessage } from "@/types/client";
import { clientLogger } from "@/utils/clientLogger/clientLogger";
import axios from "axios";
import { toast } from "sonner";
import { create } from "zustand";

export const useChatStore = create<CChatStore>((set, get))=> ({
    chatRoom: {},
    chatPaginationPage: 1,
    chatPaginationLimit: 10,
    messages: [{}],
    setMessages: (newMessages: {}) => set({ messages: newMessages }),
    setPaginationPage: (newPage: number) => set({ chatPaginationPage: newPage }),
    setPaginationLimit: (newLimit: number) => set({ chatPaginationLimit: newLimit }),
    sendMessage: async (messageData: {
        message: string,
        studentId: string,
        instructorId: string,
    }) => {
        try {
            const chatServiceUrl = process.env.NEXT_PUBLIC_CHAT_SERVICE_URL
            if (!chatServiceUrl) throw new Error("Something went wrong with the message service")
            const response = await axios.post(`${chatServiceUrl}/message/send`, { messageData })
            if (response.status === 200) {
                set((state) => ({
                    ...state,
                    messages: [...state.messages, messageData],
                }));
            }
        } catch (error: unknown) {
            clientLogger.error("Something went wrong with message service, please try again")
        }
    },
    clearMessages: () => set({ messages: [] }),
    fetchMessages: async (userId: string, instructorId: string, page: number, limit: number) => {
        if (!userId || !instructorId) return;
        if (userId === instructorId) return;
        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
            })
            const chatServiceUrl = process.env.NEXT_PUBLIC_CHAT_SERVICE_URL
            if (!chatServiceUrl) throw new Error("Something went wrong with the message service")
            const { data: messages } = await axios.get<CMessage[]>(
                `${chatServiceUrl}/messages?${params.toString()}`,
            );
            set((state) => ({
                ...state,
                messages: [...messages, ...state.messages,],
            }));
        } catch (error: unknown) {
            clientLogger.error("Something went wrong while fetching messages from the user")
        }
    },
})