"use server";

import { addDays, subDays } from "date-fns";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertRoles } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { buildCateringRequirement, isCateringQuoteItem } from "@/lib/catering";
import { prisma } from "@/lib/prisma";
import { defaultEventTimeline, suggestedSupplier } from "@/lib/event-plan";

export async function generatePreparationPlan(opportunityId: string, formData?: FormData) {
  const user = await assertRoles(["Administrador", "Operativo"]);
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    include: {
      quotes: {
        where: { status: "Aceptada" },
        orderBy: { updatedAt: "desc" },
        take: 1,
        include: { items: { include: { serviceItem: true } } }
      },
      reservations: { orderBy: { reservationDate: "asc" } },
      purchaseTasks: true,
      scheduleItems: true,
      cateringRequirements: true
    }
  });

  if (!opportunity) {
    throw new Error("Oportunidad no encontrada.");
  }

  const quote = opportunity.quotes[0];
  if (!quote) {
    throw new Error("Primero debe existir una cotización aceptada.");
  }

  const reservation = opportunity.reservations[0];
  const dueDate = reservation?.reservationDate ? subDays(reservation.reservationDate, 5) : addDays(new Date(), 5);
  const scheduleDate = reservation?.reservationDate ?? opportunity.expectedCloseDate ?? new Date();
  const cateringQuoteItemIds = new Set(opportunity.cateringRequirements.map((item) => item.quoteItemId).filter(Boolean));
  const cateringItems = quote.items.filter(isCateringQuoteItem).filter((item) => !cateringQuoteItemIds.has(item.id));

  await prisma.$transaction([
    ...(opportunity.purchaseTasks.length > 0
      ? []
      : [
          prisma.purchaseTask.createMany({
            data: quote.items.map((item) => ({
              opportunityId,
              quoteItemId: item.id,
              description: item.description,
              category: item.serviceItem?.category ?? "Servicio",
              quantity: item.quantity,
              estimatedCost: item.totalCost,
              supplier: suggestedSupplier(item.serviceItem?.category ?? item.description),
              status: "Pendiente",
              dueDate,
              notes: `Compra o contratación derivada de ${quote.quoteNumber}.`
            }))
          })
        ]),
    ...(opportunity.scheduleItems.length > 0
      ? []
      : [
          prisma.eventScheduleItem.createMany({
            data: defaultEventTimeline.map((item, index) => ({
              opportunityId,
              scheduleDate,
              title: item.title,
              description: "Bloque sugerido para coordinar el día del evento.",
              startTime: index === 3 && reservation ? reservation.startTime : item.startTime,
              endTime: index === 6 && reservation ? reservation.endTime : item.endTime,
              type: item.type,
              owner: item.owner,
              status: "Pendiente",
              order: index + 1
            }))
          })
        ]),
    ...(cateringItems.length === 0
      ? []
      : [
          prisma.cateringRequirement.createMany({
            data: cateringItems.map((item) => ({
              opportunityId,
              ...buildCateringRequirement(item, reservation?.startTime)
            }))
          })
        ]),
    prisma.opportunity.update({
      where: { id: opportunityId },
      data: { operationalStatus: "Alistamiento en curso" }
    })
  ]);

  await removeDuplicateCateringRequirementsForOpportunity(opportunityId);
  await recordAudit({
    userId: user.id,
    entityType: "Opportunity",
    entityId: opportunityId,
    action: "generate_preparation",
    summary: "Alistamiento generado desde cotización aceptada"
  });
  revalidatePreparationViews();
  redirect(withFeedback(safeReturnTo(formData ? String(formData.get("returnTo") ?? "") : ""), "ok", "Alistamiento generado correctamente."));
}

export async function updatePurchaseTaskStatus(taskId: string, status: string, formData?: FormData) {
  await assertRoles(["Administrador", "Operativo"]);
  const returnTo = safeReturnTo(formData ? String(formData.get("returnTo") ?? "") : "");
  let target = withFeedback(returnTo, "ok", `Compra/contratacion marcada como ${status}.`);
  try {
    const task = await prisma.purchaseTask.update({
      where: { id: taskId },
      data: {
        status,
        purchasedAt: status === "Comprado" || status === "Contratado" ? new Date() : null
      },
      select: { opportunityId: true }
    });
    await refreshOperationalProgress(task.opportunityId);
    revalidatePreparationViews();
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible actualizar la compra.");
  }
  redirect(target);
}

