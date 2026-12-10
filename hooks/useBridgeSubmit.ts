import { useState } from "react";
import BigNumber from "bignumber.js";
import { useQueryClient } from "@tanstack/react-query";
import useZkBridge from "@/hooks/useZkBridge";
import useWormHoleBridge from "@/hooks/wormhole/useWormHoleBridge";
import { useBridgeWallets, useRecipient } from "@/hooks/common/useBridgeWallets";
import { BALANCE_QUERY_KEY } from "@/hooks/queries/useBalanceQuery";
import { TRANSACTIONS_QUERY_KEY } from "@/hooks/queries/useTransactionsQuery";
import { getRoute } from "@/components/bridge/routes";
import { appConfig } from "@/config/default";
import { useCommonStore } from "@/stores/common";
import { useTransfersStore } from "@/stores/transfers";
import { Chain, chainToWhChain } from "@/types/common";
import { validAddress } from "@/utils/common";

const toAtomic = (amount: string) =>
  new BigNumber(amount).shiftedBy(18).toFixed(0, BigNumber.ROUND_DOWN);

/**
 * Sends the bridge transaction for the current form, records it locally so
 * it is tracked immediately, and switches the card to the progress screen.
 */
export function useBridgeSubmit() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const queryClient = useQueryClient();
  const {
    fromChain,
    toChain,
    fromAmount,
    showProgress,
    showError,
    setFromAmount,
    setSignatures,
  } = useCommonStore();
  const { addressFor } = useBridgeWallets();
  const { recipient } = useRecipient();
  const addTransfer = useTransfersStore((s) => s.addTransfer);
  const { initEthToAvailBridging, initAvailToEthBridging } = useZkBridge();
  const { initWormholeBridge } = useWormHoleBridge();

  const submit = async () => {
    const route = getRoute(fromChain, toChain);
    const sender = addressFor(fromChain);
    if (!route || !sender) return;
    if (!recipient || !validAddress(recipient, toChain)) {
      showError("Please enter a valid recipient address");
      return;
    }

    setIsSubmitting(true);
    try {
      const atomicAmount = toAtomic(fromAmount);
      let hash: string | undefined;
      let availBlockHash: string | undefined;

      if (route.kind === "wormhole") {
        const isMainnet = appConfig.config === "mainnet";
        const txids = await initWormholeBridge({
          whfrom: chainToWhChain(fromChain, isMainnet),
          whto: chainToWhChain(toChain, isMainnet),
          sendAmount: fromAmount,
          destinationAddress: recipient,
          switcher: fromChain,
        });
        // The last txid is the transfer itself (the first may be an approval).
        hash = txids?.[txids.length - 1]?.txid;
      } else if (fromChain === Chain.ETH) {
        hash = await initEthToAvailBridging({
          atomicAmount,
          destinationAddress: recipient,
        });
      } else {
        const result = await initAvailToEthBridging({
          atomicAmount,
          destinationAddress: recipient,
        });
        hash = result.txHash;
        availBlockHash = result.blockhash;
      }

      if (!hash) throw new Error("The wallet did not return a transaction hash");

      addTransfer({
        hash,
        sourceChain: fromChain,
        destinationChain: toChain,
        amount: atomicAmount,
        sender,
        receiver: recipient,
        owner: sender,
        submittedAt: Date.now(),
        isWormhole: route.kind === "wormhole",
        availBlockHash,
      });
      setFromAmount("");
      showProgress(hash);
    } catch (error) {
      showError(error);
    } finally {
      setIsSubmitting(false);
      setSignatures("");
      queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: BALANCE_QUERY_KEY });
    }
  };

  return { submit, isSubmitting };
}
