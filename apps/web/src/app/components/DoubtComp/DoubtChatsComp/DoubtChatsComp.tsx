import { IChatRoom } from "@repo/shared/types";


type DoubtChatRoomsPageProps = {
    returnTo: string;
    userDoubtRoomChats:CChatRoom[] |[];
    className?: string;
    
};
export function DoubtChatsComp({ returnTo }: DoubtChatRoomsPageProps) {
    return <div>{returnTo}</div>;
}