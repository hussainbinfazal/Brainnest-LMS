import { auth } from "@/auth";
import { getCachedWallet, getCachedWalletTransactions } from "@/lib/cachedHelpers/auth-session-cached/getCachedWallet";
import { failResponse, successResponse } from "@/lib/helpers/failResponseHelper";
import { CWallet } from "@/types/client";
import { checkIp, GET_CREDIT_TRANSACTION_IP_KEY, GET_CREDIT_TRANSACTION_USER_KEY, IWallet, IWalletTransaction, logger } from "@repo/shared/server";
import { Session } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
type responseResult = {
    message: string;
    data: {
        wallet: IWallet;
        transactions: IWalletTransaction[];
    };
    currentPage: number;
    totalTransactions: number;
}
export async function GET(request: NextRequest): Promise<NextResponse> {
    const authSession: Session | null = await auth();
    if (!authSession)
        return failResponse(
            { message: "Unauthorized" },
            401,
            "Unauthorized",
            undefined,
            true
        );
    const userId = authSession.user.id
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams?.get("page") || "1") || 1;
    const limit = parseInt(searchParams?.get("limit") || "5") || 5;

    const { allowed, retryAfterSec, ip } = await checkIp(request, GET_CREDIT_TRANSACTION_IP_KEY.namespace, GET_CREDIT_TRANSACTION_IP_KEY.max, GET_CREDIT_TRANSACTION_IP_KEY.windowSec,);
    if (!allowed)
        return failResponse(
            {
                message: "Too many requests",
            },
            429,
            "Too many requests",
            { "Retry-After": String(retryAfterSec) },
            true
        );

    try {
        const userWallet = await getCachedWallet(userId)
        const result = await getCachedWalletTransactions(
            userId,
            page,
            limit,

        )
        logger.info("Transactions fetched Successfully");
        let data = {
            wallet: userWallet,
            transactions: result.paginatedWalletTx,
        }
        return successResponse(
            {
                message: "Wallet with Transactions Fetched Succesfully",
                data: data,
                currentPage: result.currentPage,
                totalTransactions: result.totalTransactions,
            },
            200,
            "Wallet with Transactions Fetched Succesfully",
            undefined,
            true
        );

    } catch (walletTxError: unknown) {
        const message = walletTxError instanceof Error ? walletTxError.message : "Unknown error";
        console.log("This is the error on Fetch Wallet with Paginated transactions", walletTxError, message);
        logger.error("Error fetching wallet with Transactions:", { error: message });
        return failResponse(
            { message: ` Error fetching wallet with transactions` },
            500,
            ` Error fetching wallet with transactions`,
            undefined,
            true
        );
    }
}