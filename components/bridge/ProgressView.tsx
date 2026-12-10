"use client";

import BigNumber from "bignumber.js";
import { ArrowUpRight, Check, Loader2, X } from "lucide-react";
import { ChainLogo } from "@/components/ui/chainLogo";
import { ClaimButton } from "@/components/activity/ClaimButton";
import { describeProofEta, useProofEta } from "@/hooks/common/useProofEta";
import {
  SourceTxRevertedError,
  useSourceConfirmationQuery,
} from "@/hooks/queries/useSourceConfirmationQuery";
import useTransactions from "@/hooks/useTransactions";
import { useCommonStore } from "@/stores/common";
import { useTransfersStore } from "@/stores/transfers";
import { Chain, TransactionStatus } from "@/types/common";
import { getHref } from "@/utils/common";
import { wormholescanUrl } from "@/hooks/wormhole/helper";
import { cn } from "@/utils/tailwind";
import { CardHeader } from "./CardHeader";
import { Panel, PrimaryButton, SecondaryButton } from "./primitives";
import { chainName, getRoute } from "./routes";

type StepState = "done" | "active" | "waiting" | "failed";

interface Step {
  title: string;
  detail?: React.ReactNode;
  state: StepState;
}

export function ProgressView() {
  const { progressHash, setView } = useCommonStore();
  const local = useTransfersStore((s) =>
    progressHash ? s.transfers[progressHash.toLowerCase()] : undefined,
  );
  const { transactions } = useTransactions();
  const txn = transactions.find(
    (t) => t.sourceTransactionHash.toLowerCase() === progressHash?.toLowerCase(),
  );
  const indexed = txn?.origin === "indexer" ? txn : undefined;

  const sourceChain = local?.sourceChain ?? txn?.sourceChain;
  const destinationChain = local?.destinationChain ?? txn?.destinationChain;
  const confirmation = useSourceConfirmationQuery({
    chain: sourceChain,
    hash: progressHash ?? undefined,
    availBlockHash: local?.availBlockHash,
  });

  // zk transfers wait for a light-client proof; Wormhole delivers on its own.
  const awaitingProof =
    sourceChain !== undefined &&
    destinationChain !== undefined &&
    getRoute(sourceChain, destinationChain)?.kind === "zk" &&
    indexed?.status !== TransactionStatus.READY_TO_CLAIM &&
    indexed?.status !== TransactionStatus.CLAIMED;
  const { eta, now } = useProofEta(
    awaitingProof
      ? {
          sourceChain: sourceChain!,
          sourceBlockNumber: indexed?.sourceBlockNumber,
          sourceTimestamp: indexed?.sourceTimestamp || local?.submittedAt || 0,
        }
      : undefined,
  );

  if (!progressHash || !sourceChain || !destinationChain) {
    return (
      <>
        <CardHeader title="Transfer" onBack={() => setView("bridge")} />
        <Panel className="py-10 text-center text-sm text-bridge-muted">
          This transfer is no longer tracked here. Check Activity for its status.
        </Panel>
        <PrimaryButton className="mt-3" onClick={() => setView("activity")}>
          Open activity
        </PrimaryButton>
      </>
    );
  }

  const route = getRoute(sourceChain, destinationChain);
  const isWormhole = route?.kind === "wormhole";
  const status = indexed?.status;
  const isClaimed = status === TransactionStatus.CLAIMED;
  const isReady = status === TransactionStatus.READY_TO_CLAIM;
  const sourceDone = confirmation.isSuccess || Boolean(indexed);
  const sourceFailed = confirmation.error instanceof SourceTxRevertedError && !indexed;
  // Could not reach the RPC after retries: the indexer will still pick it up.
  const sourceUnreachable = confirmation.isError && !sourceFailed && !indexed;
  const amount = new BigNumber(local?.amount ?? txn?.amount ?? 0).shiftedBy(-18);
  const src = chainName(sourceChain);
  const dst = chainName(destinationChain);

  const steps: Step[] = [
    {
      title: sourceFailed
        ? `Failed on ${src}`
        : sourceDone
          ? `Confirmed on ${src}`
          : `Confirming on ${src}`,
      detail: sourceFailed ? (
        <span className="text-red-400">{confirmation.error?.message}</span>
      ) : (
        <span className="flex flex-col gap-1">
          {sourceUnreachable && (
            <span>Couldn&apos;t reach {src} right now. Status will update from the indexer.</span>
          )}
          <ExplorerLink href={getHref(sourceChain, progressHash)}>View transaction</ExplorerLink>
        </span>
      ),
      state: sourceFailed ? "failed" : sourceDone ? "done" : "active",
    },
  ];

  if (isWormhole) {
    steps.push({
      title: isClaimed ? `Delivered to ${dst}` : `Delivering to ${dst} via Wormhole`,
      detail: !isClaimed && (
        <ExplorerLink href={wormholescanUrl(progressHash)}>Track on Wormholescan</ExplorerLink>
      ),
      state: isClaimed ? "done" : sourceDone ? "active" : "waiting",
    });
  } else {
    steps.push(
      {
        title: isReady || isClaimed ? `Proof ready on ${dst}` : `Waiting for proof on ${dst}`,
        detail: !isReady && !isClaimed && sourceDone && (
          <span>
            Expected {describeProofEta(eta, now)}. You can close this page.
          </span>
        ),
        state: isReady || isClaimed ? "done" : sourceDone ? "active" : "waiting",
      },
      {
        title: isClaimed
          ? `Claimed on ${dst}`
          : txn?.claim
            ? `Claim submitted on ${dst}`
            : `Claim on ${dst}`,
        detail: isReady && !txn?.claim && <ClaimButton txn={txn!} size="sm" />,
        state: isClaimed ? "done" : isReady ? "active" : "waiting",
      },
    );
  }

  const title = sourceFailed
    ? "Transfer failed"
    : isClaimed
      ? "Transfer complete"
      : isReady && !txn?.claim
        ? "Ready to claim"
        : "Bridging…";

  return (
    <>
      <CardHeader title={title} onBack={() => setView("bridge")} />

      <Panel className="flex flex-col items-center py-6 text-center">
        <RouteGraphic from={sourceChain} to={destinationChain} done={isClaimed} />
        <p className="mt-4 font-medium tabular-nums text-3xl text-white">
          {amount.toFormat()} AVAIL
        </p>
        <p className="mt-1 text-sm text-bridge-muted">
          {src} → {dst}
        </p>
      </Panel>

      <ol className="mt-1 rounded-2xl bg-bridge-panel px-4 py-2">
        {steps.map((step, index) => (
          <StepItem key={index} step={step} isLast={index === steps.length - 1} />
        ))}
      </ol>

      <div className="mt-3 flex gap-2">
        <SecondaryButton onClick={() => setView("activity")}>View activity</SecondaryButton>
        <SecondaryButton onClick={() => setView("bridge")}>New transfer</SecondaryButton>
      </div>
    </>
  );
}

