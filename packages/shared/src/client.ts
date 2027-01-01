import axios from 'axios';

///Schemas
export * from './schemas/auth.schema';
export { getErrorMessage } from './helper/getErrorMessage';

export const USER_ROLE: Record<string, string> = {
  ADMIN: 'admin',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
};

export const COURSE_LEVEL: Record<string, string> = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
};
export function getUserFacingError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const responseData: unknown = error.response?.data;
    if (typeof responseData === "string" && responseData.trim()) {
      return responseData;
    }
    if (typeof responseData === "object" && responseData !== null) {
      const data = responseData as Record<string, unknown>;
      for (const candidate of [data.message, data.error, data.detail]) {
        if (typeof candidate === "string" && candidate.trim()) {
          return candidate;
        }
        if (typeof candidate === "object" && candidate !== null) {
          const nested = candidate as Record<string, unknown>;
          if (typeof nested.message === "string" && nested.message.trim()) {
            return nested.message;
          }
        }
      }
    }
    return error.message || fallback;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (typeof error === "string" && error.trim()) {
    return error;
  }
  return fallback;
}