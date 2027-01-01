import type { Session } from "next-auth";
import { logger } from "@repo/shared/server";
import { auth } from "@/auth";

/**
 * Extracts the user session data from the current request.
 *
 * This is a helper function for authentication middleware that:
 * - Retrieves the NextAuth session from the request
 * - Logs the session user information for debugging
 * - Returns the user session data or null if no session exists
 *
 * @param request - The Express/Next.js request object
 * @returns Promise resolving to the user session data (Session["user"]) or null
 *
 * @example
 * // In an API route or server component
 * const user = await getDataFromToken(request);
 * if (user) {
 *   // User is authenticated
 *   const { id, name, email } = user;
 * }
 *
 * @example
 * // Usage with error handling
 * const session = await getDataFromToken(request);
 * if (!session) {
 *   return redirect('/login');
 * }
 */
export const getDataFromToken = async (
  request: Request
): Promise<Session["user"] | null> => {
  try {
    const session: Session | null = await auth();
    // Log the session user information for debugging and monitoring
    logger.info("This is the Session in the getToken", { user: session?.user });
    return session?.user || null;
  } catch (error: unknown) {
    // Handle errors gracefully - extract message from Error object or use fallback
    const message = error instanceof Error ? error.message : "Unknown error";
    // Log the error with context for debugging
    logger.error("Error getting session:", { error, message });
    // Return null to indicate no valid session could be retrieved
    return null;
  }
};