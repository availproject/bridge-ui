import { useMemo } from "react";
import Image from "next/image";
import { Wallet } from "@talismn/connect-wallets";
import { WalletSelectionProps } from "./types";

const PREFERRED = "SubWallet";

export function WalletSelector({ supportedWallets, onWalletSelect }: WalletSelectionProps) {
  // Installed first, SubWallet on top. Copy before sorting: props are read-only.
  const wallets = useMemo(
    () =>
      [...supportedWallets].sort(
        (a, b) =>
          Number(b.installed) - Number(a.installed) ||
          Number(b.title === PREFERRED) - Number(a.title === PREFERRED),
      ),
    [supportedWallets],
  );

  return (
    <div className="-mx-1 flex max-h-80 flex-col gap-1.5 overflow-y-auto px-1">
      {wallets.map((wallet: Wallet) => {
        const content = (
          <>
            <Image src={wallet.logo.src} alt="" width={28} height={28} className="h-7 w-7" />
            <span className="flex-1 font-medium">{wallet.title}</span>
            {wallet.installed ? (
              <span className="flex items-center gap-1.5 text-xs text-bridge-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-bridge-accent" />
                Installed
              </span>
            ) : (
              <span className="text-xs text-bridge-muted">Install ↗</span>
            )}
          </>
        );
        const className =
          "flex h-14 shrink-0 items-center gap-3 rounded-xl border border-bridge-border bg-bridge-panel px-4 text-left transition-colors hover:border-white/15 hover:bg-bridge-pill";

        return wallet.installed ? (
          <button
            key={wallet.title}
            type="button"
            onClick={() => onWalletSelect(wallet)}
            className={className}
          >
            {content}
          </button>
        ) : (
          <a
            key={wallet.title}
            href={wallet.installUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${className} opacity-50 hover:opacity-100`}
          >
            {content}
          </a>
        );
      })}
    </div>
  );
}
