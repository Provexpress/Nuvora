"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus } from "lucide-react";
import { createService, renameServiceCategory, toggleService, updateService } from "@/actions/services";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ServiceRecord = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  price: unknown;
  cost: unknown;
  active: boolean;
};

export function CreateServiceDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> Servicio</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Crear servicio</DialogTitle></DialogHeader>
        <ServiceForm onSubmit={createService} onSaved={() => { setOpen(false); router.refresh(); }} />
      </DialogContent>
    </Dialog>
  );
}

export function EditServiceDialog({ service }: { service: ServiceRecord }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" size="sm"><Pencil className="h-4 w-4" /> Editar</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Editar servicio</DialogTitle></DialogHeader>
        <ServiceForm service={service} onSubmit={(formData) => updateService(service.id, formData)} onSaved={() => { setOpen(false); router.refresh(); }} />
      </DialogContent>
    </Dialog>
  );
}

export function ToggleServiceButton({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => startTransition(async () => {
          setMessage(null);
          try {
            await toggleService(id, !active);
            setMessage({ type: "success", text: active ? "Servicio desactivado." : "Servicio activado." });
            router.refresh();
          } catch (actionError) {
            setMessage({ type: "error", text: actionError instanceof Error ? actionError.message : "No fue posible cambiar el estado." });
          }
        })}
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        {active ? "Desactivar" : "Activar"}
      </Button>
      {message && <p className={`mt-2 text-xs ${message.type === "success" ? "text-emerald-700" : "text-rose-700"}`}>{message.text}</p>}
    </div>
  );
}

export function CategoryManagerDialog({ categories }: { categories: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline">Categorias</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Editar categoria</DialogTitle></DialogHeader>
        <form
          action={(formData) => startTransition(async () => {
            setMessage(null);
            try {
              await renameServiceCategory(formData);
              setMessage({ type: "success", text: "Categoria actualizada." });
              router.refresh();
              window.setTimeout(() => setOpen(false), 300);
            } catch (actionError) {
              setMessage({ type: "error", text: actionError instanceof Error ? actionError.message : "No fue posible actualizar la categoria." });
            }
          })}
          className="grid gap-4"
        >
          <Field label="Categoria actual">
            <select name="from" required className="h-10 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm">
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </Field>
          <Field label="Nuevo nombre"><Input name="to" required placeholder="Ej. Alimentacion premium" /></Field>
          {message && (
            <div className={`rounded-lg border px-3 py-2 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
              {message.text}
            </div>
          )}
          <div className="flex justify-end">
            <Button type="submit" disabled={pending || categories.length === 0}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar categoria</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ServiceForm({
  service,
  onSubmit,
  onSaved
}: {
  service?: ServiceRecord;
  onSubmit: (formData: FormData) => Promise<void>;
  onSaved: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  return (
    <form
      action={(formData) => startTransition(async () => {
        setMessage(null);
        try {
          await onSubmit(formData);
          setMessage({ type: "success", text: "Servicio guardado correctamente." });
          window.setTimeout(onSaved, 300);
        } catch (actionError) {
          setMessage({ type: "error", text: actionError instanceof Error ? actionError.message : "No fue posible guardar el servicio." });
        }
      })}
      className="grid gap-4 md:grid-cols-2"
    >
      <Field label="Nombre"><Input name="name" defaultValue={service?.name ?? ""} required /></Field>
      <Field label="Categoria"><Input name="category" defaultValue={service?.category ?? ""} required /></Field>
      <Field label="Precio venta"><Input name="price" type="number" min="0" defaultValue={service ? Number(service.price) : 0} /></Field>
      <Field label="Costo"><Input name="cost" type="number" min="0" defaultValue={service ? Number(service.cost) : 0} /></Field>
      <Field label="Activo">
        <select name="active" defaultValue={String(service?.active ?? true)} className="h-10 w-full rounded-lg border border-[#c3c8c1] bg-white/90 px-3 text-sm">
          <option value="true">Activo</option>
          <option value="false">Inactivo</option>
        </select>
      </Field>
      <Field label="Descripcion"><Textarea name="description" defaultValue={service?.description ?? ""} /></Field>
      {message && (
        <div className={`md:col-span-2 rounded-lg border px-3 py-2 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
          {message.text}
        </div>
      )}
      <div className="md:col-span-2 flex justify-end">
        <Button type="submit" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Guardar</Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label>{label}</Label><div className="mt-1.5">{children}</div></div>;
}
