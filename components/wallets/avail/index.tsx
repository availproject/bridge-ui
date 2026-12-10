"use client";

import { useState } from "react";
import { getWallets, Wallet, WalletAccount } from "@talismn/connect-wallets";
import { useCookies } from "react-cookie";
import { ExternalLink } from "lucide-react";
import { useInvokeSnap, useRequestSnap } from "@/hooks/metamask";
import { AVAIL_SNAP, substrateAccounts } from "@/hooks/common/useRestoreAvailWallet";
import { useAvailAccount } from "@/stores/availwallet";
import { useApi } from "@/stores/api";
import { Logger } from "@/utils/logger";
import { AccountSelector } from "./accountSelector";
import { WalletSelector } from "./walletSelector";
import { updateMetadata } from "./utils";

const COOKIE_OPTIONS = { path: "/", sameSite: true } as const;
const CANCELLED = "Connection cancelled. Please try again.";

/**
 * Avail wallet list → account list. Rendered inside the connect flow; calls
 * `onConnected` once an account is chosen.
 */
export function AvailWalletPicker({ onConnected }: { onConnected: () => void }) {
  // Read once per mount: the flow mounts this when the step opens, so
  // extensions that injected after page load are picked up.
  const [wallets] = useState(() => getWallets());
  const [accounts, setAccounts] = useState<WalletAccount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestSnap = useRequestSnap();
  const invokeSnap = useInvokeSnap();
  const [cookie, setCookie] = useCookies([
    "metadataUpdated",
    "substrateAddress",
    "substrateWallet",
  ]);
  const { setSelected, selectedWallet, setSelectedWallet } = useAvailAccount();

  const remember = (address: string, walletTitle: string) => {
    setCookie("substrateAddress", address, COOKIE_OPTIONS);
    setCookie("substrateWallet", walletTitle, COOKIE_OPTIONS);
  };

  const selectWallet = async (wallet: Wallet) => {
    setError(null);
    try {
      if (wallet.title === AVAIL_SNAP) {
        await requestSnap();
        const address = (await invokeSnap({ method: "getAddress" })) as string;
        setSelected({ address, source: AVAIL_SNAP } as WalletAccount);
        remember(address, AVAIL_SNAP);
        onConnected();
        return;
      }
      setSelectedWallet(wallet);
      await wallet.enable("bridge-ui");
      setAccounts(substrateAccounts(await wallet.getAccounts()));
    } catch (err) {
      Logger.error(`AVAIL_WALLET_CONNECT_FAILED ${wallet.title}: ${err}`);
      setError(CANCELLED);
    }
  };

  const selectAccount = async (account: WalletAccount) => {
    setSelected(account);
    remember(account.address, selectedWallet?.title ?? "");
    Logger.info(`AVAIL_WALLET_CONNECT ${selectedWallet?.title} ${account.address}`);
    onConnected();
    if (selectedWallet) {
      await updateMetadata({
        api: useApi.getState().api,
        account,
        metadataCookie: cookie.metadataUpdated,
        selectedWallet,
        setCookie,
      });
    }
  };

  return (
    <>
      {error && (
        <p role="alert" className="bg-red-500/15 px-5 py-2 text-sm text-red-300">
          {error}
        </p>
      )}
      <div className="p-4">
        {accounts ? (
          <AccountSelector
            selectedWallet={selectedWallet}
            enabledAccounts={accounts}
            onAccountSelect={selectAccount}
          />
        ) : (
          <WalletSelector supportedWallets={wallets} onWalletSelect={selectWallet} />
        )}
      </div>
      <p className="border-t border-bridge-border px-5 py-3.5 text-center text-xs text-bridge-muted">
        {accounts ? (
          <button type="button" onClick={() => setAccounts(null)} className="text-bridge-accent hover:underline">
            Use a different wallet
          </button>
        ) : (
          <>
            New to Avail?{" "}
            <a
              href="https://docs.availproject.org/docs/da/user-guides/accounts"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-bridge-accent hover:underline"
            >
              Set up an account <ExternalLink className="h-3 w-3" />
            </a>
          </>
        )}
      </p>
    </>
  );
}
