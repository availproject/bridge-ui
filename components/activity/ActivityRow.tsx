"use client";

import { useState } from "react";
import BigNumber from "bignumber.js";
import { ArrowUpRight, ChevronDown, Copy } from "lucide-react";
import { ChainLogo } from "@/components/ui/chainLogo";
import { chainName } from "@/components/bridge/routes";
import { describeProofEta, useProofEta } from "@/hooks/common/useProofEta";
import { getRoute } from "@/components/bridge/routes";
import { wormholescanUrl } from "@/hooks/wormhole/helper";
import { useCommonStore } from "@/stores/common";
import { TransactionStatus } from "@/types/common";
import { ActivityTransaction } from "@/types/transaction";
import { getHref } from "@/utils/common";
import { shortAddress } from "@/utils/parsers";
import { cn } from "@/utils/tailwind";
import { ClaimButton } from "./ClaimButton";

type Tone = "progress" | "success" | "danger";

function describe(txn: ActivityTransaction): { label: string; tone: Tone } {
  if (txn.origin === "local") return { label: "Submitted", tone: "progress" };
  switch (txn.status) {
    case TransactionStatus.CLAIMED:
      return { label: "Completed", tone: "success" };
    case TransactionStatus.READY_TO_CLAIM:
      return { label: txn.claim ? "Claiming" : "Ready to claim", tone: "progress" };
    case TransactionStatus.ERROR:
    case TransactionStatus.FAILED:
      return { label: "Failed", tone: "danger" };
    default:
      return { label: "In progress", tone: "progress" };
  }
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function ActivityRow({ txn }: { txn: ActivityTransaction }) {
  const [open, setOpen] = useState(false);
  const showProgress = useCommonStore((s) => s.showProgress);
  const { label, tone } = describe(txn);
  const canClaim = txn.status === TransactionStatus.READY_TO_CLAIM && !txn.claim;
  const isDone = txn.status === TransactionStatus.CLAIMED;
  const amount = new BigNumber(txn.amount).shiftedBy(-18);
  const timestamp = txn.sourceTimestamp || txn.destinationTransactionTimestamp;
  const destinationHash = txn.destinationTransactionHash ?? txn.claim?.claimHash;
  const awaitingProof =
    getRoute(txn.sourceChain, txn.destinationChain)?.kind === "zk" &&
    txn.status !== TransactionStatus.READY_TO_CLAIM &&
    txn.status !== TransactionStatus.CLAIMED;
  // Only computed while the row is open; the heads query is shared anyway.
  const { eta, now } = useProofEta(
    awaitingProof && open
      ? {
          sourceChain: txn.sourceChain,
          sourceBlockNumber: txn.sourceBlockNumber,
          sourceTimestamp: txn.sourceTimestamp,
        }
      : undefined,
  );

  return (
    <li className="rounded-2xl bg-bridge-panel transition-colors hover:bg-bridge-panel/70">
      <div className="flex items-center gap-3 px-3 py-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="relative h-9 w-11 shrink-0">
            <ChainLogo chain={txn.sourceChain} size={28} className="absolute left-0 top-0" />
            <ChainLogo
              chain={txn.destinationChain}
              size={24}
              className="absolute bottom-0 right-0 ring-2 ring-bridge-panel"
            />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-sm text-white">
              {amount.toFormat(amount.lt(1) ? 4 : 2)} AVAIL
            </span>
            <span className="block truncate text-xs text-bridge-muted">
              {chainName(txn.sourceChain)} → {chainName(txn.destinationChain)}
              {timestamp ? ` · ${dateFormat.format(timestamp)}` : ""}
            </span>
          </span>
          <ChevronDown
            className={cn("h-4 w-4 shrink-0 text-bridge-muted transition-transform", open && "rotate-180")}
          />
        </button>
        {canClaim ? (
          <ClaimButton txn={txn} size="sm" />
        ) : (
          <StatusPill label={label} tone={tone} />
        )}
      </div>

      {open && (
        <div className="space-y-2 border-t border-white/5 px-4 py-3 text-xs">
          {awaitingProof && (
            <Detail label="Proof expected">{describeProofEta(eta, now)}</Detail>
          )}
          {txn.origin === "local" && (
            <p className="text-bridge-muted">
              Confirmed transfers appear in the indexer within a few minutes.
            </p>
          )}
          <Detail label="From">
            <CopyValue value={txn.depositorAddress} />
          </Detail>
          <Detail label="To">
            <CopyValue value={txn.receiverAddress} />
          </Detail>
          <Detail label={`${chainName(txn.sourceChain)} tx`}>
            <ExternalHash
              hash={txn.sourceTransactionHash}
              href={getHref(txn.sourceChain, txn.sourceTransactionHash)}
            />
          </Detail>
          {destinationHash && (
            <Detail label={`${chainName(txn.destinationChain)} tx`}>
              <ExternalHash
                hash={destinationHash}
                href={getHref(txn.destinationChain, destinationHash)}
              />
            </Detail>
          )}
          <div className="flex gap-3 pt-1">
            {!isDone && (
              <button
                type="button"
                onClick={() => showProgress(txn.sourceTransactionHash)}
                className="text-bridge-accent hover:underline"
              >
                Track progress
              </button>
            )}
            {txn.isWormhole && (
              <a
                href={wormholescanUrl(txn.sourceTransactionHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-bridge-accent hover:underline"
              >
                Wormholescan <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function StatusPill({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs",
        tone === "success" && "bg-bridge-success/10 text-bridge-success",
        tone === "danger" && "bg-red-500/10 text-red-400",
        tone === "progress" && "bg-bridge-accent/10 text-bridge-accent",
      )}
    >
      {tone === "progress" && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
      )}
      {label}
    </span>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-bridge-muted">{label}</span>
      <span className="min-w-0 text-right text-white/90">{children}</span>
    </div>
  );
}

function CopyValue({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 font-mono hover:text-white"
    >
      {copied ? "Copied" : shortAddress(value)}
      <Copy className="h-3 w-3 text-bridge-muted" />
    </button>
  );
}

function ExternalHash({ hash, href }: { hash: string; href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 font-mono text-bridge-accent hover:underline"
    >
      {shortAddress(hash)}
      <ArrowUpRight className="h-3 w-3" />
    </a>
  );
}
