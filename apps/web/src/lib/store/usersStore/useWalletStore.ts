"use client";

import { create } from "zustand";
import axios, { AxiosError } from "axios";
import { toast } from "sonner";
import { CCourse, CCourseStore, CReview, CWallet, CWalletTx } from "@/types/client";
import { CCategoryWithChildren } from "../../cachedHelpers/non-Admin-Cached/getCachedCategory";
import { clientLogger } from "@/utils/clientLogger/clientLogger";


export interface CTransactionStore {
    userWallet?: CWallet;
    transactions: CWalletTx[];
    cachedCurrentPageNumber: number;
    cachedTotalTransactions: number;
    isLoading: boolean;


    fetchPaginatedCourse: (options: {
        page: number;
        itemsPerPage: number;
    }) => Promise<{
        paginatedTransactions: CWalletTx[];
        currentPage: number;
        totalTransactions: number;
    }>;

    setPaginatedCourses: (
        paginatedTransactions: CWalletTx[],
        totalTransactions: number
    ) => void;

    clearPaginatedCourses: () => void;

}
export const useTranscationStore = create<CTransactionStore>((set, get) => ({
    userWallet: {} as CWallet,
    transactions: [] as CWalletTx[],
    cachedCurrentPageNumber: 1,
    cachedTransactionsLimit: 20,
    cachedTotalTransactions: 0,
    isLoading: false,
    fetchPaginatedCourse: async ({
        page,
        itemsPerPage,
    }: {
        page: number;
        itemsPerPage: number;
    }) => {
        set({ isLoading: true });
        try {
            const params = new URLSearchParams({
                page: page.toString(),
                limit: itemsPerPage.toString(),
            });
            const response = await axios.get(`/api/users/transactions?${params.toString()}`);
            const {
                data,
                currentPage,
                totalTransactions,
            } = response.data;
            const paginatedTransactions = data;
            get().setPaginatedCourses(
                paginatedTransactions,
                totalTransactions,
            );
            set({
                cachedCurrentPageNumber: currentPage,
            });
            return {
                paginatedTransactions,
                currentPage,
                totalTransactions,
            };
            // return;
        } catch (error: unknown) {
            let message = "Something went wrong";
            if (axios.isAxiosError(error)) {
                message = error.response?.data?.message || error.message || message;
            } else if (error instanceof Error) {
                message = error.message;
            }
            clientLogger.error("Failed to fetch paginated wallet transactions", { message });
            return {
                paginatedTransactions: [],
                currentPage: 1,
                totalTransactions: 0,
            };
        } finally {
            set({ isLoading: false });
        }
    },

    setPaginatedCourses: (
        newPaginatedTransactions,
        newTotalTransactions,
    ) =>
        set({
            transactions: newPaginatedTransactions,
            cachedTotalTransactions: newTotalTransactions,
        }),


    clearPaginatedCourses: () =>
        set({
            userWallet: undefined,
            transactions: [],
            cachedCurrentPageNumber: 1,
            cachedTotalTransactions: 0,
        }),
}));



