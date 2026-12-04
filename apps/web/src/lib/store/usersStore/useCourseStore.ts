"use client";

import { create } from "zustand";
import axios, { AxiosError } from "axios";
import { toast } from "sonner";
import { CCourse, CCourseStore, CReview } from "@/types/client";
import { CCategoryWithChildren } from "../../cachedHelpers/non-Admin-Cached/getCachedCategory";
import { clientLogger } from "@/utils/clientLogger/clientLogger";

export const useCourseStore = create<CCourseStore>((set, get) => ({
  courses: [] as CCourse[],
  cachedCurrentPageNumber: 1,
  cachedTotalPages: 1,
  cachedHasNextPage: false,
  cachedHasPrevPage: false,
  cachedTotalCourses: 0,
  cachedUserEnrolledCourses: [] as CCourse[],
  cachedUserEnrolledTotalPages: 1,
  cachedUserEnrolledHasNextPage: false,
  cachedUserEnrolledHasPrevPage: false,
  cachedUserEnrolledCurrentPageNumber: 1,
  cachedUserEnrolledTotalCourses: 0,
  cachedPaginatedCourses: [] as CCourse[],
  reviews: [] as CReview[],
  categories: [] as CCategoryWithChildren[],
  isLoading: false,
  isEnrolledCourseLoading: false,
  hasFetched: false,
  fetchCourses: async ({
    fetchedCourses,
    fetchedReviews,
    fetchedCategories,
    force = false,
  } = {}): Promise<CCourse[]> => {
    if (fetchedCourses) {
      set({
        courses: fetchedCourses,
        ...(fetchedReviews && { reviews: fetchedReviews }),
        ...(fetchedCategories && { categories: fetchedCategories }),

        ...(fetchedCategories && { categories: fetchedCategories }),
        hasFetched: true,
      });
      // console.log("There are the courses in the store", fetchedCourses)
      // console.log("There are the categories in the store", fetchedCategories)
      return fetchedCourses;
    }
    const { courses, hasFetched, isLoading } = get();
    if (hasFetched && !force) return courses;
    if (isLoading) {
      return courses;
    }
    set({ isLoading: true });
    try {
      const response = await axios.get("/api/course");
      const data = response.data;
      const fetchedCourses = data.courses ?? data;
      const fetchedReviews = data.reviews ?? [];
      const fetchedCategories = data.categories ?? [];
      set({
        courses: fetchedCourses,
        reviews: fetchedReviews,
        categories: fetchedCategories,
        hasFetched: true,
        isLoading: false,
      });
      // console.log("Response", response.data);
      return fetchedCourses;
    } catch (err: unknown) {
      let message = "Something went wrong";
      if (axios.isAxiosError(err)) {
        message = err.response?.data?.message || err.message || message;
      } else if (err instanceof Error) {
        message = err.message;
      }
      toast.error(message);
      set({
        isLoading: false,
      });
      return [];
    }
  },

  fetchPaginatedCourse: async ({
    page,
    itemsPerPage,
    category,
    childCategory,
    languages = [],
    levels = [],
  }: {
    page: number;
    itemsPerPage: number;
    category?: string;
    childCategory?: string;
    languages?: string[];
    levels?: string[];
  }) => {
    set({ isLoading: true });
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: itemsPerPage.toString(),
      });
      if (category) {
        params.append("category", category);
      }
      if (childCategory) {
        params.append("childCategories", childCategory);
      }

      languages.forEach((id: string) => params.append("languages", id));
      levels.forEach((id: string) => params.append("level", id));

      const response = await axios.get(`/api/courses?${params.toString()}`);
      const {
        data,
        currentPage,
        totalPages,
        hasNextPage,
        hasPrevPage,
        totalCourses,
      } = response.data;
      const paginatedCourses = data;
      get().setPaginatedCourses(
        paginatedCourses,
        hasNextPage,
        hasPrevPage,
        currentPage,
        totalPages,
        totalCourses
      );
      set({
        cachedCurrentPageNumber: currentPage,
        cachedTotalPages: totalPages,
        cachedHasNextPage: hasNextPage,
        cachedHasPrevPage: hasPrevPage,
      });
      return {
        paginatedCourses,
        currentPage,
        hasNextPage,
        hasPrevPage,
        totalPages,
        totalCourses,
      };
      // return;
    } catch (error: unknown) {
      let message = "Something went wrong";
      if (axios.isAxiosError(error)) {
        message = error.response?.data?.message || error.message || message;
      } else if (error instanceof Error) {
        message = error.message;
      }
      clientLogger.error("Failed to fetch paginated courses", { message });
      return {
        paginatedCourses: [],
        currentPage: 1,
        hasNextPage: false,
        hasPrevPage: false,
        totalPages: 1,
        totalCourses: 0,
      };
    } finally {
      set({ isLoading: false });
    }
  },
  fetchUserEnrolledCourses: async ({
    userId,
    page,
    limit,
  }: {
    userId: string;
    page: number;
    limit: number;
  }) => {
    set({ isEnrolledCourseLoading: true });
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      const response = await axios.get(`/api/courses/user-enrolled-courses?${params.toString()}`);
      const {
        data,
      } = response.data;
      const {
        courses,
        currentPage,
        totalPages,
        hasNextPage,
        hasPrevPage,
        totalCourses,
      } = data;
      const enrolledCourses = data;
      get().setUserEnrolledCourses(
        courses,
        hasNextPage,
        hasPrevPage,
        currentPage,
        totalPages,
        totalCourses
      );
      set({
        cachedUserEnrolledCurrentPageNumber: currentPage,
        cachedTotalPages: totalPages,
        cachedHasNextPage: hasNextPage,
        cachedHasPrevPage: hasPrevPage,
      });
      return {
        courses,
        currentPage,
        hasNextPage,
        hasPrevPage,
        totalPages,
        totalCourses,
      };
      // return;
    } catch (error: unknown) {
      let message = "Something went wrong";
      if (axios.isAxiosError(error)) {
        message = error.response?.data?.message || error.message || message;
      } else if (error instanceof Error) {
        message = error.message;
      }
      clientLogger.error("Failed to fetch paginated enrolled user courses", { message });
      return {
        courses: [],
        currentPage: 1,
        hasNextPage: false,
        hasPrevPage: false,
        totalPages: 1,
        totalCourses: 0,
      };
    } finally {
      set({ isEnrolledCourseLoading: false });
    }
  },
  setPaginatedCourses: (
    paginatedCourses,
    newHasNextPage,
    newHasPrevPage,
    newCurrentPageNumber,
    newTotalPages,
    newTotalCourses
  ) =>
    set({
      cachedPaginatedCourses: paginatedCourses,
      cachedHasNextPage: newHasNextPage,
      cachedHasPrevPage: newHasPrevPage,
      cachedCurrentPageNumber: newCurrentPageNumber,
      cachedTotalPages: newTotalPages,
      cachedTotalCourses: newTotalCourses,
    }),
  setUserEnrolledCourses: (
    courses,
    newEnrolledHasNextPage,
    newEnrolledHasPrevPage,
    newEnrolledCurrentPageNumber,
    newEnrolledTotalPages,
    newEnrolledTotalCourses
  ) =>
    set({
      cachedUserEnrolledCourses: courses,
      cachedUserEnrolledHasNextPage: newEnrolledHasNextPage,
      cachedUserEnrolledHasPrevPage: newEnrolledHasPrevPage,
      cachedUserEnrolledCurrentPageNumber: newEnrolledCurrentPageNumber,
      cachedUserEnrolledTotalPages: newEnrolledTotalPages,
      cachedUserEnrolledTotalCourses: newEnrolledTotalCourses,
    }),
  setCourses: (courses) =>
    set({
      courses,
      hasFetched: true,
    }),

  clearCourses: () =>
    set({
      courses: [],
      reviews: [],
      categories: [],
      hasFetched: false,
    }),
  clearPaginatedCourses: () =>
    set({
      cachedPaginatedCourses: [],
      cachedCurrentPageNumber: 1,
      cachedTotalPages: 1,
      cachedHasNextPage: false,
      cachedHasPrevPage: false,
      cachedTotalCourses: 0,
    }),
  clearUserEnrolledCourses: () =>
    set({
      cachedUserEnrolledCourses: [],
      cachedUserEnrolledCurrentPageNumber: 1,
      cachedUserEnrolledTotalPages: 1,
      cachedUserEnrolledHasNextPage: false,
      cachedUserEnrolledHasPrevPage: false,
      cachedUserEnrolledTotalCourses: 0,
    }),
}));
