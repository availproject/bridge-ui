import { useCallback } from "react";
import { useAccount, useDisconnect } from "wagmi";
import { useCookies } from "react-cookie";
import { useAvailAccount } from "@/stores/availwallet";
import { useConnectFlow } from "@/stores/connectFlow";
import { useCommonStore } from "@/stores/common";
import { Chain } from "@/types/common";

/** Connected address, connect and disconnect for each side of the bridge. */
export function useBridgeWallets() {
  const { address: evmAddress } = useAccount();
  const { disconnect: disconnectEvm } = useDisconnect();
  const openFlow = useConnectFlow((s) => s.openFlow);
  const availAddress = useAvailAccount((s) => s.selected?.address);
  const setAvailAccount = useAvailAccount((s) => s.setSelected);
  const setAvailWallet = useAvailAccount((s) => s.setSelectedWallet);
  const [, , removeCookie] = useCookies(["substrateAddress", "substrateWallet"]);

  const addressFor = useCallback(
    (chain: Chain): string | undefined =>
      chain === Chain.AVAIL ? availAddress : evmAddress,
    [availAddress, evmAddress],
  );

  /** Open the connect flow at one wallet, or at the intro for both. */
  const connect = useCallback(
    (chain?: Chain) =>
      openFlow(chain === undefined ? "intro" : chain === Chain.AVAIL ? "avail" : "evm"),
    [openFlow],
  );

  const disconnect = useCallback(
    (chain: Chain) => {
      if (chain !== Chain.AVAIL) {
        disconnectEvm();
        return;
      }
      removeCookie("substrateAddress", { path: "/" });
      removeCookie("substrateWallet", { path: "/" });
      setAvailAccount(null);
      setAvailWallet(null);
    },
    [disconnectEvm, removeCookie, setAvailAccount, setAvailWallet],
  );

  return { evmAddress, availAddress, addressFor, connect, disconnect };
}

/** Where funds will land: the typed address, else the connected wallet. */
export function useRecipient() {
  const toChain = useCommonStore((s) => s.toChain);
  const customRecipient = useCommonStore((s) => s.customRecipient);
  const { addressFor } = useBridgeWallets();
  return {
    recipient: customRecipient ?? addressFor(toChain),
    isCustom: Boolean(customRecipient),
  };
}
