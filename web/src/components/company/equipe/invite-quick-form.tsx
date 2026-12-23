"use client";

import * as React from "react";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createInvitation, type CompanyRole } from "@/lib/company-api";

interface InviteQuickFormProps {
  companyId: string;
  onCreated: () => void;
  onCancel?: () => void;
}

const ROLE_OPTIONS: CompanyRole[] = ["recruiter", "admin", "viewer"];

export function InviteQuickForm({ companyId, onCreated, onCancel }: InviteQuickFormProps) {
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<CompanyRole>("recruiter");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Informe o e-mail do convidado.");
      return;
    }
    setSaving(true);
    try {
      await createInvitation(companyId, { email: email.trim(), role });
      toast.success("Convite enviado.");
      setEmail("");
      setRole("recruiter");
      onCreated();
    } catch {
      toast.error("Não foi possível enviar o convite.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3">
      <div className="min-w-60 flex-1 flex-col gap-1.5">
        <Label htmlFor="invite-email">Convidar por e-mail</Label>
        <Input
          id="invite-email"
          type="email"
          placeholder="colega@empresa.com.br"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={saving}
        />
      </div>
      <div className="w-48 flex-col gap-1.5">
        <Label htmlFor="invite-role">Papel</Label>
        <select
          id="invite-role"
          value={role}
          onChange={(e) => setRole(e.target.value as CompanyRole)}
          disabled={saving}
          className="w-full rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none"
        >
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={saving}>
          <UserPlus className="h-4 w-4" />
          {saving ? "Enviando..." : "Enviar convite"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
