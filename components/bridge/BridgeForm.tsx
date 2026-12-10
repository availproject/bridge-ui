"use client";

import { useState } from "react";
import BigNumber from "bignumber.js";
import { ArrowUpDown, ChevronDown, Clock, History, Pencil, Wallet, X } from "lucide-react";
import { ChainLogo } from "@/components/ui/chainLogo";
import { useCommonStore } from "@/stores/common";
import { useBalanceQuery } from "@/hooks/queries/useBalanceQuery";
import { useTokenPriceQuery } from "@/hooks/queries/useTokenPriceQuery";
import { useBridgeWallets, useRecipient } from "@/hooks/common/useBridgeWallets";
import { useBridgeFormState } from "@/hooks/common/useBridgeFormState";
import useTransactions from "@/hooks/useTransactions";
import { Chain } from "@/types/common";
import { shortAddress } from "@/utils/parsers";
import { cn } from "@/utils/tailwind";
import { CardHeader } from "./CardHeader";
import { PrimaryButton } from "./primitives";
import { ChainSelectDialog } from "./ChainSelectDialog";
import { RecipientDialog } from "./RecipientDialog";
import { AMOUNT_DECIMALS, chainName, getMaxAmount, getRoute } from "./routes";

const AMOUNT_PATTERN = new RegExp(`^\\d*\\.?\\d{0,${AMOUNT_DECIMALS}}$`);

const formatUsd = (value: BigNumber) =>
  `$${value.isFinite() && value.gt(0) ? value.toFormat(2) : "0.00"}`;

const formatBalance = (value?: string) =>
  value ? new BigNumber(value).toFormat(2, BigNumber.ROUND_DOWN) : "–";

const halfOf = (value: string) =>
  new BigNumber(value).div(2).decimalPlaces(AMOUNT_DECIMALS, BigNumber.ROUND_DOWN).toFixed();

