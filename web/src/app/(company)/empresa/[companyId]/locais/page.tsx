"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { MapPin, Plus, Search, Star } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  listCompanyAddresses,
  addCompanyAddress,
  lookupCep,
  type CompanyAddress,
} from "@/lib/company-api";

const EMPTY_FORM = {
  label: "",
  zipcode: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
  country: "BR",
  isPrimary: false,
};

function formatCep(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export default function LocaisPage() {
  const params = useParams<{ companyId: string }>();
  const [items, setItems] = React.useState<CompanyAddress[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showForm, setShowForm] = React.useState(false);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [lookingUp, setLookingUp] = React.useState(false);

  const reload = React.useCallback(async () => {
    try {
      const list = await listCompanyAddresses(params.companyId);
      setItems(list);
    } catch {
      toast.error("Não foi possível carregar os endereços.");
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await listCompanyAddresses(params.companyId);
        if (active) setItems(list);
      } catch {
        if (active) toast.error("Não foi possível carregar os endereços.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.companyId]);

  async function handleLookupCep() {
    const clean = form.zipcode.replace(/\D/g, "");
    if (clean.length !== 8) {
      toast.error("Informe um CEP válido com 8 dígitos.");
      return;
    }
    setLookingUp(true);
    try {
      const res = await lookupCep(clean);
      if (!res) {
        toast.info("CEP não encontrado. Preencha o endereço manualmente.");
        return;
      }
      setForm((prev) => ({
        ...prev,
        zipcode: formatCep(res.zipcode || clean),
        street: res.street || prev.street,
        district: res.district || prev.district,
        city: res.city || prev.city,
        state: res.state || prev.state,
      }));
    } finally {
      setLookingUp(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.zipcode.replace(/\D/g, "").length !== 8) {
      toast.error("Informe um CEP válido.");
      return;
    }
    if (!form.street.trim() || !form.city.trim() || !form.state.trim()) {
      toast.error("Preencha logradouro, cidade e UF.");
      return;
    }
    setSaving(true);
    try {
      const created = await addCompanyAddress(params.companyId, {
        label: form.label.trim() || undefined,
        zipcode: form.zipcode.replace(/\D/g, ""),
        street: form.street.trim(),
        number: form.number.trim() || undefined,
        complement: form.complement.trim() || undefined,
        district: form.district.trim() || undefined,
        city: form.city.trim(),
        state: form.state.trim().toUpperCase(),
        country: form.country.trim() || "BR",
        isPrimary: form.isPrimary,
      });
      setItems((prev) => {
        const base = form.isPrimary ? prev.map((a) => ({ ...a, isPrimary: false })) : prev;
        return [created, ...base];
      });
      toast.success("Endereço adicionado.");
      setForm(EMPTY_FORM);
      setShowForm(false);
      await reload();
    } catch {
      toast.error("Não foi possível adicionar o endereço.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <CompanyLayout title="Locais">
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-gutter-lg">
        <section className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-navy-900">Endereços e unidades</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Cadastre a sede e demais unidades da empresa. O endereço principal é usado na landing page e nas vagas.
            </p>
          </div>
          {!showForm && (
            <Button type="button" onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4" /> Adicionar endereço
            </Button>
          )}
        </section>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-sm text-navy-900">Novo endereço</h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface"
              >
                Fechar
              </button>
            </div>

            <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-6">
              <div className="flex flex-col gap-1.5 md:col-span-4">
                <Label htmlFor="end-label">Identificação (opcional)</Label>
                <Input
                  id="end-label"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="Ex.: Sede, Escritório SP"
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label htmlFor="end-cep">CEP *</Label>
                <div className="flex gap-2">
                  <Input
                    id="end-cep"
                    value={form.zipcode}
                    onChange={(e) => setForm({ ...form, zipcode: formatCep(e.target.value) })}
                    onBlur={() => {
                      if (form.zipcode.replace(/\D/g, "").length === 8) void handleLookupCep();
                    }}
                    placeholder="00000-000"
                    inputMode="numeric"
                    required
                    disabled={saving}
                    className="font-mono tabular-nums"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleLookupCep}
                    disabled={lookingUp || saving}
                    aria-label="Buscar endereço pelo CEP"
                  >
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-4">
                <Label htmlFor="end-rua">Logradouro *</Label>
                <Input
                  id="end-rua"
                  value={form.street}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  placeholder="Rua, avenida..."
                  required
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label htmlFor="end-numero">Número</Label>
                <Input
                  id="end-numero"
                  value={form.number}
                  onChange={(e) => setForm({ ...form, number: e.target.value })}
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-3">
                <Label htmlFor="end-complemento">Complemento</Label>
                <Input
                  id="end-complemento"
                  value={form.complement}
                  onChange={(e) => setForm({ ...form, complement: e.target.value })}
                  placeholder="Sala, andar..."
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-3">
                <Label htmlFor="end-bairro">Bairro</Label>
                <Input
                  id="end-bairro"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-3">
                <Label htmlFor="end-cidade">Cidade *</Label>
                <Input
                  id="end-cidade"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-1">
                <Label htmlFor="end-uf">UF *</Label>
                <Input
                  id="end-uf"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase().slice(0, 2) })}
                  placeholder="SP"
                  maxLength={2}
                  required
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label htmlFor="end-pais">País</Label>
                <Input
                  id="end-pais"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  disabled={saving}
                />
              </div>
            </div>

            <label className="flex w-fit cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={form.isPrimary}
                onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
                disabled={saving}
                className="rounded border-light-outline text-light-primary focus-visible:ring-2 focus-visible:ring-bridge-500"
              />
              <span className="font-body text-body-md text-light-on-surface">Definir como endereço principal</span>
            </label>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={saving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar endereço"}
              </Button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando endereços...</p>
        ) : items.length === 0 ? (
          <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg text-center">
            <MapPin className="mx-auto h-8 w-8 text-light-on-surface-variant" aria-hidden="true" />
            <p className="mt-2 font-body text-body-md text-light-on-surface-variant">
              Nenhum endereço cadastrado ainda. Adicione a sede da empresa para aparecer na página pública.
            </p>
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            {items.map((addr) => (
              <article
                key={addr.id}
                className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-title text-title-md text-navy-900">
                    {addr.label || "Endereço"}
                  </h3>
                  {addr.isPrimary && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
                      <Star className="h-3.5 w-3.5" aria-hidden="true" /> Principal
                    </span>
                  )}
                </div>
                <p className="font-body text-body-sm text-light-on-surface">
                  {addr.street}
                  {addr.number ? `, ${addr.number}` : ""}
                  {addr.complement ? ` — ${addr.complement}` : ""}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {[addr.district, addr.city, addr.state].filter(Boolean).join(" · ")}
                </p>
                <p className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                  CEP {addr.zipcode}
                </p>
              </article>
            ))}
          </section>
        )}
      </div>
    </CompanyLayout>
  );
}
