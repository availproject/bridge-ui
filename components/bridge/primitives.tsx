import { cn } from "@/utils/tailwind";

/** Bordered box inside the card (Eclipse-style), no fill gradients. */
export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-bridge-border bg-bridge-panel px-4 py-3.5", className)}>
      {children}
    </div>
  );
}

/** Solid accent button with dark text. Disabled = quiet grey. */
export function PrimaryButton({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-bridge-accent text-[17px] font-medium text-bridge-accent-fg transition-colors hover:bg-bridge-accent/90 active:bg-bridge-accent/80 disabled:cursor-not-allowed disabled:bg-white/[0.06] disabled:text-white/35",
        className,
      )}
      {...props}
    />
  );
}

export function SecondaryButton({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-bridge-border bg-transparent text-sm text-white transition-colors hover:bg-white/[0.04]",
        className,
      )}
      {...props}
    />
  );
}
