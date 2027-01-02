import { JSX } from "react/jsx-runtime";
import { LeesonIdPageComp } from "@/app/components/CourseIDComp/LessonIDComp/LessonIDComp";
import { auth } from "@/auth";
import { Session } from "next-auth";
import { redirectToLogin } from "@/utils/getCallbackUrl/getCallBackUrl";
import { logger, validateMongooseId } from "@repo/shared/server";
import { getCourseByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedCourse";
import { getLessonsByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedLessons";
import { getUserProgressByIdWithCache } from "@/lib/cachedHelpers/non-Admin-Cached/getCachedUserProgress";
import { getCachedCreditPacks } from "@/lib/cachedHelpers/auth-session-cached/getCachedWallet";
import { redirect } from "next/navigation";

// Render a YouTube video player
export async function LessonPage({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}): Promise<JSX.Element> {
  const { courseId, lessonId } = await params;
  const session: Session | null = await auth()
  if (!session || !session?.user) {
    logger.warn("Unauthorized")
    redirectToLogin("/login", { returnTo: `/courses/${courseId}/${lessonId}` })
  }
  if (!courseId || !lessonId || !validateMongooseId({ courseId, lessonId })) {
    logger.warn("Invalid course id")
    return redirect('/')
  }
  const [course, lessons, userProgress, creditPlans] = await Promise.all([
    getCourseByIdWithCache(courseId),
    getLessonsByIdWithCache(courseId),
    session?.user.id
      ? getUserProgressByIdWithCache(session?.user.id, courseId)
      : Promise.resolve(null),
    getCachedCreditPacks(),
  ]);

  if (!course || !lessons) {
    logger.error("Course not found", { courseId })
    return redirect('/')
  }
  const lesson = lessons.find((l) => l._id === lessonId);
  if (!lesson) {
    logger.warn("Lesson not found", { courseId, lessonId });
    return redirect("/");
  }
  console.log("This is lesson and Video URL", lesson)
  const lessonProgress =
    userProgress?.lessons.find((progress) => progress.lessonId === lessonId) ??
    null;
  return (
    <LeesonIdPageComp
      //This is current course.
      renderedCourse={course}
      //This is all lessons in this particular course.
      renderedLessons={lessons}
      ///this is the current that user is watching right now.
      lesson={lesson}
      //This is the progress of the current lesson here at this.
      lessonProgress={lessonProgress}
      creditPlans={creditPlans}
    />
  );
};

export default LessonPage;
