"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Wallet, Coins, Plus, Search, ChevronDown, ChevronUp, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import PaginationSection from "../../sections/PaginationSection";
import { CWallet, CWalletTx } from "@/types/client";
import { getVisiblePages } from "@/lib/helpers/pagesCalculationHelper";


export default WalletCardTransactions;