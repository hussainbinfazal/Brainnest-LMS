"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { Button } from "./ui/button";
import { useAuthStore } from "@/lib/store/usersStore/useAuthStore";
import { LiaShoppingCartSolid } from "react-icons/lia";
import { CiHeart } from "react-icons/ci";
import { useState, useRef } from "react";
import { signOut, useSession } from "next-auth/react";
import { toast } from "sonner";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { HiChevronUp, HiChevronDown } from "react-icons/hi";
import { useTheme } from "next-themes";
import { USER_ROLE } from "@repo/shared";
import { safeCallback } from "@/utils/getCallbackUrl/getCallBackUrl";
export function AppSidebar() {
  const router = useRouter();
  const { data: session, status } = useSession()
  const { theme, setTheme } = useTheme();
  const authUser = useAuthStore((state) => state.authUser);
  const clearAuthUser = useAuthStore((state) => state.clearAuthUser);
  const menuRef = useRef(null); // <-- Add this
  const avatarRef = useRef(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isAuth = authUser ?? session?.user ?? null
  const handleLogout = async () => {
    await signOut();

    await axios.post("/api/users/logout");
    // setUser(null);
    clearAuthUser();
    toast.success("Logout successful");
    const safeReturnTo = safeCallback("/login");
    router.push(safeReturnTo);
  };
  return (
    <Sidebar className="my-class">
      <SidebarContent className="flex flex-col items-center justify-start pt-10 gap-4">
        <div className="flex flex-col">
          <nav className="flex flex-col items-center justify-center gap-4">
            {isAuth && (
              <Link href="/mycourses" className="px-4 text-xl font-semibold">
                My Courses
              </Link>
            )}
            {isAuth && (
              <Link href="/courses" className="px-4 text-xl font-semibold">
                Courses
              </Link>
            )}
            <Link href="/about" className="px-4 text-xl font-semibold">
              About
            </Link>
            <Link href="/cart" className="px-4">
              <LiaShoppingCartSolid className="text-4xl" />
            </Link>
            <Link href="/courses/liked-courses" className="px-4">
              <CiHeart className="text-4xl hover:text-gray-200 font-semibold" />
            </Link>
            {isAuth && (
              <Link href="/myprofile" className="px-4 text-xl font-semibold">
                Profile
              </Link>
            )}
            {isAuth && (
              <Link href="/wallet" className="px-4 text-xl font-semibold">
                My Wallet
              </Link>
            )}
            {isAuth && (
              <Link
                href="/myprofile/mycertificates"
                className="px-4 text-xl font-semibold"
              >
                My Certificates{ }
              </Link>
            )}
          </nav>

          <div className="flex flex-col items-center justify-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              className=""
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {/* Simple sun icon for light mode */}
              <span className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0">
                🔆
              </span>
              {/* Simple moon icon for dark mode */}
              <span className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100">
                🌙
              </span>
              <span className="sr-only">Toggle theme</span>
            </Button>

            {isAuth &&
              (isAuth.role === USER_ROLE.INSTRUCTOR || isAuth.role === USER_ROLE.ADMIN ? (
                <Link href="instructor/course/manage">
                  <Button className=" rounded-sm" variant="default" size="sm">
                    Manage Courses
                  </Button>
                </Link>
              ) : (
                <Link href={"/course/manage"}>
                  <Button
                    variant="default"
                    size="sm"
                    className="ml-4 rounded-sm"
                  >
                    Teach on Brainnest
                  </Button>
                </Link>
              ))}
            {isAuth ? (
              <Button
                className=""
                variant="default"
                size="sm"
                onClick={handleLogout}
              >
                Log out
              </Button>
            ) : (
              <Link href="/login">
                <Button variant="default" size="sm" className="rounded-sm">
                  Login
                </Button>
              </Link>
            )}
          </div>
        </div>
      </SidebarContent>
      <SidebarFooter className="my-class">
        <SidebarMenu className="my-class">
          <SidebarMenuItem className="my-class">
            <DropdownMenu onOpenChange={setIsMenuOpen}>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton tooltip="Main Menu" className="">
                  {isAuth && (
                    <Avatar className="ml-4 relative">
                      <AvatarImage
                        className="my-class"
                        src={isAuth.profileImage}
                      />
                      <AvatarFallback className="my-class">
                        {isAuth.name?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}{" "}
                  {isAuth?.name}
                  {isMenuOpen ? (
                    <HiChevronDown
                      className="ml-auto"
                      onClick={() => setIsMenuOpen(!isMenuOpen)}
                    />
                  ) : (
                    <HiChevronUp
                      className="ml-auto"
                      onClick={() => setIsMenuOpen(!isMenuOpen)}
                    />
                  )}
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                className="w-[--radix-popper-anchor-width]"
              >
                <DropdownMenuItem
                  className=""
                  inset
                  onClick={() => router.push("/myprofile")}
                >
                  <span onClick={() => router.push("/mycourses")}>Account</span>
                </DropdownMenuItem>
                <DropdownMenuItem className="" inset>
                  <span onClick={() => router.push("/course/manage")}>
                    Manage Courses
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem className="" inset>
                  <span>
                    {authUser ? (
                      <p
                        className="text-red-600"
                        onClick={() => {
                          handleLogout();
                        }}
                      >
                        Log out
                      </p>
                    ) : (
                      <p onClick={() => {
                        const safeReturnTo = safeCallback(window.location.pathname + window.location.search);
                        router.push(safeReturnTo);
                      }}>Login</p>
                    )}
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
