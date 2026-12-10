"use client";

import { ActivityView } from "@/components/activity/ActivityView";
import { useCommonStore } from "@/stores/common";
import { BridgeForm } from "./BridgeForm";
import { ProgressView } from "./ProgressView";
import { ReviewView } from "./ReviewView";

const VIEWS = {
  bridge: BridgeForm,
  review: ReviewView,
  progress: ProgressView,
  activity: ActivityView,
} as const;

export function BridgeCard() {
  const view = useCommonStore((s) => s.view);
  const View = VIEWS[view];

  return (
    <section
      aria-label="Bridge"
      className="w-full max-w-[460px] rounded-3xl border border-bridge-border bg-bridge-card p-2 shadow-[0_24px_80px_-24px_rgba(5,13,24,0.8)]"
    >
      <div key={view} className="animate-in fade-in-0 duration-200">
        <View />
      </div>
    </section>
  );
}
