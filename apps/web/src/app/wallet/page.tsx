import { JSX } from "react";
import { WalletCardTransactions } from "../components/WalletComponent/WalletCardTransactions";
import { auth } from "@/auth";
import { Session } from "next-auth";
import { logger } from "@repo/shared/server";
import { redirect } from "next/navigation";
import { getCachedWallet, getCachedWalletTransactions } from "@/lib/cachedHelpers/auth-session-cached/getCachedWallet";
import { CWallet, CWalletTx } from "@/types/client";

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
        return redirect('/login')
    }
    const userId: string = session.user.id
    const params = await searchParams;
    const page: number = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
    const limit: number = Math.max(1, Number.parseInt(params.limit ?? "10", 10) || 10);
    const skip: number = (page - 1) * limit;

    const walletResult = await getCachedWallet(userId, page, limit, skip)
    const userWallet: CWallet = walletResult.userWallet
    const userWalletTransactions = await getCachedWalletTransactions(userId, page, limit, skip)

    return <WalletCardTransactions
      wallet={userWallet}
      walletTx={userWalletTransactions.paginatedWalletTx}
      totalTransactions={userWalletTransactions.totalTransactions}
      currentPage={userWalletTransactions.currentPage}
      totalPages={userWalletTransactions.totalPages}
      hasNextPage={userWalletTransactions.hasNextPage}
      hasPrevPage={userWalletTransactions.hasPrevPage}
      page={page}
      limit={limit}
      onPageChange={(newPage) => {
        // The page will reload with new page param via client-side navigation
        // This is handled by the PaginationSection component
      }}
    />
}