import axios from "axios";
import { appConfig } from "@/config/default";
import { Transaction } from "@/types/transaction";
import { Chain, TransactionStatus } from "@/types/common";
import { Logger } from "@/utils/logger";
import { fetchWormholeTransactions, IAddress } from "@/hooks/wormhole/helper";

const bridgeApi = axios.create({
  baseURL: appConfig.bridgeApiBaseUrl,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
  timeout: 15_000,
});

type BridgeApiStatus = "ClaimReady" | "Bridged" | "Pending" | (string & {});

interface BridgeApiTransaction {
  direction: "EthAvail" | "AvailEth";
  status: BridgeApiStatus;
  sourceTxHash: `0x${string}`;
  sender: string;
  receiver: string;
  amount: string;
  sourceBlockHash?: string;
  sourceBlockNumber?: number;
  sourceTxIndex?: number;
  messageId?: string | number;
  destinationBlockNumber?: number;
  destinationTxIndex?: number;
  timestamp?: number;
}

const BRIDGE_API_STATUS: Record<string, TransactionStatus> = {
  ClaimReady: TransactionStatus.READY_TO_CLAIM,
  Bridged: TransactionStatus.CLAIMED,
  Pending: TransactionStatus.PENDING,
};

function toTransaction(tx: BridgeApiTransaction): Transaction {
  const isEthToAvail = tx.direction === "EthAvail";
  return {
    sourceTransactionHash: tx.sourceTxHash,
    depositorAddress: tx.sender,
    receiverAddress: tx.receiver,
    sourceChain: isEthToAvail ? Chain.ETH : Chain.AVAIL,
    destinationChain: isEthToAvail ? Chain.AVAIL : Chain.ETH,
    status: BRIDGE_API_STATUS[tx.status] ?? TransactionStatus.PENDING,
    amount: tx.amount,
    sourceBlockHash: tx.sourceBlockHash,
    sourceBlockNumber: tx.sourceBlockNumber,
    sourceTransactionIndex: tx.sourceTxIndex,
    messageId: tx.messageId ? Number(tx.messageId) : undefined,
    destinationTransactionBlockNumber: tx.destinationBlockNumber,
    destinationTransactionIndex: tx.destinationTxIndex,
    sourceTimestamp: tx.timestamp ? tx.timestamp * 1000 : 0,
  };
}

async function fetchBridgeApiTransactions(
  ethAddress?: string,
  availAddress?: string,
): Promise<Transaction[]> {
  const params: Record<string, string> = {};
  if (ethAddress) params.ethAddress = ethAddress;
  if (availAddress) params.availAddress = availAddress;

  const { data } = await bridgeApi.get<BridgeApiTransaction[]>(
    "/v1/transactions",
    { params },
  );
  return (data ?? []).map(toTransaction);
}

/**
 * Fetches every source in parallel and returns once all have settled, so the
 * list renders in one go instead of flickering as sources arrive. Each source
 * has its own timeout, so a slow one can delay the list by at most ~15s.
 *
 * Throws only when every source failed, so TanStack Query keeps the last good
 * data instead of replacing it with an empty list.
 */
export async function getAllTransactions({
  ethAddress,
  availAddress,
}: {
  ethAddress?: string;
  availAddress?: string;
}): Promise<Transaction[]> {
  if (!ethAddress && !availAddress) return [];

  const sources: Promise<Transaction[]>[] = [
    fetchBridgeApiTransactions(ethAddress, availAddress),
  ];
  if (ethAddress) {
    sources.push(fetchWormholeTransactions(ethAddress as IAddress));
  }

  const results = await Promise.allSettled(sources);
  const fulfilled: Transaction[][] = [];
  for (const result of results) {
    if (result.status === "fulfilled") {
      fulfilled.push(result.value);
    } else {
      Logger.error(`TRANSACTIONS_SOURCE_FAILED: ${result.reason}`);
    }
  }
  if (fulfilled.length === 0) {
    throw new Error("Failed to fetch transactions");
  }

  const seen = new Set<string>();
  return fulfilled.flat().filter((txn) => {
    const key = txn.sourceTransactionHash.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
