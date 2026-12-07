import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide",
  {
    variants: {
      variant: {
        default: "border-border bg-surface-2 text-text-secondary",
        accent:
          "border-indigo-500/30 bg-indigo-500/10 text-indigo-400",
        violet:
          "border-violet-500/30 bg-violet-500/10 text-violet-400",
        cyan: "border-cyan-500/30 bg-cyan-500/10 text-cyan-400",
        green:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
        amber:
          "border-amber-500/30 bg-amber-500/10 text-amber-400",
        red: "border-rose-500/30 bg-rose-500/10 text-rose-400",
        outline: "border-border-strong text-text-secondary",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

/** Severity → badge variant mapping used across the dashboard. */
export function severityVariant(sev: string): NonNullable<BadgeProps["variant"]> {
  if (/sev[- ]?1/i.test(sev)) return "red";
  if (/sev[- ]?2/i.test(sev)) return "amber";
  if (/sev[- ]?3/i.test(sev)) return "cyan";
  return "default";
}
