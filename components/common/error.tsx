"use client";

import { useState } from "react";
import { AlertCircle, Check, Copy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCommonStore } from "@/stores/common";
import { parseError } from "@/utils/parsers";

const FAQ_URL =
  "https://avail-project.notion.site/Avail-Bridge-FAQs-13de67c666dd800ea9b9fd4d8935bd94";

export function ErrorDialog() {
  const { errorDialog, closeError } = useCommonStore();
  const [copied, setCopied] = useState(false);
  const { isOpen, error, isClaim } = errorDialog;

  const raw = (error instanceof Error ? error.message : error) || "Unknown error";
  const friendly = isOpen ? parseError(error) : raw;
  // parseError returns the input unchanged when it has no friendlier message.
  const isGeneric = friendly === raw || friendly === "Something went wrong!";

  const copy = async () => {
    await navigator.clipboard.writeText(raw);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && closeError()}>
      <DialogContent className="max-w-[400px] rounded-2xl border border-bridge-border bg-bridge-card p-6 text-white">
        <DialogHeader className="items-center space-y-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
            <AlertCircle className="h-6 w-6 text-red-400" />
          </div>
          <DialogTitle className="font-medium text-lg">
            {isGeneric ? "Transaction failed" : friendly}
          </DialogTitle>
          <DialogDescription className="text-sm text-bridge-muted">
            {isClaim && "Your funds are safe. "}
            Check the{" "}
            <a
              href={FAQ_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-bridge-accent hover:underline"
            >
              FAQs
            </a>{" "}
            or try again in a moment.
          </DialogDescription>
        </DialogHeader>
        {isGeneric && (
          <div className="relative mt-2 rounded-xl bg-bridge-panel p-3 pr-10">
            <p className="max-h-24 overflow-y-auto break-words font-mono text-xs text-bridge-muted">
              {raw}
            </p>
            <button
              type="button"
              onClick={copy}
              aria-label="Copy error"
              className="absolute right-2 top-2 rounded-md p-1 text-bridge-muted hover:bg-white/5 hover:text-white"
            >
              {copied ? <Check className="h-4 w-4 text-bridge-success" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
