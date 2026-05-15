"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Plus } from "lucide-react";
import { LeadForm } from "@/components/crm/lead-form";
import { OpportunityForm } from "@/components/crm/opportunity-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type UserOption = { id: string; name: string };
type StageOption = { id: string; name: string };
type LeadRow = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  source: string;
  eventType: string;
  estimatedDate: string;
  peopleCount: number;
  status: string;
  notes: string;
  assignedUserId: string;
  assignedUserName: string | null;
  opportunities: number;
};

export function CreateLeadDialog({ users, mode }: { users: UserOption[]; mode: "event" | "crm" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="h-4 w-4" /> Nuevo lead</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Crear lead</DialogTitle></DialogHeader>
        <LeadForm users={users} mode={mode} onSaved={() => { setOpen(false); router.refresh(); }} />
      </DialogContent>
    </Dialog>
  );
}

export function LeadRowActions({ lead, users, stages, mode }: { lead: LeadRow; users: UserOption[]; stages: StageOption[]; mode: "event" | "crm" }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="sm" variant="outline">
        <Link href={`/leads/${lead.id}`}><Eye className="h-4 w-4" /> Ficha</Link>
      </Button>
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogTrigger asChild><Button size="sm" variant="outline"><Pencil className="h-4 w-4" /> Editar</Button></DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Editar lead</DialogTitle></DialogHeader>
          <LeadForm users={users} lead={lead} mode={mode} onSaved={() => { setEditOpen(false); router.refresh(); }} />
        </DialogContent>
      </Dialog>
      <OpportunityForm lead={lead} users={users} stages={stages} />
    </div>
  );
}
