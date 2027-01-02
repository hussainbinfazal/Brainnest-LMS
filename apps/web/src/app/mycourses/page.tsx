import { JSX } from "react";
import { MyCoursesComp } from "../components/MyCoursesComp/MyCoursesComp";
import { auth } from "@/auth";
import { redirectToLogin } from "@/utils/getCallbackUrl/getCallBackUrl";
import { Session } from "next-auth";
import { getUserCourseWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedCourse";
import { CCourse } from "@/types/client";
import { getUserProgressByUserIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedUserProgress";
type MyCoursesPageProps = {
  searchParams: Promise<{
    page?: string;
    limit?: string;
  }>;
};

export async function MyCoursesPage({ searchParams }: MyCoursesPageProps): Promise<JSX.Element> {
  const session: Session | null = await auth()
  if (!session?.user) {
    redirectToLogin("/login", { returnTo: "/mycourses" })
  }
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const limit = Math.max(1, Number.parseInt(params.limit ?? "5", 10) || 5);
  const skip = (page - 1) * limit;
  const userId: string = session.user.id
  const response = await getUserCourseWithCache(userId, page, limit)
  const courses = response.courses
  const progressesResult = await getUserProgressByUserIdWithCache(userId)
  const progresses = progressesResult?.allCurrentProgress ?? []
  return <MyCoursesComp userEnrolledCourses={response.courses} userProgresses={progresses} />
};

export default MyCoursesPage;




/////User lesson progress for progress bar in my courses page and also sync the page with update routes
