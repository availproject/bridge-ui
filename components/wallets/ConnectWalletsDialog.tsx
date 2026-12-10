"use client";

import { useRef } from "react";
import { getAccount } from "@wagmi/core";
import { useModal } from "connectkit";
import { useAccount } from "wagmi";
import { ArrowLeft, Check, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ChainLogo } from "@/components/ui/chainLogo";
import { PrimaryButton } from "@/components/bridge/primitives";
import { config } from "@/config/walletConfig";
import { useAvailAccount } from "@/stores/availwallet";
import { useCommonStore } from "@/stores/common";
import { ConnectStep, useConnectFlow } from "@/stores/connectFlow";
import { Chain } from "@/types/common";
import { cn } from "@/utils/tailwind";
import { AvailWalletPicker } from "./avail";
import { EvmWalletPicker } from "./EvmWalletPicker";

type WalletStep = Exclude<ConnectStep, "intro">;

const STEP_INFO: Record<WalletStep, { label: string; chain: Chain }> = {
  avail: { label: "Avail", chain: Chain.AVAIL },
  evm: { label: "Ethereum", chain: Chain.ETH },
};

const stepFor = (chain: Chain): WalletStep => (chain === Chain.AVAIL ? "avail" : "evm");

/** Read live state, not render-time props: called right after a connect. */
const isConnectedNow = (step: WalletStep) =>
  step === "avail"
    ? Boolean(useAvailAccount.getState().selected)
    : Boolean(getAccount(config).address);

/**
 * Two-wallet connect flow, modelled on Eclipse's: an intro explaining that
 * both wallets are needed, then one picker per wallet with a progress pill,
 * advancing automatically until every wallet the route needs is connected.
 */
export function ConnectWalletsDialog() {
  const { isOpen, step, setStep, close, openFlow } = useConnectFlow();
  const { fromChain, toChain } = useCommonStore();
  const availConnected = useAvailAccount((s) => Boolean(s.selected));
  const { address: evmAddress } = useAccount();
  const handingOffToConnectKit = useRef(false);

  // Wallets the current route needs, source chain first.
  const steps = Array.from(new Set([stepFor(fromChain), stepFor(toChain)]));

  const advanceFrom = (done: WalletStep) => {
    const next = steps.find((s) => s !== done && !isConnectedNow(s));
    if (next) setStep(next);
    else close();
  };

  // After connecting through ConnectKit's modal, come back for the next wallet.
  const { setOpen: openConnectKit } = useModal({
    onConnect: () => {
      if (!handingOffToConnectKit.current) return;
      handingOffToConnectKit.current = false;
      const next = steps.find((s) => s !== "evm" && !isConnectedNow(s));
      if (next) openFlow(next);
    },
  });

  // A single-wallet route (Ethereum <-> Base) needs no intro.
  const current: ConnectStep = step === "intro" && steps.length === 1 ? steps[0] : step;
  const isConnected = (s: WalletStep) => (s === "avail" ? availConnected : Boolean(evmAddress));

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent
        hideClose
        aria-describedby={undefined}
        className="max-w-[400px] gap-3 border-0 bg-transparent p-0 shadow-none"
      >
        {current !== "intro" && steps.length > 1 && (
          <StepPill steps={steps} current={current} isConnected={isConnected} />
        )}

        <div className="overflow-hidden rounded-2xl border border-bridge-border bg-bridge-card shadow-2xl">
          {current === "intro" ? (
            <Intro
              steps={steps}
              isConnected={isConnected}
              onClose={close}
              onStart={() => setStep(steps.find((s) => !isConnected(s)) ?? steps[0])}
            />
          ) : (
            <>
              <div className="relative flex h-14 items-center justify-center border-b border-bridge-border px-12">
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep("intro")}
                    aria-label="Back"
                    className="absolute left-3 rounded-lg p-1.5 text-bridge-muted hover:bg-white/5 hover:text-white"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                )}
                <DialogTitle className="text-base font-medium">
                  Select {STEP_INFO[current].label} wallet
                </DialogTitle>
                <CloseButton onClick={close} />
              </div>
              {current === "avail" ? (
                <AvailWalletPicker onConnected={() => advanceFrom("avail")} />
              ) : (
                <EvmWalletPicker
                  onConnected={() => advanceFrom("evm")}
                  onMoreWallets={() => {
                    handingOffToConnectKit.current = true;
                    close();
                    openConnectKit(true);
                  }}
                />
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Intro({
  steps,
  isConnected,
  onClose,
  onStart,
}: {
  steps: WalletStep[];
  isConnected: (step: WalletStep) => boolean;
  onClose: () => void;
  onStart: () => void;
}) {
  return (
    <>
      <div className="relative flex h-24 items-center justify-center border-b border-bridge-border">
        <div className="flex -space-x-3">
          {steps.map((s) => (
            <ChainLogo key={s} chain={STEP_INFO[s].chain} size={52} className="ring-4 ring-bridge-card" />
          ))}
        </div>
        <CloseButton onClick={onClose} />
      </div>
      <div className="space-y-4 p-5 text-center">
        <div className="space-y-2">
          <DialogTitle className="text-lg font-medium">Connect to Avail Bridge</DialogTitle>
          <p className="text-sm leading-relaxed text-bridge-muted">
            You&apos;ll need both your Avail and Ethereum wallets: one sends the
            AVAIL, the other receives it.
          </p>
        </div>
        <ol className="flex items-center gap-3 rounded-xl border border-bridge-border bg-bridge-panel px-4 py-3 text-sm">
          {steps.map((s, i) => (
            <li key={s} className={cn("flex items-center gap-2", i > 0 && "flex-1")}>
              {i > 0 && <span aria-hidden className="h-px flex-1 bg-bridge-border" />}
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full border text-[11px]",
                  isConnected(s)
                    ? "border-bridge-accent bg-bridge-accent text-bridge-accent-fg"
                    : "border-bridge-border text-bridge-muted",
                )}
              >
                {isConnected(s) ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
              </span>
              {STEP_INFO[s].label}
            </li>
          ))}
        </ol>
        <PrimaryButton className="h-12 text-base" onClick={onStart}>
          Get started
        </PrimaryButton>
      </div>
    </>
  );
}

function StepPill({
  steps,
  current,
  isConnected,
}: {
  steps: WalletStep[];
  current: WalletStep;
  isConnected: (step: WalletStep) => boolean;
}) {
  return (
    <ol className="flex items-center gap-3 rounded-2xl border border-bridge-border bg-bridge-card px-5 py-3.5 text-sm shadow-2xl">
      {steps.map((s, i) => {
        const done = isConnected(s) && s !== current;
        return (
          <li key={s} className={cn("flex items-center gap-2", i > 0 && "flex-1 justify-end")}>
            {i > 0 && <span aria-hidden className="mr-1 h-px flex-1 bg-bridge-border" />}
            <span className="relative">
              <ChainLogo chain={STEP_INFO[s].chain} size={20} className={cn(s !== current && !done && "opacity-40")} />
              {done && (
                <Check className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-bridge-accent p-px text-bridge-accent-fg" strokeWidth={3} />
              )}
            </span>
            <span className={s === current ? "text-white" : "text-bridge-muted"}>
              {STEP_INFO[s].label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className="absolute right-3 top-3 rounded-lg p-1.5 text-bridge-muted hover:bg-white/5 hover:text-white"
    >
      <X className="h-5 w-5" />
    </button>
  );
}