export async function updatePurchaseTask(taskId: string, formData: FormData) {
  await assertRoles(["Administrador", "Operativo"]);
  const returnTo = safeReturnTo(String(formData.get("returnTo") ?? ""));
  let target = withFeedback(returnTo, "ok", "Compra actualizada correctamente.");
  try {
    const task = await prisma.purchaseTask.update({
      where: { id: taskId },
      data: {
        description: String(formData.get("description") ?? "").trim(),
        supplier: String(formData.get("supplier") ?? "").trim() || null,
        quantity: Number(formData.get("quantity") ?? 1),
        estimatedCost: Number(formData.get("estimatedCost") ?? 0),
        dueDate: formData.get("dueDate") ? new Date(String(formData.get("dueDate"))) : null,
        notes: String(formData.get("notes") ?? "").trim() || null
      },
      select: { opportunityId: true }
    });
    await refreshOperationalProgress(task.opportunityId);
    revalidatePreparationViews();
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible actualizar la compra.");
  }
  redirect(target);
}

export async function deletePurchaseTask(taskId: string, formData?: FormData) {
  await assertRoles(["Administrador", "Operativo"]);
  const returnTo = safeReturnTo(formData ? String(formData.get("returnTo") ?? "") : "");
  let target = withFeedback(returnTo, "ok", "Compra eliminada correctamente.");
  try {
    const task = await prisma.purchaseTask.delete({
      where: { id: taskId },
      select: { opportunityId: true }
    });
    await refreshOperationalProgress(task.opportunityId);
    revalidatePreparationViews();
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible eliminar la compra.");
  }
  redirect(target);
}

export async function updateScheduleItemStatus(itemId: string, status: string, formData?: FormData) {
  await assertRoles(["Administrador", "Operativo"]);
  const returnTo = safeReturnTo(formData ? String(formData.get("returnTo") ?? "") : "");
  let target = withFeedback(returnTo, "ok", `Bloque de cronograma marcado como ${status}.`);
  try {
    const item = await prisma.eventScheduleItem.update({
      where: { id: itemId },
      data: { status },
      select: { opportunityId: true }
    });
    await refreshOperationalProgress(item.opportunityId);
    revalidatePreparationViews();
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible actualizar el cronograma.");
  }
  redirect(target);
}

export async function updateScheduleItem(itemId: string, formData: FormData) {
  await assertRoles(["Administrador", "Operativo"]);
  const returnTo = safeReturnTo(String(formData.get("returnTo") ?? ""));
  let target = withFeedback(returnTo, "ok", "Bloque de cronograma actualizado.");
  try {
    const item = await prisma.eventScheduleItem.update({
      where: { id: itemId },
      data: {
        title: String(formData.get("title") ?? "").trim(),
        startTime: String(formData.get("startTime") ?? ""),
        endTime: String(formData.get("endTime") ?? ""),
        type: String(formData.get("type") ?? "").trim(),
        owner: String(formData.get("owner") ?? "").trim() || null,
        description: String(formData.get("description") ?? "").trim() || null
      },
      select: { opportunityId: true }
    });
    await refreshOperationalProgress(item.opportunityId);
    revalidatePreparationViews();
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible actualizar el cronograma.");
  }
  redirect(target);
}

export async function deleteScheduleItem(itemId: string, formData?: FormData) {
  await assertRoles(["Administrador", "Operativo"]);
  const returnTo = safeReturnTo(formData ? String(formData.get("returnTo") ?? "") : "");
  let target = withFeedback(returnTo, "ok", "Bloque eliminado correctamente.");
  try {
    const item = await prisma.eventScheduleItem.delete({
      where: { id: itemId },
      select: { opportunityId: true }
    });
    await refreshOperationalProgress(item.opportunityId);
    revalidatePreparationViews();
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible eliminar el bloque.");
  }
  redirect(target);
}

