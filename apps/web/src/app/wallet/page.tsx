import { JSX } from "react";
import { WalletCardComponent } from "../components/WalletComponent/WalletComponent";
import { auth } from "@/auth";
import { Session } from "next-auth";
import { logger, Wallet } from "@repo/shared/server";
import { redirect } from "next/navigation";
import { getCachedWallet, getCachedWalletTransactions } from "@/lib/cachedHelpers/auth-session-cached/getCachedWallet";
import { CWallet, CWalletTx } from "@/types/client";

type WalletPageProps = {
    searchParams: Promise<{
        page?: string;
        limit?: string;
    }>;
};
export async function walletPage({
    searchParams,
}: WalletPageProps): Promise<JSX.Element> {
    const session: Session | null = await auth();
    if (!session || !session?.user) {
        logger.warn("User not authenticated. Redirecting to Login Page.");
        return redirect('/login')
    }
    const userId: string = session.user.id
    const params = await searchParams;
    const page: number = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
    const limit: number = Math.max(1, Number.parseInt(params.limit ?? "5", 10) || 5);
    const skip: number = (page - 1) * limit;
    const userWallet: CWallet = await getCachedWallet(userId)
    const userWalletTransactions: {
        paginatedWalletTx: CWalletTx[];
        hasNextPage: boolean;
        hasPrevPage: boolean;
        currentPage: number;
        totalPages: number;
        totalTransactions: number;
    } = await getCachedWalletTransactions(userId, page, limit, skip)
    return <WalletCardComponent wallet={userWallet} walletTx={userWalletTransactions.paginatedWalletTx} />
}