"use client";

import { CSS } from "@dnd-kit/utilities";
import { useSortable } from "@dnd-kit/sortable";
import Link from "next/link";
import { CalendarDays, FileText, GripVertical, MoreHorizontal, PhoneCall, Trophy, User, XCircle } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { moveOpportunity } from "@/actions/opportunities";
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
  const router = useRouter();
  const locked = Boolean(opportunity.operationCode || opportunity.operationalStatus || opportunity.closedAt);
  const lostStage = stages.find((stage) => stage.name === "Perdido");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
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
        <div className="flex items-center gap-1">
          <details className="relative">
            <summary className="list-none rounded-lg p-1 text-muted-foreground transition hover:bg-[#fff6df] hover:text-[#775a19]" aria-label="Acciones de oportunidad">
              <MoreHorizontal className="h-4 w-4" />
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-[#c3c8c1]/80 bg-white p-2 text-xs shadow-lg">
              <MenuLink href={`/pipeline/${opportunity.id}`} icon={<User className="h-3.5 w-3.5" />} label="Abrir detalle" />
              <MenuLink href={`/pipeline/${opportunity.id}`} icon={<User className="h-3.5 w-3.5" />} label="Editar datos clave" />
              <MenuLink href={`/cotizaciones?opportunityId=${opportunity.id}`} icon={<FileText className="h-3.5 w-3.5" />} label="Crear cotizacion" />
              <MenuLink href={`/agenda?opportunityId=${opportunity.id}`} icon={<PhoneCall className="h-3.5 w-3.5" />} label="Agendar seguimiento" />
              <MenuLink href={`/cotizaciones?opportunityId=${opportunity.id}`} icon={<Trophy className="h-3.5 w-3.5" />} label="Ganar desde cotizacion" />
              <button
                type="button"
                disabled={locked || pending || !lostStage}
                onClick={() => {
                  if (!lostStage || !confirm("¿Marcar esta oportunidad como perdida?")) return;
                  setError(null);
                  startTransition(async () => {
                    try {
                      await moveOpportunity(opportunity.id, lostStage.id);
                      router.refresh();
                    } catch (actionError) {
                      setError(actionError instanceof Error ? actionError.message : "No fue posible marcarla como perdida.");
                    }
                  });
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                {pending ? "Actualizando..." : "Marcar perdida"}
              </button>
            </div>
          </details>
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
      {error && <p className="mt-2 rounded-lg bg-rose-50 px-2 py-1 text-xs text-rose-700">{error}</p>}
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

function MenuLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-lg px-2 py-2 font-semibold text-primary transition hover:bg-[#fff6df]">
      {icon}
      {label}
    </Link>
  );
}
