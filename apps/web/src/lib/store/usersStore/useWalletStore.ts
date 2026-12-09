"use client";

import axios from "axios";
import { create } from "zustand";
import type { CWallet, CWalletTx } from "@/types/client";
import { clientLogger } from "@/utils/clientLogger/clientLogger";

interface PaginatedTransactionsResult {
  paginatedTransactions: CWalletTx[];
  currentPage: number;
  totalTransactions: number;
}

interface PaginatedTransactionsOptions {
  page: number;
  limit: number;
}

interface CTransactionStore {
  userWallet?: CWallet;
  transactions: CWalletTx[];
  cachedCurrentPageNumber: number;
  cachedTransactionsLimit: number;
  cachedTotalTransactions: number;
  isLoading: boolean;
  fetchPaginatedTransactions: (
    options: PaginatedTransactionsOptions,
  ) => Promise<PaginatedTransactionsResult>;
  setPaginatedTransactions: (
    paginatedTransactions: CWalletTx[],
    totalTransactions: number,
  ) => void;
  clearPaginatedTransactions: () => void;
  fetchWalletWithTransactions: () => Promise<PaginatedTransactionsResult>;
}

export const useTranscationStore = create<CTransactionStore>((set, get) => ({
  userWallet: {} as CWallet,
  transactions: [],
  cachedCurrentPageNumber: 1,
  cachedTransactionsLimit: 10,
  cachedTotalTransactions: 0,
  isLoading: false,

  fetchPaginatedTransactions: async ({ page, limit }) => {
    set({ isLoading: true });

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      const response = await axios.get(
        `/api/users/transactions?${params.toString()}`,
      );
      const {
        data: paginatedTransactions,
        currentPage,
        totalTransactions,
      } = response.data;

      get().setPaginatedTransactions(
        paginatedTransactions,
        totalTransactions,
      );
      set({
        cachedCurrentPageNumber: currentPage,
        cachedTransactionsLimit: limit,
      });

      return {
        paginatedTransactions,
        currentPage,
        totalTransactions,
      };
    } catch (error: unknown) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message || error.message
        : error instanceof Error
          ? error.message
          : "Something went wrong";

      clientLogger.error("Failed to fetch paginated wallet transactions", {
        message,
      });
      return {
        paginatedTransactions: [],
        currentPage: 1,
        totalTransactions: 0,
      };
    } finally {
      set({ isLoading: false });
    }
  },

  fetchWalletWithTransactions: async () => {
    set({ isLoading: true });

    try {
      const params = new URLSearchParams({
        page: get().cachedCurrentPageNumber.toString(),
        limit: get().cachedTransactionsLimit.toString(),
      });
      const response = await axios.get(
        `/api/users/wallet/transactions?${params.toString()}`,
      );
      const {
        data: { wallet, transactions: paginatedTransactions },
        currentPage,
        totalTransactions,
      } = response.data;

      set({
        userWallet: wallet,
        transactions: paginatedTransactions,
        cachedCurrentPageNumber: currentPage,
        cachedTotalTransactions: totalTransactions,
      });

      return {
        paginatedTransactions,
        currentPage,
        totalTransactions,
      };
    } catch (error: unknown) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message || error.message
        : error instanceof Error
          ? error.message
          : "Something went wrong";

      clientLogger.error("Failed to fetch wallet with transactions", {
        message,
      });
      return {
        paginatedTransactions: [],
        currentPage: 1,
        totalTransactions: 0,
      };
    } finally {
      set({ isLoading: false });
    }
  },

  setPaginatedTransactions: (
    paginatedTransactions,
    totalTransactions,
  ) =>
    set((state) => ({
      transactions: [...state.transactions, ...paginatedTransactions],
      cachedTotalTransactions: totalTransactions,
    })),

  clearPaginatedTransactions: () =>
    set({
      userWallet: undefined,
      transactions: [],
      cachedCurrentPageNumber: 1,
      cachedTotalTransactions: 0,
    }),
}));
