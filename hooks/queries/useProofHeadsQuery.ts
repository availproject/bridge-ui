import { useQuery } from "@tanstack/react-query";
import { fetchAvailProofHead, fetchEthHead } from "@/services/bridgeapi";
import { getConnectedApi } from "@/stores/api";

export interface ProofHeads {
  /** When these heads were read (ms). Block-based times are relative to it. */
  fetchedAt: number;
  /** Last Avail block proven on Ethereum. */
  availProvenBlock: number;
  /** Current Avail block. */
  availCurrentBlock: number;
  /** Time of the last Ethereum light-client update on Avail (ms). */
  ethUpdateAt: number;
}

async function fetchProofHeads(): Promise<ProofHeads> {
  const [availProvenBlock, ethHead, api] = await Promise.all([
    fetchAvailProofHead(),
    fetchEthHead(),
    getConnectedApi(),
  ]);
  const header = await api.rpc.chain.getHeader();
  return {
    fetchedAt: Date.now(),
    availProvenBlock,
    availCurrentBlock: header.number.toNumber(),
    ethUpdateAt: ethHead.data.timestamp * 1000,
  };
}

/** Where both light clients are, so we can say when each proof will land. */
export function useProofHeadsQuery(enabled = true) {
  return useQuery({
    queryKey: ["proofHeads"],
    queryFn: fetchProofHeads,
    enabled,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}
