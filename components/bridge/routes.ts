import { Chain } from "@/types/common";
import BigNumber from "bignumber.js";

/** AVAIL kept back for fees when bridging out of Avail with MAX. */
export const AVAIL_FEE_RESERVE = 0.25;
const EVM_FEE_RESERVE = 0.01;
export const AMOUNT_DECIMALS = 5;

export interface BridgeRoute {
  kind: "zk" | "wormhole";
  /** Manual routes need a claim transaction on the destination chain. */
  claim: "manual" | "auto";
  eta: string;
  via: string;
}

/**
 * Supported routes. Avail <-> Base (liquidity bridge) is intentionally not
 * offered anymore.
 */
export function getRoute(from: Chain, to: Chain): BridgeRoute | null {
  if (from === Chain.AVAIL && to === Chain.ETH) {
    return { kind: "zk", claim: "manual", eta: "up to ~2 hours", via: "Avail Bridge" };
  }
  if (from === Chain.ETH && to === Chain.AVAIL) {
    // Hourly light-client updates + ~15 min Ethereum finality.
    return { kind: "zk", claim: "manual", eta: "up to ~1h 15m", via: "Avail Bridge" };
  }
  if (
    (from === Chain.ETH && to === Chain.BASE) ||
    (from === Chain.BASE && to === Chain.ETH)
  ) {
    return { kind: "wormhole", claim: "auto", eta: "~20 minutes", via: "Wormhole" };
  }
  return null;
}

export const isChainPairAllowed = (from: Chain, to: Chain) =>
  getRoute(from, to) !== null;

export const getMaxAmount = (balance: string, fromChain: Chain) => {
  const reserve = fromChain === Chain.AVAIL ? AVAIL_FEE_RESERVE : EVM_FEE_RESERVE;
  const max = BigNumber(balance).minus(reserve);
  return max.gt(0) ? max.decimalPlaces(AMOUNT_DECIMALS, BigNumber.ROUND_DOWN).toFixed() : "0";
};

export const chainName = (chain: Chain) =>
  ({ [Chain.AVAIL]: "Avail", [Chain.ETH]: "Ethereum", [Chain.BASE]: "Base" })[chain];
