"use client";
import { useAuthStore } from "@/lib/store/usersStore/useAuthStore";
import { CChat, CClientToServerEvents, CDoubtMessage, CDoubtThread } from "@/types/client";
import { IChatRoom } from "@repo/shared/types";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Socket } from "socket.io-client";
import { safeCallback } from "@/utils/getCallbackUrl/getCallBackUrl";
import { Skeleton } from "@/components/ui/skeleton";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarProvider } from "@/components/ui/sidebar";
import { DoubtChatsSkeletonComp } from "./DoubtChatsSkeletonComp";
import { Avatar, AvatarFallback, AvatarImage } from "@radix-ui/react-avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AiOutlineSend } from "react-icons/ai";
import { Avatar } from "@/components/ui/avatar";


type DoubtChatRoomsPageProps = {
    returnTo: string;
    userDoubtRoomChats: CChatRoom[] | [];
    doubtThreadsOfUser: CDoubtThread[] | [];
    CdoubtThreadMessages: CDoubtMessage[] | [];
    className?: string;

};
export function DoubtChatsComp({ returnTo }: DoubtChatRoomsPageProps) {
    const router = useRouter()
    const { data: session, status } = useSession()
    if (session?.user) {
        const safeReturnTo = safeCallback(returnTo);
        router.replace(safeReturnTo);
    }
    const user = useAuthStore((state) => state.authUser);
    const userId = user?._id ?? session?.user?.id
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
    const [message, setMessage] = useState<string>("");
    const [CurrentDoubtThreadMessages, setCurrentDoubtThreadMessages] = useState<CDoubtMessage[]>([]);
    const [activeChatRoom,setActiveChatRoom] = useState<CChatRoom | null>(null);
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
    if (isLoading) return DoubtChatsSkeletonComp()
    return <div className="w-full min-h-screen flex flex-col items-center bg-white dark:bg-black justify-start h-screen lg:w-[98%]">
        <div className="w-full h-[90%] flex justify-start items-start ">
            <div className="flex flex-col items-center justify-start h-container  bg-white dark:bg-black p-4 pt-0">
                <div className="min-h-screen overflow-y-auto border-r ">
                    <SidebarProvider
                        defaultOpen={isSidebarOpen}
                        className="min-h-screen h-full"
                    >
                        <Sidebar className="min-h-screen h-full flex flex-col relative ">
                            <SidebarHeader className="pl-6">
                                <p className="text-2xl dark:white text-white">Chats</p>
                            </SidebarHeader>
                            <SidebarContent className="pl-4 h-full">
                                {MOCK_CHAT_ROOMS.map((chatRooom) => <div>
                                    <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                                        <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-gray-700">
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
                                        </div>
                                        <div className="flex-1 min-w-0 flex flex-col gap-1"></div>
                                    </div>
                                </div>)}
                            </SidebarContent>
                            <SidebarFooter className="" />
                        </Sidebar>
                    </SidebarProvider>
                </div>
            </div>
            <div className="flex flex-col items-center justify-between  h-full w-full bg-white dark:bg-black p-4 relative">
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
                        {CurrentDoubtThreadMessages.map((doubtMessage) => (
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
                        {MOCK_DOUBT_MESSAGES?.map((doubtMessage) => (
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
    </div>;
}



export const MOCK_OPEN_DOUBT_THREAD = {
    _id: "6b33cdcb2e14f8479ae3d464",           // ObjectId as string
    studentId: "6b1565c17144ae2b2e034257",     // string (or ObjectId string)
    instructorId: "instr-1234",                // whatever identifier you use
    courseId: "course-abc",                     // string
    lessonId: "lesson-789",                     // **string** – not a Buffer!
    title: "Understanding Async/Await",
    videoTimestamp: 123,                        // numeric timestamp (seconds)
    status: "open",                             // e.g. "open", "closed", "answered"
    unansweredCount: 3,
    studentMsgCount: 12,
    aiContext: "Explain the event loop in plain English",
    roomStatus: "active",                       // e.g. "active", "idle"
    __v: 0,
};
export const MOCK_DOUBT_MESSAGES: CDoubtMessage[] = [
    {
        _id: "msg-1",                                 // string‑representation of ObjectId
        threadId: "6b33cdcb2e14f8479ae3d464",       // → reference to DoubtThread (ObjectId as string)
        senderId: "6b1565c17144ae2b2e034257",       // student’s ObjectId (string)
        senderRole: "student",                       // enum: "student" | "instructor"
        text: "Hey, I’m stuck on the event loop.",
        isRead: false,                               // default from schema
        isDeletedBySender: false,                    // default from schema
        createdAt: new Date(Date.now() - 3600_000), // 1 hour ago
        // updatedAt is auto‑added by { timestamps: true }
    },
    {
        _id: "msg-2",
        threadId: "6b33cdcb2e14f8479ae3d464",
        senderId: "instr-1234",                     // instructor’s ObjectId (string)
        senderRole: "instructor",
        text: "The event loop works like this…",
        isRead: true,
        isDeletedBySender: false,
        createdAt: new Date(Date.now() - 7200_000), // 2 hours ago
    },
    {
        _id: "msg-3",
        threadId: "6b33cdcb2e14f8479ae3d464",
        senderId: "6b1565c17144ae2b2e034257",
        senderRole: "student",
        text: "Thanks! That clarifies a lot.",
        isRead: false,
        isDeletedBySender: false,
        createdAt: new Date(Date.now() - 1800_000), // 30 min ago
    },
];


export const MOCK_CHAT_ROOMS = [
    {
        threadId: "6b33cdcb2e14f8479ae3d464",          // doubt thread this room belongs to
        studentId: "6b1565c17144ae2b2e034257",        // student who owns the room
        instructorId: "instr-1234",                    // instructor who owns the room

        aiContext: "Explain the event‑loop in plain English",
        instructorMessageCount: 5,                      // how many messages the instructor has sent
        studentMessageCount: 12,                        // how many messages the student has sent
        lastMessageAt: new Date(Date.now() - 3600_000), // 1 hour ago
    },
    {
        threadId: "6b33cdcb2e14f8479ae3d465",          // a second doubt thread
        studentId: "6b1565c17144ae2b2e034258",        // different student
        instructorId: "instr-5678",                    // different instructor

        aiContext: "How does HTTP caching work?",
        instructorMessageCount: 0,                      // no instructor messages yet
        studentMessageCount: 3,                         // a few student messages
        lastMessageAt: new Date(Date.now() - 86400_000), // 1 day ago
    },
    {
        threadId: "6b33cdcb2e14f8479ae3d466",          // third doubt thread
        studentId: "6b1565c17144ae2b2e034259",
        instructorId: "instr-1234",                    // same instructor as the first room

        aiContext: "Differences between Promise.resolve and async/await",
        instructorMessageCount: 9,
        studentMessageCount: 7,
        lastMessageAt: new Date(Date.now() - 604800_000), // 1 week ago
    },
    {
        threadId: "6b33cdcb2e14f8479ae3d467",          // fourth doubt thread
        studentId: "6b1565c17144ae2b2e034260",
        instructorId: "instr-9999",                    // a fourth instructor

        // aiContext left as default (“”) – we just omit it
        instructorMessageCount: 2,
        studentMessageCount: 1,
        lastMessageAt: undefined,                       // no last message yet
    },
    {
        threadId: "6b33cdcb2e14f8479ae3d468",          // fifth doubt thread
        studentId: "6b1565c17144ae2b2e034261",
        instructorId: "instr-1234",

        aiContext: "How to debug a race condition in Node?",
        instructorMessageCount: 15,
        studentMessageCount: 20,
        lastMessageAt: new Date(Date.now() - 259200_000), // 3 days ago
    },
];
// ---------------------------------------------------
//  MOCK CHAT ROOMS – fits ChatRoomSchema (packages/shared)
// ---------------------------------------------------
//     {
//         _id: "chat-1",
//         participants: [
//             { _id: "6b1565c17144ae2b2e034257", name: "Alice", profileImage: "/avatars/alice.png" },
//             { _id: "instr-1234", name: "Bob", profileImage: "/avatars/bob.png" },
//         ],
//         lastMessage: {
//             _id: "msg-2",
//             senderId: "instr-1234",
//             senderRole: "instructor",       // optional, but keeps consistency
//             text: "The event loop works like this…",
//             createdAt: new Date(Date.now() - 7200_000),
//         },
//         unreadCount: 1,
//         createdAt: new Date(Date.now() - 86400_000), // 1 day ago
//     },
//     {
//         _id: "chat-2",
//         participants: [
//             { _id: "6b1565c17144ae2b2e034257", name: "Alice", profileImage: "/avatars/alice.png" },
//             { _id: "instr-5678", name: "Carol", profileImage: "/avatars/carol.png" },
//         ],
//         lastMessage: {
//             _id: "msg-1",
//             senderId: "6b1565c17144ae2b2e034257",
//             senderRole: "student",
//             text: "Hey, I’m stuck on the event loop.",
//             createdAt: new Date(Date.now() - 3600_000),
//         },
//         unreadCount: 0,
//         createdAt: new Date(Date.now() - 604800_000), // 1 week ago
//     },
// ];
// ---------------------------------------------------
//  MOCK CHAT ROOM – fits ChatRoomSchema (packages/shared)
// ---------------------------------------------------
// export const MOCK_CHAT_ROOM = {
//     // _id is auto‑added by Mongoose, so we don’t need to specify it here.
//     threadId: "6b33cdcb2e14f8479ae3d464",          // ObjectId as string – the doubt thread this room belongs to
//     studentId: "6b1565c17144ae2b2e034257",        // ObjectId as string – the student who owns the room
//     instructorId: "instr-1234",                    // ObjectId as string – the instructor who owns the room

//     // Optional fields (the schema gives them defaults, but we can override them in a mock)
//     aiContext: "Explain the event‑loop in plain English",   // default: ""
//     instructorMessageCount: 5,                              // default: 0, min: 0
//     studentMessageCount: 12,                                // default: 0, min: 0

//     // lastMessageAt can be a Date or undefined – the schema only says { type: Date }
//     lastMessageAt: new Date(Date.now() - 3600_000),       // 1 hour ago (or omit/undefined)
// };
// export default function DoubtThreadPageComp({ openDoubtThread, doubtThreadMessages }: DoubtThreadPageCompProps): React.JSX.Element {

//     return (
//         <div className="w-full min-h-screen flex flex-col items-center bg-white dark:bg-black justify-start h-screen lg:w-[98%]">
//             <div className="w-full h-[90%] flex justify-start items-start ">
//                 <div className="flex flex-col items-center justify-start h-container  bg-white dark:bg-black p-4 pt-0">
//                     {isLoading ? (
//                         <Skeleton className="w-full h-full py-3 " />
//                     ) : (
                        
//                     )}
//                 </div>
//                 <div className="flex flex-col items-center justify-between  h-full w-full bg-white dark:bg-black p-4 relative">
//                     {/* {!isLimitExceeded && (
//                         <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center  bg-black/50 backdrop-blur-sm z-985 m-1">
//                             <div className="flex flex-col items-center gap-4 ">
//                                 <p className="text-2xl text-white dark:text-gray-600">
//                                     You have exceeded your limit
//                                 </p>

//                                 <Card className="w-87.5">
//                                     <CardHeader className="">
//                                         <CardTitle className={"text-xl"}>Choose Plan</CardTitle>
//                                         <CardDescription className=''>
//                                             Choose a plan that works for you
//                                         </CardDescription>
//                                     </CardHeader>
//                                     <CardContent className=''>
//                                         <form>
//                                             <div className="grid w-full gap-4">
//                                                 <RadioGroup
//                                                     value={selectedPlan}
//                                                     onValueChange={setSelectedPlan}
//                                                     className="space-y-2"
//                                                 >
//                                                     {plans.map((plan, index) => (
//                                                         <div
//                                                             key={index}
//                                                             className="flex items-center space-x-6"
//                                                         >
//                                                             <RadioGroupItem
//                                                                 value={plan.messages}
//                                                                 id={`plan-${index}`}
//                                                                 className="w-4 h-4"
//                                                             />
//                                                             <Label className='' htmlFor={`plan-${index}`}>
//                                                                 {plan.messages} Messages (₹{plan.price})
//                                                             </Label>
//                                                         </div>
//                                                     ))}
//                                                 </RadioGroup>
//                                             </div>
//                                         </form>
//                                     </CardContent>
//                                     <CardFooter className="flex justify-between py-2">
//                                         <Button className='' size="default" variant="outline">Back</Button>
//                                         <Button className='' size="default" variant="default">Pay Now</Button>
//                                     </CardFooter>
//                                 </Card>
//                             </div>
//                         </div>
//                     )} */}
//                     <div className="w-full h-20  flex items-center justify-start gap-4 z-0">
//                         <div className="w-15 h-15  relative">
//                             <Avatar className="size-full">
//                                 {user?.profileImage && (
//                                     <AvatarImage
//                                         src={user.profileImage}
//                                         alt={user.name ?? "User"}
//                                     />
//                                 )}
//                                 <AvatarFallback>
//                                     {user?.name?.charAt(0).toUpperCase() || "?"}
//                                 </AvatarFallback>
//                             </Avatar>
//                         </div>{" "}
//                         <p>{user?.name}</p>
//                     </div>
//                     <div className="flex flex-1 w-full h-full z-0">
//                         <div className="h-full w-full">
//                             {doubtThreadMessages.map((doubtMessage) => (
//                                 <div
//                                     key={doubtMessage._id}
//                                     className={`flex items-center gap-2 w-full p-2 ${doubtMessage.senderId === userId
//                                         ? "justify-end"
//                                         : "justify-start"
//                                         }`}
//                                 >
//                                     <div className="min-w-1/3 px-2 py-4 relative bg-red-500 rounded-lg">
//                                         <p>{doubtMessage.text}</p>
//                                     </div>
//                                 </div>
//                             ))}
//                             {MOCK_DOUBT_MESSAGES?.map((doubtMessage) => (
//                                 <div
//                                     className={`${doubtMessage.senderId === userId
//                                         ? "justify-end"
//                                         : "justify-start"
//                                         } flex items-center gap-2 w-full  p-2`}
//                                 >
//                                     <div
//                                         className={`min-w-1/3 px-2 py-4 relative bg-red-500 ${doubtMessage?.senderId === userId
//                                             ? "rounded-bl-lg rounded-tr-lg rounded-tl-lg"
//                                             : "rounded-br-lg rounded-tr-lg rounded-tl-lg"
//                                             }`}
//                                     >
//                                         <p>{doubtMessage.text}</p>
//                                     </div>
//                                 </div>
//                             ))}
//                         </div>
//                     </div>
//                     <div className="w-full h-[20] flex items-center justify-start gap-4 py-2 z-0">
//                         <div className="w-full flex justify-between gap-2 relative">
//                             <Input
//                                 placeholder="Type a message"
//                                 value={message}
//                                 onChange={(e) => {
//                                     setMessage(e.target.value);
//                                 }}
//                                 className="w-full h-12 "
//                             />
//                             <Button className="w-9 h-9 rounded-full absolute right-2 top-2 z-11">
//                                 <AiOutlineSend />
//                             </Button>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// }
