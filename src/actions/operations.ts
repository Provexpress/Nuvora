"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertRoles } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

export async function updateOperationalStatus(formData: FormData) {
  const user = await assertRoles(["Administrador", "Operativo"]);
  const opportunityId = String(formData.get("opportunityId") ?? "");
  const operationalStatus = String(formData.get("operationalStatus") ?? "");
  const returnTo = String(formData.get("returnTo") ?? "");

  const safePath = safeReturnTo(returnTo);
  let target = withFeedback(safePath, "ok", "Estado operativo actualizado.");
  try {
    if (!opportunityId || !operationalStatus) {
      throw new Error("Datos operativos incompletos.");
    }
    await prisma.opportunity.update({
      where: { id: opportunityId },
      data: { operationalStatus }
    });
    await recordAudit({
      userId: user.id,
      entityType: "Opportunity",
      entityId: opportunityId,
      action: "operational_status",
      summary: `Estado operativo actualizado a ${operationalStatus}`
    });
    revalidateOperationViews();
  } catch (error) {
    target = withFeedback(safePath, "error", error instanceof Error ? error.message : "No fue posible actualizar el estado operativo.");
  }
  redirect(target);
}

export async function completeOperationalTask(activityId: string, formData?: FormData) {
  const user = await assertRoles(["Administrador", "Operativo"]);
  const activity = await prisma.activity.update({
    where: { id: activityId },
    data: { status: "Finalizada" }
  });

  await recordAudit({
    userId: user.id,
    entityType: "Opportunity",
    entityId: activity.opportunityId,
    action: "complete_task",
    summary: `Tarea operativa completada: ${activity.title}`
  });
  revalidateOperationViews();
  redirect(withFeedback(safeReturnTo(formData ? String(formData.get("returnTo") ?? "") : ""), "ok", "Tarea operativa finalizada."));
}

export async function createOperationalTask(formData: FormData) {
  const user = await assertRoles(["Administrador", "Operativo"]);
  const opportunityId = String(formData.get("opportunityId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  const title = String(formData.get("title") ?? "");
  const activityDate = String(formData.get("activityDate") ?? "");
  const returnTo = String(formData.get("returnTo") ?? "");

  const safePath = safeReturnTo(returnTo);
  let target = withFeedback(safePath, "ok", "Tarea operativa creada correctamente.");
  try {
    if (!opportunityId || !userId || !title || !activityDate) {
      throw new Error("Faltan datos para crear la tarea operativa.");
    }
    const activity = await prisma.activity.create({
      data: {
        opportunityId,
        userId,
        title,
        description: String(formData.get("description") ?? "") || null,
        activityDate: new Date(activityDate),
        type: "Operacion",
        status: "Pendiente"
      }
    });
    await recordAudit({
      userId: user.id,
      entityType: "Opportunity",
      entityId: opportunityId,
      action: "create_task",
      summary: `Tarea operativa creada: ${activity.title}`
    });
    revalidateOperationViews();
  } catch (error) {
    target = withFeedback(safePath, "error", error instanceof Error ? error.message : "No fue posible crear la tarea operativa.");
  }
  redirect(target);
}

function revalidateOperationViews() {
  revalidatePath("/operacion");
  revalidatePath("/operacion/[id]", "page");
  revalidatePath("/asignaciones");
  revalidatePath("/dashboard");
  revalidatePath("/agenda");
}

function safeReturnTo(value?: string) {
  if (value?.startsWith("/operacion")) return value;
  if (value?.startsWith("/alistamiento")) return value;
  return "/operacion";
}

function withFeedback(path: string, type: "ok" | "error", message: string) {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${type}=${encodeURIComponent(message)}`;
}
