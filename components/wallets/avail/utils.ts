import { getWalletBySource, Wallet, WalletAccount } from "@talismn/connect-wallets";
import { ApiPromise } from "avail-js-sdk";
import { getInjectorMetadata } from "@/services/pallet";
import { getConnectedApi } from "@/stores/api";
import { Logger } from "@/utils/logger";
import { showFailedMessage } from "@/utils/toasts";

interface MetadataCookie {
  wallet: string;
  updated: boolean;
}

/**
 * Pushes Avail's chain metadata to the wallet extension once per wallet, so
 * it can decode and display Avail transactions correctly.
 */
export async function updateMetadata({
  api,
  account,
  metadataCookie,
  selectedWallet,
  setCookie,
}: {
  api: ApiPromise | undefined;
  account: WalletAccount;
  metadataCookie: MetadataCookie | undefined;
  selectedWallet: Wallet;
  setCookie: (name: "metadataUpdated", value: MetadataCookie, options: object) => void;
}) {
  const injector = getWalletBySource(account.source);
  if (!injector || metadataCookie?.wallet === selectedWallet.title) return;

  try {
    const connectedApi = api?.isConnected ? api : await getConnectedApi();
    await injector.extension.metadata.provide(getInjectorMetadata(connectedApi));
    setCookie(
      "metadataUpdated",
      { wallet: selectedWallet.title, updated: true },
      { path: "/", sameSite: true },
    );
  } catch (error) {
    Logger.error(`AVAIL_METADATA_UPDATE_FAILED: ${error}`);
    showFailedMessage({ title: "Couldn't update wallet metadata. Transactions may fail." });
  }
}
