'use client'

import { WalletCardTransactions } from "@/components/ui/wallet-card";
import { cn } from "@/lib/utils";
import { CCourse, CWallet, CWalletTx } from "@/types/client";
import { JSX } from "react";
import PaginationSection from "../sections/PaginationSection";
interface WalletPageCompProps {
    wallet: CWallet,
    walletTx: CWalletTx[],
    totalTransactions: number,
    currentPage: number,
    totalPages: number,
    hasNextPage: boolean,
    hasPrevPage: boolean,
    page: number,
    limit: number,
}
export const WalletPageComp = ({ wallet, walletTx, totalTransactions }: WalletPageCompProps): JSX.Element => {
    return (
        <div className={cn("min-h-screen w-full flex flex-col justify-start items-center px-4 mt-0 mb-8 relative")}>
            <WalletCardTransactions
                wallet={wallet}
                walletTx={walletTx}
                totalTransactions={totalTransactions}
            />
        </div>
    );
};

export default WalletPageComp;