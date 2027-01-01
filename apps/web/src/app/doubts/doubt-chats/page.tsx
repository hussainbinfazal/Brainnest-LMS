import { DoubtThread } from "@repo/shared/server"
import DoubtThreadPage from "../[threadId]/[instructorId]/page"
import { JSX } from "react"
import { DoubtChatsComp } from "@/app/components/DoubtComp/DoubtChatsComp/DoubtChatsComp"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { safeCallback } from "@/utils/getCallbackUrl/getCallBackUrl"

type DoubtThreadPageProps = {
    searchParams: Promise<{ callbackUrl?: string | string[] }>
}

//doubts-doubt-chats/page.tsx
export async function DoubtChatPage(props: DoubtThreadPageProps): Promise<JSX.Element> {
    const { callbackUrl } = await props.searchParams;
    const returnTo = safeCallback(typeof callbackUrl === "string" ? callbackUrl : null);
    const session = await auth();
    if (!session?.user.id) {
        redirect(returnTo);
    }
    const userId: string = session.user.id
    const chatServiceUrl = process.env.CHAT_SERVICE_INTERNAL_URL;
    const internalSecret = process.env.INTERNAL_AUTH_SECRET;
    if (!chatServiceUrl || !internalSecret) {
        throw new Error('CHAT_SERVICE_URL and INTERNAL_AUTH_SECRET must be configured');
    }
    const chatLimitPerPage = 20;
    const chatPage = 1;
    const url = new URL(`${chatServiceUrl}/rooms/getRooms-by-id`);
    url.searchParams.set('userId', String(userId));
    url.searchParams.set('limit', String(chatLimitPerPage));
    url.searchParams.set('page', String(chatPage));
    const [userDoubtChatsResponse, userDoubtThreads] = await Promise.all([
        ///Call chat server for all the chat room for the user with sorted by last message time and unread count
        await fetch(url.toString(), {
            method: 'GET',
            headers: {
                'x-internal-secret': internalSecret,

            },
            signal: AbortSignal.timeout(5000),
        }),
        DoubtThread.find({}).limit(chatLimitPerPage).skip((chatPage - 1) * chatLimitPerPage).sort({ updatedAt: -1, _id: -1 }).lean().exec()
    ])
    if (!userDoubtChatsResponse.ok) {
        throw new Error(`Failed To fetch user doubt chats: ${userDoubtChatsResponse.status}`);
    }
    const userDoubtChats = await userDoubtChatsResponse.json();
    console.log("This is the user doubt chats", userDoubtChats)
    return <DoubtChatsComp returnTo={returnTo} userDoubtRoomChats={userDoubtChats}  />
}