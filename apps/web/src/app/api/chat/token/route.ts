import { NextRequest, NextResponse } from "next/server";

// reads the logged-in user from the NextAuth cookie (server side only);
// ASSUMPTION: adjust this import to wherever your authOptions live
// signs the short-lived socket token
import jwt from "jsonwebtoken";
import { auth } from "@/auth";
import { Session } from "next-auth";
import { failResponse, successResponse } from "@/lib/helpers/failResponseHelper";
import { CHAT_TOKEN_IP_KEY, CHAT_TOKEN_USER_KEY } from "@repo/shared/server";
import { enforceNextIpRateLimit, enforceNextUserRateLimit } from '@/lib/helpers/NextRateLimitHelpers';

// never cache this route, every call must mint a fresh token
export const dynamic = "force-dynamic";

// POST /api/chat/token  (POST so browsers/CDNs never cache it)
export async function POST(req: NextRequest): Promise<NextResponse> {
  // who is calling? comes from the session cookie, never from the request body
  const session: Session | null = await auth();
  // ASSUMPTION: session.user has id and role, adjust to your callbacks
  const user = session?.user
  if (!user?.id) return failResponse({ message: "Unautorized", error: "unauthorized" }, 401, "Unautorized", undefined, true);
  const ipRateLimitResponse1 = await enforceNextIpRateLimit(req, CHAT_TOKEN_IP_KEY);
  if (ipRateLimitResponse1) return ipRateLimitResponse1;
  const userRateLimitResponse2 = await enforceNextUserRateLimit(user.id, CHAT_TOKEN_USER_KEY);
  if (userRateLimitResponse2) return userRateLimitResponse2;
  // sign directly here so the web app does not import chat-service (which needs chat-only env vars)
  const token = jwt.sign(
    // payload must match what chat-service/auth.ts expects
    { id: user.id, name: user.name ?? "Student", role: user.role ?? "student", email: user.email },
    // same secret as chat-service SOCKET_JWT_SECRET, server-only (no NEXT_PUBLIC_ prefix!)
    process.env.SOCKET_JWT_SECRET as string,
    // short life: it is only needed at connect time
    { expiresIn: "5m" }
  );
  const headers = { "Cache-Control": "no-store" };
  // no-store tells the browser not to keep it
  return successResponse({ token }, 200, 'Request succeeded', headers, true);
}
