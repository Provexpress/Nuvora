"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { updateUserRoleInline } from "@/actions/users";
import { Button } from "@/components/ui/button";

type RoleOption = { id: string; name: string };

export function UserRoleControl({ userId, currentRoleId, roles }: { userId: string; currentRoleId: string; roles: RoleOption[] }) {
  const router = useRouter();
  const [roleId, setRoleId] = useState(currentRoleId);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <select value={roleId} onChange={(event) => setRoleId(event.target.value)} className="h-10 min-w-0 flex-1 rounded-md border bg-white px-3 text-sm">
          {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
        </select>
        <Button
          variant="outline"
          size="sm"
          disabled={pending || roleId === currentRoleId}
          onClick={() => startTransition(async () => {
            setMessage(null);
            try {
              const result = await updateUserRoleInline(userId, roleId);
              setMessage({ type: "success", text: result.message });
              router.refresh();
            } catch (error) {
              setMessage({ type: "error", text: error instanceof Error ? error.message : "No fue posible actualizar el rol." });
            }
          })}
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          Cambiar rol
        </Button>
      </div>
      {message && <p className={`text-xs ${message.type === "success" ? "text-emerald-700" : "text-rose-700"}`}>{message.text}</p>}
    </div>
  );
}
