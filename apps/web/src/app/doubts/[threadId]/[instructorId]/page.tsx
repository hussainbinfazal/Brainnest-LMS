import DoubtThreadPageComp from "@/app/components/DoubtComp/thread/DoubtThreadComp";
import { auth } from "@/auth";
import { CDoubtMessage, CDoubtThread } from "@/types/client";
import { serializeDocument } from "@/utils/serializer/serializeDocument";
import { DoubtMessage, DoubtThread, logger, validateMongooseId, WalletTransaction } from "@repo/shared/server";
import { redirectToLogin } from "@/utils/getCallbackUrl/getCallBackUrl";
import { JSX } from "react";
import { redirect } from "next/navigation";

type DoubtThreadPageProps = {
    params: Promise<{
        threadId: string,
        instructorId: string,
    }>,
    searchParams: Promise<{
        page?: string;
        limit?: string;
    }>;
};
export default async function DoubtThreadPage({ params, searchParams }: DoubtThreadPageProps): Promise<JSX.Element> {
    const { threadId, instructorId } = await params;
    const searchParam = await searchParams;
    const page: number = Math.max(
        1,
        Number.parseInt(searchParam.page ?? "1", 10) || 1
    );
    const limit: number = Math.min(50, Math.max(
        1,
        Number.parseInt(searchParam.limit ?? "5", 10) || 5
    ));
    const skip: number = (page - 1) * limit;
    const fallbackPath = "/courses";
    const pagePath = `/doubts/${instructorId}/${threadId}`;
    console.log("This is the thread Id", threadId)
    console.log("This is the instructor Id", instructorId)
    console.log("This is the instructor Id", instructorId)
    // const userSession = await auth();
    const session = await auth();
    if (!session?.user?.id) {
        redirectToLogin(pagePath, searchParam);
    };
    if (!threadId || !instructorId || !validateMongooseId({ threadId, userId: instructorId })) {
        logger.warn("Invalid thread Id or instructor Id", { threadId, instructorId, userId: session?.user.id })
        return redirect(fallbackPath);
    };

    const [savedThread, spendTransaction, threadMessages] = await Promise.all([
        DoubtThread.findOne({
            _id: threadId,
            instructorId,
            roomStatus: "ready",
        }).lean().exec(),
        WalletTransaction.exists({
            userId: session?.user.id,
            type: "spend",
            refId: threadId,
            refType: "credit_spend_order",
        }),
        DoubtMessage.find({ threadId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean()
            .exec()

    ]);
    if (
        !savedThread ||
        savedThread.studentId.toString() !== session?.user.id ||
        !spendTransaction
    ) {
        logger.error('Something went wrong while redering the doubt thread page', { savedThread, spendTransaction })
        console.log("This is a savedThread", savedThread)
        console.log("This is the thread student Id", savedThread?.studentId?.toString(), session?.user.id)
        console.log("This is a transaction Id", spendTransaction?._id.toString())
        redirect(fallbackPath);
    };
    const doubtThreadMessages: CDoubtMessage[] = threadMessages.reverse()
    return (
        <DoubtThreadPageComp
            returnTo={fallbackPath}
            openDoubtThread={serializeDocument(savedThread)}
            doubtThreadMessages={serializeDocument(doubtThreadMessages)}
        />
    );
}