function StepItem({ step, isLast }: { step: Step; isLast: boolean }) {
  return (
    <li className="relative flex gap-3 py-3">
      {!isLast && (
        <span
          aria-hidden
          className={cn(
            "absolute left-[11px] top-9 h-[calc(100%-1.5rem)] w-px",
            step.state === "done" ? "bg-bridge-accent/50" : "bg-white/10",
          )}
        />
      )}
      <StepIcon state={step.state} />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p
          className={cn(
            "text-sm",
            step.state === "waiting" ? "text-bridge-muted" : "text-white",
            step.state === "active" && "font-medium",
          )}
        >
          {step.title}
        </p>
        {step.detail && <div className="text-xs text-bridge-muted">{step.detail}</div>}
      </div>
    </li>
  );
}

function StepIcon({ state }: { state: StepState }) {
  const base = "relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full";
  if (state === "done") {
    return (
      <span className={cn(base, "bg-bridge-accent text-bridge-bg")}>
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
    );
  }
  if (state === "failed") {
    return (
      <span className={cn(base, "bg-red-500/20 text-red-400")}>
        <X className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
    );
  }
  if (state === "active") {
    return (
      <span className={cn(base, "bg-bridge-accent/15 text-bridge-accent")}>
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      </span>
    );
  }
  return <span className={cn(base, "border border-white/15 bg-bridge-panel")} />;
}

function RouteGraphic({ from, to, done }: { from: Chain; to: Chain; done: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <ChainLogo chain={from} size={40} />
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              done ? "bg-bridge-accent" : "animate-pulse bg-bridge-accent/70",
            )}
            style={done ? undefined : { animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
      <ChainLogo chain={to} size={40} />
    </div>
  );
}

function ExplorerLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 text-bridge-accent hover:underline"
    >
      {children}
      <ArrowUpRight className="h-3 w-3" />
    </a>
  );
}
