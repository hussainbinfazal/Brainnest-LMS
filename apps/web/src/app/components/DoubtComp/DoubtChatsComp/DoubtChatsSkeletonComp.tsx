"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarProvider } from "@/components/ui/sidebar";

export function DoubtChatsSkeletonComp() {
  return (
    <div className="w-full min-h-screen flex flex-col items-center bg-white dark:bg-black justify-start h-screen lg:w-[98%]">
      <div className="w-full h-[90%] flex justify-start items-start ">
        <div className="flex flex-col items-center justify-start h-container  bg-white dark:bg-black p-4 pt-0">
          <div className="min-h-screen overflow-y-auto border-r ">
            <SidebarProvider defaultOpen={true} className="min-h-screen h-full">
              <Sidebar className="min-h-screen h-full flex flex-col relative ">
                <SidebarHeader className="pl-6">
                  <Skeleton className="w-32 h-8 rounded-md" />
                </SidebarHeader>
                <SidebarContent className="pl-4 h-full">
                  {/* Chat room list skeleton items */}
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="mb-3 w-full">
                      <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                        {/* Avatar skeleton */}
                        <Skeleton className="w-10 h-10 rounded-full" />
                        <div className="flex-1 min-w-0 flex flex-col gap-1">
                          {/* Chat title/name skeleton */}
                          <Skeleton className="w-3/4 h-4 rounded-md" />
                          {/* Last message preview skeleton */}
                          <Skeleton className="w-1/2 h-3 rounded-md" />
                        </div>
                        {/* Time/date skeleton */}
                        <Skeleton className="w-16 h-3 rounded-md shrink-0" />
                      </div>
                    </div>
                  ))}
                </SidebarContent>
                <SidebarFooter className="p-4">
                  {/* Footer action skeleton */}
                  <Skeleton className="w-full h-10 rounded-md" />
                </SidebarFooter>
              </Sidebar>
            </SidebarProvider>
          </div>
        </div>

        {/* Main chat area skeleton */}
        <div className="flex flex-col items-center justify-between  h-full w-full bg-white dark:bg-black p-4 relative">
          {/* User header skeleton */}
          <div className="w-full h-20  flex items-center justify-start gap-4 z-0 mb-4">
            <div className="w-15 h-15  relative">
              <Skeleton className="size-full rounded-full" />
            </div>
            <div className="flex flex-col gap-1">
              <Skeleton className="w-32 h-5 rounded-md" />
              <Skeleton className="w-24 h-3 rounded-md" />
            </div>
          </div>

          {/* Messages area skeleton */}
          <div className="flex flex-1 w-full h-full z-0 overflow-y-auto">
            <div className="h-full w-full flex flex-col gap-3 p-2">
              {/* Incoming messages (left aligned) - 3 items */}
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={`incoming-${index}`}
                  className="flex items-center gap-2 w-full p-2 justify-start"
                >
                  <div className="min-w-1/3 px-2 py-4 relative bg-gray-200 dark:bg-gray-700 rounded-br-lg rounded-tr-lg rounded-tl-lg">
                    <Skeleton className={`h-4 rounded-md ${index % 2 === 0 ? "w-3/4" : "w-full"}`} />
                    {index === 0 && <Skeleton className="h-4 w-1/2 rounded-md mt-1" />}
                  </div>
                </div>
              ))}

              {/* Outgoing messages (right aligned) - 2 items */}
              {Array.from({ length: 2 }).map((_, index) => (
                <div
                  key={`outgoing-${index}`}
                  className="flex items-center gap-2 w-full p-2 justify-end"
                >
                  <div className="min-w-1/3 px-2 py-4 relative bg-blue-500 rounded-bl-lg rounded-tr-lg rounded-tl-lg">
                    <Skeleton className={`h-4 rounded-md ${index % 2 === 0 ? "w-3/4" : "w-full"}`} />
                  </div>
                </div>
              ))}

              {/* Additional incoming messages */}
              {Array.from({ length: 2 }).map((_, index) => (
                <div
                  key={`incoming-extra-${index}`}
                  className="flex items-center gap-2 w-full p-2 justify-start"
                >
                  <div className="min-w-1/3 px-2 py-4 relative bg-gray-200 dark:bg-gray-700 rounded-br-lg rounded-tr-lg rounded-tl-lg">
                    <Skeleton className={`h-4 rounded-md ${index % 2 === 0 ? "w-4/5" : "w-2/3"}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Message input area skeleton */}
          <div className="w-full h-[20] flex items-center justify-start gap-4 py-2 z-0 mt-4">
            <div className="w-full flex justify-between gap-2 relative">
              <Skeleton className="flex-1 h-12 rounded-lg" />
              <Skeleton className="w-9 h-9 rounded-full shrink-0" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}