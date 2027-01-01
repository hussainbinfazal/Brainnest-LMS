"use client";

import React from "react";
import { SessionProvider } from "next-auth/react";

/**
 * Client-side wrapper for NextAuth's SessionProvider.
 *
 * This component:
 * - Must be a Client Component ("use client") because it uses React Context
 * - Wraps the entire application to provide session state to all components
 * - Enables useSession(), signIn(), signOut() hooks throughout the app
 *
 * @module NextAuthSessionProvider
 *
 * @example
 * // In layout.tsx (Server Component)
 * import NextAuthSessionProvider from './provider/sessionProvider';
 *
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         <NextAuthSessionProvider>{children}</NextAuthSessionProvider>
 *       </body>
 *     </html>
 *   );
 * }
 *
 * @example
 * // In a Client Component - using the session
 * import { useSession } from 'next-auth/react';
 *
 * export function UserProfile() {
 *   const { data: session } = useSession();
 *   return <div>Welcome, {session?.user?.name}</div>;
 * }
 */
export default function NextAuthSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SessionProvider>{children}</SessionProvider>;
}