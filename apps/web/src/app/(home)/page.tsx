import HomePage from "../components/home/Homepage";
import { JSX } from "react/jsx-runtime";
import { getCoursesWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedCourse";
import { getReviewsWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedReviews";
import { getCategoriesWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedCategory";
import { logger } from "@repo/shared/server";
import { getAllUserCourseByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedUserCourse";
import { auth } from "@/auth";

export default async function Home(): Promise<JSX.Element> {
  const userSession = await auth();
  console.log("This is user session on server", userSession);
  if (!userSession?.user?.id) {
    logger.warn("User not authenticated");
  }
  const [courses, reviews, categories, allUserCourses] = await Promise.all([
    getCoursesWithCache(),
    getReviewsWithCache(),
    getCategoriesWithCache(),
    userSession?.user?.id
      ? getAllUserCourseByIdWithCache(userSession.user.id)
      : Promise.resolve([]),
  ]);
  console.log("These are the courses in the Homepage", courses.length);
  return (
    <HomePage
      initialCourses={courses}
      fetchedReviews={reviews}
      allCategories={categories}
      allUserCourses={allUserCourses}
    />
  );
}
