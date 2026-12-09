"use client";

import { cn } from "@/lib/utils";
import type { Dispatch, JSX, SetStateAction } from "react";
import { useEffect, useRef, useState } from "react";
import type { CAuthUser, CCreditPack } from "@/types/client";
import { Check, Coins } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useRazorpayCheckout } from "@/hooks/Userazorpaycheckout";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useAuthStore } from "@/lib/store/usersStore/useAuthStore";
import { useTranscationStore } from "@/lib/store/usersStore/useWalletStore";
import { useRouter } from "next/navigation";

export interface CreditPackComponentProps {
  isCreditMenuOpen: boolean;
  setIsCreditMenuOpen: Dispatch<SetStateAction<boolean>>;
  className?: string;
  creditPlans: CCreditPack[];
}

const creditFormatter = new Intl.NumberFormat("en-IN");
const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export default function CreditPackComponent({
  isCreditMenuOpen,
  setIsCreditMenuOpen,
  className,
  creditPlans,
}: CreditPackComponentProps): JSX.Element {
  const { data: session, status } = useSession()
  const user: CAuthUser | null = useAuthStore((state) => state.authUser);
  const router = useRouter()
  const [idealPlan, setIdealPlan] = useState<string | undefined>(
    () => creditPlans[0]?._id,
  );
  const [idealPlanName, setIdealPlanName] = useState<string | undefined>(
    () => creditPlans[0]?.name,
  );
  const fetchWalletWithTransactions = useTranscationStore(
    (state) => state.fetchWalletWithTransactions,
  );
  const firstPackRef = useRef<HTMLButtonElement>(null);
  const { checkout, isBusy } = useRazorpayCheckout({
    createOrderUrl: '/api/credits/payment/init',
    verifyUrl: '/api/credits/payment/verify',
    statusUrl: 'api/order/status',
    onSuccess: () => {
      toast.success('Credits has been successfully credited in your wallet!')
      fetchWalletWithTransactions();
      // if ()
    }
  })
  const selectedPlan = creditPlans.find((pack) => pack._id === idealPlan);

  function handleBuyNow() {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      toast.error("Please log in first.");
      router.push("/login");
      return;
    }

    if (!selectedPlan) {
      toast.error("Choose a credit pack first.");
      return;
    }

    void checkout({
      payload: { creditPackId: selectedPlan._id },
      description: `Purchase credit pack: ${selectedPlan.name}`,
    });
  }
  useEffect(() => {
    if (status === 'unauthenticated' || !user) {
      setIsCreditMenuOpen(false)
    }
  }, [status])
  return (
    <Dialog open={isCreditMenuOpen} onOpenChange={setIsCreditMenuOpen}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          if (firstPackRef.current) {
            event.preventDefault();
            firstPackRef.current.focus();
          }
        }}
        className={cn(
          "max-h-[calc(100dvh-2rem)] gap-0 overflow-hidden rounded-3xl border-border/70 bg-card p-0 shadow-2xl sm:max-w-lg",
          className,
        )}
      >
        <div className="border-b border-border/70 bg-muted/30 px-6 pb-6 pt-7 sm:px-7">
          <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/15">
            <Coins aria-hidden="true" className="size-6" strokeWidth={1.8} />
          </div>
          <DialogTitle className="pr-10 text-xl font-semibold tracking-tight sm:text-2xl">
            Choose a credit pack
          </DialogTitle>
          <DialogDescription className="mt-2 max-w-sm leading-relaxed">
            Pick the amount that works for you. Credits will be added to your wallet.
          </DialogDescription>
        </div>

        {creditPlans.length > 0 ? (
          <div
            aria-label="Available credit packs"
            className="max-h-[min(60vh,28rem)] space-y-3 overflow-y-auto p-5 sm:p-6"
          >
            {creditPlans.map((pack) => {
              const isSelected = idealPlan === pack._id;

              return (
                <button
                  key={pack._id}
                  ref={creditPlans[0]?._id === pack._id ? firstPackRef : undefined}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setIdealPlan(pack._id)}
                  className={cn(
                    "group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    isSelected
                      ? "border-primary/60 bg-primary/[0.06] shadow-sm"
                      : "border-border/70 bg-background hover:border-primary/40 hover:bg-muted/40",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary/10 text-primary group-hover:bg-primary/15",
                    )}
                  >
                    <Coins aria-hidden="true" className="size-5" strokeWidth={1.8} />
                  </span>

                  <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {pack.name}
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {creditFormatter.format(pack.credits)} credits
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-base font-semibold tabular-nums text-foreground">
                        {/* {inrFormatter.format(pack.priceInr * pack.credits)} */}
                        {inrFormatter.format(pack.priceInr)}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        per pack
                      </span>
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-transparent group-hover:border-primary/50",
                    )}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Coins aria-hidden="true" className="size-6" />
            </span>
            <p className="font-medium text-foreground">No credit packs available</p>
            <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Please check back later.
            </p>
          </div>
        )}
        <div className="border-t border-border/70 bg-muted/20 p-5 sm:px-6">
          <Button
            variant="outline"
            className="h-11 w-full rounded-2xl border-border/70 bg-background text-foreground shadow-none hover:border-primary/40 hover:bg-muted/40 hover:text-foreground"
            onClick={handleBuyNow}
          >
            Buy Credit
          </Button>
        </div>
      </DialogContent>
    </Dialog >
  );
}

