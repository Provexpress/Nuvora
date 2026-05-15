"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { CalendarDays, FilePlus2, Loader2, Plus, Trash2 } from "lucide-react";
import { createQuote } from "@/actions/quotes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency } from "@/lib/utils";

type OpportunityOption = { id: string; title: string; lead: { fullName: string; eventType: string } };
type ServiceOption = { id: string; name: string; category: string; price: number; cost: number };
type QuoteItemState = { serviceItemId?: string; description: string; quantity: number; unitPrice: number; unitCost: number };
type QuoteMode = "event" | "crm";

const eventTemplates: Record<string, string[]> = {
  Boda: ["Alquiler de espacio", "Decoracion base", "Flores", "Sonido", "Alimentacion", "Fotografia"],
  "Evento empresarial": ["Alquiler de espacio", "Sonido", "Alimentacion", "Mobiliario", "Personal de apoyo"],
  Cumpleanos: ["Alquiler de espacio", "Decoracion base", "Alimentacion", "Estacion de bebidas"],
  "Celebracion privada": ["Zona privada", "Alimentacion", "Mobiliario", "Personal de apoyo"],
  "Evento campestre": ["Alquiler de espacio", "Montaje especial", "Alimentacion", "Estacion de bebidas", "Personal de apoyo"]
};

const crmTemplates: Record<string, string[]> = {
  "Implementacion CRM": ["Diagnostico comercial", "Implementacion CRM", "Capacitacion por rol", "Reporte gerencial avanzado"],
  "Automatizacion comercial": ["Diagnostico comercial", "Automatizacion de seguimiento", "Capacitacion por rol"],
  "Reporte gerencial": ["Diagnostico comercial", "Reporte gerencial avanzado"],
  "Soporte y adopcion": ["Capacitacion por rol", "Soporte mensual"]
};

