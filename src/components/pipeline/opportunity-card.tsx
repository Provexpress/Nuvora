"use client";

import { CSS } from "@dnd-kit/utilities";
import { useSortable } from "@dnd-kit/sortable";
import Link from "next/link";
import { CalendarDays, GripVertical, User } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { StatusBadge } from "@/components/crm/status-badge";
import { StageSelect } from "@/components/pipeline/stage-select";
import { formatCurrency } from "@/lib/utils";

export type PipelineOpportunity = {
  id: string;
  leadId: string;
  stageId: string;
  title: string;
  estimatedValue: number;
  priority: string;
  expectedCloseDate: string | null;
  operationCode: string | null;
  operationalStatus: string | null;
  closedAt: string | null;
  lead: { fullName: string; eventType: string; estimatedDate: string | null; peopleCount: number };
  assignedUser: { name: string } | null;
  nextActivity: { title: string; activityDate: string } | null;
};

type StageOption = { id: string; name: string };

export function OpportunityCard({ opportunity, stages }: { opportunity: PipelineOpportunity; stages: StageOption[] }) {
  const locked = Boolean(opportunity.operationCode || opportunity.operationalStatus || opportunity.closedAt);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: opportunity.id, disabled: locked });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <motion.div
      layout
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: locked ? 0 : -3 }}
      className={`rounded-xl border border-[#c3c8c1]/80 bg-white p-4 shadow-sm transition ${isDragging ? "opacity-70 ring-2 ring-[#fed488]" : ""} ${locked ? "bg-[#f5f3f3]" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-primary">{opportunity.title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{opportunity.lead.fullName} · {opportunity.lead.eventType}</p>
        </div>
        <button
          className={`rounded-lg p-1 text-muted-foreground hover:bg-[#fff6df] hover:text-[#775a19] ${locked ? "cursor-not-allowed opacity-50" : "cursor-grab"}`}
          {...(!locked ? attributes : {})}
          {...(!locked ? listeners : {})}
          aria-label={locked ? "Oportunidad bloqueada" : "Mover oportunidad"}
          disabled={locked}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      </div>
      <Link href={`/pipeline/${opportunity.id}`} className="mt-3 inline-flex text-xl font-semibold tracking-tight text-primary hover:text-[#775a19]">
        {formatCurrency(opportunity.estimatedValue)}
      </Link>
      <div className="mt-3 flex flex-wrap gap-2">
        <StatusBadge value={opportunity.priority} />
        <StatusBadge value={locked ? opportunity.operationalStatus ?? "Bloqueado comercial" : "Activo"} />
      </div>
      {opportunity.operationCode && <p className="mt-2 inline-flex rounded-full bg-[#fff6df] px-2 py-1 text-xs font-semibold text-[#775a19]">{opportunity.operationCode}</p>}
      <div className="mt-4 space-y-2 rounded-lg border border-[#c3c8c1]/70 bg-[#fbf9f8] p-3 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5 text-[#775a19]" />
          {opportunity.lead.estimatedDate ? format(new Date(opportunity.lead.estimatedDate), "dd MMM yyyy", { locale: es }) : "Sin fecha tentativa"}
        </p>
        <p className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded-full bg-[#775a19]/20" />
          {opportunity.lead.peopleCount} invitados
        </p>
        <p className="flex items-center gap-2">
          <User className="h-3.5 w-3.5 text-[#775a19]" />
          {opportunity.assignedUser?.name ?? "Sin responsable"}
        </p>
        <p className="flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5 text-[#775a19]" />
          {opportunity.nextActivity ? `Proxima: ${opportunity.nextActivity.title}` : "Sin proxima actividad"}
        </p>
      </div>
      <div className="mt-3">
        <StageSelect opportunityId={opportunity.id} currentStageId={opportunity.stageId} stages={stages} disabled={locked} compact />
      </div>
      <div className="mt-3 flex gap-2">
        <Link href={`/pipeline/${opportunity.id}`} className="rounded-lg border border-[#c3c8c1]/80 px-2.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-[#fff6df]">
          Ver oportunidad
        </Link>
        <Link href={`/cotizaciones?opportunityId=${opportunity.id}`} className="rounded-lg border border-[#c3c8c1]/80 px-2.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-[#fff6df]">
          Cotizar
        </Link>
      </div>
    </motion.div>
  );
}
