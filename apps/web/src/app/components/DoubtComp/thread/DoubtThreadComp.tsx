"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarHeader,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/lib/store/usersStore/useAuthStore";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AiOutlineSend } from "react-icons/ai";
import { connectSocket } from "@/lib/socket";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import axios from "axios";
import { CAuthUser, CDoubtMessage, CDoubtThread, CChat, CClientToServerEvents, CMessage, CServerToClientEvents } from "@/types/client";
import { Socket } from "socket.io-client";
// import { ISelectedPlan } from "../ChatPageComp";
import { useSession } from "next-auth/react";
import { ISelectedPlan } from "../../ChatComp/ChatPageComp";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// openDoubtThread = { savedThread }
// doubtThreadMessages = { doubtThreadMessages }
type DoubtThreadPageCompProps = {
    openDoubtThread: CDoubtThread,
    doubtThreadMessages: CDoubtMessage[]
}
export default function DoubtThreadPageComp({ openDoubtThread, doubtThreadMessages }: DoubtThreadPageCompProps): React.JSX.Element {
    const { data: session, status } = useSession()
    const user = useAuthStore((state) => state.authUser);
    const userId = user?._id ?? session?.user?.id ?? openDoubtThread.studentId
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
    const [message, setMessage] = useState<string>("");
    const [chats, setChats] = useState<CChat[]>([]);
    const [socket, setSocket] = useState<Socket<CClientToServerEvents> | null>(null);
    const [isLimitExceeded, setIsLimitExceeded] = useState<boolean>(false);
    // const [selectedPlan, setSelectedPlan] = useState<ISelectedPlan | null>(null);
    const [messages, setMessages] = useState<CDoubtMessage[]>(doubtThreadMessages);
    // useEffect(() => {
    //     const newSocket = connectSocket(userId);
    //     setSocket(newSocket);
    //     newSocket.on("message", (msg: CDoubtMessage) => {
    //         setMessages((prev: CDoubtMessage[]) => [...prev, msg]);
    //     });
    //     newSocket.on("userStatus", ({ userId, status }) => {
    //         // console.log(`${userId} is now ${status}`);
    //     });
    //     return () => {
    //         newSocket.disconnect();
    //     };
    // }, [userId]);

    // const fetchChat = async () => {
    //     try {
    //         const response = await axios.get(`/api/chat/chats`, { sender: userId });
    //         const data = response.data
    //         setChats(data.chats)
    //         // console.log("These are the chats of the User:",data)
    //     } catch (error) {
    //         throw error
    //     }
    // }
    // const fetchInstructorsFromChats = async () => {
    //   try {

    //     const instructors = [];
    //     for (const chat of chats) {
    //       instructors.push(data);
    //     }
    //     return instructors;
    //   } catch (error) {
    //     throw error;
    //   }
    // };
    //   const sendMessage = (message : Message) => {
    //     socket?.emit("message", {
    //       sender: userId,
    //       receiver: "RECEIVER_ID_HERE",
    //       message,
    //     });
    //   };

    const plans = [
        {
            messages: "10",
            price: "100",
        },
        {
            messages: "20",
            price: "200",
        },
        {
            messages: "30",
            price: "300",
        },
    ];
    //   useEffect(() => {
    //     fetch("/api/socket"); // ⬅ initializes the server on first load
    //   }, []);
    useEffect(() => {
        // fetchChat()
        setIsLoading(false);
    }, []);
    return (
        <div className="w-full min-h-screen flex flex-col items-center bg-white dark:bg-black justify-start h-screen lg:w-[90%]">
            <div className="w-full h-[90%] flex justify-start items-start ">
                <div className="flex flex-col items-center justify-start h-container  bg-white dark:bg-black p-4 pt-0">
                    {isLoading ? (
                        <Skeleton className="w-full h-full py-3 " />
                    ) : (
                        <div className="min-h-screen overflow-y-auto border-r ">
                            <SidebarProvider
                                defaultOpen={isSidebarOpen}
                                className="min-h-screen h-full"
                            >
                                <Sidebar className="min-h-screen h-full flex flex-col relative ">
                                    <SidebarHeader className="pl-6">
                                        <p className="text-2xl dark:white text-white">Chats</p>
                                    </SidebarHeader>
                                    <SidebarContent className="pl-4 h-full"></SidebarContent>
                                    <SidebarFooter className="" />
                                </Sidebar>
                            </SidebarProvider>
                        </div>
                    )}
                </div>
                <div className="flex flex-col items-center justify-between  h-full w-2/3 bg-white dark:bg-black p-4 relative">
                    {/* {!isLimitExceeded && (
                        <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center  bg-black/50 backdrop-blur-sm z-985 m-1">
                            <div className="flex flex-col items-center gap-4 ">
                                <p className="text-2xl text-white dark:text-gray-600">
                                    You have exceeded your limit
                                </p>

                                <Card className="w-87.5">
                                    <CardHeader className="">
                                        <CardTitle className={"text-xl"}>Choose Plan</CardTitle>
                                        <CardDescription className=''>
                                            Choose a plan that works for you
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className=''>
                                        <form>
                                            <div className="grid w-full gap-4">
                                                <RadioGroup
                                                    value={selectedPlan}
                                                    onValueChange={setSelectedPlan}
                                                    className="space-y-2"
                                                >
                                                    {plans.map((plan, index) => (
                                                        <div
                                                            key={index}
                                                            className="flex items-center space-x-6"
                                                        >
                                                            <RadioGroupItem
                                                                value={plan.messages}
                                                                id={`plan-${index}`}
                                                                className="w-4 h-4"
                                                            />
                                                            <Label className='' htmlFor={`plan-${index}`}>
                                                                {plan.messages} Messages (₹{plan.price})
                                                            </Label>
                                                        </div>
                                                    ))}
                                                </RadioGroup>
                                            </div>
                                        </form>
                                    </CardContent>
                                    <CardFooter className="flex justify-between py-2">
                                        <Button className='' size="default" variant="outline">Back</Button>
                                        <Button className='' size="default" variant="default">Pay Now</Button>
                                    </CardFooter>
                                </Card>
                            </div>
                        </div>
                    )} */}
                    <div className="w-full h-20  flex items-center justify-start gap-4 z-0">
                        <div className="w-15 h-15  relative">
                            <Avatar className="size-full">
                                {user?.profileImage && (
                                    <AvatarImage
                                        src={user.profileImage}
                                        alt={user.name ?? "User"}
                                    />
                                )}
                                <AvatarFallback>
                                    {user?.name?.charAt(0).toUpperCase() || "?"}
                                </AvatarFallback>
                            </Avatar>
                        </div>{" "}
                        <p>{user?.name}</p>
                    </div>
                    <div className="flex flex-1 w-full h-full z-0">
                        <div className="h-full w-full">
                            {doubtThreadMessages.map((doubtMessage) => (
                                <div
                                    key={doubtMessage._id}
                                    className={`flex items-center gap-2 w-full p-2 ${doubtMessage.senderId === userId
                                        ? "justify-end"
                                        : "justify-start"
                                        }`}
                                >
                                    <div className="min-w-1/3 px-2 py-4 relative bg-red-500 rounded-lg">
                                        <p>{doubtMessage.text}</p>
                                    </div>
                                </div>
                            ))}
                            {messages?.map((doubtMessage) => (
                                <div
                                    className={`${doubtMessage.senderId === userId
                                        ? "justify-end"
                                        : "justify-start"
                                        } flex items-center gap-2 w-full  p-2`}
                                >
                                    <div
                                        className={`min-w-1/3 px-2 py-4 relative bg-red-500 ${doubtMessage?.senderId === userId
                                            ? "rounded-bl-lg rounded-tr-lg rounded-tl-lg"
                                            : "rounded-br-lg rounded-tr-lg rounded-tl-lg"
                                            }`}
                                    >
                                        <p>{doubtMessage.text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="w-full h-[20] flex items-center justify-start gap-4 py-2 z-0">
                        <div className="w-full flex justify-between gap-2 relative">
                            <Input
                                placeholder="Type a message"
                                value={message}
                                onChange={(e) => {
                                    setMessage(e.target.value);
                                }}
                                className="w-full h-12 "
                            />
                            <Button className="w-9 h-9 rounded-full absolute right-2 top-2 z-11">
                                <AiOutlineSend />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
