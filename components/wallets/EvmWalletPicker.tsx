"use client";

import { useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import { Connector, useConnect, useConnectors } from "wagmi";
import { Logger } from "@/utils/logger";

const CANCELLED = "Connection cancelled. Please try again.";

const row =
  "flex h-14 w-full shrink-0 items-center gap-3 rounded-xl border border-bridge-border bg-bridge-panel px-4 text-left transition-colors hover:border-white/15 hover:bg-bridge-pill disabled:opacity-60";

/**
 * Browser wallets (EIP-6963, e.g. MetaMask, Rabby) connect right here. QR and
 * app-based wallets (WalletConnect, Coinbase) go through ConnectKit.
 */
export function EvmWalletPicker({
  onConnected,
  onMoreWallets,
}: {
  onConnected: () => void;
  onMoreWallets: () => void;
}) {
  const connectors = useConnectors();
  const { connectAsync } = useConnect();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Discovered browser wallets carry an icon; the generic "injected" one doesn't.
  const browserWallets = connectors.filter(
    (c, i, all) =>
      c.type === "injected" && c.icon && all.findIndex((o) => o.name === c.name) === i,
  );

  const connect = async (connector: Connector) => {
    setError(null);
    setPending(connector.uid);
    try {
      await connectAsync({ connector });
      onConnected();
    } catch (err) {
      Logger.error(`EVM_WALLET_CONNECT_FAILED ${connector.name}: ${err}`);
      setError(CANCELLED);
    } finally {
      setPending(null);
    }
  };

  return (
    <>
      {error && (
        <p role="alert" className="bg-red-500/15 px-5 py-2 text-sm text-red-300">
          {error}
        </p>
      )}
      <div className="flex max-h-80 flex-col gap-1.5 overflow-y-auto p-4">
        {browserWallets.length === 0 && (
          <p className="px-1 pb-1 text-sm text-bridge-muted">
            No browser wallet detected. Use WalletConnect or install MetaMask.
          </p>
        )}
        {browserWallets.map((connector) => (
          <button
            key={connector.uid}
            type="button"
            disabled={pending !== null}
            onClick={() => connect(connector)}
            className={row}
          >
            {/* Wallet icons are data URIs supplied by the extension. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={connector.icon} alt="" className="h-7 w-7 rounded-md" />
            <span className="flex-1 font-medium">{connector.name}</span>
            {pending === connector.uid ? (
              <Loader2 className="h-4 w-4 animate-spin text-bridge-muted" />
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-bridge-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-bridge-accent" />
                Installed
              </span>
            )}
          </button>
        ))}
        <button type="button" onClick={onMoreWallets} className={row}>
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-bridge-pill text-xs text-bridge-muted">
            ···
          </span>
          <span className="flex-1 font-medium">More wallets</span>
          <span className="flex items-center gap-1 text-xs text-bridge-muted">
            WalletConnect, Coinbase <ChevronRight className="h-4 w-4" />
          </span>
        </button>
      </div>
      <p className="border-t border-bridge-border px-5 py-3.5 text-center text-xs text-bridge-muted">
        Use the wallet that holds your AVAIL on Ethereum.
      </p>
    </>
  );
}
