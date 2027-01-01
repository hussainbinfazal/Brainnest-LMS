import { DoubtThread } from "@repo/shared/server"
import DoubtThreadPage from "../[threadId]/[instructorId]/page"
import { JSX } from "react"
import { DoubtChatsComp } from "@/app/components/DoubtComp/DoubtChatsComp/DoubtChatsComp"
import { auth } from "@/auth"
import { redirect } from "next/navigation"

type DoubtThreadPageProps = {

}


export async function DoubtChatPage(props: DoubtThreadPageProps): Promise<JSX.Element> {
    const session = await auth();
    if (!session?.user.id) {
        redirect("/");
    }
    const userId: string = session.user.id
    const chatServiceUrl = process.env.CHAT_SERVICE_INTERNAL_URL;
    const internalSecret = process.env.INTERNAL_AUTH_SECRET;
    if (!chatServiceUrl || !internalSecret) {
        throw new Error('CHAT_SERVICE_URL and INTERNAL_AUTH_SECRET must be configured');
    }
    const [userDoubtChats, userDoubtThreads] = await Promise.all([
        ///Call chat server for all the chat room for the user with sorted by last message time and unread count
        await fetch(`${chatServiceUrl}/rooms/getRooms-by-id`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-internal-secret': internalSecret,

            },
            signal: AbortSignal.timeout(5000),
            body: JSON.stringify({
                userId: String(thread._id),
                studentId: String(thread.studentId),
                instructorId: String(thread.instructorId),
                aiContext: String(thread.aiContext),
            }),
        });
    DoubtThread.find({}).lean().exec()
    ])
    return <DoubtChatsComp {...props} />
}