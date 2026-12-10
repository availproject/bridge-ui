"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import useClaim from "@/hooks/useClaim";
import { useBridgeWallets } from "@/hooks/common/useBridgeWallets";
import { TRANSACTIONS_QUERY_KEY } from "@/hooks/queries/useTransactionsQuery";
import { BALANCE_QUERY_KEY } from "@/hooks/queries/useBalanceQuery";
import { chainName } from "@/components/bridge/routes";
import { useCommonStore } from "@/stores/common";
import { useTransfersStore } from "@/stores/transfers";
import { Chain } from "@/types/common";
import { ActivityTransaction } from "@/types/transaction";
import { showSuccessMessage } from "@/utils/toasts";
import { cn } from "@/utils/tailwind";

/** Avail is domain 1, Ethereum is domain 2 in the Avail bridge contracts. */
const ETH_DOMAIN = 2;
const AVAIL_DOMAIN = 1;

async function claim(
  txn: ActivityTransaction,
  hooks: ReturnType<typeof useClaim>,
): Promise<string | undefined> {
  if (txn.sourceChain === Chain.AVAIL) {
    if (!txn.sourceBlockHash || txn.sourceTransactionIndex == null) {
      throw new Error("This transfer is missing proof data. Try again shortly.");
    }
    return hooks.initClaimAvailToEth({
      blockhash: txn.sourceBlockHash as `0x${string}`,
      sourceTransactionIndex: txn.sourceTransactionIndex,
      sourceTransactionHash: txn.sourceTransactionHash,
      atomicAmount: txn.amount,
      senderAddress: txn.depositorAddress,
      receiverAddress: txn.receiverAddress,
    });
  }

  if (txn.messageId == null) {
    throw new Error("This transfer is missing proof data. Try again shortly.");
  }
  const result = await hooks.initClaimEthtoAvail({
    sourceTransactionHash: txn.sourceTransactionHash,
    atomicAmount: txn.amount,
    executeParams: {
      messageid: txn.messageId,
      amount: txn.amount,
      from: txn.depositorAddress,
      to: txn.receiverAddress,
      originDomain: ETH_DOMAIN,
      destinationDomain: AVAIL_DOMAIN,
    },
  });
  return result.txHash;
}

export function ClaimButton({
  txn,
  size = "md",
}: {
  txn: ActivityTransaction;
  size?: "sm" | "md";
}) {
  const [isClaiming, setIsClaiming] = useState(false);
  const claimHooks = useClaim();
  const queryClient = useQueryClient();
  const addClaim = useTransfersStore((s) => s.addClaim);
  const showError = useCommonStore((s) => s.showError);
  const { addressFor, connect } = useBridgeWallets();
  const needsWallet = !addressFor(txn.destinationChain);

  const onClick = async () => {
    if (needsWallet) {
      connect(txn.destinationChain);
      return;
    }
    setIsClaiming(true);
    try {
      const claimHash = await claim(txn, claimHooks);
      if (!claimHash) throw new Error("The wallet did not return a transaction hash");
      addClaim(txn.sourceTransactionHash, {
        claimHash,
        chain: txn.destinationChain,
        claimedAt: Date.now(),
      });
      showSuccessMessage({
        title: "Claim submitted",
        desc: `Funds arrive on ${chainName(txn.destinationChain)} in a few minutes.`,
      });
    } catch (error) {
      showError(error, { isClaim: true });
    } finally {
      setIsClaiming(false);
      queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: BALANCE_QUERY_KEY });
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isClaiming}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-bridge-accent font-medium text-bridge-accent-fg transition-colors hover:bg-bridge-accent/90 disabled:opacity-60",
        size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-4 text-sm",
      )}
    >
      {isClaiming && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {isClaiming
        ? "Confirm in wallet"
        : needsWallet
          ? `Connect ${chainName(txn.destinationChain)} wallet`
          : `Claim on ${chainName(txn.destinationChain)}`}
    </button>
  );
}