export function QuoteForm({
  opportunities,
  services,
  canManageCosts,
  mode = "event",
  initialOpportunityId,
  autoOpen = false
}: {
  opportunities: OpportunityOption[];
  services: ServiceOption[];
  canManageCosts: boolean;
  mode?: QuoteMode;
  initialOpportunityId?: string;
  autoOpen?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(autoOpen);
  const templates = mode === "event" ? eventTemplates : crmTemplates;
  const [opportunityId, setOpportunityId] = useState(initialOpportunityId && opportunities.some((item) => item.id === initialOpportunityId) ? initialOpportunityId : opportunities[0]?.id ?? "");
  const [title, setTitle] = useState("Cotizacion comercial");
  const [status, setStatus] = useState("Borrador");
  const [discount, setDiscount] = useState(0);
  const [targetMargin, setTargetMargin] = useState(35);
  const [validUntil, setValidUntil] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 15);
    return date.toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<QuoteItemState[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [inlineMessage, setInlineMessage] = useState<string | null>(null);
  const validUntilRef = useRef<HTMLInputElement>(null);
  const selectedOpportunity = opportunities.find((item) => item.id === opportunityId);
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0), [items]);
  const costSubtotal = useMemo(() => items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0), [items]);
  const total = Math.max(subtotal - discount, 0);
  const profit = total - costSubtotal;
  const margin = total > 0 ? (profit / total) * 100 : 0;
  const discountTooHigh = discount > subtotal;
  const customItemMissingCost = items.some((item) => !item.serviceItemId && item.unitCost <= 0);
  const validationHint = !opportunityId
    ? "Selecciona una oportunidad."
    : title.trim().length < 3
      ? "Escribe un titulo para la cotizacion."
      : !validUntil
        ? "Selecciona la vigencia de la cotizacion."
        : items.length === 0
          ? "Agrega al menos un servicio o item personalizado."
          : discountTooHigh
            ? "El descuento no puede superar el subtotal."
            : null;

  useEffect(() => {
    if (initialOpportunityId && opportunities.some((item) => item.id === initialOpportunityId)) {
      setOpportunityId(initialOpportunityId);
      if (autoOpen) setOpen(true);
    }
  }, [autoOpen, initialOpportunityId, opportunities]);

  const addService = (service: ServiceOption) => {
    setInlineMessage(null);
    setItems((current) => {
      const existingIndex = current.findIndex((item) => item.serviceItemId === service.id);
      if (existingIndex >= 0) {
        setInlineMessage("El servicio ya estaba en la cotizacion; aumente la cantidad si necesita repetirlo.");
        return current;
      }

      return [
        ...current,
        {
          serviceItemId: service.id,
          description: service.name,
          quantity: mode === "event" && service.category === "Catering" ? 80 : 1,
          unitPrice: service.price,
          unitCost: service.cost
        }
      ];
    });
  };

  const applyTemplate = (name: string) => {
    const names = templates[name] ?? [];
    const normalizedNames = names.map(normalizeTemplateName);
    const next = services
      .filter((service) => normalizedNames.includes(normalizeTemplateName(service.name)))
      .map((service) => ({
        serviceItemId: service.id,
        description: service.name,
        quantity: mode === "event" && (service.category === "Catering" || service.name === "Mobiliario") ? 80 : 1,
        unitPrice: service.price,
        unitCost: service.cost
      }));
    setTitle(`Cotizacion ${name}`);
    setItems(next);
  };

  const submit = () => {
    startTransition(async () => {
      setError(null);
      if (!opportunityId) {
        setError("Selecciona una oportunidad antes de guardar.");
        return;
      }
      if (title.trim().length < 3) {
        setError("El titulo de la cotizacion es obligatorio.");
        return;
      }
      if (!validUntil) {
        setError("Selecciona la fecha de vigencia de la cotizacion.");
        return;
      }
      if (items.length === 0) {
        setError("Agrega al menos un servicio o item personalizado.");
        return;
      }
      try {
        const quote = await createQuote({ opportunityId, title, status, discount, validUntil, notes, items });
        setOpen(false);
        if (quote?.id) {
          window.open(`/cotizaciones/${quote.id}/pdf`, "_blank", "noopener,noreferrer");
        }
      } catch (actionError) {
        setError(actionError instanceof Error ? actionError.message : "No fue posible guardar la cotizacion.");
      }
    });
  };

  const addCustomItem = () => {
    setItems((current) => [...current, { description: "Item personalizado", quantity: 1, unitPrice: 0, unitCost: 0 }]);
  };

  const applyTargetMargin = () => {
    setItems((current) =>
      current.map((item) => ({
        ...item,
        unitPrice: item.unitCost > 0 ? priceFromMargin(item.unitCost, targetMargin) : item.unitPrice
      }))
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><FilePlus2 className="h-4 w-4" /> Nueva cotizacion</Button></DialogTrigger>
      <DialogContent className="w-[min(96vw,1120px)]">
        <DialogHeader><DialogTitle>Crear cotizacion para evento</DialogTitle></DialogHeader>
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Oportunidad">
                <select className="h-10 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-4 focus:ring-[#fed488]/25" value={opportunityId} onChange={(event) => setOpportunityId(event.target.value)}>
                  {opportunities.map((item) => <option key={item.id} value={item.id}>{item.title} - {item.lead.fullName}</option>)}
                </select>
              </Field>
              <Field label="Plantilla">
                <select className="h-10 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-4 focus:ring-[#fed488]/25" onChange={(event) => event.target.value && applyTemplate(event.target.value)} defaultValue="">
                  <option value="">Seleccionar plantilla</option>
                  {Object.keys(templates).map((name) => <option key={name}>{name}</option>)}
                </select>
              </Field>
              <Field label="Titulo"><Input value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
              <Field label="Estado">
                <select className="h-10 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-4 focus:ring-[#fed488]/25" value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option>Borrador</option>
                  <option>Enviada</option>
                </select>
              </Field>
              <Field label="Valida hasta">
                <div className="flex gap-2">
                  <Input ref={validUntilRef} type="date" value={validUntil} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setValidUntil(event.target.value)} />
                  <Button type="button" variant="outline" size="icon" aria-label="Abrir calendario" onClick={() => validUntilRef.current?.showPicker?.() ?? validUntilRef.current?.focus()}>
                    <CalendarDays className="h-4 w-4" />
                  </Button>
                </div>
              </Field>
              <Field label="Descuento"><Input type="number" value={discount} onChange={(event) => setDiscount(Number(event.target.value))} /></Field>
              <Field label="Margen objetivo">
                <div className="flex gap-2">
                  <Input type="number" min={0} max={90} value={targetMargin} onChange={(event) => setTargetMargin(Number(event.target.value))} />
                  <Button type="button" variant="outline" onClick={applyTargetMargin}>Aplicar</Button>
                </div>
              </Field>
            </div>
            <div className="overflow-hidden rounded-xl border border-[#c3c8c1]/80 bg-white">
              <div className="grid grid-cols-[1fr_70px_104px_104px_82px_42px] gap-2 border-b border-[#c3c8c1]/70 bg-[#f5f3f3] px-3 py-2 text-xs font-semibold text-muted-foreground">
                <span>Item</span><span>Cant.</span><span>Venta</span><span>Costo</span><span>Margen</span><span />
              </div>
              <div className="divide-y">
                {items.map((item, index) => {
                  const itemTotal = item.quantity * item.unitPrice;
                  const itemCost = item.quantity * item.unitCost;
                  const itemMargin = itemTotal > 0 ? ((itemTotal - itemCost) / itemTotal) * 100 : 0;
                  const canEditCost = canManageCosts || !item.serviceItemId;

                  return (
                    <motion.div layout key={`${item.description}-${index}`} className="grid grid-cols-[1fr_70px_104px_104px_82px_42px] gap-2 p-3">
                      <Input value={item.description} onChange={(event) => setItems((current) => current.map((row, idx) => idx === index ? { ...row, description: event.target.value } : row))} />
                      <Input type="number" value={item.quantity} onChange={(event) => setItems((current) => current.map((row, idx) => idx === index ? { ...row, quantity: Number(event.target.value) } : row))} />
                      <Input type="number" value={item.unitPrice} onChange={(event) => setItems((current) => current.map((row, idx) => idx === index ? { ...row, unitPrice: Number(event.target.value) } : row))} />
                      <Input
                        type="number"
                        value={item.unitCost}
                        disabled={!canEditCost}
                        title={canEditCost ? "Costo estimado para calcular utilidad" : "Costo base bloqueado desde Catalogo"}
                        onChange={(event) => setItems((current) => current.map((row, idx) => idx === index ? { ...row, unitCost: Number(event.target.value) } : row))}
                      />
                      <span className={`flex h-10 items-center justify-end rounded-lg border px-2 text-xs font-semibold ${marginTone(itemMargin)}`}>{itemMargin.toFixed(1)}%</span>
                      <Button type="button" variant="ghost" size="icon" onClick={() => setItems((current) => current.filter((_, idx) => idx !== index))}><Trash2 className="h-4 w-4" /></Button>
                    </motion.div>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button type="button" variant="outline" onClick={addCustomItem}><Plus className="h-4 w-4" /> Item personalizado</Button>
              <p className="text-xs text-muted-foreground">
                Margen objetivo recalcula venta desde costo. La margen real siempre queda calculada por el sistema.
              </p>
            </div>
            {inlineMessage && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">{inlineMessage}</p>}
            <Field label="Notas"><Textarea value={notes} onChange={(event) => setNotes(event.target.value)} /></Field>
          </div>
          <aside className="space-y-4">
            <div className="rounded-xl border border-[#c3c8c1]/80 bg-[#fbf9f8] p-4">
              <p className="text-sm font-semibold text-primary">Servicios activos</p>
              <div className="mt-3 max-h-72 space-y-2 overflow-auto pr-1 scrollbar-thin">
                {services.map((service) => (
                  <button key={service.id} type="button" onClick={() => addService(service)} className="w-full rounded-lg border border-[#c3c8c1]/70 bg-white p-3 text-left text-sm transition hover:-translate-y-0.5 hover:border-[#775a19] hover:shadow-sm">
                    <span className="font-medium">{service.name}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{service.category} - venta {formatCurrency(service.price)}</span>
                    {canManageCosts && <span className="mt-1 block text-xs text-muted-foreground">costo {formatCurrency(service.cost)}</span>}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-[#c3c8c1]/80 bg-primary p-4 text-white shadow-estate">
              <p className="text-sm font-semibold text-[#fed488]">{selectedOpportunity?.lead.eventType ?? "Cotizacion"}</p>
              <div className="mt-3 space-y-2 text-sm">
                <p className="flex justify-between"><span>Subtotal</span><strong>{formatCurrency(subtotal)}</strong></p>
                <p className="flex justify-between"><span>Costo</span><strong>{formatCurrency(costSubtotal)}</strong></p>
                <p className="flex justify-between"><span>Descuento</span><strong>{formatCurrency(discount)}</strong></p>
                <p className="flex justify-between border-t border-white/15 pt-2"><span>Utilidad</span><strong>{formatCurrency(profit)}</strong></p>
                <p className="flex justify-between"><span>Margen</span><strong className={marginTextTone(margin)}>{margin.toFixed(1)}%</strong></p>
                <p className="flex justify-between border-t border-white/15 pt-2 text-base"><span>Total</span><strong>{formatCurrency(total)}</strong></p>
              </div>
              <p className="mt-3 rounded-lg border border-white/15 bg-white/10 p-3 text-xs leading-5 text-white/70">
                El comercial puede definir margen objetivo para sugerir precios. Margen real = utilidad / total neto.
              </p>
              {discountTooHigh && <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">El descuento no puede superar el subtotal.</p>}
              {customItemMissingCost && <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-700">Hay items personalizados con costo cero. Se permite guardar, pero la utilidad puede quedar inflada si falta costeo.</p>}
              {validationHint && !error && <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-700">{validationHint}</p>}
              {error && <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}
              <Button type="button" className="mt-4 w-full bg-[#fed488] text-[#5d4201] hover:bg-[#f6c65f]" onClick={submit} disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar y abrir PDF</Button>
            </div>
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><Label>{label}</Label><div className="mt-1.5">{children}</div></div>;
}

function marginTone(value: number) {
  if (value < 0) return "border-rose-200 bg-rose-50 text-rose-700";
  if (value < 25) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

function marginTextTone(value: number) {
  if (value < 0) return "text-rose-700";
  if (value < 25) return "text-amber-700";
  return "text-emerald-700";
}

function priceFromMargin(cost: number, margin: number) {
  const normalizedMargin = Math.min(Math.max(margin, 0), 90) / 100;
  return Math.round(cost / (1 - normalizedMargin));
}

function normalizeTemplateName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
