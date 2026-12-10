"use client";

import BigNumber from "bignumber.js";
import { ArrowRight, Loader2 } from "lucide-react";
import { ChainLogo } from "@/components/ui/chainLogo";
import { useCommonStore } from "@/stores/common";
import { useBridgeWallets, useRecipient } from "@/hooks/common/useBridgeWallets";
import { useBridgeFormState } from "@/hooks/common/useBridgeFormState";
import { useBridgeSubmit } from "@/hooks/useBridgeSubmit";
import { useTokenPriceQuery } from "@/hooks/queries/useTokenPriceQuery";
import { shortAddress } from "@/utils/parsers";
import { CardHeader } from "./CardHeader";
import { Panel, PrimaryButton } from "./primitives";
import { chainName, getRoute } from "./routes";

export function ReviewView() {
  const { fromChain, toChain, fromAmount, setView, signatures } = useCommonStore();
  const { addressFor } = useBridgeWallets();
  const { recipient } = useRecipient();
  const form = useBridgeFormState();
  const { submit, isSubmitting } = useBridgeSubmit();
  const price = useTokenPriceQuery().data ?? 0;
  const route = getRoute(fromChain, toChain);

  const amount = new BigNumber(fromAmount || 0);
  const usd = amount.times(price);
  // The form can become invalid while reviewing (e.g. wallet disconnected).
  const canSubmit = form.action.kind === "review" && !isSubmitting;

  return (
    <>
      <CardHeader
        title="Review transfer"
        onBack={isSubmitting ? undefined : () => setView("bridge")}
      />

      <Panel className="flex flex-col items-center gap-1 py-6 text-center">
        <div className="flex items-center gap-2">
          <ChainLogo chain={fromChain} size={28} />
          <ArrowRight className="h-4 w-4 text-bridge-muted" />
          <ChainLogo chain={toChain} size={28} />
        </div>
        <p className="mt-3 font-medium tabular-nums text-3xl text-white">
          {amount.toFormat()} AVAIL
        </p>
        {usd.gt(0) && (
          <p className="text-sm text-bridge-muted">≈ ${usd.toFormat(2)}</p>
        )}
        <p className="mt-1 text-sm text-bridge-muted">
          {chainName(fromChain)} → {chainName(toChain)}
        </p>
      </Panel>

      <dl className="mt-1 space-y-2.5 rounded-2xl bg-bridge-panel px-4 py-4 text-sm">
        <Row label="From">
          <span className="font-mono">{shortAddress(addressFor(fromChain) ?? "")}</span>
        </Row>
        <Row label="To">
          <span className="font-mono">{shortAddress(recipient ?? "")}</span>
        </Row>
        <Row label="You receive">{amount.toFormat()} AVAIL</Row>
        {route && (
          <>
            <Row label="Route">{route.via}</Row>
            <Row label="Estimated time">{route.eta}</Row>
            <Row label="Delivery">
              {route.claim === "manual"
                ? `Manual claim on ${chainName(toChain)}`
                : "Automatic"}
            </Row>
          </>
        )}
      </dl>

      {route?.claim === "manual" && (
        <p className="px-2 pt-3 text-xs leading-relaxed text-bridge-muted">
          Once the proof lands on {chainName(toChain)}, claim the funds from
          Activity. We&apos;ll show it there as soon as it&apos;s ready.
        </p>
      )}

      <PrimaryButton className="mt-3" disabled={!canSubmit} onClick={submit}>
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Confirm in your wallet {signatures}
          </>
        ) : form.action.kind === "review" ? (
          "Confirm & bridge"
        ) : (
          form.label
        )}
      </PrimaryButton>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-bridge-muted">{label}</dt>
      <dd className="text-right text-white">{children}</dd>
    </div>
  );
}
