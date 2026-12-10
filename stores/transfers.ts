import { Chain } from "@/types/common";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Transfers submitted from this browser, tracked locally until the indexer
 * (bridge API / Wormholescan) reports them. Mirrors Fast Bridge: a transfer
 * shows up in Activity the moment it is submitted instead of minutes later.
 *
 * The backend stays the source of truth: as soon as it returns a transfer's
 * hash, the local entry is dropped and the indexed one is shown instead.
 */
export interface TrackedTransfer {
  hash: string;
  sourceChain: Chain;
  destinationChain: Chain;
  /** Atomic amount (18 decimals). */
  amount: string;
  sender: string;
  receiver: string;
  /** Connected wallet that submitted it, used to scope entries per wallet. */
  owner: string;
  submittedAt: number;
  isWormhole: boolean;
  /** Avail only: block the extrinsic landed in, used to track finality. */
  availBlockHash?: string;
}

/** A claim submitted from this browser, keyed by the source tx hash. */
export interface TrackedClaim {
  claimHash: string;
  chain: Chain;
  claimedAt: number;
}

/** Give up on transfers the indexer never picks up after this long. */
const TRANSFER_TTL_MS = 3 * 24 * 60 * 60 * 1000;
/** Claims normally index within minutes; keep the marker for a day. */
const CLAIM_TTL_MS = 24 * 60 * 60 * 1000;

const key = (hash: string) => hash.toLowerCase();

interface TransfersStore {
  transfers: Record<string, TrackedTransfer>;
  claims: Record<string, TrackedClaim>;
  addTransfer: (transfer: TrackedTransfer) => void;
  addClaim: (sourceHash: string, claim: TrackedClaim) => void;
  /** Drop entries the indexer already knows about, plus expired ones. */
  reconcile: (indexed: { hash: string; isClaimed: boolean }[]) => void;
}

export const useTransfersStore = create<TransfersStore>()(
  persist(
    (set) => ({
      transfers: {},
      claims: {},
      addTransfer: (transfer) =>
        set((state) => ({
          transfers: { ...state.transfers, [key(transfer.hash)]: transfer },
        })),
      addClaim: (sourceHash, claim) =>
        set((state) => ({
          claims: { ...state.claims, [key(sourceHash)]: claim },
        })),
      reconcile: (indexed) =>
        set((state) => {
          const now = Date.now();
          const indexedHashes = new Set(indexed.map((i) => key(i.hash)));
          const claimedHashes = new Set(
            indexed.filter((i) => i.isClaimed).map((i) => key(i.hash)),
          );

          const transfers = Object.fromEntries(
            Object.entries(state.transfers).filter(
              ([hash, t]) =>
                !indexedHashes.has(hash) &&
                now - t.submittedAt < TRANSFER_TTL_MS,
            ),
          );
          const claims = Object.fromEntries(
            Object.entries(state.claims).filter(
              ([hash, c]) =>
                !claimedHashes.has(hash) && now - c.claimedAt < CLAIM_TTL_MS,
            ),
          );

          const unchanged =
            Object.keys(transfers).length ===
              Object.keys(state.transfers).length &&
            Object.keys(claims).length === Object.keys(state.claims).length;
          return unchanged ? state : { transfers, claims };
        }),
    }),
    {
      name: "avail-bridge:tracked-transfers:v1",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ transfers, claims }) => ({ transfers, claims }),
      // Hydrated from providers.tsx after mount, so the server render and the
      // first client render match.
      skipHydration: true,
    },
  ),
);
