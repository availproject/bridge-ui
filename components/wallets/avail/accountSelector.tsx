import Image from "next/image";
import { shortAddress } from "@/utils/parsers";
import { AccountSelectionProps } from "./types";

export function AccountSelector({
  selectedWallet,
  enabledAccounts,
  onAccountSelect,
}: AccountSelectionProps) {
  if (enabledAccounts.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-bridge-muted">
        No Avail accounts found in {selectedWallet?.title ?? "this wallet"}.
      </p>
    );
  }

  return (
    <div className="-mx-1 flex max-h-80 flex-col gap-1.5 overflow-y-auto px-1">
      {enabledAccounts.map((account) => (
        <button
          key={account.address}
          type="button"
          onClick={() => onAccountSelect(account)}
          className="flex h-14 shrink-0 items-center gap-3 rounded-xl border border-bridge-border bg-bridge-panel px-4 text-left transition-colors hover:border-white/15 hover:bg-bridge-pill"
        >
          {selectedWallet && (
            <Image
              src={selectedWallet.logo.src}
              alt=""
              width={24}
              height={24}
              className="h-6 w-6"
            />
          )}
          <span className="min-w-0 flex-1 truncate">{account.name || "Account"}</span>
          <span className="font-mono text-xs text-bridge-muted">
            {shortAddress(account.address)}
          </span>
        </button>
      ))}
    </div>
  );
}
