export function safeCallback(raw: string | null): string {
    if (!raw) {
        return "/";
    };
    const base: string = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    try {
        const url: URL = new URL(raw, base);
        if (url.origin !== base || url.pathname.startsWith("//")) {
            return "/";
        }
        return url.pathname + url.search + url.hash
    } catch (error: unknown) {
        return '/'
    }
}