"use client";

import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChainLogo } from "@/components/ui/chainLogo";
import { useCommonStore } from "@/stores/common";
import { Chain } from "@/types/common";
import { cn } from "@/utils/tailwind";
import { chainName, isChainPairAllowed } from "./routes";

const TESTNET_BRIDGE_URL = "https://turing.bridge.avail.so/";

export function ChainSelectDialog({
  side,
  open,
  onOpenChange,
}: {
  side: "from" | "to";
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { fromChain, toChain, selectChain } = useCommonStore();
  const current = side === "from" ? fromChain : toChain;

  // Destinations that would form an unsupported route are hidden. The
  // current source stays listed: picking it swaps the pair.
  const chains = Object.values(Chain).filter(
    (chain) =>
      side === "from" || chain === fromChain || isChainPairAllowed(fromChain, chain),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-w-[400px] gap-3 p-5">
        <DialogHeader>
          <DialogTitle className="text-left font-medium text-lg">
            Bridge {side}
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          {chains.map((chain) => (
            <button
              key={chain}
              type="button"
              onClick={() => {
                selectChain(side, chain);
                onOpenChange(false);
              }}
              className={cn(
                "flex h-14 items-center gap-3 rounded-xl px-4 text-left transition-colors",
                chain === current
                  ? "bg-bridge-pill"
                  : "bg-bridge-panel hover:bg-bridge-pill/70",
              )}
            >
              <ChainLogo chain={chain} size={28} />
              <span className="flex-1">{chainName(chain)}</span>
              {chain === current && <Check className="h-4 w-4 text-bridge-accent" />}
            </button>
          ))}
        </div>
        <p className="pt-1 text-center text-xs text-bridge-muted">
          Looking for the testnet bridge?{" "}
          <a
            href={TESTNET_BRIDGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-bridge-accent hover:underline"
          >
            Open Turing
          </a>
        </p>
      </DialogContent>
    </Dialog>
  );
}
