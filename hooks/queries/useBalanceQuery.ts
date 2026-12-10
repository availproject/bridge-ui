import { useQuery } from "@tanstack/react-query";
import { getTokenBalance } from "@/services/contract";
import { useApi } from "@/stores/api";
import { Chain } from "@/types/common";

export const BALANCE_QUERY_KEY = ["balance"] as const;

/** AVAIL balance of `address` on `chain`, as a decimal string. */
export function useBalanceQuery(chain: Chain, address?: string) {
  const availApiReady = useApi((s) => s.isReady);
  const needsAvailApi = chain === Chain.AVAIL;

  return useQuery({
    queryKey: [...BALANCE_QUERY_KEY, chain, address],
    queryFn: () => getTokenBalance(chain, address!, useApi.getState().api),
    enabled: Boolean(address) && (!needsAvailApi || availApiReady),
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}
