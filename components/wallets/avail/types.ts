import { Wallet, WalletAccount } from "@talismn/connect-wallets";

export interface WalletSelectionProps {
  supportedWallets: Wallet[];
  onWalletSelect: (wallet: Wallet) => void;
}

export interface AccountSelectionProps {
  selectedWallet: Wallet | null;
  enabledAccounts: WalletAccount[];
  onAccountSelect: (account: WalletAccount) => void;
}


export interface ExtendedWalletAccount extends WalletAccount {
    type?: string;
}