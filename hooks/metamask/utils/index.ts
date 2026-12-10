

import type { ApiPromise } from 'avail-js-sdk';
import type { Result } from 'neverthrow';
import { err, ok } from 'neverthrow';
import type { DispatchError, EventRecord } from '@polkadot/types/interfaces';

export * from './metamask';
export * from './snap';
export * from './localStorage';
export * from './button';


type TransactionStatus = {
  blockhash: string;
  status: 'success' | 'failed';
  errorInfo?: string;
};

/**
 * Watches new (or finalized) heads until the extrinsic `txHash` shows up and
 * reports whether it succeeded. Unsubscribes as soon as it settles.
 */
export function checkTransactionStatus(
  api: ApiPromise,
  txHash: string,
  type: 'subscribeNewHeads' | 'subscribeFinalizedHeads' = 'subscribeNewHeads',
): Promise<Result<TransactionStatus, Error>> {
  return new Promise((resolve, reject) => {
    let unsubscribe: (() => void) | undefined;
    let settled = false;
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      unsubscribe?.();
      fn();
    };

    api.rpc.chain[type](async (header) => {
      if (settled) return;
      const blockHash = header.hash;
      const signedBlock = await api.rpc.chain.getBlock(blockHash);
      const index = signedBlock.block.extrinsics.findIndex(
        (extrinsic) => extrinsic.hash.toHex() === txHash,
      );
      if (index === -1) return;

      const events = (await api.query.system.events.at(
        blockHash,
      )) as unknown as EventRecord[];
      const outcome = events.find(
        ({ phase, event }) =>
          phase.isApplyExtrinsic &&
          phase.asApplyExtrinsic.eq(index) &&
          (api.events.system.ExtrinsicFailed.is(event) ||
            api.events.system.ExtrinsicSuccess.is(event)),
      );

      if (!outcome) {
        settle(() => resolve(err(new Error('Transaction event not found'))));
        return;
      }
      if (api.events.system.ExtrinsicFailed.is(outcome.event)) {
        const dispatchError = outcome.event.data[0] as DispatchError;
        const reason = dispatchError.isModule
          ? (() => {
              const { section, name } = api.registry.findMetaError(dispatchError.asModule);
              return `${section}.${name}`;
            })()
          : dispatchError.toString();
        settle(() => reject(new Error(`Transaction failed with error: ${reason}`)));
        return;
      }
      settle(() => resolve(ok({ blockhash: blockHash.toHex(), status: 'success' })));
    })
      .then((unsub) => {
        unsubscribe = unsub;
        if (settled) unsub();
      })
      .catch((error: unknown) =>
        settle(() =>
          reject(error instanceof Error ? error : new Error('Subscription error')),
        ),
      );
  });
}
