/**
 * Extracts a human-readable error message from an error object.
 *
 * Handles three cases:
 * 1. Axios errors - extracts the response message from the API
 * 2. Standard Error objects - returns the error message
 * 3. Unknown errors - returns the provided fallback message
 *
 * @param err The error object (can be AxiosError, Error, or any value)
 * @param fallback The fallback message to return if the error has no message
 * @returns A human-readable error message string
 *
 * @example
 * getErrorMessage(error, "Something went wrong") // "Invalid email" (from API)
 * getErrorMessage(new Error("Not found"), "Try again") // "Not found"
 * getErrorMessage({ custom: "error" }, "Unknown") // "Unknown"
 */
export function getErrorMessage(err: unknown, fallback: string): string {
  // Handle Axios errors - extract message from API response
  if (axios.isAxiosError(err)) {
    const responseMessage = err.response?.data?.message;
    return typeof responseMessage === 'string' ? responseMessage : err.message;
  }
  // Handle standard Error objects
  return err instanceof Error ? err.message : fallback;
}