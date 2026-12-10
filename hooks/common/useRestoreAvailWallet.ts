import { useEffect } from "react";
import { getWallets, WalletAccount } from "@talismn/connect-wallets";
import { useCookies } from "react-cookie";
import { useMetaMask } from "@/hooks/metamask";
import { useAvailAccount } from "@/stores/availwallet";
import { Logger } from "@/utils/logger";
import { ExtendedWalletAccount } from "@/components/wallets/avail/types";

export const AVAIL_SNAP = "MetamaskSnap";

export const substrateAccounts = (accounts: WalletAccount[]) =>
  (accounts as ExtendedWalletAccount[]).filter((a) => a.type !== "ethereum");

/** Reconnects the Avail account remembered in cookies, once on load. */
export function useRestoreAvailWallet() {
  const { installedSnap } = useMetaMask();
  const [cookie] = useCookies(["substrateAddress", "substrateWallet"]);
  const setSelected = useAvailAccount((s) => s.setSelected);
  const setSelectedWallet = useAvailAccount((s) => s.setSelectedWallet);

  useEffect(() => {
    const address: string | undefined = cookie.substrateAddress;
    const walletTitle: string | undefined = cookie.substrateWallet;
    if (!address || !walletTitle) return;

    if (walletTitle === AVAIL_SNAP) {
      if (installedSnap) setSelected({ address, source: AVAIL_SNAP } as WalletAccount);
      return;
    }

    const wallet = getWallets().find((w) => w.title === walletTitle);
    if (!wallet) return;

    let cancelled = false;
    (async () => {
      try {
        await wallet.enable("bridge-ui");
        const account = substrateAccounts(await wallet.getAccounts()).find(
          (a) => a.address === address,
        );
        if (cancelled || !account) return;
        setSelectedWallet(wallet);
        setSelected(account);
      } catch (error) {
        Logger.error(`AVAIL_WALLET_RESTORE_FAILED: ${error}`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cookie.substrateAddress, cookie.substrateWallet, installedSnap, setSelected, setSelectedWallet]);
}
