"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { createLead, updateLead } from "@/actions/leads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { leadSchema } from "@/lib/validations";

type UserOption = { id: string; name: string };
type LeadFormValues = z.infer<typeof leadSchema>;
type LeadFormInitial = Partial<LeadFormValues> & { id?: string };
type LeadFormMode = "event" | "crm";

export function LeadForm({
  users,
  lead,
  mode = "event",
  onSaved
}: {
  users: UserOption[];
  lead?: LeadFormInitial;
  mode?: LeadFormMode;
  onSaved?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const form = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      fullName: lead?.fullName ?? "",
      phone: lead?.phone ?? "",
      email: lead?.email ?? "",
      source: lead?.source ?? "Instagram",
      eventType: lead?.eventType ?? (mode === "event" ? "Boda" : "Implementacion CRM"),
      estimatedDate: lead?.estimatedDate ?? "",
      peopleCount: lead?.peopleCount ?? (mode === "event" ? 80 : 5),
      status: lead?.status ?? "Nuevo",
      assignedUserId: lead?.assignedUserId ?? users[0]?.id,
      notes: lead?.notes ?? ""
    }
  });

  const onSubmit = (values: LeadFormValues) => {
    setMessage(null);
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => formData.append(key, String(value ?? "")));
    startTransition(async () => {
      try {
        if (lead?.id) {
          await updateLead(lead.id, formData);
          setMessage({ type: "success", text: "Lead actualizado correctamente." });
        } else {
          await createLead(formData);
          form.reset();
          setMessage({ type: "success", text: "Lead creado correctamente." });
        }
        window.setTimeout(() => onSaved?.(), 350);
      } catch (error) {
        setMessage({ type: "error", text: error instanceof Error ? error.message : "No fue posible guardar el lead." });
      }
    });
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 md:grid-cols-2">
      <Field label="Nombre completo"><Input {...form.register("fullName")} placeholder="Nombre del cliente" /></Field>
      <Field label="Telefono"><Input {...form.register("phone")} placeholder="3001234567" /></Field>
      <Field label="Correo"><Input type="email" {...form.register("email")} placeholder="cliente@email.com" /></Field>
      <Field label="Origen"><Input {...form.register("source")} /></Field>
      <Field label={mode === "event" ? "Tipo de evento" : "Necesidad"}><Input {...form.register("eventType")} /></Field>
      <Field label={mode === "event" ? "Fecha tentativa" : "Fecha estimada"}><Input type="date" {...form.register("estimatedDate")} /></Field>
      <Field label={mode === "event" ? "Personas" : "Alcance"}><Input type="number" {...form.register("peopleCount")} /></Field>
      <Field label="Estado">
        <select className="h-10 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-4 focus:ring-[#fed488]/25" {...form.register("status")}>
          <option>Nuevo</option>
          <option>Contactado</option>
          <option>Calificado</option>
          <option>Visita agendada</option>
          <option>Reserva tentativa</option>
          <option>Convertido</option>
          <option>Descartado</option>
        </select>
      </Field>
      <Field label="Responsable">
        <select className="h-10 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-4 focus:ring-[#fed488]/25" {...form.register("assignedUserId")}>
          {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
        </select>
      </Field>
      <Field label="Notas" className="md:col-span-2"><Textarea {...form.register("notes")} /></Field>
      {message && (
        <div className={`md:col-span-2 rounded-lg border px-3 py-2 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
          {message.text}
        </div>
      )}
      <div className="md:col-span-2 flex justify-end">
        <Button type="submit" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} {lead?.id ? "Guardar cambios" : "Crear lead"}</Button>
      </div>
    </form>
  );
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return <div className={className}><Label>{label}</Label><div className="mt-1.5">{children}</div></div>;
}
