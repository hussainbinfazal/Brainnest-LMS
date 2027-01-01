/**
 * Root layout for the Next.js application.
 *
 * This is the top-level component that wraps all pages in the application.
 * It sets up:
 * - Fonts (Geist Sans and Geist Mono from Google Fonts)
 * - Global CSS styles
 * - Theme provider for dark/light mode
 * - Sidebar provider for responsive navigation
 * - Authentication session provider (NextAuth)
 * - Header and Footer components
 * - Toast notifications (Sonner)
 * - Vercel Analytics and Speed Insights
 *
 * @module RootLayout
 */

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import Header from "./components/Header";
import Footer from "./components/Footer";
import { Toaster } from "@/components/ui/sonner";

import { SidebarProvider } from "@/components/ui/sidebar";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";

import { AppSidebar } from "@/components/AppSidebar";
import { HiOutlineChevronLeft } from "react-icons/hi";
import LoadingBarLoader from "./components/shared/LoadingBarLoader";
import NextAuthSessionProvider from "./provider/sessionProvider";
import { cookies } from "next/headers";

/**
 * Geist Sans font configuration for the application.
 *
 * - Variable: --font-geist-sans (used in Tailwind config)
 * - Subsets: latin only for smaller bundle size
 */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

/**
 * Geist Mono font configuration for code/monospace text.
 *
 * - Variable: --font-geist-mono (used in Tailwind config)
 * - Subsets: latin only for smaller bundle size
 */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * Metadata for the application (SEO, social sharing, etc.).
 *
 * This is used by Next.js to generate the <head> content.
 */
export const metadata = {
  title: "Brainnest",
  description:
    "Brainnest is a comprehensive learning management system (LMS) designed to provide an engaging and interactive learning experience. It offers a wide range of courses, quizzes, and resources to help learners achieve their educational goals.",
};

/**
 * Root layout component - wraps all pages.
 *
 * This is a Server Component (async) that reads the sidebar state from cookies
 * to persist the sidebar open/closed state across page navigations.
 *
 * @param children - The page content to render inside the layout
 * @returns The complete HTML document structure
 *
 * @example
 * // The layout automatically wraps every page in the app
 * // Pages just export their content, and this layout provides the shell
 * export default function Page() {
 *   return <div>Page content goes here</div>;
 * }
 */
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Read sidebar state from cookies to persist across navigations
  const cookieStore = await cookies();
  const sidebarState = cookieStore.get("sidebar_state")?.value;
  const sidebarOpen = sidebarState !== "false"; // Default to open if no cookie

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        {/* NextAuth session provider for authentication state */}
        <NextAuthSessionProvider>
          {/* Theme provider for dark/light/system mode switching */}
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {/* Sidebar provider for responsive navigation state */}
            <SidebarProvider defaultOpen={sidebarOpen} className="" style={{}}>
              <div className="w-full">
                {/* Mobile sidebar (hidden on lg and above) */}
                <div className="block lg:hidden">
                  <AppSidebar />
                </div>

                {/* Main content area */}
                <div className="">
                  {/* Top navigation header */}
                  <Header />
                  {/* Loading bar - commented out for now */}
                  {/* <LoadingBarLoader /> */}

                  {/* Main page content area */}
                  <main className="flex-1">
                    {children}
                  </main>

                  {/* Footer component */}
                  <Footer />

                  {/* Toast notification container (Sonner) */}
                  <Toaster />
                </div>
              </div>
            </SidebarProvider>
          </ThemeProvider>
        </NextAuthSessionProvider>

        {/* Vercel Speed Insights - performance monitoring */}
        <SpeedInsights />
        {/* Vercel Analytics - page views and user behavior */}
        <Analytics />
      </body>
    </html>
  );
}