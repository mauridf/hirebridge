import { cn } from "@/lib/utils";

interface StepperProps {
  steps: { label: string }[];
  current: number;
}

export function Stepper({ steps, current }: StepperProps) {
  return (
    <ol className={cn("grid gap-2 pb-4 border-b border-light-outline-variant", `grid-cols-${steps.length}`)}>
      {steps.map((step, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        return (
          <li key={step.label} className="flex items-center gap-1.5">
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full font-label text-label-sm tabular-nums",
                isDone && "bg-success-bg text-light-on-surface",
                isCurrent && "bg-light-primary text-light-on-primary",
                !isDone && !isCurrent && "bg-light-surface-container-high text-light-on-surface"
              )}
            >
              {isDone ? "✓" : index + 1}
            </span>
            <span
              className={cn(
                "font-label text-label-sm",
                isCurrent ? "text-navy-900" : "text-light-on-surface-variant"
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}