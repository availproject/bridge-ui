import { useQuery } from "@tanstack/react-query";
import { fetchTokenPrice } from "@/services/bridgeapi";

export function useTokenPriceQuery() {
  return useQuery({
    queryKey: ["tokenPrice", "avail", "usd"],
    queryFn: fetchTokenPrice,
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}
