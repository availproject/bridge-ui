import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { useAvailAccount } from "@/stores/availwallet";
import { getAllTransactions } from "@/services/transactions";
import { useDebouncedValue } from "@/hooks/common/useDebouncedValue";

/**
 * Wallets restore at different speeds (wagmi reconnects async, the Avail
 * wallet restores from a cookie). Debouncing the address pair means that when
 * both arrive close together we fetch once with both, instead of fetching a
 * partial list and replacing it a moment later.
 */
const WALLET_SETTLE_MS = 1_000;

export const TRANSACTIONS_QUERY_KEY = ["transactions"] as const;

export function useTransactionsQuery() {
  const { address: ethAddress } = useAccount();
  const availAddress = useAvailAccount((s) => s.selected?.address);

  const addresses = useDebouncedValue(
    `${ethAddress ?? ""}|${availAddress ?? ""}`,
    WALLET_SETTLE_MS,
  );
  const [eth, avail] = addresses.split("|");

  return useQuery({
    queryKey: [...TRANSACTIONS_QUERY_KEY, eth || null, avail || null],
    queryFn: () =>
      getAllTransactions({
        ethAddress: eth || undefined,
        availAddress: avail || undefined,
      }),
    enabled: Boolean(eth || avail),
    refetchInterval: 20_000,
    staleTime: 10_000,
    retry: 2,
  });
}
