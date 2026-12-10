import { useEffect, useMemo } from "react";
import { useAccount } from "wagmi";
import { TransactionStatus } from "@/types/common";
import { ActivityTransaction } from "@/types/transaction";
import { useAvailAccount } from "@/stores/availwallet";
import { TrackedTransfer, useTransfersStore } from "@/stores/transfers";
import { useTransactionsQuery } from "./queries/useTransactionsQuery";

const lower = (value: string) => value.toLowerCase();

function fromTrackedTransfer(t: TrackedTransfer): ActivityTransaction {
  return {
    origin: "local",
    status: TransactionStatus.INITIATED,
    sourceTransactionHash: t.hash as `0x${string}`,
    sourceChain: t.sourceChain,
    destinationChain: t.destinationChain,
    amount: t.amount,
    depositorAddress: t.sender,
    receiverAddress: t.receiver,
    sourceTimestamp: t.submittedAt,
    isWormhole: t.isWormhole,
  };
}

/** Actionable first, then newest first. */
function compareActivity(a: ActivityTransaction, b: ActivityTransaction) {
  const aReady = a.status === TransactionStatus.READY_TO_CLAIM && !a.claim;
  const bReady = b.status === TransactionStatus.READY_TO_CLAIM && !b.claim;
  if (aReady !== bReady) return aReady ? -1 : 1;
  const aTime = a.sourceTimestamp || a.destinationTransactionTimestamp || 0;
  const bTime = b.sourceTimestamp || b.destinationTransactionTimestamp || 0;
  return bTime - aTime;
}

/**
 * One list of the connected wallets' transfers: everything the indexers know
 * about, plus transfers submitted from this browser that they have not
 * picked up yet. Local entries are dropped as soon as the indexer has them.
 */
export default function useTransactions() {
  const query = useTransactionsQuery();
  const { address: ethAddress } = useAccount();
  const availAddress = useAvailAccount((s) => s.selected?.address);
  const transfers = useTransfersStore((s) => s.transfers);
  const claims = useTransfersStore((s) => s.claims);
  const reconcile = useTransfersStore((s) => s.reconcile);

  const indexed = query.data;

  useEffect(() => {
    if (!indexed) return;
    reconcile(
      indexed.map((t) => ({
        hash: t.sourceTransactionHash,
        isClaimed: t.status === TransactionStatus.CLAIMED,
      })),
    );
  }, [indexed, reconcile]);

  const transactions = useMemo(() => {
    const owners = new Set(
      [ethAddress, availAddress].filter(Boolean).map((a) => lower(a!)),
    );
    const indexedHashes = new Set(
      (indexed ?? []).map((t) => lower(t.sourceTransactionHash)),
    );

    const local = Object.values(transfers)
      .filter(
        (t) => owners.has(lower(t.owner)) && !indexedHashes.has(lower(t.hash)),
      )
      .map(fromTrackedTransfer);

    const remote = (indexed ?? []).map(
      (t): ActivityTransaction => ({
        ...t,
        origin: "indexer",
        claim:
          t.status === TransactionStatus.READY_TO_CLAIM
            ? claims[lower(t.sourceTransactionHash)]
            : undefined,
      }),
    );

    return [...local, ...remote].sort(compareActivity);
  }, [indexed, transfers, claims, ethAddress, availAddress]);

  const readyToClaimCount = transactions.filter(
    (t) => t.status === TransactionStatus.READY_TO_CLAIM && !t.claim,
  ).length;
  const inProgressCount = transactions.filter(
    (t) => t.status !== TransactionStatus.CLAIMED,
  ).length;

  return {
    transactions,
    readyToClaimCount,
    inProgressCount,
    /** First load only. Background refetches keep showing the last data. */
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError && !query.data,
    refetch: query.refetch,
  };
}
