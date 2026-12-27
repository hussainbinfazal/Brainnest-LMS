import { withRetry } from "@/lib/helpers/retryHelper";
import { CDoubtThread } from "@/types/client";
import { clientLogger } from "@/utils/clientLogger/clientLogger";
import axios from "axios";
import { toast } from "sonner";
import { create } from "zustand";

type CDoubtStore = {
    doubtThreads: CDoubtThread[];
    setDoubtThread: (doubtThread: CDoubtThread) => void;
    clearDoubtThreads: () => void;
    fetchDoubtThread: (
        threadId: string,
        instructorId: string,
        studentId: string,
    ) => Promise<void>;
};

let fetchController: AbortController | null = null;
export const useDoubtStore = create<CDoubtStore>((set) => ({
    doubtThreads: [],
    setDoubtThread: (doubtThread) =>
        set((state) => ({
            doubtThreads: [...state.doubtThreads, doubtThread],
        })),
    clearDoubtThreads: () => {

        fetchController?.abort();
        set({ doubtThreads: [] })
    },
    fetchDoubtThread: async (threadId: string, instructorId: string, studentId: string) => {
        if (!threadId || !instructorId || studentId === instructorId) return;
        fetchController?.abort();
        const controller = new AbortController();
        fetchController = controller;
        try {

            const { data } = await withRetry(
                // One attempt
                () => axios.get<CDoubtThread[]>(`api/doubts`, {
                    // Say whose chat we want (match your backend's names)
                    params: { threadId, instructorId, studentId },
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
                doubtThreads: [...state.doubtThreads, ...data],
            }));
        } catch (error: unknown) {
            if (controller.signal.aborted) return;
            clientLogger.error(`Fetch DoubtThreads failed: ${String(error)}`);
            // Tell the user
            toast.error("Couldn't Doubt Thread of this user.");
        }
    },
}));