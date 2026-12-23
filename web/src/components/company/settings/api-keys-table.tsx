"use client";

import * as React from "react";
import { toast } from "sonner";
import { Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  apiKeyStatusColor,
  apiKeyStatusLabel,
  API_KEY_SCOPES,
  createApiKey,
  revokeApiKey,
  formatDateTimeBR,
  type ApiKeyItem,
  type CreatedApiKey,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface ApiKeysTableProps {
  companyId: string;
  apiKeys: ApiKeyItem[];
  onChanged: () => void;
}

export function ApiKeysTable({ companyId, apiKeys, onChanged }: ApiKeysTableProps) {
  const [creating, setCreating] = React.useState(false);
  const [name, setName] = React.useState("");
  const [scopes, setScopes] = React.useState<string[]>(["jobs:read"]);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [createdKey, setCreatedKey] = React.useState<CreatedApiKey | null>(null);

  function toggleScope(s: string) {
    setScopes((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Informe um nome para a chave.");
      return;
    }
    if (scopes.length === 0) {
      toast.error("Selecione ao menos um escopo.");
      return;
    }
    setBusyId("__create__");
    try {
      const created = await createApiKey(companyId, { name: name.trim(), scopes });
      setCreatedKey(created);
      setName("");
      setScopes(["jobs:read"]);
      setCreating(false);
      toast.success("Chave criada. Copie agora — ela não será exibida novamente.");
      onChanged();
    } catch {
      toast.error("Não foi possível criar a chave.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevoke(item: ApiKeyItem) {
    if (!window.confirm(`Revogar a chave "${item.name}"?`)) return;
    setBusyId(item.id);
    try {
      await revokeApiKey(companyId, item.id);
      toast.success("Chave revogada.");
      onChanged();
    } catch {
      toast.error("Não foi possível revogar a chave.");
    } finally {
      setBusyId(null);
    }
  }

  function copy(text: string, label: string) {
    navigator.clipboard.writeText(text).then(
      () => toast.success(`${label} copiado.`),
      () => toast.error("Não foi possível copiar.")
    );
  }

  return (
    <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">
            Chaves de API REST
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Autentique requisições ao endpoint{" "}
            <span className="font-mono text-mono-md text-navy-900">
              https://api.hirebridge.com.br/v1
            </span>{" "}
            usando o cabeçalho Bearer.
          </p>
        </div>
        <Button type="button" onClick={() => setCreating((v) => !v)} disabled={!!busyId}>
          <Key className="h-4 w-4" />
          {creating ? "Cancelar" : "Gerar nova chave"}
        </Button>
      </div>

      {createdKey && (
        <div className="mx-4 mt-4 rounded border border-warning bg-warning-bg p-3">
          <p className="font-label text-label-md text-navy-900">
            Chave criada — copie agora. Ela não será exibida novamente.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 break-all rounded bg-light-surface px-3 py-2 font-mono text-mono-md text-navy-900">
              {createdKey.rawKey}
            </code>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copy(createdKey.rawKey, "Chave")}
            >
              Copiar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCreatedKey(null)}
            >
              Fechar
            </Button>
          </div>
        </div>
      )}

      {creating && (
        <form
          onSubmit={handleCreate}
          className="mx-4 mt-4 flex flex-col gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="api-key-name">Nome da chave</Label>
            <Input
              id="api-key-name"
              placeholder="Ex.: Portal de Carreiras Próprio"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={busyId === "__create__"}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Escopos</Label>
            <div className="flex flex-wrap gap-2">
              {API_KEY_SCOPES.map((s) => (
                <label
                  key={s}
                  className="inline-flex cursor-pointer items-center gap-2 rounded border border-light-outline bg-light-surface px-2.5 py-1"
                >
                  <input
                    type="checkbox"
                    checked={scopes.includes(s)}
                    onChange={() => toggleScope(s)}
                    className="rounded border-light-outline text-light-primary focus:outline-none"
                  />
                  <span className="font-mono text-mono-md text-navy-900">{s}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={busyId === "__create__"}>
              {busyId === "__create__" ? "Criando..." : "Criar chave"}
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-light-outline-variant bg-light-surface-container">
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Identificação</th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Chave</th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Escopos</th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Último uso</th>
              <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
              <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {apiKeys.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant">
                  Nenhuma chave de API criada ainda.
                </td>
              </tr>
            ) : (
              apiKeys.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3.5 font-label text-label-md text-navy-900">
                    {item.name}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface">
                    {item.prefix}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface-variant">
                    {item.scopes.join(", ")}
                  </td>
                  <td className="px-4 py-3.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                    {formatDateTimeBR(item.lastUsedAt)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={cn(
                        "rounded px-2.5 py-1 font-label text-label-sm",
                        apiKeyStatusColor(item.status)
                      )}
                    >
                      {apiKeyStatusLabel(item.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {item.status === "active" ? (
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === item.id}
                          onClick={() => copy(item.prefix, "Prefixo")}
                        >
                          Copiar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === item.id}
                          onClick={() => handleRevoke(item)}
                        >
                          Revogar
                        </Button>
                      </div>
                    ) : (
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        —
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
