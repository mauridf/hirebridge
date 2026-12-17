"use client";

import * as React from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { FormField } from "./form-field";

interface PasswordFieldProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

export function PasswordField({
  label,
  error,
  hint,
  icon,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="relative">
      <FormField
        label={label}
        error={error}
        hint={hint}
        icon={icon ?? <Lock className="h-4 w-4" />}
        type={visible ? "text" : "password"}
        className="pr-10"
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        className="absolute right-3 top-8.5 text-light-on-surface-variant hover:text-light-on-surface"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}