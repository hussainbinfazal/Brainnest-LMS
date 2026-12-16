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
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Brainnest",
  description:
    "Brainnest is a comprehensive learning management system (LMS) designed to provide an engaging and interactive learning experience. It offers a wide range of courses, quizzes, and resources to help learners achieve their educational goals.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const sidebarState = cookieStore.get("sidebar_state")?.value;
  const sidebarOpen = sidebarState !== "false";

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <NextAuthSessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {" "}
            <SidebarProvider defaultOpen={sidebarOpen} className="" style={{}}>
              <div className="w-full">
                <div className="block lg:hidden">
                  <AppSidebar />
                </div>

                <div className="">
                  <Header />
                  {/* <LoadingBarLoader /> */}
                  <main className="flex-1">
                    {children}
                  </main>
                  <Footer />
                  <Toaster />
                </div>
              </div>
            </SidebarProvider>
          </ThemeProvider>
        </NextAuthSessionProvider>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
