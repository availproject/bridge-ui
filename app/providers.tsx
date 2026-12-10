"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { ConnectKitProvider } from "connectkit";
import { MetaMaskProvider } from "@/hooks/metamask";
import { config } from "@/config/walletConfig";
import { useApi } from "@/stores/api";
import { useTransfersStore } from "@/stores/transfers";
import { ErrorDialog } from "@/components/common/error";
import { ConnectWalletsDialog } from "@/components/wallets/ConnectWalletsDialog";
import { useRestoreAvailWallet } from "@/hooks/common/useRestoreAvailWallet";

/** ConnectKit (EVM wallet modal) themed to match the bridge. */
const connectKitTheme = {
  "--ck-font-family": "var(--font-sans), system-ui, sans-serif",
  "--ck-border-radius": "16px",
  "--ck-overlay-background": "rgba(0, 0, 0, 0.7)",
  "--ck-body-background": "#0B0C0F",
  "--ck-body-background-secondary": "#101216",
  "--ck-body-background-tertiary": "#181B21",
  "--ck-body-color": "#FFFFFF",
  "--ck-body-color-muted": "#7D838D",
  "--ck-body-divider": "#1E2229",
  "--ck-primary-button-background": "#101216",
  "--ck-primary-button-hover-background": "#181B21",
  "--ck-primary-button-color": "#FFFFFF",
  "--ck-primary-button-border-radius": "12px",
  "--ck-accent-color": "#3FB5F8",
  "--ck-accent-text-color": "#031520",
  "--ck-focus-color": "#3FB5F8",
  "--ck-modal-box-shadow": "0 0 0 1px #1E2229",
};

/** Needs MetaMaskProvider (snap state), so it lives inside the tree. */
function AvailWalletRestore() {
  useRestoreAvailWallet();
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { refetchOnWindowFocus: false } },
      }),
  );

  useEffect(() => {
    useApi.getState().ensureConnection();
    // Locally tracked transfers live in localStorage; load them after mount
    // so the server render and the first client render match.
    useTransfersStore.persist.rehydrate();
  }, []);

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <ConnectKitProvider theme="midnight" customTheme={connectKitTheme}>
          <MetaMaskProvider>
            {children}
            <AvailWalletRestore />
            <ConnectWalletsDialog />
            <ErrorDialog />
          </MetaMaskProvider>
        </ConnectKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
