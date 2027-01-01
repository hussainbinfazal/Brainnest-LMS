import { redirect } from "next/navigation";

/**
 * Safely parses a callback URL, returning a fallback path if the URL is invalid or unsafe.
 * - Returns "/" if raw is null/undefined/empty
 * - Validates the URL origin matches the expected base
 * - Blocks path traversal via "//" prefix
 * - Returns just the pathname with query/fragment appended
 * @param raw The raw callback URL string (can be null)
 * @returns Safe path to redirect to (always "/" or a validated pathname)
 */
export function safeCallback(raw: string | null): string {
    // Return homepage if no callback URL provided
    if (!raw) {
        return "/";
    }
    const base: string = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    try {
        const url: URL = new URL(raw, base);
        // Security: reject if origin doesn't match base (open redirect prevention)
        // or if pathname starts with "//" (path traversal attempt)
        if (url.origin !== base || url.pathname.startsWith("//")) {
            return "/";
        }
        // Return validated path with any query string or hash
        return url.pathname + url.search + url.hash
    } catch (error: unknown) {
        // Invalid URL format - fall back to homepage
        return '/'
    }
}

/**
 * Redirects user to login page with an optional callback URL.
 * Builds query parameters from the provided params object,
 * then redirects to /login?callbackUrl=<encoded-original-url>
 * @param path The path to redirect from (e.g., the current page path)
 * @param params Optional query parameters to include in the callback URL
 */
type Params = Record<string, string | string[]>;
export function redirectToLogin(path: string, params: Params = {}): void {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        for (const item of [value ?? []].flat()) query.append(key, item.toString());
    }
    // Rebuild the original URL as a callback query string
    // If there are params, append them; otherwise just use the path
    const returnTo: string = query.size ? `${path}?${query}` : path;
    redirect(`/login?callbackUrl=${encodeURIComponent(returnTo)}`);
}