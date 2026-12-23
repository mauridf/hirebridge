"use client";

import { cn } from "@/lib/utils";
import { roleColor, roleLabel, type CompanyRole } from "@/lib/company-api";

interface RoleBadgeProps {
  role: CompanyRole | string;
  className?: string;
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-label-sm",
        roleColor(role),
        className
      )}
    >
      {roleLabel(role)}
    </span>
  );
}