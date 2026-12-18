import { auth } from "@/auth";
import { getCachedWalletTransactions } from "@/lib/cachedHelpers/auth-session-cached/getCachedWallet";
import { failResponse, successResponse } from "@/lib/helpers/failResponseHelper";
import { checkIp, GET_CREDIT_TRANSACTION_IP_KEY, GET_CREDIT_TRANSACTION_USER_KEY, logger } from "@repo/shared/server";
import { Session } from "next-auth";
import { NextRequest, NextResponse } from "next/server";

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
    const skip = Number(page - 1) * limit;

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
        const result = await getCachedWalletTransactions(
            userId,
            page,
            limit,

        )
        logger.info("Transactions fetched Successfully");
        return successResponse(
            {
                message: "Transactions Fetched Succesfully",
                data: result.paginatedWalletTx,
                currentPage: result.currentPage,
                totalTransactions: result.totalTransactions,
            },
            200,
            "Transactions Fetched Succesfully",
            undefined,
            true
        );

    } catch (walletTxError: unknown) {
        const message = walletTxError instanceof Error ? walletTxError.message : "Unknown error";
        console.log("This is the error on Fetch Paginated transactions", walletTxError, message);
        logger.error("Error fetching transactions:", { error: message });
        return failResponse(
            { message: ` Error fetching transactions` },
            500,
            ` Error fetching transactions`,
            undefined,
            true
        );
    }
}