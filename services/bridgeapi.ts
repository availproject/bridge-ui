import { appConfig } from "@/config/default";
import { AccountStorageProof, merkleProof } from "@/types/transaction";
import axios from "axios";
import jsonbigint from "json-bigint";
const JSONBigInt = jsonbigint({ useNativeBigInt: true });

interface EthHead {
  slot: number;
  timestamp: number;
  timestampDiff: number;
  blockNumber: number;
  blockHash: string;
}

export const getMerkleProof = async (blockhash: string, index: number) => {
  const response = await axios.get(
    `${appConfig.bridgeApiBaseUrl}/v1/eth/proof/${blockhash}`,
    {
      params: { index },
      transformResponse: [(data) => data],
    },
  );
  const proof: merkleProof = JSONBigInt.parse(response.data);

  return proof;
};

export async function fetchEthHead(): Promise<{
  data: EthHead;
}> {
  const response = await fetch(`${appConfig.bridgeApiBaseUrl}/v1/eth/head`);
  const ethHead: EthHead = await response.json();
  return { data: ethHead };
}

/** Last Avail block proven on Ethereum (VectorX range end). */
export async function fetchAvailProofHead(): Promise<number> {
  const response = await fetch(`${appConfig.bridgeApiBaseUrl}/v1/avl/head`);
  if (!response.ok) throw new Error(`avl/head responded ${response.status}`);
  const body: { data: { start: number; end: number } } = await response.json();
  return body.data.end;
}

export async function getAccountStorageProofs(
  blockhash: string,
  messageid: number,
) {
  const response = await fetch(
    `${appConfig.bridgeApiBaseUrl}/v1/avl/proof/${blockhash}/${messageid}`,
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch storage proof (${response.status})`);
  }
  return (await response.json()) as AccountStorageProof;
}

export async function fetchTokenPrice({
  coin,
  fiat,
}: {
  coin: string;
  fiat: string;
}): Promise<number> {
  const response = await fetch(
    `/api/getTokenPrice?coins=${coin}&fiats=${fiat}`,
  );
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `status: ${response.status}, message: ${
        errorData.error || "Unknown error"
      }`,
    );
  }
  const data = await response.json();
  return Number(data.price[coin][fiat]);
}