export async function moveScheduleItem(itemId: string, direction: "up" | "down", formData?: FormData) {
  await assertRoles(["Administrador", "Operativo"]);
  const returnTo = safeReturnTo(formData ? String(formData.get("returnTo") ?? "") : "");
  let target = withFeedback(returnTo, "ok", "Orden del cronograma actualizado.");
  try {
    const current = await prisma.eventScheduleItem.findUnique({ where: { id: itemId } });
    if (!current) throw new Error("Bloque de cronograma no encontrado.");
    const sibling = await prisma.eventScheduleItem.findFirst({
      where: {
        opportunityId: current.opportunityId,
        order: direction === "up" ? { lt: current.order } : { gt: current.order }
      },
      orderBy: { order: direction === "up" ? "desc" : "asc" }
    });
    if (!sibling) throw new Error("El bloque ya esta en el limite del cronograma.");
    await prisma.$transaction([
      prisma.eventScheduleItem.update({ where: { id: current.id }, data: { order: sibling.order } }),
      prisma.eventScheduleItem.update({ where: { id: sibling.id }, data: { order: current.order } })
    ]);
    revalidatePreparationViews();
  } catch (error) {
    target = withFeedback(returnTo, "error", error instanceof Error ? error.message : "No fue posible reordenar el cronograma.");
  }
  redirect(target);
}

export async function closePreparedEvent(opportunityId: string, formData?: FormData) {
  const user = await assertRoles(["Administrador", "Operativo"]);
  await prisma.$transaction([
    prisma.opportunity.update({
      where: { id: opportunityId },
      data: {
        operationalStatus: "Finalizado",
        closedAt: new Date()
      }
    }),
    prisma.activity.updateMany({
      where: { opportunityId, type: { in: ["Operacion", "Operación", "OperaciÃ³n"] }, status: { not: "Finalizada" } },
      data: { status: "Finalizada" }
    }),
    prisma.lead.updateMany({
      where: { opportunities: { some: { id: opportunityId } } },
      data: { status: "Evento finalizado" }
    })
  ]);

  await recordAudit({
    userId: user.id,
    entityType: "Opportunity",
    entityId: opportunityId,
    action: "close",
    summary: "Evento finalizado y cerrado operativamente"
  });
  revalidatePreparationViews();
  redirect(withFeedback(safeReturnTo(formData ? String(formData.get("returnTo") ?? "") : ""), "ok", "Evento cerrado correctamente."));
}

function revalidatePreparationViews() {
  revalidatePath("/alistamiento");
  revalidatePath("/operacion");
  revalidatePath("/operacion/[id]", "page");
  revalidatePath("/dashboard");
  revalidatePath("/reportes");
  revalidatePath("/leads");
}

async function removeDuplicateCateringRequirementsForOpportunity(opportunityId: string) {
  const requirements = await prisma.cateringRequirement.findMany({
    where: { opportunityId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      quoteItemId: true,
      title: true,
      category: true,
      serviceTime: true
    }
  });

  const seen = new Set<string>();
  const duplicates: string[] = [];

  for (const item of requirements) {
    const key = item.quoteItemId ?? `${item.title}|${item.category}|${item.serviceTime ?? ""}`;
    if (seen.has(key)) {
      duplicates.push(item.id);
    } else {
      seen.add(key);
    }
  }

  if (duplicates.length > 0) {
    await prisma.cateringRequirement.deleteMany({
      where: { id: { in: duplicates } }
    });
  }
}

function safeReturnTo(value?: string) {
  if (value?.startsWith("/operacion")) return value;
  if (value?.startsWith("/alistamiento")) return value;
  return "/alistamiento";
}

async function refreshOperationalProgress(opportunityId: string) {
  const [purchases, schedule] = await Promise.all([
    prisma.purchaseTask.findMany({ where: { opportunityId }, select: { status: true } }),
    prisma.eventScheduleItem.findMany({ where: { opportunityId }, select: { status: true } })
  ]);
  const purchaseDone = ["Comprado", "Contratado", "No requerido"];
  const scheduleDone = ["Ejecutado", "Finalizado"];
  const purchasesReady = purchases.length > 0 && purchases.every((task) => purchaseDone.includes(task.status));
  const scheduleReady = schedule.length > 0 && schedule.every((item) => scheduleDone.includes(item.status));

  await prisma.opportunity.update({
    where: { id: opportunityId },
    data: { operationalStatus: purchasesReady && scheduleReady ? "Listo para ejecucion" : "Alistamiento en curso" }
  });
}

function withFeedback(path: string, type: "ok" | "error", message: string) {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${type}=${encodeURIComponent(message)}`;
}
