"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { moveOpportunity } from "@/actions/opportunities";

type StageOption = { id: string; name: string };

export function StageSelect({
  opportunityId,
  currentStageId,
  stages,
  disabled = false,
  compact = false
}: {
  opportunityId: string;
  currentStageId: string;
  stages: StageOption[];
  disabled?: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [stageId, setStageId] = useState(currentStageId);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  return (
    <div className={compact ? "space-y-1" : "space-y-2"}>
      <div className="flex items-center gap-2">
        <select
          value={stageId}
          disabled={disabled || pending}
          className="h-9 min-w-0 flex-1 rounded-lg border border-[#c3c8c1]/80 bg-white px-2 text-xs font-semibold text-primary outline-none transition focus:border-[#775a19] focus:ring-4 focus:ring-[#fed488]/25 disabled:opacity-60"
          onChange={(event) => {
            const nextStageId = event.target.value;
            const previousStageId = stageId;
            setStageId(nextStageId);
            setError(null);
            setSuccess(null);
            startTransition(async () => {
              try {
                await moveOpportunity(opportunityId, nextStageId);
                setSuccess("Etapa actualizada.");
                router.refresh();
              } catch (actionError) {
                setStageId(previousStageId);
                setError(actionError instanceof Error ? actionError.message : "No fue posible cambiar la etapa.");
              }
            });
          }}
        >
          {stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
        </select>
        {pending && <Loader2 className="h-4 w-4 animate-spin text-[#775a19]" />}
      </div>
      {error && <p className="text-xs text-rose-700">{error}</p>}
      {success && <p className="text-xs text-emerald-700">{success}</p>}
    </div>
  );
}
