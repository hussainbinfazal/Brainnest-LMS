'use client'

import { WalletCardTransactions } from "@/components/ui/wallet-card";
import { cn } from "@/lib/utils";
import { CCourse, CCreditPack, CWallet, CWalletTx } from "@/types/client";
import { JSX } from "react";
interface WalletPageCompProps {
    wallet: CWallet,
    walletTx: CWalletTx[],
    allCreditPacks: CCreditPack[],
    totalTransactions: number,
}
export const WalletPageComp = ({ wallet, walletTx, totalTransactions, allCreditPacks }: WalletPageCompProps): JSX.Element => {
    return (
        <div className={cn("min-h-screen w-full flex flex-col justify-start items-center px-4 mt-0 mb-8 relative")}>
            <WalletCardTransactions
                wallet={wallet}
                walletTx={walletTx}
                allCreditPacks={allCreditPacks}
                totalTransactions={totalTransactions}
            />
        </div>
    );
};

export default WalletPageComp;