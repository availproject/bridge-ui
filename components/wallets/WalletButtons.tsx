"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChainLogo } from "@/components/ui/chainLogo";
import { useBridgeWallets } from "@/hooks/common/useBridgeWallets";
import { Chain } from "@/types/common";
import { shortAddress } from "@/utils/parsers";

const TRIGGER =
  "inline-flex h-10 items-center gap-2 rounded-xl border border-bridge-accent/20 bg-bridge-accent/[0.06] px-3.5 text-sm text-bridge-accent outline-none transition-colors hover:bg-bridge-accent/10 focus-visible:ring-2 focus-visible:ring-bridge-accent data-[state=open]:bg-bridge-accent/10";

const WALLETS = [
  { chain: Chain.AVAIL, label: "Avail wallet" },
  { chain: Chain.ETH, label: "Ethereum wallet" },
] as const;

/**
 * One header button for both wallets. Opens a "Connected wallets" panel with
 * a row per wallet, each with its own connect / disconnect action.
 */
export function WalletsMenu() {
  const { addressFor, connect, disconnect } = useBridgeWallets();
  const [open, setOpen] = useState(false);
  const connected = WALLETS.filter((w) => addressFor(w.chain));

  // Nothing connected yet: go straight into the guided connect flow.
  if (connected.length === 0) {
    return (
      <button type="button" onClick={() => connect()} className={TRIGGER}>
        <Wallet className="h-4 w-4" />
        Connect wallets
      </button>
    );
  }

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger className={TRIGGER}>
        <span className="flex -space-x-1.5">
          {connected.map((w) => (
            <ChainLogo key={w.chain} chain={w.chain} size={18} className="ring-2 ring-bridge-bg" />
          ))}
        </span>
        <span className="text-white">
          {connected.length === 1
            ? shortAddress(addressFor(connected[0].chain)!, 4, 4)
            : "2 wallets"}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[320px] rounded-2xl border border-bridge-border bg-bridge-card p-4 text-white shadow-2xl"
      >
        <p className="text-base font-medium">Connected wallets</p>
        <ul className="mt-3 space-y-3">
          {WALLETS.map(({ chain, label }) => {
            const address = addressFor(chain);
            return (
              <li key={chain}>
                <p className="mb-1.5 text-xs text-bridge-muted">{label}</p>
                <div className="flex h-12 items-center gap-2.5 rounded-xl border border-bridge-border bg-bridge-panel px-3">
                  <ChainLogo chain={chain} size={24} />
                  <span className="flex-1 truncate font-mono text-sm text-white/90">
                    {address ? shortAddress(address) : "—"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (address) {
                        disconnect(chain);
                        return;
                      }
                      // Close first so the wallet modal isn't covered.
                      setOpen(false);
                      connect(chain);
                    }}
                    className={
                      address
                        ? "text-sm text-bridge-muted transition-colors hover:text-red-400"
                        : "text-sm font-medium text-bridge-accent transition-colors hover:text-white"
                    }
                  >
                    {address ? "Disconnect" : "Connect"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
