import { useQuery } from "@tanstack/react-query";
import { waitForTransactionReceipt } from "@wagmi/core";
import { config } from "@/config/walletConfig";
import { chainToChainId } from "@/components/common/utils";
import { useApi } from "@/stores/api";
import { Chain } from "@/types/common";

/** The transaction itself failed on-chain (as opposed to an RPC hiccup). */
export class SourceTxRevertedError extends Error {}

async function waitForEvmConfirmation(chain: Chain, hash: `0x${string}`) {
  const receipt = await waitForTransactionReceipt(config, {
    hash,
    chainId: chainToChainId(chain),
    confirmations: 2,
  });
  if (receipt.status === "reverted") {
    throw new SourceTxRevertedError("Transaction reverted on the source chain");
  }
  return true;
}

/** Resolves once the block holding the extrinsic is finalized on Avail. */
async function waitForAvailFinality(blockHash: string) {
  await useApi.getState().ensureConnection();
  const api = useApi.getState().api;
  if (!api) throw new Error("Could not connect to Avail");

  const header = await api.rpc.chain.getHeader(blockHash);
  const target = header.number.toNumber();

  await new Promise<void>((resolve, reject) => {
    let unsubscribe: (() => void) | undefined;
    let finished = false;
    api.rpc.chain
      .subscribeFinalizedHeads((head) => {
        if (finished || head.number.toNumber() < target) return;
        finished = true;
        unsubscribe?.();
        resolve();
      })
      .then((unsub) => {
        unsubscribe = unsub;
        if (finished) unsub();
      })
      .catch(reject);
  });
  return true;
}

/**
 * Tracks the source-chain transaction directly on-chain, so the progress
 * screen can move on without waiting for the indexer.
 */
export function useSourceConfirmationQuery({
  chain,
  hash,
  availBlockHash,
}: {
  chain?: Chain;
  hash?: string;
  /** Avail only: block the extrinsic was included in. */
  availBlockHash?: string;
}) {
  const isAvail = chain === Chain.AVAIL;
  return useQuery({
    queryKey: ["sourceConfirmation", chain, hash],
    queryFn: () =>
      isAvail
        ? waitForAvailFinality(availBlockHash!)
        : waitForEvmConfirmation(chain!, hash as `0x${string}`),
    enabled: Boolean(chain && hash && (!isAvail || availBlockHash)),
    staleTime: Infinity,
    gcTime: Infinity,
    // RPC errors are retried with backoff; a revert is final.
    retry: (count, error) => !(error instanceof SourceTxRevertedError) && count < 10,
    retryDelay: (attempt) => Math.min(2_000 * 2 ** attempt, 30_000),
  });
}
