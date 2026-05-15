"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors, closestCorners, useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { motion } from "framer-motion";
import { moveOpportunity } from "@/actions/opportunities";
import { PipelineOpportunity, OpportunityCard } from "@/components/pipeline/opportunity-card";
import { formatCurrency } from "@/lib/utils";

type Stage = { id: string; name: string; color: string; opportunities: PipelineOpportunity[] };

export function PipelineBoard({ stages }: { stages: Stage[] }) {
  const [localStages, setLocalStages] = useState(stages);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [, startTransition] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const stageIds = useMemo(() => new Set(localStages.map((stage) => stage.id)), [localStages]);

  useEffect(() => {
    setLocalStages(stages);
  }, [stages]);

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    const from = localStages.find((stage) => stage.opportunities.some((item) => item.id === activeId));
    const to = localStages.find((stage) => stage.id === overId || stage.opportunities.some((item) => item.id === overId));
    if (!from || !to || from.id === to.id) return;
    const moving = from.opportunities.find((item) => item.id === activeId);
    if (!moving) return;
    if (moving.operationCode || moving.operationalStatus || moving.closedAt) return;
    const previousStages = localStages;
    setMessage(null);
    setLocalStages((current) =>
      current.map((stage) => {
        if (stage.id === from.id) return { ...stage, opportunities: stage.opportunities.filter((item) => item.id !== activeId) };
        if (stage.id === to.id) return { ...stage, opportunities: [{ ...moving, stageId: to.id }, ...stage.opportunities] };
        return stage;
      })
    );
    if (stageIds.has(to.id)) {
      startTransition(async () => {
        try {
          await moveOpportunity(activeId, to.id);
          setMessage({ type: "success", text: `Oportunidad movida a ${to.name}.` });
        } catch (error) {
          setLocalStages(previousStages);
          setMessage({ type: "error", text: error instanceof Error ? error.message : "No fue posible mover la oportunidad." });
        }
      });
    }
  };

  return (
    <div className="space-y-3">
      {message && (
        <div className={`rounded-xl border px-4 py-3 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
          {message.text}
        </div>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
        <div className="flex gap-5 overflow-x-auto pb-4 scrollbar-thin">
          {localStages.map((stage, index) => <PipelineColumn key={stage.id} stage={stage} stages={localStages.map((item) => ({ id: item.id, name: item.name }))} index={index} />)}
        </div>
      </DndContext>
    </div>
  );
}

function PipelineColumn({ stage, stages, index }: { stage: Stage; stages: Array<{ id: string; name: string }>; index: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  const total = stage.opportunities.reduce((sum, item) => sum + item.estimatedValue, 0);
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      ref={setNodeRef}
      className={`min-h-[560px] w-80 shrink-0 rounded-2xl border border-[#c3c8c1]/80 bg-white/60 p-3 shadow-estate backdrop-blur-sm ${isOver ? "ring-2 ring-[#fed488]" : ""}`}
    >
      <div className="mb-3 rounded-xl border border-[#c3c8c1]/70 bg-[#fbf9f8] p-3">
        <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: stage.color }} />
          <h2 className="text-sm font-semibold text-primary">{stage.name}</h2>
        </div>
        <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-[#775a19]">{stage.opportunities.length}</span>
        </div>
        <p className="mt-2 text-xs font-semibold text-muted-foreground">{formatCurrency(total)}</p>
      </div>
      <SortableContext items={stage.opportunities.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-3">
          {stage.opportunities.map((opportunity) => <OpportunityCard key={opportunity.id} opportunity={opportunity} stages={stages} />)}
        </div>
      </SortableContext>
    </motion.section>
  );
}
