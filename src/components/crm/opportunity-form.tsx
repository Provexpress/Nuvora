"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, Loader2 } from "lucide-react";
import { createOpportunityFromLead } from "@/actions/leads";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function OpportunityForm({
  lead,
  stages,
  users
}: {
  lead: { id: string; fullName: string; eventType: string };
  stages: { id: string; name: string }[];
  users: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline"><BriefcaseBusiness className="h-4 w-4" /> Oportunidad</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Crear oportunidad para {lead.fullName}</DialogTitle></DialogHeader>
        <form
          action={(formData) => startTransition(async () => {
            setMessage(null);
            try {
              await createOpportunityFromLead(formData);
              setMessage({ type: "success", text: "Lead convertido en oportunidad." });
              router.refresh();
              window.setTimeout(() => setOpen(false), 350);
            } catch (actionError) {
              setMessage({ type: "error", text: actionError instanceof Error ? actionError.message : "No fue posible crear la oportunidad." });
            }
          })}
          className="grid gap-4 md:grid-cols-2"
        >
          <input type="hidden" name="leadId" value={lead.id} />
          <Field label="Titulo"><Input name="title" defaultValue={`${lead.eventType} - ${lead.fullName}`} /></Field>
          <Field label="Etapa">
            <Select name="stageId">{stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}</Select>
          </Field>
          <Field label="Valor estimado"><Input name="estimatedValue" type="number" defaultValue={12000000} /></Field>
          <Field label="Prioridad"><Select name="priority"><option>Alta</option><option>Media</option><option>Baja</option></Select></Field>
          <Field label="Cierre esperado"><Input name="expectedCloseDate" type="date" /></Field>
          <Field label="Responsable"><Select name="assignedUserId">{users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}</Select></Field>
          <Field label="Notas" className="md:col-span-2"><Textarea name="notes" /></Field>
          {message && (
            <div className={`md:col-span-2 rounded-lg border px-3 py-2 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
              {message.text}
            </div>
          )}
          <div className="md:col-span-2 flex justify-end">
            <Button disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Crear</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`h-10 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm outline-none ${className ?? ""}`} {...props} />;
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return <div className={className}><Label>{label}</Label><div className="mt-1.5">{children}</div></div>;
}
