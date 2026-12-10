import { CheckCircle2, XCircle } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

function ToastBody({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      {icon}
      <div className="space-y-0.5">
        <p className="font-medium text-sm text-white">{title}</p>
        {description && <p className="text-xs text-bridge-muted">{description}</p>}
      </div>
    </div>
  );
}

export const showSuccessMessage = ({ title, desc }: { title: string; desc?: string }) =>
  toast({
    title: (
      <ToastBody
        icon={<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-bridge-success" />}
        title={title}
        description={desc}
      />
    ),
  });

export const showFailedMessage = ({
  title,
  description,
}: {
  title: string;
  description?: string;
}) =>
  toast({
    title: (
      <ToastBody
        icon={<XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />}
        title={title}
        description={description}
      />
    ),
  });
