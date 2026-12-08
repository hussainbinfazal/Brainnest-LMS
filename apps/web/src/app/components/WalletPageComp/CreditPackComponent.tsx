"use client";

import { useClickOutSide } from "@/hooks/useClickOutside";
import { cn } from "@/lib/utils";
import { useCallback, useRef } from "react";
import type { Dispatch, JSX, SetStateAction } from "react";
import type { CCreditPack } from "@/types/client";

export interface CreditPackComponentProps {
  isCreditMenuOpen: boolean;
  setIsCreditMenuOpen: Dispatch<SetStateAction<boolean>>;
  className?: string;
  creditPlans: CCreditPack[]
}

export default function CreditPackComponent({
  isCreditMenuOpen,
  setIsCreditMenuOpen,
  className,
  creditPlans,
}: CreditPackComponentProps): JSX.Element {
  const menuRef = useRef<HTMLDivElement>(null);
  const handleCloseCreditMenu = useCallback(() => {
    setIsCreditMenuOpen(false);
  }, [setIsCreditMenuOpen]);

  useClickOutSide([menuRef], handleCloseCreditMenu, isCreditMenuOpen);
  return (
    <div
      ref={menuRef}
      className={cn(
        "fixed left-1/2 top-1/2 z-50 size-[min(90vw,24rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-card p-6 shadow-xl",
        className,
      )}
    >
      <div className="mb-6 flex items-center justify-between" />

    </div>
  );
}