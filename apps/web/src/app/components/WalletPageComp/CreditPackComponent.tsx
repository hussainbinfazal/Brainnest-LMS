import { useClickOutSide } from "@/hooks/useClickOutside";
import { JSX, useRef } from "react";

export default function CreditPackComponent(): JSX.Element {
    const menuRef = useRef<HTMLDivElement>(null);
    const avatarRef = useRef<HTMLDivElement>(null);

    const handleCloseMenu = useCallback(() => {
        setIsMenuOpen(false);
    }, []);

    useClickOutSide([menuRef, avatarRef], handleCloseMenu, isMenuOpen);
    return <div className="rounded-2xl border bg-card p-6 shadow-sm w-full">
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
                <span>{formatBalance(wallet.credits ?? 0)}</span>
            </p>
            <p className={cn("mt-1 text-sm font-medium tabular-nums", changeColor)}>
                {changeSign}{formatBalance(balanceChange)} (24h)
            </p>
        </div>

        <div className="flex gap-2 mb-6">
            <button className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent transition-colors">
                {/* <ArrowRightLeft className="h-4 w-4" /> */}
                <Plus className="h-4 w-4" />
                Add
            </button>
            {/* <button className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
                <Plus className="h-4 w-4" />
                Receive
              </button> */}
        </div>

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
                Last updated: {wallet.updatedAt ? new Date(wallet.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
        </div>
    </div>
}