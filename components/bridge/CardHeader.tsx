import { ArrowLeft } from "lucide-react";
import { ReactNode } from "react";

/** Title row shared by every screen of the bridge card. */
export function CardHeader({
  title,
  onBack,
  action,
}: {
  title: ReactNode;
  onBack?: () => void;
  action?: ReactNode;
}) {
  return (
    <div className="flex h-11 items-center justify-between gap-2 px-2">
      <div className="flex min-w-0 items-center gap-1.5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="-ml-1 rounded-lg p-1.5 text-bridge-muted transition-colors hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <h1 className="truncate font-medium text-base text-white">{title}</h1>
      </div>
      {action}
    </div>
  );
}
