import { isNumber } from "@polkadot/util";
import type { SubmittableExtrinsic } from "@polkadot/api/types";
import type { ISubmittableResult, Signer } from "@polkadot/types/types";
import { ApiPromise, types, signedExtensions } from "avail-js-sdk";
import { getWalletBySource, WalletAccount } from "@talismn/connect-wallets";
import { executeParams, sendMessageParams } from "@/types/transaction";
import { Logger } from "@/utils/logger";

interface AvailSignerOptions {
  app_id: number;
  signer?: Signer;
}

export interface ExtrinsicResult {
  status: "success";
  blockhash: string;
  txHash: string;
}

/** Chain metadata the wallet extension needs to decode Avail transactions. */
export const getInjectorMetadata = (api: ApiPromise) => ({
  chain: api.runtimeChain.toString(),
  specVersion: api.runtimeVersion.specVersion.toNumber(),
  tokenDecimals: api.registry.chainDecimals[0] || 18,
  tokenSymbol: api.registry.chainTokens[0] || "AVAIL",
  genesisHash: api.genesisHash.toHex(),
  ss58Format: isNumber(api.registry.chainSS58) ? api.registry.chainSS58 : 0,
  chainType: "substrate" as const,
  icon: "substrate",
  types: types as unknown as Record<string, string>,
  userExtensions: signedExtensions,
});

function describeDispatchError(
  api: ApiPromise,
  dispatchError: NonNullable<ISubmittableResult["dispatchError"]>,
) {
  if (dispatchError.isModule) {
    const { section, name } = api.registry.findMetaError(dispatchError.asModule);
    return `${section}.${name}`;
  }
  return dispatchError.toString();
}

/**
 * Signs with the account's wallet and resolves once the extrinsic is in a
 * block. Always settles: rejects on dispatch errors, dropped/invalid
 * extrinsics and wallet rejections, and always unsubscribes.
 */
function signAndWatch(
  api: ApiPromise,
  tx: SubmittableExtrinsic<"promise">,
  account: WalletAccount,
): Promise<ExtrinsicResult> {
  const injector = getWalletBySource(account.source);
  const options: AvailSignerOptions = { signer: injector?.signer, app_id: 0 };

  return new Promise((resolve, reject) => {
    let unsubscribe: (() => void) | undefined;
    let settled = false;
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      unsubscribe?.();
      fn();
    };

    tx.signAndSend(account.address, options, (result: ISubmittableResult) => {
      const { status, dispatchError, txHash } = result;
      if (status.isInBlock || status.isFinalized) {
        const blockhash = (status.isInBlock ? status.asInBlock : status.asFinalized).toString();
        if (dispatchError) {
          const reason = describeDispatchError(api, dispatchError);
          Logger.error(`EXTRINSIC_FAILED ${txHash} ${reason}`);
          settle(() => reject(new Error(`Transaction failed: ${reason}`)));
          return;
        }
        Logger.info(`EXTRINSIC_IN_BLOCK ${txHash} ${blockhash}`);
        settle(() => resolve({ status: "success", blockhash, txHash: txHash.toString() }));
      } else if (status.isDropped || status.isInvalid || status.isUsurped) {
        settle(() => reject(new Error(`Transaction ${status.type.toLowerCase()}`)));
      }
    })
      .then((unsub) => {
        unsubscribe = unsub;
        if (settled) unsub();
      })
      .catch((error: unknown) =>
        settle(() => reject(error instanceof Error ? error : new Error(String(error)))),
      );
  });
}

/** Starts an AVAIL -> ETH transfer. */
export function sendMessage(
  props: sendMessageParams,
  account: WalletAccount,
  api: ApiPromise,
) {
  return signAndWatch(
    api,
    api.tx.vector.sendMessage(props.message, props.to, props.domain),
    account,
  );
}

/** Claims an ETH -> AVAIL transfer on Avail. */
export function executeTransaction(
  props: executeParams,
  account: WalletAccount,
  api: ApiPromise,
) {
  return signAndWatch(
    api,
    api.tx.vector.execute(
      props.slot,
      props.addrMessage,
      props.accountProof,
      props.storageProof,
    ),
    account,
  );
}
