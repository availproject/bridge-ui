"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useCommonStore } from "@/stores/common";
import { useBridgeWallets } from "@/hooks/common/useBridgeWallets";
import { Chain } from "@/types/common";
import { validAddress } from "@/utils/common";
import { cn } from "@/utils/tailwind";
import { chainName } from "./routes";

export function RecipientDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { toChain, customRecipient, setCustomRecipient } = useCommonStore();
  const { addressFor } = useBridgeWallets();
  const connected = addressFor(toChain);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] gap-4 p-5">
        {/* Remount the form on every open so it starts from the current value. */}
        {open && (
          <RecipientForm
            toChain={toChain}
            initial={customRecipient ?? ""}
            connected={connected}
            onSave={(address) => {
              setCustomRecipient(address);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RecipientForm({
  toChain,
  initial,
  connected,
  onSave,
}: {
  toChain: Chain;
  initial: string;
  connected?: string;
  onSave: (address: string | undefined) => void;
}) {
  const [address, setAddress] = useState(initial);
  const [confirmed, setConfirmed] = useState(false);
  const trimmed = address.trim();
  const isValid = validAddress(trimmed, toChain);
  const showError = trimmed.length > 0 && !isValid;

  return (
    <>
      <DialogHeader className="space-y-1 text-left">
        <DialogTitle className="font-medium text-lg">Recipient</DialogTitle>
        <DialogDescription className="text-sm text-bridge-muted">
          Send to any {chainName(toChain)} address instead of your connected wallet.
        </DialogDescription>
      </DialogHeader>
      <div>
        <input
          autoFocus
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder={toChain === Chain.AVAIL ? "5F…" : "0x…"}
          spellCheck={false}
          aria-invalid={showError}
          className={cn(
            "h-12 w-full rounded-xl border bg-bridge-panel px-4 font-mono text-sm text-white outline-none placeholder:text-bridge-muted focus:border-bridge-accent",
            showError ? "border-red-500/60" : "border-transparent",
          )}
        />
        {showError && (
          <p className="mt-1.5 text-xs text-red-400">
            Not a valid {chainName(toChain)} address
          </p>
        )}
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-sm text-bridge-muted">
        <Checkbox
          checked={confirmed}
          onCheckedChange={(checked) => setConfirmed(checked === true)}
          className="mt-0.5 border-white/40"
        />
        I&apos;ve double-checked this address. Tokens sent to a wrong address
        can&apos;t be recovered.
      </label>
      <div className="flex gap-2">
        {initial && (
          <button
            type="button"
            onClick={() => onSave(undefined)}
            className="h-11 flex-1 rounded-xl bg-bridge-panel text-sm hover:bg-bridge-pill"
          >
            {connected ? "Use my wallet" : "Clear"}
          </button>
        )}
        <button
          type="button"
          disabled={!isValid || !confirmed}
          onClick={() => onSave(trimmed)}
          className="h-11 flex-1 rounded-xl bg-bridge-accent text-sm font-medium text-bridge-accent-fg transition-colors hover:bg-bridge-accent/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Save recipient
        </button>
      </div>
    </>
  );
}
