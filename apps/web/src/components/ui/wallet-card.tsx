"use client";

import { ChevronDown, ChevronUp, Bell, Search, Plus, ArrowRightLeft, Wallet, Coins } from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { CCreditPack, CWallet, CWalletTx } from "@/types/client";
import { Card } from "./card";
import PaginationSection from "@/app/components/sections/PaginationSection";
import { Badge } from "./badge";
import { usePaginationHook, useScrollPaginationHook } from "@/hooks/usePaginationHook";
import { useTranscationStore } from "@/lib/store/usersStore/useWalletStore";
import CreditPackComponent from "@/app/components/WalletPageComp/CreditPackComponent";
import { safeCallback } from "@/utils/getCallbackUrl/getCallBackUrl";

/////Walllet transaction in page.tsx of wallet
interface Account {
  id: string;
  name: string;
  address: string;
}

interface WalletCardProps {
  wallet: CWallet;
  creditPacks: CCreditPack[];
  className?: string;

}
interface WalletTransactionProps {
  transactions: CWalletTx[];
};
export function WalletCard({
  wallet,
  creditPacks,
  className,
}: WalletCardProps) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [allCreditPacks, setAllCreditPacks] = useState<CCreditPack[]>(creditPacks)
  const updatedWallet = useTranscationStore((state) => state.userWallet);
  const walletForDisplay = updatedWallet?._id ? updatedWallet : wallet;
  const balanceChange = walletForDisplay?.balanceChange ?? 0;
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const [isCreditMenuOpen, setIsCreditMenuOpen] = useState(false)
  useEffect(() => {
    if (status === "unauthenticated") {
      const safeReturnTo = safeCallback(window.location.pathname + window.location.search);
      router.push(safeReturnTo);
    }
  }, [router, status]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearch(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatAddress = (address: string) => {
    if (address.length <= 10) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatBalance = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "decimal",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const changeColor = balanceChange >= 0 ? "text-green-500" : "text-red-500";
  const changeSign = balanceChange >= 0 ? "+" : "";

  return (
    <section className={cn("w-full max-w-5xl mx-auto ", className)} >
      <div className="rounded-2xl border bg-card p-6 shadow-sm w-full relative">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/10 p-3">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Total Credits</p>
              {/* <p className="text-xs text-muted-foreground">Across {accounts.length} accounts</p> */}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* <button
              className={cn(
                "relative rounded-lg p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors",
                hasNotifications && "text-primary"
              )}
            >
              <Bell className="h-5 w-5" />
              {hasNotifications && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-xs text-white flex items-center justify-center">
                  1
                </span>
              )}
            </button> */}
            {/* <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-1 rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-accent transition-colors"
              >
                <span className="truncate max-w-30">{selectedAccount.name}</span>
                {showDropdown ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </button>
              {showDropdown && (
                <div className="absolute right-0 z-10 mt-1 w-48 rounded-md border bg-popover py-1 shadow-lg">
                  {accounts.map((account) => (
                    <button
                      key={account.id}
                      onClick={() => {
                        setSelectedAccount(account);
                        setShowDropdown(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent",
                        selectedAccount.id === account.id && "bg-accent"
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="truncate font-medium">{account.name}</p>
                        <p className="truncate text-xs text-muted-foreground font-mono">
                          {formatAddress(account.address)}
                        </p>
                      </div>
                      {selectedAccount.id === account.id && (
                        <svg className="h-4 w-4 text-primary" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div> */}
          </div>
        </div>

        <div className="mb-6">
          <p className="flex items-center gap-2 text-4xl font-bold text-foreground tabular-nums">
            <Coins aria-hidden="true" className="h-7 w-7 shrink-0 text-primary" />
            <span>{formatBalance(walletForDisplay.credits ?? 0)}</span>
          </p>
          <p className={cn("mt-1 text-sm font-medium tabular-nums", changeColor)}>
            {changeSign}{formatBalance(balanceChange)}% change
          </p>
        </div>

        <div className="flex gap-2 mb-6">
          <button className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent transition-colors" onClick={() => setIsCreditMenuOpen(true)}>
            {/* <ArrowRightLeft className="h-4 w-4" /> */}
            <Plus className="h-4 w-4" />
            Add
          </button>
          {/* <button className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
            <Plus className="h-4 w-4" />
            Receive
          </button> */}
        </div>
        {isCreditMenuOpen && <CreditPackComponent isCreditMenuOpen={isCreditMenuOpen} setIsCreditMenuOpen={setIsCreditMenuOpen} creditPlans={allCreditPacks} />}

        <div className="relative" ref={searchRef}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search address or ENS name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setShowSearch(true)}
              onBlur={() => setTimeout(() => setShowSearch(false), 200)}
              className="w-full rounded-lg border border-input bg-background pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 transition-colors"
            />
          </div>
          {/* {showSearch && (searchQuery || searchRecent.length > 0) && (
            <div className="absolute top-full left-0 right-0 z-10 mt-1 rounded-md border bg-popover py-1 shadow-lg">
              {searchQuery && (
                <div className="px-3 py-2 text-sm text-foreground">
                  Search for <span className="font-mono text-primary">{searchQuery}</span>
                </div>
              )}
              {searchRecent.map((recent, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setSearchQuery(recent);
                    setShowSearch(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent"
                >
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <span className="font-mono">{recent}</span>
                </button>
              ))}
            </div>
          )} */}
        </div>

        <div className="mt-6 pt-6 border-t">
          <p className="text-xs text-muted-foreground text-center">
            Last updated: {walletForDisplay.updatedAt ? new Date(walletForDisplay.updatedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      </div>
    </section>
  );
}

interface WalletCardTransactionsProps {
  wallet: CWallet;
  walletTx: CWalletTx[];
  allCreditPacks: CCreditPack[]
  totalTransactions: number;
  className?: string;
  // onPageChange: (page: number) => void;
}

export function WalletCardTransactions({
  wallet,
  walletTx,
  allCreditPacks,
  totalTransactions,
  className,
}: WalletCardTransactionsProps) {
  const router = useRouter();
  const { data: session, status } = useSession();
  // const [selectedAccount, setSelectedAccount] = useState(ACCOUNTS[0]);
  const [userWallet, setUserWallet] = useState(wallet)
  const [showDropdown, setShowDropdown] = useState(false);
  const [transactions, setTransactions] = useState<CWalletTx[]>(walletTx)
  const [totalUserTransactions, setTotalUserTransactions] = useState<number>(totalTransactions)
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const [hasMoreTransactions, setHasMoreTransactions] = useState<boolean>(walletTx.length < totalTransactions);
  const fetchPaginatedTransactions = useTranscationStore((state) => state.fetchPaginatedTransactions)
  const {
    itemsPerPage: limit,
    maxVisiblePages,
    currentPage,
    setCurrentPage,
    totalPages,
    setTotalPages,
    setTotalItems: setTotalInstructorCourses,
    hasNextPage,
    setHasNextPage,
    hasPrevPage,
    setHasPrevPage,
    handlePageChange,
  } = usePaginationHook();
  const loadMoreTransactions = useCallback(async () => {
    const nextPage = currentPage + 1;
    const result = await fetchPaginatedTransactions({
      page: nextPage,
      limit,
    });
    setTransactions((current) => [
      ...current,
      ...result.paginatedTransactions,
    ]);
    setCurrentPage(result.currentPage);
    setTotalUserTransactions(result.totalTransactions);
  }, [currentPage, fetchPaginatedTransactions, limit, setCurrentPage]);
  const { observerRef, hasMore, isLoading, error } = useScrollPaginationHook<CWalletTx>({
    docs: transactions,
    totalDocs: totalUserTransactions,
    loadMore: loadMoreTransactions,
    rootMargin: "0px 0px 200px 0px"
  })
  useEffect(() => {
    if (status === "unauthenticated") {
      const safeReturnTo = safeCallback(window.location.pathname + window.location.search);
      router.push(safeReturnTo);
    }
  }, [router, status]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearch(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatAddress = (address: string) => {
    if (address.length <= 10) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatBalance = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "decimal",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case "purchase":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "spend":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "refund":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const getTransactionTypeIcon = (type: string) => {
    switch (type) {
      case "purchase":
        return <Plus className="h-3 w-3" />;
      case "spend":
        return <Coins className="h-3 w-3" />;
      case "refund":
        return <ChevronDown className="h-3 w-3" />;
      default:
        return <Wallet className="h-3 w-3" />;
    }
  };

  const filteredTransactions = searchQuery
    ? transactions.filter(
      (tx) =>
        tx.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.refType?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.amount.toString().includes(searchQuery)
    )
    : transactions;

  return (
    <div className={cn("w-full min-h-screen flex flex-col gap-1 justify-center overflow-scroll", className)}>
      {/* Wallet Balance Card */}
      {/* <div className="w-full max-w-4xl mx-auto mb-6">
        <Card className="rounded-2xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-3">
                <Wallet className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Total Credits</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              >
                <Bell className="h-5 w-5" />
              </Button>
            </div>
          </div>

          <div className="mb-6">
            <p className="flex items-center gap-2 text-4xl font-bold text-foreground tabular-nums">
              <Coins aria-hidden="true" className="h-7 w-7 shrink-0 text-primary" />
              <span>{formatBalance(wallet?.balanceChange ?? 0)}</span>
            </p>
          </div>

          <div className="flex gap-2 mb-6">
            <Button className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent transition-colors">
              <Plus className="h-4 w-4" />
              Add Credits
            </Button>
          </div>

          <div className="relative" ref={searchRef}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setShowSearch(true)}
                onBlur={() => setTimeout(() => setShowSearch(false), 200)}
                className="w-full rounded-lg border border-input bg-background pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 transition-colors"
              />
            </div>
            {showSearch && (searchQuery || RECENT_SEARCHES.length > 0) && (
              <div className="absolute top-full left-0 right-0 z-10 mt-1 rounded-md border bg-popover py-1 shadow-lg">
                {searchQuery && (
                  <div className="px-3 py-2 text-sm text-foreground">
                    Search for <span className="font-mono text-primary">{searchQuery}</span>
                  </div>
                )}
                {RECENT_SEARCHES.map((recent, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setSearchQuery(recent);
                      setShowSearch(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent"
                  >
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <span className="font-mono">{recent}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 pt-6 border-t">
            <p className="text-xs text-muted-foreground text-center">
              Last updated: {new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        </Card>
      </div> */}
      <WalletCard wallet={wallet} creditPacks={allCreditPacks} />
      {/* Transactions List */}
      <div className="w-full max-w-5xl mx-auto flex-1">
        <h2 className="mx-auto my-6 text-3xl">Your Transactions</h2>
        <Card className="rounded-2xl border bg-card shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b">
            <h3 className="text-lg font-semibold text-foreground">Transaction History</h3>
            <p className="text-sm text-muted-foreground">
              Showing {filteredTransactions.length} of {totalTransactions} transactions
            </p>
          </div>

          <div className="divide-y divide-border">
            {filteredTransactions.length === 0 ? (
              <div className="p-8 text-center">
                <Wallet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-lg">
                  {searchQuery ? `No transactions found for "${searchQuery}"` : "No transactions yet"}
                </p>
              </div>
            ) : (
              filteredTransactions.map((tx) => (
                <div key={tx._id} className="p-4 hover:bg-accent/50 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        className={cn(
                          "rounded-lg p-2 shrink-0",
                          getTransactionTypeColor(tx.type)
                        )}
                      >
                        {getTransactionTypeIcon(tx.type)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">
                          {tx.description || tx.refType || "Transaction"}
                        </p>
                        <p className="text-sm text-muted-foreground truncate">
                          {tx.refType ? `Type: ${tx.refType.replace(/_/g, " ")}` : "Wallet transaction"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 sm:ml-auto">
                      <div className="text-right">
                        <p
                          className={cn(
                            "font-semibold",
                            tx.type === "purchase" ? "text-green-600" : tx.type === "spend" ? "text-red-600" : "text-blue-600"
                          )}
                        >
                          {tx.type === "purchase" ? "+" : tx.type === "spend" ? "-" : "+"}
                          {formatBalance(tx.amount)}
                        </p>
                        <p className="text-xs text-muted-foreground">Balance: {formatBalance(tx.balanceAfter)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={getTransactionTypeColor(tx.type)}>
                          {tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}
                        </Badge>
                        <span className="text-xs text-muted-foreground hidden sm:block">
                          {formatDate(tx.createdAt || new Date())}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
            <div ref={observerRef} />
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-4 border-t">
              <PaginationSection
                currentPage={currentPage}
                totalPages={totalPages}
                hasNextPage={hasNextPage}
                hasPrevPage={hasPrevPage}
                maxVisiblePages={4}
                handlePageChange={handlePageChange}
              />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
function useWalletStore(arg0: (state: any) => any) {
  throw new Error("Function not implemented.");
}

