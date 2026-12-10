import { readContract } from "@wagmi/core";
import { config } from "@/config/walletConfig";
import { appConfig } from "@/config/default";
import availTokenAbi from "@/constants/abis/availTokenAbi.json";
import { Chain } from "@/types/common";
import { ApiPromise } from "avail-js-sdk";
import { validAddress } from "@/utils/common";
import BigNumber from "bignumber.js";

const contractAddresses = {
  [Chain.ETH]: appConfig.contracts.ethereum.availToken,
  [Chain.BASE]: appConfig.contracts.base.availToken,
} as const;

const chainIds = {
  [Chain.ETH]: appConfig.networks.ethereum.id,
  [Chain.BASE]: appConfig.networks.base.id,
} as const;

const AVAIL_DECIMALS = 18;

/**
 * Spendable AVAIL balance as a full-precision decimal string (not atomic).
 * Formatting for display is left to the caller.
 */
export async function getTokenBalance(
  chain: Chain,
  address: string,
  api?: ApiPromise,
): Promise<string> {
  if (!validAddress(address, chain)) {
    throw new Error(`Invalid ${chain} address`);
  }

  if (chain === Chain.AVAIL) {
    if (!api) throw new Error("Avail API not connected");
    // avail-js-sdk does not ship augmented query types for system.account.
    const { data } = (await api.query.system.account(address)) as unknown as {
      data: { free: { toString(): string }; frozen: { toString(): string } };
    };
    return new BigNumber(data.free.toString())
      .minus(data.frozen.toString())
      .shiftedBy(-AVAIL_DECIMALS)
      .toFixed();
  }

  const balance = await readContract(config, {
    address: contractAddresses[chain] as `0x${string}`,
    abi: availTokenAbi,
    functionName: "balanceOf",
    args: [address],
    chainId: chainIds[chain],
  });
  return new BigNumber(String(balance)).shiftedBy(-AVAIL_DECIMALS).toFixed();
}
