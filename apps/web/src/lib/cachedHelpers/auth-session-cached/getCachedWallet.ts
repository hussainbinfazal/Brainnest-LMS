import { auth } from "@/auth";
import { CCreditPack, CWallet, CWalletTx } from "@/types/client";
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
    CreditPack,
    CREDIT_PACK_ALL,
    ICreditPack,
} from "@repo/shared/server";
import { Session } from "next-auth";

export async function getCachedWallet(
    userId: string,
): Promise<CWallet> {
    const session: Session | null = await auth();

    if (!session?.user) {
        logger.warn("Unauthorized", { user: session?.user });
        return {} as CWallet;
    }
    const user: ISessionUser | null = session?.user;
    if (!validateMongooseId({ userId })) {
        logger.error("Invalid user id", { userId });
        return {} as CWallet;
    }

    const walletCacheKey = userId;
    const cachedUserWallet = await getCached<CWallet>(
        USER_WALLET.namespace, walletCacheKey
    )
    // Try to fetch both from cache

    if (cachedUserWallet) {
        logger.info("Wallet fetched successfully from Cache");
        return cachedUserWallet
    }

    await connectDB(process.env.MONGODB_URI!);
    try {
        const userWallet: IWallet | null = await Wallet.findOne({ userId: userId }).lean().exec();
        if (!userWallet) {
            logger.warn("Wallet not found", { userId });
            return {} as CWallet;
        }

        const wallet: CWallet = {
            _id: userWallet._id.toString(),
            userId: userWallet.userId.toString(),
            balanceChange: userWallet.balanceChange,
            credits: userWallet.credits,
            walletAddress: userWallet.walletAddress,
        };
        logger.info("Wallet and WalletTransactions fetched successfully from DB");

        await setCached(
            USER_WALLET.namespace,
            walletCacheKey,
            serializeDocument(wallet),
            CACHE_TTL.MEDIUM
        );

        logger.info("Wallet cached successfully", { userId });
        return wallet;
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Something went wrong while fetching wallet";
        logger.error("Error fetching wallet", {
            message,
            error,
        });
        return {} as CWallet;

    }
}
///Get All Current Credit Packs
export async function getCachedCreditPacks(): Promise<CCreditPack[]> {
    const session: Session | null = await auth();

    if (!session?.user) {
        logger.warn("Unauthorized", { user: session?.user });
        return [];
    }

    const cachedCreditPacks = await getCached<CCreditPack[]>(
        CREDIT_PACK_ALL.namespace,
        CREDIT_PACK_ALL.id,
    );

    if (cachedCreditPacks) {
        logger.info("Credit packs fetched successfully from cache");
        return cachedCreditPacks;
    }

    try {
        await connectDB(process.env.MONGODB_URI!);
        const allActiveCreditPacks: ICreditPack[] = await CreditPack.find({
            active: { $ne: false },
        }).sort({ credits: 1 }).lean().exec();

        const creditPacks: CCreditPack[] = allActiveCreditPacks.map((creditPack) => ({
            _id: creditPack._id.toString(),
            name: creditPack.name.toString(),
            credits: creditPack.credits,
            priceInr: creditPack.priceInr,
            active: creditPack.active,
            createdAt: creditPack.createdAt?.toISOString(),
            updatedAt: creditPack.updatedAt?.toISOString(),
        }));

        await setCached<CCreditPack[]>(
            CREDIT_PACK_ALL.namespace,
            CREDIT_PACK_ALL.id,
            creditPacks,
            CACHE_TTL.MEDIUM,
        );

        logger.info("Credit packs fetched successfully from DB", {
            count: creditPacks.length,
        });
        return creditPacks;
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Something went wrong while fetching credit packs";
        logger.error("Error fetching credit packs", {
            message,
            error,
        });
        return [];
    }
}
//Transactions Paginated Based
export async function getCachedWalletTransactions(
    userId: string,
    page: number,
    limit: number = 10,
): Promise<{
    paginatedWalletTx: CWalletTx[];
    // hasNextPage: boolean;
    // hasPrevPage: boolean;
    currentPage: number;
    // totalPages: number;
    totalTransactions: number;
}> {
    const session: Session | null = await auth();
    const skip = Number(page - 1) * limit;
    if (!session?.user) {
        logger.warn("Unauthorized", { user: session?.user });
        return {
            paginatedWalletTx: [] as CWalletTx[],
            // hasNextPage: false,
            // hasPrevPage: false,
            currentPage: page,
            // totalPages: 1,
            totalTransactions: 0,
        };
    }
    const user: ISessionUser | null = session?.user;
    if (!validateMongooseId({ userId })) {
        logger.error("Invalid user id", { userId });
        return {
            paginatedWalletTx: [] as CWalletTx[],
            // hasNextPage: false,
            // hasPrevPage: false,
            currentPage: page,
            // totalPages: 1,
            totalTransactions: 0,
        };
    }
    const txCacheNamespace = `${USER_WALLET_TRANSACTIONS.namespace}:${userId}`;
    const txCacheKey = `${page}-${limit}-${skip}`;

    // Try to fetch both from cache
    const cachedWalletTx = await getCached(
        txCacheNamespace,
        txCacheKey,
    );

    if (cachedWalletTx && Array.isArray(cachedWalletTx)) {
        logger.info("Wallet fetched successfully from Cache", {
            walletTxCount: cachedWalletTx.length,
        });
        return {
            paginatedWalletTx: serializeDocument(cachedWalletTx),
            // hasNextPage: false,
            // hasPrevPage: false,
            currentPage: page,
            // totalPages: 1,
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

        const totalTxCount = await WalletTransaction.countDocuments({ userId: userId });
        const totalPages: number = Math.ceil(totalTxCount / limit);
        const hasNextPage: boolean = page < totalPages;
        const hasPrevPage: boolean = page > 1;

        const response = {
            paginatedWalletTx: userWalletTx,
            currentPage: page,
            totalTransactions: totalTxCount,
        };
        const serializedResponse = serializeDocument(response);
        // Cache both wallet and transactions
        await setCached(
            txCacheNamespace,
            txCacheKey,
            serializedResponse,
            CACHE_TTL.MEDIUM
        );
        logger.info("Wallet Transactions successfully", { userId, page, limit });
        return serializedResponse;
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
            // hasNextPage: false,
            // hasPrevPage: false,
            currentPage: page,
            // totalPages: 1,
            totalTransactions: 0,
        };
    }
}