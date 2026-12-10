import { useEffect, useState } from "react";
import { ProofHeads, useProofHeadsQuery } from "@/hooks/queries/useProofHeadsQuery";
import { Chain } from "@/types/common";

/*
 * These are estimates: proofs are posted by an operator, not on a fixed
 * schedule. Avail -> ETH numbers come from the VectorX contract's
 * HeaderRangeCommitmentStored history on mainnet (Dec 2026): ranges are
 * usually 384 Avail blocks (sometimes 256 or an odd size), and each lands
 * on Ethereum ~25 min (4-41 min) after Avail produces its last block.
 */
/** Avail -> ETH: blocks covered by a typical VectorX range. */
const AVAIL_PROOF_WINDOW_BLOCKS = 384;
/** Avail -> ETH: typical delay from a range's last block to the proof on ETH. */
const AVAIL_PROOF_POSTING_DELAY_MS = 25 * 60 * 1000;
const AVAIL_BLOCK_MS = 20_000;
/** ETH -> Avail: the Ethereum light client on Avail updates hourly... */
const ETH_UPDATE_INTERVAL_MS = 60 * 60 * 1000;
/** ...and only covers blocks finalized before the update (~2 epochs). */
const ETH_FINALITY_MS = 15 * 60 * 1000;

export type ProofEta =
  | { state: "loading" }
  | { state: "ready" }
  /** `at` is fixed for a given transfer; only `now` moves. */
  | { state: "pending"; at: number }
  | { state: "overdue"; at: number };

interface ProofTarget {
  sourceChain: Chain;
  /** Source block number, when the indexer knows it. */
  sourceBlockNumber?: number;
  /** When the source tx was included / submitted (ms). */
  sourceTimestamp: number;
}

/**
 * When the proof covering this transfer should land on the destination
 * chain, as an absolute time, so it reads the same wherever it's shown.
 */
export function computeProofEta(
  { sourceChain, sourceBlockNumber, sourceTimestamp }: ProofTarget,
  heads: ProofHeads,
  now: number,
): ProofEta {
  let at: number;

  if (sourceChain === Chain.AVAIL) {
    // Before indexing we don't know the block yet: infer it from the time.
    const txBlock =
      sourceBlockNumber ??
      heads.availCurrentBlock -
        Math.floor((heads.fetchedAt - (sourceTimestamp || heads.fetchedAt)) / AVAIL_BLOCK_MS);
    if (txBlock <= heads.availProvenBlock) return { state: "ready" };

    const windows = Math.ceil((txBlock - heads.availProvenBlock) / AVAIL_PROOF_WINDOW_BLOCKS);
    const provenUpTo = heads.availProvenBlock + windows * AVAIL_PROOF_WINDOW_BLOCKS;
    at =
      heads.fetchedAt +
      (provenUpTo - heads.availCurrentBlock) * AVAIL_BLOCK_MS +
      AVAIL_PROOF_POSTING_DELAY_MS;
  } else {
    const finalizedAt = (sourceTimestamp || now) + ETH_FINALITY_MS;
    const updates = Math.max(
      1,
      Math.ceil((finalizedAt - heads.ethUpdateAt) / ETH_UPDATE_INTERVAL_MS),
    );
    at = heads.ethUpdateAt + updates * ETH_UPDATE_INTERVAL_MS;
  }

  return at > now ? { state: "pending", at } : { state: "overdue", at };
}

/** Re-render every `intervalMs` so countdowns stay current. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Live proof ETA for a zk-bridge transfer (not used for Wormhole). */
export function useProofEta(target: ProofTarget | undefined): { eta: ProofEta; now: number } {
  const heads = useProofHeadsQuery(Boolean(target));
  const now = useNow();
  if (!target || !heads.data) return { eta: { state: "loading" }, now };
  return { eta: computeProofEta(target, heads.data, now), now };
}

export function formatDuration(ms: number) {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

/** "in ~1h 12m", "any minute now", ... */
export function describeProofEta(eta: ProofEta, now: number) {
  switch (eta.state) {
    case "loading":
      return "Estimating…";
    case "ready":
      return "Proof is ready, syncing…";
    case "pending":
      return `in ~${formatDuration(eta.at - now)}`;
    case "overdue":
      return "any minute now";
  }
}
