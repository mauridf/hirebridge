"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";

interface BenefitsChipsInputProps {
  benefits: string[];
  onChange: (benefits: string[]) => void;
  disabled?: boolean;
}

export function BenefitsChipsInput({
  benefits,
  onChange,
  disabled,
}: BenefitsChipsInputProps) {
  const [draft, setDraft] = React.useState("");

  function addBenefit() {
    const value = draft.trim();
    if (!value) return;
    if (benefits.includes(value)) {
      setDraft("");
      return;
    }
    onChange([...benefits, value]);
    setDraft("");
  }

  function removeBenefit(value: string) {
    onChange(benefits.filter((b) => b !== value));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addBenefit();
    } else if (e.key === "Backspace" && draft === "" && benefits.length > 0) {
      removeBenefit(benefits[benefits.length - 1]);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {benefits.map((b) => (
          <span
            key={b}
            className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container"
          >
            {b}
            <button
              type="button"
              aria-label={`Remover ${b}`}
              onClick={() => removeBenefit(b)}
              disabled={disabled}
              className="rounded-full hover:bg-light-primary hover:text-light-on-primary"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Input
          type="text"
          placeholder="Digite um benefício e pressione Enter"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
        />
        <button
          type="button"
          onClick={addBenefit}
          disabled={disabled || !draft.trim()}
          className="rounded border border-light-outline px-3 py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container disabled:opacity-50"
        >
          Adicionar
        </button>
      </div>
    </div>
  );
}
