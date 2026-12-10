import { Chain as IChain, TransactionStatus } from "@/types/common";
import { Transaction } from "@/types/transaction";
import { Chain } from "@wormhole-foundation/sdk";
import { Ntt } from "@wormhole-foundation/sdk-definitions-ntt";
import "@wormhole-foundation/sdk-evm-ntt";
import { NttExecutorRoute, NttRoute } from "@wormhole-foundation/sdk-route-ntt";
import { appConfig } from "@/config/default";
import BigNumber from "bignumber.js";
import { WormholeTransaction } from "./types";

export type NttContracts = {
  [key in Chain]?: Ntt.Contracts;
};

const removeSpaces = (str: string) => str.replace(/\s+/g, '');

export const NTT_CONTRACTS: NttContracts = {
  [removeSpaces(appConfig.networks.ethereum.name)]: {
    manager: appConfig.contracts.ethereum.manager,
    token:  appConfig.contracts.ethereum.availToken,
    transceiver: {
      wormhole: appConfig.contracts.ethereum.transceiver.wormhole
    },
  },
  [removeSpaces(appConfig.networks.base.name)]: {
    manager: appConfig.contracts.base.manager,
    token: appConfig.contracts.base.availToken,
    transceiver: {
      wormhole: appConfig.contracts.base.transceiver.wormhole
    },
  },
};

export function convertToExecutorConfig(nttContracts: NttContracts): NttExecutorRoute.Config {
  const tokenName = "AVAIL";
  const tokens = Object.entries(nttContracts)
    .filter(([, contracts]) => contracts !== undefined)
    .map(([chain, contracts]) => {
      const executorToken: NttRoute.TokenConfig = {
        chain: chain as Chain,
        token: contracts!.token,
        manager: contracts!.manager,
        transceiver: Object.entries(contracts!.transceiver).map(([type, address]) => ({
          type: type as NttRoute.TransceiverType,
          address: address as string,
        })),
      };
      if (contracts!.quoter) {
        (executorToken as NttRoute.TokenConfig & { quoter?: string }).quoter = contracts!.quoter;
      }
      return executorToken;
    });

  return {
    ntt: {
      tokens: {
        [tokenName]: tokens
      }
    }
  };
}

export function capitalizeFirstLetter(val: string) {
  return String(val).charAt(0).toUpperCase() + String(val).slice(1);
}

export type IAddress = `0x${string}`;

// Wormhole chain IDs. Mainnet: Ethereum = 2, Base = 30.
// Testnet: Sepolia = 10002, Base Sepolia = 10004.
const SUPPORTED_CHAINS =
  appConfig.config === "mainnet"
    ? { ETH: 2, BASE: 30 }
    : { ETH: 10002, BASE: 10004 };

  const mapChainIdToEnum = (chainId: number): IChain => {
    switch(chainId) {
      case SUPPORTED_CHAINS.ETH:
        return IChain.ETH;
      case SUPPORTED_CHAINS.BASE:
        return IChain.BASE;
      default:
        return IChain.ETH;
    }
  };

const WORMHOLESCAN_API =
  appConfig.config === "mainnet"
    ? "https://api.wormholescan.io"
    : "https://api.testnet.wormholescan.io";

const withHexPrefix = (hash: string) =>
  hash.startsWith("0x") ? hash : `0x${hash}`;

export async function fetchWormholeTransactions(
  address: IAddress,
): Promise<Transaction[]> {
  const response = await fetch(
    `${WORMHOLESCAN_API}/api/v1/operations?address=${address}&page=0&pageSize=50&sortOrder=DESC`,
    { signal: AbortSignal.timeout(15_000) },
  );
  if (!response.ok) {
    throw new Error(`Wormholescan responded ${response.status}`);
  }
  const data: { operations?: WormholeTransaction[] } = await response.json();

  return (data.operations ?? [])
    .filter((tx) => {
      const sourceChainId = tx.sourceChain?.chainId;
      const destChainId = tx.content?.standarizedProperties?.toChain;
      const isSupportedRoute =
        (sourceChainId === SUPPORTED_CHAINS.ETH &&
          destChainId === SUPPORTED_CHAINS.BASE) ||
        (sourceChainId === SUPPORTED_CHAINS.BASE &&
          destChainId === SUPPORTED_CHAINS.ETH);
      // Skip non-NTT operations on the same route instead of crashing on them.
      return (
        isSupportedRoute &&
        Boolean(tx.content.payload?.parsedPayload?.nttMessage?.trimmedAmount)
      );
    })
    .map((tx): Transaction => {
      const { amount, decimals } =
        tx.content.payload.parsedPayload.nttMessage.trimmedAmount;
      return {
        isWormhole: true,
        status: tx.targetChain
          ? TransactionStatus.CLAIMED
          : TransactionStatus.BRIDGED,
        sourceChain: mapChainIdToEnum(tx.sourceChain.chainId),
        destinationChain: mapChainIdToEnum(
          tx.content.standarizedProperties.toChain,
        ),
        amount: new BigNumber(amount)
          .shiftedBy(18 - Number(decimals))
          .toFixed(0),
        depositorAddress: tx.content.standarizedProperties.fromAddress,
        receiverAddress: tx.content.standarizedProperties.toAddress,
        sourceTransactionHash: withHexPrefix(
          tx.sourceChain.transaction.txHash,
        ) as `0x${string}`,
        sourceTimestamp: new Date(tx.sourceChain.timestamp).getTime(),
        destinationTransactionHash: tx.targetChain
          ? withHexPrefix(tx.targetChain.transaction.txHash)
          : undefined,
        destinationTransactionTimestamp: tx.targetChain
          ? new Date(tx.targetChain.timestamp).getTime()
          : undefined,
      };
    });
}

/** Wormholescan page for a source transaction. */
export const wormholescanUrl = (txHash: string) =>
  `https://wormholescan.io/#/tx/${txHash}?network=${
    appConfig.config === "mainnet" ? "Mainnet" : "Testnet"
  }`;
