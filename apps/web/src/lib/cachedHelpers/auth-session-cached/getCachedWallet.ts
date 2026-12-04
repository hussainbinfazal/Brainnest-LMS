import { auth } from "@/auth";
import { CWallet, CWalletTx } from "@/types/client";
import { serializeDocument } from "@/utils/serializer/serializeDocument";
import {
    connectDB,
    getCached,
    getCachedMany,
    setCached,
    invalidateCached,
    ISessionUser,
    logger,
    validateMongooseId,
    Wallet,
    WalletTransaction,
    USER_WALLET,
    USER_WALLET_TRANSACTIONS,
    CACHE_TTL,
    setCachedMany,
    IWallet,
} from "@repo/shared/server";
import { Session } from "next-auth";

export async function getCachedWallet(
    userId: string,
): Promise<{
    userWallet: CWallet;
}> {
    const session: Session | null = await auth();

    if (!session?.user) {
        logger.warn("Unauthorized", { user: session?.user });
        return {
            userWallet: {} as CWallet,

        };
    }
    const user: ISessionUser | null = session?.user;
    if (!validateMongooseId({ userId })) {
        logger.error("Invalid user id", { userId });
        return {
            userWallet: {} as CWallet,
        };
    }

    const walletCacheKey = userId;
    const cachedUserWallet = await getCached<CWallet>(
        USER_WALLET.namespace, walletCacheKey
    )
    // Try to fetch both from cache

    if (cachedUserWallet) {
        logger.info("Wallet fetched successfully from Cache");
        return {
            userWallet: cachedUserWallet,
        };
    }

    await connectDB(process.env.MONGODB_URI!);
    try {
        const userWallet: IWallet | null = await Wallet.findOne({ userId: userId }).lean().exec();
        logger.info("Wallet and WalletTransactions fetched successfully from DB");

        const response: { userWallet: CWallet } = {
            userWallet: userWallet
                ? {
                    userId: userWallet.userId.toString(),
                    balance: userWallet.balance,
                    credits: userWallet.credits,
                    walletAddress: userWallet.walletAddress,
                }
                : {} as CWallet,
        };

        const serializedResponse = serializeDocument(response);

        // Cache both wallet and transactions
        await setCached(
            USER_WALLET.namespace, walletCacheKey, serializedResponse, CACHE_TTL.MEDIUM
        )

        logger.info("Wallet cached successfully", { userId });
        return response;
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Something went wrong while fetching wallet";
        logger.error("Error fetching wallet", {
            message,
            error,
        });
        return {
            userWallet: {} as CWallet,
        };
    }
}
export async function getCachedWalletTransactions(
    userId: string,
    page: number,
    limit: number = 10,
    skip: number
): Promise<{
    paginatedWalletTx: CWalletTx[];
    hasNextPage: boolean;
    hasPrevPage: boolean;
    currentPage: number;
    totalPages: number;
    totalTransactions: number;
}> {
    const session: Session | null = await auth();

    if (!session?.user) {
        logger.warn("Unauthorized", { user: session?.user });
        return {
            paginatedWalletTx: [] as CWalletTx[],
            hasNextPage: false,
            hasPrevPage: false,
            currentPage: page,
            totalPages: 1,
            totalTransactions: 0,
        };
    }
    const user: ISessionUser | null = session?.user;
    if (!validateMongooseId({ userId })) {
        logger.error("Invalid user id", { userId });
        return {
            paginatedWalletTx: [] as CWalletTx[],
            hasNextPage: false,
            hasPrevPage: false,
            currentPage: page,
            totalPages: 1,
            totalTransactions: 0,
        };
    }

    const walletCacheKey = userId;
    const txCacheKey = `${page}-${limit}-${skip}-${userId}`;

    // Try to fetch both from cache
    const cachedWalletTx = await getCached(
        USER_WALLET_TRANSACTIONS.namespace, txCacheKey
    );

    if (cachedWalletTx && Array.isArray(cachedWalletTx)) {
        logger.info("Wallet fetched successfully from Cache", {
            walletTxCount: cachedWalletTx.length,
        });
        return {
            paginatedWalletTx: cachedWalletTx,
            hasNextPage: false,
            hasPrevPage: false,
            currentPage: page,
            totalPages: 1,
            totalTransactions: cachedWalletTx.length,
        };
    }

    await connectDB(process.env.MONGODB_URI!);
    try {
        const userWalletTx = await WalletTransaction.find(
            { userId: userId },
            null,
            {
                sort: {
                    createdAt: -1,
                },
            }
        )
            .skip(skip)
            .limit(limit)
            .lean({ virtuals: true })
            .exec();

        logger.info("Wallet and WalletTransactions fetched successfully from DB", {
            walletTxCount: userWalletTx.length,
            page,
            limit,
        });

        const totalTxCount = userWalletTx.length;
        const totalPages: number = Math.ceil(totalTxCount / limit);
        const hasNextPage: boolean = page < totalPages;
        const hasPrevPage: boolean = page > 1;

        const response = {
            paginatedWalletTx: userWalletTx,
            hasNextPage,
            hasPrevPage,
            currentPage: page,
            totalPages,
            totalTransactions: totalTxCount,
        };
        const serializedResponse = serializeDocument(response);
        // Cache both wallet and transactions
        await setCached(
            USER_WALLET_TRANSACTIONS.namespace,
            txCacheKey,
            userWalletTx,
            CACHE_TTL.MEDIUM
        );
        logger.info("Wallet Transactions successfully", { userId, page, limit });
        return response;
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Something went wrong while fetching wallet transactions";
        logger.error("Error fetching wallet transactions", {
            message,
            error,
        });
        return {
            paginatedWalletTx: [] as CWalletTx[],
            hasNextPage: false,
            hasPrevPage: false,
            currentPage: page,
            totalPages: 1,
            totalTransactions: 0,
        };
    }
}