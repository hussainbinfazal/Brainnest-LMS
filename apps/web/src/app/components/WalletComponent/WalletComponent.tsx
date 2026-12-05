'use client'

import { WalletCard, WalletCardTransactions } from "@/components/ui/wallet-card";
import { CWallet, CWalletTx } from "@/types/client";
import { useState } from "react";




interface WalletCardPreviewProps {
    wallet: CWallet;
    walletTx: CWalletTx[];
}

const ACCOUNTS: { id: string; name: string; address: string }[] = [
    {
        id: "main",
        name: "Main Wallet",
        address: "0x8f3Cb1a29e4D7c6F1B2a3E9d0C4b5A6f7D8e9C0b",
    },
    {
        id: "trading",
        name: "Trading",
        address: "0x1a2B3c4D5e6F7a8B9c0D1e2F3a4B5c6D7e8F9a0B",
    },
    {
        id: "cold",
        name: "Cold Storage",
        address: "0x9F8e7D6c5B4a3E2d1C0b9A8f7E6d5C4b3A2e1F0d",
    },
];

const RECENT_SEARCHES = [
    "vitalik.eth",
    "0xA0b8-6EB4",
    "Uniswap",
    "Send to Trading",
];

export default function WalletCardComponent({ wallet, walletTx }: WalletCardPreviewProps) {
    const [walletData, setWalletData] = useState<CWallet>(wallet);

    return (
        <div className="grid grid-cols-2 w-full flex-col items-center gap-4 p-6 bg-background text-foreground">
            <div >
                <WalletCard
                    wallet={walletData}
                />
                <button
                    type="button"
                    className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() =>
                        setWalletData((w) => ({
                            ...w,
                            balanceChange: w.balanceChange + (Math.random() > 0.5 ? 1 : -1) * (50 + Math.random() * 400),
                        }))
                    }
                >
                    Simulate balance change
                </button>
            </div>
            <div>
                <WalletCardTransactions
                    wallet={walletData}
                    walletTx={walletTx}
                    totalTransactions={walletTx.length}
                    currentPage={1}
                    totalPages={1}
                    hasNextPage={false}
                    hasPrevPage={false}
                    page={1}
                    limit={10}
                    onPageChange={() => {}}
                />
                <button
                    type="button"
                    className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() =>
                        setWalletData((w) => ({
                            ...w,
                            balanceChange: w.balanceChange + (Math.random() > 0.5 ? 1 : -1) * (50 + Math.random() * 400),
                        }))
                    }
                >
                    Simulate balance change
                </button>
            </div>
        </div>
    );
}