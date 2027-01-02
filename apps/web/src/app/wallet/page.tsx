import { JSX } from "react";
import { auth } from "@/auth";
import { Session } from "next-auth";
import { logger } from "@repo/shared/server";
import { redirectToLogin } from "@/utils/getCallbackUrl/getCallBackUrl";
import { getCachedCreditPacks, getCachedWallet, getCachedWalletTransactions } from "@/lib/cachedHelpers/auth-session-cached/getCachedWallet";
import WalletPageComp from "../components/WalletPageComp/WalletPageComp";

type WalletPageProps = {
    searchParams: Promise<{
        page?: string;
        limit?: string;
    }>;
};
export default async function walletPage({
    searchParams,
}: WalletPageProps): Promise<JSX.Element> {
    const session: Session | null = await auth();
    if (!session || !session?.user) {
        logger.warn("User not authenticated. Redirecting to Login Page.");
        return redirectToLogin("/login", { returnTo: "/wallet" })
    }
    const userId: string = session.user.id
    const params = await searchParams;
    const page: number = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
    const limit: number = Math.max(1, Number.parseInt(params.limit ?? "10", 10) || 10);
    // const skip: number = (page - 1) * limit;

    const [userWallet, userWalletTransactions, allCreditPacks] = await Promise.all([
        getCachedWallet(userId),
        getCachedWalletTransactions(userId, page, limit),
        getCachedCreditPacks()
    ])

    // return <WalletCardTransactions
    //     wallet={userWallet}
    //     walletTx={userWalletTransactions.paginatedWalletTx}
    //     totalTransactions={userWalletTransactions.totalTransactions}
    //     currentPage={userWalletTransactions.currentPage}
    //     totalPages={userWalletTransactions.totalPages}
    //     hasNextPage={userWalletTransactions.hasNextPage}
    //     hasPrevPage={userWalletTransactions.hasPrevPage}
    //     page={page}
    //     limit={limit}
    // />
    return <WalletPageComp
        wallet={userWallet}
        walletTx={userWalletTransactions.paginatedWalletTx}
        allCreditPacks={allCreditPacks}
        totalTransactions={userWalletTransactions.totalTransactions}
    />
}