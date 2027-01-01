"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Configuration options for basic pagination hook.
 *
 * @interface UsePaginationOptions
 * @property {number} [itemsPerPage=10] - Number of items to show per page
 * @property {number} [maxVisiblePages=4] - Maximum number of page buttons to show
 * @property {number} [initialPage=1] - Page number to start on (1-indexed)
 */
type UsePaginationOptions = {
    itemsPerPage?: number;
    maxVisiblePages?: number;
    initialPage?: number;
};

/**
 * Configuration options for infinite scroll pagination hook.
 *
 * @interface UseScrollPaginationOptions
 * @property {readonly T[]} docs - Currently loaded documents/items
 * @property {number} totalDocs - Total number of documents available
 * @property {Function} loadMore - Function to call when loading more items
 * @property {Element | Document | null} [root] - Root element for intersection observer
 * @property {string} [rootMargin="0px"] - Margin around the root for intersection detection
 * @property {number | number[]} [threshold=0] - Intersection threshold(s) to trigger load
 */
export type UseScrollPaginationOptions<T> = {
    docs: readonly T[];
    totalDocs: number;
    loadMore: () => void | Promise<void>;
    root?: Element | Document | null;
    rootMargin?: string;
    threshold?: number | number[];
};

/**
 * Hook for basic page-based pagination.
 *
 * Provides state and utilities for traditional pagination with page numbers,
 * next/previous navigation, and page change handling.
 *
 * @param options - Configuration options for pagination behavior
 * @returns Object containing pagination state and control functions
 *
 * @example
 * // Basic usage in a component
 * const {
 *   currentPage,
 *   totalPages,
 *   handlePageChange,
 *   hasNextPage,
 *   hasPrevPage
 * } = usePaginationHook({ itemsPerPage: 10, initialPage: 1 });
 *
 * // Update total pages when data loads
 * useEffect(() => {
 *   setTotalPages(Math.ceil(totalItems / itemsPerPage));
 * }, [totalItems]);
 *
 * // Render page buttons
 * return (
 *   <div>
 *     <button onClick={() => handlePageChange(currentPage - 1)} disabled={!hasPrevPage}>
 *       Previous
 *     </button>
 *     {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
 *       <button key={page} onClick={() => handlePageChange(page)}>
 *         {page}
 *       </button>
 *     ))}
 *     <button onClick={() => handlePageChange(currentPage + 1)} disabled={!hasNextPage}>
 *       Next
 *     </button>
 *   </div>
 * );
 */
export function usePaginationHook({
    itemsPerPage = 10,
    maxVisiblePages = 4,
    initialPage = 1,
}: UsePaginationOptions = {}) {
    // Current active page (1-indexed)
    const [currentPage, setCurrentPage] = useState<number>(initialPage);
    // Total number of pages available
    const [totalPages, setTotalPages] = useState<number>(0);
    // Total number of items across all pages
    const [totalItems, setTotalItems] = useState<number>(0);
    // Whether there's a next page available
    const [hasNextPage, setHasNextPage] = useState<boolean>(false);
    // Whether there's a previous page available
    const [hasPrevPage, setHasPrevPage] = useState<boolean>(false);

    /**
     * Handles page change with bounds checking.
     *
     * Only updates currentPage if the target page is within valid range (1 to totalPages).
     *
     * @param page - The page number to navigate to
     */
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


/**
 * Hook for infinite scroll / scroll-based pagination.
 *
 * Uses the Intersection Observer API to detect when a sentinel element
 * (typically a loading indicator at the bottom of a list) enters the viewport,
 * then automatically triggers the loadMore function.
 *
 * @param options - Configuration for scroll-based pagination
 * @param options.docs - Currently loaded documents (used to determine if more exist)
 * @param options.totalDocs - Total available documents (for hasMore calculation)
 * @param options.loadMore - Async function to fetch the next page of data
 * @param options.root - Root element for intersection observer (default: viewport)
 * @param options.rootMargin - Margin around root for early/late triggering
 * @param options.threshold - Intersection threshold to trigger load
 *
 * @returns Object with observer ref, loading state, and manual load trigger
 *
 * @example
 * // Basic infinite scroll list
 * const { docs, totalDocs, fetchMore } = useQuery({ ... });
 *
 * const { observerRef, hasMore, isLoading, error, loadMore } = useScrollPaginationHook({
 *   docs,
 *   totalDocs,
 *   loadMore: fetchMore,
 *   rootMargin: "100px" // Start loading 100px before reaching bottom
 * });
 *
 * return (
 *   <div>
 *     {docs.map(item => <Item key={item.id} data={item} />)}
 *     {hasMore && (
 *       <div ref={observerRef}>
 *         {isLoading ? <Spinner /> : <button onClick={loadMore}>Load More</button>}
 *       </div>
 *     )}
 *     {error && <ErrorMessage error={error} />}
 *   </div>
 * );
 *
 * @complexity O(1) for observer setup, O(n) for intersection checks (browser optimized)
 *
 * @note The observer watches the element referenced by observerRef.
 *       Attach this ref to an element at the bottom of your list.
 * @note Automatically cleans up the observer on unmount or dependency changes.
 */
export function useScrollPaginationHook<T>({
    docs,
    totalDocs,
    loadMore: fetchMore,
    root = null,
    rootMargin = "0px",
    threshold = 0,
}: UseScrollPaginationOptions<T>) {
    // Whether more documents are available to load
    const hasMore = docs.length < totalDocs;
    // Ref for the sentinel element that triggers loading when visible
    const observerRef = useRef<HTMLDivElement>(null);
    // Ref to prevent concurrent loadMore calls
    const loadingRef = useRef<boolean>(false);
    // Loading state for UI feedback
    const [isLoading, setIsLoading] = useState<boolean>(false);
    // Error state if loadMore fails
    const [error, setError] = useState<unknown | null>(null);

    /**
     * Wrapper around fetchMore with loading state management.
     *
     * - Prevents multiple concurrent loads using loadingRef
     * - Sets loading state for UI
     * - Clears previous errors
     * - Catches and stores errors
     * - Resets loading state in finally block
     */
    const loadMore = useCallback(async (): Promise<void> => {
        // Skip if already loading or no more data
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

    // Set up Intersection Observer to detect when sentinel element is visible
    useEffect(() => {
        const target = observerRef.current;
        // Skip if no target or no more data to load
        if (!target || !hasMore) {
            return;
        }

        /**
         * Intersection Observer callback.
         * Triggers loadMore when the sentinel element intersects with the viewport.
         *
         * @param entries - Array of intersection observer entries
         */
        const observer = new IntersectionObserver(
            (entries) => {
                // Check if any entry is intersecting (visible)
                if (entries.some((entry) => entry.isIntersecting)) {
                    void loadMore(); // Trigger load (void to ignore promise)
                }
            },
            { root, rootMargin, threshold }
        );

        // Start observing the sentinel element
        observer.observe(target);
        // Cleanup: disconnect observer on unmount or dependency change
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