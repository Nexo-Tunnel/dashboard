import { cn } from "@/lib/utils";

export type StatusTone = "online" | "offline" | "disabled";

const toneColor: Record<StatusTone, string> = {
  online: "bg-emerald-400",
  offline: "bg-rose-400",
  disabled: "bg-zinc-500",
};

export function StatusDot({
  tone,
  className,
}: {
  tone: StatusTone;
  className?: string;
}) {
  return (
    <span className={cn("relative flex size-2.5 shrink-0", className)}>
      {tone === "online" && (
        <span
          className={cn(
            "nexo-ping absolute inline-flex size-full rounded-full",
            toneColor[tone],
          )}
        />
      )}
      <span
        className={cn(
          "relative inline-flex size-2.5 rounded-full",
          toneColor[tone],
        )}
      />
    </span>
  );
}
