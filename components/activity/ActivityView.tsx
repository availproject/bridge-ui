"use client";

import { useState } from "react";
import { Inbox, Loader2, RotateCw, WifiOff } from "lucide-react";
import { CardHeader } from "@/components/bridge/CardHeader";
import { Panel, PrimaryButton, SecondaryButton } from "@/components/bridge/primitives";
import { useBridgeWallets } from "@/hooks/common/useBridgeWallets";
import useTransactions from "@/hooks/useTransactions";
import { useCommonStore } from "@/stores/common";
import { Chain } from "@/types/common";
import { ActivityRow } from "./ActivityRow";

const PAGE_SIZE = 10;

export function ActivityView() {
  const setView = useCommonStore((s) => s.setView);
  const { evmAddress, availAddress, connect } = useBridgeWallets();
  const { transactions, isLoading, isFetching, isError, refetch } = useTransactions();
  const [visible, setVisible] = useState(PAGE_SIZE);
  const hasWallet = Boolean(evmAddress || availAddress);

  const refreshButton = hasWallet && (
    <button
      type="button"
      onClick={() => refetch()}
      disabled={isFetching}
      aria-label="Refresh activity"
      className="rounded-lg p-2 text-bridge-muted transition-colors hover:bg-white/5 hover:text-white disabled:hover:bg-transparent"
    >
      {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
    </button>
  );

  let body: React.ReactNode;
  if (!hasWallet) {
    body = (
      <EmptyState
        icon={<Inbox className="h-5 w-5" />}
        title="Connect a wallet"
        text="Your transfers between Avail, Ethereum and Base show up here."
      >
        <div className="mt-4 flex w-full gap-2">
          <SecondaryButton className="bg-bridge-pill hover:bg-bridge-border" onClick={() => connect(Chain.ETH)}>
            EVM wallet
          </SecondaryButton>
          <SecondaryButton className="bg-bridge-pill hover:bg-bridge-border" onClick={() => connect(Chain.AVAIL)}>
            Avail wallet
          </SecondaryButton>
        </div>
      </EmptyState>
    );
  } else if (isLoading) {
    body = (
      <ul className="space-y-1.5" aria-busy>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="flex h-[60px] items-center gap-3 rounded-2xl bg-bridge-panel px-3">
            <span className="h-8 w-10 animate-pulse rounded-full bg-white/5" />
            <span className="flex-1 space-y-2">
              <span className="block h-3 w-24 animate-pulse rounded bg-white/5" />
              <span className="block h-2.5 w-36 animate-pulse rounded bg-white/5" />
            </span>
            <span className="h-6 w-20 animate-pulse rounded-full bg-white/5" />
          </li>
        ))}
      </ul>
    );
  } else if (isError) {
    body = (
      <EmptyState
        icon={<WifiOff className="h-5 w-5" />}
        title="Couldn't load activity"
        text="The indexer didn't respond. Your funds are not affected."
      >
        <PrimaryButton className="mt-4 h-11" onClick={() => refetch()}>
          Try again
        </PrimaryButton>
      </EmptyState>
    );
  } else if (transactions.length === 0) {
    body = (
      <EmptyState
        icon={<Inbox className="h-5 w-5" />}
        title="No transfers yet"
        text="Transfers from your connected wallets will appear here."
      >
        <PrimaryButton className="mt-4 h-11" onClick={() => setView("bridge")}>
          Start a transfer
        </PrimaryButton>
      </EmptyState>
    );
  } else {
    body = (
      <>
        <ul className="max-h-[min(560px,70vh)] space-y-1.5 overflow-y-auto overscroll-contain">
          {transactions.slice(0, visible).map((txn) => (
            <ActivityRow key={txn.sourceTransactionHash} txn={txn} />
          ))}
        </ul>
        {transactions.length > visible && (
          <SecondaryButton className="mt-2 h-10 bg-bridge-pill hover:bg-bridge-border" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
            Show more
          </SecondaryButton>
        )}
      </>
    );
  }

  return (
    <>
      <CardHeader title="Activity" onBack={() => setView("bridge")} action={refreshButton} />
      {body}
      {hasWallet && (
        <p className="px-2 pt-3 text-xs leading-relaxed text-bridge-muted">
          Showing transfers for your connected wallets. New transfers appear
          instantly; their status syncs from the indexer every 20 seconds.
        </p>
      )}
    </>
  );
}

function EmptyState({
  icon,
  title,
  text,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <Panel className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 text-bridge-muted">
        {icon}
      </span>
      <p className="mt-3 font-medium text-white">{title}</p>
      <p className="mt-1 max-w-[260px] text-sm text-bridge-muted">{text}</p>
      {children}
    </Panel>
  );
}
