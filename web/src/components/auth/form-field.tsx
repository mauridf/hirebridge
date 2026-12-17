import * as React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

export function FormField({
  label,
  error,
  hint,
  icon,
  className,
  id,
  ...props
}: FormFieldProps) {
  // useId deve ser chamado incondicionalmente (regra dos hooks).
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <Label
          htmlFor={fieldId}
          className="font-label text-label-md text-light-on-surface"
        >
          {label}
        </Label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="pointer-events-none absolute left-3 text-light-on-surface-variant">
            {icon}
          </span>
        )}
        <Input
          id={fieldId}
          className={cn(
            "w-full rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-bridge-500 focus:ring-2 focus:ring-bridge-500/20 focus:outline-none",
            icon && "pl-10",
            error && "border-danger focus:border-danger focus:ring-danger/20",
            className
          )}
          aria-invalid={!!error}
          aria-describedby={
            error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined
          }
          {...props}
        />
      </div>
      {error && (
        <p id={`${fieldId}-error`} className="font-body text-body-sm text-danger">
          {error}
        </p>
      )}
      {hint && !error && (
        <p
          id={`${fieldId}-hint`}
          className="font-body text-body-sm text-light-on-surface-variant"
        >
          {hint}
        </p>
      )}
    </div>
  );
}