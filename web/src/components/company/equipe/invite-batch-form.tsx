"use client";

import * as React from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createInvitation, type CompanyRole } from "@/lib/company-api";

interface InviteBatchFormProps {
  companyId: string;
  onCreated: () => void;
}

const ROLE_OPTIONS: CompanyRole[] = ["recruiter", "admin", "viewer"];

export function InviteBatchForm({ companyId, onCreated }: InviteBatchFormProps) {
  const [emailsRaw, setEmailsRaw] = React.useState("");
  const [role, setRole] = React.useState<CompanyRole>("recruiter");
  const [department, setDepartment] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const emails = emailsRaw
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (emails.length === 0) {
      toast.error("Informe ao menos um e-mail.");
      return;
    }
    setSaving(true);
    let success = 0;
    let failed = 0;
    for (const email of emails) {
      try {
        await createInvitation(companyId, {
          email,
          role,
          department: department.trim() || undefined,
        });
        success++;
      } catch {
        failed++;
      }
    }
    setSaving(false);
    if (success > 0) toast.success(`${success} convite(s) enviado(s).`);
    if (failed > 0) toast.error(`${failed} convite(s) falharam.`);
    if (success > 0) {
      setEmailsRaw("");
      setDepartment("");
      onCreated();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
      <div className="md:col-span-5 flex-col gap-1.5">
        <Label htmlFor="batch-emails">E-mails (separe por vírgula)</Label>
        <Input
          id="batch-emails"
          type="text"
          placeholder="a@empresa.com.br, b@empresa.com.br"
          value={emailsRaw}
          onChange={(e) => setEmailsRaw(e.target.value)}
          disabled={saving}
        />
      </div>
      <div className="md:col-span-3 flex-col gap-1.5">
        <Label htmlFor="batch-role">Papel atribuído</Label>
        <select
          id="batch-role"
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
      <div className="md:col-span-2 flex-col gap-1.5">
        <Label htmlFor="batch-dept">Área / Squad</Label>
        <Input
          id="batch-dept"
          type="text"
          placeholder="Engenharia"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          disabled={saving}
        />
      </div>
      <div className="md:col-span-2 flex items-end">
        <Button type="submit" className="w-full" disabled={saving}>
          <Send className="h-4 w-4" />
          {saving ? "Enviando..." : "Convidar"}
        </Button>
      </div>
    </form>
  );
}
