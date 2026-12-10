import { ApiPromise, disconnect, initialize, isValidAddress } from "avail-js-sdk";
import { decodeAddress } from "@polkadot/util-crypto";
import { u8aToHex } from "@polkadot/util";
import { isAddress } from "viem";
import { substrateConfig } from "@/config/walletConfig";
import { Chain } from "@/types/common";

export const decimal_points = 2;

export const nini = (sec: number) =>
  new Promise((resolve) => setTimeout(resolve, sec * 1000));

export function validAddress(address: string, chain: Chain) {
  return chain === Chain.AVAIL ? isValidAddress(address) : isAddress(address);
}

export function getHref(chain: Chain, hash: string, isBlockHash?: boolean) {
  switch (chain) {
    case Chain.AVAIL:
      return isBlockHash
        ? `${process.env.NEXT_PUBLIC_SUBSCAN_URL}/block/${hash}`
        : `${process.env.NEXT_PUBLIC_SUBSCAN_URL}/extrinsic/${hash}`;
    case Chain.ETH:
      return `${process.env.NEXT_PUBLIC_ETH_EXPLORER_URL}/tx/${hash}`;
    case Chain.BASE:
      return `${process.env.NEXT_PUBLIC_BASE_EXPLORER_URL}/tx/${hash}`;
    default:
      throw new Error(`Unsupported chain: ${chain}`);
  }
}

export const getRpcUrl = (chain: Chain) => {
  switch (chain) {
    case Chain.ETH:
      return process.env.NEXT_PUBLIC_ETH_RPC_URL;
    case Chain.BASE:
      return process.env.NEXT_PUBLIC_BASE_RPC_URL;
    default:
      throw new Error(`Unsupported chain: ${chain}`);
  }
};

export const initApi = async (retries = 3): Promise<ApiPromise> => {
  try {
    return await initialize(substrateConfig.endpoint);
  } catch (error) {
    await disconnect();
    if (retries <= 0) throw new Error(`RPC_INITIALIZE_ERROR: ${error}`);
    await nini(2);
    return initApi(retries - 1);
  }
};

/** 32-byte hex public key of an SS58 Avail address. */
export const substrateAddressToPublicKey = (address: string) =>
  u8aToHex(decodeAddress(address));
