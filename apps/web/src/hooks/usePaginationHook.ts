"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type UsePaginationOptions = {
    itemsPerPage?: number;
    maxVisiblePages?: number;
    initialPage?: number;
};
export type UseScrollPaginationOptions<T> = {
    docs: readonly T[];
    totalDocs: number;
    loadMore: () => void | Promise<void>;
    root?: Element | Document | null;
    rootMargin?: string;
    threshold?: number | number[];
};

export function usePaginationHook({
    itemsPerPage = 10,
    maxVisiblePages = 4,
    initialPage = 1,
}: UsePaginationOptions = {}) {
    const [currentPage, setCurrentPage] = useState<number>(initialPage);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [totalItems, setTotalItems] = useState<number>(0);
    const [hasNextPage, setHasNextPage] = useState<boolean>(false);
    const [hasPrevPage, setHasPrevPage] = useState<boolean>(false);

    const handlePageChange = useCallback(
        (page: number): void => {
            if (page >= 1 && page <= totalPages) {
                setCurrentPage(page);
            }
        },
        [totalPages]
    );

    return {
        itemsPerPage,
        maxVisiblePages,
        currentPage,
        setCurrentPage,
        totalPages,
        setTotalPages,
        totalItems,
        setTotalItems,
        hasNextPage,
        setHasNextPage,
        hasPrevPage,
        setHasPrevPage,
        handlePageChange,
    };
}


export function useScrollPaginationHook<T>({
    docs,
    totalDocs,
    loadMore: fetchMore,
    root = null,
    rootMargin = "0px",
    threshold = 0,
}: UseScrollPaginationOptions<T>) {
    const hasMore = docs.length < totalDocs;
    const observerRef = useRef<HTMLDivElement>(null);
    const loadingRef = useRef<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<unknown | null>(null);

    const loadMore = useCallback(async (): Promise<void> => {
        if (loadingRef.current || !hasMore) {
            return;
        }

        loadingRef.current = true;;
        setIsLoading(true);
        setError(null);

        try {
            await fetchMore();
        } catch (caughtError: unknown) {
            setError(caughtError);
        } finally {
            loadingRef.current = false;
            setIsLoading(false);
        }
    }, [fetchMore, hasMore]);

    useEffect(() => {
        const target = observerRef.current;
        if (!target || !hasMore) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    void loadMore();
                }
            },
            { root, rootMargin, threshold }
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, [hasMore, loadMore, root, rootMargin, threshold]);

    return {
        observerRef,
        hasMore,
        isLoading,
        error,
        loadMore,
    };
}