export function BridgeForm() {
  const { fromChain, toChain, fromAmount, setFromAmount, swapChains, setView, setCustomRecipient } =
    useCommonStore();
  const { addressFor, connect, disconnect } = useBridgeWallets();
  const { recipient, isCustom } = useRecipient();
  const sender = addressFor(fromChain);
  const balance = useBalanceQuery(fromChain, sender);
  const price = useTokenPriceQuery().data ?? 0;
  const form = useBridgeFormState();
  const route = getRoute(fromChain, toChain);

  const [chainDialog, setChainDialog] = useState<"from" | "to" | null>(null);
  const [recipientOpen, setRecipientOpen] = useState(false);

  const amount = new BigNumber(fromAmount || 0);

  const onPrimary = () => {
    if (form.action.kind === "connect") connect(form.action.chain);
    if (form.action.kind === "review") setView("review");
  };

  return (
    <>
      <CardHeader title="Bridge" action={<ActivityButton />} />

      <div className="flex flex-col gap-2">
        {/* Source */}
        <section className="rounded-2xl border border-bridge-border bg-bridge-panel">
          <SideHeader
            label="From"
            chain={fromChain}
            onPickChain={() => setChainDialog("from")}
            address={sender}
            onConnect={() => connect(fromChain)}
            onDisconnect={() => disconnect(fromChain)}
          />
          <div className="border-t border-bridge-border px-4 pb-3.5 pt-3">
            <div className="flex items-center gap-3">
              <input
                aria-label="Amount to bridge"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={fromAmount}
                onChange={(e) => {
                  const next = e.target.value.replace(",", ".");
                  if (AMOUNT_PATTERN.test(next)) setFromAmount(next);
                }}
                className="min-w-0 flex-1 bg-transparent text-[34px] font-medium leading-none text-white outline-none placeholder:text-white/25"
              />
              <span className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-bridge-pill pl-1.5 pr-4 text-lg text-white">
                <ChainLogo chain={Chain.AVAIL} size={26} />
                AVAIL
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-sm text-bridge-muted">
              <span>{formatUsd(amount.times(price))}</span>
              {sender && (
                <span className="flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5" />
                  <span className={cn("tabular-nums", balance.isPending && "animate-pulse")}>
                    {balance.isError ? "unavailable" : formatBalance(balance.data)}
                  </span>
                  {balance.data && (
                    <>
                      <span aria-hidden>·</span>
                      <button
                        type="button"
                        onClick={() => setFromAmount(halfOf(getMaxAmount(balance.data!, fromChain)))}
                        className="text-bridge-accent hover:text-white"
                      >
                        50%
                      </button>
                      <button
                        type="button"
                        onClick={() => setFromAmount(getMaxAmount(balance.data!, fromChain))}
                        className="text-bridge-accent hover:text-white"
                      >
                        Max
                      </button>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Sits on the gap between the two blocks, whatever their heights. */}
        <div className="relative z-10 -my-[22px] flex justify-center">
          <button
            type="button"
            onClick={swapChains}
            aria-label="Swap source and destination"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-bridge-border bg-bridge-card text-bridge-muted transition-colors hover:text-white"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>

        {/* Destination */}
        <section className="rounded-2xl border border-bridge-border bg-bridge-panel">
          <SideHeader
            label="To"
            chain={toChain}
            onPickChain={() => setChainDialog("to")}
            address={recipient}
            isCustom={isCustom}
            onEdit={() => setRecipientOpen(true)}
            onConnect={() => connect(toChain)}
            onDisconnect={() =>
              isCustom ? setCustomRecipient(undefined) : disconnect(toChain)
            }
          />
        </section>
      </div>

      {route && (
        <dl className="mt-2 rounded-2xl border border-bridge-border text-sm">
          <div className="flex items-center justify-between px-4 py-2.5">
            <dt className="text-bridge-muted">Route</dt>
            <dd className="rounded-full bg-bridge-pill px-2.5 py-0.5 text-xs text-white/80">
              {route.via}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 whitespace-nowrap border-t border-bridge-border px-4 py-2.5 text-xs sm:text-sm">
            <dt className="text-bridge-muted">
              Receive{" "}
              <span className="tabular-nums text-bridge-accent">
                {amount.gt(0) ? amount.toFormat() : "0"} AVAIL
              </span>
            </dt>
            <dd className="flex items-center gap-1.5 text-bridge-muted">
              <Clock className="h-3.5 w-3.5" />
              <span className="text-white/80">{route.eta}</span>
              <span aria-hidden>·</span>
              {route.claim === "manual" ? "Manual claim" : "Auto"}
            </dd>
          </div>
        </dl>
      )}

      <PrimaryButton className="mt-3" disabled={form.isDisabled} onClick={onPrimary}>
        {form.label}
      </PrimaryButton>

      <ChainSelectDialog
        side={chainDialog ?? "from"}
        open={chainDialog !== null}
        onOpenChange={(open) => !open && setChainDialog(null)}
      />
      <RecipientDialog open={recipientOpen} onOpenChange={setRecipientOpen} />
    </>
  );
}

/** "From / Avail ▾" with the wallet for that side on the right. */
function SideHeader({
  label,
  chain,
  onPickChain,
  address,
  isCustom,
  onEdit,
  onConnect,
  onDisconnect,
}: {
  label: string;
  chain: Chain;
  onPickChain: () => void;
  address?: string;
  isCustom?: boolean;
  onEdit?: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <button
        type="button"
        onClick={onPickChain}
        className="group flex min-w-0 items-center gap-3 text-left"
      >
        <ChainLogo chain={chain} size={36} />
        <span className="min-w-0">
          <span className="block text-sm text-bridge-muted">{label}</span>
          <span className="flex items-center gap-1 font-medium text-white">
            {chainName(chain)}
            <ChevronDown className="h-4 w-4 text-bridge-muted transition-colors group-hover:text-white" />
          </span>
        </span>
      </button>

      {address ? (
        <span className="flex items-center gap-1 text-sm text-bridge-muted">
          {isCustom && <span className="text-xs">to</span>}
          <button
            type="button"
            onClick={onEdit}
            disabled={!onEdit}
            className="flex items-center gap-1 font-mono transition-colors enabled:hover:text-white"
          >
            {shortAddress(address, 4, 4)}
            {onEdit && <Pencil className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={onDisconnect}
            aria-label={isCustom ? "Clear recipient" : `Disconnect ${chainName(chain)} wallet`}
            className="rounded p-0.5 transition-colors hover:text-red-400"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </span>
      ) : (
        <span className="flex items-center gap-3 text-sm">
          {onEdit && (
            <button type="button" onClick={onEdit} className="text-bridge-muted hover:text-white">
              Paste address
            </button>
          )}
          <button type="button" onClick={onConnect} className="font-medium text-bridge-accent hover:text-white">
            Connect
          </button>
        </span>
      )}
    </div>
  );
}

function ActivityButton() {
  const setView = useCommonStore((s) => s.setView);
  const { readyToClaimCount, inProgressCount } = useTransactions();

  return (
    <button
      type="button"
      onClick={() => setView("activity")}
      aria-label="Activity"
      className="relative flex h-9 items-center gap-2 rounded-xl border border-bridge-border px-3 text-sm text-bridge-muted transition-colors hover:text-white"
    >
      <History className="h-4 w-4" />
      <span>Activity</span>
      {readyToClaimCount > 0 ? (
        <span className="rounded-full bg-bridge-accent px-1.5 text-[11px] font-medium leading-5 text-bridge-accent-fg">
          {readyToClaimCount}
        </span>
      ) : inProgressCount > 0 ? (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-bridge-accent" />
      ) : null}
    </button>
  );
}
